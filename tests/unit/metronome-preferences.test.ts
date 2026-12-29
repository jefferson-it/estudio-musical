import {
  DEFAULT_BPM,
  DEFAULT_BEATS_PER_MEASURE,
  DEFAULT_SUBDIVISION,
  loadMetronomePreferences,
  MAX_BPM,
  MAX_BEATS_PER_MEASURE,
  MIN_BEATS_PER_MEASURE,
  MIN_BPM,
  saveMetronomePreferences,
  sanitizeMetronomePreferences,
  validBeatsPerMeasure,
  validBpm,
  validSubdivision,
} from '@/features/metronome/metronome-preferences';

function fakeStorage(initial?: string) {
  let value: string | null = initial ?? null;
  return {
    getItem: async () => value,
    setItem: async (_key: string, next: string) => {
      value = next;
    },
  } as Pick<typeof AsyncStorage, 'getItem' | 'setItem'>;
}

import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

describe('metronome preferences', () => {
  describe('validation', () => {
    it('clamps BPM to the supported range', () => {
      expect(validBpm(60)).toBe(60);
      expect(validBpm(MIN_BPM)).toBe(MIN_BPM);
      expect(validBpm(MAX_BPM)).toBe(MAX_BPM);
      expect(validBpm(20)).toBe(DEFAULT_BPM);
      expect(validBpm(999)).toBe(DEFAULT_BPM);
      expect(validBpm('abc')).toBe(DEFAULT_BPM);
      expect(validBpm(null)).toBe(DEFAULT_BPM);
      expect(validBpm(120.7)).toBe(120);
    });

    it('clamps beats per measure to the supported range', () => {
      expect(validBeatsPerMeasure(4)).toBe(4);
      expect(validBeatsPerMeasure(MIN_BEATS_PER_MEASURE)).toBe(
        MIN_BEATS_PER_MEASURE,
      );
      expect(validBeatsPerMeasure(MAX_BEATS_PER_MEASURE)).toBe(
        MAX_BEATS_PER_MEASURE,
      );
      expect(validBeatsPerMeasure(0)).toBe(DEFAULT_BEATS_PER_MEASURE);
      expect(validBeatsPerMeasure(99)).toBe(DEFAULT_BEATS_PER_MEASURE);
      expect(validBeatsPerMeasure('x')).toBe(DEFAULT_BEATS_PER_MEASURE);
    });

    it('accepts only the allowed subdivision values', () => {
      expect(validSubdivision(1)).toBe(1);
      expect(validSubdivision(2)).toBe(2);
      expect(validSubdivision(3)).toBe(3);
      expect(validSubdivision(4)).toBe(4);
      expect(validSubdivision(0)).toBe(DEFAULT_SUBDIVISION);
      expect(validSubdivision(5)).toBe(DEFAULT_SUBDIVISION);
      expect(validSubdivision('2')).toBe(DEFAULT_SUBDIVISION);
    });
  });

  describe('sanitization', () => {
    it('falls back to defaults for missing or invalid values', () => {
      expect(sanitizeMetronomePreferences(null)).toEqual({
        bpm: DEFAULT_BPM,
        beatsPerMeasure: DEFAULT_BEATS_PER_MEASURE,
        subdivision: DEFAULT_SUBDIVISION,
      });
      expect(sanitizeMetronomePreferences(['fast'])).toEqual({
        bpm: DEFAULT_BPM,
        beatsPerMeasure: DEFAULT_BEATS_PER_MEASURE,
        subdivision: DEFAULT_SUBDIVISION,
      });
      expect(
        sanitizeMetronomePreferences({
          bpm: 'neon',
          beatsPerMeasure: 'huge',
          subdivision: 'yes',
        }),
      ).toEqual({
        bpm: DEFAULT_BPM,
        beatsPerMeasure: DEFAULT_BEATS_PER_MEASURE,
        subdivision: DEFAULT_SUBDIVISION,
      });
    });

    it('keeps valid fields and fixes only invalid ones', () => {
      expect(
        sanitizeMetronomePreferences({
          bpm: 90,
          beatsPerMeasure: 'invalid',
          subdivision: 3,
        }),
      ).toEqual({
        bpm: 90,
        beatsPerMeasure: DEFAULT_BEATS_PER_MEASURE,
        subdivision: 3,
      });
    });
  });

  describe('storage', () => {
    beforeEach(async () => {
      await AsyncStorage.clear();
    });

    it('loads defaults when storage is empty or corrupted', async () => {
      await expect(
        loadMetronomePreferences(fakeStorage()),
      ).resolves.toEqual({
        bpm: DEFAULT_BPM,
        beatsPerMeasure: DEFAULT_BEATS_PER_MEASURE,
        subdivision: DEFAULT_SUBDIVISION,
      });
      await expect(
        loadMetronomePreferences(fakeStorage('{not json')),
      ).resolves.toEqual({
        bpm: DEFAULT_BPM,
        beatsPerMeasure: DEFAULT_BEATS_PER_MEASURE,
        subdivision: DEFAULT_SUBDIVISION,
      });
    });

    it('round-trips preferences through storage under the versioned key', async () => {
      const storage = fakeStorage();
      const next = {
        bpm: 90,
        beatsPerMeasure: 3,
        subdivision: 2,
      };

      await saveMetronomePreferences(next, storage);

      await expect(loadMetronomePreferences(storage)).resolves.toEqual(next);
    });
  });
});
