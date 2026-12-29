import { usePathname, useRouter, type Href } from 'expo-router';
import {
  BookOpenIcon,
  GearIcon,
  HouseIcon,
  MetronomeIcon,
  MoonIcon,
  MusicNotesIcon,
  SunIcon,
  WaveformIcon,
} from 'phosphor-react-native';
import type { PropsWithChildren } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { APP_NAME, BRAND_NAME } from '@/constants/identity';
import { useAppTheme } from '@/features/settings/settings-context';
import { themeChoice } from '@/features/settings/settings-types';
import { layout, radius, space } from '@/theme/tokens';

type ScreenProps = PropsWithChildren<{
  testID?: string;
  contentStyle?: StyleProp<ViewStyle>;
  wide?: boolean;
  scroll?: boolean;
  shell?: boolean;
}>;

const NAV_ITEMS = [
  { href: '/', label: 'Início', icon: HouseIcon },
  { href: '/studio', label: 'Estúdio', icon: MusicNotesIcon },
  { href: '/hymnals', label: 'Hinários', icon: BookOpenIcon },
  { href: '/metronome', label: 'Metrônomo', icon: MetronomeIcon },
  { href: '/tuner', label: 'Afinador', icon: WaveformIcon },
] as const;

/** Estrutura responsiva comum. O Estúdio usa a área integral, sem navegação lateral. */
export function Screen({
  children,
  testID,
  contentStyle,
  wide = false,
  scroll = true,
  shell = true,
}: ScreenProps) {
  const { palette, scheme, settings, themePreview, setThemePreview } = useAppTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const desktop = shell && width >= 768;
  const mobile = shell && width < 768;

  const navigate = (href: string) => router.push(href as Href);
  const themeToggle = () =>
    setThemePreview({ ...(themePreview ?? themeChoice(settings)), themePreference: scheme === 'dark' ? 'light' : 'dark' });

  const content = scroll ? (
    <ScrollView
      style={styles.scroll}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        styles.scrollContent,
        {
          paddingBottom: mobile
            ? Math.max(insets.bottom, space.md) + 82
            : Math.max(insets.bottom, space.lg) + space.xl,
        },
      ]}>
      <View
        style={[
          styles.inner,
          wide ? styles.wideInner : null,
          { maxWidth: shell ? (wide ? layout.maxContentWidth : 960) : '100%' },
          contentStyle,
        ]}>
        {children}
      </View>
    </ScrollView>
  ) : (
    <View
      style={[
        styles.fixedContent,
        {
          paddingBottom: Math.max(insets.bottom, mobile ? 72 : space.xs),
          paddingHorizontal: shell ? layout.screenPadding : 0,
        },
      ]}>
      <View
        style={[
          styles.inner,
          wide ? styles.wideInner : null,
          styles.fixedInner,
          { maxWidth: shell ? (wide ? layout.maxContentWidth : 960) : '100%' },
          contentStyle,
        ]}>
        {children}
      </View>
    </View>
  );

  return (
    <View testID={testID} style={[styles.root, { backgroundColor: palette.background }]}>
      {desktop ? (
        <View
          style={[
            styles.sidebar,
            {
              width: layout.navigationRailWidth,
              backgroundColor: palette.surface,
              borderRightColor: palette.borderMuted,
              paddingTop: Math.max(insets.top, space.lg),
              paddingBottom: Math.max(insets.bottom, space.lg),
            },
          ]}>
          <AppPressable
            accessibilityRole="button"
            accessibilityLabel="Ir para o início"
            onPress={() => navigate('/') }
            style={() => styles.brand}>
            <View style={[styles.logo, { backgroundColor: palette.actionPrimary }]}>
              <MusicNotesIcon size={22} color={palette.actionPrimaryText} weight="regular" />
            </View>
            <View style={styles.brandCopy}>
              <AppText variant="label">{APP_NAME}</AppText>
              <AppText variant="small" color={palette.textMuted}>{BRAND_NAME}</AppText>
            </View>
          </AppPressable>
          <View style={styles.navList}>
            {NAV_ITEMS.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <AppPressable
                  key={item.href}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => navigate(item.href)}
                  style={({ pressed }) => [
                    styles.navItem,
                    {
                      backgroundColor: active ? palette.surfaceAccent : 'transparent',
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}>
                  <Icon size={19} color={active ? palette.actionPrimary : palette.textMuted} weight="regular" />
                  <AppText variant="bodyStrong" color={active ? palette.actionPrimary : palette.textMuted}>
                    {item.label}
                  </AppText>
                </AppPressable>
              );
            })}
          </View>
          <View style={styles.sidebarFoot}>
            <AppPressable
              testID="home-card-settings"
              accessibilityRole="button"
              accessibilityState={{ selected: pathname.startsWith('/settings') }}
              onPress={() => navigate('/settings')}
              style={({ pressed }) => [
                styles.navItem,
                {
                  backgroundColor: pathname.startsWith('/settings') ? palette.surfaceAccent : 'transparent',
                  opacity: pressed ? 0.78 : 1,
                },
              ]}>
              <GearIcon size={19} color={palette.textMuted} weight="regular" />
              <AppText variant="bodyStrong" color={palette.textMuted}>Configurações</AppText>
            </AppPressable>
            <AppText variant="small" color={palette.textMuted}>Estúdio Musical · 0.1.0</AppText>
          </View>
        </View>
      ) : null}

      <View style={styles.main}>
        {shell ? (
          <View
            style={[
              styles.topbar,
              {
                paddingTop: Math.max(insets.top, space.sm),
                paddingHorizontal: mobile ? space.md : space.xl,
                backgroundColor: palette.background,
                borderBottomColor: desktop ? 'transparent' : palette.borderMuted,
              },
            ]}>
            {mobile ? (
              <AppPressable
                accessibilityRole="button"
                accessibilityLabel="Ir para o início"
                onPress={() => navigate('/')}
                style={() => styles.mobileBrand}>
                <View style={[styles.mobileLogo, { backgroundColor: palette.actionPrimary }]}>
                  <MusicNotesIcon size={19} color={palette.actionPrimaryText} weight="regular" />
                </View>
                <AppText variant="label">{APP_NAME}</AppText>
              </AppPressable>
            ) : (
              <AppText variant="label" color={palette.textMuted}>
                {NAV_ITEMS.find((item) => item.href === pathname)?.label ?? (pathname.startsWith('/settings') ? 'Configurações' : pathname.startsWith('/legal') ? 'Informações' : '')}
              </AppText>
            )}
            <View style={styles.headerActions}>
              <AppPressable
                testID="home-theme-toggle"
                accessibilityRole="button"
                accessibilityLabel={scheme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
                onPress={themeToggle}
                style={({ pressed }) => [
                  styles.headerButton,
                  { backgroundColor: palette.surface, opacity: pressed ? 0.75 : 1 },
                ]}>
                {scheme === 'dark' ? <SunIcon size={19} color={palette.text} weight="regular" /> : <MoonIcon size={19} color={palette.text} weight="regular" />}
              </AppPressable>
              {!desktop ? (
                <AppPressable
                  testID="home-card-settings"
                  accessibilityRole="button"
                  accessibilityLabel="Abrir configurações"
                  onPress={() => navigate('/settings')}
                  style={({ pressed }) => [
                    styles.headerButton,
                    { backgroundColor: palette.surface, opacity: pressed ? 0.75 : 1 },
                  ]}>
                  <GearIcon size={19} color={palette.text} weight="regular" />
                </AppPressable>
              ) : null}
            </View>
          </View>
        ) : null}
        {content}
        {mobile ? (
          <View
            style={[
              styles.bottomNav,
              {
                paddingBottom: Math.max(insets.bottom, space.xs),
                backgroundColor: palette.surface,
                borderTopColor: palette.borderMuted,
              },
            ]}>
            {NAV_ITEMS.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <AppPressable
                  key={item.href}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => navigate(item.href)}
                  style={({ pressed }) => [styles.bottomItem, { opacity: pressed ? 0.72 : 1 }]}>
                  <Icon size={19} color={active ? palette.actionPrimary : palette.textMuted} weight="regular" />
                  <AppText variant="small" color={active ? palette.actionPrimary : palette.textMuted} numberOfLines={1}>
                    {item.label}
                  </AppText>
                </AppPressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row' },
  sidebar: {
    flexShrink: 0,
    paddingHorizontal: space.md,
    paddingBottom: space.lg,
    borderRightWidth: 1,
    gap: space.xl,
  },
  brand: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.xs },
  logo: { width: 42, height: 42, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  brandCopy: { flex: 1, gap: 0 },
  navList: { gap: space.xxs },
  navItem: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, borderRadius: radius.md },
  sidebarFoot: { marginTop: 'auto', gap: space.md, paddingHorizontal: space.xs },
  main: { flex: 1, minWidth: 0, minHeight: 0 },
  topbar: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  mobileBrand: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: layout.minTouchTarget },
  mobileLogo: { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  headerButton: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  scrollContent: {
    paddingHorizontal: space.xl,
    paddingTop: space.xl,
    alignItems: 'center',
    flexGrow: 1,
  },
  inner: { width: '100%', maxWidth: 960, gap: space.xl },
  wideInner: { alignSelf: 'stretch', maxWidth: '100%' },
  fixedContent: { flex: 1, width: '100%', paddingTop: space.sm, alignItems: 'center', minHeight: 0 },
  fixedInner: { flex: 1, minHeight: 0, alignSelf: 'stretch' },
  bottomNav: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    minHeight: 64,
    paddingTop: space.xs,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  bottomItem: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: 2 },
});
