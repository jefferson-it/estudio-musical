import { parseMxl } from '@/features/musicxml/mxl';
import { parseMusicXml, MusicXmlParseError } from '@/features/musicxml/parser';
import type { Hymn } from '@/features/music-model/types';

// O tsconfig do projeto restringe tipos globais a 'jest' e não inclui
// @types/node, portanto built-ins do Node (fs, path, zlib) são acessados
// via require em tempo de execução. Isso aparece apenas no TESTE: a fonte
// de src/ nunca depende de built-ins do Node (zlib não existe no RN).
const nodeRequire = require as (id: string) => unknown;
const fs: any = nodeRequire('fs');
const path: any = nodeRequire('path');
const zlib: any = nodeRequire('zlib');

const FIXTURES_DIR = path.join('tests', 'fixtures', 'musicxml');

function readFixture(name: string): ArrayBuffer {
  const data = fs.readFileSync(path.join(FIXTURES_DIR, name)) as any;
  const bytes = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) bytes[i] = data[i];
  return bytes.buffer;
}

const SIMPLES_XML = new TextDecoder('utf-8').decode(
  new Uint8Array(readFixture('simples.hmx')),
);
const SIMPLES_MXL = readFixture('simples.mxl');

const injectInflate = (buf: Uint8Array): Uint8Array => zlib.inflateRawSync(buf);

/**
 * Monta um ZIP em memória (local file headers + diretório central + EOCD)
 * puro JS, apenas para os testes de erro e de entry armazenado.
 */
function buildZip(
  files: { name: string; content: Uint8Array; deflate?: boolean }[],
): ArrayBuffer {
  const crc32 = (buf: Uint8Array): number => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      table[i] = c >>> 0;
    }
    let crc = 0xffffffff >>> 0;
    for (const b of buf) crc = (crc >>> 8) ^ table[(crc ^ b) & 0xff];
    return (crc ^ 0xffffffff) >>> 0;
  };

  const u16 = (b: Uint8Array, o: number, v: number): void => {
    b[o] = v & 0xff;
    b[o + 1] = (v >>> 8) & 0xff;
  };
  const u32 = (b: Uint8Array, o: number, v: number): void => {
    u16(b, o, v & 0xffff);
    u16(b, o + 2, (v >>> 16) & 0xffff);
  };

  const concat = (parts: Uint8Array[]): Uint8Array => {
    const total = parts.reduce((s, p) => s + p.length, 0);
    const out = new Uint8Array(total);
    let o = 0;
    for (const p of parts) {
      out.set(p, o);
      o += p.length;
    }
    return out;
  };

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = new TextEncoder().encode(file.name);
    const content = file.deflate ? zlib.deflateRawSync(file.content) : file.content;
    const method = file.deflate ? 8 : 0;
    const crc = crc32(file.content);

    const lfh = new Uint8Array(30 + name.length);
    u32(lfh, 0, 0x04034b50);
    u16(lfh, 4, 20);
    u16(lfh, 6, 0);
    u16(lfh, 8, method);
    u16(lfh, 10, 0);
    u16(lfh, 12, 0);
    u32(lfh, 14, crc);
    u32(lfh, 18, content.length);
    u32(lfh, 22, file.content.length);
    u16(lfh, 26, name.length);
    u16(lfh, 28, 0);
    lfh.set(name, 30);
    localParts.push(lfh, content);

    const cdh = new Uint8Array(46 + name.length);
    u32(cdh, 0, 0x02014b50);
    u16(cdh, 4, 20);
    u16(cdh, 6, 20);
    u16(cdh, 8, 0);
    u16(cdh, 10, method);
    u16(cdh, 12, 0);
    u16(cdh, 14, 0);
    u32(cdh, 16, crc);
    u32(cdh, 20, content.length);
    u32(cdh, 24, file.content.length);
    u16(cdh, 28, name.length);
    u16(cdh, 30, 0);
    u16(cdh, 32, 0);
    u16(cdh, 34, 0);
    u16(cdh, 36, 0);
    u32(cdh, 38, 0);
    u32(cdh, 42, offset);
    cdh.set(name, 46);
    centralParts.push(cdh);

    offset += lfh.length + content.length;
  }

  const eocd = new Uint8Array(22);
  u32(eocd, 0, 0x06054b50);
  u16(eocd, 4, 0);
  u16(eocd, 6, 0);
  u16(eocd, 8, files.length);
  u16(eocd, 10, files.length);
  u32(eocd, 12, concat(centralParts).length);
  u32(eocd, 16, concat(localParts).length);
  u16(eocd, 20, 0);

  return concat([...localParts, ...centralParts, eocd]).buffer as ArrayBuffer;
}

describe('parseMxl (leitura de .mxl / MusicXML compactado em ZIP)', () => {
  describe('partitura válida', () => {
    it('produz o mesmo modelo Hymn do MusicXML equivalente (.hmx)', () => {
      const fromXml = parseMusicXml(SIMPLES_XML);
      const fromMxl = parseMxl(SIMPLES_MXL, { inflate: injectInflate });

      // Prova principal: mesmo modelo, campo a campo.
      expect(fromMxl).toEqual(fromXml);

      // Partes relevantes do modelo, verificadas explicitamente.
      expect(fromMxl.id).toBe('hino-simples');
      expect(fromMxl.title).toBe('Hino Simples');
      expect(fromMxl.divisions).toBe(4);
      expect(fromMxl.key).toEqual({ tonic: 'C', accidental: 'natural', mode: 'maior' });
      expect(fromMxl.timeSignature).toEqual({ beats: 4, beatType: 4 });

      const notes = fromMxl.voices[0].measures[0].notes;
      expect(notes).toHaveLength(3);
      expect(notes[0].duration.ticks).toBe(6); // quarta com ponto, 4 divisões
      expect(notes[1].kind).toBe('rest'); // silêncio não descartado
      expect(notes[2].pitch).toEqual({ step: 'E', octave: 4, accidental: 'sharp' });
    });

    it('entry armazenado (sem compressão) funciona sem porta de descompressão', () => {
      const zip = buildZip([
        { name: 'musica.musicxml', content: new TextEncoder().encode(SIMPLES_XML) },
      ]);
      const h: Hymn = parseMxl(zip);
      expect(h.title).toBe('Hino Simples');
      expect(h.voices[0].measures[0].notes).toHaveLength(3);
    });
  });

  describe('erros descritivos e app nunca trava', () => {
    it('arquivo que não é ZIP lança MusicXmlParseError e um parse válido depois ainda funciona', () => {
      const naoZip = new Uint8Array([1, 2, 3, 4, 5]).buffer as ArrayBuffer;
      let error: Error | null = null;
      try {
        parseMxl(naoZip, { inflate: injectInflate });
      } catch (e) {
        error = e as Error;
      }
      expect(error).toBeInstanceOf(MusicXmlParseError);
      expect((error as MusicXmlParseError).message).toContain('ZIP');
      expect((error as MusicXmlParseError).message.length).toBeGreaterThan(0);

      // O app continua funcionando depois do erro.
      const valido = parseMxl(SIMPLES_MXL, { inflate: injectInflate });
      expect(valido.title).toBe('Hino Simples');
    });

    it('ZIP sem entry .musicxml/.xml lança erro descritivo', () => {
      const zip = buildZip([
        { name: 'readme.txt', content: new TextEncoder().encode('não é uma partitura') },
      ]);
      expect(() => parseMxl(zip, { inflate: injectInflate })).toThrow(MusicXmlParseError);
    });

    it('entry .musicxml com XML inválido lança erro descritivo e não trava o app', () => {
      const zip = buildZip([
        {
          name: 'musica.musicxml',
          content: new TextEncoder().encode('<score-partwise><part>'),
          deflate: true,
        },
      ]);
      expect(() => parseMxl(zip, { inflate: injectInflate })).toThrow(MusicXmlParseError);

      // Depois do erro, um .mxl válido ainda parseia.
      const valido = parseMxl(SIMPLES_MXL, { inflate: injectInflate });
      expect(valido.title).toBe('Hino Simples');
    });

    it('sem porta de descompressão injetada, entry deflate lança erro descritivo (RN sem zlib)', () => {
      const zip = buildZip([
        {
          name: 'musica.musicxml',
          content: new TextEncoder().encode(SIMPLES_XML),
          deflate: true,
        },
      ]);
      expect(() => parseMxl(zip)).toThrow(MusicXmlParseError);
      expect(() => parseMxl(zip)).toThrow(/descompress/);
    });

    it('ZIP truncado lança erro descritivo', () => {
      const zip = buildZip([
        {
          name: 'musica.musicxml',
          content: new TextEncoder().encode(SIMPLES_XML),
          deflate: true,
        },
      ]);
      const zipBytes = new Uint8Array(zip);
      const truncated = new Uint8Array(zipBytes.length - 10);
      truncated.set(zipBytes.subarray(0, truncated.length));
      expect(() => parseMxl(truncated.buffer, { inflate: injectInflate })).toThrow(
        MusicXmlParseError,
      );
    });
  });
});
