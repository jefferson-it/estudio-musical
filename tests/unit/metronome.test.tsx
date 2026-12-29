import { render } from '@testing-library/react-native';

import { AppThemeProvider } from '@/features/settings/settings-context';
import { MetronomeScreen } from '@/screens/metronome';

jest.mock('expo-router', () => {
  const MockReact = jest.requireActual<typeof import('react')>('react');
  return {
    useFocusEffect: (callback: () => void | (() => void)) => MockReact.useEffect(callback, [callback]),
    useRouter: () => ({ back: jest.fn(), push: jest.fn(), replace: jest.fn(), canGoBack: () => false }),
    usePathname: () => '/',
  };
});

jest.mock('react-native-gesture-handler', () => {
  const Native = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    GestureHandlerRootView: Native.View,
    PanGestureHandler: Native.View,
    State: { BEGAN: 2, ACTIVE: 4, END: 5 },
  };
});

jest.mock('@/features/metronome/metronome-audio-port', () => ({
  NoOpMetronomeAudioPort: class {
    readonly isAvailable = false;
    playAccentClick(): void {}
    playRegularClick(): void {}
    dispose(): void {}
  },
  ExpoMetronomeAudioPort: class {
    readonly isAvailable = false;
    playAccentClick(): void {}
    playRegularClick(): void {}
    dispose(): void {}
  },
}));

async function renderScreen() {
  return await render(<AppThemeProvider><MetronomeScreen /></AppThemeProvider>);
}

describe('metronome screen', () => {
  it('renders the primary playback controls', async () => {
    const view = await renderScreen();
    expect(view.getByTestId('metronome-screen')).toBeTruthy();
    expect(view.getByTestId('metronome-play-pause')).toBeTruthy();
    expect(view.getByTestId('metronome-pulse')).toBeTruthy();
    view.unmount();
  });

  it('renders tempo, meter, subdivision, and tap controls', async () => {
    const view = await renderScreen();
    for (const id of ['metronome-bpm-decrease', 'metronome-bpm-increase', 'metronome-tap', 'metronome-beats-decrease', 'metronome-beats-increase']) {
      expect(view.getByTestId(id)).toBeTruthy();
    }
    for (const value of [1, 2, 3, 4]) expect(view.getByTestId(`metronome-subdivision-${value}`)).toBeTruthy();
    view.unmount();
  });


});
