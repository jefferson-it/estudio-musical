import type { NoteKey } from '@/components/studio/virtual-keyboard';

const STEPS = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B'] as const;
const BLACK = new Set([1, 3, 6, 8, 10]);

export function pianoNotes(startOctave: number, octaveCount: number): NoteKey[] {
  return Array.from({ length: octaveCount }, (_, octaveOffset) => STEPS.map((step, index): NoteKey => ({
    step,
    octave: startOctave + octaveOffset,
    accidental: BLACK.has(index) ? 'sharp' : 'natural',
  }))).flat();
}

export function midiNumber(note: NoteKey): number {
  const steps = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const accidental = note.accidental === 'sharp' ? 1 : note.accidental === 'flat' ? -1 : 0;
  return (note.octave + 1) * 12 + steps[note.step] + accidental;
}
