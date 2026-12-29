import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { SettingSegmented } from '@/components/setting-segmented';
import { SettingSwitch } from '@/components/setting-switch';
import { useAppTheme } from '@/features/settings/settings-context';
import { DEFAULT_SETTINGS, THEME_OPTIONS, THEME_PRESETS, themeChoice, type ThemeChoice } from '@/features/settings/settings-types';
import { radius, space, layout, type ThemeColors } from '@/theme/tokens';

const COLOR_FIELDS: readonly { key: keyof ThemeColors; label: string }[] = [
  { key: 'background', label: 'Fundo' },
  { key: 'surface', label: 'Superfície' },
  { key: 'text', label: 'Texto' },
  { key: 'primary', label: 'Cor principal' },
];

export function ThemeSettings() {
  const { palette, settings, themePreview, setThemePreview, updateSettings } = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const current = themeChoice(settings);
  const draft = themePreview ?? current;
  const currentLabel = THEME_PRESETS.find(({ value }) => value === current.themeId)?.label;
  const change = (patch: Partial<ThemeChoice>) => {
    const next = { ...draft, ...patch };
    setThemePreview(JSON.stringify(next) === JSON.stringify(current) ? null : next);
  };

  return (
    <View style={styles.wrap}>
      <AppPressable
        testID="theme-section-toggle"
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((value) => !value)}
        style={({ pressed }) => [styles.toggle, { backgroundColor: palette.surfaceMuted, opacity: pressed ? 0.8 : 1 }]}>
        <AppText variant="label">{currentLabel}</AppText>
        {expanded ? <ChevronUp size={20} color={palette.text} /> : <ChevronDown size={20} color={palette.text} />}
      </AppPressable>
      {expanded ? (
        <>
          <View accessibilityRole="radiogroup" accessibilityLabel="Temas" style={styles.presets}>
            {THEME_PRESETS.map(({ value, label }) => (
              <AppPressable key={value} accessibilityRole="radio" accessibilityState={{ checked: draft.themeId === value }}
                onPress={() => change({ themeId: value })}
                style={({ pressed }) => [styles.option, {
                  backgroundColor: draft.themeId === value ? palette.actionPrimary : palette.surface,
                  borderColor: palette.border, opacity: pressed ? 0.78 : 1,
                }]}>
                <AppText variant="button" color={draft.themeId === value ? palette.actionPrimaryText : palette.text}>{label}</AppText>
              </AppPressable>
            ))}
          </View>
          <SettingSegmented label="Aparência" options={THEME_OPTIONS} value={draft.themePreference}
            onChange={(themePreference) => change({ themePreference })} testIDPrefix="theme-mode" />
          {draft.themeId === 'custom' ? (
            <View style={styles.presets}>
              {COLOR_FIELDS.map(({ key, label }) => (
                <View key={key} style={styles.field}>
                  <AppText variant="label">{label}</AppText>
                  <TextInput
                    accessibilityLabel={label}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    spellCheck={false}
                    maxLength={7}
                    value={draft.customTheme[key]}
                    onChangeText={(color) => change({ customTheme: { ...draft.customTheme, [key]: color } })}
                    style={[styles.input, { color: palette.text, borderColor: palette.border }]}
                  />
                </View>
              ))}
            </View>
          ) : null}
          <SettingSwitch testID="theme-gold-keys" label="Teclas pretas douradas"
            description="Cor das teclas sustenidas e bemóis no teclado do Estúdio."
            value={draft.goldKeys || draft.themeId === 'gold'}
            onValueChange={(goldKeys) => change({ goldKeys, themeId: draft.themeId === 'gold' ? 'classic' : draft.themeId })}
          />
          <AppPressable accessibilityRole="button" onPress={() => {
            setThemePreview(null);
            updateSettings(themeChoice(DEFAULT_SETTINGS));
          }} style={() => [styles.reset, { backgroundColor: palette.surfaceMuted }]}>
            <RotateCcw size={18} color={palette.text} />
            <AppText variant="button">Voltar ao padrão</AppText>
          </AppPressable>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  toggle: { minHeight: layout.minTouchTarget, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.md },
  presets: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  option: { minHeight: layout.minTouchTarget, borderRadius: radius.md, borderWidth: 1,
    paddingHorizontal: space.md, alignItems: 'center', justifyContent: 'center' },
  field: { flexGrow: 1, minWidth: 120, gap: space.xs },
  input: { borderWidth: 1, minHeight: layout.minTouchTarget, borderRadius: radius.md, paddingHorizontal: space.sm },
  reset: { minHeight: layout.minTouchTarget, borderRadius: radius.md, flexDirection: 'row', alignItems: 'center',
    alignSelf: 'flex-start', paddingHorizontal: space.md, gap: space.xs },
});
