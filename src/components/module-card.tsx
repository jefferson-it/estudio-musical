import { ArrowUpRightIcon, type Icon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { useAppTheme } from '@/features/settings/settings-context';
import { layout, motion, radius, shadowFor, space, type CardTone } from '@/theme/tokens';

type ModuleCardProps = {
  title: string;
  subtitle: string;
  icon: Icon;
  tone: CardTone;
  onPress: () => void;
  testID: string;
};

/** Atalho funcional com superfície neutra e destaque semântico do tema. */
export function ModuleCard({ title, subtitle, icon: Icon, onPress, testID }: ModuleCardProps) {
  const { palette, settings } = useAppTheme();
  return (
    <AppPressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}. Abrir.`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: palette.surface,
          boxShadow: shadowFor(palette, { pressed, reduceMotion: settings.reduceMotion }),
        },
        pressed && !settings.reduceMotion ? { transform: [{ translateY: motion.pressedOffset }] } : null,
        pressed && settings.reduceMotion ? { opacity: 0.82 } : null,
      ]}>
      <View style={[styles.iconBadge, { backgroundColor: palette.surfaceAccent }]}>
        <Icon size={24} color={palette.actionPrimary} weight="regular" />
      </View>
      <View style={styles.copy}>
        <AppText variant="cardTitle" numberOfLines={1} ellipsizeMode="tail">{title}</AppText>
        <AppText variant="caption" color={palette.textMuted}>{subtitle}</AppText>
      </View>
      <ArrowUpRightIcon size={20} color={palette.textMuted} weight="regular" />
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: layout.homeButtonMinHeight,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    borderRadius: radius.card,
  },
  iconBadge: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  copy: { flex: 1, minWidth: 0, gap: space.xxs },
});
