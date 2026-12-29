import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { requestRecordingPermissionsAsync } from 'expo-audio';

import { AppThemeProvider } from '@/features/settings/settings-context';
import { TunerScreen } from '@/screens/tuner';

jest.mock('expo-router', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    useFocusEffect: (callback: () => void | (() => void)) => React.useEffect(callback, [callback]),
    useRouter: () => ({ back: jest.fn(), push: jest.fn(), replace: jest.fn(), canGoBack: () => false }),
    usePathname: () => '/',
  };
});

describe('tela do afinador', () => {
  it('pede microfone ao abrir e mostra a negação sem quebrar', async () => {
    await render(<AppThemeProvider><TunerScreen /></AppThemeProvider>);
    await waitFor(() => expect(requestRecordingPermissionsAsync).toHaveBeenCalledTimes(1));
    expect(await screen.findByTestId('tuner-permission-denied')).toBeTruthy();
    expect(screen.queryByTestId('tuner-listen-button')).toBeNull();
  });

  it('oferece Sol do violino como meta sem digitar Hz', async () => {
    const view = await (await render(<AppThemeProvider><TunerScreen /></AppThemeProvider>));
    await fireEvent.press(view.getByTestId('tuner-mode-violin'));
    expect(view.getByTestId('tuner-target').props.children).toContain('Sol3');
    expect(view.getByTestId('tuner-string-0').props.accessibilityState.checked).toBe(true);
    await fireEvent.press(view.getByTestId('tuner-string-1'));
    expect(view.getByTestId('tuner-target').props.children).toContain('Ré4');
    expect(view.getByTestId('tuner-history')).toBeTruthy();
  });
});
