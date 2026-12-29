/**
 * tests/unit/music-staff.test.ts
 *
 * Testes do componente `MusicStaff` (Onda 2 — fatia "partitura"):
 * renderização do Svg/pauta, transposição de alturas, destaque da posição ativa
 * e renderização de pausas. Sem áudio, sem expo-router.
 *
 * Sem JSX (o arquivo é `.ts` por contrato do projeto). As consultas usam `testID`
 * (repassado pelo react-native-svg ao nó de host), que o RNTL 14 suporta via
 * `getByTestId`/`getAllByTestId`.
 */

import React from 'react';
import { processColor } from 'react-native';
import { render } from '@testing-library/react-native';

import { AppThemeProvider } from '@/features/settings/settings-context';
import { MusicStaff, type MusicStaffProps } from '@/components/studio/music-staff';
import { transpose } from '@/features/music-resolution/resolution';
import { paletteFor, space } from '@/theme/tokens';
import type {
  Accidental,
  Duration,
  DurationType,
  Hymn,
  Key,
  Measure,
  MusicalPosition,
  Note,
  Pitch,
  Step,
  TimeSignature,
  TraceabilityStatus,
  VoicePart,
} from '@/features/music-model/types';

const palette = paletteFor('light', false);

function traceability(status: TraceabilityStatus = 'representado', source: string = 'sintético') {
  return { status, source };
}

function position(measure: number, beat: number, offset: number = 0): MusicalPosition {
  return { measure, beat, offset };
}

function pitch(step: Step = 'C', octave: number = 4, accidental: Accidental = 'natural'): Pitch {
  return { step, octave, accidental };
}

function duration(type: DurationType = 'quarter', ticks: number = 4, dots: number = 0): Duration {
  return { type, dots, ticks };
}

function key(overrides: Partial<Key> = {}): Key {
  return { tonic: 'C', accidental: 'natural', mode: 'maior', ...overrides };
}

function timeSignature(overrides: Partial<TimeSignature> = {}): TimeSignature {
  return { beats: 4, beatType: 4, ...overrides };
}

function measureNode(overrides: Partial<Measure> = {}): Measure {
  return { number: 1, notes: [], repeats: [], voltas: [], ...overrides };
}

function voicePart(overrides: Partial<VoicePart> = {}): VoicePart {
  return { voice: 'soprano', measures: [], ...overrides };
}

function note(overrides: Partial<Note> = {}): Note {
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

function hymn(overrides: Partial<Hymn> = {}): Hymn {
  return {
    id: 'hino-sintetico',
    number: 1,
    title: 'Hino Sintético',
    key: key(),
    timeSignature: timeSignature(),
    divisions: 4,
    voices: [voicePart()],
    events: [],
    metadata: { source: 'sintético', schemaVersion: 1 },
    traceability: traceability(),
    ...overrides,
  } as Hymn;
}

async function renderStaff(props: Partial<MusicStaffProps> = {}) {
  const defaultProps: MusicStaffProps = {
    hymn: hymn(),
    transposition: 0,
    activePosition: null,
    ...props,
  };
  return await render(
    React.createElement(
      AppThemeProvider,
      null,
      React.createElement(MusicStaff, defaultProps),
    ),
  );
}

/** Cy (eixo Y) da única cabeça de nota renderizada. */
async function noteCy(hymn: Hymn, transposition: number): Promise<number> {
  const result = await renderStaff({ hymn, transposition });
  const circle = result.getByTestId(noteTestID('soprano', 1, 1, 0));
  return circle.props.cy as number;
}

function noteTestID(voice: string, measureNumber: number, beat: number, offset: number, index = 0): string {
  return `note-${voice}-${measureNumber}-${beat}-${offset}-${index}`;
}

describe('MusicStaff', () => {
  it('renderiza o Svg da pauta com a cabeça da nota', async () => {
    const h = hymn({
      voices: [voicePart({ measures: [measureNode({ number: 1, notes: [note()] })] })],
    });
    const result = await renderStaff({ hymn: h });

    expect(result.getByTestId('music-staff')).toBeTruthy();
    expect(result.getAllByTestId(/^note-/)).toHaveLength(1);
  });

  it('coloca E4, B4 e F5 exatamente nas cinco linhas da clave de sol', async () => {
    const cases: Array<[Step, number, number]> = [
      ['E', 4, space.md + space.xl * 4], // linha inferior
      ['C', 4, space.md + space.xl * 5], // primeira linha suplementar inferior
      ['B', 4, space.md + space.xl * 2], // linha central
      ['F', 5, space.md], // linha superior
    ];
    for (const [step, octave, expectedY] of cases) {
      const h = hymn({ voices: [voicePart({ measures: [measureNode({ notes: [note({ pitch: pitch(step, octave) })] })] })] });
      const result = await renderStaff({ hymn: h });
      expect(result.getByTestId(noteTestID('soprano', 1, 1, 0)).props.cy).toBe(expectedY);
    }
  });

  it('mantém acidentes na mesma posição diatônica e os desenha como símbolos separados', async () => {
    const natural = hymn({ voices: [voicePart({ measures: [measureNode({ notes: [note({ pitch: pitch('C', 4, 'natural') })] })] })] });
    const sharp = hymn({ voices: [voicePart({ measures: [measureNode({ notes: [note({ pitch: pitch('C', 4, 'sharp') })] })] })] });
    const naturalResult = await renderStaff({ hymn: natural });
    const sharpResult = await renderStaff({ hymn: sharp });
    expect(sharpResult.getByTestId(noteTestID('soprano', 1, 1, 0)).props.cy)
      .toBe(naturalResult.getByTestId(noteTestID('soprano', 1, 1, 0)).props.cy);
    expect(sharpResult.getByTestId('accidental-soprano-1-1-0-0')).toBeTruthy();
  });

  it('dimensiona a cabeça em relação à pauta e orienta a haste conforme a altura', async () => {
    const low = hymn({ voices: [voicePart({ measures: [measureNode({ notes: [note({ pitch: pitch('C', 4) })] })] })] });
    const high = hymn({ voices: [voicePart({ measures: [measureNode({ notes: [note({ pitch: pitch('F', 5) })] })] })] });
    const lowResult = await renderStaff({ hymn: low });
    const highResult = await renderStaff({ hymn: high });
    const lowHead = lowResult.getByTestId(noteTestID('soprano', 1, 1, 0));
    const highHead = highResult.getByTestId(noteTestID('soprano', 1, 1, 0));
    expect(lowHead.props.rx).toBe(space.xs * 2 + space.xs / 2);
    expect(lowHead.props.ry).toBe(space.xs * 1.5);
    expect(lowResult.getByTestId('stem-soprano-1-1-0-0').props.y2).toBeLessThan(lowHead.props.cy);
    expect(highResult.getByTestId('stem-soprano-1-1-0-0').props.y2).toBeGreaterThan(highHead.props.cy);
    expect(highResult.getByTestId('music-clef-treble')).toBeTruthy();
  });

  it('expande a pauta para a largura útil disponível', async () => {
    const h = hymn({
      voices: [voicePart({ measures: [measureNode({ number: 1, notes: [note()] })] })],
    });
    const result = await renderStaff({ hymn: h, availableWidth: 286 });
    expect(result.getByTestId('music-staff').props.width).toBe(288); // largura mínima legível evita colisão entre cabeças
  });

  it('filtra vozes pela preferência sem alterar o modelo musical original', async () => {
    const h = hymn({
      voices: [
        voicePart({ voice: 'soprano', measures: [measureNode({ number: 1, notes: [note({ voice: 'soprano' })] })] }),
        voicePart({ voice: 'baixo', measures: [measureNode({ number: 1, notes: [note({ voice: 'baixo', pitch: pitch('C', 3) })] })] }),
      ],
    });
    const result = await renderStaff({ hymn: h, visibleVoices: ['baixo'] });
    expect(result.getAllByTestId(/^note-/)).toHaveLength(1);
    expect(result.getByTestId(noteTestID('baixo', 1, 1, 0))).toBeTruthy();
    expect(h.voices).toHaveLength(2);
  });

  it('desenha a altura transposta (posição inalterada, só a altura muda)', async () => {
    const h = hymn({
      voices: [voicePart({ measures: [measureNode({ number: 1, notes: [note({ pitch: pitch('C', 4), position: position(1, 1) })] })] })],
    });

    const cyOriginal = await noteCy(h, 0); // C4
    const cyTransposta = await noteCy(h, 2); // C4 + 2 semitons → D4

    // D4 fica uma unidade de pauta acima de C4: lineSpacing / 2 = 12 px.
    expect(cyTransposta).toBe(cyOriginal - space.xl / 2);

    // Confere contra o próprio `transpose`: a altura desenhada é D4.
    const transposed = transpose(h, 2).voices[0].measures[0].notes[0].pitch;
    expect(transposed).toEqual({ step: 'D', octave: 4, accidental: 'natural' });
  });

  it('destaca a nota cuja posição é a activePosition', async () => {
    const h = hymn({
      divisions: 4,
      voices: [
        voicePart({
          measures: [
            measureNode({
              number: 1,
              notes: [
                note({ pitch: pitch('C', 4), position: position(1, 1) }),
                note({ pitch: pitch('E', 4), position: position(1, 2), voice: 'soprano' }),
              ],
            }),
          ],
        }),
      ],
    });

    const result = await renderStaff({ hymn: h, activePosition: position(1, 2) });
    const circles = result.getAllByTestId(/^note-/);
    expect(circles).toHaveLength(2);
    // Ordenação no eixo X: batida 1 antes da batida 2.
    expect(circles[0].props.testID).toBe(noteTestID('soprano', 1, 1, 0));
    expect(circles[1].props.testID).toBe(noteTestID('soprano', 1, 2, 0, 1));
    expect((circles[0].props.fill as { payload: number }).payload).toBe(processColor(palette.staffVoiceColors[0]));
    expect((circles[1].props.fill as { payload: number }).payload).toBe(processColor(palette.actionPrimary));

    // Sem posição ativa, nenhuma nota destaca.
    const all = await renderStaff({ hymn: h });
    for (const circle of all.getAllByTestId(/^note-/)) {
      expect((circle.props.fill as { payload: number }).payload).toBe(processColor(palette.staffVoiceColors[0]));
    }
  });

  it('posiciona a nota no eixo X proporcional ao offset em ticks do compasso', async () => {
    const h = hymn({
      divisions: 4,
      voices: [voicePart({ measures: [measureNode({ number: 1, notes: [note({ position: position(1, 3) })] })] })],
    });
    // ticks/batida = 4 * 4 / 4 = 4; compasso = 16 ticks; batida 3 → 8 ticks = meio compasso.
    const result = await renderStaff({ hymn: h });
    const circle = result.getByTestId(noteTestID('soprano', 1, 3, 0));
    const mx = space.lg; // primeiro compasso começa no padding
    expect(circle.props.cx).toBeCloseTo(mx + (space.xl * 8) / 2);
  });

  it('preserva espaço horizontal entre quatro semínimas mesmo em viewport estreito', async () => {
    const h = hymn({ voices: [voicePart({ measures: [measureNode({ notes: [
      note({ position: position(1, 1) }), note({ position: position(1, 2), pitch: pitch('D', 4) }),
      note({ position: position(1, 3), pitch: pitch('E', 4) }), note({ position: position(1, 4), pitch: pitch('F', 4) }),
    ] })] })] });
    const result = await renderStaff({ hymn: h, availableWidth: 232 });
    const xs = result.getAllByTestId(/^note-/).map((node) => node.props.cx as number);
    expect(xs).toHaveLength(4);
    expect(xs[1] - xs[0]).toBeGreaterThanOrEqual(space.xs * 5);
    expect(xs[2] - xs[1]).toBeGreaterThanOrEqual(space.xs * 5);
    expect(xs[3] - xs[2]).toBeGreaterThanOrEqual(space.xs * 5);
  });

  it('gera identidade única para notas repetidas na mesma posição e voz', async () => {
    const h = hymn({
      voices: [voicePart({
        measures: [measureNode({
          number: 4,
          notes: [
            note({ voice: 'soprano', pitch: pitch('C', 4), position: position(4, 1) }),
            note({ voice: 'soprano', pitch: pitch('E', 4), position: position(4, 1) }),
          ],
        })],
      })],
    });
    const result = await renderStaff({ hymn: h });
    const rendered = result.getAllByTestId(/^note-/);
    expect(rendered).toHaveLength(2);
    expect(new Set(rendered.map((node) => node.props.testID)).size).toBe(2);
    expect(rendered.map((node) => node.props.testID)).toEqual([
      noteTestID('soprano', 4, 1, 0, 0),
      noteTestID('soprano', 4, 1, 0, 1),
    ]);
  });

  it('renderiza pausas (rest) sem descartá-las', async () => {
    const h = hymn({
      voices: [
        voicePart({
          measures: [
            measureNode({
              number: 1,
              notes: [
                note({
                  kind: 'rest',
                  pitch: undefined,
                  position: position(1, 1),
                  duration: duration('quarter', 4),
                }),
                note({ pitch: pitch('C', 4), position: position(1, 2) }),
              ],
            }),
          ],
        }),
      ],
    });

    const result = await renderStaff({ hymn: h });
    expect(result.getAllByTestId(/^rest-/)).toHaveLength(1);
    expect(result.getAllByTestId(/^note-/)).toHaveLength(1);
  });
});
