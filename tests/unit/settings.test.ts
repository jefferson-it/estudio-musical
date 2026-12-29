import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

import {
  loadSettings,
  saveSettings,
  SETTINGS_STORAGE_KEY,
} from '@/features/settings/settings-storage';
import { DEFAULT_SETTINGS, sanitizeSettings } from '@/features/settings/settings-types';
import { contrastRatio, paletteFor, type Palette } from '@/theme/tokens';
import { scaledTextStyle, textScaleFor } from '@/theme/typography';

type Storage = Parameters<typeof loadSettings>[0];

function fakeStorage(initial?: string): Storage {
  let value: string | null = initial ?? null;
  return {
    getItem: async () => value,
    setItem: async (_key: string, next: string) => { value = next; },
  } as Storage;
}

describe('settings sanitization and storage', () => {
  it('falls back to defaults for missing or invalid values', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings(['dark'])).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings({ themePreference: 'neon', textSize: 'huge', highContrast: 'yes' })).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps valid fields and normalizes the single visual identity', () => {
    expect(sanitizeSettings({
      themePreference: 'dark',
      themeId: 'gold',
      textSize: 'invalid',
      highContrast: true,
      reduceMotion: 'no',
    })).toEqual({
      ...DEFAULT_SETTINGS,
      themePreference: 'dark',
      themeId: 'classic',
      textSize: 'normal',
      highContrast: true,
      reduceMotion: false,
    });
  });

  it('loads defaults when storage is empty or corrupted', async () => {
    await expect(loadSettings(fakeStorage())).resolves.toEqual(DEFAULT_SETTINGS);
    await expect(loadSettings(fakeStorage('{not json'))).resolves.toEqual(DEFAULT_SETTINGS);
  });

  it('round trips settings through storage under the versioned key', async () => {
    const storage = fakeStorage();
    const next = sanitizeSettings({
      themePreference: 'dark',
      textSize: 'large',
      highContrast: true,
      reduceMotion: true,
    });
    await saveSettings(next, storage);
    await expect(loadSettings(storage)).resolves.toEqual(next);
    expect(SETTINGS_STORAGE_KEY).toBe('@studio-music/settings/v1');
  });
});

describe('semantic theme tokens', () => {
  const palettes: Palette[] = [
    paletteFor('light', false),
    paletteFor('dark', false),
    paletteFor('light', true),
    paletteFor('dark', true),
  ];

  it('exposes only one identity with light, dark and high contrast modes', () => {
    expect(new Set(palettes.map((palette) => palette.background))).toHaveProperty('size', 4);
    expect(palettes.map((palette) => palette.highContrast)).toEqual([false, false, true, true]);
  });

  it.each([
    ['light', paletteFor('light', false)],
    ['dark', paletteFor('dark', false)],
    ['light high contrast', paletteFor('light', true)],
    ['dark high contrast', paletteFor('dark', true)],
  ])('keeps body and interactive colors accessible in %s', (_name, palette) => {
    expect(contrastRatio(palette.text, palette.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.text, palette.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.textMuted, palette.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.actionPrimaryText, palette.actionPrimary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.link, palette.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.success, palette.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.error, palette.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.keyboardWhiteText, palette.keyboardWhiteKey)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.keyboardBlackText, palette.keyboardBlackKey)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.scoreText, palette.scoreSurface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.warningFg, palette.warningBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(palette.dangerFg, palette.dangerBg)).toBeGreaterThanOrEqual(4.5);
  });

  it('retains the requested text size factors', () => {
    const base = scaledTextStyle('body', textScaleFor.normal);
    const large = scaledTextStyle('body', textScaleFor.large);
    const xlarge = scaledTextStyle('body', textScaleFor.xlarge);
    expect(large.fontSize).toBeGreaterThan(base.fontSize!);
    expect(xlarge.fontSize).toBeGreaterThan(large.fontSize!);
    expect(xlarge.lineHeight).toBeGreaterThan(large.lineHeight!);
  });
});

describe('AsyncStorage mock wiring', () => {
  it('is active in the test environment', async () => {
    await mockAsyncStorage.setItem('probe', '1');
    await expect(mockAsyncStorage.getItem('probe')).resolves.toBe('1');
  });
});
