import { createElement, useEffect, useState } from 'react';
import { CaretLeftIcon, CaretRightIcon, FilePdfIcon } from 'phosphor-react-native';
import { File } from 'expo-file-system';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { NativePdfPage } from '@/features/pdf/native-page';
import { useAppTheme } from '@/features/settings/settings-context';
import { radius, space } from '@/theme/tokens';
import nativeReader from '../../../modules/studio-pdf/src/StudioPdfModule';

const MAX_RASTER_WIDTH = 1800;

export function StudioPdfPreview({ uri, name, width, zoom, pageMode }: { uri: string; name: string; width: number; zoom: number; pageMode: 'single' | 'double' }) {
  const { palette } = useAppTheme();
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [readerUnavailable, setReaderUnavailable] = useState(!nativeReader);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web' || !nativeReader) return;
    let active = true;
    void nativeReader.pageCount(uri).then((count) => {
      if (!active) return;
      if (count > 0) setPageCount(count);
      else {
        setReaderUnavailable(true);
        setError('O PDF não contém páginas.');
      }
    }, () => {
      if (active) setReaderUnavailable(true);
    });
    return () => { active = false; };
  }, [uri]);

  if (Platform.OS === 'web') {
    return createElement('iframe', {
      src: uri,
      title: name,
      'data-testid': 'studio-pdf-preview',
      style: { width: '100%', height: '100%', border: 0, background: palette.surface },
    });
  }
  if (readerUnavailable) {
    const openExternal = async () => {
      try {
        const file = new File(uri);
        if (!(await file.canPreview())) throw new Error('Não há um leitor PDF disponível para este documento.');
        await file.preview({ title: name });
        setError(null);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Não foi possível abrir o leitor PDF.');
      }
    };
    return <View testID="studio-pdf-preview" style={styles.center}>
      <FilePdfIcon size={28} color={palette.actionPrimary} weight="regular"/>
      <AppPressable accessibilityRole="button" onPress={() => { void openExternal(); }} style={() => styles.button}>
        <AppText variant="button">Abrir no leitor do aparelho</AppText>
      </AppPressable>
      {error ? <AppText variant="caption" color={palette.error}>{error}</AppText> : null}
    </View>;
  }

  if (pageCount === null || width === 0) {
    return <View testID="studio-pdf-preview" style={styles.center}><ActivityIndicator color={palette.actionPrimary}/></View>;
  }

  const spread = pageMode === 'double' ? 2 : 1;
  const first = Math.floor((page - 1) / spread) * spread + 1;
  const last = Math.min(first + spread - 1, pageCount);
  const rasterWidth = Math.round(Math.min(MAX_RASTER_WIDTH, Math.max(160, (width - space.xs * (spread - 1)) / spread) * zoom));
  return <View testID="studio-pdf-preview" style={styles.reader}>
    <View style={styles.toolbar}>
      <AppPressable accessibilityRole="button" accessibilityLabel="Página anterior do PDF" disabled={first === 1}
        onPress={() => setPage(Math.max(1, first - spread))}
        style={({ pressed }) => [styles.button, { backgroundColor: palette.surfaceMuted, opacity: first === 1 || pressed ? 0.5 : 1 }]}>
        <CaretLeftIcon size={20} color={palette.text} weight="regular"/>
      </AppPressable>
      <AppText variant="caption">{first === last ? first : `${first}–${last}`}/{pageCount}</AppText>
      <AppPressable accessibilityRole="button" accessibilityLabel="Próxima página do PDF" disabled={last === pageCount}
        onPress={() => setPage(Math.min(pageCount, first + spread))}
        style={({ pressed }) => [styles.button, { backgroundColor: palette.surfaceMuted, opacity: last === pageCount || pressed ? 0.5 : 1 }]}>
        <CaretRightIcon size={20} color={palette.text} weight="regular"/>
      </AppPressable>
    </View>
    <ScrollView key={first} style={styles.viewport} nestedScrollEnabled>
      <ScrollView horizontal nestedScrollEnabled contentContainerStyle={styles.pages}>
        {Array.from({ length: last - first + 1 }, (_, index) => {
          const number = first + index;
          return <NativePdfPage key={`${number}:${rasterWidth}`} uri={uri} page={number} width={rasterWidth}/>;
        })}
      </ScrollView>
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  reader: { flex: 1, minHeight: 0 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, paddingBottom: space.xs },
  button: { minWidth: 44, minHeight: 44, paddingHorizontal: space.sm, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.xs, padding: space.xs },
  viewport: { flex: 1, minHeight: 0 },
  pages: { flexGrow: 1, alignItems: 'flex-start', justifyContent: 'center', gap: space.xs },
});
