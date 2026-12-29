import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import {
  createTermsAcceptance,
  CURRENT_TERMS_VERSION,
  needsTermsAcceptance,
  type TermsAcceptance,
} from '@/features/terms/terms-policy';
import {
  loadTermsAcceptance,
  saveTermsAcceptance,
} from '@/features/terms/terms-storage';

export const TERMS_SAVE_ERROR =
  'Não foi possível registrar o aceite neste aparelho. Tente novamente.';

type TermsContextValue = {
  hydrated: boolean;
  acceptance: TermsAcceptance | null;
  needsAcceptance: boolean;
  isModalVisible: boolean;
  isSaving: boolean;
  saveError: string | null;
  acceptTerms: () => Promise<boolean>;
  closeTerms: () => void;
  openTerms: () => void;
};

const TermsContext = createContext<TermsContextValue | null>(null);

export function TermsProvider({ children }: PropsWithChildren) {
  const [hydrated, setHydrated] = useState(false);
  const [acceptance, setAcceptance] = useState<TermsAcceptance | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    loadTermsAcceptance()
      .then((loaded) => {
        if (active) setAcceptance(loaded);
      })
      .catch(() => {
        if (active) setAcceptance(null);
      })
      .finally(() => {
        if (active) setHydrated(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const needsAcceptance = needsTermsAcceptance(acceptance, CURRENT_TERMS_VERSION);
  const isModalVisible =
    hydrated && (manualOpen || (needsAcceptance && dismissedVersion !== CURRENT_TERMS_VERSION));

  const acceptTerms = useCallback(async (): Promise<boolean> => {
    setIsSaving(true);
    setSaveError(null);

    const record = createTermsAcceptance(CURRENT_TERMS_VERSION);

    try {
      await saveTermsAcceptance(record);
      setAcceptance(record);
      setManualOpen(false);
      setDismissedVersion(null);
      return true;
    } catch {
      setSaveError(TERMS_SAVE_ERROR);
      return false;
    } finally {
      setIsSaving(false);
    }
  }, []);

  const closeTerms = useCallback(() => {
    // Fechar ou recusar nunca grava aceite. A janela volta na próxima abertura
    // do app ou quando uma nova versão dos termos for publicada.
    setManualOpen(false);
    setDismissedVersion(CURRENT_TERMS_VERSION);
    setSaveError(null);
  }, []);

  const openTerms = useCallback(() => {
    setSaveError(null);
    setManualOpen(true);
  }, []);

  const value = useMemo<TermsContextValue>(
    () => ({
      hydrated,
      acceptance,
      needsAcceptance,
      isModalVisible,
      isSaving,
      saveError,
      acceptTerms,
      closeTerms,
      openTerms,
    }),
    [
      acceptance,
      acceptTerms,
      closeTerms,
      hydrated,
      isModalVisible,
      isSaving,
      needsAcceptance,
      openTerms,
      saveError,
    ],
  );

  return <TermsContext value={value}>{children}</TermsContext>;
}

export function useTerms(): TermsContextValue {
  const value = use(TermsContext);

  if (!value) {
    throw new Error('useTerms precisa estar dentro de TermsProvider.');
  }

  return value;
}
