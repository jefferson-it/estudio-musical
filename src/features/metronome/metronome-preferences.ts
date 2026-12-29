/**
 * src/features/metronome/metronome-preferences.ts
 *
 * Preferências do metrônomo persistidas no aparelho (AsyncStorage).
 * Modelo seguido: `src/features/tuner/tuner-preferences.ts`.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export const METRONOME_STORAGE_KEY = '@studio-music/metronome/v1';

/** Faixa ampla de andamento: de lento (30) a muito rápido (300). */
export const MIN_BPM = 30;
export const MAX_BPM = 300;
export const DEFAULT_BPM = 120;

export const MIN_BEATS_PER_MEASURE = 1;
export const MAX_BEATS_PER_MEASURE = 16;
export const DEFAULT_BEATS_PER_MEASURE = 4;

export const DEFAULT_SUBDIVISION = 1;
export const SUBDIVISION_OPTIONS: readonly number[] = [1, 2, 3, 4];

export type MetronomePreferences = {
  bpm: number;
  beatsPerMeasure: number;
  subdivision: number;
};

export const DEFAULT_METRONOME_PREFERENCES: MetronomePreferences = {
  bpm: DEFAULT_BPM,
  beatsPerMeasure: DEFAULT_BEATS_PER_MEASURE,
  subdivision: DEFAULT_SUBDIVISION,
};

export function validBpm(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) && number >= MIN_BPM && number <= MAX_BPM
    ? Math.floor(number)
    : DEFAULT_BPM;
}

export function validBeatsPerMeasure(value: unknown): number {
  const number = Number(value);
  return Number.isInteger(number) &&
    number >= MIN_BEATS_PER_MEASURE &&
    number <= MAX_BEATS_PER_MEASURE
    ? number
    : DEFAULT_BEATS_PER_MEASURE;
}

export function validSubdivision(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && SUBDIVISION_OPTIONS.includes(value)
    ? value
    : DEFAULT_SUBDIVISION;
}

export function sanitizeMetronomePreferences(
  value: unknown,
): MetronomePreferences {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ...DEFAULT_METRONOME_PREFERENCES };
  }
  const candidate = value as Record<string, unknown>;
  return {
    bpm: validBpm(candidate.bpm),
    beatsPerMeasure: validBeatsPerMeasure(candidate.beatsPerMeasure),
    subdivision: validSubdivision(candidate.subdivision),
  };
}

export async function loadMetronomePreferences(
  storage: Pick<typeof AsyncStorage, 'getItem'> = AsyncStorage,
): Promise<MetronomePreferences> {
  const raw = await storage.getItem(METRONOME_STORAGE_KEY);
  if (!raw) {
    return { ...DEFAULT_METRONOME_PREFERENCES };
  }
  try {
    return sanitizeMetronomePreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_METRONOME_PREFERENCES };
  }
}

export async function saveMetronomePreferences(
  preferences: MetronomePreferences,
  storage: Pick<typeof AsyncStorage, 'setItem'> = AsyncStorage,
): Promise<void> {
  await storage.setItem(
    METRONOME_STORAGE_KEY,
    JSON.stringify(sanitizeMetronomePreferences(preferences)),
  );
}
