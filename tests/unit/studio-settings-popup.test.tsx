import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppThemeProvider } from '@/features/settings/settings-context';
import { StudioSettingsPopup, type StudioSettingsDraft } from '@/components/studio/studio-settings-popup';
import { DEFAULT_STUDIO_LAYOUT } from '@/features/studio/studio-layout-preferences';

function makeValue(): StudioSettingsDraft {
  return { ...DEFAULT_STUDIO_LAYOUT, instrument: 'piano', octave: 2, octaveCount: 2, bpm: 60, transposition: 0, repeating: false };
}

describe('StudioSettingsPopup', () => {
  it('shows the three tabs and keeps the confirm action visible', async () => {
    await render(<AppThemeProvider><StudioSettingsPopup visible value={makeValue()} canSideLayout maxOctaves={3} onChange={jest.fn()} onClose={jest.fn()} onConfirm={jest.fn()} /></AppThemeProvider>);
    expect(screen.getByTestId('studio-settings-tab-display')).toBeTruthy();
    expect(screen.getByTestId('studio-settings-tab-sound')).toBeTruthy();
    expect(screen.getByTestId('studio-settings-tab-keyboard')).toBeTruthy();
    expect(screen.getByTestId('studio-settings-confirm')).toBeTruthy();
    expect(screen.getByText('Disposição do Estúdio')).toBeTruthy();
  });

  it('keeps instrument changes as a draft until the explicit confirmation', async () => {
    const onChange = jest.fn();
    const onConfirm = jest.fn();
    await render(<AppThemeProvider><StudioSettingsPopup visible value={makeValue()} canSideLayout maxOctaves={3} onChange={onChange} onClose={jest.fn()} onConfirm={onConfirm} /></AppThemeProvider>);
    await fireEvent.press(screen.getByTestId('studio-settings-tab-sound'));
    await fireEvent.press(screen.getByText('Órgão eletrônico'));
    expect(onChange).toHaveBeenCalledWith({ instrument: 'organ' });
    expect(onConfirm).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('studio-settings-confirm'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('exposes keyboard octave, range preview and note-name control', async () => {
    await render(<AppThemeProvider><StudioSettingsPopup visible value={makeValue()} canSideLayout maxOctaves={3} onChange={jest.fn()} onClose={jest.fn()} onConfirm={jest.fn()} /></AppThemeProvider>);
    await fireEvent.press(screen.getByTestId('studio-settings-tab-keyboard'));
    expect(screen.getByText('Oitava inicial')).toBeTruthy();
    expect(screen.getByText('Quantidade de oitavas')).toBeTruthy();
    expect(screen.getByText('Mostrar nomes das notas')).toBeTruthy();
    expect(screen.getByText('C2')).toBeTruthy();
  });
});
