import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { File } from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import { BookOpen, ChevronLeft, ChevronRight, FilePlus2, FileText, Minus, Pause, Play, Plus, Rows2, Scan } from 'lucide-react-native';
import { Alert, FlatList, Platform, ScrollView, StyleSheet, TextInput, View, type LayoutChangeEvent } from 'react-native';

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

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function HymnalsScreen() {
  const { palette } = useAppTheme();
  const router = useRouter();
  const [document, setDocument] = useState<ReaderDocument | null>(null);
  const [catalog, setCatalog] = useState<CatalogManifest | null>(null);
  const [selectedHymnalId, setSelectedHymnalId] = useState('la');
  const [query, setQuery] = useState('');
  const [catalogMessage, setCatalogMessage] = useState('');
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [pageMode, setPageMode] = useState<PdfPageMode>('single');
  const [slideshow, setSlideshow] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [pending, setPending] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<{ bytesWritten: number; totalBytes: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const preferencesChanged = useRef(false);
  const preferenceWrites = useRef(Promise.resolve());
  const openVersion = useRef(0);
  const downloadController = useRef<AbortController | null>(null);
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

  async function openDocument(load: (options: {
    signal: AbortSignal;
    onProgress: (bytesWritten: number, totalBytes: number) => void;
  }) => Promise<{ uri: string; name: string; demo?: boolean } | null>) {
    const version = ++openVersion.current;
    const controller = new AbortController();
    downloadController.current?.abort();
    downloadController.current = controller;
    let uri: string | undefined;
    setPending(true);
    setDownloadProgress(null);
    setError(null);
    try {
      const source = await load({
        signal: controller.signal,
        onProgress: (bytesWritten, totalBytes) => setDownloadProgress({ bytesWritten, totalBytes }),
      });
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
      setSlideshow(false);
      setPage(1);
      setZoom(100);
    } catch {
      if (openVersion.current === version && !controller.signal.aborted) setError('Não foi possível abrir este PDF. Verifique o arquivo ou a conexão.');
    } finally {
      if (Platform.OS === 'web' && uri?.startsWith('blob:')) URL.revokeObjectURL(uri);
      if (openVersion.current === version) {
        setPending(false);
        setDownloadProgress(null);
        downloadController.current = null;
      }
    }
  }

  const cancelDocumentLoad = () => {
    openVersion.current++;
    downloadController.current?.abort();
    downloadController.current = null;
    setPending(false);
    setDownloadProgress(null);
  };

  const openLocal = () => void openDocument(async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true, multiple: false });
    if (result.canceled || !result.assets[0]) return null;
    const asset = result.assets[0];
    const uri = Platform.OS === 'web' && asset.file ? URL.createObjectURL(asset.file) : asset.uri;
    return { uri, name: asset.name };
  });

  const hymnals = useMemo(() => {
    const order: Record<string, number> = { do: 0, sib: 1, sol: 2, re: 3, 'mib-2s': 4, fa: 5, la: 6 };
    return [...(catalog?.hymnals ?? [])].sort((a, b) => (order[a.id] ?? 99) - (order[b.id] ?? 99));
  }, [catalog]);
  const selectedHymnal = hymnals.find((item) => item.id === selectedHymnalId) ?? hymnals[0];
  const indexedPieces = useMemo(() => (catalog?.hymns ?? []).map((item) => {
    const kind = item.kind === 'chorus' ? 'coro' : 'hino';
    return {
      item,
      normalized: `${item.number ?? ''} ${kind} ${item.title} ${item.id}`
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(),
    };
  }).sort((a, b) => {
    const kindOrder = (a.item.kind === 'chorus' ? 1 : 0) - (b.item.kind === 'chorus' ? 1 : 0);
    if (kindOrder) return kindOrder;
    return (a.item.number ?? Number.MAX_SAFE_INTEGER) - (b.item.number ?? Number.MAX_SAFE_INTEGER)
      || a.item.id.localeCompare(b.item.id, 'pt-BR', { numeric: true });
  }), [catalog]);
  const indexedByHymnal = useMemo(() => {
    const byHymnal = new Map<string, typeof indexedPieces>();
    for (const entry of indexedPieces) {
      const id = entry.item.hymnalId ?? '';
      const entries = byHymnal.get(id) ?? [];
      entries.push(entry);
      byHymnal.set(id, entries);
    }
    return byHymnal;
  }, [indexedPieces]);
  const catalogPieces = useMemo(() => {
    const term = query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    return (selectedHymnal ? indexedByHymnal.get(selectedHymnal.id) ?? [] : [])
      .filter(({ normalized }) => normalized.includes(term))
      .map(({ item }) => item);
  }, [indexedByHymnal, query, selectedHymnal]);
  const step = pageMode === 'double' ? 2 : 1;
  const pageCount = document?.pageCount;
  const visibleSecond = pageMode === 'double' && (pageCount == null || page < pageCount);
  const nextAvailable = pageCount == null ? page < 9999 : page + step <= pageCount;
  const slideshowCanAdvance = pageCount == null || page + step <= pageCount;
  const slideshowPlaying = slideshow && slideshowCanAdvance;
  const range = visibleSecond ? `${page}–${page + 1}` : String(page);
  const pageWidth = Math.max(120, ((viewportWidth - (visibleSecond ? space.md : 0)) / (visibleSecond ? 2 : 1)) * zoom / 100);

  useEffect(() => {
    if (!slideshowPlaying || !document) return;
    const timer = setTimeout(() => setPage((current) => current + step), 3500);
    return () => clearTimeout(timer);
  }, [document, page, slideshowPlaying, step]);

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
    <Screen testID="hymnals-screen" wide scroll={document !== null} contentStyle={[styles.content, document === null && styles.catalogContent]}>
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

      {pending ? <View style={styles.downloadStatus}>
        <AppText variant="caption" accessibilityLiveRegion="polite">
          {downloadProgress && downloadProgress.totalBytes > 0
            ? `Baixando PDF · ${Math.min(100, Math.round(downloadProgress.bytesWritten / downloadProgress.totalBytes * 100))}% (${formatBytes(downloadProgress.bytesWritten)} / ${formatBytes(downloadProgress.totalBytes)})`
            : 'Abrindo PDF…'}
        </AppText>
        <AppPressable accessibilityRole="button" onPress={cancelDocumentLoad} style={() => styles.cancelDownload}>
          <AppText variant="caption">Cancelar</AppText>
        </AppPressable>
      </View> : null}
      {error ? <AppText variant="caption" accessibilityLiveRegion="polite" color={palette.dangerFg}>{error}</AppText> : null}
      {document ? (
        <View style={styles.content}>
          <View style={[styles.toolbar, { backgroundColor: palette.surface }]}>
            <FileText size={20} color={palette.actionPrimary} />
            <AppText variant="label" numberOfLines={1} style={styles.documentTitle}>{document.name}</AppText>
            <AppPressable accessibilityRole="button" onPress={() => { setSlideshow(false); setDocument(null); }} style={() => styles.button}>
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
                  <AppPressable accessibilityRole="button" accessibilityLabel={slideshowPlaying ? 'Pausar apresentação' : 'Iniciar apresentação'}
                    accessibilityState={{ checked: slideshowPlaying }} disabled={pageCount != null && pageCount <= step}
                    onPress={() => {
                      if (slideshowPlaying) setSlideshow(false);
                      else {
                        if (!slideshowCanAdvance) setPage(1);
                        setSlideshow(true);
                      }
                    }}
                    style={() => [styles.icon, { backgroundColor: slideshowPlaying ? palette.surfaceAccent : palette.surface }, pageCount != null && pageCount <= step && styles.disabled]}>
                    {slideshowPlaying ? <Pause size={18} color={palette.text} /> : <Play size={18} color={palette.text} />}
                  </AppPressable>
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
          {catalog?.books?.length ? <>
            <AppText variant="bodyStrong">Hinários completos</AppText>
            <View style={styles.books}>
              {catalog.books.map((book) => (
                <AppPressable key={book.id} accessibilityRole="button" accessibilityLabel={`Abrir ${book.title}`} disabled={pending}
                  onPress={() => Alert.alert(
                    'Baixar hinário completo',
                    `${book.title}\nTamanho: ${formatBytes(book.pdf.sizeBytes)}. O download começa somente após confirmar.`,
                    [
                      { text: 'Cancelar', style: 'cancel' },
                      { text: 'Baixar e abrir', onPress: () => { void openDocument(async ({ signal, onProgress }) => {
                        if (!catalog) return null;
                        const uri = await getCatalogService().downloadBookPdf(catalog, book.id, {
                          signal,
                          onProgress: ({ bytesWritten, totalBytes }) => onProgress(bytesWritten, totalBytes),
                        });
                        return { uri, name: book.title };
                      }); } },
                    ],
                  )}
                  style={() => [styles.book, { backgroundColor: palette.surface, borderColor: palette.borderMuted }]}>
                  <BookOpen size={27} color={palette.actionPrimary} />
                  <AppText variant="label" numberOfLines={2}>{book.title}</AppText>
                  <AppText variant="small" color={palette.textMuted}>{book.pageCount ? `${book.pageCount} páginas · ` : ''}PDF · {formatBytes(book.pdf.sizeBytes)}</AppText>
                </AppPressable>
              ))}
            </View>
          </> : null}
          {hymnals.length ? <>
            <AppText variant="bodyStrong">Escolha a edição do hinário</AppText>
            <View style={styles.editions}>
              {hymnals.map((edition) => {
                const selected = selectedHymnal?.id === edition.id;
                return <AppPressable key={edition.id} accessibilityRole="radio" accessibilityState={{ checked: selected }}
                  onPress={() => { setSelectedHymnalId(edition.id); setQuery(''); }}
                  style={() => [styles.edition, { borderColor: selected ? palette.actionPrimary : palette.borderMuted,
                    backgroundColor: selected ? palette.surfaceAccent : palette.surface }]}>
                  <AppText variant="caption" color={selected ? palette.actionPrimary : palette.text}>{edition.title}</AppText>
                  <AppText variant="small" color={palette.textMuted}>{edition.tonality} · {edition.hymnCount} hinos · {edition.chorusCount} coros</AppText>
                </AppPressable>;
              })}
            </View>
            <View style={styles.piecesHeader}>
              <AppText variant="bodyStrong">Hinos e coros</AppText>
              <AppText variant="caption" color={palette.textMuted}>{catalogPieces.length} encontrados</AppText>
            </View>
            <View style={styles.searchRow}>
              <AppText variant="caption" color={palette.textMuted}>Busca por número ou título</AppText>
            </View>
            <View style={[styles.searchBox, { backgroundColor: palette.surface, borderColor: palette.borderMuted }]}>
              <BookOpen size={18} color={palette.textMuted}/>
              <TextInput value={query} onChangeText={setQuery} placeholder="Ex.: 12 ou Cristo, meu Mestre"
                placeholderTextColor={palette.textMuted} accessibilityLabel="Buscar hino ou coro" style={[styles.searchInput, { color: palette.text }]}/>
            </View>
            <FlatList
              style={styles.pieces}
              data={catalogPieces}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              initialNumToRender={12}
              maxToRenderPerBatch={12}
              windowSize={7}
              removeClippedSubviews={Platform.OS !== 'web'}
              contentContainerStyle={styles.pieceList}
              renderItem={({ item }) => (
                <View key={item.id} style={[styles.piece, { backgroundColor: palette.surface, borderColor: palette.borderMuted }]}>
                  <View style={styles.pieceText}>
                    <AppText variant="caption" color={palette.textMuted}>
                      {item.kind === 'chorus' ? 'Coro' : 'Hino'} {item.number ?? ''}
                    </AppText>
                    <AppText variant="bodyStrong">{item.title}</AppText>
                  </View>
                  <View style={styles.pieceActions}>
                    <AppPressable accessibilityRole="button" disabled={pending}
                      onPress={() => router.push({ pathname: '/studio', params: { source: 'catalog', hymnalId: selectedHymnal?.id ?? '', hymnId: item.id } })}
                      style={() => [styles.pieceButton, { backgroundColor: palette.actionPrimary, opacity: pending ? 0.45 : 1 }]}>
                      <AppText variant="caption" color={palette.actionPrimaryText}>Partitura</AppText>
                    </AppPressable>
                    {item.pdf ? <AppPressable accessibilityRole="button" disabled={pending}
                      accessibilityLabel={`Baixar PDF de ${item.title}, ${formatBytes(item.pdf.sizeBytes)}`}
                      onPress={() => Alert.alert(
                        'Baixar PDF',
                        `${item.title}\nTamanho: ${formatBytes(item.pdf!.sizeBytes)}. O PDF será baixado agora.`,
                        [
                          { text: 'Cancelar', style: 'cancel' },
                          { text: 'Baixar e abrir', onPress: () => router.push({
                            pathname: '/studio',
                            params: { source: 'catalog', hymnalId: selectedHymnal?.id ?? '', hymnId: item.id, openPdf: '1' },
                          }) },
                        ],
                      )}
                      style={() => [styles.pieceButton, { borderColor: palette.borderMuted, borderWidth: 1, opacity: pending ? 0.45 : 1 }]}>
                      <AppText variant="caption">PDF · {formatBytes(item.pdf.sizeBytes)}</AppText>
                    </AppPressable> : null}
                  </View>
                </View>
              )}
              ListEmptyComponent={<AppText variant="caption" color={palette.textMuted}>Nenhum hino ou coro encontrado nesta busca.</AppText>}
            />
          </> : null}
          {Platform.OS === 'web' ? <AppPressable accessibilityRole="button" disabled={pending}
            onPress={() => { void openDocument(async () => ({ uri: '/studio-music-pdf-example.pdf', name: 'Documento demonstrativo', demo: true })); }}
            style={() => [styles.book, { backgroundColor: palette.surface, borderColor: palette.borderMuted }]}>
            <BookOpen size={27} color={palette.actionPrimary}/>
            <AppText variant="label" numberOfLines={1}>Documento demonstrativo</AppText>
          </AppPressable> : null}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.md },
  catalogContent: { flex: 1, minHeight: 0 },
  downloadStatus: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  cancelDownload: { minHeight: layout.minTouchTarget, justifyContent: 'center', paddingHorizontal: space.sm },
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
  book: { minWidth: 180, maxWidth: 270, minHeight: 110, justifyContent: 'center', gap: space.sm,
    padding: space.md, borderRadius: radius.lg, borderWidth: 1 },
  editions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  edition: { minHeight: 48, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space.sm, paddingVertical: space.xs, gap: 2 },
  piecesHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  searchRow: { gap: space.xxs },
  searchBox: { minHeight: 46, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  searchInput: { flex: 1, minHeight: 42, fontSize: 15 },
  pieces: { flex: 1, minHeight: 180 },
  pieceList: { gap: space.xs, paddingBottom: space.md },
  piece: { borderWidth: 1, borderRadius: radius.md, padding: space.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  pieceText: { flex: 1, minWidth: 0, gap: 2 },
  pieceActions: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  pieceButton: { minHeight: 40, minWidth: 64, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm, borderRadius: radius.sm },
});
