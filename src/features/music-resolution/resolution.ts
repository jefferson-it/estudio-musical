/**
 * src/features/music-resolution/resolution.ts
 *
 * Resolução estrutural (Fase 2 — fatia 4).
 *
 * A partir do `Hymn` do modelo intermediário (fatia 2, em
 * `src/features/music-model/types.ts`), gera a linha do tempo de reprodução:
 * uma sequência linear, ordenada em ticks, de eventos pronta para o motor de
 * áudio das próximas fases.
 *
 * Saída pura e testável (dados, não som). Não toca React, Expo Router, telas,
 * CDN, catálogo nem áudio. Não introduz dependências.
 *
 * Regras de rastreabilidade (AGENTS.md seção 8):
 *  - nenhum elemento musical relevante descartado silenciosamente;
 *  - todo evento ancorado em `MusicalPosition`;
 *  - origem rastreável (`MusicalTraceability.source`);
 *  - eventos com status `nao-suportado` aparecem na timeline com marcador
 *    explícito, nunca somem;
 *  - transposição desloca alturas preservando posição e comportamento dos
 *    eventos (`MusicalPosition` inalterado).
 */

import type {
  Accidental,
  DynamicsLevel,
  Hymn,
  InterpretationEvent,
  Key,
  Measure,
  MusicalPosition,
  Note,
  Pitch,
  Step,
  TimeSignature,
  VoiceId,
} from '@/features/music-model/types';

// ---------------------------------------------------------------------------
// Tipos de saída
// ---------------------------------------------------------------------------

/**
 * Nível de dinâmica resolvido (valor absoluto para o motor de áudio).
 */
export type ResolvedDynamics = DynamicsLevel;

/** Ordem dos níveis de dinâmica, do mais fraco ao mais forte. */
const DYNAMICS_ORDER: ResolvedDynamics[] = [
  'ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff',
];

function dynamicsIndex(level: DynamicsLevel): number {
  return DYNAMICS_ORDER.indexOf(level);
}

/**
 * Interpola linearmente entre dois níveis de dinâmica (0 <= t <= 1).
 */
function interpolateDynamics(from: DynamicsLevel, to: DynamicsLevel, t: number): ResolvedDynamics {
  const i = dynamicsIndex(from);
  const j = dynamicsIndex(to);
  const value = i + (j - i) * t;
  const idx = Math.round(Math.min(Math.max(value, 0), DYNAMICS_ORDER.length - 1));
  return DYNAMICS_ORDER[idx];
}

/** Tipo de evento da linha do tempo. */
export type TimelineEventKind =
  | 'note'
  | 'rest'
  | 'chord'
  | 'repeat-jump'
  | 'volta-jump'
  | 'fermata-hold'
  | 'tempo-change'
  | 'dynamics-change'
  | 'unsupported';

/**
 * Um evento da linha do tempo de reprodução.
 *
 * - `ticks`: início absoluto do evento em ticks a partir do início da linha
 *   do tempo (fonte de verdade para ordenação).
 * - `durationTicks`: duração em ticks (0 para marcadores e saltos).
 * - `position`: âncora musical no hino (não muda por passagem/repetição).
 * - `passage`: qual passagem (1ª, 2ª …) pelo trecho repetido.
 */
export interface TimelineEvent {
  kind: TimelineEventKind;
  position: MusicalPosition;
  voice?: VoiceId;
  note?: Note;
  ticks: number;
  durationTicks: number;
  passage: number;
  bpm?: number;
  dynamics?: ResolvedDynamics;
  /** Quando verdadeiro, o elemento não é suportado pelo motor de áudio. */
  unsupported?: boolean;
  /** Para `repeat-jump` / `volta-jump`: compasso alvo do salto. */
  jumpToMeasure?: number;
  /** Para `fermata-hold` (e notas com fermata): extensão em ticks. */
  holdTicks?: number;
  /** Para `unsupported`: tipo original do evento de interpretação. */
  originalKind?: string;
  /** Origem rastreável do elemento. */
  source: string;
}

/** A linha do tempo completa de reprodução de um hino. */
export interface PlaybackTimeline {
  /** Eventos ordenados por `ticks`. */
  events: TimelineEvent[];
  /** Duração total da linha do tempo em ticks. */
  totalTicks: number;
}

// ---------------------------------------------------------------------------
// Constantes de convenção (documentadas; não são requisitos musicais fixos)
// ---------------------------------------------------------------------------

/** BPM assumido antes de qualquer marcação de andamento explícita. */
const DEFAULT_BPM = 60;
/** Extensão padrão de uma fermata quando `holdTicks` não indicado (uma quarta). */
const DEFAULT_FERMATA_HOLD_QUARTERS = 1;
/** Ritardando / poco-rall / accelerando sem andamento-alvo: desvio em BPM. */
const DEFAULT_RITARDANDO_DELTA = 12;
const DEFAULT_POCO_RALL_DELTA = 6;
const DEFAULT_ACCELERANDO_DELTA = 12;

/** Limite de passagens do loop de expansão (evita loops infinitos de ritornello). */
const MAX_STEPS = 100_000;

// ---------------------------------------------------------------------------
// Helpers de posição/duração
// ---------------------------------------------------------------------------

const STEP_PC: Record<Step, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACC_VALUE: Record<Accidental, number> = {
  natural: 0, sharp: 1, 'double-sharp': 2, flat: -1, 'double-flat': -2,
};
const PC_TO_PITCH: Record<number, { step: Step; accidental: Accidental }> = {
  0: { step: 'C', accidental: 'natural' },
  1: { step: 'C', accidental: 'sharp' },
  2: { step: 'D', accidental: 'natural' },
  3: { step: 'D', accidental: 'sharp' },
  4: { step: 'E', accidental: 'natural' },
  5: { step: 'F', accidental: 'natural' },
  6: { step: 'F', accidental: 'sharp' },
  7: { step: 'G', accidental: 'natural' },
  8: { step: 'G', accidental: 'sharp' },
  9: { step: 'A', accidental: 'natural' },
  10: { step: 'A', accidental: 'sharp' },
  11: { step: 'B', accidental: 'natural' },
};

/** Ticks de uma batida para esta clave. */
function ticksPerBeatOf(ts: TimeSignature, divisions: number): number {
  return divisions * (4 / ts.beatType);
}

/** Ticks totais de um compasso. */
function measureTicks(ts: TimeSignature, divisions: number): number {
  return ts.beats * ticksPerBeatOf(ts, divisions);
}

/** Offset em ticks de uma posição dentro do seu compasso. */
function offsetOf(position: MusicalPosition, ts: TimeSignature, divisions: number): number {
  return (position.beat - 1) * ticksPerBeatOf(ts, divisions) + position.offset;
}

// ---------------------------------------------------------------------------
// Transposição
// ---------------------------------------------------------------------------

/**
 * Transpõe uma altura em `semitones` semitons (matemática cromática, com
 * normalização da acidental para a tabela sustenido/natural).
 */
function transposePitch(
  pitch: Pitch,
  semitones: number,
): { step: Step; octave: number; accidental: Accidental } {
  const midi =
    (pitch.octave + 1) * 12 + STEP_PC[pitch.step] + ACC_VALUE[pitch.accidental] + semitones;
  const newOctave = Math.floor(midi / 12) - 1;
  const pc = ((midi % 12) + 12) % 12;
  return { ...PC_TO_PITCH[pc], octave: newOctave };
}

/**
 * Transpõe todo o hino: desloca as alturas das notas preservando
 * **posição e comportamento dos eventos** (dinâmicas, fermatas, repetições,
 * casas alternativas, articulações). O `MusicalPosition` de cada evento e
 * nota permanece inalterado. Não muta o hino de entrada.
 */
export function transpose(hymn: Hymn, semitones: number): Hymn {
  if (semitones === 0) return hymn;
  if (!Number.isInteger(semitones)) throw new Error('A transposição deve ser expressa em semitons inteiros.');
  function transposeKey(key: Key): Key {
    const tonic = transposePitch({ step: key.tonic, octave: 4, accidental: key.accidental }, semitones);
    return { ...key, tonic: tonic.step, accidental: tonic.accidental };
  }

  return {
    ...hymn,
    key: transposeKey(hymn.key),
    voices: hymn.voices.map((voice) => ({
      ...voice,
      measures: voice.measures.map((measure) => ({
        ...measure,
        key: measure.key ? transposeKey(measure.key) : undefined,
        notes: measure.notes.map((note) =>
          note.kind === 'note' && note.pitch
            ? { ...note, pitch: transposePitch(note.pitch, semitones) }
            : note,
        ),
      })),
    })),
    events: [...hymn.events], // posições e comportamento inalterados
    metadata: {
      ...hymn.metadata,
      source: `${hymn.metadata.source} | transposta +${semitones} semitons`,
    },
  };
}

// ---------------------------------------------------------------------------
// Segmentos de andamento (BPM) e dinâmica
// ---------------------------------------------------------------------------

type Mark = { event: InterpretationEvent; tick: number; endTick?: number };
type EffectiveTempo = { tick: number; bpm: number };
type RepeatRegion = { start: number; end: number; count: number };

function chooseDynamics(marks: Mark[], tick: number, voice?: VoiceId): DynamicsLevel {
  let level: DynamicsLevel = 'mf';
  let currentTick = -1;
  let scoped = false;
  for (const { event, tick: at, endTick } of marks) {
    if (at > tick) break;
    if (event.traceability.status === 'nao-suportado' || (event.voiceScope !== 'all' && event.voiceScope !== voice)) continue;
    const local = event.voiceScope !== 'all';
    if (at === currentTick && scoped && !local) continue;
    if (event.kind === 'dynamics') {
      level = event.level;
    } else if (event.kind === 'crescendo' || event.kind === 'diminuendo' || event.kind === 'diminuendo-end') {
      const span = endTick;
      level = span == null ? event.from : tick >= span ? event.to
        : interpolateDynamics(event.from, event.to, (tick - at) / (span - at));
    } else {
      continue;
    }
    currentTick = at;
    scoped = local;
  }
  return level;
}

function repeatRegions(grid: Measure[]): RepeatRegion[] {
  const regions: RepeatRegion[] = [];
  const stack: { index: number; count?: number }[] = [];
  let implicit = 0;
  for (let index = 0; index < grid.length; index++) {
    const start = grid[index].repeats.find(({ kind }) => kind === 'start' || kind === 'forward');
    const stop = grid[index].repeats.find(({ kind }) => kind === 'stop');
    if (start) stack.push({ index, count: start.times });
    if (stop) {
      const open = stack.pop();
      regions.push({ start: open?.index ?? implicit, end: index, count: stop.times ?? open?.count ?? 2 });
      implicit = index + 1;
    }
  }
  return regions;
}

export function resolveTimeline(hymn: Hymn): PlaybackTimeline {
  const { divisions } = hymn;
  const events: TimelineEvent[] = [];
  const measures = new Map<number, Measure>();
  for (const part of hymn.voices) {
    for (const measure of part.measures) {
      const previous = measures.get(measure.number);
      if (!previous) {
        measures.set(measure.number, { ...measure, notes: [...measure.notes] });
      } else {
        previous.notes.push(...measure.notes);
        if (previous.repeats.length === 0) previous.repeats = measure.repeats;
        if (previous.voltas.length === 0) previous.voltas = measure.voltas;
      }
    }
  }
  const grid = [...measures.values()].sort((a, b) => a.number - b.number);
  if (!grid.length) return { events, totalTicks: 0 };
  const indexByNumber = new Map(grid.map(({ number }, index) => [number, index]));
  const offsets = new Map<number, number>();
  const durations = new Map<number, number>();
  const signatureOf = (measure: Measure) => measure.timeSignature ?? hymn.timeSignature;
  let staticEnd = 0;
  for (const measure of grid) {
    offsets.set(measure.number, staticEnd);
    const duration = measure.durationTicks ?? measureTicks(signatureOf(measure), divisions);
    durations.set(measure.number, duration);
    staticEnd += duration;
  }
  const absoluteAt = (position: MusicalPosition) => {
    const measure = measures.get(position.measure);
    return measure ? offsets.get(measure.number)! + offsetOf(position, signatureOf(measure), divisions) : null;
  };

  const marks: Mark[] = [];
  const byMeasure = new Map<number, Mark[]>();
  for (const event of hymn.events) {
    const tick = absoluteAt(event.position);
    if (tick === null) continue;
    const mark: Mark = { event, tick };
    const bucket = byMeasure.get(event.position.measure) ?? [];
    bucket.push(mark);
    byMeasure.set(event.position.measure, bucket);
    marks.push(mark);
    if (event.kind === 'crescendo' || event.kind === 'diminuendo' || event.kind === 'diminuendo-end') {
      const end = absoluteAt(event.endPosition);
      if (end != null && end > tick) mark.endTick = end;
    }
  }
  marks.sort((a, b) => a.tick - b.tick);
  const tempos: EffectiveTempo[] = marks.flatMap(({ event, tick }) =>
    event.kind === 'tempo' && event.voiceScope === 'all' && event.traceability.status !== 'nao-suportado' ? [{ tick, bpm: event.bpm }] : []);
  const ramps = marks.flatMap(({ event, tick }) => {
    if (event.traceability.status === 'nao-suportado' || event.voiceScope !== 'all' ||
        !['poco-rall', 'ritardando', 'accelerando'].includes(event.kind)) return [];
    const start = tempos.findLast((tempo) => tempo.tick <= tick)?.bpm ?? DEFAULT_BPM;
    const next = tempos.find((tempo) => tempo.tick > tick);
    const delta = event.kind === 'accelerando' ? DEFAULT_ACCELERANDO_DELTA
      : event.kind === 'poco-rall' ? -DEFAULT_POCO_RALL_DELTA : -DEFAULT_RITARDANDO_DELTA;
    return [{ tick, end: next?.tick ?? staticEnd, start, target: next?.bpm ?? Math.max(20, start + delta) }];
  });
  function bpmAt(tick: number): number {
    const ramp = ramps.findLast(({ tick: start, end }) => tick >= start && tick < end);
    if (ramp) return ramp.start + (ramp.target - ramp.start) * (tick - ramp.tick) / (ramp.end - ramp.tick);
    return tempos.findLast((tempo) => tempo.tick <= tick)?.bpm ?? DEFAULT_BPM;
  }

  const regions = repeatRegions(grid);
  const passOf = new Map<RepeatRegion, number>();
  const ritornellos = new Set<InterpretationEvent>();
  const endingNumbers: Set<number>[] = [];
  const activeEndings = new Set<number>();
  for (const measure of grid) {
    for (const ending of measure.voltas) if (ending.type === 'start') activeEndings.add(ending.number);
    endingNumbers.push(new Set(activeEndings));
    for (const ending of measure.voltas) if (ending.type === 'stop') activeEndings.delete(ending.number);
  }

  let index = 0;
  let cursor = 0;
  let lastPass = 1;
  let steps = 0;
  while (index < grid.length) {
    if (++steps > MAX_STEPS) throw new Error('A estrutura de repetições excede o limite de execução.');
    const measure = grid[index];
    const signature = signatureOf(measure);
    const duration = durations.get(measure.number)!;
    const staticAt = offsets.get(measure.number)!;
    const region = regions.find(({ start, end }) => index >= start && index <= end);
    const passage = region ? passOf.get(region) ?? 1 : endingNumbers[index].size > 0 ? lastPass : 1;
    const plays = endingNumbers[index].size === 0 || endingNumbers[index].has(passage);
    const measureMarks = byMeasure.get(measure.number) ?? [];
    const positionAtStart = { measure: measure.number, beat: 1, offset: 0 };
    const localAt = (position: MusicalPosition) => offsetOf(position, signature, divisions);
    let targetIndex: number | undefined;
    let playedDuration = duration;

    if (plays) {
      const holds = new Map<number, number>();
      function scopeOf(event: InterpretationEvent, note: Note) {
        return event.voiceScope === 'all' || event.voiceScope === note.voice;
      }
      for (const { event } of measureMarks) {
        if (event.kind !== 'fermata' || event.traceability.status === 'nao-suportado') continue;
        const matching = measure.notes.filter((note) => scopeOf(event, note) && localAt(note.position) === localAt(event.position));
        const end = localAt(event.position) + Math.max(0, ...matching.map(({ duration: noteDuration }) => noteDuration.ticks));
        holds.set(end, Math.max(holds.get(end) ?? 0, event.holdTicks ?? DEFAULT_FERMATA_HOLD_QUARTERS * divisions));
      }
      const delay = (at: number, includeAt: boolean) => [...holds.entries()].reduce((sum, [holdAt, extra]) =>
        holdAt < at || (includeAt && holdAt === at) ? sum + extra : sum, 0);
      const elapsed = (at: number) => at + delay(at, true);
      const jumps = measureMarks
        .filter(({ event }) => event.kind === 'ritornello' && event.traceability.status !== 'nao-suportado' && !ritornellos.has(event))
        .sort((a, b) => a.tick - b.tick);
      const jump = jumps[0]?.event;
      if (jump?.kind === 'ritornello' && jump.returnToMeasure !== undefined) {
        targetIndex = indexByNumber.get(jump.returnToMeasure);
        if (targetIndex !== undefined) {
          ritornellos.add(jump);
          playedDuration = localAt(jump.position);
        }
      }

      // Emite andamento em cada tempo da partitura e em cada indicação explícita.
      // A rede de pontos aproxima rampas contínuas por trechos de andamento constante.
      const bpmPositions = new Map<number, MusicalPosition>([[0, positionAtStart]]);
      for (let beat = 2; beat <= signature.beats; beat++) {
        const position = { measure: measure.number, beat, offset: 0 };
        bpmPositions.set(localAt(position), position);
      }
      for (const { event } of measureMarks) {
        if (event.kind === 'tempo' || ['poco-rall', 'ritardando', 'accelerando'].includes(event.kind)) {
          bpmPositions.set(localAt(event.position), event.position);
        }
      }
      for (const [at, position] of bpmPositions) {
        if (at < playedDuration) events.push({ kind: 'tempo-change', position, ticks: cursor + elapsed(at),
          durationTicks: 0, passage, bpm: bpmAt(staticAt + at), source: 'andamento-resolvido' });
      }

      for (const { event } of measureMarks) {
        const at = localAt(event.position);
        if (at > playedDuration) continue;
        const base = { position: event.position, ticks: cursor + elapsed(at), durationTicks: 0, passage,
          voice: event.voiceScope === 'all' ? undefined : event.voiceScope, source: event.traceability.source };
        if (event.traceability.status === 'nao-suportado' || event.kind === 'unsupported' || event.kind === 'pause' ||
            (event.kind === 'ritornello' && event.returnToMeasure === undefined) ||
            (event.kind === 'articulation' && !['staccato', 'accent', 'marcato'].includes(event.type))) {
          events.push({ ...base, kind: 'unsupported', unsupported: true, originalKind: event.kind === 'unsupported' ? event.element : event.kind });
        } else if (event.kind === 'fermata') {
          const holdTicks = event.holdTicks ?? DEFAULT_FERMATA_HOLD_QUARTERS * divisions;
          events.push({ ...base, kind: 'fermata-hold', durationTicks: holdTicks, holdTicks });
        } else if (event.kind === 'dynamics') {
          events.push({ ...base, kind: 'dynamics-change', dynamics: event.level });
        }
      }

      for (const note of measure.notes) {
        const at = localAt(note.position);
        if (at >= playedDuration && note.duration.ticks > 0) continue;
        const unsupported = note.traceability.status === 'nao-suportado';
        const end = Math.min(at + note.duration.ticks, playedDuration);
        const length = Math.max(0, end + delay(end, true) - elapsed(at));
        events.push({ kind: unsupported ? 'unsupported' : note.kind, note, voice: note.voice, position: note.position,
          ticks: cursor + elapsed(at), durationTicks: length, passage, bpm: bpmAt(staticAt + at),
          dynamics: chooseDynamics(marks, staticAt + at, note.voice), source: note.traceability.source, unsupported });
      }
      cursor += elapsed(playedDuration);
      if (targetIndex !== undefined && jump) {
        events.push({ kind: 'repeat-jump', position: jump.position, passage, ticks: cursor,
          durationTicks: 0, source: jump.traceability.source, jumpToMeasure: grid[targetIndex].number });
        passOf.clear();
        index = targetIndex;
        continue;
      }
    }

    const endingRegion = regions.find(({ end }) => end === index);
    if (endingRegion) {
      const pass = passOf.get(endingRegion) ?? 1;
      lastPass = pass;
      if (pass < endingRegion.count) {
        passOf.set(endingRegion, pass + 1);
        for (const inner of regions) {
          if (inner !== endingRegion && inner.start >= endingRegion.start && inner.end <= endingRegion.end) passOf.delete(inner);
        }
        events.push({ kind: endingNumbers[index].size ? 'volta-jump' : 'repeat-jump', position: positionAtStart,
          passage: pass, ticks: cursor, durationTicks: 0, source: 'repetição-MusicXML', jumpToMeasure: grid[endingRegion.start].number });
        index = endingRegion.start;
        continue;
      }
      passOf.delete(endingRegion);
    }
    index++;
  }

  events.sort((a, b) => a.ticks - b.ticks);
  return { events, totalTicks: cursor };
}
