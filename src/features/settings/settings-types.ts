import { themeContrastIssues, type TextSizePreference, type ThemeColors, type ThemeId } from '@/theme/tokens';

export type ThemePreference = 'system' | 'light' | 'dark';
export type { TextSizePreference, ThemeId };
export type ThemeChoice = Pick<AppSettings, 'themePreference' | 'themeId' | 'customTheme' | 'goldKeys'>;

export type AppSettings = {
  themePreference: ThemePreference;
  themeId: ThemeId;
  customTheme: ThemeColors;
  goldKeys: boolean;
  textSize: TextSizePreference;
  highContrast: boolean;
  reduceMotion: boolean;
};

export const DEFAULT_SETTINGS: AppSettings = {
  themePreference: 'system',
  themeId: 'classic',
  customTheme: { background: '#F4F7F5', surface: '#FFFFFF', text: '#17231D', primary: '#246B55' },
  goldKeys: false,
  textSize: 'normal',
  highContrast: false,
  reduceMotion: false,
};

export const THEME_PRESETS: readonly { value: ThemeId; label: string }[] = [
  { value: 'classic', label: 'Clássico' }, { value: 'gold', label: 'Dourado' },
  { value: 'ita', label: 'ITA' }, { value: 'ocean', label: 'Oceano' },
  { value: 'violet', label: 'Violeta' }, { value: 'forest', label: 'Bosque' },
  { value: 'rose', label: 'Rosé' }, { value: 'custom', label: 'Personalizado' },
];

export function themeChoice(settings: AppSettings): ThemeChoice {
  const { themePreference, themeId, customTheme, goldKeys } = settings;
  return { themePreference, themeId, customTheme, goldKeys };
}

export const THEME_OPTIONS: readonly { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
  { value: 'system', label: 'Sistema' },
];

export const TEXT_SIZE_OPTIONS: readonly { value: TextSizePreference; label: string }[] = [
  { value: 'normal', label: '100%' },
  { value: 'large', label: '125%' },
  { value: 'xlarge', label: '150%' },
];

const THEME_VALUES: readonly ThemePreference[] = ['system', 'light', 'dark'];
const TEXT_SIZE_VALUES: readonly TextSizePreference[] = ['normal', 'large', 'xlarge'];

export function sanitizeSettings(value: unknown): AppSettings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_SETTINGS };
  const candidate = value as Record<string, unknown>;
  const custom = candidate.customTheme as Partial<ThemeColors> | undefined;
  const validCustom = custom && (['background', 'surface', 'text', 'primary'] as const)
    .every((key) => typeof custom[key] === 'string' && /^#[0-9a-f]{6}$/i.test(custom[key]!));
  return {
    themePreference: THEME_VALUES.includes(candidate.themePreference as ThemePreference)
      ? candidate.themePreference as ThemePreference
      : DEFAULT_SETTINGS.themePreference,
    themeId: THEME_PRESETS.some(({ value }) => value === candidate.themeId) ? candidate.themeId as ThemeId : 'classic',
    customTheme: validCustom && !themeContrastIssues(custom as ThemeColors).length ? custom as ThemeColors : DEFAULT_SETTINGS.customTheme,
    goldKeys: candidate.goldKeys === true || candidate.themeId === 'gold',
    textSize: TEXT_SIZE_VALUES.includes(candidate.textSize as TextSizePreference)
      ? candidate.textSize as TextSizePreference
      : DEFAULT_SETTINGS.textSize,
    highContrast: typeof candidate.highContrast === 'boolean' ? candidate.highContrast : DEFAULT_SETTINGS.highContrast,
    reduceMotion: typeof candidate.reduceMotion === 'boolean' ? candidate.reduceMotion : DEFAULT_SETTINGS.reduceMotion,
  };
}
