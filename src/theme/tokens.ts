import type { TextStyle } from 'react-native';

export type ColorScheme = 'light' | 'dark';
export type ThemeId = 'classic' | 'gold' | 'ita' | 'ocean' | 'violet' | 'forest' | 'rose' | 'custom';
export type ThemeColors = {
  background: string;
  surface: string;
  text: string;
  primary: string;
};
export type CardTone = 'studio' | 'metronome' | 'tuner' | 'settings';

export type Palette = {
  scheme: ColorScheme;
  highContrast: boolean;
  background: string;
  surface: string;
  surfaceRaised: string;
  surfaceMuted: string;
  surfaceAccent: string;
  text: string;
  textMuted: string;
  border: string;
  borderMuted: string;
  borderWidth: number;
  actionPrimary: string;
  actionPrimaryText: string;
  actionSecondary: string;
  actionSecondaryText: string;
  accent: string;
  accentSoft: string;
  link: string;
  focusRing: string;
  overlay: string;
  shadow: string;
  success: string;
  warning: string;
  warningBg: string;
  warningFg: string;
  error: string;
  dangerBg: string;
  dangerFg: string;
  scoreSurface: string;
  scoreText: string;
  scoreMuted: string;
  staffLine: string;
  staffVoiceColors: readonly [string, string, string, string];
  keyboardWhiteKey: string;
  keyboardWhiteText: string;
  keyboardBlackKey: string;
  keyboardBlackText: string;
};

const light: Palette = {
  scheme: 'light', highContrast: false,
  background: '#F4F7F5', surface: '#FFFFFF', surfaceRaised: '#FFFFFF', surfaceMuted: '#EAF0EC', surfaceAccent: '#E1F1EA',
  text: '#17231D', textMuted: '#58675F', border: '#D8E2DC', borderMuted: '#E5ECE7', borderWidth: 1,
  actionPrimary: '#246B55', actionPrimaryText: '#FFFFFF', actionSecondary: '#E1F1EA', actionSecondaryText: '#174D3A',
  accent: '#246B55', accentSoft: '#DCEFE6', link: '#185B46', focusRing: '#135F49', overlay: 'rgba(12, 24, 18, 0.58)', shadow: 'rgba(18, 42, 30, 0.10)',
  success: '#176B50', warning: '#8A5B08', warningBg: '#FFF2D2', warningFg: '#654300', error: '#B42318', dangerBg: '#FCE8E6', dangerFg: '#8A1F1F',
  scoreSurface: '#FFFFFF', scoreText: '#18231E', scoreMuted: '#66736B', staffLine: '#54635A',
  staffVoiceColors: ['#18231E', '#185B46', '#5A4C83', '#86551D'],
  keyboardWhiteKey: '#FFFFFF', keyboardWhiteText: '#25352C', keyboardBlackKey: '#24312A', keyboardBlackText: '#FFFFFF',
};

const dark: Palette = {
  scheme: 'dark', highContrast: false,
  background: '#101713', surface: '#19231D', surfaceRaised: '#202C25', surfaceMuted: '#24332A', surfaceAccent: '#203C30',
  text: '#F0F6F1', textMuted: '#B4C2B8', border: '#35483C', borderMuted: '#29382F', borderWidth: 1,
  actionPrimary: '#79C9A9', actionPrimaryText: '#102219', actionSecondary: '#244A39', actionSecondaryText: '#D7F2E4',
  accent: '#79C9A9', accentSoft: '#244A39', link: '#91D8B9', focusRing: '#A1E6C8', overlay: 'rgba(0, 0, 0, 0.76)', shadow: 'rgba(0, 0, 0, 0.30)',
  success: '#62C79B', warning: '#F1C36D', warningBg: '#49391B', warningFg: '#FFE7B2', error: '#FF8B83', dangerBg: '#4D2523', dangerFg: '#FFE0DE',
  scoreSurface: '#171F1A', scoreText: '#F1F6F2', scoreMuted: '#AEBEB3', staffLine: '#AEBEB3',
  staffVoiceColors: ['#F1F6F2', '#91D8B9', '#D0B9F2', '#F2CD8C'],
  keyboardWhiteKey: '#F2F5F2', keyboardWhiteText: '#1C2B22', keyboardBlackKey: '#26332B', keyboardBlackText: '#FFFFFF',
};

const highContrastLight: Palette = {
  ...light, highContrast: true, background: '#FFFFFF', surface: '#FFFFFF', surfaceRaised: '#FFFFFF', surfaceMuted: '#FFFFFF', surfaceAccent: '#FFFFFF',
  text: '#000000', textMuted: '#000000', border: '#000000', borderMuted: '#000000', borderWidth: 2,
  actionPrimary: '#000000', actionPrimaryText: '#FFFFFF', actionSecondary: '#FFFFFF', actionSecondaryText: '#000000',
  accent: '#000000', accentSoft: '#FFFFFF', link: '#000000', focusRing: '#000000', overlay: 'rgba(0, 0, 0, 0.86)', shadow: 'rgba(0, 0, 0, 0.25)',
  success: '#005A31', warning: '#FFE600', warningBg: '#FFE600', warningFg: '#000000', error: '#B00000', dangerBg: '#FFE5E3', dangerFg: '#8A0000',
  scoreSurface: '#FFFFFF', scoreText: '#000000', scoreMuted: '#000000', staffLine: '#000000',
  staffVoiceColors: ['#000000', '#000000', '#000000', '#000000'],
  keyboardWhiteKey: '#FFFFFF', keyboardWhiteText: '#000000', keyboardBlackKey: '#000000', keyboardBlackText: '#FFFFFF',
};

const highContrastDark: Palette = {
  ...dark, highContrast: true, background: '#000000', surface: '#000000', surfaceRaised: '#000000', surfaceMuted: '#000000', surfaceAccent: '#000000',
  text: '#FFFFFF', textMuted: '#FFFFFF', border: '#FFFFFF', borderMuted: '#FFFFFF', borderWidth: 2,
  actionPrimary: '#FFFFFF', actionPrimaryText: '#000000', actionSecondary: '#000000', actionSecondaryText: '#FFFFFF',
  accent: '#FFFFFF', accentSoft: '#000000', link: '#FFE600', focusRing: '#FFE600', overlay: 'rgba(0, 0, 0, 0.92)', shadow: '#FFFFFF',
  success: '#33D98A', warning: '#FFE600', warningBg: '#000000', warningFg: '#FFE600', error: '#FF7979', dangerBg: '#3D0000', dangerFg: '#FFDAD6',
  scoreSurface: '#000000', scoreText: '#FFFFFF', scoreMuted: '#FFFFFF', staffLine: '#FFFFFF',
  staffVoiceColors: ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'],
  keyboardWhiteKey: '#000000', keyboardWhiteText: '#FFFFFF', keyboardBlackKey: '#FFFFFF', keyboardBlackText: '#000000',
};

export function luminance(hex: string): number {
  const normalized = hex.replace('#', '');
  const channels = [0, 2, 4].map((i) => parseInt(normalized.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((channel) => channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastRatio(foreground: string, background: string): number {
  const a = luminance(foreground), b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
const presetAccents = {
  classic: { light: '#246B55', dark: '#79C9A9' },
  gold: { light: '#805B12', dark: '#DDBB65' },
  ita: { light: '#176546', dark: '#78CFA8' },
  ocean: { light: '#005B80', dark: '#83D8F1' },
  violet: { light: '#5A3B88', dark: '#C5A3F1' },
  forest: { light: '#355A2C', dark: '#A7CC87' },
  rose: { light: '#8A305C', dark: '#E7A0C2' },
} as const;

const presetAccentsSoft = {
  classic: { light: '#DCEFE6', dark: '#203C30' },
  gold: { light: '#F5EBD1', dark: '#41351E' },
  ita: { light: '#E4F1E8', dark: '#203A2D' },
  ocean: { light: '#E1F0F6', dark: '#193541' },
  violet: { light: '#EEE7F7', dark: '#332745' },
  forest: { light: '#E8F0E2', dark: '#2B3823' },
  rose: { light: '#F5E5EC', dark: '#402936' },
} as const;

const presetAccentSecondary = {
  classic: { light: '#58675F', dark: '#B4C2B8' },
  gold: { light: '#9A6A13', dark: '#E4BE69' },
  ita: { light: '#A36B0C', dark: '#EDBC55' },
  ocean: { light: '#29758F', dark: '#8CCFE2' },
  violet: { light: '#75569E', dark: '#D3B9F4' },
  forest: { light: '#617B43', dark: '#B7D59A' },
  rose: { light: '#9B5575', dark: '#E8AFC8' },
} as const;

export function themeContrastIssues(colors: ThemeColors): string[] {
  if (Object.values(colors).some((color) => typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color))) {
    return ['Use cores no formato #RRGGBB.'];
  }
  const pairs = [
    ['Texto e fundo', colors.text, colors.background, 4.5],
    ['Texto e superfície', colors.text, colors.surface, 4.5],
    ['Cor principal e fundo', colors.primary, colors.background, 4.5],
    ['Cor principal e superfície', colors.primary, colors.surface, 4.5],
  ] as const;
  return pairs.flatMap(([label, foreground, background, minimum]) => {
    const ratio = contrastRatio(foreground, background);
    return ratio >= minimum ? [] : [`${label}: ${ratio.toFixed(2)}:1. O mínimo AA é ${minimum.toFixed(1)}:1.`];
  });
}

export function paletteFor(
  scheme: ColorScheme,
  highContrast: boolean,
  themeId: ThemeId = 'classic',
  custom?: ThemeColors,
  goldKeys = false,
): Palette {
  if (highContrast) return scheme === 'dark' ? highContrastDark : highContrastLight;
  const base = scheme === 'dark' ? dark : light;
  const gold = goldKeys || themeId === 'gold'
    ? {
      keyboardBlackKey: scheme === 'dark' ? '#D8AC47' : '#D4A72C',
      keyboardBlackText: '#211A08',
    }
    : {};

  if (themeId in presetAccents) {
    const id = themeId as keyof typeof presetAccents;
    const primary = presetAccents[id][scheme];
    const accent = presetAccentSecondary[id][scheme];
    const accentSoft = presetAccentsSoft[id][scheme];
    return {
      ...base,
      ...gold,
      actionPrimary: primary,
      actionPrimaryText: scheme === 'dark' ? '#102219' : '#FFFFFF',
      actionSecondary: accentSoft,
      actionSecondaryText: scheme === 'dark' ? '#F0F6F1' : '#17231D',
      accent,
      accentSoft,
      surfaceAccent: accentSoft,
      link: primary,
      focusRing: primary,
    };
  }

  if (themeId !== 'custom' || !custom) return { ...base, ...gold };

  const validHex = (value: string, fallback: string) => /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
  const background = validHex(custom.background, base.background);
  const surface = validHex(custom.surface, base.surface);
  const text = validHex(custom.text, base.text);
  const primary = validHex(custom.primary, base.actionPrimary);
  const onPrimary = contrastRatio('#000000', primary) >= contrastRatio('#FFFFFF', primary) ? '#000000' : '#FFFFFF';
  const voices = (luminance(surface) >= 0.35 ? light : dark).staffVoiceColors;
  const voiceColor = (index: 2 | 3) => contrastRatio(voices[index], surface) >= 4.5 ? voices[index] : text;
  return {
    ...base,
    ...gold,
    background,
    surface,
    surfaceRaised: surface,
    surfaceMuted: scheme === 'dark' ? '#252F29' : '#EDF1EE',
    surfaceAccent: scheme === 'dark' ? '#273B30' : '#E5F0E9',
    text,
    textMuted: text,
    border: scheme === 'dark' ? '#596B60' : '#C5D1C9',
    borderMuted: scheme === 'dark' ? '#3C4C42' : '#D9E2DC',
    actionPrimary: primary,
    actionPrimaryText: onPrimary,
    actionSecondary: scheme === 'dark' ? '#293B30' : '#E6EEE9',
    actionSecondaryText: text,
    accent: primary,
    accentSoft: scheme === 'dark' ? '#293B30' : '#E6EEE9',
    link: primary,
    focusRing: primary,
    scoreSurface: surface,
    scoreText: text,
    scoreMuted: text,
    staffLine: text,
    staffVoiceColors: [text, primary, voiceColor(2), voiceColor(3)],
  };
}

export const space = {
  xxs: 4, xs: 8, sm: 12, md: 16, lg: 24, xl: 32, xxl: 40, xxxl: 48, section: 64,
} as const;
export const radius = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20, pill: 999, chip: 8, button: 10, card: 16, popup: 32,
} as const;
export const borderWidth = { hairline: 1, thin: 1, thick: 2, heavy: 2 } as const;
export const shadowOffset = { x: 0, y: 2 } as const;
export function shadowFor(palette: Palette, options?: { pressed?: boolean; reduceMotion?: boolean }): string {
  if (palette.highContrast) return 'none';
  if (options?.pressed && !options.reduceMotion) return '0px 0px 0px transparent';
  return `0px ${options?.pressed ? 1 : shadowOffset.y}px 12px ${palette.shadow}`;
}
export const layout = {
  screenPadding: 20, maxContentWidth: 1280, minTouchTarget: 44, homeButtonMinHeight: 64, navigationRailWidth: 224,
} as const;
export const motion = { pressedOffset: 1, disabledOpacity: 0.42, transitionDuration: 220 } as const;

type VariantDefinition = {
  fontSize: number;
  lineHeight: number;
  fontWeight: NonNullable<TextStyle['fontWeight']>;
  letterSpacing?: number;
  textTransform?: TextStyle['textTransform'];
  fontVariant?: TextStyle['fontVariant'];
};
export const typography = {
  title: { fontSize: 30, lineHeight: 36, fontWeight: '600' },
  hero: { fontSize: 36, lineHeight: 40, fontWeight: '600' },
  heading: { fontSize: 24, lineHeight: 32, fontWeight: '600' },
  cardTitle: { fontSize: 20, lineHeight: 28, fontWeight: '600' },
  subheading: { fontSize: 18, lineHeight: 28, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  overline: { fontSize: 12, lineHeight: 16, fontWeight: '600', letterSpacing: 0.5, textTransform: 'uppercase' },
  button: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  small: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  numeric: { fontSize: 36, lineHeight: 40, fontWeight: '700', fontVariant: ['tabular-nums'] },
  musicalDisplay: { fontSize: 64, lineHeight: 72, fontWeight: '700', fontVariant: ['tabular-nums'] },
} as const satisfies Record<string, VariantDefinition>;
export type TextVariant = keyof typeof typography;
export type TextSizePreference = 'normal' | 'large' | 'xlarge';
export const textScaleFor: Record<TextSizePreference, number> = { normal: 1, large: 1.25, xlarge: 1.5 };
export function scaledTextStyle(variant: TextVariant, scale: number): TextStyle {
  const base = typography[variant];
  return {
    fontSize: Math.round(base.fontSize * scale),
    lineHeight: Math.round(base.lineHeight * scale),
    fontWeight: base.fontWeight,
    ...('letterSpacing' in base ? { letterSpacing: base.letterSpacing } : {}),
    ...('textTransform' in base ? { textTransform: base.textTransform } : {}),
    ...('fontVariant' in base ? { fontVariant: base.fontVariant } : {}),
  };
}
export const semanticSpacing = {
  4: space.xxs, 8: space.xs, 12: space.sm, 16: space.md, 24: space.lg, 32: space.xl, 40: space.xxl, 48: space.xxxl, 64: space.section,
} as const;
