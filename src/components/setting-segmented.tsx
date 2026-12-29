import { CheckIcon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { useAppTheme } from '@/features/settings/settings-context';
import { layout, radius, space, type CardTone } from '@/theme/tokens';

type SegmentOption<T extends string> = { value: T; label: string };
type SettingSegmentedProps<T extends string> = {
  label: string;
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  testIDPrefix: string;
  tone?: CardTone;
};

export function SettingSegmented<T extends string>({
  label,
  options,
  value,
  onChange,
  testIDPrefix,
}: SettingSegmentedProps<T>) {
  const { palette, fontScale } = useAppTheme();
  const optionBasis = Math.round(112 * fontScale);
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.group}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <AppPressable
            key={option.value}
            testID={`${testIDPrefix}-${option.value}`}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.option,
              {
                flexBasis: optionBasis,
                backgroundColor: selected ? palette.surfaceAccent : palette.surface,
                borderColor: selected ? palette.actionPrimary : palette.borderMuted,
                opacity: pressed ? 0.8 : 1,
              },
            ]}>
            {selected ? <CheckIcon size={16} color={palette.actionPrimary} weight="regular" /> : null}
            <AppText variant="button" color={selected ? palette.actionPrimary : palette.text} style={styles.optionLabel}>
              {option.label}
            </AppText>
          </AppPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  option: {
    flexGrow: 1,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
  },
  optionLabel: { flexShrink: 0, textAlign: 'center' },
});
