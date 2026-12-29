import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  DEFAULT_SETTINGS,
  sanitizeSettings,
  type AppSettings,
} from '@/features/settings/settings-types';

export const SETTINGS_STORAGE_KEY = '@studio-music/settings/v1';

type StorageAdapter = Pick<typeof AsyncStorage, 'getItem' | 'setItem'>;

export async function loadSettings(storage: StorageAdapter = AsyncStorage): Promise<AppSettings> {
  const raw = await storage.getItem(SETTINGS_STORAGE_KEY);

  if (!raw) {
    return { ...DEFAULT_SETTINGS };
  }

  try {
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(
  settings: AppSettings,
  storage: StorageAdapter = AsyncStorage,
): Promise<void> {
  const safeSettings = sanitizeSettings(settings);
  await storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(safeSettings));
}
