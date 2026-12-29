import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { AppThemeProvider } from '@/features/settings/settings-context';
import { paletteFor } from '@/theme/tokens';
import { VirtualKeyboard, type NoteKey } from '@/components/studio/virtual-keyboard';

const C4: NoteKey = { step: 'C', octave: 4 };
const D4: NoteKey = { step: 'D', octave: 4 };
const E4: NoteKey = { step: 'E', octave: 4 };
const F4SHARP: NoteKey = { step: 'F', octave: 4, accidental: 'sharp' };
const G4: NoteKey = { step: 'G', octave: 4 };
const C5: NoteKey = { step: 'C', octave: 5 };

const notes: NoteKey[] = [C4, D4, E4, F4SHARP, G4, C5];

async function renderWithTheme(ui: React.ReactElement) {
  const utils = await render(<AppThemeProvider>{ui}</AppThemeProvider>);
  return utils;
}

describe('VirtualKeyboard', () => {
  it('renderiza todas as teclas passadas em notes', async () => {
    const { getAllByTestId } = await renderWithTheme(
      <VirtualKeyboard notes={notes} activeNoteIndex={null} onNotePress={jest.fn()} />,
    );

    const keys = getAllByTestId(/^key-/);
    expect(keys).toHaveLength(notes.length);
  });

  it('distribui as teclas brancas em larguras percentuais e sobrepõe pretas sem minWidth que as desalinhe', async () => {
    const { getByTestId } = await renderWithTheme(
      <VirtualKeyboard notes={notes} activeNoteIndex={null} onNotePress={jest.fn()} />,
    );

    const white = getByTestId('key-white-C4');
    const black = getByTestId('key-black-F4');
    const whiteStyle = Array.isArray(white.props.style) ? white.props.style.flat() : [white.props.style];
    const blackStyle = Array.isArray(black.props.style) ? black.props.style.flat() : [black.props.style];

    expect(whiteStyle.some((style: { width?: string }) => typeof style?.width === 'string' && style.width.endsWith('%'))).toBe(true);
    expect(blackStyle.some((style: { left?: string }) => typeof style?.left === 'string' && style.left.endsWith('%'))).toBe(true);
    expect(blackStyle.some((style: { position?: string }) => style?.position === 'absolute')).toBe(true);
    const expectedBlackLeft = (4 * (100 / 5)) - ((100 / 5) * 0.72) / 2;
    const actualBlackLeft = blackStyle.find((style: { left?: string }) => typeof style?.left === 'string')?.left;
    expect(Number.parseFloat(actualBlackLeft ?? '0')).toBeCloseTo(expectedBlackLeft, 2);
  });

  it('tocar uma tecla chama onNotePress com a note correta', async () => {
    const onNotePress = jest.fn();
    const { getByTestId } = await renderWithTheme(
      <VirtualKeyboard notes={notes} activeNoteIndex={null} onNotePress={onNotePress} />,
    );

    await fireEvent(getByTestId(`key-white-G4`), 'pressIn');
    await fireEvent(getByTestId(`key-white-G4`), 'pressOut');
    expect(onNotePress).toHaveBeenCalledTimes(1);
    expect(onNotePress).toHaveBeenCalledWith(G4);

    await fireEvent(getByTestId(`key-black-F4`), 'pressIn');
    await fireEvent(getByTestId(`key-black-F4`), 'pressOut');
    expect(onNotePress).toHaveBeenCalledTimes(2);
    expect(onNotePress).toHaveBeenCalledWith(F4SHARP);
  });

  it('exibe o atalho físico correspondente sobre teclas brancas e pretas somente quando habilitado', async () => {
    const { getByTestId, queryByTestId } = await renderWithTheme(
      <VirtualKeyboard notes={[C4, F4SHARP]} activeNoteIndex={null} onNotePress={jest.fn()} showComputerKeys computerKeyForNote={(note) => note.step === 'C' ? 'Q' : '5'} />,
    );
    expect(getByTestId('computer-key-Q')).toBeTruthy();
    expect(getByTestId('computer-key-5')).toBeTruthy();
    const withoutLabels = await renderWithTheme(<VirtualKeyboard notes={[C4]} activeNoteIndex={null} onNotePress={jest.fn()} />);
    expect(withoutLabels.queryByTestId('computer-key-Q')).toBeFalsy();
    expect(queryByTestId('computer-key-W')).toBeFalsy();
  });

  it('activeNoteIndex destaca a tecla correta', async () => {
    const { getByTestId } = await renderWithTheme(
      <VirtualKeyboard notes={notes} activeNoteIndex={2} onNotePress={jest.fn()} />,
    );

    const activeKey = getByTestId(`key-white-E4`);
    const styles = Array.isArray(activeKey.props.style) ? activeKey.props.style.flat() : [activeKey.props.style];
    const activeStyle = styles.find(
      (s: { backgroundColor?: string }) => s && s.backgroundColor === paletteFor('light', false).actionPrimary,
    );
    expect(activeStyle).toBeTruthy();

    const inactiveKey = getByTestId(`key-white-D4`);
    const inactiveStyles = Array.isArray(inactiveKey.props.style)
      ? inactiveKey.props.style.flat()
      : [inactiveKey.props.style];
    const inactiveBackground = inactiveStyles.find(
      (s: { backgroundColor?: string }) => s && s.backgroundColor !== undefined,
    )?.backgroundColor;
    expect(inactiveBackground).not.toBe(paletteFor('light', false).actionPrimary);
  });

  it('showNoteNames exibe o nome da nota; quando false, não exibe', async () => {
    const { getByTestId, queryByText } = await renderWithTheme(
      <VirtualKeyboard
        notes={[C4]}
        activeNoteIndex={null}
        onNotePress={jest.fn()}
        showNoteNames
      />,
    );

    getByTestId(`key-white-C4`);
    expect(queryByText('C4')).toBeTruthy();

    const { queryByText: queryWithout } = await renderWithTheme(
      <VirtualKeyboard notes={[C4]} activeNoteIndex={null} onNotePress={jest.fn()} />,
    );

    expect(queryWithout('C4')).toBeFalsy();
  });
});
