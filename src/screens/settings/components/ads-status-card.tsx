import { MegaphoneIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { getAdsConsentAdapter } from '@/features/ads/ads-consent';
import { useAdsConsent } from '@/features/ads/use-ads-consent';
import { useAppTheme } from '@/features/settings/settings-context';
import { borderWidth, layout, radius, shadowFor, space } from '@/theme/tokens';

/**
 * Cartão informativo de publicidade. Na Fase 1 o adaptador desligado informa
 * que não há anúncios. O botão de opções de privacidade só é renderizado se
 * um adaptador futuro (UMP) disser que anúncios estão ativos e que a escolha
 * precisa poder ser reaberta.
 */
export function AdsStatusCard() {
  const { palette } = useAppTheme();
  const snapshot = useAdsConsent();
  const [busy, setBusy] = useState(false);

  const openPrivacyOptions = async () => {
    setBusy(true);
    try {
      await getAdsConsentAdapter().showPrivacyOptions();
    } catch {
      // O adaptador real deverá tratar e registrar falhas do UMP.
    } finally {
      setBusy(false);
    }
  };

  const showPrivacyButton = snapshot.adsEnabled && snapshot.privacyOptionsRequired;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
          borderWidth: palette.borderWidth,
          boxShadow: shadowFor(palette),
        },
      ]}>
      <View style={styles.header}>
        <View
          style={[
            styles.iconWrap,
            { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
          ]}>
          <MegaphoneIcon size={20} color={palette.text} weight="regular" />
        </View>
        <View style={styles.headerCopy}>
          <AppText variant="subheading">
            {snapshot.adsEnabled ? 'Publicidade com consentimento' : 'Anúncios desativados'}
          </AppText>
          <AppText variant="caption" color={palette.textMuted}>
            {snapshot.adsEnabled
              ? 'O consentimento de publicidade está disponível.'
              : 'Nenhum anúncio é exibido nesta versão.'}
          </AppText>
        </View>
      </View>

      <AppText variant="caption" color={palette.textMuted}>
        Nenhum SDK de anúncios está incluído e nenhum identificador publicitário é solicitado. Se
        anúncios forem adicionados, o consentimento será pedido antes de qualquer personalização.
      </AppText>

      {showPrivacyButton ? (
        <Pressable
          testID="ads-privacy-options"
          accessibilityRole="button"
          accessibilityState={{ disabled: busy, busy }}
          disabled={busy}
          onPress={() => {
            void openPrivacyOptions();
          }}
          style={({ pressed }) => [
            styles.button,
            { borderColor: palette.border, backgroundColor: palette.surfaceMuted },
            pressed ? { opacity: 0.8 } : null,
            busy ? { opacity: 0.6 } : null,
          ]}>
          <AppText variant="button" center>
            Opções de privacidade e anúncios
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: borderWidth.thin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    flex: 1,
    gap: space.xxs,
  },
  button: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderWidth: borderWidth.thin,
    borderRadius: radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
