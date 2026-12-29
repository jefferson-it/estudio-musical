/**
 * tests/unit/music-resolution.test.ts
 *
 * Testes da resolução estrutural (Fase 2 — fatia 4):
 * `resolveTimeline` e `transpose` em `src/features/music-resolution/resolution.ts`.
 *
 * Fixtures sintéticas, sem áudio, sem React, sem Expo Router.
 */

import type {
  Accidental,
  DynamicsLevel,
  DurationType,
  Hymn,
  InterpretationEvent,
  KeyMode,
  Measure,
  MusicalPosition,
  RepeatMarkerKind,
  Step,
  TraceabilityStatus,
  VoiceScope,
} from '@/features/music-model/types';
import type {
  Duration,
  Key,
  Note,
  TimeSignature,
  Tuplet,
  VoicePart,
} from '@/features/music-model/types';
import { resolveTimeline, transpose, type PlaybackTimeline } from '@/features/music-resolution/resolution';

function traceability(
  status: TraceabilityStatus = 'representado',
  source: string = 'sintético',
): { status: TraceabilityStatus; source: string } {
  return { status, source };
}

function position(measure: number, beat: number, offset: number = 0): MusicalPosition {
  return { measure, beat, offset };
}

function pitch(
  step: Step = 'C',
  octave: number = 4,
  accidental: Accidental = 'natural',
): { step: Step; octave: number; accidental: Accidental } {
  return { step, octave, accidental };
}

function duration(
  type: DurationType = 'quarter',
  ticks: number | null = null,
  dots: number = 0,
): Duration {
  return { type, dots, ticks: ticks ?? 1 };
}

function note(overrides: Partial<{
  kind: 'note' | 'rest';
  pitch: { step: Step; octave: number; accidental: Accidental } | undefined;
  duration: Duration;
  voice: string;
  position: MusicalPosition;
  tie: 'start' | 'stop' | 'continue';
  tuplet: Tuplet;
  traceability: { status: TraceabilityStatus; source: string };
}> = {}): Note {
  return {
    kind: 'note',
    pitch: pitch(),
    duration: duration(),
    voice: 'soprano',
    position: position(1, 1),
    traceability: traceability(),
    ...overrides,
  } as Note;
}

function key(overrides: Partial<Key> = {}): Key {
  return { tonic: 'C', accidental: 'natural', mode: 'maior', ...overrides };
}

function timeSignature(overrides: Partial<TimeSignature> = {}): TimeSignature {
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
  return { voice: 'soprano', measures: [measure()], ...overrides };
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

function repeatMarker(overrides: Partial<{ kind: RepeatMarkerKind; times?: number }> = {}): { kind: RepeatMarkerKind; times?: number } {
  return { kind: 'start', ...overrides };
}

function volta(overrides: Partial<{ number: number; type: 'start' | 'stop' }> = {}): { number: number; type: 'start' | 'stop' } {
  return { number: 1, type: 'start', ...overrides };
}

function buildEvent(
  overrides: Record<string, unknown> = {},
): InterpretationEvent {
  return {
    kind: 'dynamics',
    position: position(1, 1),
    voiceScope: 'all' as VoiceScope,
    traceability: traceability(),
    level: 'mf' as DynamicsLevel,
    ...overrides,
  } as InterpretationEvent;
}

function noteEvents(timeline: PlaybackTimeline) {
  return timeline.events.filter((e) => e.kind === 'note' || e.kind === 'rest');
}

describe('resolução estrutural — linha do tempo de reprodução', () => {
  describe('hino simples sem repetições', () => {
    it('produz timeline linear com um evento por nota, em ordem de ticks', () => {
      const h = hymn({
        divisions: 4,
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [
              measure({ number: 1, notes: [note({ position: position(1, 1), duration: duration('quarter', 4) })] }),
              measure({ number: 2, notes: [note({ position: position(2, 1), duration: duration('quarter', 4), voice: 'soprano' })] }),
              measure({ number: 3, notes: [note({ position: position(3, 1), duration: duration('quarter', 4), voice: 'soprano' })] }),
              measure({ number: 4, notes: [note({ position: position(4, 1), duration: duration('quarter', 4), voice: 'soprano' })] }),
            ],
          }),
        ],
      });

      const tl = resolveTimeline(h);

      // 4 compassos × 16 ticks (4/4 com divisions 4).
      expect(tl.totalTicks).toBe(64);
      const notes = noteEvents(tl);
      expect(notes).toHaveLength(4);
      expect(notes.map((e) => e.ticks)).toEqual([0, 16, 32, 48]);
      expect(notes.map((e) => e.durationTicks)).toEqual([4, 4, 4, 4]);
      expect(notes.map((e) => e.passage)).toEqual([1, 1, 1, 1]);
      expect(notes.map((e) => e.position.measure)).toEqual([1, 2, 3, 4]);
      expect(notes[0].voice).toBe('soprano');
      expect(notes[0].kind).toBe('note');
    });

    it('não descarta pausas (rest)', () => {
      const h = hymn({
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [
              measure({ number: 1, notes: [note({ kind: 'note', pitch: pitch('C', 4), position: position(1, 1) })] }),
              measure({
                number: 2,
                notes: [note({ kind: 'rest', duration: duration('quarter', 4), pitch: undefined, position: position(2, 1) })],
              }),
            ],
          }),
        ],
      });

      const tl = resolveTimeline(h);
      const notes = noteEvents(tl);
      expect(notes).toHaveLength(2);
      expect(notes[1].kind).toBe('rest');
      expect(notes[1].ticks).toBe(16);
    });
  });

  describe('repetição (repeat)', () => {
    it('repete o trecho `times` vezes em sequência linear', () => {
      const h = hymn({
        divisions: 4,
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [
              measure({
                number: 1,
                repeats: [repeatMarker({ kind: 'start' })],
                notes: [note({ position: position(1, 1), duration: duration('quarter', 4) })],
              }),
              measure({
                number: 2,
                notes: [note({ position: position(2, 1), duration: duration('quarter', 4), voice: 'soprano' })],
              }),
              measure({
                number: 3,
                notes: [note({ position: position(3, 1), duration: duration('quarter', 4), voice: 'soprano' })],
              }),
              measure({
                number: 4,
                repeats: [repeatMarker({ kind: 'stop', times: 2 })],
                notes: [note({ position: position(4, 1), duration: duration('quarter', 4), voice: 'soprano' })],
              }),
            ],
          }),
        ],
      });

      const tl = resolveTimeline(h);

      expect(tl.totalTicks).toBe(128); // 6 compassos tocados × 16 ticks
      const notes = noteEvents(tl);
      expect(notes).toHaveLength(8);
      expect(notes.map((e) => e.ticks)).toEqual([0, 16, 32, 48, 64, 80, 96, 112]);
      expect(notes.map((e) => e.position.measure)).toEqual([1, 2, 3, 4, 1, 2, 3, 4]);
      expect(notes.map((e) => e.passage)).toEqual([1, 1, 1, 1, 2, 2, 2, 2]);

      // Salto de volta ao início do trecho após a 1ª passagem.
      const jumps = tl.events.filter((e) => e.kind === 'repeat-jump');
      expect(jumps).toHaveLength(1);
      expect(jumps[0].ticks).toBe(64);
      expect(jumps[0].jumpToMeasure).toBe(1);
      expect(jumps[0].passage).toBe(1);
    });
  });

  describe('casas alternativas (volta)', () => {
    it('toca a casa 1 na 1ª passagem, salta para o stop; na 2ª pula a casa 1 e toca a casa 2', () => {
      const h = hymn({
        divisions: 4,
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [
              measure({
                number: 1,
                repeats: [repeatMarker({ kind: 'start' })],
                notes: [note({ position: position(1, 1), duration: duration('quarter', 4) })],
              }),
              measure({
                number: 2,
                voltas: [volta({ number: 1, type: 'start' })],
                notes: [note({ position: position(2, 1), duration: duration('quarter', 4), voice: 'soprano' })],
              }),
              measure({
                number: 3,
                voltas: [volta({ number: 1, type: 'stop' }), volta({ number: 2, type: 'start' })],
                notes: [note({ position: position(3, 1), duration: duration('quarter', 4), voice: 'soprano' })],
              }),
              measure({
                number: 4,
                repeats: [repeatMarker({ kind: 'stop', times: 2 })],
                voltas: [volta({ number: 2, type: 'stop' })],
                notes: [note({ position: position(4, 1), duration: duration('quarter', 4), voice: 'soprano' })],
              }),
            ],
          }),
        ],
      });

      const tl = resolveTimeline(h);

      expect(tl.totalTicks).toBe(96); // 6 compassos tocados × 16 ticks
      const notes = noteEvents(tl);
      expect(notes).toHaveLength(6);
      expect(notes.map((e) => e.position.measure)).toEqual([1, 2, 3, 1, 3, 4]);
      expect(notes.map((e) => e.passage)).toEqual([1, 1, 1, 2, 2, 2]);
      expect(notes.map((e) => e.ticks)).toEqual([0, 16, 32, 48, 64, 80]);

      // 1ª passagem: casa 1 tocada (m2, m3), salto no fim da casa 1.
      // 2ª passagem: casa 1 pulada (m2), casa 2 tocada (m3, m4). Não há salto
      // na última passagem: a execução segue linearmente após o trecho.
      const voltaJumps = tl.events.filter((e) => e.kind === 'volta-jump');
      expect(voltaJumps).toHaveLength(1);
      expect(voltaJumps[0].ticks).toBe(48); // fim de m3 na passagem 1
      expect(voltaJumps[0].jumpToMeasure).toBe(1);
      expect(voltaJumps[0].passage).toBe(1);
    });
  });

  describe('ritornello', () => {
    it('retorna a um compasso anterior (returnToMeasure) e continua a linha do tempo', () => {
      const h = hymn({
        divisions: 4,
        events: [
          buildEvent({
            kind: 'ritornello',
            position: position(3, 1),
            returnToMeasure: 1,
            traceability: traceability(),
          }),
        ],
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [
              measure({ number: 1, notes: [note({ position: position(1, 1) })] }),
              measure({ number: 2, notes: [note({ position: position(2, 1) })] }),
              measure({ number: 3, notes: [note({ position: position(3, 1) })] }),
              measure({ number: 4, notes: [note({ position: position(4, 1) })] }),
            ],
          }),
        ],
      });

      const tl = resolveTimeline(h);

      // O retorno acontece na âncora do evento (início de m3): m1, m2 tocam na
      // 1ª passagem, m3 soa integralmente só na 2ª passagem; depois m4.
      // m1, m2, (salto), m1, m2, m3, m4 = 6 compassos tocados × 16 ticks.
      expect(tl.totalTicks).toBe(96);

      const notes = noteEvents(tl);
      expect(notes).toHaveLength(7);
      expect(notes.map((e) => e.position.measure)).toEqual([1, 2, 3, 1, 2, 3, 4]);
      expect(notes.map((e) => e.ticks)).toEqual([0, 16, 32, 32, 48, 64, 80]);

      const jumps = tl.events.filter((e) => e.kind === 'repeat-jump');
      expect(jumps).toHaveLength(1);
      expect(jumps[0].ticks).toBe(32);
      expect(jumps[0].jumpToMeasure).toBe(1);
    });
  });

  describe('fermata', () => {
    it('prolonga a duração da nota por holdTicks (ou padrão)', () => {
      const h = hymn({
        divisions: 4,
        events: [
          buildEvent({
            kind: 'fermata',
            position: position(1, 1),
            holdTicks: 8,
            voiceScope: 'all',
            traceability: traceability(),
          }),
        ],
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [
              measure({ number: 1, notes: [note({ position: position(1, 1), duration: duration('quarter', 4) })] }),
              measure({ number: 2, notes: [note({ position: position(2, 1), duration: duration('quarter', 4), voice: 'soprano' })] }),
            ],
          }),
        ],
      });

      const tl = resolveTimeline(h);
      const notes = noteEvents(tl);

      expect(notes[0].durationTicks).toBe(12); // 4 + 8 de fermata
      expect(notes[0].holdTicks).toBe(8);
      expect(notes[1].durationTicks).toBe(4); // sem fermata

      // Marcador explícito de fermata na timeline.
      const holds = tl.events.filter((e) => e.kind === 'fermata-hold');
      expect(holds).toHaveLength(1);
      expect(holds[0].ticks).toBe(0);
      expect(holds[0].durationTicks).toBe(8);
    });
  });

  describe('tuplet (tercina / quiáltera)', () => {
    it('redistribui ticks de uma tercina: 3 notas no espaço de 2', () => {
      // 3 colcheias (2 ticks cada com divisions=4) cabem no espaço de 2 colcheias (4 ticks).
      const h = hymn({
        divisions: 4,
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [
              measure({
                number: 1,
                notes: [
                  note({ position: position(1, 1), duration: duration('eighth', 2), tuplet: { actual: 3, normal: 2 } }),
                  note({ position: position(1, 1), duration: duration('eighth', 2), tuplet: { actual: 3, normal: 2 }, voice: 'soprano' }),
                  note({ position: position(1, 1), duration: duration('eighth', 2), tuplet: { actual: 3, normal: 2 }, voice: 'soprano' }),
                ],
              }),
            ],
          }),
        ],
      });

      const tl = resolveTimeline(h);
      const notes = noteEvents(tl);

      expect(notes).toHaveLength(3);
      for (const n of notes) {
        expect(n.durationTicks).toBeCloseTo(4 / 3);
      }
      // Soma das durações = espaço de 2 colcheias = 4 ticks.
      expect(notes.reduce((sum, n) => sum + n.durationTicks, 0)).toBeCloseTo(4);
    });

    it('redistribui ticks de uma quiáltera: 5 notas no espaço de 4', () => {
      const h = hymn({
        divisions: 4,
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [
              measure({
                number: 1,
                notes: [
                  note({ position: position(1, 1), duration: duration('16th', 1), tuplet: { actual: 5, normal: 4 } }),
                  note({ position: position(1, 1), duration: duration('16th', 1), tuplet: { actual: 5, normal: 4 }, voice: 'soprano' }),
                  note({ position: position(1, 1), duration: duration('16th', 1), tuplet: { actual: 5, normal: 4 }, voice: 'soprano' }),
                  note({ position: position(1, 1), duration: duration('16th', 1), tuplet: { actual: 5, normal: 4 }, voice: 'soprano' }),
                  note({ position: position(1, 1), duration: duration('16th', 1), tuplet: { actual: 5, normal: 4 }, voice: 'soprano' }),
                ],
              }),
            ],
          }),
        ],
      });

      const tl = resolveTimeline(h);
      const notes = noteEvents(tl);

      expect(notes).toHaveLength(5);
      for (const n of notes) {
        expect(n.durationTicks).toBeCloseTo(4 / 5);
      }
      expect(notes.reduce((sum, n) => sum + n.durationTicks, 0)).toBeCloseTo(4);
    });
  });

  describe('andamento (poco-rall / ritardando / accelerando)', () => {
    it('ritardando varia BPM progressivamente até a próxima marcação de andamento', () => {
      const h = hymn({
        divisions: 4,
        events: [
          buildEvent({ kind: 'tempo', position: position(1, 1), bpm: 120, traceability: traceability() }),
          buildEvent({
            kind: 'ritardando',
            position: position(3, 1),
            traceability: traceability(),
          }),
          buildEvent({ kind: 'tempo', position: position(4, 1), bpm: 108, traceability: traceability() }),
        ],
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [
              measure({ number: 1, notes: [note({ position: position(1, 1) })] }),
              measure({ number: 2, notes: [note({ position: position(2, 1) })] }),
              measure({ number: 3, notes: [note({ position: position(3, 1) })] }),
              measure({ number: 4, notes: [note({ position: position(4, 1) })] }),
            ],
          }),
        ],
      });

      const tl = resolveTimeline(h);

      const tempos = tl.events.filter((e) => e.kind === 'tempo-change');
      expect(tempos.map((e) => ({ ticks: e.ticks, bpm: e.bpm }))).toEqual([
        { ticks: 0, bpm: 120 },   // marcação explícita em m1
        { ticks: 32, bpm: 120 },  // início do ritardando em m3
        { ticks: 48, bpm: 108 },  // fim na próxima marcação (m4)
      ]);

      // Interpolação nas notas.
      const notes = noteEvents(tl);
      expect(notes.find((n) => n.position.measure === 2)?.bpm).toBe(120);
      expect(notes.find((n) => n.position.measure === 3)?.bpm).toBe(120);
      expect(notes.find((n) => n.position.measure === 4)?.bpm).toBeCloseTo(108);
    });

    it('accelerando sem andamento-alvo aplica desvio padrão até o fim do hino', () => {
      const h = hymn({
        divisions: 4,
        events: [
          buildEvent({ kind: 'tempo', position: position(1, 1), bpm: 60, traceability: traceability() }),
          buildEvent({
            kind: 'accelerando',
            position: position(3, 1),
            traceability: traceability(),
          }),
        ],
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [
              measure({ number: 1 }),
              measure({ number: 2 }),
              measure({ number: 3 }),
              measure({ number: 4 }),
            ],
          }),
        ],
      });

      const tl = resolveTimeline(h);
      const tempos = tl.events.filter((e) => e.kind === 'tempo-change');
      // Fim do hino = m4, batida 4 → offset estático 48 + 12 = 60 ticks.
      expect(tempos.map((e) => ({ ticks: e.ticks, bpm: e.bpm }))).toEqual([
        { ticks: 0, bpm: 60 },
        { ticks: 32, bpm: 60 },
        { ticks: 60, bpm: 72 }, // 60 + 12
      ]);
    });

    it('poco-rall aplica desvio leve padrão', () => {
      const h = hymn({
        divisions: 4,
        events: [
          buildEvent({ kind: 'tempo', position: position(1, 1), bpm: 60, traceability: traceability() }),
          buildEvent({
            kind: 'poco-rall',
            position: position(2, 1),
            traceability: traceability(),
          }),
        ],
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [measure({ number: 1 }), measure({ number: 2 }), measure({ number: 3 })],
          }),
        ],
      });

      const tl = resolveTimeline(h);
      const tempos = tl.events.filter((e) => e.kind === 'tempo-change');
      // Fim do hino = m3, batida 4 → offset estático 32 + 12 = 44 ticks.
      expect(tempos.map((e) => ({ ticks: e.ticks, bpm: e.bpm }))).toEqual([
        { ticks: 0, bpm: 60 },
        { ticks: 16, bpm: 60 },
        { ticks: 44, bpm: 54 }, // 60 - 6
      ]);
    });
  });

  describe('crescendo / diminuendo', () => {
    it('crescendo varia a dinâmica linearmente de `from` até `to` ao longo de `endPosition`', () => {
      const h = hymn({
        divisions: 4,
        events: [
          buildEvent({
            kind: 'crescendo',
            from: 'p' as DynamicsLevel,
            to: 'f' as DynamicsLevel,
            position: position(1, 1),
            endPosition: position(3, 1),
            traceability: traceability(),
          }),
        ],
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [
              measure({ number: 1, notes: [note({ position: position(1, 1) })] }),
              measure({ number: 2, notes: [note({ position: position(2, 1) })] }),
              measure({ number: 3, notes: [note({ position: position(3, 1) })] }),
            ],
          }),
        ],
      });

      const tl = resolveTimeline(h);
      const dynamics = tl.events.filter((e) => e.kind === 'dynamics-change');

      expect(dynamics.map((e) => ({ ticks: e.ticks, dynamics: e.dynamics }))).toEqual([
        { ticks: 0, dynamics: 'p' },   // início em m1
        { ticks: 32, dynamics: 'f' },  // fim em m3
      ]);

      // Dinâmica das notas ao longo do crescendo (p=2, f=5; meio termo ≈ mf=4).
      const notes = noteEvents(tl);
      expect(notes.find((n) => n.position.measure === 1)?.dynamics).toBe('p');
      expect(notes.find((n) => n.position.measure === 2)?.dynamics).toBe('mf');
      expect(notes.find((n) => n.position.measure === 3)?.dynamics).toBe('f');
    });

    it('diminuendo-end varia até o fim do hino', () => {
      const h = hymn({
        divisions: 4,
        events: [
          buildEvent({
            kind: 'diminuendo-end',
            from: 'f' as DynamicsLevel,
            to: 'pp' as DynamicsLevel,
            position: position(3, 1),
            endPosition: position(4, 4),
            traceability: traceability(),
          }),
        ],
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [measure({ number: 1 }), measure({ number: 2 }), measure({ number: 3 }), measure({ number: 4 })],
          }),
        ],
      });

      const tl = resolveTimeline(h);
      const dynamics = tl.events.filter((e) => e.kind === 'dynamics-change');

      expect(dynamics.map((e) => ({ ticks: e.ticks, dynamics: e.dynamics }))).toEqual([
        { ticks: 32, dynamics: 'f' },   // início em m3
        { ticks: 60, dynamics: 'pp' },  // fim em m4, batida 4 (offset estático = 48 + 12)
      ]);
    });
  });

  describe('transposição', () => {
    it('desloca as alturas das notas preservando posições e eventos', () => {
      const h = hymn({
        key: key({ tonic: 'C' }),
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [
              measure({ number: 1, notes: [note({ position: position(1, 1), pitch: pitch('C', 4) })] }),
              measure({ number: 2, notes: [note({ position: position(2, 1), pitch: pitch('E', 4), voice: 'soprano' })] }),
              measure({ number: 3, notes: [note({ position: position(3, 1), pitch: pitch('G', 4), voice: 'soprano' })] }),
              measure({ number: 4, notes: [note({ position: position(4, 1), pitch: pitch('B', 4), voice: 'soprano' })] }),
            ],
          }),
        ],
        events: [
          buildEvent({ kind: 'dynamics', position: position(2, 1), level: 'f' as DynamicsLevel }),
          buildEvent({ kind: 'fermata', position: position(3, 1), holdTicks: 8 }),
          buildEvent({ kind: 'ritornello', position: position(4, 1), returnToMeasure: 1 }),
          buildEvent({ kind: 'tempo', position: position(1, 1), bpm: 72 }),
        ],
      });

      const t = transpose(h, 2);

      // Alturas transpostas: C4→D4, E4→F#4, G4→A4, B4→C#5.
      expect(t.voices[0].measures[0].notes[0].pitch).toEqual({ step: 'D', octave: 4, accidental: 'natural' });
      expect(t.voices[0].measures[1].notes[0].pitch).toEqual({ step: 'F', octave: 4, accidental: 'sharp' });
      expect(t.voices[0].measures[2].notes[0].pitch).toEqual({ step: 'A', octave: 4, accidental: 'natural' });
      expect(t.voices[0].measures[3].notes[0].pitch).toEqual({ step: 'C', octave: 5, accidental: 'sharp' });

      // Posições inalteradas.
      expect(t.voices[0].measures[0].notes[0].position).toEqual(position(1, 1));
      expect(t.voices[0].measures[3].notes[0].position).toEqual(position(4, 1));

      // Eventos preservados (posições, níveis, tipos).
      expect(t.events).toEqual(h.events);

      // Tom do hino acompanha.
      expect(t.key.tonic).toBe('D');

      // Entrada não mutada.
      expect(h.voices[0].measures[0].notes[0].pitch).toEqual(pitch('C', 4));
    });

    it('mesmo hino em duas tonalidades preserva a interpretação na timeline', () => {
      const base = hymn({
        key: key({ tonic: 'C' }),
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [
              measure({ number: 1, notes: [note({ position: position(1, 1), pitch: pitch('C', 4) })] }),
              measure({ number: 2, notes: [note({ position: position(2, 1), pitch: pitch('E', 4), voice: 'soprano' })] }),
              measure({ number: 3, notes: [note({ position: position(3, 1), pitch: pitch('G', 4), voice: 'soprano' })] }),
            ],
          }),
        ],
        events: [
          buildEvent({ kind: 'dynamics', position: position(1, 1), level: 'mf' as DynamicsLevel }),
          buildEvent({
            kind: 'crescendo',
            from: 'mf' as DynamicsLevel,
            to: 'f' as DynamicsLevel,
            position: position(1, 1),
            endPosition: position(3, 1),
          }),
          buildEvent({ kind: 'fermata', position: position(2, 1), holdTicks: 4 }),
          buildEvent({ kind: 'ritardando', position: position(2, 1) }),
          buildEvent({ kind: 'pause', position: position(3, 3) }),
        ],
      });

      const emDó = transpose(base, 0);
      const emRé = transpose(base, 2);

      // Mesma interpretação (eventos) nas duas tonalidades.
      expect(emRé.events).toEqual(emDó.events);

      // Notas transpostas entre si.
      const notasDó = emDó.voices[0].measures.map((m) => m.notes[0]);
      const notasRé = emRé.voices[0].measures.map((m) => m.notes[0]);
      expect(notasRé[0].pitch).toEqual({ step: 'D', octave: 4, accidental: 'natural' });
      expect(notasRé[1].pitch).toEqual({ step: 'F', octave: 4, accidental: 'sharp' });
      expect(notasRé[2].pitch).toEqual({ step: 'A', octave: 4, accidental: 'natural' });

      // Posições iguais nas duas versões.
      for (let i = 0; i < notasDó.length; i++) {
        expect(notasRé[i].position).toEqual(notasDó[i].position);
      }

      // Timelines: mesma quantidade de eventos, mesmos ticks/passagens/posições;
      // apenas as notas diferem em altura (durations iguais).
      const tlDó = resolveTimeline(emDó);
      const tlRé = resolveTimeline(emRé);

      expect(tlDó.events.length).toBe(tlRé.events.length);
      expect(tlDó.totalTicks).toBe(tlRé.totalTicks);

      const sóNotas = (ev: typeof tlDó.events[0]) => ev.kind === 'note' || ev.kind === 'rest';
      const notasDóTl = tlDó.events.filter(sóNotas);
      const notasRéTl = tlRé.events.filter(sóNotas);
      expect(notasDóTl.length).toBe(notasRéTl.length);
      for (let i = 0; i < notasDóTl.length; i++) {
        expect(notasRéTl[i].ticks).toBe(notasDóTl[i].ticks);
        expect(notasRéTl[i].durationTicks).toBe(notasDóTl[i].durationTicks);
        expect(notasRéTl[i].position).toEqual(notasDóTl[i].position);
        expect(notasRéTl[i].passage).toBe(notasDóTl[i].passage);
      }
    });
  });

  describe('eventos não suportados', () => {
    it('aparece na timeline com marcador explícito, sem sumir', () => {
      const h = hymn({
        divisions: 4,
        events: [
          buildEvent({ kind: 'dynamics', position: position(1, 1), level: 'f' as DynamicsLevel }),
          buildEvent({
            kind: 'ritornello',
            position: position(2, 1),
            returnToMeasure: 1,
            traceability: traceability('nao-suportado', 'sintético:linha 14'),
          }),
        ],
        voices: [
          voicePart({
            voice: 'soprano',
            measures: [measure({ number: 1 }), measure({ number: 2 }), measure({ number: 3 })],
          }),
        ],
      });

      const tl = resolveTimeline(h);

      const unsupported = tl.events.filter((e) => e.kind === 'unsupported');
      expect(unsupported).toHaveLength(1);
      expect(unsupported[0].unsupported).toBe(true);
      expect(unsupported[0].originalKind).toBe('ritornello');
      expect(unsupported[0].position).toEqual(position(2, 1));
      expect(unsupported[0].ticks).toBe(16);
      expect(unsupported[0].source).toBe('sintético:linha 14');

      // O elemento suportado segue presente.
      const dynamics = tl.events.filter((e) => e.kind === 'dynamics-change');
      expect(dynamics).toHaveLength(1);
      expect(dynamics[0].dynamics).toBe('f');

      // Nenhum evento de interpretação sumiu silenciosamente.
      const eventosInterpretacao = tl.events.filter(
        (e) => e.kind === 'dynamics-change' || e.kind === 'unsupported',
      );
      expect(eventosInterpretacao).toHaveLength(2);

      // Como o ritornello não é suportado, o salto não é executado: timeline linear.
      expect(tl.totalTicks).toBe(48);
      const jumps = tl.events.filter((e) => e.kind === 'repeat-jump');
      expect(jumps).toHaveLength(0);
    });
  });
});
