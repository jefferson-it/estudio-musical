import type { InstrumentId } from "@/features/audio/instrument-catalog";
import type { Hymn, VoiceId } from "@/features/music-model/types";
import type { PlaybackState } from "@/features/playback/playback-engine";

export interface StudioSettings {
  playbackInstrument: InstrumentId;
  voiceInstruments: Partial<Record<VoiceId, InstrumentId>>;
  voiceOctaves: Partial<Record<VoiceId, number>>;
  enabledVoices?: readonly VoiceId[];
  transposition: number;
  bpm: number;
  isRepeating: boolean;
}

export type StudioPlayback = PlaybackState;

export interface StudioState {
  hino: Hymn | null;
  settings: StudioSettings;
  playback: StudioPlayback;
}
