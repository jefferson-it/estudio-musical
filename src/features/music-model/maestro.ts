import type {
  ArticulationType, DynamicsLevel, Hymn, InterpretationEvent, MusicalPosition, VoiceId, VoiceName, VoiceScope,
} from './types';

const DYNAMICS = new Set<DynamicsLevel>(['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff']);
const ARTICULATIONS = new Set<ArticulationType>(['staccato', 'legato', 'accent', 'tenuto', 'marcato', 'slur-start', 'slur-stop']);
const SATB = new Set<VoiceName>(['soprano', 'contralto', 'tenor', 'baixo']);
const RAMP_KINDS = ['crescendo', 'diminuendo', 'diminuendo-end', 'poco-rall', 'ritardando', 'accelerando'];

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function positive(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function comparePosition(a: MusicalPosition, b: MusicalPosition): number {
  return a.measure - b.measure || a.beat - b.beat || (Math.abs(a.offset - b.offset) < 0.0001 ? 0 : a.offset - b.offset);
}

function anchor(value: unknown, hymn: Hymn, scope: VoiceScope): MusicalPosition {
  const position = record(value);
  if (!position || !positive(position.measure) || !Number.isInteger(position.measure) ||
      !positive(position.beat) || !Number.isInteger(position.beat) ||
      typeof position.subdivision !== 'number' || !Number.isFinite(position.subdivision) ||
      position.subdivision < 0 || position.subdivision >= 1) {
    throw new Error('Use compasso e tempo inteiros e subdivisão entre 0 (inclusive) e 1 (exclusive).');
  }
  const parts = scope === 'all' ? hymn.voices : hymn.voices.filter(({ voice }) => voice === scope);
  const measure = parts.flatMap(({ measures }) => measures).find(({ number }) => number === position.measure);
  const signature = measure?.timeSignature ?? hymn.timeSignature;
  const ticksPerBeat = hymn.divisions * 4 / signature.beatType;
  const at = (position.beat - 1 + position.subdivision) * ticksPerBeat;
  if (!measure || position.beat > signature.beats || at > (measure.durationTicks ?? signature.beats * ticksPerBeat)) {
    throw new Error('A indicação está fora do compasso ou da voz da partitura.');
  }
  return { measure: position.measure, beat: position.beat, offset: position.subdivision * ticksPerBeat };
}

function readEvent(value: unknown, hymn: Hymn): InterpretationEvent {
  const event = record(value);
  if (!event || typeof event.kind !== 'string' || !event.kind.trim()) throw new Error('Tipo de indicação ausente.');
  const source = record(event.source);
  if (!source || typeof source.document !== 'string' || !source.document.trim() ||
      !positive(source.page) || !Number.isInteger(source.page)) {
    throw new Error('Documento e número da página do Maestro são obrigatórios.');
  }
  const voiceScope = event.voiceScope as VoiceScope;
  if (voiceScope !== 'all' && !hymn.voices.some(({ voice }) => voice === voiceScope)) {
    throw new Error('Escopo de voz ausente ou inexistente na partitura.');
  }
  const position = anchor(event.position, hymn, voiceScope);
  const base = { position, voiceScope, traceability: { status: 'representado' as const, source: `${source.document}:página ${source.page}` } };
  const unsupported = () => ({
    ...base, kind: 'unsupported' as const, element: event.kind as string,
    ...(typeof event.notation === 'string' ? { notation: event.notation } : {}),
    traceability: { ...base.traceability, status: 'nao-suportado' as const },
  });

  switch (event.kind) {
    case 'dynamics':
      if (!DYNAMICS.has(event.level as DynamicsLevel)) return unsupported();
      return { ...base, kind: event.kind, level: event.level as DynamicsLevel };
    case 'crescendo':
    case 'diminuendo':
    case 'diminuendo-end': {
      if (!DYNAMICS.has(event.from as DynamicsLevel) || !DYNAMICS.has(event.to as DynamicsLevel)) return unsupported();
      const endPosition = anchor(event.endPosition, hymn, voiceScope);
      if (comparePosition(position, endPosition) >= 0) throw new Error('O fim do regulador deve suceder o início.');
      return { ...base, kind: event.kind, from: event.from as DynamicsLevel, to: event.to as DynamicsLevel, endPosition };
    }
    case 'tempo':
      if (voiceScope !== 'all' || !positive(event.bpm)) return unsupported();
      return { ...base, kind: event.kind, bpm: event.bpm };
    case 'fermata':
      if (event.holdTicks !== undefined && !positive(event.holdTicks)) return unsupported();
      return { ...base, kind: event.kind, holdTicks: event.holdTicks };
    case 'ritornello':
      if (voiceScope !== 'all' || !positive(event.returnToMeasure) ||
          !hymn.voices.some(({ measures }) => measures.some(({ number }) => number === event.returnToMeasure))) return unsupported();
      return { ...base, kind: event.kind, returnToMeasure: event.returnToMeasure };
    case 'articulation':
      if (!ARTICULATIONS.has(event.type as ArticulationType)) return unsupported();
      return { ...base, kind: event.kind, type: event.type as ArticulationType };
    case 'poco-rall':
    case 'ritardando':
    case 'accelerando':
      return voiceScope === 'all' ? { ...base, kind: event.kind } : unsupported();
    case 'pause':
      return { ...base, kind: event.kind };
    default:
      return unsupported();
  }
}

function lane(event: InterpretationEvent): string {
  if (RAMP_KINDS.includes(event.kind)) return ['crescendo', 'diminuendo', 'diminuendo-end'].includes(event.kind)
    ? 'dynamic-ramp' : 'tempo-ramp';
  return event.kind === 'articulation' ? `articulation:${event.type}` : event.kind;
}

function mapVoices(hymn: Hymn, input: unknown): Hymn {
  if (input === undefined) return hymn;
  const mapping = record(input);
  if (!mapping) throw new Error('Mapa de vozes inválido.');
  const targets = new Map<VoiceId, VoiceId>();
  for (const [source, target] of Object.entries(mapping)) {
    if (!hymn.voices.some(({ voice }) => voice === source) || !SATB.has(target as VoiceName)) {
      throw new Error('O mapa de vozes deve associar uma trilha MusicXML presente a uma voz SATB.');
    }
    targets.set(source as VoiceId, target as VoiceName);
  }
  function mapped(voice: VoiceId): VoiceId { return targets.get(voice) ?? voice; }
  if (new Set(hymn.voices.map(({ voice }) => mapped(voice))).size !== hymn.voices.length) {
    throw new Error('O mapa de vozes atribui o mesmo nome SATB a mais de uma trilha.');
  }
  return {
    ...hymn,
    voices: hymn.voices.map((part) => ({
      ...part, voice: mapped(part.voice),
      measures: part.measures.map((measure) => ({
        ...measure, notes: measure.notes.map((note) => ({ ...note, voice: mapped(note.voice) })),
      })),
    })),
    events: hymn.events.map((event) => event.voiceScope === 'all' ? event : { ...event, voiceScope: mapped(event.voiceScope) }),
  };
}

export function applyMaestroInterpretation(hymn: Hymn, payload: unknown, expectedHymnId: string): Hymn {
  const interpretation = record(payload);
  if (interpretation?.schemaVersion !== 1 || interpretation.hymnId !== expectedHymnId || !Array.isArray(interpretation.events)) {
    throw new Error('Interpretação incompatível com o hino solicitado.');
  }
  const mapped = mapVoices(hymn, interpretation.voiceMap);
  const maestro = interpretation.events.map((event, index) => {
    try { return readEvent(event, mapped); }
    catch (error) { throw new Error(`Indicação ${index + 1} do Maestro: ${(error as Error).message}`); }
  });
  const overrides = [...(mapped.interpretationOverrides ?? [])];
  const original = mapped.events.filter((score) => {
    const replacement = maestro.find((event) => event.kind !== 'unsupported' && lane(event) === lane(score)
      && event.voiceScope === score.voiceScope && comparePosition(event.position, score.position) === 0);
    if (replacement) overrides.push({ score, maestro: replacement });
    return !replacement;
  });
  return {
    ...mapped, interpretationOverrides: overrides,
    events: [...original, ...maestro].sort((a, b) => comparePosition(a.position, b.position)),
  };
}
