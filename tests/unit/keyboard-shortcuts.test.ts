import { computerKeyForNote, pianoComputerKeys } from '@/features/studio/keyboard-shortcuts';

describe('atalhos do piano no desktop', () => {
  it('mapeia Q para C2, 2 para C#2 e W para D2', () => {
    const keys = pianoComputerKeys(2, 2);
    expect(keys.find((key) => key.code === 'KeyQ')?.note).toEqual({ step: 'C', octave: 2, accidental: 'natural' });
    expect(keys.find((key) => key.code === 'Digit2')?.note).toEqual({ step: 'C', octave: 2, accidental: 'sharp' });
    expect(keys.find((key) => key.code === 'KeyW')?.note).toEqual({ step: 'D', octave: 2, accidental: 'natural' });
  });

  it('segue a disposição cromática das fileiras de letras e números', () => {
    const keys = pianoComputerKeys(2, 1);
    expect(keys.map(({ label }) => label)).toEqual(['Q', '2', 'W', '3', 'E', 'R', '5', 'T', '6', 'Y', '7', 'U']);
    expect(keys.map(({ note }) => `${note.step}${note.accidental === 'sharp' ? '#' : ''}${note.octave}`)).toEqual(['C2', 'C#2', 'D2', 'D#2', 'E2', 'F2', 'F#2', 'G2', 'G#2', 'A2', 'A#2', 'B2']);
  });

  it('acompanha a oitava inicial escolhida nas configurações, inclusive nos rótulos', () => {
    const keys = pianoComputerKeys(4, 2);
    expect(keys.find((key) => key.code === 'KeyQ')?.note).toEqual({ step: 'C', octave: 4, accidental: 'natural' });
    expect(keys.find((key) => key.code === 'Digit2')?.note).toEqual({ step: 'C', octave: 4, accidental: 'sharp' });
    expect(keys.find((key) => key.code === 'KeyW')?.note).toEqual({ step: 'D', octave: 4, accidental: 'natural' });
    expect(computerKeyForNote({ step: 'C', octave: 4 }, 4)).toBe('Q');
    expect(computerKeyForNote({ step: 'C', octave: 2 }, 4)).toBeNull();
  });

  it('repete o mapeamento a partir da oitava seguinte e rotula as teclas virtuais', () => {
    const keys = pianoComputerKeys(2, 2);
    expect(keys.find((key) => key.code === 'KeyI')?.note).toEqual({ step: 'C', octave: 3, accidental: 'natural' });
    expect(computerKeyForNote({ step: 'D', octave: 3 }, 2)).toBe('O');
    expect(computerKeyForNote({ step: 'C', octave: 4 }, 2)).toBeNull();
    expect(pianoComputerKeys(2, 3)).toHaveLength(24); // não duplica atalhos físicos na terceira oitava
  });
});
