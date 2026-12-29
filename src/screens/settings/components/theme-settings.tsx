import { useState } from 'react';
import {
  ArrowCounterClockwiseIcon,
  CaretDownIcon,
  CaretUpIcon,
  CheckCircleIcon,
  WarningCircleIcon,
} from 'phosphor-react-native';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { SettingSegmented } from '@/components/setting-segmented';
import { SettingSwitch } from '@/components/setting-switch';
import { useAppTheme } from '@/features/settings/settings-context';
import { DEFAULT_SETTINGS, THEME_OPTIONS, THEME_PRESETS, themeChoice, type ThemeChoice } from '@/features/settings/settings-types';
import { paletteFor, radius, space, layout, type ThemeColors } from '@/theme/tokens';

const COLOR_FIELDS: readonly { key: keyof ThemeColors; label: string; hint: string }[] = [
  { key: 'background', label: 'Fundo', hint: 'Plano geral das telas' },
  { key: 'surface', label: 'Superfície', hint: 'Painéis, popups e áreas elevadas' },
  { key: 'text', label: 'Texto', hint: 'Texto principal e conteúdo' },
  { key: 'primary', label: 'Principal', hint: 'Ações, seleção e destaques' },
];

export function ThemeSettings() {
  const { palette, scheme, settings, themePreview, previewIssues, setThemePreview } = useAppTheme();
  const [expanded, setExpanded] = useState(false);
  const current = themeChoice(settings);
  const draft = themePreview ?? current;
  const currentLabel = THEME_PRESETS.find(({ value }) => value === draft.themeId)?.label ?? 'Clássico';
  const modeLabel = THEME_OPTIONS.find(({ value }) => value === draft.themePreference)?.label ?? 'Sistema';
  const hasPending = !!themePreview;

  const change = (patch: Partial<ThemeChoice>) => {
    const next = { ...draft, ...patch };
    setThemePreview(JSON.stringify(next) === JSON.stringify(current) ? null : next);
  };

  const resetToDefault = () => {
    const defaults = themeChoice(DEFAULT_SETTINGS);
    setThemePreview(JSON.stringify(defaults) === JSON.stringify(current) ? null : defaults);
  };

  return (
    <View style={styles.wrap}>
      <AppPressable
        testID="theme-section-toggle"
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((value) => !value)}
        style={({ pressed, hovered }) => [
          styles.toggle,
          { backgroundColor: pressed ? palette.surfaceAccent : hovered ? palette.surfaceMuted : 'transparent',
            borderColor: palette.borderMuted },
        ]}>
        <View style={styles.toggleCopy}>
          <View style={styles.toggleHeading}>
            <AppText variant="label">Temas e cores</AppText>
            {hasPending ? <View style={[styles.pendingDot, { backgroundColor: palette.accent }]} /> : null}
          </View>
          <AppText variant="small" color={palette.textMuted}>
            {hasPending ? 'Prévia' : 'Atual'}: {modeLabel} · {currentLabel}
          </AppText>
        </View>
        {expanded ? <CaretUpIcon size={20} color={palette.text} weight="regular" /> : <CaretDownIcon size={20} color={palette.text} weight="regular" />}
      </AppPressable>

      {expanded ? (
        <>
          <View style={styles.presetGrid} accessibilityRole="radiogroup" accessibilityLabel="Temas disponíveis">
            {THEME_PRESETS.map(({ value, label }) => {
              const selected = draft.themeId === value;
              const previewPalette = value === 'custom'
                ? null
                : paletteFor(scheme, false, value, draft.customTheme, value === 'gold');
              const swatch = value === 'custom' ? draft.customTheme.primary : previewPalette?.actionPrimary ?? palette.actionPrimary;
              const swatchSoft = value === 'custom' ? draft.customTheme.surface : previewPalette?.surfaceAccent ?? palette.surfaceAccent;
              return (
                <AppPressable key={value} testID={`theme-option-${value}`} accessibilityRole="radio"
                  accessibilityState={{ checked: selected }} accessibilityLabel={`Tema ${label}`}
                  onPress={() => change({
                    themeId: value,
                    goldKeys: value === 'gold' ? true : draft.themeId === 'gold' ? false : draft.goldKeys,
                  })}
                  style={({ pressed, hovered }) => [
                    styles.option,
                    { backgroundColor: selected ? palette.surfaceAccent : pressed || hovered ? palette.surfaceMuted : palette.surface,
                      borderColor: selected ? palette.actionPrimary : palette.borderMuted,
                      opacity: pressed ? 0.78 : 1 },
                  ]}>
                  <View style={styles.optionTop}>
                    <View style={[styles.swatch, { backgroundColor: swatch }]} />
                    <View style={[styles.swatchSoft, { backgroundColor: swatchSoft, borderColor: palette.borderMuted }]} />
                    {selected ? <CheckCircleIcon size={16} color={palette.actionPrimary} weight="fill" /> : null}
                  </View>
                  <AppText variant="small" numberOfLines={1} color={selected ? palette.actionPrimary : palette.text}>{label}</AppText>
                </AppPressable>
              );
            })}
          </View>

          <View style={styles.modeBlock}>
            <AppText variant="label">Aparência</AppText>
            <SettingSegmented label="Aparência" options={THEME_OPTIONS} value={draft.themePreference}
              onChange={(themePreference) => change({ themePreference })} testIDPrefix="theme-mode" />
          </View>

          {draft.themeId === 'custom' ? (
            <View style={styles.customBlock}>
              <View style={styles.customHeading}>
                <AppText variant="label">Paleta personalizada</AppText>
                <AppText variant="small" color={palette.textMuted}>Use valores hexadecimais #RRGGBB.</AppText>
              </View>
              <View style={styles.colorFields}>
                {COLOR_FIELDS.map(({ key, label, hint }) => (
                  <View key={key} style={styles.field}>
                    <View style={styles.fieldCopy}>
                      <AppText variant="label">{label}</AppText>
                      <AppText variant="small" color={palette.textMuted}>{hint}</AppText>
                    </View>
                    <TextInput
                      testID={`theme-color-${key}`}
                      accessibilityLabel={label}
                      autoCapitalize="characters"
                      autoCorrect={false}
                      spellCheck={false}
                      maxLength={7}
                      value={draft.customTheme[key]}
                      onChangeText={(color) => change({ customTheme: { ...draft.customTheme, [key]: color } })}
                      style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceMuted }]}
                    />
                  </View>
                ))}
              </View>
              {previewIssues.length ? (
                <View style={[styles.warning, { backgroundColor: palette.warningBg }]}>
                  <WarningCircleIcon size={20} color={palette.warningFg} weight="regular" />
                  <View style={styles.warningCopy}>
                    <AppText variant="label" color={palette.warningFg}>Contraste abaixo do padrão WCAG AA</AppText>
                    {previewIssues.map((issue) => <AppText key={issue} variant="small" color={palette.warningFg}>{issue}</AppText>)}
                    <AppText variant="small" color={palette.warningFg}>Ajuste as cores para habilitar Confirmar.</AppText>
                  </View>
                </View>
              ) : (
                <View style={[styles.valid, { backgroundColor: palette.surfaceAccent }]}>
                  <CheckCircleIcon size={18} color={palette.actionPrimary} weight="fill" />
                  <AppText variant="small" color={palette.text}>Contraste mínimo atendido para texto e elementos de interface.</AppText>
                </View>
              )}
            </View>
          ) : null}

          <SettingSwitch
            testID="theme-gold-keys"
            label="Teclas pretas douradas"
            description={draft.themeId === 'gold' ? 'Ativado automaticamente no tema Dourado.' : 'Usa dourado nas teclas sustenidas e bemóis do teclado.'}
            value={draft.goldKeys || draft.themeId === 'gold'}
            disabled={draft.themeId === 'gold'}
            onValueChange={(goldKeys) => change({ goldKeys })}
          />

          <View style={styles.resetRow}>
            <AppText variant="small" color={palette.textMuted}>
              A prévia atualiza o aplicativo inteiro. Só Confirmar salva a alteração.
            </AppText>
            <AppPressable testID="theme-reset-default" accessibilityRole="button" onPress={resetToDefault}
              style={({ pressed, hovered }) => [
                styles.reset,
                { backgroundColor: pressed ? palette.surfaceAccent : hovered ? palette.surfaceMuted : 'transparent' },
              ]}>
              <ArrowCounterClockwiseIcon size={17} color={palette.textMuted} weight="regular" />
              <AppText variant="caption" color={palette.text}>Voltar ao padrão</AppText>
            </AppPressable>
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.md },
  toggle: {
    minHeight: layout.minTouchTarget, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingHorizontal: space.md, paddingVertical: space.sm,
    borderRadius: radius.md, borderWidth: 1,
  },
  toggleCopy: { flex: 1, gap: 2 },
  toggleHeading: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  pendingDot: { width: 7, height: 7, borderRadius: radius.pill },
  presetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  option: {
    flexGrow: 1, flexBasis: '22%', minWidth: 104, minHeight: 70, gap: space.xs,
    borderRadius: radius.md, borderWidth: 1, padding: space.sm, justifyContent: 'center',
  },
  optionTop: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  swatch: { width: 18, height: 18, borderRadius: radius.pill },
  swatchSoft: { width: 30, height: 18, borderRadius: radius.sm, borderWidth: 1 },
  modeBlock: { gap: space.sm },
  customBlock: { gap: space.sm },
  customHeading: { gap: 2 },
  colorFields: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  field: { flexGrow: 1, flexBasis: '46%', minWidth: 136, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  fieldCopy: { flex: 1, minWidth: 0, gap: 1 },
  input: { width: 88, minHeight: layout.minTouchTarget, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space.xs, fontFamily: 'Manrope_500Medium', fontSize: 16 },
  warning: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, padding: space.md, borderRadius: radius.md },
  warningCopy: { flex: 1, gap: space.xs },
  valid: { flexDirection: 'row', alignItems: 'center', gap: space.xs, padding: space.sm, borderRadius: radius.md },
  resetRow: { gap: space.sm },
  reset: { minHeight: layout.minTouchTarget, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', paddingHorizontal: space.sm, gap: space.xs, borderRadius: radius.md },
});
