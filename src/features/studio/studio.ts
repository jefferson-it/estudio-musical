import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { NoOpAudioPort, type AudioPort } from "@/features/audio/audio-port";
import { DEFAULT_INSTRUMENT, getInstrument, type InstrumentId } from "@/features/audio/instrument-catalog";
import type { Hymn, VoiceId } from "@/features/music-model/types";
import { transpose } from "@/features/music-resolution/resolution";
import { PlaybackEngine } from "@/features/playback/playback-engine";
import type { StudioPlayback, StudioSettings } from "./studio-types";

function defaultSettings(): StudioSettings {
  return {
    playbackInstrument: DEFAULT_INSTRUMENT,
    voiceInstruments: {},
    voiceOctaves: {},
    transposition: 0,
    bpm: 60,
    isRepeating: false,
  };
}

export interface StudioController {
  hino: Hymn | null;
  settings: StudioSettings;
  playback: StudioPlayback;
  loadHymn(hymn: Hymn): void;
  setTransposition(semitones: number): void;
  setPlaybackInstrument(instrument: InstrumentId): void;
  setVoiceInstrument(voice: VoiceId, instrument?: string): void;
  setVoiceOctave(voice: VoiceId, octave: number): void;
  setEnabledVoices(voices: readonly VoiceId[] | undefined): void;
  setBpm(bpm: number): void;
  setRepeating(repeat: boolean): void;
  toggleRepeat(): void;
  play(): void;
  pause(): void;
  stop(): void;
  goToStart(): void;
}

export function useStudio({ audioPort: supplied }: { audioPort?: AudioPort } = {}): StudioController {
  const engine = useMemo(() => new PlaybackEngine(supplied ?? new NoOpAudioPort()), [supplied]);
  const playback = useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot);
  const [hino, setHino] = useState<Hymn | null>(null);
  const [settings, setSettings] = useState(defaultSettings);
  const currentSettings = useRef(settings);
  const source = useRef<Hymn | null>(null);

  useEffect(() => () => engine.stop(), [engine]);

  const changeSettings = useCallback((patch: Partial<StudioSettings>) => {
    const next = { ...currentSettings.current, ...patch };
    currentSettings.current = next;
    setSettings(next);
    engine.configure({ ...next, instrument: next.playbackInstrument });
  }, [engine]);

  const loadHymn = useCallback((hymn: Hymn) => {
    const semitones = currentSettings.current.transposition;
    const resolved = semitones ? transpose(hymn, semitones) : hymn;
    engine.load(resolved);
    source.current = hymn;
    setHino(resolved);
  }, [engine]);

  const setTransposition = useCallback((semitones: number) => {
    if (!Number.isFinite(semitones)) return;
    const next = currentSettings.current.transposition + Math.trunc(semitones);
    changeSettings({ transposition: next });
    const hymn = source.current;
    if (!hymn) return;
    const resolved = next ? transpose(hymn, next) : hymn;
    engine.load(resolved, true);
    setHino(resolved);
  }, [changeSettings, engine]);

  const setVoiceInstrument = useCallback((voice: VoiceId, instrument?: string) => {
    const voiceInstruments = { ...currentSettings.current.voiceInstruments };
    if (instrument === undefined) delete voiceInstruments[voice];
    else voiceInstruments[voice] = getInstrument(instrument).id;
    changeSettings({ voiceInstruments });
  }, [changeSettings]);

  const setVoiceOctave = useCallback((voice: VoiceId, octave: number) => {
    if (!Number.isFinite(octave)) return;
    changeSettings({
      voiceOctaves: { ...currentSettings.current.voiceOctaves, [voice]: Math.max(-3, Math.min(3, Math.trunc(octave))) },
    });
  }, [changeSettings]);

  const setPlaybackInstrument = useCallback((instrument: InstrumentId) => {
    changeSettings({ playbackInstrument: getInstrument(instrument).id });
  }, [changeSettings]);

  const setEnabledVoices = useCallback((voices: readonly VoiceId[] | undefined) => {
    changeSettings({ enabledVoices: voices });
  }, [changeSettings]);
  const setBpm = useCallback((bpm: number) => {
    if (Number.isFinite(bpm)) changeSettings({ bpm });
  }, [changeSettings]);
  const setRepeating = useCallback((isRepeating: boolean) => changeSettings({ isRepeating }), [changeSettings]);
  const toggleRepeat = useCallback(() => setRepeating(!currentSettings.current.isRepeating), [setRepeating]);

  return {
    hino,
    settings,
    playback,
    loadHymn,
    setTransposition,
    setPlaybackInstrument,
    setVoiceInstrument,
    setVoiceOctave,
    setEnabledVoices,
    setBpm,
    setRepeating,
    toggleRepeat,
    play: engine.play,
    pause: engine.pause,
    stop: engine.stop,
    goToStart: engine.stop,
  };
}
