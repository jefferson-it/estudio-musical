import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_INSTRUMENT, INSTRUMENTS, type InstrumentId } from '@/features/audio/instrument-catalog';

export const KEYBOARD_MIN_HEIGHT = 132;
export const KEYBOARD_MAX_HEIGHT = 360;

const KEY = '@studio-music/studio-layout/v2';

export type StudioLayoutPreferences = {
  arrangement: 'stacked' | 'side';
  keyboardScale: number;
  keyboardHeight: number;
  sideKeyboardRatio: number;
  showNoteNames: boolean;
  visibleVoices: string[];
  mutedVoices: string[];
  orchestraMode: boolean;
  pageMode: 'single' | 'double';
  scoreZoom: number;
  octave: number;
  octaveCount: number;
  bpm: number;
  transposition: number;
  repeating: boolean;
  playbackInstrument: InstrumentId;
  voiceInstruments: Partial<Record<string, InstrumentId>>;
  voiceOctaves: Partial<Record<string, number>>;
};

export const DEFAULT_STUDIO_LAYOUT: StudioLayoutPreferences = {
  arrangement: 'stacked',
  keyboardScale: 1,
  keyboardHeight: 220,
  sideKeyboardRatio: 0.42,
  showNoteNames: true,
  visibleVoices: [],
  mutedVoices: [],
  orchestraMode: false,
  pageMode: 'single',
  scoreZoom: 1,
  octave: 2,
  octaveCount: 2,
  bpm: 60,
  transposition: 0,
  repeating: false,
  playbackInstrument: DEFAULT_INSTRUMENT,
  voiceInstruments: {},
  voiceOctaves: {},
};

export async function loadStudioLayout(): Promise<StudioLayoutPreferences> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return DEFAULT_STUDIO_LAYOUT;
  try {
    const value = JSON.parse(raw) as Partial<StudioLayoutPreferences>;
    return {
      arrangement: value.arrangement === 'side' ? 'side' : 'stacked',
      keyboardScale: typeof value.keyboardScale === 'number' ? Math.max(0.7, Math.min(1.3, value.keyboardScale)) : 1,
      keyboardHeight: typeof value.keyboardHeight === 'number' ? Math.max(KEYBOARD_MIN_HEIGHT, Math.min(KEYBOARD_MAX_HEIGHT, value.keyboardHeight)) : DEFAULT_STUDIO_LAYOUT.keyboardHeight,
      sideKeyboardRatio: typeof value.sideKeyboardRatio === 'number' ? Math.max(0.38, Math.min(0.48, value.sideKeyboardRatio)) : DEFAULT_STUDIO_LAYOUT.sideKeyboardRatio,
      showNoteNames: typeof value.showNoteNames === 'boolean' ? value.showNoteNames : true,
      visibleVoices: Array.isArray(value.visibleVoices) ? value.visibleVoices.filter((voice): voice is string => typeof voice === 'string') : [],
      mutedVoices: Array.isArray(value.mutedVoices) ? value.mutedVoices.filter((voice): voice is string => typeof voice === 'string') : [],
      orchestraMode: typeof value.orchestraMode === 'boolean' ? value.orchestraMode : false,
      pageMode: value.pageMode === 'double' ? 'double' : 'single',
      scoreZoom: typeof value.scoreZoom === 'number' ? Math.max(0.75, Math.min(1.5, value.scoreZoom)) : 1,
      octave: typeof value.octave === 'number' ? Math.max(1, Math.min(6, Math.round(value.octave))) : DEFAULT_STUDIO_LAYOUT.octave,
      octaveCount: value.octaveCount === 1 || value.octaveCount === 3 ? value.octaveCount : 2,
      bpm: typeof value.bpm === 'number' ? Math.max(30, Math.min(240, Math.round(value.bpm))) : DEFAULT_STUDIO_LAYOUT.bpm,
      transposition: typeof value.transposition === 'number' ? Math.max(-12, Math.min(12, Math.round(value.transposition))) : DEFAULT_STUDIO_LAYOUT.transposition,
      repeating: typeof value.repeating === 'boolean' ? value.repeating : DEFAULT_STUDIO_LAYOUT.repeating,
      playbackInstrument: instrumentId(value.playbackInstrument) ?? DEFAULT_INSTRUMENT,
      voiceInstruments: Object.fromEntries(Object.entries(value.voiceInstruments ?? {}).flatMap(([voice, stored]) => {
        const instrument = instrumentId(stored);
        return instrument ? [[voice, instrument]] : [];
      })),
      voiceOctaves: Object.fromEntries(Object.entries(value.voiceOctaves ?? {}).filter(([, octave]) => (
        typeof octave === 'number' && Number.isInteger(octave) && octave >= -2 && octave <= 2
      ))),
    };
  } catch { return DEFAULT_STUDIO_LAYOUT; }
}

function instrumentId(value: unknown): InstrumentId | undefined {
  return INSTRUMENTS.find((item) => item.id === value)?.id;
}

export async function saveStudioLayout(value: StudioLayoutPreferences): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(value));
}
