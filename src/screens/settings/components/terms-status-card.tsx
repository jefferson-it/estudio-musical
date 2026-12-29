import { useRouter } from 'expo-router';
import { ArrowCounterClockwiseIcon, CaretRightIcon, FileTextIcon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { LEGAL_VERSION_LABEL } from '@/content/legal/version';
import { useAppTheme } from '@/features/settings/settings-context';
import { formatAcceptanceDate } from '@/features/terms/terms-policy';
import { useTerms } from '@/features/terms/terms-context';
import { borderWidth, layout, motion, radius, space } from '@/theme/tokens';

/**
 * Mostra o estado real do aceite e oferece duas ações: abrir o documento ou
 * reabrir a janela de aceite. O estado vem do mesmo registro persistido.
 */
export function TermsStatusCard() {
  const router = useRouter();
  const { palette, settings } = useAppTheme();
  const { acceptance, needsAcceptance, openTerms } = useTerms();

  const statusLabel = needsAcceptance ? 'Aceite pendente' : 'Aceite em dia';
  const statusBg = needsAcceptance ? palette.warningBg : palette.surfaceMuted;
  const statusFg = needsAcceptance ? palette.warningFg : palette.text;

  let caption: string;

  if (needsAcceptance) {
    caption = acceptance
      ? `A versão ${LEGAL_VERSION_LABEL} ainda não foi aceita. Último aceite registrado: versão ${acceptance.version}.`
      : 'Nenhum aceite registrado. O aceite é pedido ao abrir o app.';
  } else {
    caption = `Versão ${LEGAL_VERSION_LABEL} aceita em ${formatAcceptanceDate(acceptance!.acceptedAt)}.`;
  }

  return (
    <View style={styles.wrap}>
      <AppPressable
        testID="settings-terms-doc"
        accessibilityRole="button"
        accessibilityLabel={`Termos de Uso. ${statusLabel}. Abrir documento.`}
        onPress={() => router.push('/legal/terms')}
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
          <FileTextIcon size={20} color={palette.text} weight="regular" />
        </View>

        <View style={styles.copy}>
          <AppText variant="subheading">Termos de Uso</AppText>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: statusBg, borderColor: palette.border },
            ]}>
            <AppText variant="small" color={statusFg}>
              {statusLabel}
            </AppText>
          </View>
          <AppText variant="caption" color={palette.textMuted}>
            {caption}
          </AppText>
        </View>

        <CaretRightIcon size={22} color={palette.textMuted} weight="regular" />
      </AppPressable>

      <View style={[styles.divider, { backgroundColor: palette.borderMuted }]} />

      <AppPressable
        testID="settings-reopen-terms"
        accessibilityRole="button"
        accessibilityLabel={
          needsAcceptance ? 'Abrir aceite dos Termos de Uso' : 'Reabrir aceite dos Termos de Uso'
        }
        onPress={openTerms}
        style={({ pressed }) => [
          styles.reopen,
          {
            borderColor: palette.border,
            borderWidth: palette.borderWidth,
            backgroundColor: palette.surfaceMuted,
          },
          pressed ? { opacity: 0.8 } : null,
        ]}>
        <ArrowCounterClockwiseIcon size={18} color={palette.text} weight="regular" />
        <AppText variant="button" style={styles.reopenLabel}>
          {needsAcceptance ? 'Abrir aceite dos Termos' : 'Reabrir aceite dos Termos'}
        </AppText>
      </AppPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: space.sm,
  },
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
    borderRadius: radius.sm,
    borderWidth: borderWidth.thin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    gap: space.xs,
    alignItems: 'flex-start',
  },
  statusPill: {
    paddingHorizontal: space.sm,
    paddingVertical: space.xxs,
    borderWidth: borderWidth.thin,
    borderRadius: radius.chip,
  },
  divider: {
    height: 2,
    borderRadius: radius.pill,
  },
  reopen: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.button,
  },
  reopenLabel: {
    flexShrink: 1,
    textAlign: 'center',
  },
  pressedNoMotion: {
    opacity: 0.85,
  },
});
