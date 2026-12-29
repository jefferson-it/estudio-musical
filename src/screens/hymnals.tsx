import React, { useCallback, useEffect, useRef, useState } from 'react';
import { File } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import { BookOpen, ChevronLeft, ChevronRight, FilePlus2, FileText, Minus, Plus, Rows2, Scan } from 'lucide-react-native';
import { Platform, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { getCatalogService, type CatalogManifest } from '@/features/catalog';
import { NativePdfPage } from '@/features/pdf/native-page';
import { loadPdfPageMode, savePdfPageMode, type PdfPageMode } from '@/features/pdf/page-mode';
import { useAppTheme } from '@/features/settings/settings-context';
import { layout, radius, space } from '@/theme/tokens';
import nativeReader from '../../modules/studio-pdf/src/StudioPdfModule';

type ReaderDocument = { uri: string; name: string; pageCount: number | null; deviceReader: boolean };

export function HymnalsScreen() {
  const { palette } = useAppTheme();
  const [document, setDocument] = useState<ReaderDocument | null>(null);
  const [catalog, setCatalog] = useState<CatalogManifest | null>(null);
  const [catalogMessage, setCatalogMessage] = useState('');
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [pageMode, setPageMode] = useState<PdfPageMode>('single');
  const [viewportWidth, setViewportWidth] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const preferencesChanged = useRef(false);
  const preferenceWrites = useRef(Promise.resolve());
  const openVersion = useRef(0);
  const cancelLoad = useCallback(() => { openVersion.current++; }, []);

  useEffect(() => {
    let active = true;
    void loadPdfPageMode().then((mode) => {
      if (active && !preferencesChanged.current) setPageMode(mode);
    }).catch(() => undefined);
    void Promise.resolve().then(() => getCatalogService().fetchManifestResult()).then(({ manifest, offline }) => {
      if (!active) return;
      setCatalog(manifest);
      if (offline) setCatalogMessage('Catálogo offline. PDFs já baixados continuam disponíveis.');
      else if (!manifest.books?.length && !manifest.hymns.some(({ pdf }) => pdf)) {
        setCatalogMessage('Catálogo em preparação. Os hinários serão disponibilizados quando forem autorizados.');
      }
    }).catch(() => {
      if (active) setCatalogMessage('Catálogo indisponível. Você pode abrir um PDF do aparelho.');
    });
    return () => { active = false; cancelLoad(); };
  }, [cancelLoad]);

  useEffect(() => {
    const uri = document?.uri;
    return () => {
      if (Platform.OS === 'web' && uri?.startsWith('blob:')) URL.revokeObjectURL(uri);
    };
  }, [document?.uri]);

  async function openDocument(load: () => Promise<{ uri: string; name: string; demo?: boolean } | null>) {
    const version = ++openVersion.current;
    let uri: string | undefined;
    setPending(true);
    setError(null);
    try {
      const source = await load();
      if (!source) return;
      uri = source.uri;
      let count: number | null = source.demo ? 1 : null;
      let deviceReader = Platform.OS !== 'web' && !nativeReader;
      if (nativeReader) {
        try { count = await nativeReader.pageCount(uri); }
        catch { deviceReader = true; }
        if (count === 0) throw new Error('O documento não contém páginas.');
      }
      if (openVersion.current !== version) return;
      setDocument({ uri, name: source.name, pageCount: count, deviceReader });
      uri = undefined;
      setPage(1);
      setZoom(100);
    } catch {
      if (openVersion.current === version) setError('Não foi possível abrir este PDF. Verifique o arquivo ou a conexão.');
    } finally {
      if (Platform.OS === 'web' && uri?.startsWith('blob:')) URL.revokeObjectURL(uri);
      if (openVersion.current === version) setPending(false);
    }
  }

  const openLocal = () => void openDocument(async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, multiple: false });
    if (result.canceled || !result.assets[0]) return null;
    const asset = result.assets[0];
    const uri = Platform.OS === 'web' && asset.file ? URL.createObjectURL(asset.file) : asset.uri;
    return { uri, name: asset.name };
  });

  const bookOptions = (catalog?.books ?? []).map((book) => ({ id: book.id, title: book.title, type: 'book' as const }));
  const pdfOptions = (catalog?.hymns ?? []).flatMap(({ id, title, pdf }) => pdf ? [{ id, title, type: 'hymn' as const }] : []);
  const step = pageMode === 'double' ? 2 : 1;
  const pageCount = document?.pageCount;
  const visibleSecond = pageMode === 'double' && (pageCount == null || page < pageCount);
  const nextAvailable = pageCount == null ? page < 9999 : page + step <= pageCount;
  const range = visibleSecond ? `${page}–${page + 1}` : String(page);
  const pageWidth = Math.max(120, ((viewportWidth - (visibleSecond ? space.md : 0)) / (visibleSecond ? 2 : 1)) * zoom / 100);

  function setMode(mode: PdfPageMode) {
    preferencesChanged.current = true;
    setPageMode(mode);
    preferenceWrites.current = preferenceWrites.current.catch(() => undefined).then(() => savePdfPageMode(mode));
    void preferenceWrites.current.catch(() => setError('Não foi possível salvar a preferência de páginas.'));
  }

  function measureViewport(event: LayoutChangeEvent) {
    setViewportWidth(event.nativeEvent.layout.width);
  }

  async function openDeviceReader() {
    if (!document) return;
    try {
      const file = new File(document.uri);
      if (!await file.canPreview()) throw new Error('Leitor indisponível');
      await file.preview({ title: document.name });
    } catch {
      setError('O aparelho não conseguiu abrir este documento no leitor PDF.');
    }
  }

  function renderPage(pageNumber: number) {
    if (!document) return null;
    if (Platform.OS !== 'web') {
      return <NativePdfPage key={`${document.uri}:${pageNumber}:${pageWidth}`} uri={document.uri} page={pageNumber} width={pageWidth} />;
    }
    return React.createElement('iframe', {
      key: pageNumber,
      src: `${document.uri.split('#')[0]}#page=${pageNumber}&zoom=${zoom}&toolbar=0`,
      title: `${document.name}, página ${pageNumber}`,
      style: { width: pageWidth, height: '70vh', minHeight: 320, border: 0, background: palette.surface },
    });
  }

  return (
    <Screen testID="hymnals-screen" wide contentStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.title}>
          <BookOpen size={25} color={palette.actionPrimary} />
          <AppText variant="title" accessibilityRole="header">Hinários</AppText>
        </View>
        <AppPressable accessibilityRole="button" testID="hymnals-add-pdf" disabled={pending} onPress={openLocal}
          style={() => [styles.button, { backgroundColor: palette.actionPrimary }]}>
          <FilePlus2 size={18} color={palette.actionPrimaryText} />
          <AppText variant="button" color={palette.actionPrimaryText}>Abrir PDF</AppText>
        </AppPressable>
      </View>

      {pending ? <AppText variant="caption" accessibilityLiveRegion="polite">Abrindo PDF…</AppText> : null}
      {error ? <AppText variant="caption" accessibilityLiveRegion="polite" color={palette.dangerFg}>{error}</AppText> : null}
      {document ? (
        <View style={styles.content}>
          <View style={[styles.toolbar, { backgroundColor: palette.surface }]}>
            <FileText size={20} color={palette.actionPrimary} />
            <AppText variant="label" numberOfLines={1} style={styles.documentTitle}>{document.name}</AppText>
            <AppPressable accessibilityRole="button" onPress={() => setDocument(null)} style={() => styles.button}>
              <AppText variant="button">Fechar PDF</AppText>
            </AppPressable>
          </View>
          {document.deviceReader ? (
            <AppPressable accessibilityRole="button" onPress={() => { void openDeviceReader(); }}
              style={() => [styles.button, { backgroundColor: palette.surface }]}>
              <FileText size={20} color={palette.actionPrimary} />
              <AppText variant="button">Abrir no leitor do aparelho</AppText>
            </AppPressable>
          ) : (
            <>
              <View style={[styles.toolbar, { backgroundColor: palette.surface }]}>
                <View style={styles.controls}>
                  <AppPressable accessibilityRole="button" accessibilityLabel="Páginas anteriores" disabled={page <= 1}
                    onPress={() => setPage(Math.max(1, page - step))} style={() => [styles.icon, page <= 1 && styles.disabled]}>
                    <ChevronLeft size={22} color={palette.text} />
                  </AppPressable>
                  <AppText variant="caption">{pageCount ? `${range} de ${pageCount}` : `Pág. ${range}`}</AppText>
                  <AppPressable accessibilityRole="button" accessibilityLabel="Próximas páginas" disabled={!nextAvailable}
                    onPress={() => setPage(page + step)} style={() => [styles.icon, !nextAvailable && styles.disabled]}>
                    <ChevronRight size={22} color={palette.text} />
                  </AppPressable>
                </View>
                <View style={styles.controls}>
                  <AppPressable accessibilityRole="button" accessibilityLabel="Diminuir zoom" disabled={zoom <= 50}
                    onPress={() => setZoom(zoom - 10)} style={() => [styles.icon, zoom <= 50 && styles.disabled]}>
                    <Minus size={18} color={palette.text} />
                  </AppPressable>
                  <AppText variant="caption">{zoom}%</AppText>
                  <AppPressable accessibilityRole="button" accessibilityLabel="Aumentar zoom" disabled={zoom >= 200}
                    onPress={() => setZoom(zoom + 10)} style={() => [styles.icon, zoom >= 200 && styles.disabled]}>
                    <Plus size={18} color={palette.text} />
                  </AppPressable>
                </View>
                <View style={styles.controls}>
                  <AppPressable accessibilityRole="button" accessibilityLabel="Uma página" accessibilityState={{ selected: pageMode === 'single' }}
                    onPress={() => setMode('single')} style={() => [styles.icon, { backgroundColor: pageMode === 'single' ? palette.surfaceAccent : palette.surface }]}>
                    <Scan size={18} color={palette.text} />
                  </AppPressable>
                  <AppPressable accessibilityRole="button" accessibilityLabel="Duas páginas" accessibilityState={{ selected: pageMode === 'double' }}
                    onPress={() => setMode('double')} style={() => [styles.icon, { backgroundColor: pageMode === 'double' ? palette.surfaceAccent : palette.surface }]}>
                    <Rows2 size={18} color={palette.text} />
                  </AppPressable>
                </View>
              </View>
              <View onLayout={measureViewport} style={[styles.canvas, { backgroundColor: palette.surfaceMuted }]}>
                <ScrollView horizontal contentContainerStyle={styles.pages}>
                  {viewportWidth > 0 ? renderPage(page) : null}
                  {viewportWidth > 0 && visibleSecond ? renderPage(page + 1) : null}
                </ScrollView>
              </View>
            </>
          )}
        </View>
      ) : (
        <View style={styles.content}>
          {catalogMessage ? <AppText variant="caption" color={palette.textMuted}>{catalogMessage}</AppText> : null}
          <View style={styles.books}>
            {Platform.OS === 'web' ? (
              <AppPressable accessibilityRole="button" disabled={pending}
                onPress={() => { void openDocument(async () => ({ uri: '/studio-music-pdf-example.pdf', name: 'Documento demonstrativo', demo: true })); }}
                style={() => [styles.book, { backgroundColor: palette.surface }]}>
                <BookOpen size={27} color={palette.actionPrimary} />
                <AppText variant="label" numberOfLines={1}>Documento demonstrativo</AppText>
              </AppPressable>
            ) : null}
            {[...bookOptions, ...pdfOptions].map(({ id, title, type }) => (
              <AppPressable key={`${type}:${id}`} accessibilityRole="button" accessibilityLabel={title} disabled={pending}
                onPress={() => { void openDocument(async () => {
                  if (!catalog) return null;
                  const service = getCatalogService();
                  const uri = await (type === 'book' ? service.downloadBookPdf(catalog, id) : service.downloadHymnPdf(catalog, id));
                  return { uri, name: title };
                }); }}
                style={() => [styles.book, { backgroundColor: palette.surface }]}>
                <BookOpen size={27} color={palette.actionPrimary} />
                <AppText variant="label" numberOfLines={1}>{title}</AppText>
              </AppPressable>
            ))}
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.md },
  header: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.sm },
  title: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  button: { minHeight: layout.minTouchTarget, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start',
    gap: space.xs, paddingHorizontal: space.md, borderRadius: radius.button },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm, padding: space.xs, borderRadius: radius.md },
  documentTitle: { flex: 1, minWidth: 100 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  icon: { width: layout.minTouchTarget, height: layout.minTouchTarget, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm },
  disabled: { opacity: 0.4 },
  canvas: { borderRadius: radius.md, overflow: 'hidden', minHeight: 240 },
  pages: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  books: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  book: { minWidth: 135, maxWidth: '100%', minHeight: 110, justifyContent: 'center', gap: space.sm,
    padding: space.md, borderRadius: radius.lg },
});
