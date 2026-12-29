import { useRouter, type Href } from 'expo-router';
import {
  ArrowUpRightIcon,
  BookOpenIcon,
  MetronomeIcon,
  MusicNotesIcon,
  WaveformIcon,
  type Icon,
} from 'phosphor-react-native';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { useAppTheme } from '@/features/settings/settings-context';
import { useTerms } from '@/features/terms/terms-context';
import { HomeFooter } from '@/screens/home/home-footer';
import { StaffDecoration } from '@/screens/home/staff-decoration';
import { radius, shadowFor, space } from '@/theme/tokens';

type DestinationCardProps = {
  testID: string;
  title: string;
  description: string;
  onPress: () => void;
  icon: Icon;
  compact?: boolean;
};

function DestinationCard({ testID, title, description, onPress, icon: Icon, compact = false }: DestinationCardProps) {
  const { palette } = useAppTheme();
  return (
    <AppPressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${description}. Abrir.`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.destination,
        compact ? styles.destinationCompact : null,
        {
          backgroundColor: palette.surface,
          opacity: pressed ? 0.82 : 1,
          boxShadow: shadowFor(palette, { pressed }),
        },
      ]}>
      <View style={[styles.destinationIcon, { backgroundColor: palette.surfaceAccent }]}>
        <Icon size={21} color={palette.actionPrimary} weight="regular" />
      </View>
      <View style={styles.destinationCopy}>
        <AppText variant="label" numberOfLines={1} ellipsizeMode="tail">{title}</AppText>
        <AppText variant="caption" color={palette.textMuted}>{description}</AppText>
      </View>
      <ArrowUpRightIcon size={18} color={palette.textMuted} weight="regular" />
    </AppPressable>
  );
}

export function HomeScreen() {
  const router = useRouter();
  const { palette } = useAppTheme();
  const { needsAcceptance, openTerms } = useTerms();
  const { width } = useWindowDimensions();
  const desktop = width >= 980;
  const compactCards = width < 440;

  const open = (href: string) => router.push(href as Href);

  return (
    <Screen testID="home-screen" wide contentStyle={styles.content}>
      <View style={styles.intro}>
        <AppText variant="hero" accessibilityRole="header">
          Estude hinos no seu ritmo
        </AppText>
        <AppText variant="body" color={palette.textMuted} style={styles.introCopy}>
          Seu espaço para ler, praticar e afinar.
        </AppText>
      </View>

      {needsAcceptance ? (
        <AppPressable
          testID="terms-pending-banner"
          accessibilityRole="button"
          accessibilityLabel="Termos de Uso pendentes. Toque para revisar e aceitar."
          onPress={openTerms}
          style={({ pressed }) => [
            styles.pendingBanner,
            { backgroundColor: palette.warningBg, opacity: pressed ? 0.85 : 1 },
          ]}>
          <AppText variant="bodyStrong" color={palette.warningFg}>Termos de Uso aguardando aceite</AppText>
          <ArrowUpRightIcon size={18} color={palette.warningFg} weight="regular" />
        </AppPressable>
      ) : null}

      <View style={[styles.mainGrid, desktop ? styles.desktopGrid : null]}>
        <AppPressable
          testID="home-card-studio"
          accessibilityRole="button"
          accessibilityLabel="Estúdio. Abrir estúdio."
          onPress={() => open('/studio')}
          style={({ pressed }) => [
            styles.studioFeature,
            {
              backgroundColor: palette.surface,
              opacity: pressed ? 0.9 : 1,
              boxShadow: shadowFor(palette, { pressed }),
            },
          ]}>
          <View style={styles.studioCopy}>
            <View style={[styles.featureIcon, { backgroundColor: palette.actionPrimary }]}>
              <MusicNotesIcon size={24} color={palette.actionPrimaryText} weight="regular" />
            </View>
            <AppText variant="overline" color={palette.textMuted}>Ambiente de estudo</AppText>
            <AppText variant="title">Estúdio</AppText>
            <AppText variant="body" color={palette.textMuted}>
              Abra uma partitura e pratique com o teclado virtual.
            </AppText>
            <View style={[styles.openButton, { backgroundColor: palette.actionPrimary }]}>
              <AppText variant="button" color={palette.actionPrimaryText}>Abrir estúdio</AppText>
              <ArrowUpRightIcon size={18} color={palette.actionPrimaryText} weight="regular" />
            </View>
          </View>
          {desktop ? (
            <View style={styles.staffArtwork}>
              <StaffDecoration />
            </View>
          ) : null}
        </AppPressable>

        <View style={styles.tools}>
          <View style={styles.sectionHeading}>
            <AppText variant="heading">Acesso rápido</AppText>
          </View>
          <View style={styles.destinationGrid}>
            <DestinationCard
              testID="home-card-metronome"
              title="Metrônomo"
              description="Ritmo e andamento"
              icon={MetronomeIcon}
              compact={compactCards}
              onPress={() => open('/metronome')}
            />
            <DestinationCard
              testID="home-card-tuner"
              title="Afinador"
              description="Leitura de notas"
              icon={WaveformIcon}
              compact={compactCards}
              onPress={() => open('/tuner')}
            />
            <DestinationCard
              testID="home-card-library"
              title="Hinários"
              description="Abrir leitor de PDFs"
              icon={BookOpenIcon}
              compact={compactCards}
              onPress={() => open('/hymnals')}
            />
          </View>
        </View>
      </View>

      <HomeFooter
        onOpenTerms={() => router.push('/legal/terms')}
        onOpenPrivacy={() => router.push('/legal/privacy')}
        onOpenCookies={() => router.push('/legal/cookies')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    alignSelf: 'center',
    gap: space.xl,
    paddingBottom: space.lg,
  },
  intro: { gap: space.xs },
  introCopy: { maxWidth: 640 },
  pendingBanner: {
    minHeight: 48,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mainGrid: { gap: space.xl },
  desktopGrid: { flexDirection: 'row', alignItems: 'stretch' },
  studioFeature: {
    flex: 1.25,
    minWidth: 0,
    minHeight: 300,
    borderRadius: radius.xl,
    padding: space.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.xl,
  },
  studioCopy: { flex: 1, alignItems: 'flex-start', gap: space.md, maxWidth: 420 },
  featureIcon: { width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  openButton: {
    minHeight: 48,
    paddingHorizontal: space.lg,
    borderRadius: radius.button,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    marginTop: space.xs,
  },
  staffArtwork: { flex: 1, minWidth: 220, maxWidth: 380, justifyContent: 'center' },
  tools: { flex: 1, minWidth: 280, gap: space.md },
  sectionHeading: { minHeight: 36, justifyContent: 'center' },
  destinationGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  destinationCompact: { width: '100%', flexBasis: '100%', minWidth: 0 },
  destination: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 156,
    minHeight: 78,
    paddingHorizontal: space.sm,
    paddingVertical: space.sm,
    borderRadius: radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  destinationIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  destinationCopy: { flex: 1, minWidth: 0, gap: 2 },
});
