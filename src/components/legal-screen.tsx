import { ArrowLeft, ChevronDown, ChevronUp, ExternalLink, Info, ScrollText } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import type { LegalDocument } from '@/content/legal/types';
import { useAppTheme } from '@/features/settings/settings-context';
import {
  borderWidth,
  layout,
  radius,
  shadowFor,
  space,
} from '@/theme/tokens';
import { openExternalUrl } from '@/utils/external-url';

type LegalScreenProps = {
  document: LegalDocument;
};

/**
 * Renderiza um documento institucional estruturado. O aviso provisório e o
 * controle de versão ficam sempre visíveis, independentemente do conteúdo.
 */
export function LegalScreen({ document }: LegalScreenProps) {
  const { palette } = useAppTheme();
  const router = useRouter();
  const shadow = shadowFor(palette);
  const desktop = useWindowDimensions().width >= 768;
  const [collapsedSections, setCollapsedSections] = useState<Record<number, boolean>>({});

  return (
    <Screen testID={`legal-${document.id}-screen`} wide contentStyle={styles.content}>
      <View style={desktop ? styles.desktopHeading : styles.mobileHeading}>
      <AppPressable testID="legal-back" accessibilityRole="button" accessibilityLabel="Voltar" onPress={() => router.back()} style={({ pressed }) => [styles.back, { backgroundColor: palette.surface, borderColor: palette.border, opacity: pressed ? 0.75 : 1 }]}>
        <ArrowLeft size={18} color={palette.text} /><AppText variant="button">Voltar</AppText>
      </AppPressable>
      <View style={[styles.heading, desktop && styles.desktopHeadingCopy]}>
        <View
          style={[
            styles.badge,
            { backgroundColor: palette.warningBg, borderColor: palette.border },
          ]}>
          <ScrollText size={14} color={palette.warningFg} strokeWidth={2.6} aria-hidden={true} />
          <AppText variant="overline" color={palette.warningFg}>
            Documento provisório
          </AppText>
        </View>
        <AppText variant="title" accessibilityRole="header" selectable>
          {document.title}
        </AppText>
        <AppText variant="caption" color={palette.textMuted} selectable>
          Versão {document.versionLabel} · Atualizado em {document.updatedAtLabel}
        </AppText>
      </View>
      </View>

      <View
        style={[
          styles.notice,
          {
            backgroundColor: palette.warningBg,
            borderColor: palette.border,
            boxShadow: shadow,
          },
        ]}>
        <Info size={22} color={palette.warningFg} strokeWidth={2.4} aria-hidden={true} />
        <AppText variant="bodyStrong" color={palette.warningFg} selectable style={styles.noticeText}>
          {document.notice}
        </AppText>
      </View>

      <AppText variant="body" selectable>
        {document.summary}
      </AppText>

      {document.sections.map((section, sectionIndex) => {
        const expanded = !collapsedSections[sectionIndex];
        return (
          <View key={`${sectionIndex}-${section.heading}`} style={styles.section}>
            <AppPressable
              testID={`legal-section-toggle-${document.id}-${sectionIndex}`}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              accessibilityLabel={`${expanded ? 'Recolher' : 'Expandir'} seção: ${section.heading}`}
              onPress={() => setCollapsedSections((current) => ({ ...current, [sectionIndex]: !current[sectionIndex] }))}
              style={({ pressed }) => [styles.sectionHeader, { opacity: pressed ? 0.78 : 1 }]}>
              <AppText variant="heading" accessibilityRole="header" selectable style={styles.sectionHeadingText}>
                {section.heading}
              </AppText>
              {expanded ? (
                <ChevronUp size={20} color={palette.textMuted} aria-hidden={true} />
              ) : (
                <ChevronDown size={20} color={palette.textMuted} aria-hidden={true} />
              )}
            </AppPressable>
            {expanded ? (
              <>
                {section.paragraphs?.map((paragraph, paragraphIndex) => (
                  <AppText key={`${paragraphIndex}-${paragraph}`} variant="body" selectable>
                    {paragraph}
                  </AppText>
                ))}
                {section.bullets ? (
                  <View style={styles.bullets}>
                    {section.bullets.map((bullet, bulletIndex) => (
                      <View key={`${bulletIndex}-${bullet}`} style={styles.bulletRow}>
                        <View style={[styles.bulletDot, { backgroundColor: palette.link }]} />
                        <AppText variant="body" selectable style={styles.bulletText}>
                          {bullet}
                        </AppText>
                      </View>
                    ))}
                  </View>
                ) : null}
              </>
            ) : null}
          </View>
        );
      })}

      {document.links?.map((link, index) => (
        <AppPressable
          key={`${link.url}-${index}`}
          testID={index === 0 ? `legal-external-${document.id}` : `legal-external-${document.id}-${index}`}
          accessibilityRole="link"
          accessibilityLabel={`${link.label}. Abrir no navegador.`}
          onPress={() => {
            void openExternalUrl(link.url);
          }}
          style={({ pressed }) => [
            styles.linkButton,
            {
              backgroundColor: palette.surface,
              borderColor: palette.border,
              borderWidth: palette.borderWidth,
              boxShadow: shadow,
            },
            pressed ? { opacity: 0.86 } : null,
          ]}>
          <ExternalLink size={20} color={palette.text} strokeWidth={2.4} aria-hidden={true} />
          <AppText variant="button" color={palette.link}>
            {link.label}
          </AppText>
        </AppPressable>
      ))}

      <View
        style={[
          styles.metaCard,
          {
            backgroundColor: palette.surfaceMuted,
            borderColor: palette.border,
          },
        ]}>
        <AppText variant="overline" color={palette.textMuted}>
          Controle de versão
        </AppText>
        <AppText variant="bodyStrong" selectable>
          {document.title}
        </AppText>
        <AppText variant="caption" color={palette.textMuted} selectable>
          Versão {document.versionLabel} · status provisório
        </AppText>
        <AppText variant="caption" color={palette.textMuted} selectable>
          Próxima etapa: revisão jurídica antes da publicação comercial.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: space.xl,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  desktopHeading: { flexDirection: 'row', alignItems: 'flex-start', gap: space.lg },
  desktopHeadingCopy: { flex: 1, minWidth: 0 },
  mobileHeading: { gap: space.xl },
  back: {
    alignSelf: 'flex-start',
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    borderWidth: borderWidth.thin,
    borderRadius: radius.button,
  },
  heading: {
    gap: space.sm,
    alignItems: 'flex-start',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: space.xs + 2,
    borderWidth: borderWidth.thin,
    borderRadius: radius.pill,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
    padding: space.lg,
    borderWidth: borderWidth.thick,
    borderRadius: radius.card,
  },
  noticeText: {
    flex: 1,
  },
  section: {
    gap: space.sm,
  },
  sectionHeader: {
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  sectionHeadingText: {
    flex: 1,
    minWidth: 0,
  },
  bullets: {
    gap: space.sm,
    paddingTop: space.xs,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
  },
  bulletDot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
    marginTop: space.sm + 1,
  },
  bulletText: {
    flex: 1,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.button,
    alignSelf: 'flex-start',
  },
  metaCard: {
    gap: space.xs,
    padding: space.lg,
    borderWidth: borderWidth.thin,
    borderRadius: radius.card,
  },
});
