import type { PropsWithChildren, ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { XIcon } from 'phosphor-react-native';
import { Animated, Easing, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { useAppTheme } from '@/features/settings/settings-context';
import { borderWidth, radius, space } from '@/theme/tokens';

type PopupProps = PropsWithChildren<{
  visible: boolean;
  title: string;
  onClose: () => void;
  confirmLabel?: string;
  onConfirm?: () => void;
  confirmDisabled?: boolean;
  footer?: ReactNode;
  wide?: boolean;
  bodyScrollable?: boolean;
  fillHeight?: boolean;
}>;

export function StudioPopup({
  visible, title, onClose, onConfirm, confirmLabel, confirmDisabled, footer,
  wide = false, bodyScrollable = true, fillHeight = false, children,
}: PopupProps) {
  const { palette, settings } = useAppTheme();
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!visible) return;
    progress.setValue(settings.reduceMotion ? 1 : 0);
    if (settings.reduceMotion) return;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 280,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, settings.reduceMotion, visible]);

  const close = () => {
    if (settings.reduceMotion) {
      onClose();
      return;
    }
    Animated.timing(progress, {
      toValue: 0,
      duration: 180,
      easing: Easing.bezier(0.4, 0, 1, 1),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onClose();
    });
  };

  const dialogMotion = {
    opacity: progress,
    transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1] }) }],
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={close} statusBarTranslucent>
      <View style={[styles.backdrop, { backgroundColor: palette.overlay }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar janela" onPress={close} style={StyleSheet.absoluteFill} />
        <Animated.View accessibilityViewIsModal style={[
          styles.dialog, wide && styles.dialogWide, fillHeight && styles.dialogFill, dialogMotion,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}>
          <View style={styles.header}>
            <AppText variant="heading" style={styles.title}>{title}</AppText>
            <AppPressable testID="studio-popup-close" accessibilityRole="button" accessibilityLabel="Fechar" onPress={close}
              style={({ pressed, hovered }) => [
                styles.close,
                { backgroundColor: pressed ? palette.surfaceAccent : hovered ? palette.surfaceMuted : 'transparent' },
              ]}>
              <XIcon size={21} color={palette.text} weight="regular" />
            </AppPressable>
          </View>
          {bodyScrollable ? (
            <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled">
              {children}
            </ScrollView>
          ) : (
            <View style={styles.bodyFixed}>{children}</View>
          )}
          {footer ?? (onConfirm ? (
            <AppPressable testID="studio-popup-confirm" accessibilityRole="button" disabled={confirmDisabled} onPress={onConfirm}
              style={({ pressed }) => [styles.confirm, { backgroundColor: palette.actionPrimary, opacity: confirmDisabled ? 0.45 : pressed ? 0.82 : 1 }]}>
              <AppText variant="button" color={palette.actionPrimaryText}>{confirmLabel ?? 'Confirmar'}</AppText>
            </AppPressable>
          ) : null)}
        </Animated.View>
      </View>
    </Modal>
  );
}

export function VoicesPopup({ visible, onClose, voices }: { visible: boolean; onClose: () => void; voices: string[] }) {
  const { palette } = useAppTheme();
  return (
    <StudioPopup visible={visible} title="Vozes e instrumentos" onClose={onClose}>
      {voices.length ? voices.map((voice, index) => <View key={`${voice}-${index}`} style={[styles.infoRow, { borderBottomColor: palette.borderMuted }]}><AppText variant="bodyStrong">{voice}</AppText><AppText variant="caption" color={palette.textMuted}>Voz detectada na partitura</AppText></View>) : <AppText variant="body" color={palette.textMuted}>Carregue uma partitura para identificar as vozes.</AppText>}
      <AppText variant="caption" color={palette.textMuted}>Seleção individual de vozes, oitavas e timbres: em preparação.</AppText>
    </StudioPopup>
  );
}

export function HymnPopup({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { palette } = useAppTheme();
  return (
    <StudioPopup visible={visible} title="Hinário" onClose={onClose}>
      <AppText variant="bodyStrong">Hinário online</AppText>
      <AppText variant="body" color={palette.textMuted}>O catálogo e a busca online ainda não estão configurados. Nenhum hino será inventado ou carregado de uma fonte não autorizada.</AppText>
    </StudioPopup>
  );
}

export function FilesPopup({ visible, onClose, onOpenFile, onLoadExample, fileInfo, error }: {
  visible: boolean; onClose: () => void; onOpenFile: () => void; onLoadExample: () => void; fileInfo: string | null; error: string | null;
}) {
  const { palette } = useAppTheme();
  return (
    <StudioPopup visible={visible} title="Arquivos" onClose={onClose}>
      <AppPressable testID="studio-open-file" accessibilityRole="button" onPress={onOpenFile} style={({ pressed }) => [styles.action, { backgroundColor: palette.surfaceMuted, opacity: pressed ? 0.8 : 1 }]}>
        <AppText variant="button">Abrir MusicXML, MXL ou PDF</AppText>
      </AppPressable>
      <AppPressable testID="studio-load-fixture" accessibilityRole="button" onPress={onLoadExample} style={({ pressed }) => [styles.action, { backgroundColor: palette.surfaceMuted, opacity: pressed ? 0.8 : 1 }]}>
        <AppText variant="button">Carregar partitura de exemplo</AppText>
      </AppPressable>
      {fileInfo ? <AppText variant="caption" color={palette.textMuted}>{fileInfo}</AppText> : null}
      {error ? <AppText variant="caption" color={palette.error}>{error}</AppText> : null}
      <AppText variant="caption" color={palette.textMuted}>PDF abre no visualizador do aparelho; ainda não há leitor de PDF embutido.</AppText>
    </StudioPopup>
  );
}

export function PlaybackPopup({ visible, onClose, repeating, onToggleRepeat, onConfirm }: {
  visible: boolean; onClose: () => void; repeating: boolean; onToggleRepeat: (value: boolean) => void; onConfirm: () => void;
}) {
  const { palette } = useAppTheme();
  return (
    <StudioPopup visible={visible} title="Reprodução" onClose={onClose} onConfirm={onConfirm}>
      <AppText variant="bodyStrong">Motor de reprodução da partitura</AppText>
      <AppText variant="body" color={palette.textMuted}>A timeline musical ainda está em preparação. Tocar, parar e avançar permanecem indisponíveis até o motor real estar pronto.</AppText>
      <AppPressable accessibilityRole="switch" accessibilityState={{ checked: repeating }} onPress={() => onToggleRepeat(!repeating)} style={({ pressed }) => [styles.settingRow, { opacity: pressed ? 0.8 : 1 }]}>
        <AppText variant="body">Repetir hino</AppText>
        <AppText variant="bodyStrong" color={palette.actionPrimary}>{repeating ? 'Ligado' : 'Desligado'}</AppText>
      </AppPressable>
    </StudioPopup>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.lg },
  dialog: { width: '100%', maxWidth: 560, maxHeight: '92%', borderRadius: radius.popup, borderWidth: borderWidth.thick, padding: space.lg, gap: space.md },
  dialogWide: { maxWidth: 980 },
  dialogFill: { height: '92%' },
  title: { flex: 1, minWidth: 0 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  body: { flexShrink: 1, minHeight: 0 },
  bodyContent: { gap: space.md, paddingBottom: space.xs },
  bodyFixed: { flex: 1, minHeight: 0 },
  confirm: { minHeight: 48, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center', padding: space.sm },
  action: { minHeight: 48, borderRadius: radius.button, justifyContent: 'center', paddingHorizontal: space.md },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md, flexWrap: 'wrap', paddingVertical: space.xs },
  infoRow: { paddingVertical: space.sm, borderBottomWidth: StyleSheet.hairlineWidth },
});
