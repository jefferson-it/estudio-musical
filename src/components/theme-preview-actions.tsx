import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { useAppTheme } from '@/features/settings/settings-context';
import { layout, radius, space } from '@/theme/tokens';

export function ThemePreviewActions() {
  const { palette, themePreview, previewIssues, setThemePreview, confirmThemePreview } = useAppTheme();
  if (!themePreview) return null;
  const blocked = previewIssues.length > 0;

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={{ backgroundColor: palette.surface }}>
      <View style={[styles.bar, { borderColor: palette.border }]}>
        <View style={styles.message} accessibilityLiveRegion="polite">
          <AppText variant="label">{blocked ? 'Ajuste o contraste do tema' : 'Prévia do tema'}</AppText>
          {previewIssues.map((issue) => <AppText key={issue} variant="caption">{issue}</AppText>)}
        </View>
        <AppPressable accessibilityRole="button" onPress={() => setThemePreview(null)} style={() => styles.button}>
          <AppText variant="button">Cancelar</AppText>
        </AppPressable>
        <AppPressable testID="theme-confirm" accessibilityRole="button" disabled={blocked}
          accessibilityState={{ disabled: blocked }} onPress={confirmThemePreview}
          style={() => [styles.button, { backgroundColor: palette.actionPrimary, opacity: blocked ? 0.55 : 1 }]}>
          <AppText variant="button" color={palette.actionPrimaryText}>Confirmar</AppText>
        </AppPressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.xs,
    borderTopWidth: 1, paddingHorizontal: space.md, paddingVertical: space.xs },
  message: { flex: 1, minWidth: 140 },
  button: { minHeight: layout.minTouchTarget, justifyContent: 'center', paddingHorizontal: space.sm, borderRadius: radius.md },
});
