import { centsFromTarget, detectFundamental, frequencyForMidi, nearestNote, PitchTracker } from '@/features/tuner/pitch';
import { validA4 } from '@/features/tuner/tuner-preferences';

describe('afinador', () => {
  it('encontra notas e desvio em cents para frequências conhecidas', () => {
    expect(nearestNote(440)).toMatchObject({ note: 'Lá', octave: 4, cents: 0 });
    expect(nearestNote(261.625565)).toMatchObject({ note: 'Dó', octave: 4 });
    expect(nearestNote(220)).toMatchObject({ note: 'Lá', octave: 3, cents: 0 });
    expect(nearestNote(440 * 2 ** (25 / 1200))?.cents).toBeCloseTo(25, 5);
    expect(nearestNote(440 * 2 ** (-25 / 1200))?.cents).toBeCloseTo(-25, 5);
    expect(nearestNote(442, 442)).toMatchObject({ note: 'Lá', octave: 4, cents: 0 });
    expect(nearestNote(0)).toBeNull();
  });

  it('detecta um tom sintético e rejeita silêncio', () => {
    const rate = 12000;
    for (const frequency of [82.4069, 440, 659.255]) {
      const sine = Float32Array.from({ length: 2048 }, (_, index) => 0.5 * Math.sin(2 * Math.PI * frequency * index / rate));
      expect(detectFundamental(sine, rate)).toBeCloseTo(frequency, 0);
    }
    expect(detectFundamental(new Float32Array(2048), rate)).toBeNull();
    const quiet = Float32Array.from({ length: 2048 }, (_, index) => 0.012 * Math.sin(2 * Math.PI * 440 * index / rate));
    expect(detectFundamental(quiet, rate)).toBeCloseTo(440, 0);
    const harmonics = Float32Array.from({ length: 2048 }, (_, index) =>
      0.13 * Math.sin(2 * Math.PI * 220 * index / rate)
      + 0.24 * Math.sin(2 * Math.PI * 440 * index / rate)
      + 0.1 * Math.sin(2 * Math.PI * 660 * index / rate));
    expect(detectFundamental(harmonics, rate)).toBeCloseTo(220, 0);
  });

  it('valida a referência persistida', () => {
    expect(validA4('442')).toBe(442);
    expect(validA4('999')).toBe(440);
    expect(validA4('abc')).toBe(440);
  });

  it('calcula automaticamente a meta de cada corda a partir do Lá4', () => {
    expect(frequencyForMidi(55)).toBeCloseTo(196, 2); // Sol3 do violino
    expect(frequencyForMidi(55, 442)).toBeCloseTo(196 * 442 / 440, 2);
    expect(centsFromTarget(196, frequencyForMidi(55))).toBeCloseTo(0, 1);
    expect(centsFromTarget(196 * 2 ** (12 / 1200), 196)).toBeCloseTo(12, 5);
    expect(centsFromTarget(0, 196)).toBeNull();
  });

  it('mantém a última nota por uma pausa curta e descarta sinal antigo', () => {
    const tracker = new PitchTracker();
    expect(tracker.update(440, 0)).toEqual({ frequency: 440, fresh: true });
    expect(tracker.update(441, 0.12).frequency).toBe(441);
    expect(tracker.update(439, 0.24).frequency).toBe(440);
    expect(tracker.update(null, 0.45)).toEqual({ frequency: 440, fresh: false });
    expect(tracker.update(null, 1.1)).toEqual({ frequency: null, fresh: false });
  });
});
