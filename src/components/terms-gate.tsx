import { useRouter } from 'expo-router';
import { ArrowSquareOutIcon, XIcon } from 'phosphor-react-native';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { LEGAL_VERSION_LABEL } from '@/content/legal/version';
import { useAppTheme } from '@/features/settings/settings-context';
import { useTerms } from '@/features/terms/terms-context';
import {
  borderWidth,
  layout,
  motion,
  radius,
  shadowFor,
  space,
} from '@/theme/tokens';

/**
 * Janela de aceite dos Termos de Uso. "Aceitar" é a única ação que grava;
 * fechar pelo X, voltar no Android ou "Recusar por agora" apenas
 * dispensam a janela nesta sessão.
 */
export function TermsGate() {
  const router = useRouter();
  const { palette, settings } = useAppTheme();
  const { isModalVisible, isSaving, saveError, acceptTerms, closeTerms } = useTerms();

  const openFullTerms = () => {
    closeTerms();
    router.push('/legal/terms');
  };

  return (
    <Modal
      visible={isModalVisible}
      transparent
      animationType={settings.reduceMotion ? 'none' : 'fade'}
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={closeTerms}>
      <View style={[styles.backdrop, { backgroundColor: palette.overlay }]}>
        <View
          testID="terms-modal"
          accessibilityViewIsModal
          onAccessibilityEscape={closeTerms}
          style={[
            styles.sheet,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              borderWidth: palette.borderWidth,
              boxShadow: shadowFor(palette),
            },
          ]}>
          <View style={styles.topRow}>
            <View
              style={[
                styles.badge,
                { backgroundColor: palette.warningBg, borderColor: palette.border },
              ]}>
              <AppText variant="overline" color={palette.warningFg}>
                Termos de Uso
              </AppText>
            </View>
            <AppPressable
              testID="terms-close"
              accessibilityRole="button"
              accessibilityLabel="Fechar sem aceitar"
              onPress={closeTerms}
              hitSlop={8}
              style={({ pressed }) => [
                styles.closeButton,
                { borderColor: palette.border, backgroundColor: palette.surface },
                pressed ? { opacity: 0.7 } : null,
              ]}>
              <XIcon size={22} color={palette.text} weight="regular" />
            </AppPressable>
          </View>

          <ScrollView
            style={styles.scroll}
            showsVerticalScrollIndicator={false}
            bounces={false}
            contentContainerStyle={styles.scrollContent}>
            <AppText variant="title" accessibilityRole="header">
              Antes de começar
            </AppText>
            <AppText variant="caption" color={palette.textMuted}>
              Versão {LEGAL_VERSION_LABEL}
            </AppText>
            <AppText variant="body">
              Para usar o Estúdio Musical, leia e aceite os Termos de Uso. O texto atual é provisório e
              será revisado antes do lançamento comercial.
            </AppText>

            <View
              style={[
                styles.note,
                { backgroundColor: palette.warningBg, borderColor: palette.border },
              ]}>
              <AppText variant="small" color={palette.warningFg}>
                O aceite fica registrado apenas neste aparelho, com a versão aceita e a data. Fechar
                ou recusar não registra aceite.
              </AppText>
            </View>

            <AppPressable
              testID="terms-read-full"
              accessibilityRole="link"
              accessibilityLabel="Ler os Termos de Uso completos"
              onPress={openFullTerms}
              style={() => styles.readLink}>
              <AppText variant="label" color={palette.link} style={styles.underline}>
                Ler os Termos de Uso completos
              </AppText>
              <ArrowSquareOutIcon size={17} color={palette.link} weight="regular" />
            </AppPressable>
          </ScrollView>

          {saveError ? (
            <View
              testID="terms-save-error"
              accessibilityLiveRegion="polite"
              style={[
                styles.errorBox,
                { backgroundColor: palette.dangerBg, borderColor: palette.border },
              ]}>
              <AppText variant="caption" color={palette.dangerFg}>
                {saveError}
              </AppText>
            </View>
          ) : null}

          <View style={styles.actions}>
            <AppPressable
              testID="terms-accept"
              accessibilityRole="button"
              accessibilityState={{ disabled: isSaving, busy: isSaving }}
              disabled={isSaving}
              onPress={() => {
                void acceptTerms();
              }}
              style={({ pressed }) => [
                styles.primaryButton,
                {
                  backgroundColor: palette.actionPrimary,
                  borderColor: palette.border,
                  borderWidth: palette.borderWidth,
                  boxShadow: shadowFor(palette, {
                    pressed,
                    reduceMotion: settings.reduceMotion,
                  }),
                },
                pressed && !isSaving
                  ? settings.reduceMotion
                    ? styles.pressedNoMotion
                    : { transform: [{ translateY: motion.pressedOffset }] }
                  : null,
                isSaving ? styles.disabled : null,
              ]}>
              <AppText variant="button" color={palette.actionPrimaryText} center>
                {isSaving ? 'Registrando aceite…' : 'Aceitar e continuar'}
              </AppText>
            </AppPressable>

            <AppPressable
              testID="terms-decline"
              accessibilityRole="button"
              accessibilityState={{ disabled: isSaving }}
              disabled={isSaving}
              onPress={closeTerms}
              style={({ pressed }) => [
                styles.secondaryButton,
                {
                  borderColor: palette.border,
                  borderWidth: palette.borderWidth,
                  backgroundColor: palette.surface,
                },
                pressed ? { opacity: 0.75 } : null,
                isSaving ? styles.disabled : null,
              ]}>
              <AppText variant="button" center>
                Recusar por agora
              </AppText>
            </AppPressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: space.xl,
  },
  sheet: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '92%',
    borderRadius: radius.popup,
    padding: space.xl,
    gap: space.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  badge: {
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 1,
    borderWidth: borderWidth.thin,
    borderRadius: radius.pill,
  },
  closeButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radius.pill,
    borderWidth: borderWidth.thin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexShrink: 1,
  },
  scrollContent: {
    gap: space.md,
    paddingBottom: space.xs,
  },
  note: {
    padding: space.md,
    borderWidth: borderWidth.thin,
    borderRadius: radius.md,
  },
  readLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    alignSelf: 'flex-start',
    minHeight: layout.minTouchTarget,
    paddingVertical: space.xs,
  },
  underline: {
    textDecorationLine: 'underline',
  },
  errorBox: {
    padding: space.md,
    borderWidth: borderWidth.thin,
    borderRadius: radius.md,
  },
  actions: {
    gap: space.sm,
  },
  primaryButton: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButton: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedNoMotion: {
    opacity: 0.86,
  },
  disabled: {
    opacity: motion.disabledOpacity,
    boxShadow: '0px 0px 0px transparent',
  },
});
