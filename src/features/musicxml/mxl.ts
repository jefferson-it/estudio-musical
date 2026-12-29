/**
 * Leitura de MusicXML em contêiner ZIP/MXL, em web e nativo.
 * Limita os tamanhos descompactados e verifica o CRC da entrada antes de usar o XML.
 */

import { inflateSync } from 'fflate';
import { parseMusicXml, MusicXmlParseError } from './parser';
import type { Hymn } from '@/features/music-model/types';

// ---------------------------------------------------------------------------
// Assinaturas ZIP (little-endian)
// ---------------------------------------------------------------------------

/** "PK\x03\x04": local file header. */
const SIG_LOCAL_FILE_HEADER = 0x04034b50;
/** "PK\x01\x02": entrada do diretório central. */
const SIG_CENTRAL_DIRECTORY = 0x02014b50;
/** "PK\x05\x06": fim do diretório central (EOCD). */
const SIG_END_OF_CENTRAL_DIRECTORY = 0x06054b50;

const METHOD_STORED = 0; // sem compressão
const METHOD_DEFLATE = 8; // deflate bruto (sem wrapper zlib, como exige o ZIP)

// Comentário de ZIP pode ter até 65535 bytes; o registro fixo do EOCD tem 22.
const MAX_ZIP_COMMENT = 65535;
const EOCD_FIXED_SIZE = 22;
const CENTRAL_ENTRY_FIXED_SIZE = 46;
const LOCAL_HEADER_FIXED_SIZE = 30;
const MAX_ENTRY_SIZE = 16 * 1024 * 1024;

interface ZipEntry {
  name: string;
  /** Tamanho dos dados comprimidos (do diretório central, autoridade). */
  compressedSize: number;
  /** Tamanho dos dados descomprimidos (do diretório central). */
  uncompressedSize: number;
  compressionMethod: number;
  /** Offset do local file header (do diretório central). */
  localHeaderOffset: number;
  /** Offset dos dados comprimidos, já depois do local file header. */
  dataOffset: number;
  crc32: number;
}

export interface ParseMxlOptions {
  source?: string;
  /** Sobrescreve o descompressor DEFLATE bruto quando o chamador fornece uma porta própria. */
  inflate?: (compressed: Uint8Array) => Uint8Array;
}

// ---------------------------------------------------------------------------
// Conversão de entrada e leitura de inteiros little-endian
// ---------------------------------------------------------------------------

function toBytes(input: ArrayBuffer | string): Uint8Array {
  if (typeof input === 'string') {
    const bytes = new Uint8Array(input.length);
    for (let i = 0; i < input.length; i++) {
      bytes[i] = input.charCodeAt(i) & 0xff;
    }
    return bytes;
  }
  return new Uint8Array(input);
}

function readUint16LE(data: Uint8Array, offset: number): number {
  return data[offset] | (data[offset + 1] << 8);
}

function readUint32LE(data: Uint8Array, offset: number): number {
  return (
    data[offset] |
    (data[offset + 1] << 8) |
    (data[offset + 2] << 16) |
    (data[offset + 3] << 24)
  ) >>> 0;
}

function crc32(bytes: Uint8Array): number {
  let value = 0xffffffff;
  for (const byte of bytes) {
    value ^= byte;
    for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  }
  return (value ^ 0xffffffff) >>> 0;
}

// ---------------------------------------------------------------------------
// Leitura da estrutura ZIP
// ---------------------------------------------------------------------------

/** Localiza o registro EOCD ("PK\x05\x06") escaneando do fim do arquivo. */
function findEndOfCentralDirectory(data: Uint8Array): number {
  const start = Math.max(0, data.length - MAX_ZIP_COMMENT - EOCD_FIXED_SIZE);
  for (let i = data.length - EOCD_FIXED_SIZE; i >= start; i--) {
    if (readUint32LE(data, i) === SIG_END_OF_CENTRAL_DIRECTORY &&
        i + EOCD_FIXED_SIZE + readUint16LE(data, i + 20) === data.length) return i;
  }
  throw new MusicXmlParseError('.mxl inválido: fim do diretório ZIP não encontrado.');
}

function readCentralDirectory(data: Uint8Array, eocdOffset: number): ZipEntry[] {
  if (eocdOffset + EOCD_FIXED_SIZE > data.length) {
    throw new MusicXmlParseError(
      '.mxl inválido: registro de fim do diretório central está truncado.',
    );
  }

  const totalEntries = readUint16LE(data, eocdOffset + 10);
  const centralDirSize = readUint32LE(data, eocdOffset + 12);
  const centralDirOffset = readUint32LE(data, eocdOffset + 16);
  if (readUint16LE(data, eocdOffset + 4) || readUint16LE(data, eocdOffset + 6) || totalEntries > 4096) {
    throw new MusicXmlParseError('.mxl com múltiplos volumes ou entradas em excesso.');
  }

  if (centralDirOffset + centralDirSize > eocdOffset) {
    throw new MusicXmlParseError(
      '.mxl inválido: diretório central excede os limites do arquivo.',
    );
  }

  const entries: ZipEntry[] = [];
  let offset = centralDirOffset;
  for (let index = 0; index < totalEntries; index++) {
    if (offset + CENTRAL_ENTRY_FIXED_SIZE > centralDirOffset + centralDirSize) {
      throw new MusicXmlParseError(
        `.mxl inválido: entrada ${index} do diretório central está truncada.`,
      );
    }
    if (readUint32LE(data, offset) !== SIG_CENTRAL_DIRECTORY) {
      throw new MusicXmlParseError(
        `.mxl inválido: assinatura do diretório central ausente na entrada ${index}.`,
      );
    }

    const compressionMethod = readUint16LE(data, offset + 10);
    const compressedSize = readUint32LE(data, offset + 20);
    const uncompressedSize = readUint32LE(data, offset + 24);
    const nameLength = readUint16LE(data, offset + 28);
    const extraLength = readUint16LE(data, offset + 30);
    const commentLength = readUint16LE(data, offset + 32);
    const localHeaderOffset = readUint32LE(data, offset + 42);

    const nameStart = offset + CENTRAL_ENTRY_FIXED_SIZE;
    const nameEnd = nameStart + nameLength;
    if (nameEnd + extraLength + commentLength > centralDirOffset + centralDirSize) {
      throw new MusicXmlParseError(
        `.mxl inválido: campos variáveis da entrada ${index} estão truncados.`,
      );
    }
    const name = new TextDecoder().decode(data.subarray(nameStart, nameEnd));
    if (readUint16LE(data, offset + 8) & 1) {
      throw new MusicXmlParseError('.mxl protegido por senha. Forneça um MusicXML/MXL aberto pelo editor original.');
    }

    entries.push({
      name,
      compressedSize,
      uncompressedSize,
      compressionMethod,
      localHeaderOffset,
      dataOffset: 0, // preenchido em resolveEntryDataOffsets
      crc32: readUint32LE(data, offset + 16),
    });

    offset = nameEnd + extraLength + commentLength;
  }
  return entries;
}

/** Resolve dataOffset de cada entry lendo seu local file header ("PK\x03\x04"). */
function resolveEntryDataOffsets(data: Uint8Array, entries: ZipEntry[]): void {
  for (const entry of entries) {
    const headerOffset = entry.localHeaderOffset;
    if (headerOffset + LOCAL_HEADER_FIXED_SIZE > data.length) {
      throw new MusicXmlParseError(
        `.mxl inválido: local file header de "${entry.name}" está truncado.`,
      );
    }
    if (readUint32LE(data, headerOffset) !== SIG_LOCAL_FILE_HEADER) {
      throw new MusicXmlParseError(
        `.mxl inválido: assinatura do local file header de "${entry.name}" ausente.`,
      );
    }
    const nameLength = readUint16LE(data, headerOffset + 26);
    const extraLength = readUint16LE(data, headerOffset + 28);
    entry.dataOffset =
      headerOffset + LOCAL_HEADER_FIXED_SIZE + nameLength + extraLength;
    if (entry.dataOffset + entry.compressedSize > data.length) {
      throw new MusicXmlParseError(
        `.mxl inválido: dados comprimidos de "${entry.name}" excedem o arquivo.`,
      );
    }
  }
}

const MUSICXML_EXTENSION = '.musicxml';
const XML_EXTENSION = '.xml';

function endsWithIgnoreCase(name: string, ext: string): boolean {
  return name.toLowerCase().endsWith(ext);
}

/** Aceita uma partitura XML inequívoca em contêineres antigos sem container.xml. */
function findMusicXmlEntry(entries: ZipEntry[]): ZipEntry | undefined {
  const scores = entries.filter(({ name }) => !name.startsWith('META-INF/') &&
    (endsWithIgnoreCase(name, MUSICXML_EXTENSION) || endsWithIgnoreCase(name, XML_EXTENSION)));
  if (scores.length > 1) throw new MusicXmlParseError('.mxl ambíguo: informe a partitura principal em META-INF/container.xml.');
  return scores[0];
}

function readEntry(
  entry: ZipEntry,
  data: Uint8Array,
  options: ParseMxlOptions,
): Uint8Array {
  if (entry.uncompressedSize > MAX_ENTRY_SIZE || entry.compressedSize > MAX_ENTRY_SIZE) {
    throw new MusicXmlParseError('A entrada do MXL excede o limite de leitura de 16 MiB.');
  }
  const compressed = data.subarray(entry.dataOffset, entry.dataOffset + entry.compressedSize);
  let expanded: Uint8Array;
  switch (entry.compressionMethod) {
    case METHOD_STORED:
      expanded = compressed;
      break;
    case METHOD_DEFLATE:
      expanded = options.inflate?.(compressed) ?? inflateSync(compressed, { out: new Uint8Array(entry.uncompressedSize + 1) });
      break;
    default:
      throw new MusicXmlParseError(
        `Entrada "${entry.name}" usa método de compressão ${entry.compressionMethod} ` +
          'não suportado (apenas 0 = armazenado e 8 = deflate).',
      );
  }
  if (expanded.length !== entry.uncompressedSize || crc32(expanded) !== entry.crc32) {
    throw new MusicXmlParseError(`Entrada "${entry.name}" do .mxl está corrompida.`);
  }
  return expanded;
}

// ---------------------------------------------------------------------------
// Entrada pública
// ---------------------------------------------------------------------------

/** Abre o rootfile do MXL e entrega o MusicXML validado ao parser de domínio. */
export function parseMxl(
  input: ArrayBuffer | string,
  options: ParseMxlOptions = {},
): Hymn {
  const data = toBytes(input);
  if (data.byteLength > MAX_ENTRY_SIZE) throw new MusicXmlParseError('O MXL excede o limite de leitura de 16 MiB.');

  let eocdOffset: number;
  try {
    eocdOffset = findEndOfCentralDirectory(data);
  } catch (error) {
    if (error instanceof MusicXmlParseError) throw error;
    throw new MusicXmlParseError(
      `Falha ao ler o arquivo .mxl como ZIP: ${(error as Error).message}`,
    );
  }

  let entries: ZipEntry[];
  try {
    entries = readCentralDirectory(data, eocdOffset);
    resolveEntryDataOffsets(data, entries);
  } catch (error) {
    if (error instanceof MusicXmlParseError) throw error;
    throw new MusicXmlParseError(
      `Falha ao ler o diretório central do .mxl: ${(error as Error).message}`,
    );
  }

  try {
    const container = entries.find(({ name }) => name === 'META-INF/container.xml');
    const rootFile = container ? new TextDecoder().decode(readEntry(container, data, options)) : null;
    const rootPath = rootFile?.match(/<rootfile\b[^>]*\bfull-path\s*=\s*(["'])([^"']+)\1/)?.[2];
    const entry = rootFile != null ? entries.find(({ name }) => name === rootPath) : findMusicXmlEntry(entries);
    if (!entry) throw new MusicXmlParseError('.mxl inválido: partitura principal ausente.');
    const xml = new TextDecoder('utf-8', { fatal: true }).decode(readEntry(entry, data, options));
    return parseMusicXml(xml, options.source ?? entry.name);
  } catch (error) {
    if (error instanceof MusicXmlParseError) throw error;
    throw new MusicXmlParseError(
      `Falha ao ler o conteúdo do MXL: ${(error as Error).message}`,
    );
  }
}
