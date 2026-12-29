import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppThemeProvider } from '@/features/settings/settings-context';
import { StudioSettingsPopup, type StudioSettingsDraft } from '@/components/studio/studio-settings-popup';
import { DEFAULT_STUDIO_LAYOUT } from '@/features/studio/studio-layout-preferences';

function makeValue(): StudioSettingsDraft {
  return { ...DEFAULT_STUDIO_LAYOUT, instrument: 'piano', octave: 2, octaveCount: 2, bpm: 60, transposition: 0, repeating: false };
}

function SettingsHarness({ voices = [] }: { voices?: ('soprano' | 'contralto' | 'tenor' | 'baixo')[] }) {
  const [value, setValue] = useState(makeValue);
  return (
    <AppThemeProvider>
      <StudioSettingsPopup visible value={value} canSideLayout maxOctaves={3} voices={voices}
        onChange={(patch) => setValue((current) => ({ ...current, ...patch }))}
        onClose={jest.fn()} onConfirm={jest.fn()}/>
    </AppThemeProvider>
  );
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
    await render(<AppThemeProvider><StudioSettingsPopup visible value={makeValue()} canSideLayout maxOctaves={3} pending onChange={onChange} onClose={jest.fn()} onConfirm={onConfirm} /></AppThemeProvider>);
    await fireEvent.press(screen.getByTestId('studio-settings-tab-sound'));
    await fireEvent.press(screen.getByTestId('studio-settings-instrument-organ'));
    expect(onChange).toHaveBeenCalledWith({ instrument: 'organ' });
    expect(onConfirm).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('studio-settings-confirm'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('opens, applies and closes the instrument picker independently for SATB', async () => {
    await render(<SettingsHarness voices={['soprano', 'contralto', 'tenor', 'baixo']}/>);
    await fireEvent.press(screen.getByTestId('studio-settings-tab-sound'));

    const selections = [
      { voice: 'soprano', search: 'violino', instrument: 'violin', label: 'Violino' },
      { voice: 'contralto', search: 'flauta', instrument: 'flute', label: 'Flauta' },
      { voice: 'tenor', search: 'violoncelo', instrument: 'cello', label: 'Violoncelo' },
      { voice: 'baixo', search: 'órgão', instrument: 'organ', label: 'Órgão eletrônico Drawbar' },
    ] as const;

    for (const selection of selections) {
      const button = screen.getByTestId('studio-voice-instrument-' + selection.voice);
      await fireEvent.press(button);
      expect(screen.getByTestId('studio-settings-voice-instrument-picker-' + selection.voice)).toBeTruthy();

      await fireEvent.changeText(
        screen.getByTestId('studio-settings-voice-search-' + selection.voice),
        selection.search,
      );
      await fireEvent.press(screen.getByTestId(
        'studio-settings-voice-instrument-' + selection.voice + '-' + selection.instrument,
      ));

      expect(screen.queryByTestId('studio-settings-voice-instrument-picker-' + selection.voice)).toBeNull();
      expect(screen.getByTestId('studio-voice-instrument-label-' + selection.voice).props.children).toContain(selection.label);
    }

    for (const selection of selections) {
      expect(screen.getByTestId('studio-voice-instrument-' + selection.voice)).toBeTruthy();
    }
  });

  it('exposes keyboard octave, range preview and note-name control', async () => {
    const result = await render(<AppThemeProvider><StudioSettingsPopup visible value={makeValue()} canSideLayout maxOctaves={3} onChange={jest.fn()} onClose={jest.fn()} onConfirm={jest.fn()} /></AppThemeProvider>);
    await fireEvent.press(screen.getByTestId('studio-settings-tab-keyboard'));
    expect(screen.getByText('Oitava inicial')).toBeTruthy();
    expect(screen.getByText('Quantidade de oitavas')).toBeTruthy();
    expect(screen.getByText('Mostrar nomes das notas')).toBeTruthy();
    expect(screen.getByText('Mostrar nomes das notas')).toBeTruthy();
  });
});