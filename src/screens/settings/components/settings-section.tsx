import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { useAppTheme } from '@/features/settings/settings-context';
import { space } from '@/theme/tokens';

type SettingsSectionProps = PropsWithChildren<{
  title: string;
  description?: string;
}>;

export function SettingsSection({ title, description, children }: SettingsSectionProps) {
  const { palette } = useAppTheme();

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <AppText variant="overline" color={palette.link}>
          {title}
        </AppText>
        {description ? (
          <AppText variant="caption" color={palette.textMuted}>
            {description}
          </AppText>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: space.sm,
  },
  header: {
    gap: space.xxs,
    paddingHorizontal: space.xs,
  },
});
