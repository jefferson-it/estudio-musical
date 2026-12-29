import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { useColorScheme } from 'react-native';

import { loadSettings, saveSettings } from '@/features/settings/settings-storage';
import {
  DEFAULT_SETTINGS,
  sanitizeSettings,
  themeChoice,
  type AppSettings,
  type ThemeChoice,
} from '@/features/settings/settings-types';
import { paletteFor, themeContrastIssues, type ColorScheme, type Palette } from '@/theme/tokens';
import { textScaleFor } from '@/theme/typography';

export const SETTINGS_LOAD_ERROR =
  'Não foi possível carregar suas preferências. Os ajustes padrão foram aplicados.';
export const SETTINGS_SAVE_ERROR =
  'Não foi possível salvar suas preferências. A alteração vale apenas enquanto o app estiver aberto.';

type AppThemeValue = {
  settings: AppSettings;
  hydrated: boolean;
  palette: Palette;
  scheme: ColorScheme;
  fontScale: number;
  storageError: string | null;
  updateSettings: (patch: Partial<AppSettings>) => void;
  themePreview: ThemeChoice | null;
  previewIssues: string[];
  setThemePreview: (preview: ThemeChoice | null) => void;
  confirmThemePreview: () => void;
};

const AppThemeContext = createContext<AppThemeValue | null>(null);

export function AppThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [themePreview, setThemePreview] = useState<ThemeChoice | null>(null);
  const settingsRef = useRef<AppSettings>(DEFAULT_SETTINGS);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const saveVersion = useRef(0);

  useEffect(() => {
    let active = true;

    loadSettings()
      .then((loaded) => {
        if (!active) return;
        settingsRef.current = loaded;
        setSettings(loaded);
      })
      .catch(() => {
        if (!active) return;
        setStorageError(SETTINGS_LOAD_ERROR);
      })
      .finally(() => {
        if (active) setHydrated(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    const next = sanitizeSettings({ ...settingsRef.current, ...patch });
    settingsRef.current = next;
    setSettings(next);

    const version = saveVersion.current + 1;
    saveVersion.current = version;

    const save = saveQueue.current.catch(() => undefined).then(() => saveSettings(next));
    saveQueue.current = save;

    save.then(
      () => {
        if (saveVersion.current === version) setStorageError(null);
      },
      () => {
        if (saveVersion.current === version) setStorageError(SETTINGS_SAVE_ERROR);
      },
    );
  }, []);

  const previewIssues = useMemo(() => themePreview?.themeId === 'custom'
    ? themeContrastIssues(themePreview.customTheme) : [], [themePreview]);
  const confirmThemePreview = useCallback(() => {
    if (!themePreview || previewIssues.length > 0) return;
    updateSettings(themePreview);
    setThemePreview(null);
  }, [previewIssues, themePreview, updateSettings]);

  const value = useMemo<AppThemeValue>(() => {
    // A prévia deve ser global mesmo quando o contraste ainda está inválido;
    // o aviso bloqueia apenas a confirmação, não a inspeção visual do rascunho.
    const choice = themePreview ?? themeChoice(settings);
    const scheme: ColorScheme =
      choice.themePreference === 'system'
        ? systemScheme === 'dark'
          ? 'dark'
          : 'light'
        : choice.themePreference;

    return {
      settings,
      hydrated,
      palette: paletteFor(scheme, settings.highContrast, choice.themeId, choice.customTheme, choice.goldKeys),
      scheme,
      fontScale: textScaleFor[settings.textSize],
      storageError,
      updateSettings,
      themePreview,
      previewIssues,
      setThemePreview,
      confirmThemePreview,
    };
  }, [confirmThemePreview, hydrated, previewIssues, settings, storageError, systemScheme, themePreview, updateSettings]);

  return <AppThemeContext value={value}>{children}</AppThemeContext>;
}

export function useAppTheme(): AppThemeValue {
  const value = use(AppThemeContext);

  if (!value) {
    throw new Error('useAppTheme precisa estar dentro de AppThemeProvider.');
  }

  return value;
}
