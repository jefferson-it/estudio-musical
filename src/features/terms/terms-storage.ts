import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  sanitizeTermsAcceptance,
  type TermsAcceptance,
} from '@/features/terms/terms-policy';

export const TERMS_STORAGE_KEY = '@studio-music/terms-acceptance/v1';

type StorageAdapter = Pick<typeof AsyncStorage, 'getItem' | 'setItem'>;

export async function loadTermsAcceptance(
  storage: StorageAdapter = AsyncStorage,
): Promise<TermsAcceptance | null> {
  const raw = await storage.getItem(TERMS_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return sanitizeTermsAcceptance(JSON.parse(raw));
  } catch {
    return null;
  }
}

export async function saveTermsAcceptance(
  acceptance: TermsAcceptance,
  storage: StorageAdapter = AsyncStorage,
): Promise<void> {
  const safeAcceptance = sanitizeTermsAcceptance(acceptance);

  if (!safeAcceptance) {
    throw new Error('Registro de aceite inválido.');
  }

  await storage.setItem(TERMS_STORAGE_KEY, JSON.stringify(safeAcceptance));
}
