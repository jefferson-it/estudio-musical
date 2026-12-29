import { ClockIcon, InfoIcon, type Icon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { useAppTheme } from '@/features/settings/settings-context';
import { radius, shadowFor, space, type CardTone } from '@/theme/tokens';

type ComingSoonScreenProps = {
  testID: string;
  title: string;
  description: string;
  icon: Icon;
  tone: CardTone;
  plannedTitle: string;
  plannedItems: readonly string[];
  honestNote: string;
};

export function ComingSoonScreen({
  testID,
  title,
  description,
  icon: Icon,
  plannedTitle,
  plannedItems,
  honestNote,
}: ComingSoonScreenProps) {
  const { palette } = useAppTheme();
  const shadow = shadowFor(palette);

  return (
    <Screen testID={testID} contentStyle={styles.content}>
      <View style={styles.heading}>
        <View style={[styles.heroIcon, { backgroundColor: palette.surfaceAccent, boxShadow: shadow }]}>
          <Icon size={36} color={palette.actionPrimary} weight="regular" />
        </View>
        <View style={[styles.statusPill, { backgroundColor: palette.warningBg }]}>
          <ClockIcon size={14} color={palette.warningFg} weight="regular" />
          <AppText variant="overline" color={palette.warningFg}>Em preparação</AppText>
        </View>
        <AppText variant="title" accessibilityRole="header">{title}</AppText>
        <AppText variant="body" color={palette.textMuted}>{description}</AppText>
      </View>
      <View style={[styles.panel, { backgroundColor: palette.surface, boxShadow: shadow }]}>
        <AppText variant="overline" color={palette.textMuted}>{plannedTitle}</AppText>
        <View style={styles.list}>
          {plannedItems.map((item, index) => (
            <View key={item} style={styles.item}>
              <View style={[styles.itemNumber, { backgroundColor: palette.surfaceAccent }]}>
                <AppText variant="small" color={palette.actionPrimary}>{String(index + 1).padStart(2, '0')}</AppText>
              </View>
              <AppText variant="body" style={styles.itemText}>{item}</AppText>
            </View>
          ))}
        </View>
      </View>
      <View style={[styles.honestBox, { backgroundColor: palette.surfaceMuted }]}>
        <InfoIcon size={20} color={palette.text} weight="regular" />
        <AppText variant="caption" style={styles.honestText}>{honestNote}</AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.xl },
  heading: { gap: space.md, alignItems: 'flex-start' },
  heroIcon: { width: 68, height: 68, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.md, paddingVertical: space.xs, borderRadius: radius.chip },
  panel: { borderRadius: radius.card, padding: space.lg, gap: space.lg },
  list: { gap: space.lg },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  itemNumber: { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  itemText: { flex: 1 },
  honestBox: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, padding: space.lg, borderRadius: radius.card },
  honestText: { flex: 1 },
});
