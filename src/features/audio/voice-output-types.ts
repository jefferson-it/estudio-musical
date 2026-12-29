import type { InstrumentDefinition } from "./instrument-catalog";

export type VoiceSample = {
  key: string;
  rootMidi: number;
  source?: number | string;
  instrument: InstrumentDefinition;
};

export type VoiceEnvelope = { attack: number; release: number; volume: number };
export type PlayingVoice = { release(): void; cancel(): void };

export interface VoiceOutput {
  unlock(): Promise<void>;
  prepare(sample: VoiceSample, polyphony?: number): Promise<void>;
  start(
    sample: VoiceSample,
    ratio: number,
    envelope: VoiceEnvelope,
    onEnded: () => void,
    canStart: () => boolean,
  ): Promise<PlayingVoice | undefined>;
  dispose(): void;
}
