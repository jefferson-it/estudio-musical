/**
 * Public API for the metronome feature.
 */
export { createMetronomeEngine } from './metronome-engine';
export type {
  MetronomeEngine,
  MetronomeState,
  MetronomeTickEvent,
  ClickType,
  MetronomeStatus,
  MetronomeAudioPort,
} from './metronome-types';
export { NoOpMetronomeAudioPort, ExpoMetronomeAudioPort } from './metronome-audio-port';
export {
  loadMetronomePreferences,
  saveMetronomePreferences,
  sanitizeMetronomePreferences,
  validBpm,
  validBeatsPerMeasure,
  validSubdivision,
  DEFAULT_BPM,
  MAX_BPM,
  MIN_BPM,
  MIN_BEATS_PER_MEASURE,
  MAX_BEATS_PER_MEASURE,
  DEFAULT_BEATS_PER_MEASURE,
  DEFAULT_SUBDIVISION,
  SUBDIVISION_OPTIONS,
  METRONOME_STORAGE_KEY,
} from './metronome-preferences';
export type { MetronomePreferences } from './metronome-preferences';
