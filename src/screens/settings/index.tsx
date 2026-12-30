import { useRouter } from 'expo-router';
import {
  ArrowLeftIcon,
  ArrowSquareOutIcon,
  CookieIcon,
  InfoIcon,
  ScalesIcon,
  ShieldCheckIcon,
  WarningCircleIcon,
} from 'phosphor-react-native';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { LinkRow } from '@/components/link-row';
import { Screen } from '@/components/screen';
import { SettingSegmented } from '@/components/setting-segmented';
import { SettingSwitch } from '@/components/setting-switch';
import {
  APP_VERSION,
  BRAND_NAME,
  SITE_LABEL,
  SITE_URL,
} from '@/constants/identity';
import { LEGAL_VERSION_LABEL } from '@/content/legal/version';
import { useAppTheme } from '@/features/settings/settings-context';
import { TEXT_SIZE_OPTIONS } from '@/features/settings/settings-types';
import { AdsStatusCard } from '@/screens/settings/components/ads-status-card';
import { CatalogPdfCacheSettings } from '@/screens/settings/components/catalog-pdf-cache-settings';
import { SettingsSection } from '@/screens/settings/components/settings-section';
import { TermsStatusCard } from '@/screens/settings/components/terms-status-card';
import { ThemeSettings } from '@/screens/settings/components/theme-settings';
import { borderWidth, radius, shadowFor, space } from '@/theme/tokens';
import { openExternalUrl } from '@/utils/external-url';

export function SettingsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const desktopLayout = width >= 768;
  const { palette, settings, fontScale, storageError, updateSettings } = useAppTheme();

  return (
    <Screen testID="settings-screen" wide={desktopLayout} contentStyle={desktopLayout ? styles.desktopContent : styles.content}>
      <View style={desktopLayout ? styles.desktopHeading : styles.heading}>
        {desktopLayout ? (
          <AppPressable testID="settings-back" accessibilityRole="button" accessibilityLabel="Voltar" onPress={() => router.back()} style={({ pressed }) => [styles.back, { backgroundColor: palette.surface, borderColor: palette.border, opacity: pressed ? 0.75 : 1 }]}>
            <ArrowLeftIcon size={18} color={palette.text} weight="regular" />
            <AppText variant="button">Voltar</AppText>
          </AppPressable>
        ) : null}
        <View style={desktopLayout ? styles.desktopHeadingCopy : undefined}>
          <AppText variant="title" accessibilityRole="header">Configurações</AppText>
          <AppText variant="body" color={palette.textMuted}>Aparência, leitura e acessibilidade.</AppText>
        </View>
      </View>

      {storageError ? (
        <View
          testID="settings-storage-error"
          accessibilityLiveRegion="polite"
          style={[
            styles.errorBox,
            {
              backgroundColor: palette.dangerBg,
              borderColor: palette.error,
              borderWidth: palette.borderWidth,
            },
          ]}>
          <WarningCircleIcon size={20} color={palette.dangerFg} weight="regular" />
          <AppText variant="caption" color={palette.dangerFg} style={styles.errorText}>
            {storageError}
          </AppText>
        </View>
      ) : null}

      <SettingsSection title="Aparência" description="Tema, leitura e movimento.">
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
          <View style={styles.settingBlock}>
            <ThemeSettings />
          </View>

          <Divider color={palette.borderMuted} />

          <View style={styles.settingBlock}>
            <AppText variant="subheading">Tamanho do texto</AppText>
            <AppText variant="caption" color={palette.textMuted}>
              Aumenta os textos do app sem alterar os controles do sistema.
            </AppText>
            <SettingSegmented
              label="Tamanho do texto"
              options={TEXT_SIZE_OPTIONS}
              value={settings.textSize}
              onChange={(textSize) => updateSettings({ textSize })}
              testIDPrefix="text-size-option"
            />
            <View
              style={[
                styles.preview,
                { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
              ]}>
              <AppText variant="overline" color={palette.textMuted}>
                Prévia · escala {Math.round(fontScale * 100)}%
              </AppText>
              <AppText testID="text-size-preview" variant="body">
                Assim ficam as letras e os hinos no seu ritmo.
              </AppText>
            </View>
          </View>

          <Divider color={palette.borderMuted} />

          <SettingSwitch
            testID="switch-high-contrast"
            label="Alto contraste"
            description="Reforça textos, bordas e cores para facilitar a leitura."
            value={settings.highContrast}
            onValueChange={(highContrast) => updateSettings({ highContrast })}
          />

          <Divider color={palette.borderMuted} />

          <SettingSwitch
            testID="switch-reduce-motion"
            label="Reduzir animações"
            description="Diminui transições de tela e movimentos de toque."
            value={settings.reduceMotion}
            onValueChange={(reduceMotion) => updateSettings({ reduceMotion })}
          />
        </View>
      </SettingsSection>

      <SettingsSection title="Armazenamento" description="Gerencie os PDFs completos baixados por escolha sua.">
        <CatalogPdfCacheSettings />
      </SettingsSection>

      <SettingsSection title="Termos e privacidade" description="Aceite e documentos institucionais.">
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
          <TermsStatusCard />
          <Divider color={palette.borderMuted} />
          <LinkRow
            testID="settings-link-privacy"
            title="Política de Privacidade"
            subtitle={`Versão ${LEGAL_VERSION_LABEL}`}
            icon={ShieldCheckIcon}
            onPress={() => router.push('/legal/privacy')}
          />
          <Divider color={palette.borderMuted} />
          <LinkRow
            testID="settings-link-cookies"
            title="Política de Cookies"
            subtitle="Inclui o planejamento para anúncios futuros"
            icon={CookieIcon}
            onPress={() => router.push('/legal/cookies')}
          />
        </View>
      </SettingsSection>

      <SettingsSection title="Sobre" description="Projeto, créditos e licenças.">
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
          <LinkRow
            testID="settings-link-about"
            title="Sobre e créditos"
            subtitle="GuaraTech, Leo, Otavio Andre Campos e Jefferson"
            icon={InfoIcon}
            onPress={() => router.push('/legal/about')}
          />
          <Divider color={palette.borderMuted} />
          <LinkRow
            testID="settings-link-licenses"
            title="Licenças de terceiros"
            subtitle="Componentes de código aberto usados nesta fase"
            icon={ScalesIcon}
            onPress={() => router.push('/legal/licenses')}
          />
          <Divider color={palette.borderMuted} />
          <LinkRow
            testID="settings-link-site"
            title="Site do projeto"
            subtitle={SITE_LABEL}
            icon={ArrowSquareOutIcon}
            external
            onPress={() => {
              void openExternalUrl(SITE_URL);
            }}
          />
        </View>
      </SettingsSection>

      <SettingsSection title="Publicidade" description="Transparência sobre anúncios.">
        <AdsStatusCard />
      </SettingsSection>

      <AppText variant="small" color={palette.textMuted} center>
        {BRAND_NAME} · Estúdio Musical v{APP_VERSION}
      </AppText>
    </Screen>
  );
}

function Divider({ color }: { color: string }) {
  return <View style={[styles.divider, { backgroundColor: color }]} />;
}

const styles = StyleSheet.create({
  content: {
    gap: space.xxl,
  },
  desktopContent: {
    width: '100%',
    maxWidth: 820,
    alignSelf: 'center',
    gap: space.xxl,
  },
  desktopHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
  },
  desktopHeadingCopy: {
    flex: 1,
    gap: space.sm,
  },
  back: {
    alignSelf: 'center',
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    borderWidth: borderWidth.thin,
    borderRadius: radius.button,
  },
  heading: {
    gap: space.sm,
  },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
  },
  errorText: {
    flex: 1,
  },
  card: {
    borderRadius: radius.card,
    paddingHorizontal: space.lg,
    paddingVertical: space.xs,
  },
  settingBlock: {
    gap: space.sm,
    paddingVertical: space.md,
  },
  preview: {
    gap: space.xs,
    padding: space.md,
    borderWidth: borderWidth.thin,
    borderRadius: radius.md,
  },
  divider: {
    height: borderWidth.thin,
    borderRadius: radius.pill,
  },
});
