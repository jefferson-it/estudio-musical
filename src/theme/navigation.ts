import { DarkTheme, DefaultTheme } from 'expo-router';

import type { Palette } from '@/theme/tokens';

export function buildNavigationTheme(palette: Palette) {
  const base = palette.scheme === 'dark' ? DarkTheme : DefaultTheme;

  return {
    ...base,
    dark: palette.scheme === 'dark',
    colors: {
      ...base.colors,
      primary: palette.link,
      background: palette.background,
      card: palette.background,
      text: palette.text,
      border: palette.border,
      notification: palette.actionPrimary,
    },
  };
}
