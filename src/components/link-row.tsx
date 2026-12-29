import { ArrowSquareOutIcon, CaretRightIcon, type Icon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { useAppTheme } from '@/features/settings/settings-context';
import { borderWidth, layout, motion, radius, space } from '@/theme/tokens';

type LinkRowProps = {
  title: string;
  subtitle?: string;
  icon: Icon;
  onPress: () => void;
  testID?: string;
  external?: boolean;
};

/**
 * Linha de navegação ou link externo. Quando externa, usa o papel de link e
 * o ícone de saída; quando interna, usa botão e seta.
 */
export function LinkRow({
  title,
  subtitle,
  icon: Icon,
  onPress,
  testID,
  external = false,
}: LinkRowProps) {
  const { palette, settings } = useAppTheme();
  const label = subtitle ? `${title}. ${subtitle}` : title;

  return (
    <AppPressable
      testID={testID}
      accessibilityRole={external ? 'link' : 'button'}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        pressed
          ? [
              { backgroundColor: palette.surfaceMuted },
              settings.reduceMotion
                ? styles.pressedNoMotion
                : { transform: [{ translateY: motion.pressedOffset }] },
            ]
          : null,
      ]}>
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
        ]}>
        <Icon size={20} color={palette.text} weight="regular" />
      </View>
      <View style={styles.copy}>
        <AppText variant="subheading">{title}</AppText>
        {subtitle ? (
          <AppText variant="caption" color={palette.textMuted}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {external ? (
        <ArrowSquareOutIcon size={20} color={palette.textMuted} weight="regular" />
      ) : (
        <CaretRightIcon size={22} color={palette.textMuted} weight="regular" />
      )}
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: layout.minTouchTarget + 8,
    paddingVertical: space.md,
    paddingHorizontal: space.xs,
    borderRadius: radius.md,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.sm + 2,
    borderWidth: borderWidth.thin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: space.xxs,
  },
  pressedNoMotion: {
    opacity: 0.85,
  },
});
