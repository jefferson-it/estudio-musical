import { StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { useAppTheme } from '@/features/settings/settings-context';
import { layout, space } from '@/theme/tokens';

type SettingSwitchProps = {
  label: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  testID: string;
  disabled?: boolean;
};

export function SettingSwitch({
  label,
  description,
  value,
  onValueChange,
  testID,
  disabled = false,
}: SettingSwitchProps) {
  const { palette } = useAppTheme();

  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <AppText variant="subheading">{label}</AppText>
        <AppText variant="caption" color={palette.textMuted}>
          {description}
        </AppText>
      </View>
      <Switch
        testID={testID}
        accessibilityLabel={label}
        accessibilityHint={description}
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={{ false: palette.borderMuted, true: palette.actionPrimary }}
        thumbColor={value ? palette.actionPrimaryText : palette.surface}
        ios_backgroundColor={palette.borderMuted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.lg,
    minHeight: layout.minTouchTarget,
  },
  copy: {
    flex: 1,
    gap: space.xxs,
  },
});
