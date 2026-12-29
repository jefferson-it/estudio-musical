import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  act,
  fireEvent,
  renderRouter,
  screen,
  testRouter,
  waitFor,
  within,
} from 'expo-router/testing-library';
import * as WebBrowser from 'expo-web-browser';

import { legalDocumentOrder, legalDocuments } from '@/content/legal';
import { SETTINGS_STORAGE_KEY } from '@/features/settings/settings-storage';
import { DEFAULT_SETTINGS } from '@/features/settings/settings-types';
import { CURRENT_TERMS_VERSION } from '@/features/terms/terms-policy';
import { TERMS_STORAGE_KEY } from '@/features/terms/terms-storage';
import { TUNER_STORAGE_KEY } from '@/features/tuner/tuner-preferences';

const APP_CONTEXT = './src/app';

beforeEach(() => {
  (AsyncStorage.setItem as jest.Mock).mockReset().mockImplementation(async (key: string, value: string) => {
    await AsyncStorage.multiSet([[key, value]]);
    return undefined;
  });
});

async function renderApp() {
  const view = await renderRouter(APP_CONTEXT);
  await screen.findByTestId('home-screen');
  return view;
}

async function acceptTerms() {
  const modal = await screen.findByTestId('terms-modal');
  await fireEvent.press(within(modal).getByTestId('terms-accept'));
  await waitFor(() => expect(screen.queryByTestId('terms-modal')).toBeNull());
  await screen.findByTestId('home-screen');
}

async function storedTerms(): Promise<Record<string, string> | null> {
  const raw = await AsyncStorage.getItem(TERMS_STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

async function storedSettings(): Promise<Record<string, unknown> | null> {
  const raw = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

describe('primeiro uso e Termos de Uso', () => {
  it('mostra a janela de Termos no primeiro uso com o texto vigente', async () => {
    await renderApp();

    const modal = await screen.findByTestId('terms-modal');
    expect(within(modal).getByText('Antes de começar')).toBeTruthy();
    expect(within(modal).getByText(/Termos de Uso vigentes/i)).toBeTruthy();
    expect(within(modal).getByTestId('terms-accept')).toBeTruthy();
    expect(within(modal).getByTestId('terms-decline')).toBeTruthy();
    expect(screen.getByTestId('terms-pending-banner')).toBeTruthy();
  });

  it('fechar pelo X não grava aceite e mantém o aviso na Home', async () => {
    await renderApp();
    await screen.findByTestId('terms-modal');

    await fireEvent.press(screen.getByTestId('terms-close'));

    await waitFor(() => expect(screen.queryByTestId('terms-modal')).toBeNull());
    expect(await storedTerms()).toBeNull();
    expect(screen.getByTestId('terms-pending-banner')).toBeTruthy();
  });

  it('recusar por agora não grava aceite e permite revisar depois pelo aviso', async () => {
    await renderApp();
    await screen.findByTestId('terms-modal');

    await fireEvent.press(screen.getByTestId('terms-decline'));
    await waitFor(() => expect(screen.queryByTestId('terms-modal')).toBeNull());
    expect(await storedTerms()).toBeNull();

    await fireEvent.press(screen.getByTestId('terms-pending-banner'));
    expect(await screen.findByTestId('terms-modal')).toBeTruthy();
    expect(await storedTerms()).toBeNull();
  });

  it('aceitar grava a versão aceita com data e dispensa a janela e o aviso', async () => {
    await renderApp();
    await acceptTerms();

    const stored = await storedTerms();
    expect(stored).toEqual({
      version: CURRENT_TERMS_VERSION,
      acceptedAt: expect.any(String),
    });
    expect(Number.isNaN(Date.parse(stored!.acceptedAt))).toBe(false);
    expect(screen.queryByTestId('terms-pending-banner')).toBeNull();
    expect(screen.queryByTestId('terms-modal')).toBeNull();
  });

  it('persiste o aceite entre relançamentos do app', async () => {
    const first = await renderApp();
    await acceptTerms();
    await first.unmount();

    await renderApp();

    expect(screen.queryByTestId('terms-modal')).toBeNull();
    expect(screen.queryByTestId('terms-pending-banner')).toBeNull();
    expect((await storedTerms())?.version).toBe(CURRENT_TERMS_VERSION);
  });

  it('pede novo aceite quando a versão registrada é antiga', async () => {
    await AsyncStorage.setItem(
      TERMS_STORAGE_KEY,
      JSON.stringify({ version: '2025.0-provisorio', acceptedAt: '2025-01-01T10:00:00.000Z' }),
    );

    await renderApp();

    expect(await screen.findByTestId('terms-modal')).toBeTruthy();
    expect(screen.getByTestId('terms-pending-banner')).toBeTruthy();
  });

  it('não grava aceite se a persistência falhar e permite tentar de novo', async () => {
    await renderApp();
    await screen.findByTestId('terms-modal');

    (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(new Error('sem espaço'));
    await fireEvent.press(screen.getByTestId('terms-accept'));

    expect(await screen.findByTestId('terms-save-error')).toBeTruthy();
    expect(screen.getByTestId('terms-modal')).toBeTruthy();
    expect(await storedTerms()).toBeNull();

    await fireEvent.press(screen.getByTestId('terms-accept'));
    await waitFor(() => expect(screen.queryByTestId('terms-modal')).toBeNull());
    expect((await storedTerms())?.version).toBe(CURRENT_TERMS_VERSION);
  });

  it('ler os termos completos fecha a janela sem aceitar', async () => {
    await renderApp();
    await screen.findByTestId('terms-modal');

    await fireEvent.press(screen.getByTestId('terms-read-full'));

    await waitFor(() => expect(screen.getByTestId('legal-terms-screen')).toBeTruthy());
    expect(await storedTerms()).toBeNull();
    expect(screen.queryByTestId('terms-modal')).toBeNull();
  });
});

describe('navegação para os quatro destinos', () => {
  it.each([
    ['studio', '/studio', 'studio-screen', 'Estúdio'],
    ['metronome', '/metronome', 'metronome-screen', 'Metrônomo'],
    ['tuner', '/tuner', 'tuner-screen', 'Afinador'],
    ['settings', '/settings', 'settings-screen', 'Configurações'],
  ])('abre %s pela Home e volta', async (card, pathname, screenTestId) => {
    await renderApp();
    await acceptTerms();

    await fireEvent.press(screen.getByTestId(`home-card-${card}`));

    await waitFor(() => expect(screen.getByTestId(screenTestId)).toBeTruthy());
    expect(screen).toHavePathname(pathname);

    await testRouter.navigate('/');
    expect(screen.getByTestId('home-screen')).toBeTruthy();
  });

  it('metrônomo apresenta controles reais e afinador apresenta controles reais', async () => {
    await renderApp();
    await acceptTerms();

    await fireEvent.press(screen.getByTestId('home-card-metronome'));
    const metronome = within(await screen.findByTestId('metronome-screen'));
    expect(metronome.getByTestId('metronome-play-pause')).toBeTruthy();
    expect(metronome.getByTestId('metronome-bpm')).toBeTruthy();
    await testRouter.back('/');
    await fireEvent.press(screen.getByTestId('home-card-tuner'));
    const tuner = within(await screen.findByTestId('tuner-screen'));
    expect(tuner.getByTestId('tuner-gauge')).toBeTruthy();
    expect(tuner.getByTestId('tuner-history')).toBeTruthy();
    expect(tuner.queryByTestId('tuner-listen-button')).toBeNull();
    await fireEvent.press(tuner.getByTestId('tuner-mode-violin'));
    expect(tuner.getByTestId('tuner-target').props.children).toContain('Sol3');
  });

  it('afinador explica permissão negada sem fechar a tela', async () => {
    await renderApp();
    await acceptTerms();
    await fireEvent.press(screen.getByTestId('home-card-tuner'));
    expect(await screen.findByTestId('tuner-permission-denied')).toBeTruthy();
    expect(screen.getByTestId('tuner-retry-button')).toBeTruthy();
    expect(screen.getByTestId('tuner-screen')).toBeTruthy();
  });

  it('afinador salva a referência Lá4', async () => {
    await renderApp();
    await acceptTerms();
    await fireEvent.press(screen.getByTestId('home-card-tuner'));
    await fireEvent.press(await screen.findByTestId('tuner-a4-increase'));
    expect(screen.getByText('441 Hz')).toBeTruthy();
    await waitFor(async () => expect(await AsyncStorage.getItem(TUNER_STORAGE_KEY)).toBe('441'));
  });

  it('Hinários abre uma página independente de leitura, sem abrir o Estúdio', async () => {
    await renderApp();
    await acceptTerms();

    expect(screen.getByText('Estude hinos no seu ritmo')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('home-card-library'));
    const target = await screen.findByTestId('hymnals-screen');
    expect(screen).toHavePathname('/hymnals');
    expect(screen.queryByTestId('studio-screen')).toBeNull();
    expect(within(target).getByText('Hinários')).toBeTruthy();
    expect(within(target).getByTestId('hymnals-add-pdf')).toBeTruthy();

    await testRouter.navigate('/studio');
    const studio = await screen.findByTestId('studio-screen');
    expect(within(studio).getByTestId('studio-open-library')).toBeTruthy();
    expect(within(studio).getByTestId('virtual-keyboard')).toBeTruthy();
    expect(within(studio).queryByTestId('studio-popup-close')).toBeNull();

    await fireEvent.press(within(studio).getByTestId('studio-open-library'));
    expect(within(studio).getByTestId('library-add-file')).toBeTruthy();
    expect(within(studio).getByText(/catálogo sem autorização/)).toBeTruthy();

    await fireEvent.press(within(studio).getByTestId('library-example'));
    expect(screen).toHavePathname('/studio');
    expect(within(studio).getByTestId('music-staff')).toBeTruthy();
    expect(within(studio).getByTestId('virtual-keyboard')).toBeTruthy();
    expect(within(studio).queryByTestId('studio-popup-close')).toBeNull();

    await fireEvent.press(within(studio).getByTestId('studio-open-settings'));
    expect(within(studio).getByTestId('studio-settings-confirm')).toBeTruthy();
    expect(within(studio).getByText(/disposição lado a lado fica disponível em telas largas/)).toBeTruthy();
    await fireEvent.press(within(studio).getByTestId('studio-settings-confirm'));
    expect(within(studio).getByTestId('studio-keyboard-resize-handle')).toBeTruthy();

    await testRouter.navigate('/');
    expect(screen.getByTestId('home-screen')).toBeTruthy();
  });
});

describe('Configurações: persistência de tema e acessibilidade', () => {
  it('salva modo visual, tamanho do texto, alto contraste e reduzir animações', async () => {
    const first = await renderApp();
    await acceptTerms();
    await fireEvent.press(screen.getByTestId('home-card-settings'));
    await screen.findByTestId('settings-screen');

    expect(screen.getByTestId('theme-section-toggle').props.accessibilityState).toMatchObject({ expanded: false });
    expect(screen.getByText('Atual: Sistema · Clássico')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('theme-section-toggle'));
    await fireEvent.press(screen.getByTestId('theme-mode-dark'));
    expect(screen.getByTestId('theme-confirm')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('theme-confirm'));
    await fireEvent.press(screen.getByTestId('text-size-option-large'));
    await fireEvent(screen.getByTestId('switch-high-contrast'), 'valueChange', true);
    await fireEvent(screen.getByTestId('switch-reduce-motion'), 'valueChange', true);

    await waitFor(async () => {
      expect(await storedSettings()).toEqual({
        ...DEFAULT_SETTINGS,
        themePreference: 'dark',
        textSize: 'large',
        highContrast: true,
        reduceMotion: true,
      });
    });

    expect(screen.getByTestId('theme-section-toggle').props.accessibilityState).toMatchObject({ expanded: false });
    expect(screen.getByText('Atual: Escuro · Clássico')).toBeTruthy();
    expect(screen.getByTestId('text-size-option-large').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('switch-high-contrast').props.value).toBe(true);
    expect(screen.getByTestId('switch-reduce-motion').props.value).toBe(true);
    expect(within(screen.getByTestId('settings-screen')).getByText('Prévia · escala 125%')).toBeTruthy();
    expect(first).toBeTruthy();
    await first.unmount();
  });

  it('restaura as preferências salvas antes de renderizar o app', async () => {
    await AsyncStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({
        themeId: 'classic',
        themePreference: 'light',
        textSize: 'xlarge',
        highContrast: false,
        reduceMotion: false,
      }),
    );
    await renderApp();
    await acceptTerms();
    await fireEvent.press(screen.getByTestId('home-card-settings'));
    await screen.findByTestId('settings-screen');
    await fireEvent.press(screen.getByTestId('theme-section-toggle'));
    await screen.findByTestId('theme-mode-light');

    expect(screen.getByTestId('theme-mode-light').props.accessibilityState).toMatchObject({
      checked: true,
    });
    expect(screen.getByTestId('text-size-option-xlarge').props.accessibilityState).toMatchObject({
      checked: true,
    });
    expect(within(screen.getByTestId('settings-screen')).getByText('Prévia · escala 150%')).toBeTruthy();
  });

  it('avisa quando não consegue salvar uma preferência', async () => {
    await renderApp();
    await acceptTerms();
    await fireEvent.press(screen.getByTestId('home-card-settings'));
    await screen.findByTestId('settings-screen');

    (AsyncStorage.setItem as jest.Mock).mockRejectedValueOnce(new Error('disco cheio'));
    await fireEvent(screen.getByTestId('switch-high-contrast'), 'valueChange', true);

    expect(await screen.findByTestId('settings-storage-error')).toBeTruthy();
    expect(screen.getByTestId('switch-high-contrast').props.value).toBe(true);
  });
});

describe('telas institucionais', () => {
  it('abre as cinco telas com título, status vigente e versão', async () => {
    await renderApp();
    await acceptTerms();

    for (const id of legalDocumentOrder) {
      const document = legalDocuments[id];
      await testRouter.navigate(`/legal/${id}`);

      const target = await screen.findByTestId(`legal-${id}-screen`);
      expect(within(target).getAllByText(document.title).length).toBeGreaterThan(0);
      expect(within(target).getByText('Documento vigente')).toBeTruthy();
      expect(within(target).queryByText(/status provisório|rascunho/i)).toBeNull();
      expect(
        within(target).getByText(
          `Versão ${document.versionLabel} · Atualizado em ${document.updatedAtLabel}`,
        ),
      ).toBeTruthy();
    }
  });

  it('leva às telas institucionais pelos links de Configurações e pelo rodapé', async () => {
    await renderApp();
    await acceptTerms();

    await fireEvent.press(screen.getByTestId('footer-terms-link'));
    await waitFor(() => expect(screen.getByTestId('legal-terms-screen')).toBeTruthy());
    await testRouter.back('/');

    await fireEvent.press(screen.getByTestId('home-card-settings'));
    await screen.findByTestId('settings-screen');

    await fireEvent.press(screen.getByTestId('settings-terms-doc'));
    await waitFor(() => expect(screen.getByTestId('legal-terms-screen')).toBeTruthy());

    await testRouter.back('/settings');
    await screen.findByTestId('settings-screen');

    for (const [testId, route] of [
      ['settings-link-privacy', 'legal-privacy-screen'],
      ['settings-link-cookies', 'legal-cookies-screen'],
      ['settings-link-about', 'legal-about-screen'],
      ['settings-link-licenses', 'legal-licenses-screen'],
    ] as const) {
      await fireEvent.press(screen.getByTestId(testId));
      await waitFor(() => expect(screen.getByTestId(route)).toBeTruthy());
      await testRouter.back('/settings');
      await screen.findByTestId('settings-screen');
    }
  });

  it('exibe os créditos e o planejamento de anúncios nos documentos certos', async () => {
    await renderApp();
    await acceptTerms();

    await testRouter.navigate('/legal/about');
    const about = await screen.findByTestId('legal-about-screen');
    expect(within(about).getByText(/Leo — dono do projeto original/)).toBeTruthy();
    expect(within(about).getAllByText(/Otavio Andre Campos/).length).toBeGreaterThan(0);

    await testRouter.navigate('/legal/cookies');
    const cookies = await screen.findByTestId('legal-cookies-screen');
    expect(within(cookies).getByText(/não habilita anúncios/i)).toBeTruthy();
    expect(within(cookies).getByText(/não são utilizados pelo aplicativo cookies de publicidade/i)).toBeTruthy();
    expect(within(cookies).getByText(/Como gerenciar ou apagar os registros/)).toBeTruthy();

    await testRouter.navigate('/legal/licenses');
    const licenses = await screen.findByTestId('legal-licenses-screen');
    expect(within(licenses).getByText('lucide-react-native 1.96.0 — ISC')).toBeTruthy();
  });
});

describe('links externos', () => {
  it('abre o site do projeto pelo rodapé da Home', async () => {
    await renderApp();
    await acceptTerms();

    await fireEvent.press(screen.getByTestId('footer-site-link'));

    await waitFor(() =>
      expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith('https://jefferson.app.br/'),
    );
  });

  it('abre o site do projeto pelos links de Configurações e Sobre', async () => {
    await renderApp();
    await acceptTerms();
    (WebBrowser.openBrowserAsync as jest.Mock).mockClear();

    await fireEvent.press(screen.getByTestId('home-card-settings'));
    await screen.findByTestId('settings-screen');
    await fireEvent.press(screen.getByTestId('settings-link-site'));
    await waitFor(() =>
      expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith('https://jefferson.app.br/'),
    );

    await testRouter.navigate('/legal/about');
    await screen.findByTestId('legal-about-screen');
    await fireEvent.press(screen.getByTestId('legal-external-about'));
    await waitFor(() => expect(WebBrowser.openBrowserAsync).toHaveBeenCalledTimes(2));
  });

  it('avisa sem quebrar se o navegador não puder ser aberto', async () => {
    const alertSpy = jest.spyOn(require('react-native').Alert, 'alert').mockImplementation(() => {});
    (WebBrowser.openBrowserAsync as jest.Mock).mockRejectedValueOnce(new Error('sem navegador'));

    await renderApp();
    await acceptTerms();
    await fireEvent.press(screen.getByTestId('footer-site-link'));

    await waitFor(() => expect(alertSpy).toHaveBeenCalled());
    expect(screen.getByTestId('home-screen')).toBeTruthy();
    alertSpy.mockRestore();
  });
});

describe('dicas de acessibilidade e estado vazio', () => {
  it('expõe rótulos acessíveis nos cartões e no rodapé', async () => {
    await renderApp();
    await acceptTerms();
    await act(async () => {});

    expect(screen.getByTestId('home-card-studio').props.accessibilityLabel).toBe(
      'Estúdio. Abrir estúdio.',
    );
    expect(screen.getByTestId('home-card-settings').props.accessibilityRole).toBe('button');
    const metronomeCard = within(screen.getByTestId('home-card-metronome'));
    const metronomeTitle = metronomeCard.getByText('Metrônomo');
    expect(metronomeTitle.props.numberOfLines).toBe(1);
    expect(metronomeTitle.props.adjustsFontSizeToFit).toBe(true);
    expect(screen.getByTestId('footer-site-link').props.accessibilityRole).toBe('link');
  });
});
