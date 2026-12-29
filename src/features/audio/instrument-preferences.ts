import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_INSTRUMENT, INSTRUMENTS, type InstrumentId } from './instrument-catalog';

const STORAGE_KEY = '@studio-music/audio/instrument/v1';

function isInstrumentId(value: string | null): value is InstrumentId {
  return value !== null && INSTRUMENTS.some((instrument) => instrument.id === value);
}

export async function loadInstrumentPreference(): Promise<InstrumentId> {
  try {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    return isInstrumentId(stored) ? stored : DEFAULT_INSTRUMENT;
  } catch {
    return DEFAULT_INSTRUMENT;
  }
}

export async function saveInstrumentPreference(instrument: InstrumentId): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, instrument);
}
