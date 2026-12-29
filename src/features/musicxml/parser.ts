/**
 * src/features/musicxml/parser.ts
 *
 * Parser MusicXML/MXL local — Fase 2, fatia 3 (Studio Music).
 *
 * Converte uma string MusicXML no modelo de domínio `Hymn` (fatia 2,
 * src/features/music-model/types.ts).
 *
 * Restrições da AGENTS.md para esta fatia:
 * - NENHUMA dependência nova: usa apenas recursos built-in do JS
 *   (manipulação de strings e RegExp). Não usa xmldom, fast-xml-parser,
 *   xml2js nem qualquer biblioteca XML externa. MXL (compactado) exigiria
 *   descompactação e fica para uma fatia futura com proposta aprovada.
 * - XML/arquivo inválido lança `MusicXmlParseError` com mensagem descritiva;
 *   nunca lança exceções não tratadas nem trava o app.
 * - Todo elemento mapeado recebe `traceability` com `source` apontando para a
 *   linha do XML (`sintético:linha N` para fixtures de teste) e `status`.
 *   Nesta camada (parser) o status é `identificado` (elemento lido da
 *   partitura); camadas futuras (motor, validação, testes) promovem para
 *   `representado`/`suportado`/`testado`.
 * - Elementos MusicXML não reconhecidos são ignorados: não travam o parser e
 *   não produzem partitura "aproximada".
 */

import type {
  Accidental,
  ArticulationType,
  DynamicsLevel,
  Duration,
  DurationType,
  Hymn,
  InterpretationEvent,
  InterpretationEventKind,
  Key,
  KeyMode,
  Measure,
  MusicalPosition,
  MusicalTraceability,
  Note,
  RepeatMarker,
  Step,
  TimeSignature,
  TraceabilityStatus,
  Tuplet,
  VoiceId,
  VoicePart,
  VoiceScope,
  UnsupportedInterpretationEvent,
} from '@/features/music-model/types';

// ---------------------------------------------------------------------------
// Erro do parser
// ---------------------------------------------------------------------------

/**
 * Erro lançado quando o conteúdo XML está inválido ou não pode ser convertido.
 * Sempre carrega uma mensagem descritiva; nunca é uma exceção vazia.
 */
export class MusicXmlParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MusicXmlParseError';
  }
}

// ---------------------------------------------------------------------------
// Leitura de XML com recursos built-in (sem biblioteca XML externa)
// ---------------------------------------------------------------------------

interface XmlNode {
  tag: string;
  attrs: Record<string, string>;
  children: (XmlNode | string)[];
  /** Número da linha (a partir de 1) onde o elemento começa no XML. */
  line: number;
}

const NAME_START = /^[A-Za-z_]$/;
const NAME_CONT = /^[\w.\-:]$/;

function lineAt(xml: string, index: number): number {
  return xml.slice(0, index).split('\n').length;
}

function isXmlNode(child: XmlNode | string): child is XmlNode {
  return typeof child !== 'string';
}

function elementChildren(node: XmlNode): XmlNode[] {
  return node.children.filter(isXmlNode);
}

function findDirectChild(node: XmlNode, tag: string): XmlNode | undefined {
  return elementChildren(node).find((child) => child.tag === tag);
}

function countChildren(node: XmlNode, tag: string): number {
  return elementChildren(node).filter((child) => child.tag === tag).length;
}

function getDirectText(node: XmlNode | undefined): string {
  if (!node) return '';
  return node.children
    .filter((child) => typeof child === 'string')
    .join('')
    .trim();
}

function parseXmlDocument(xml: string): XmlNode {
  let i = 0;
  const n = xml.length;
  const lineBreaks = [-1];
  for (let cursor = 0; cursor < n; cursor++) {
    if (xml[cursor] === '\n') lineBreaks.push(cursor);
  }
  function sourceLine(index: number): number {
    let lower = 0;
    let upper = lineBreaks.length;
    while (upper - lower > 1) {
      const middle = (lower + upper) >>> 1;
      if (lineBreaks[middle] < index) lower = middle;
      else upper = middle;
    }
    return lower + 1;
  }

  function error(message: string): MusicXmlParseError {
    return new MusicXmlParseError(`XML inválido (linha ${lineAt(xml, i)}): ${message}`);
  }

  function skipSpaces(): void {
    while (i < n && (xml[i] === ' ' || xml[i] === '\t' || xml[i] === '\n' || xml[i] === '\r')) {
      i++;
    }
  }

  /** Pula espaços, comentários, instruções de processamento e declarações. */
  function skipMiscelanea(): void {
    while (i < n) {
      const ch = xml[i];
      if (ch === '<') {
        if (xml.startsWith('<!--', i)) {
          const end = xml.indexOf('-->', i + 4);
          if (end === -1) throw error('comentário XML não fechado');
          i = end + 3;
          continue;
        }
        if (xml.startsWith('<?', i)) {
          const end = xml.indexOf('?>', i + 2);
          if (end === -1) throw error('declaração de processamento XML não fechada');
          i = end + 2;
          continue;
        }
        if (xml.startsWith('<![CDATA[', i)) {
          const end = xml.indexOf(']]>', i + 9);
          if (end === -1) throw error('bloco CDATA não fechado');
          i = end + 3;
          continue;
        }
        if (xml.startsWith('<!', i)) {
          const end = xml.indexOf('>', i + 2);
          if (end === -1) throw error('declaração XML não fechada');
          i = end + 1;
          continue;
        }
        return;
      }
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
        i++;
        continue;
      }
      return; // texto livre ou elemento
    }
  }

  function readName(): string {
    const start = i;
    if (i >= n || !NAME_START.test(xml[i])) {
      throw error('nome de elemento ou atributo esperado');
    }
    i++;
    while (i < n && NAME_CONT.test(xml[i])) {
      i++;
    }
    return xml.slice(start, i);
  }

  function readAttributeValue(): string {
    skipSpaces();
    if (i >= n || xml[i] !== '=') {
      throw error('esperado "=" após o nome do atributo');
    }
    i++; // '='
    skipSpaces();
    if (i >= n) {
      throw error('valor do atributo não fechado');
    }
    const quote = xml[i];
    if (quote !== '"' && quote !== "'") {
      throw error('valor do atributo deve estar entre aspas');
    }
    i++;
    const end = xml.indexOf(quote, i);
    if (end === -1) {
      throw error('valor do atributo não fechado (aspas ausente)');
    }
    const value = xml.slice(i, end);
    i = end + 1;
    return value;
  }

  function parseElement(): XmlNode {
    const line = sourceLine(i);
    i++; // '<'

    if (xml[i] === '/') {
      i++;
    }

    const tag = readName();
    const attrs: Record<string, string> = {};

    while (true) {
      skipSpaces();
      if (i >= n) {
        throw error(`elemento <${tag}> não foi fechado`);
      }
      if (xml[i] === '/') {
        i++;
        if (i >= n || xml[i] !== '>') {
          throw error(`esperado ">" após "/" no elemento <${tag}>`);
        }
        i++;
        return { tag, attrs, children: [], line };
      }
      if (xml[i] === '>') {
        i++;
        break;
      }
      const attrName = readName();
      attrs[attrName] = readAttributeValue();
    }

    const children: (XmlNode | string)[] = [];
    while (i < n) {
      skipMiscelanea();
      if (i >= n) {
        throw error(`elemento <${tag}> não foi fechado`);
      }
      if (xml[i] === '<') {
        if (xml.startsWith('</', i)) {
          i += 2;
          skipSpaces();
          const closeName = readName();
          skipSpaces();
          if (i >= n || xml[i] !== '>') {
            throw error(`tag de fechamento esperada para </${closeName}>`);
          }
          i++;
          if (closeName !== tag) {
            throw error(
              `tag de fechamento </${closeName}> não confere com <${tag}> (abertura na linha ${line})`,
            );
          }
          return { tag, attrs, children, line };
        }
        children.push(parseElement());
      } else {
        const end = xml.indexOf('<', i);
        const text = end === -1 ? xml.slice(i) : xml.slice(i, end);
        i = end === -1 ? n : end;
        const trimmed = text.trim();
        if (trimmed.length > 0) {
          children.push(trimmed);
        }
      }
    }

    throw error(`elemento <${tag}> não foi fechado`);
  }

  skipMiscelanea();
  if (i >= n) {
    throw error('o documento XML não contém nenhum elemento raiz');
  }
  if (xml[i] !== '<') {
    throw error('o documento XML não começa com um elemento');
  }
  const root = parseElement();

  skipMiscelanea();
  if (i < n) {
    throw error('conteúdo inesperado após o elemento raiz do XML');
  }

  return root;
}

// ---------------------------------------------------------------------------
// Tabelas de conversão MusicXML → modelo de domínio
// ---------------------------------------------------------------------------

/** Valor da duração em unidades de quarta nota (sem pontos). */
const TYPE_VALUE: Record<string, number> = {
  whole: 4,
  half: 2,
  quarter: 1,
  eighth: 1 / 2,
  '16th': 1 / 4,
  '32nd': 1 / 8,
  '64th': 1 / 16,
  '128th': 1 / 32,
  '256th': 1 / 64,
};

const DYNAMIC_ORDER: DynamicsLevel[] = ['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'];

const ACCIDENTALS: Record<string, Accidental> = {
  natural: 'natural',
  sharp: 'sharp',
  flat: 'flat',
  'double-sharp': 'double-sharp',
  'double-flat': 'double-flat',
};

const PART_VOICES: Record<string, 'soprano' | 'contralto' | 'tenor' | 'baixo'> = {
  soprano: 'soprano',
  contralto: 'contralto',
  alto: 'contralto',
  tenor: 'tenor',
  baixo: 'baixo',
  bass: 'baixo',
  contrabaixo: 'baixo',
};

/** Tomadas maiores (quintas sustenidos: -7..7). */
const MAJOR_KEYS: Record<string, { tonic: Step; accidental: Accidental }> = {
  '-7': { tonic: 'C', accidental: 'flat' },
  '-6': { tonic: 'G', accidental: 'flat' },
  '-5': { tonic: 'D', accidental: 'flat' },
  '-4': { tonic: 'A', accidental: 'flat' },
  '-3': { tonic: 'E', accidental: 'flat' },
  '-2': { tonic: 'B', accidental: 'flat' },
  '-1': { tonic: 'F', accidental: 'natural' },
  '0': { tonic: 'C', accidental: 'natural' },
  '1': { tonic: 'G', accidental: 'natural' },
  '2': { tonic: 'D', accidental: 'natural' },
  '3': { tonic: 'A', accidental: 'natural' },
  '4': { tonic: 'E', accidental: 'natural' },
  '5': { tonic: 'B', accidental: 'natural' },
  '6': { tonic: 'F', accidental: 'sharp' },
  '7': { tonic: 'C', accidental: 'sharp' },
};

/** Tomadas menores (quintas sustenidos: -7..7). */
const MINOR_KEYS: Record<string, { tonic: Step; accidental: Accidental }> = {
  '-7': { tonic: 'A', accidental: 'flat' },
  '-6': { tonic: 'E', accidental: 'flat' },
  '-5': { tonic: 'B', accidental: 'flat' },
  '-4': { tonic: 'F', accidental: 'natural' },
  '-3': { tonic: 'C', accidental: 'natural' },
  '-2': { tonic: 'G', accidental: 'natural' },
  '-1': { tonic: 'D', accidental: 'natural' },
  '0': { tonic: 'A', accidental: 'natural' },
  '1': { tonic: 'E', accidental: 'natural' },
  '2': { tonic: 'B', accidental: 'natural' },
  '3': { tonic: 'F', accidental: 'sharp' },
  '4': { tonic: 'C', accidental: 'sharp' },
  '5': { tonic: 'G', accidental: 'sharp' },
  '6': { tonic: 'D', accidental: 'sharp' },
  '7': { tonic: 'A', accidental: 'sharp' },
};

function keyFromFifths(fifths: number, mode: string): Key {
  const table = mode === 'minor' ? MINOR_KEYS : MAJOR_KEYS;
  const entry = table[String(fifths)] ?? { tonic: 'C', accidental: 'natural' };
  return {
    tonic: entry.tonic,
    accidental: entry.accidental,
    mode: (mode === 'minor' ? 'menor' : 'maior') as KeyMode,
  };
}

function dotsMultiplier(dots: number): number {
  return 2 - Math.pow(0.5, dots);
}

function roundTicks(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function parseDuration(typeText: string | undefined, dots: number, divisions: number): Duration {
  const typeValue = typeText ? TYPE_VALUE[typeText] : undefined;
  let type: DurationType = 'quarter';
  let ticks: number;
  if (typeValue !== undefined) {
    type = typeText as DurationType;
    ticks = typeValue * divisions * dotsMultiplier(dots);
  } else {
    // Sem <type> reconhecível: quarto como valor neutro, sem inventar altura.
    type = 'quarter';
    ticks = 1 * divisions * dotsMultiplier(dots);
  }
  return { type, dots, ticks: roundTicks(ticks) };
}

function voiceIdFromPartName(name: string | undefined, index: number): VoiceId {
  if (!name) return `voice-${index}` as VoiceId;
  const mapped = PART_VOICES[name.trim().toLowerCase()];
  if (mapped) return mapped;
  return `voice-${index}` as VoiceId;
}

function parseDynamicsLevel(text: string): DynamicsLevel | undefined {
  const level = text.trim().toLowerCase();
  if (DYNAMIC_ORDER.includes(level as DynamicsLevel)) {
    return level as DynamicsLevel;
  }
  return undefined;
}

function nextDynamic(level: DynamicsLevel): DynamicsLevel {
  const index = DYNAMIC_ORDER.indexOf(level);
  return DYNAMIC_ORDER[Math.min(index + 1, DYNAMIC_ORDER.length - 1)];
}

function prevDynamic(level: DynamicsLevel): DynamicsLevel {
  const index = DYNAMIC_ORDER.indexOf(level);
  return DYNAMIC_ORDER[Math.max(index - 1, 0)];
}

function positionFromCursor(
  cursorTicks: number,
  divisions: number,
  timeSignature: TimeSignature,
): { beat: number; offset: number } {
  const ticksPerBeat = (divisions * 4) / timeSignature.beatType;
  const beat = Math.floor(cursorTicks / ticksPerBeat) + 1;
  const offset = cursorTicks - (beat - 1) * ticksPerBeat;
  return { beat, offset: roundTicks(offset) };
}

function traceability(status: TraceabilityStatus, source: string): MusicalTraceability {
  return { status, source };
}

// ---------------------------------------------------------------------------
// Elementos de compasso
// ---------------------------------------------------------------------------

interface ScoreState {
  divisions: number;
  /** Compasso corrente (para posições e compassos individuais). */
  timeSignature: TimeSignature;
  /** Tom corrente. */
  key: Key;
  /** Compasso principal do hino: primeira ocorrência vence. */
  hymnTimeSignature?: TimeSignature;
  /** Tom do hino: primeira ocorrência vence. */
  hymnKey?: Key;
  clefs: Map<string, NonNullable<Measure['clef']>>;
}

function parseAttributes(
  attrNode: XmlNode,
  state: ScoreState,
  measure?: Measure,
): void {
  for (const child of elementChildren(attrNode)) {
    switch (child.tag) {
      case 'divisions': {
        const value = parseInt(getDirectText(child), 10);
        if (Number.isFinite(value) && value > 0) {
          state.divisions = value;
        }
        break;
      }
      case 'key': {
        const fifthsNode = findDirectChild(child, 'fifths');
        const modeNode = findDirectChild(child, 'mode');
        const fifths = fifthsNode ? parseInt(getDirectText(fifthsNode), 10) : 0;
        const mode = modeNode ? getDirectText(modeNode) : 'major';
        const key = keyFromFifths(Number.isFinite(fifths) ? fifths : 0, mode);
        state.key = key;
        if (!state.hymnKey) {
          state.hymnKey = key;
        }
        break;
      }
      case 'time': {
        const groups = elementChildren(child).filter(({ tag }) => tag === 'beats');
        const units = elementChildren(child).filter(({ tag }) => tag === 'beat-type');
        const beatTypes = units.map((entry) => Number(getDirectText(entry)));
        const counts = groups.flatMap((entry) => getDirectText(entry).split('+').map(Number));
        if (groups.length === 0 || groups.length !== beatTypes.length ||
            [...counts, ...beatTypes].some((value) => !Number.isSafeInteger(value) || value <= 0) ||
            new Set(beatTypes).size !== 1) {
          throw new MusicXmlParseError(`Fórmula de compasso não suportada na linha ${child.line}.`);
        }
        const ts = { beats: counts.reduce((sum, count) => sum + count, 0), beatType: beatTypes[0] };
        state.timeSignature = ts;
        if (measure) measure.timeSignature = ts;
        state.hymnTimeSignature ??= ts;
        break;
      }
      case 'clef': {
        const sign = getDirectText(findDirectChild(child, 'sign'));
        const line = Number(getDirectText(findDirectChild(child, 'line')));
        if ((sign === 'G' || sign === 'F' || sign === 'C') && Number.isInteger(line) && line >= 1 && line <= 5) {
          state.clefs.set(child.attrs.number || '1', { sign, line });
        }
        break;
      }
    }
  }
}

function parseBarline(barlineNode: XmlNode, repeats: RepeatMarker[]): void {
  const repeat = findDirectChild(barlineNode, 'repeat');
  if (!repeat) return;
  const direction = repeat.attrs.direction;
  let kind: 'start' | 'stop';
  if (direction === 'forward') {
    kind = 'start';
  } else if (direction === 'backward') {
    kind = 'stop';
  } else {
    return;
  }
  const marker: RepeatMarker = { kind };
  const times = parseInt(repeat.attrs.times, 10);
  if (Number.isFinite(times)) {
    marker.times = times;
  }
  repeats.push(marker);
}

function parseEnding(endingNode: XmlNode, voltas: { number: number; type: 'start' | 'stop' }[]): boolean {
  const type = endingNode.attrs.type;
  if (type !== 'start' && type !== 'stop' && type !== 'discontinue') return false;
  const numbers = new Set<number>();
  for (const item of (endingNode.attrs.number ?? '').split(',')) {
    const range = item.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
    if (!range) return false;
    const start = Number(range[1]);
    const end = Number(range[2] ?? range[1]);
    if (start < 1 || end < start || end > 100) return false;
    for (let number = start; number <= end; number++) numbers.add(number);
  }
  for (const number of numbers) voltas.push({ number, type: type === 'start' ? 'start' : 'stop' });
  return true;
}

// ---------------------------------------------------------------------------
// Eventos de interpretação (Hinário do Maestro)
// ---------------------------------------------------------------------------

function articulationTypeFromTag(tag: string): ArticulationType | undefined {
  const map: Record<string, ArticulationType> = {
    staccato: 'staccato',
    accent: 'accent',
    tenuto: 'tenuto',
    marcato: 'marcato',
    legato: 'legato',
    // O MusicXML não tem `legato` direto em todos os esquemas; quando vier,
    // mapeia para o tipo mais próximo do modelo.
  };
  return map[tag];
}

function unsupported(
  node: XmlNode, position: MusicalPosition, voiceScope: VoiceScope, origin: string, name = node.tag,
): UnsupportedInterpretationEvent {
  return {
    kind: 'unsupported', element: name, position, voiceScope, attributes: { ...node.attrs },
    notation: getDirectText(node) || undefined,
    traceability: traceability('nao-suportado', `${origin}:linha ${node.line}`),
  };
}

function parseNotations(
  notationsNode: XmlNode | undefined,
  position: MusicalPosition,
  voiceScope: VoiceScope,
  origin: string,
): InterpretationEvent[] {
  const events: InterpretationEvent[] = [];
  if (!notationsNode) return events;
  const trace = traceability('identificado', `${origin}:linha ${notationsNode.line}`);

  const base = (
    kind: InterpretationEventKind,
    extra: Record<string, unknown> = {},
  ): InterpretationEvent =>
    ({ kind, position, voiceScope, traceability: trace, ...extra } as unknown as InterpretationEvent);

  for (const child of elementChildren(notationsNode)) {
    switch (child.tag) {
      case 'articulations':
        for (const art of elementChildren(child)) {
          const type = articulationTypeFromTag(art.tag);
          if (type) {
            events.push(base('articulation', { type }));
          } else if (art.tag === 'breath-mark' || art.tag === 'caesura') {
            events.push(base('pause'));
          } else {
            events.push(unsupported(art, position, voiceScope, origin));
          }
        }
        break;
      case 'slur':
        if (child.attrs.type === 'start') {
          events.push(base('articulation', { type: 'slur-start' }));
        } else if (child.attrs.type === 'stop') {
          events.push(base('articulation', { type: 'slur-stop' }));
        }
        break;
      case 'fermata':
        events.push(base('fermata'));
        break;
      case 'breath-mark':
      case 'pause':
        events.push(base('pause'));
        break;
      case 'tied':
      case 'tuplet':
        break;
      case 'dynamics':
        for (const mark of elementChildren(child)) {
          const level = parseDynamicsLevel(mark.tag);
          events.push(level ? base('dynamics', { level }) : unsupported(mark, position, voiceScope, origin));
        }
        break;
      default:
        events.push(unsupported(child, position, voiceScope, origin));
    }
  }
  return events;
}

type Hairpin = Extract<InterpretationEvent, { kind: 'crescendo' | 'diminuendo' }>;

function parseDirection(
  node: XmlNode,
  position: MusicalPosition,
  scope: VoiceScope,
  events: InterpretationEvent[],
  dynamics: Map<VoiceScope, DynamicsLevel>,
  hairpins: Map<string, Hairpin>,
  origin: string,
): void {
  const base = { position, voiceScope: scope, traceability: traceability('identificado', `${origin}:linha ${node.line}`) };
  const dynamic = () => dynamics.get(scope) ?? dynamics.get('all') ?? 'mf';
  const startCount = events.length;
  for (const dt of elementChildren(node).filter(({ tag }) => tag === 'direction-type')) {
    for (const child of elementChildren(dt)) {
      switch (child.tag) {
        case 'dynamics':
          for (const mark of elementChildren(child)) {
            const level = parseDynamicsLevel(mark.tag);
            if (level) {
              dynamics.set(scope, level);
              events.push({ ...base, kind: 'dynamics', level });
            } else {
              events.push(unsupported(mark, position, scope, origin));
            }
          }
          break;
        case 'wedge': {
          const key = `${scope}:${child.attrs.number ?? '1'}`;
          const direction = child.attrs.type;
          const open = hairpins.get(key);
          if (direction === 'stop' && open) {
            open.endPosition = position;
            hairpins.delete(key);
          } else if (!open && (direction === 'crescendo' || direction === 'diminuendo')) {
            const from = dynamic();
            const event: Hairpin = { ...base, kind: direction, from, to: direction === 'crescendo' ? nextDynamic(from) : prevDynamic(from), endPosition: position };
            hairpins.set(key, event);
            events.push(event);
          } else {
            events.push(unsupported(child, position, scope, origin));
          }
          break;
        }
        case 'fermata':
          events.push({ ...base, kind: 'fermata' });
          break;
        case 'breath-mark':
        case 'pause':
          events.push({ ...base, kind: 'pause' });
          break;
        case 'tempo':
        case 'metronome': {
          const bpm = Number(getDirectText(findDirectChild(child, 'beat-per-minute')));
          const unit = getDirectText(findDirectChild(child, 'beat-unit')) || 'quarter';
          const quarterBpm = bpm * (TYPE_VALUE[unit] ?? 0) * dotsMultiplier(countChildren(child, 'beat-unit-dot'));
          if (quarterBpm > 0 && Number.isFinite(quarterBpm)) events.push({ ...base, voiceScope: 'all', kind: 'tempo', bpm: quarterBpm });
          else events.push(unsupported(child, position, scope, origin));
          break;
        }
        case 'words': {
          const text = getDirectText(child).toLowerCase();
          if (/poco\s+rall/.test(text)) events.push({ ...base, kind: 'poco-rall' });
          else if (/ritardando|\brit\.|rallentando/.test(text)) events.push({ ...base, kind: 'ritardando' });
          else if (/accelerando|\baccel\./.test(text)) events.push({ ...base, kind: 'accelerando' });
          else events.push(unsupported(child, position, scope, origin, 'direction-words'));
          break;
        }
        default:
          events.push(unsupported(child, position, scope, origin));
      }
    }
  }
  const sound = findDirectChild(node, 'sound');
  if (sound) {
    const quarterBpm = Number(sound.attrs.tempo);
    if (Number.isFinite(quarterBpm) && quarterBpm > 0 &&
        !events.slice(startCount).some((event) => event.kind === 'tempo')) {
      events.push({ ...base, voiceScope: 'all', kind: 'tempo', bpm: quarterBpm });
    }
    const unknownSoundAttributes = Object.keys(sound.attrs).filter((key) => key !== 'tempo');
    if (unknownSoundAttributes.length) events.push(unsupported(sound, position, scope, origin));
  }
}

// ---------------------------------------------------------------------------
// Notas
// ---------------------------------------------------------------------------

interface NoteParseResult {
  note: Note;
  /** Ticks a avançar no cursor do compasso (0 para acordes <chord/>). */
  advanceTicks: number;
  events: InterpretationEvent[];
}

function parseNote(
  noteNode: XmlNode,
  measureNumber: number,
  divisions: number,
  timeSignature: TimeSignature,
  cursor: number,
  voice: VoiceId,
  factor: number,
  origin: string,
): NoteParseResult {
  const line = noteNode.line;
  const children = elementChildren(noteNode);
  const isRest = children.some((child) => child.tag === 'rest');


  let pitch: { step: Step; octave: number; accidental: Accidental } | undefined;
  if (!isRest) {
    const pitchNode = findDirectChild(noteNode, 'pitch');
    if (!pitchNode) {
      throw new MusicXmlParseError(
        `Nota na linha ${line} não tem <pitch> nem <rest>: todo elemento musical deve ser representado, nunca descartado silenciosamente.`,
      );
    }
    const stepNode = findDirectChild(pitchNode, 'step');
    const octaveNode = findDirectChild(pitchNode, 'octave');
    const accidentalNode = findDirectChild(pitchNode, 'accidental');
    if (!stepNode || !octaveNode) {
      throw new MusicXmlParseError(
        `Nota na linha ${line} tem <pitch> incompleto (é necessário <step> e <octave>).`,
      );
    }
    const stepText = getDirectText(stepNode).toUpperCase();
    if (!['C', 'D', 'E', 'F', 'G', 'A', 'B'].includes(stepText)) {
      throw new MusicXmlParseError(
        `Nota na linha ${line} tem <step> inválido: '${getDirectText(stepNode)}'.`,
      );
    }
    const octave = parseInt(getDirectText(octaveNode), 10);
    if (!Number.isFinite(octave)) {
      throw new MusicXmlParseError(
        `Nota na linha ${line} tem <octave> inválido: '${getDirectText(octaveNode)}'.`,
      );
    }
    const alterNode = findDirectChild(pitchNode, 'alter');
    const alter = alterNode ? Number(getDirectText(alterNode)) : undefined;
    const byAlter: Record<number, Accidental> = { [-2]: 'double-flat', [-1]: 'flat', 0: 'natural', 1: 'sharp', 2: 'double-sharp' };
    const accidental = alter !== undefined ? byAlter[alter]
      : accidentalNode ? ACCIDENTALS[getDirectText(accidentalNode).toLowerCase()] ?? 'natural' : 'natural';
    if (!accidental) throw new MusicXmlParseError(`Alteração de altura não suportada na linha ${line}: ${alter}.`);
    pitch = { step: stepText as Step, octave, accidental };
  }

  const durationNode = findDirectChild(noteNode, 'duration');
  const typeNode = findDirectChild(noteNode, 'type');
  const dots = countChildren(noteNode, 'dot');

  const duration = parseDuration(getDirectText(typeNode), dots, divisions);
  const grace = findDirectChild(noteNode, 'grace');
  if (durationNode) {
    const raw = Number(getDirectText(durationNode));
    if (!Number.isFinite(raw) || raw <= 0) throw new MusicXmlParseError(`Duração inválida na linha ${line}.`);
    duration.ticks = roundTicks(raw * factor);
  } else if (grace) {
    duration.ticks = 0;
  }

  const ties = children.filter(({ tag }) => tag === 'tie').map(({ attrs }) => attrs.type);
  const starts = ties.includes('start');
  const ends = ties.includes('stop');
  const tie = starts && ends ? 'continue' : starts ? 'start' : ends ? 'stop' : undefined;

  const tupletNode = findDirectChild(noteNode, 'time-modification');
  let tuplet: Tuplet | undefined;
  if (tupletNode) {
    const actual = Number(getDirectText(findDirectChild(tupletNode, 'actual-notes') ?? findDirectChild(tupletNode, 'actual')));
    const normal = Number(getDirectText(findDirectChild(tupletNode, 'normal-notes') ?? findDirectChild(tupletNode, 'normal')));
    if (!Number.isInteger(actual) || !Number.isInteger(normal) || actual <= 0 || normal <= 0) {
      throw new MusicXmlParseError(`Quiáltera inválida na linha ${line}.`);
    }
    tuplet = { actual, normal };
    // <duration> do MusicXML já inclui o valor rítmico real.
    if (!durationNode) duration.ticks = roundTicks(duration.ticks * normal / actual);
  }

  const { beat, offset } = positionFromCursor(cursor, divisions, timeSignature);
  const position: MusicalPosition = { measure: measureNumber, beat, offset };

  const notationsNode = findDirectChild(noteNode, 'notations');
  const events = parseNotations(notationsNode, position, voice, origin);
  const engraving: NonNullable<Note['engraving']> = {};
  const x = Number(noteNode.attrs['default-x']);
  if (Number.isFinite(x)) engraving.x = x;
  const stem = getDirectText(findDirectChild(noteNode, 'stem'));
  if (stem === 'up' || stem === 'down' || stem === 'none') engraving.stem = stem;
  engraving.chord = !!findDirectChild(noteNode, 'chord');
  engraving.lane = (getDirectText(findDirectChild(noteNode, 'staff')) || '1') + ':' + (getDirectText(findDirectChild(noteNode, 'voice')) || '1');
  const writtenAccidental = getDirectText(findDirectChild(noteNode, 'accidental'));
  if (writtenAccidental) engraving.accidental = writtenAccidental;
  const lyrics = children.filter(child => child.tag === 'lyric').map((child, index) => ({
    verse: Number(child.attrs.number) || index + 1,
    text: elementChildren(child).filter(item => item.tag === 'text' || item.tag === 'elision').map(item => getDirectText(item)).join(''),
    syllabic: getDirectText(findDirectChild(child, 'syllabic')),
    extend: !!findDirectChild(child, 'extend'),
  }));
  if (lyrics.length) engraving.lyrics = lyrics;
  const beams = children.filter(child => child.tag === 'beam').map(child => ({ number: Number(child.attrs.number) || 1, type: getDirectText(child) }));
  if (beams.length) engraving.beams = beams;
  const recognized = new Set(['stem', 'lyric', 'beam', 'pitch', 'rest', 'duration', 'type', 'dot', 'tie', 'time-modification', 'voice', 'staff', 'notations', 'accidental', 'chord']);
  for (const child of children) {
    if (!recognized.has(child.tag)) events.push(unsupported(child, position, voice, origin));
  }

  const note: Note = {
    kind: isRest ? 'rest' : 'note',
    ...(pitch ? { pitch } : {}),
    duration,
    voice,
    position,
    engraving,
    ...(tie ? { tie } : {}),
    ...(tuplet ? { tuplet } : {}),
    traceability: traceability(grace ? 'nao-suportado' : 'identificado', `${origin}:linha ${line}`),
  };

  return {
    note,
    advanceTicks: duration.ticks,
    events,
  };
}

// ---------------------------------------------------------------------------
// Entrada pública
// ---------------------------------------------------------------------------

/**
 * Converte uma string MusicXML no modelo de domínio `Hymn`.
 *
 * Lança `MusicXmlParseError` com mensagem descritiva quando o XML está
 * inválido, vazio ou não contém partes musicais. Nunca lança exceções não
 * tratadas. Elementos de execução desconhecidos são registrados com sua linha de origem.
 */
export function parseMusicXml(xmlString: string, origin = 'MusicXML'): Hymn {
  if (xmlString == null) {
    throw new MusicXmlParseError(
      'Conteúdo do MusicXML não fornecido: esperado uma string com o conteúdo do arquivo.',
    );
  }
  if (typeof xmlString !== 'string') {
    throw new MusicXmlParseError(
      `Conteúdo do MusicXML inválido: esperado string, recebido ${typeof xmlString}.`,
    );
  }
  if (xmlString.length > 16 * 1024 * 1024) {
    throw new MusicXmlParseError('O MusicXML excede o limite de leitura de 16 MiB.');
  }
  const trimmed = xmlString.trim();
  if (trimmed.length === 0) {
    throw new MusicXmlParseError('Conteúdo do MusicXML está vazio: não há XML para analisar.');
  }

  let root: XmlNode;
  try {
    root = parseXmlDocument(trimmed);
  } catch (error) {
    if (error instanceof MusicXmlParseError) throw error;
    throw new MusicXmlParseError(`Falha ao analisar o documento XML: ${(error as Error).message}`);
  }

  const movementTitleNode = findDirectChild(root, 'movement-title');
  const workTitle = findDirectChild(findDirectChild(root, 'work') ?? root, 'work-title');
  const title = getDirectText(movementTitleNode) || getDirectText(workTitle) || 'Partitura sem título';
  const id = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'hino-sintetico';

  const parts: XmlNode[] = root.tag === 'part'
    ? [root]
    : elementChildren(root).filter((child) => child.tag === 'part');
  if (parts.length === 0) {
    throw new MusicXmlParseError(
      'Nenhuma parte musical (<part>) encontrada no documento MusicXML.',
    );
  }

  // Em score-partwise, <part-name> mora dentro de <score-part> em <part-list>;
  // o elemento <part> carrega apenas o id. Mapeia id → nome para nomear as vozes.
  const partList = findDirectChild(root, 'part-list');
  const partNames: Record<string, string> = {};
  if (partList) {
    for (const scorePart of elementChildren(partList)) {
      if (scorePart.tag !== 'score-part') continue;
      const id = scorePart.attrs.id;
      const partNameNode = findDirectChild(scorePart, 'part-name');
      if (id && partNameNode) {
        partNames[id] = getDirectText(partNameNode);
      }
    }
  }

  const events: InterpretationEvent[] = [];
  const voices: VoicePart[] = [];
  let hymnKey: Key | undefined;
  let hymnSignature: TimeSignature | undefined;
  let divisions = 1;
  let unnamedVoiceCount = 0;
  const initialTime = { beats: 4, beatType: 4 };

  function commonMultiple(a: number, b: number): number {
    let x = a;
    let y = b;
    while (y) [x, y] = [y, x % y];
    return a / x * b;
  }

  for (const part of parts) {
    for (const measure of elementChildren(part).filter(({ tag }) => tag === 'measure')) {
      for (const attributes of elementChildren(measure).filter(({ tag }) => tag === 'attributes')) {
        const node = findDirectChild(attributes, 'divisions');
        if (!node) continue;
        const declared = Number(getDirectText(node));
        if (!Number.isInteger(declared) || declared <= 0) throw new MusicXmlParseError(`Divisões inválidas na linha ${node.line}.`);
        divisions = commonMultiple(divisions, declared);
        if (divisions > 1_000_000) throw new MusicXmlParseError('A resolução combinada do MusicXML não é suportada.');
      }
    }
  }

  const measureSpan = new Map<number, number>();
  for (const [partIndex, part] of parts.entries()) {
    const declaredName = partNames[part.attrs.id] ?? getDirectText(findDirectChild(part, 'part-name'));
    const fallback = voiceIdFromPartName(declaredName, partIndex + 1);
    const state: ScoreState = {
      divisions: 1, timeSignature: initialTime, key: { tonic: 'C', accidental: 'natural', mode: 'maior' },
      clefs: new Map(),
    };
    const dynamics = new Map<VoiceScope, DynamicsLevel>();
    const hairpins = new Map<string, Hairpin>();
    const measureNodes = elementChildren(part).filter(({ tag }) => tag === 'measure');
    const staffVoice = (note: XmlNode) => {
      const staff = getDirectText(findDirectChild(note, 'staff')) || '1';
      const voice = getDirectText(findDirectChild(note, 'voice')) || '1';
      return { staff, voice, key: `${staff}:${voice}` };
    };
    const partLanes = new Map<string, { staff: string; voice: VoiceId; measures: Measure[] }>();
    const assignedVoices = new Set(voices.map(({ voice }) => voice));
    for (const measure of measureNodes) {
      for (const note of elementChildren(measure).filter(({ tag }) => tag === 'note')) {
        const { staff, voice, key } = staffVoice(note);
        if (partLanes.has(key)) continue;
        const named = PART_VOICES[voice.toLowerCase()];
        const voiceId = named && !assignedVoices.has(named) ? named : `voice-${++unnamedVoiceCount}` as const;
        assignedVoices.add(voiceId);
        partLanes.set(key, { staff, voice: voiceId, measures: [] });
      }
    }
    if (partLanes.size === 1 && !fallback.startsWith('voice-')) {
      const [onlyLane] = [...partLanes.values()];
      if (!voices.some(({ voice }) => voice === fallback)) onlyLane.voice = fallback;
    }

    let previousNumber = 0;
    for (const measureNode of measureNodes) {
      const declaredNumber = Number(measureNode.attrs.number);
      const number = Number.isSafeInteger(declaredNumber) && declaredNumber > previousNumber ? declaredNumber : previousNumber + 1;
      previousNumber = number;
      const print = findDirectChild(measureNode, 'print');
      const staffLayout = print && findDirectChild(print, 'staff-layout');
      const width = Number(measureNode.attrs.width);
      const staffDistance = Number(getDirectText(staffLayout && findDirectChild(staffLayout, 'staff-distance')));
      const measure: Measure = { number, notes: [], repeats: [], voltas: [], engraving: {
        ...(width > 0 ? { width } : {}),
        newSystem: print?.attrs['new-system'] === 'yes',
        newPage: print?.attrs['new-page'] === 'yes',
        ...(staffDistance > 0 ? { staffDistance } : {}),
      } };
      const starts = new Map<string, number>();
      let cursor = 0;
      let maximum = 0;

      function positionAt(ticks: number): MusicalPosition {
        return { measure: number, ...positionFromCursor(ticks, divisions, state.timeSignature) };
      }

      for (const child of elementChildren(measureNode)) {
        const factor = divisions / state.divisions;
        switch (child.tag) {
          case 'attributes':
            if (cursor !== 0) {
              events.push(unsupported(child, positionAt(cursor), 'all', origin, 'attributes-mid-measure'));
              break;
            }
            parseAttributes(child, state, measure);
            for (const attribute of elementChildren(child)) {
              if (!['divisions', 'key', 'time', 'clef', 'staves'].includes(attribute.tag)) {
                events.push(unsupported(attribute, positionAt(cursor), 'all', origin));
              }
              if (attribute.tag === 'time' && (countChildren(attribute, 'beats') > 1 ||
                  getDirectText(findDirectChild(attribute, 'beats')).includes('+'))) {
                events.push(unsupported(attribute, positionAt(cursor), 'all', origin, 'agrupamento-compasso-aditivo'));
              }
            }
            break;
          case 'backup':
          case 'forward': {
            const ticks = Number(getDirectText(findDirectChild(child, 'duration'))) * factor;
            if (!Number.isFinite(ticks) || ticks <= 0 || (child.tag === 'backup' && ticks > cursor + 0.0001)) {
              throw new MusicXmlParseError(`Movimento de cursor inválido na linha ${child.line}.`);
            }
            cursor = child.tag === 'backup' ? Math.max(0, cursor - ticks) : cursor + ticks;
            maximum = Math.max(maximum, cursor);
            break;
          }
          case 'note': {
            const laneKey = staffVoice(child).key;
            const voice = partLanes.get(laneKey)!.voice;
            const isChord = !!findDirectChild(child, 'chord');
            const start = isChord ? starts.get(laneKey) : cursor;
            if (start === undefined) throw new MusicXmlParseError(`Acorde sem nota anterior na linha ${child.line}.`);
            const result = parseNote(child, number, divisions, state.timeSignature, start, voice, factor, origin);
            if (!isChord) {
              starts.set(laneKey, cursor);
              cursor = roundTicks(cursor + result.advanceTicks);
            }
            maximum = Math.max(maximum, start + result.advanceTicks);
            measure.notes.push(result.note);
            events.push(...result.events);
            break;
          }
          case 'barline':
            parseBarline(child, measure.repeats);
            const barStyle = getDirectText(findDirectChild(child, 'bar-style'));
            if (barStyle && child.attrs.location !== 'left') measure.engraving!.barStyle = barStyle;
            for (const entry of elementChildren(child)) {
              if (entry.tag === 'ending') {
                if (!parseEnding(entry, measure.voltas)) events.push(unsupported(entry, positionAt(cursor), 'all', origin));
              }
              else if (entry.tag === 'fermata') {
                events.push({ kind: 'fermata', position: positionAt(cursor), voiceScope: 'all',
                  traceability: traceability('identificado', `${origin}:linha ${entry.line}`) });
              } else if (!['repeat', 'bar-style'].includes(entry.tag)) {
                events.push(unsupported(entry, positionAt(cursor), 'all', origin));
              }
            }
            break;
          case 'ending':
            if (!parseEnding(child, measure.voltas)) events.push(unsupported(child, positionAt(cursor), 'all', origin));
            break;
          case 'direction': {
            const rawOffset = Number(getDirectText(findDirectChild(child, 'offset')));
            const at = cursor + rawOffset * factor;
            if (!Number.isFinite(at) || at < 0) throw new MusicXmlParseError(`Posição MusicXML inválida na linha ${child.line}.`);
            const voiceId = findDirectChild(child, 'voice') ? partLanes.get(staffVoice(child).key)?.voice : undefined;
            parseDirection(child, positionAt(at), voiceId ?? 'all', events, dynamics, hairpins, origin);
            break;
          }
          case 'print':
            break;
          default:
            events.push(unsupported(child, positionAt(cursor), 'all', origin));
        }
      }
      measureSpan.set(number, Math.max(measureSpan.get(number) ?? 0, maximum));
      for (const lane of partLanes.values()) {
        lane.measures.push({
          ...measure,
          timeSignature: state.timeSignature,
          key: state.key,
          clef: state.clefs.get(lane.staff),
          notes: measure.notes.filter(({ voice }) => voice === lane.voice),
        });
      }
    }
    for (const hairpin of hairpins.values()) hairpin.traceability.status = 'nao-suportado';
    for (const lane of partLanes.values()) voices.push({ voice: lane.voice, staffId: (part.attrs.id || String(partIndex)) + '/' + lane.staff, measures: lane.measures });
    hymnKey ??= state.hymnKey;
    hymnSignature ??= state.hymnTimeSignature;
  }

  if (voices.length === 4 && voices.every(({ voice }) => voice.startsWith('voice-'))) {
    const treble = voices.filter(({ measures }) => measures[0]?.clef?.sign === 'G');
    const bass = voices.filter(({ measures }) => measures[0]?.clef?.sign === 'F');
    if (treble.length === 2 && bass.length === 2) {
      const satb = new Map<VoiceId, VoiceId>([
        [treble[0].voice, 'soprano'], [treble[1].voice, 'contralto'],
        [bass[0].voice, 'tenor'], [bass[1].voice, 'baixo'],
      ]);
      const diatonic: Record<Step, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
      const alteration: Record<Accidental, number> = { natural: 0, sharp: 1, flat: -1, 'double-sharp': 2, 'double-flat': -2 };
      const pitchValue = (note: Note) => {
        const pitch = note.pitch!;
        return (pitch.octave + 1) * 12 + diatonic[pitch.step] + alteration[pitch.accidental];
      };
      const separateChordVoices = (upper: VoicePart, lower: VoicePart) => {
        for (const upperMeasure of upper.measures) {
          const lowerMeasure = lower.measures.find(({ number }) => number === upperMeasure.number);
          if (!lowerMeasure) continue;
          const simultaneous = new Map<string, Note[]>();
          for (const note of upperMeasure.notes) {
            if (note.kind !== 'note' || !note.pitch) continue;
            const key = `${note.position.beat}:${note.position.offset}`;
            const group = simultaneous.get(key) ?? [];
            group.push(note);
            simultaneous.set(key, group);
          }
          const moved = new Set<Note>();
          for (const group of simultaneous.values()) {
            // MuseScore exporta SATB em dois pentagramas: as duas cabeças do acorde
            // compartilham <voice>, embora sejam linhas vocais independentes.
            // Só separamos pares simultâneos de mesma duração; acordes maiores e
            // sobreposições ambíguas permanecem intactos em vez de serem adivinhados.
            if (group.length !== 2 || group[0].duration.ticks !== group[1].duration.ticks) continue;
            const [lowerNote] = [...group].sort((a, b) => pitchValue(a) - pitchValue(b));
            moved.add(lowerNote);
            lowerMeasure.notes.push(lowerNote);
          }
          if (moved.size) upperMeasure.notes = upperMeasure.notes.filter((note) => !moved.has(note));
        }
      };
      separateChordVoices(treble[0], treble[1]);
      separateChordVoices(bass[0], bass[1]);
      for (const part of voices) {
        const canonical = satb.get(part.voice);
        if (!canonical) continue;
        part.voice = canonical;
        for (const measure of part.measures) {
          measure.notes = measure.notes.map((note) => ({ ...note, voice: canonical }));
        }
      }
      for (let index = 0; index < events.length; index++) {
        const event = events[index];
        if (event.voiceScope !== 'all') {
          const canonical = satb.get(event.voiceScope);
          if (canonical) events[index] = { ...event, voiceScope: canonical };
        }
      }
    }
  }

  if (voices.length === 0) throw new MusicXmlParseError('Nenhuma nota ou pausa foi encontrada na partitura.');
  for (const voice of voices) {
    for (const measure of voice.measures) measure.durationTicks = measureSpan.get(measure.number) || undefined;
  }

  const defaults = findDirectChild(root, 'defaults');
  const pageLayout = defaults && findDirectChild(defaults, 'page-layout');
  const margins = pageLayout && findDirectChild(pageLayout, 'page-margins');
  const positive = (parent: XmlNode | undefined, tag: string) => {
    const n = Number(getDirectText(parent && findDirectChild(parent, tag)));
    return n > 0 && Number.isFinite(n) ? n : undefined;
  };
  const identification = findDirectChild(root, 'identification');
  const composer = identification && elementChildren(identification).find(child => child.tag === 'creator' && child.attrs.type === 'composer');
  const credits = elementChildren(root).filter(child => child.tag === 'credit').flatMap(child => elementChildren(child).filter(word => word.tag === 'credit-words'));
  const author = getDirectText(composer) || getDirectText(credits.find(word => word.attrs.justify === 'right'));
  const editorialTitle = getDirectText(credits.find(word => word.attrs.justify === 'center'));
  const editorialNumber = Number(getDirectText(credits.find(word => word.attrs.justify === 'left')));
  const displayTitle = editorialTitle && (title === 'Partitura sem título' || /^(hino|coro)\s*[- ]?\d+$/i.test(title)) ? editorialTitle : title;
  return {
    engraving: { width: positive(pageLayout, 'page-width'), height: positive(pageLayout, 'page-height'), leftMargin: positive(margins, 'left-margin'), rightMargin: positive(margins, 'right-margin'), topMargin: positive(margins, 'top-margin'), bottomMargin: positive(margins, 'bottom-margin') },
    id, title: displayTitle, ...(Number.isInteger(editorialNumber) && editorialNumber > 0 ? { number: editorialNumber } : {}), key: hymnKey ?? { tonic: 'C', accidental: 'natural', mode: 'maior' },
    timeSignature: hymnSignature ?? initialTime, divisions, voices, events,
    metadata: { source: origin, schemaVersion: 1, ...(author ? { composer: author } : {}) },
    traceability: traceability('identificado', origin),
  };
}
