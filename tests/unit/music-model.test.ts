import type {
  Accidental,
  ArticulationType,
  DynamicsLevel,
  DurationType,
  Hymn,
  InterpretationEvent,
  KeyMode,
  MusicalPosition,
  RepeatMarkerKind,
  Step,
  TraceabilityStatus,
  VoiceName,
  VoiceScope,
} from '@/features/music-model/types';
import type {
  Duration,
  Key,
  Measure,
  MusicalTraceability,
  Note,
  Pitch,
  RepeatMarker,
  TimeSignature,
  Tuplet,
  VoicePart,
  Volta,
} from '@/features/music-model/types';

function traceability(
  status: TraceabilityStatus = 'representado',
  source: string = 'sintético',
): MusicalTraceability {
  return { status, source };
}

function position(
  measure: number,
  beat: number,
  offset: number = 0,
): MusicalPosition {
  return { measure, beat, offset };
}

function pitch(
  step: Step = 'C',
  octave: number = 4,
  accidental: Accidental = 'natural',
): Pitch {
  return { step, octave, accidental };
}

function duration(
  type: DurationType = 'quarter',
  ticks: number | null = null,
  dots: number = 0,
): Duration {
  return { type, dots, ticks: ticks ?? 1 };
}

function note(
  overrides: Partial<Note> = {},
): Note {
  return {
    kind: 'note',
    pitch: pitch(),
    duration: duration(),
    voice: 'soprano',
    position: position(1, 1),
    traceability: traceability(),
    ...overrides,
  };
}

function key(overrides: Partial<Key> = {}): Key {
  return {
    tonic: 'C',
    accidental: 'natural',
    mode: 'maior',
    ...overrides,
  };
}

function timeSignature(
  overrides: Partial<TimeSignature> = {},
): TimeSignature {
  return { beats: 4, beatType: 4, ...overrides };
}

function measure(overrides: Partial<Measure> = {}): Measure {
  return {
    number: 1,
    notes: [note()],
    repeats: [],
    voltas: [],
    ...overrides,
  };
}

function voicePart(overrides: Partial<VoicePart> = {}): VoicePart {
  return {
    voice: 'soprano',
    measures: [measure()],
    ...overrides,
  };
}

function hymn(overrides: Partial<Hymn> = {}): Hymn {
  return {
    id: 'hino-sintetico-001',
    title: 'Hino Sintético',
    key: key(),
    timeSignature: timeSignature(),
    divisions: 4,
    voices: [voicePart()],
    events: [],
    metadata: { source: 'sintético', schemaVersion: 1 },
    traceability: traceability(),
    ...overrides,
  };
}

function repeatMarker(
  overrides: Partial<RepeatMarker> = {},
): RepeatMarker {
  return { kind: 'start' as RepeatMarkerKind, ...overrides };
}

function volta(overrides: Partial<Volta> = {}): Volta {
  return { number: 1, type: 'start', ...overrides };
}

function tuplet(overrides: Partial<Tuplet> = {}): Tuplet {
  return { actual: 3, normal: 2, ...overrides };
}

function buildEvent(
  overrides: Partial<InterpretationEvent> = {},
): InterpretationEvent {
  return {
    kind: 'dynamics',
    position: position(1, 1),
    voiceScope: 'all',
    traceability: traceability(),
    level: 'mf',
    ...overrides,
  } as InterpretationEvent;
}

describe('modelo de domínio musical (fatia 2)', () => {
  describe('hino', () => {
    it('cria um hino com metadados, tom, compasso e resolução rítmica', () => {
      const h = hymn({
        number: 7,
        title: 'Grande Deus',
        key: key({ tonic: 'G', mode: 'maior' as KeyMode }),
        timeSignature: timeSignature({ beats: 3, beatType: 4 }),
        divisions: 4,
      });

      expect(h.id).toBe('hino-sintetico-001');
      expect(h.number).toBe(7);
      expect(h.title).toBe('Grande Deus');
      expect(h.key).toEqual({ tonic: 'G', accidental: 'natural', mode: 'maior' });
      expect(h.timeSignature).toEqual({ beats: 3, beatType: 4 });
      expect(h.divisions).toBe(4);
      expect(h.traceability.source).toBe('sintético');
    });

    it('mantém rastreabilidade no hino e nas partes de voz', () => {
      const h = hymn({
        voices: [
          voicePart({ voice: 'soprano' }),
          voicePart({ voice: 'contralto' }),
          voicePart({ voice: 'tenor' }),
          voicePart({ voice: 'baixo' }),
          voicePart({ voice: 'voice-5' }),
        ],
      });

      expect(h.voices).toHaveLength(5);
      expect(h.voices.map((v) => v.voice)).toEqual([
        'soprano',
        'contralto',
        'tenor',
        'baixo',
        'voice-5',
      ]);
      expect(h.traceability.status).toBe('representado');
    });
  });

  describe('compassos e notas', () => {
    it('cria compasso com anacronota, notas e mudança de compasso', () => {
      const m: Measure = {
        number: 1,
        timeSignature: timeSignature({ beats: 6, beatType: 8 }),
        notes: [
          note({ kind: 'rest', duration: duration('eighth', 2) }),
          note({
            kind: 'note',
            pitch: pitch('E', 5, 'sharp'),
            duration: duration('quarter', 4),
            position: position(1, 2),
            tie: 'start',
            tuplet: tuplet({ actual: 3, normal: 2 }),
          }),
        ],
        repeats: [repeatMarker({ kind: 'start' })],
        voltas: [volta({ number: 1, type: 'start' })],
      };

      expect(m.number).toBe(1);
      expect(m.timeSignature).toEqual({ beats: 6, beatType: 8 });
      expect(m.notes).toHaveLength(2);
      expect(m.notes[0].kind).toBe('rest');
      expect(m.notes[1].pitch).toEqual({ step: 'E', octave: 5, accidental: 'sharp' });
      expect(m.notes[1].duration.ticks).toBe(4);
      expect(m.notes[1].tie).toBe('start');
      expect(m.notes[1].tuplet).toEqual({ actual: 3, normal: 2 });
      expect(m.repeats).toHaveLength(1);
      expect(m.voltas).toHaveLength(1);
      expect(m.notes[1].position).toEqual({ measure: 1, beat: 2, offset: 0 });
    });

    it('anota tercina e quiáltera nas notas', () => {
      const tercina = note({ tuplet: tuplet({ actual: 3, normal: 2 }) });
      const qualtera = note({ tuplet: tuplet({ actual: 5, normal: 4 }) });

      expect(tercina.tuplet).toEqual({ actual: 3, normal: 2 });
      expect(qualtera.tuplet).toEqual({ actual: 5, normal: 4 });
    });

    it('marca repetição e casas alternativas (volta)', () => {
      const m = measure({
        repeats: [
          repeatMarker({ kind: 'start' }),
          repeatMarker({ kind: 'stop', times: 2 }),
        ],
        voltas: [volta({ number: 1 }), volta({ number: 2, type: 'stop' })],
      });

      expect(m.repeats).toHaveLength(2);
      expect(m.repeats[1]).toEqual({ kind: 'stop', times: 2 });
      expect(m.voltas).toEqual([
        { number: 1, type: 'start' },
        { number: 2, type: 'stop' },
      ]);
    });
  });

  describe('eventos de interpretação do Hinário do Maestro', () => {
    const basePosition = position(3, 2, 1);
    const voiceScope: VoiceScope = 'tenor';

    it('dinâmica pontual', () => {
      const e = buildEvent({
        kind: 'dynamics',
        level: 'f' as DynamicsLevel,
        position: basePosition,
        voiceScope,
      });
      expect(e.kind).toBe('dynamics');
      expect((e as Extract<InterpretationEvent, { kind: 'dynamics' }>).level).toBe('f');
      expect(e.position).toEqual(basePosition);
      expect(e.voiceScope).toBe('tenor');
    });

    it('crescendo', () => {
      const e = buildEvent({
        kind: 'crescendo',
        from: 'p' as DynamicsLevel,
        to: 'f' as DynamicsLevel,
        endPosition: position(5, 1),
        position: basePosition,
      });
      expect(e.kind).toBe('crescendo');
      expect((e as Extract<InterpretationEvent, { kind: 'crescendo' }>).from).toBe('p');
      expect((e as Extract<InterpretationEvent, { kind: 'crescendo' }>).to).toBe('f');
      expect((e as Extract<InterpretationEvent, { kind: 'crescendo' }>).endPosition).toEqual(
        position(5, 1),
      );
    });

    it('diminuendo', () => {
      const e = buildEvent({
        kind: 'diminuendo',
        from: 'f' as DynamicsLevel,
        to: 'p' as DynamicsLevel,
        endPosition: position(6, 1),
        position: basePosition,
      });
      expect(e.kind).toBe('diminuendo');
      expect((e as Extract<InterpretationEvent, { kind: 'diminuendo' }>).from).toBe('f');
      expect((e as Extract<InterpretationEvent, { kind: 'diminuendo' }>).to).toBe('p');
    });

    it('diminuendo no fim do hino', () => {
      const e = buildEvent({
        kind: 'diminuendo-end',
        from: 'mf' as DynamicsLevel,
        to: 'pp' as DynamicsLevel,
        endPosition: position(12, 4),
        position: position(11, 4),
      });
      expect(e.kind).toBe('diminuendo-end');
      expect((e as Extract<InterpretationEvent, { kind: 'diminuendo-end' }>).to).toBe('pp');
    });

    it('fermata', () => {
      const e = buildEvent({
        kind: 'fermata',
        holdTicks: 8,
        position: basePosition,
        voiceScope: 'all',
      });
      expect(e.kind).toBe('fermata');
      expect((e as Extract<InterpretationEvent, { kind: 'fermata' }>).holdTicks).toBe(8);
    });

    it('ritornello', () => {
      const e = buildEvent({
        kind: 'ritornello',
        returnToMeasure: 2,
        position: basePosition,
      });
      expect(e.kind).toBe('ritornello');
      expect((e as Extract<InterpretationEvent, { kind: 'ritornello' }>).returnToMeasure).toBe(2);
    });

    it('poco rallentando', () => {
      const e = buildEvent({ kind: 'poco-rall', position: basePosition });
      expect(e.kind).toBe('poco-rall');
    });

    it('ritardando', () => {
      const e = buildEvent({ kind: 'ritardando', position: basePosition });
      expect(e.kind).toBe('ritardando');
    });

    it('accelerando', () => {
      const e = buildEvent({ kind: 'accelerando', position: basePosition });
      expect(e.kind).toBe('accelerando');
    });

    it('articulação', () => {
      const e = buildEvent({
        kind: 'articulation',
        type: 'staccato' as ArticulationType,
        position: basePosition,
      });
      expect(e.kind).toBe('articulation');
      expect((e as Extract<InterpretationEvent, { kind: 'articulation' }>).type).toBe(
        'staccato',
      );
    });

    it('andamento (tempo/BPM)', () => {
      const e = buildEvent({
        kind: 'tempo',
        bpm: 72,
        position: basePosition,
      });
      expect(e.kind).toBe('tempo');
      expect((e as Extract<InterpretationEvent, { kind: 'tempo' }>).bpm).toBe(72);
    });

    it('pausa', () => {
      const e = buildEvent({ kind: 'pause', position: basePosition });
      expect(e.kind).toBe('pause');
    });

    it('todo evento tem posição, escopo de voz, origem e status', () => {
      const events: InterpretationEvent[] = [
        buildEvent({ kind: 'dynamics' }),
        buildEvent({ kind: 'fermata' }),
        buildEvent({ kind: 'tempo', bpm: 60 }),
        buildEvent({ kind: 'pause' }),
      ];

      for (const e of events) {
        expect(e.position).toEqual(expect.objectContaining({ measure: expect.any(Number) }));
        expect(['all', 'soprano', 'contralto', 'tenor', 'baixo', 'voice-1']).toContain(
          e.voiceScope,
        );
        expect(typeof e.traceability.source).toBe('string');
        expect([
          'identificado',
          'representado',
          'validado',
          'suportado',
          'testado',
          'nao-suportado',
        ]).toContain(e.traceability.status);
      }
    });
  });

  describe('regra de não descarte silencioso', () => {
    it('um elemento com status nao-suportado permanece no modelo e é sinalizado', () => {
      const h = hymn({
        events: [
          buildEvent({ kind: 'dynamics', level: 'f' as DynamicsLevel }),
          buildEvent({
            kind: 'ritornello',
            traceability: traceability('nao-suportado', 'sintético:linha 14'),
          }),
        ],
      });

      // Nenhum elemento some: os dois eventos estão presentes.
      expect(h.events).toHaveLength(2);

      // O elemento não suportado está explícito no modelo, com status sinalizado.
      const unsupported = h.events.find((e) => e.kind === 'ritornello');
      expect(unsupported).toBeDefined();
      expect(unsupported?.traceability.status).toBe('nao-suportado');
      expect(unsupported?.traceability.source).toBe('sintético:linha 14');

      // O elemento suportado segue com status representado.
      const supported = h.events.find((e) => e.kind === 'dynamics');
      expect(supported?.traceability.status).toBe('representado');
    });

    it('uma pausa (rest) não é descartada nem tratada como nota', () => {
      const m = measure({
        notes: [
          note({ kind: 'note', pitch: pitch('C', 4) }),
          note({ kind: 'rest', duration: duration('quarter', 4), pitch: undefined }),
        ],
      });

      expect(m.notes).toHaveLength(2);
      expect(m.notes[1].kind).toBe('rest');
      expect(m.notes[1].pitch).toBeUndefined();
    });
  });
});
