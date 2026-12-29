jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import AsyncStorage from '@react-native-async-storage/async-storage';

import { loadInstrumentPreference, saveInstrumentPreference } from '@/features/audio/instrument-preferences';

describe('instrument preferences', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('uses piano when no instrument has been selected', async () => {
    await expect(loadInstrumentPreference()).resolves.toBe('piano');
  });

  it('persists the selected instrument between screen sessions', async () => {
    await saveInstrumentPreference('violin');
    await expect(loadInstrumentPreference()).resolves.toBe('violin');
  });

  it('persists the electronic organ selection between screen sessions', async () => {
    await saveInstrumentPreference('organ');
    await expect(loadInstrumentPreference()).resolves.toBe('organ');
  });

  it('falls back to piano for an unknown stored instrument', async () => {
    await AsyncStorage.setItem('@studio-music/audio/instrument/v1', 'unknown');
    await expect(loadInstrumentPreference()).resolves.toBe('piano');
  });
});
