import { Platform, StyleSheet, View, type PressableProps } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { useAppTheme } from '@/features/settings/settings-context';
import { borderWidth, radius, space } from '@/theme/tokens';

export type NoteKey = {
  step: 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
  octave: number;
  accidental?: 'natural' | 'sharp' | 'flat';
  label?: string;
};

export type VirtualKeyboardProps = {
  notes: NoteKey[];
  activeNoteIndex: number | null;
  onNotePress?: (note: NoteKey) => void;
  activeNotes?: ReadonlySet<NoteKey>;
  onNoteRelease?: (note: NoteKey) => void;
  showNoteNames?: boolean;
  showComputerKeys?: boolean;
  computerKeyForNote?: (note: NoteKey) => string | null;
};

const BLACK_STEPS = new Set(['C', 'D', 'F', 'G', 'A']);
const WHITE_STEP_INDEX: Record<NoteKey['step'], number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };

function noteName(note: NoteKey): string {
  return `${note.step}${note.accidental === 'sharp' ? '#' : note.accidental === 'flat' ? 'b' : ''}${note.octave}`;
}
function isBlack(note: NoteKey): boolean {
  return note.accidental === 'sharp' && BLACK_STEPS.has(note.step);
}

export function VirtualKeyboard({ notes, activeNoteIndex, activeNotes, onNotePress, onNoteRelease, showNoteNames = false, showComputerKeys = false, computerKeyForNote }: VirtualKeyboardProps) {
  const { palette, fontScale } = useAppTheme();
  const whiteKeys = notes.filter((note) => !isBlack(note));
  const blackKeys = notes.filter(isBlack);
  const whiteCount = Math.max(whiteKeys.length, 1);
  const whiteWidth = 100 / whiteCount;
  const blackWidth = whiteWidth * 0.72;

  const inputHandlers = (note: NoteKey): Partial<PressableProps> => {
    if (!onNotePress) return { disabled: true };
    const press = () => onNotePress(note);
    const release = () => onNoteRelease?.(note);
    if (Platform.OS === 'web') return { onPressIn: press, onPressOut: release };
    return {
      onTouchStart: press,
      onTouchEnd: release,
      onTouchCancel: release,
      accessibilityActions: [{ name: 'activate', label: 'Tocar nota' }],
      onAccessibilityAction: (event) => {
        if (event.nativeEvent.actionName !== 'activate') return;
        press();
        release();
      },
    };
  };
  const blackLeft = (note: NoteKey) => {
    const octaveOffset = (note.octave - (whiteKeys[0]?.octave ?? note.octave)) * 7;
    // Centraliza a tecla preta exatamente sobre a fronteira entre as duas teclas brancas adjacentes.
    return (octaveOffset + WHITE_STEP_INDEX[note.step] + 1) * whiteWidth - blackWidth / 2;
  };

  return (
    <View testID="virtual-keyboard" style={styles.root}>
      <View style={styles.whiteRow}>
        {whiteKeys.map((note) => {
          const index = notes.indexOf(note);
          const active = activeNotes?.has(note) ?? index === activeNoteIndex;
          return (
            <AppPressable
              key={`white-${note.step}-${note.octave}`}
              testID={`key-white-${note.step}${note.octave}`}
              accessibilityRole="button"
              accessibilityLabel={noteName(note)}
              accessibilityState={{ selected: active }}
              {...inputHandlers(note)}
              style={({ pressed }) => [
                styles.whiteKey,
                {
                  width: `${whiteWidth}%`,
                  backgroundColor: active ? palette.actionPrimary : palette.keyboardWhiteKey,
                  borderColor: palette.border,
                  borderWidth: borderWidth.thin,
                  opacity: pressed ? 0.86 : 1,
                },
              ]}>
              {showComputerKeys && computerKeyForNote?.(note) ? <AppText testID={`computer-key-${computerKeyForNote(note)}`} variant="caption" color={active ? palette.actionPrimaryText : palette.keyboardWhiteText} style={styles.computerKeyLabel}>{computerKeyForNote(note)}</AppText> : null}
              {showNoteNames ? <AppText variant="caption" color={active ? palette.actionPrimaryText : palette.keyboardWhiteText} style={styles.label}>{noteName(note)}</AppText> : null}
            </AppPressable>
          );
        })}
      </View>
      <View pointerEvents="box-none" style={styles.blackOverlay}>
        {blackKeys.map((note) => {
          const index = notes.indexOf(note);
          const active = activeNotes?.has(note) ?? index === activeNoteIndex;
          return (
            <AppPressable
              key={`black-${note.step}-${note.octave}`}
              testID={`key-black-${note.step}${note.octave}`}
              accessibilityRole="button"
              accessibilityLabel={noteName(note)}
              accessibilityState={{ selected: active }}
              {...inputHandlers(note)}
              style={({ pressed }) => [
                styles.blackKey,
                {
                  left: `${blackLeft(note)}%`,
                  width: `${blackWidth}%`,
                  backgroundColor: active ? palette.actionPrimary : palette.keyboardBlackKey,
                  borderColor: palette.border,
                  borderWidth: borderWidth.thin,
                  opacity: pressed ? 0.82 : 1,
                },
              ]}>
              {showComputerKeys && computerKeyForNote?.(note) ? <AppText testID={`computer-key-${computerKeyForNote(note)}`} variant="caption" color={active ? palette.actionPrimaryText : palette.keyboardBlackText} style={styles.computerKeyBlackLabel}>{computerKeyForNote(note)}</AppText> : null}
              {showNoteNames ? <AppText variant="small" color={active ? palette.actionPrimaryText : palette.keyboardBlackText} style={[styles.blackLabel, { fontSize: Math.max(8, Math.round(8 * fontScale)) }]}>{note.step}#</AppText> : null}
            </AppPressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { width: '100%', height: '100%', position: 'relative' },
  whiteRow: { flex: 1, width: '100%', flexDirection: 'row' },
  whiteKey: { height: '100%', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: space.xs, borderBottomLeftRadius: radius.sm, borderBottomRightRadius: radius.sm },
  blackOverlay: { ...StyleSheet.absoluteFill },
  blackKey: { position: 'absolute', top: 0, height: '61%', borderBottomLeftRadius: radius.sm, borderBottomRightRadius: radius.sm, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 4, zIndex: 2 },
  label: { textAlign: 'center', fontSize: 11 },
  computerKeyLabel: { textAlign: 'center', fontSize: 10, fontWeight: '700', marginBottom: 2 },
  computerKeyBlackLabel: { textAlign: 'center', fontSize: 9, lineHeight: 10, fontWeight: '700' },
  blackLabel: { textAlign: 'center', fontSize: 8, lineHeight: 9, includeFontPadding: false },
});
