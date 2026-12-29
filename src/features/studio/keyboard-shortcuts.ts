import type { NoteKey } from '@/components/studio/virtual-keyboard';

import { midiNumber, pianoNotes } from './piano-notes';

const KEYBOARD_ROWS = [
  ['Q', '2', 'W', '3', 'E', 'R', '5', 'T', '6', 'Y', '7', 'U'],
  ['I', '8', 'O', '9', 'P', 'A', '0', 'S', '1', 'D', '4', 'F'],
  ['Z', '⇧2', 'X', '⇧3', 'C', 'V', '⇧5', 'B', '⇧6', 'N', '⇧7', 'M'],
] as const;

export type PianoComputerKey = { code: string; label: string; shift: boolean; note: NoteKey };

export function pianoComputerKeys(startOctave: number, octaveCount: number): PianoComputerKey[] {
  const keys = KEYBOARD_ROWS.slice(0, Math.min(3, octaveCount)).flat();
  return pianoNotes(startOctave, Math.min(3, octaveCount)).map((note, index) => {
    const label = keys[index];
    const key = label.slice(-1);
    const code = /\d/.test(key) ? 'Digit' + key : 'Key' + key;
    return { code, label, shift: label.startsWith('⇧'), note };
  });
}

export function computerKeyForNote(note: NoteKey, startOctave: number): string | null {
  const offset = midiNumber(note) - ((startOctave + 1) * 12);
  return KEYBOARD_ROWS[Math.floor(offset / 12)]?.[offset % 12] ?? null;
}
