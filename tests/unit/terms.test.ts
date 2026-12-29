import {
  createTermsAcceptance,
  CURRENT_TERMS_VERSION,
  formatAcceptanceDate,
  needsTermsAcceptance,
  sanitizeTermsAcceptance,
} from '@/features/terms/terms-policy';
import {
  loadTermsAcceptance,
  saveTermsAcceptance,
  TERMS_STORAGE_KEY,
} from '@/features/terms/terms-storage';
import { LEGAL_VERSION } from '@/content/legal/version';

type Storage = Parameters<typeof loadTermsAcceptance>[0];

function fakeStorage(initial?: string): Storage & { read: () => string | null } {
  let value: string | null = initial ?? null;
  return {
    getItem: async () => value,
    setItem: async (_key: string, next: string) => {
      value = next;
    },
    read: () => value,
  } as Storage & { read: () => string | null };
}

describe('terms policy', () => {
  it('ties the terms version to the legal document version', () => {
    expect(CURRENT_TERMS_VERSION).toBe(LEGAL_VERSION);
    expect(CURRENT_TERMS_VERSION).toBe('2026.1-provisorio');
  });

  it('requires acceptance when there is no record or the version differs', () => {
    expect(needsTermsAcceptance(null)).toBe(true);
    expect(needsTermsAcceptance({ version: 'old', acceptedAt: new Date().toISOString() })).toBe(true);
    expect(
      needsTermsAcceptance({
        version: CURRENT_TERMS_VERSION,
        acceptedAt: new Date().toISOString(),
      }),
    ).toBe(false);
  });

  it('rejects malformed records', () => {
    expect(sanitizeTermsAcceptance(null)).toBeNull();
    expect(sanitizeTermsAcceptance([])).toBeNull();
    expect(sanitizeTermsAcceptance({ version: '', acceptedAt: '2026-01-01T00:00:00.000Z' })).toBeNull();
    expect(sanitizeTermsAcceptance({ version: 'v1', acceptedAt: 'not-a-date' })).toBeNull();
  });

  it('creates an acceptance with the exact version and ISO timestamp', () => {
    const now = new Date('2026-12-28T12:34:56.000Z');
    const record = createTermsAcceptance('2026.1-provisorio', now);

    expect(record).toEqual({ version: '2026.1-provisorio', acceptedAt: '2026-12-28T12:34:56.000Z' });
  });

  it('formats the acceptance date for display', () => {
    expect(formatAcceptanceDate('not-a-date')).toBe('data inválida');
    expect(formatAcceptanceDate('2026-12-28T12:34:56.000Z')).toMatch(/^\d{2}\/\d{2}\/2026 às \d{2}:\d{2}$/);
  });
});

describe('terms storage', () => {
  it('uses the versioned storage key', () => {
    expect(TERMS_STORAGE_KEY).toBe('@studio-music/terms-acceptance/v1');
  });

  it('returns null for empty, corrupted or invalid stored values', async () => {
    await expect(loadTermsAcceptance(fakeStorage())).resolves.toBeNull();
    await expect(loadTermsAcceptance(fakeStorage('{broken'))).resolves.toBeNull();
    await expect(loadTermsAcceptance(fakeStorage('{"version":"x"}'))).resolves.toBeNull();
  });

  it('persists and reloads a valid acceptance', async () => {
    const storage = fakeStorage();
    const record = { version: '2026.1-provisorio', acceptedAt: '2026-12-28T12:00:00.000Z' };

    await saveTermsAcceptance(record, storage);

    expect(JSON.parse(storage.read()!)).toEqual(record);
    await expect(loadTermsAcceptance(storage)).resolves.toEqual(record);
  });

  it('refuses to save an invalid acceptance', async () => {
    const storage = fakeStorage();
    await expect(
      saveTermsAcceptance({ version: '', acceptedAt: 'x' } as never, storage),
    ).rejects.toThrow('Registro de aceite inválido.');
    expect(storage.read()).toBeNull();
  });
});
