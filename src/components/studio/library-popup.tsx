import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpenIcon,
  CloudArrowDownIcon,
  FilePdfIcon,
  FilePlusIcon,
  MagnifyingGlassIcon,
  MusicNotesIcon,
  XIcon,
} from 'phosphor-react-native';
import { FlatList, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { StudioPopup } from '@/components/studio/studio-popups';
import type { CatalogBook, CatalogHymn, CatalogHymnal, CatalogManifest } from '@/features/catalog';
import { useAppTheme } from '@/features/settings/settings-context';
import type { ShelfEntry } from '@/features/studio/shelf-storage';
import { borderWidth, radius, space } from '@/theme/tokens';

type Props = {
  visible: boolean;
  onClose: () => void;
  onAddFile: () => void;
  onOpenExample: () => void;
  onOpenDemoPdf?: () => void;
  onSelect: (item: ShelfEntry) => void;
  items: ShelfEntry[];
  error: string | null;
  opening: boolean;
  catalog: CatalogManifest | null;
  catalogLoading: boolean;
  catalogOffline: boolean;
  catalogError: string | null;
  onRefresh: () => void;
  onOpenCatalogScore: (id: string, title: string) => void;
  onOpenCatalogPdf: (id: string, title: string, book: boolean) => void;
  selectedHymnId?: string | null;
};

type Section = 'catalog' | 'shelf' | 'books';

const TONES = [
  { id: 'do', label: 'Dó' },
  { id: 'sib', label: 'Sib' },
  { id: 'sol', label: 'Sol' },
  { id: 're', label: 'Ré' },
  { id: 'mib-2s', label: 'Mib' },
  { id: 'fa', label: 'Fá' },
  { id: 'la', label: 'Lá' },
] as const;

const EDITION_ORDER: Record<string, number> = {
  do: 0, sib: 1, sol: 2, re: 3, 'mib-2s': 4, mib: 4, fa: 5, la: 6,
};
const ROW_HEIGHT = 64;

function searchable(text: string) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function comparePieces(a: CatalogHymn, b: CatalogHymn) {
  const kindOrder = (a.kind === 'chorus' ? 1 : 0) - (b.kind === 'chorus' ? 1 : 0);
  if (kindOrder !== 0) return kindOrder;
  const numberOrder = (a.number ?? Number.MAX_SAFE_INTEGER) - (b.number ?? Number.MAX_SAFE_INTEGER);
  return numberOrder || a.id.localeCompare(b.id, 'pt-BR', { numeric: true });
}

export function LibraryPopup({
  visible, onClose, onAddFile, onOpenExample, onOpenDemoPdf, onSelect, items, error, opening,
  catalog, catalogLoading, catalogOffline, catalogError, onRefresh, onOpenCatalogScore, onOpenCatalogPdf,
  selectedHymnId,
}: Props) {
  const { palette } = useAppTheme();
  const [query, setQuery] = useState('');
  const [section, setSection] = useState<Section>('catalog');
  const [selectedHymnalId, setSelectedHymnalId] = useState('la');
  const listRef = useRef<FlatList<CatalogHymn>>(null);

  const catalogBooks = useMemo(() => [...(catalog?.books ?? [])].sort((a, b) => {
    const order: Record<string, number> = {
      'hinario-5-do': 0, 'hinario-5-sib': 1, 'hinario-5-sol': 2, 'hinario-5-re': 3,
      'hinario-5-mib-2s': 4, 'hinario-5-fa': 5, 'hinario-la-525': 6, 'hinario-do-maestro-517': 7,
    };
    return (order[a.id] ?? 99) - (order[b.id] ?? 99) || a.title.localeCompare(b.title, 'pt-BR');
  }), [catalog]);

  const hymnals = useMemo(() => [...(catalog?.hymnals ?? [])].sort((a, b) =>
    (EDITION_ORDER[a.id] ?? 99) - (EDITION_ORDER[b.id] ?? 99) || a.title.localeCompare(b.title, 'pt-BR'),
  ), [catalog]);

  const selectedHymnal = hymnals.find((item) => item.id === selectedHymnalId) ?? hymnals[0];

  useEffect(() => {
    if (!hymnals.length || hymnals.some((item) => item.id === selectedHymnalId)) return;
    setSelectedHymnalId(hymnals[0].id);
  }, [hymnals, selectedHymnalId]);

  const filtered = useMemo(() => {
    if (!selectedHymnal) return [];
    const editionItems = (catalog?.hymns ?? [])
      .filter((item) => item.hymnalId === selectedHymnal.id)
      .sort(comparePieces);
    const term = searchable(query);
    if (!term) return editionItems;

    const numericQuery = /^\d+$/.test(term) ? Number(term) : null;
    if (numericQuery !== null) {
      const exact = editionItems.find((item) => item.number === numericQuery);
      return exact ? [exact] : [];
    }

    return editionItems.filter((item) =>
      searchable(String(item.number ?? '') + ' ' + (item.kind === 'chorus' ? 'coro' : 'hino') + ' ' + item.title + ' ' + item.id).includes(term),
    );
  }, [catalog, query, selectedHymnal]);

  const exactNumberMatch = useMemo(() => {
    const term = query.trim();
    if (!/^\d+$/.test(term)) return null;
    return filtered.length === 1 && filtered[0]?.number === Number(term) ? filtered[0].id : null;
  }, [filtered, query]);

  useEffect(() => {
    if (!exactNumberMatch) return;
    const frame = requestAnimationFrame(() => {
      listRef.current?.scrollToIndex({ index: 0, animated: true, viewPosition: 0.35 });
    });
    return () => cancelAnimationFrame(frame);
  }, [exactNumberMatch]);

  const filteredShelf = useMemo(() => {
    const term = searchable(query);
    return term ? items.filter((item) => searchable(item.name + ' ' + item.kind).includes(term)) : items;
  }, [items, query]);

  const filteredBooks = useMemo(() => {
    const term = searchable(query);
    return term ? catalogBooks.filter((book) => searchable(book.title + ' ' + (book.tonality ?? '')).includes(term)) : catalogBooks;
  }, [catalogBooks, query]);

  const chooseSection = (next: Section) => {
    setSection(next);
    setQuery('');
  };

  const chooseTone = (edition: CatalogHymnal) => {
    setSelectedHymnalId(edition.id);
    setQuery('');
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  };

  const renderCatalogRow = ({ item }: { item: CatalogHymn }) => (
    <CatalogRow
      item={item}
      active={item.id === selectedHymnId || item.id === exactNumberMatch}
      disabled={opening}
      onPress={() => onOpenCatalogScore(item.id, item.title)}
    />
  );

  return (
    <StudioPopup visible={visible} title="Estante de partituras" onClose={onClose} wide bodyScrollable={false} fillHeight>
      <View style={styles.libraryBody}>
        <View style={[styles.searchBox, { backgroundColor: palette.surfaceMuted, borderColor: palette.borderMuted }]}>
          <MagnifyingGlassIcon size={20} color={palette.textMuted} weight="regular" />
          <TextInput
            testID="library-search"
            accessibilityLabel="Buscar hino, partitura ou hinário"
            placeholder={section === 'catalog' ? 'Buscar por número ou título' : section === 'shelf' ? 'Buscar na minha estante' : 'Buscar hinário completo'}
            placeholderTextColor={palette.textMuted}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            autoCorrect={false}
            style={[styles.search, { color: palette.text }]}
          />
          {query ? (
            <AppPressable testID="library-search-clear" accessibilityRole="button" accessibilityLabel="Limpar busca"
              onPress={() => setQuery('')} style={({ pressed, hovered }) => [
                styles.clearSearch,
                { backgroundColor: pressed ? palette.surfaceAccent : hovered ? palette.surface : 'transparent' },
              ]}>
              <XIcon size={17} color={palette.textMuted} weight="regular" />
            </AppPressable>
          ) : null}
        </View>

        <View style={[styles.tabs, { backgroundColor: palette.surfaceMuted }]}>
          <SectionTab testID="library-tab-catalog" label="Catálogo" selected={section === 'catalog'} onPress={() => chooseSection('catalog')} />
          <SectionTab testID="library-tab-shelf" label="Minha estante" selected={section === 'shelf'} onPress={() => chooseSection('shelf')} />
          <SectionTab testID="library-tab-books" label="Hinários completos" selected={section === 'books'} onPress={() => chooseSection('books')} />
        </View>

        {section === 'catalog' ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tonesScroll}
              contentContainerStyle={styles.tones} keyboardShouldPersistTaps="handled">
              {TONES.map((tone) => {
                const edition = hymnals.find((item) => item.id === tone.id || (tone.id === 'mib-2s' && item.id === 'mib'));
                const selected = !!edition && edition.id === selectedHymnal?.id;
                return (
                  <ToneChip key={tone.id} label={tone.label} selected={selected} disabled={!edition}
                    onPress={() => { if (edition) chooseTone(edition); }} />
                );
              })}
            </ScrollView>

            <View style={styles.catalogSummary}>
              <View style={styles.summaryCopy}>
                <AppText variant="label" numberOfLines={1}>{selectedHymnal?.title ?? 'Catálogo de partituras'}</AppText>
                <AppText variant="small" color={palette.textMuted}>
                  {selectedHymnal ? `${selectedHymnal.hymnCount} hinos · ${selectedHymnal.chorusCount} coros` : 'Nenhum hinário disponível.'}
                </AppText>
              </View>
              <View style={styles.summaryStatus}>
                {catalogLoading ? <AppText variant="small" color={palette.textMuted}>Atualizando…</AppText> : null}
                {!catalogLoading && catalogOffline ? <AppText variant="small" color={palette.textMuted}>Disponível offline</AppText> : null}
                {!catalogLoading && !catalog && catalogError ? <AppText variant="small" color={palette.error}>Indisponível</AppText> : null}
              </View>
            </View>

            {catalogError && !catalog ? (
              <View style={styles.emptyState}>
                <CloudArrowDownIcon size={30} color={palette.textMuted} weight="regular" />
                <AppText variant="bodyStrong">Catálogo indisponível</AppText>
                <AppText variant="small" color={palette.textMuted} center>{catalogError}</AppText>
                <QuietButton label="Tentar novamente" onPress={onRefresh} />
              </View>
            ) : (
              <FlatList
                ref={listRef}
                testID="library-catalog-list"
                style={styles.list}
                data={filtered}
                keyExtractor={(item) => item.id}
                renderItem={renderCatalogRow}
                initialNumToRender={18}
                maxToRenderPerBatch={24}
                windowSize={9}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                getItemLayout={(_, index) => ({ length: ROW_HEIGHT, offset: ROW_HEIGHT * index, index })}
                onScrollToIndexFailed={({ index }) => listRef.current?.scrollToOffset({ offset: ROW_HEIGHT * index, animated: true })}
                contentContainerStyle={filtered.length ? styles.listContent : styles.emptyListContent}
                ItemSeparatorComponent={ListDivider}
                ListEmptyComponent={
                  <EmptyState
                    title={query ? 'Nenhum resultado encontrado' : 'Nenhuma partitura neste hinário'}
                    description={query ? 'Revise o número ou o título pesquisado e tente novamente.' : 'Este hinário ainda não possui hinos disponíveis no catálogo.'}
                    actionLabel={query ? 'Limpar busca' : undefined}
                    onAction={query ? () => setQuery('') : undefined}
                  />
                }
                showsVerticalScrollIndicator={false}
              />
            )}
          </>
        ) : null}

        {section === 'shelf' ? (
          <>
            <View style={styles.sectionHeading}>
              <View style={styles.summaryCopy}>
                <AppText variant="label">Suas partituras</AppText>
                <AppText variant="small" color={palette.textMuted}>{filteredShelf.length} arquivos salvos</AppText>
              </View>
              <AppPressable testID="library-add-file" accessibilityRole="button" disabled={opening} onPress={onAddFile}
                style={({ pressed }) => [styles.addButton, { backgroundColor: pressed ? palette.accentSoft : palette.surfaceAccent, opacity: opening ? 0.45 : 1 }]}>
                <FilePlusIcon size={18} color={palette.actionPrimary} weight="regular" />
                <AppText variant="caption" color={palette.actionPrimary}>Adicionar</AppText>
              </AppPressable>
            </View>
            {error ? <AppText accessibilityRole="alert" variant="caption" color={palette.error}>{error}</AppText> : null}
            {opening ? <AppText accessibilityLiveRegion="polite" variant="caption" color={palette.textMuted}>Abrindo documento…</AppText> : null}
            <FlatList
              testID="library-shelf-list"
              style={styles.list}
              data={filteredShelf}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <ShelfRow item={item} disabled={opening} onPress={() => onSelect(item)} />
              )}
              ItemSeparatorComponent={ListDivider}
              contentContainerStyle={filteredShelf.length ? styles.listContent : styles.emptyListContent}
              ListEmptyComponent={
                <EmptyState
                  title={query ? 'Nenhum arquivo encontrado' : 'Sua estante está vazia'}
                  description={query ? 'Experimente outro título ou limpe a busca.' : 'Adicione uma partitura ou abra um exemplo para começar.'}
                  actionLabel={query ? 'Limpar busca' : 'Adicionar arquivo'}
                  onAction={query ? () => setQuery('') : onAddFile}
                />
              }
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            />
            {!filteredShelf.length && !items.length ? (
              <View style={styles.examples}>
                <AppPressable testID="library-example" accessibilityRole="button" disabled={opening} onPress={onOpenExample}
                  style={({ pressed }) => [styles.exampleLink, { opacity: pressed ? 0.7 : 1 }]}>
                  <MusicNotesIcon size={16} color={palette.actionPrimary} weight="regular" />
                  <AppText variant="caption" color={palette.actionPrimary}>Abrir partitura de exemplo</AppText>
                </AppPressable>
                {onOpenDemoPdf ? (
                  <AppPressable testID="library-pdf-example" accessibilityRole="button" disabled={opening} onPress={onOpenDemoPdf}
                    style={({ pressed }) => [styles.exampleLink, { opacity: pressed ? 0.7 : 1 }]}>
                    <FilePdfIcon size={16} color={palette.textMuted} weight="regular" />
                    <AppText variant="caption" color={palette.textMuted}>PDF de demonstração</AppText>
                  </AppPressable>
                ) : null}
              </View>
            ) : null}
          </>
        ) : null}

        {section === 'books' ? (
          <>
            <View style={styles.sectionHeading}>
              <View style={styles.summaryCopy}>
                <AppText variant="label">Hinários completos</AppText>
                <AppText variant="small" color={palette.textMuted}>{filteredBooks.length} disponíveis em PDF</AppText>
              </View>
            </View>
            <FlatList
              testID="library-books-list"
              style={styles.list}
              data={filteredBooks}
              keyExtractor={(item) => item.id}
              renderItem={({ item, index }) => (
                <BookRow item={item} index={index} disabled={opening}
                  onPress={() => onOpenCatalogPdf(item.id, item.title, true)} />
              )}
              ItemSeparatorComponent={ListDivider}
              contentContainerStyle={filteredBooks.length ? styles.listContent : styles.emptyListContent}
              ListEmptyComponent={
                <EmptyState
                  title={query ? 'Nenhum hinário encontrado' : 'Hinários completos indisponíveis'}
                  description={query ? 'Revise a busca ou limpe o campo para ver todos os hinários.' : 'Os PDFs completos ainda não estão disponíveis no catálogo.'}
                  actionLabel={query ? 'Limpar busca' : undefined}
                  onAction={query ? () => setQuery('') : undefined}
                />
              }
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            />
          </>
        ) : null}
      </View>
    </StudioPopup>
  );
}

function ListDivider() {
  const { palette } = useAppTheme();
  return <View style={[styles.divider, { backgroundColor: palette.borderMuted }]} />;
}

function SectionTab({ testID, label, selected, onPress }: { testID: string; label: string; selected: boolean; onPress: () => void }) {
  const { palette } = useAppTheme();
  return (
    <AppPressable testID={testID} accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.tab,
        { backgroundColor: selected ? palette.surface : hovered || pressed ? palette.surfaceAccent : 'transparent' },
        selected ? { boxShadow: `0 1px 3px ${palette.shadow}` } : null,
      ]}>
      <AppText variant="small" numberOfLines={1} style={{ fontSize: 11, fontWeight: '600', textAlign: 'center' }}
        color={selected ? palette.text : palette.textMuted}>{label}</AppText>
    </AppPressable>
  );
}

function ToneChip({ label, selected, disabled, onPress }: { label: string; selected: boolean; disabled: boolean; onPress: () => void }) {
  const { palette } = useAppTheme();
  return (
    <AppPressable accessibilityRole="button" accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.toneChip,
        { borderColor: selected ? palette.actionPrimary : palette.borderMuted,
          backgroundColor: selected ? palette.surfaceAccent : pressed || hovered ? palette.surfaceMuted : 'transparent',
          opacity: disabled ? 0.38 : 1 },
      ]}>
      <AppText variant="caption" color={selected ? palette.actionPrimary : palette.text}>{label}</AppText>
    </AppPressable>
  );
}

function CatalogRow({ item, active, disabled, onPress }: { item: CatalogHymn; active: boolean; disabled: boolean; onPress: () => void }) {
  const { palette } = useAppTheme();
  const kind = item.kind === 'chorus' ? 'Coro' : 'Hino';
  const number = String(item.number ?? '').padStart(item.kind === 'chorus' ? 2 : 3, '0');
  return (
    <AppPressable testID={`library-hymn-${item.id}`} accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
      accessibilityLabel={`Abrir ${kind.toLowerCase()} ${item.number ?? ''}: ${item.title}${item.pdf ? ', PDF disponível' : ''}`}
      disabled={disabled} onPress={onPress}
      style={({ pressed, hovered }) => [
        styles.catalogRow,
        { backgroundColor: active ? palette.surfaceAccent : pressed ? palette.surfaceMuted : hovered ? palette.surfaceMuted : 'transparent' },
        active ? { borderLeftColor: palette.actionPrimary, borderLeftWidth: 3 } : null,
      ]}>
      <AppText variant="small" numberOfLines={1} style={styles.number}>{number}</AppText>
      <View style={styles.rowCopy}>
        <AppText variant="small" color={palette.textMuted}>{kind}</AppText>
        <AppText variant="label" numberOfLines={1}>{item.title}</AppText>
      </View>
      {item.pdf ? <FilePdfIcon size={18} color={active ? palette.actionPrimary : palette.textMuted} weight="regular" /> : <View style={styles.iconPlaceholder} />}
    </AppPressable>
  );
}

function ShelfRow({ item, disabled, onPress }: { item: ShelfEntry; disabled: boolean; onPress: () => void }) {
  const { palette } = useAppTheme();
  const pdf = item.kind === 'pdf';
  return (
    <AppPressable testID="library-book" accessibilityRole="button" accessibilityLabel={`Abrir ${item.name}, ${pdf ? 'PDF' : item.kind.toUpperCase()}`}
      disabled={disabled} onPress={onPress}
      style={({ pressed, hovered }) => [styles.catalogRow, { backgroundColor: pressed || hovered ? palette.surfaceMuted : 'transparent' }]}>
      <View style={styles.fileIcon}><FilePlusIcon size={19} color={palette.textMuted} weight="regular" /></View>
      <View style={styles.rowCopy}>
        <AppText variant="label" numberOfLines={1}>{item.name}</AppText>
        <AppText variant="small" color={palette.textMuted}>{pdf ? 'PDF local' : item.kind.toUpperCase()}</AppText>
      </View>
      {pdf ? <FilePdfIcon size={18} color={palette.textMuted} weight="regular" /> : <MusicNotesIcon size={18} color={palette.textMuted} weight="regular" />}
    </AppPressable>
  );
}

function BookRow({ item, index, disabled, onPress }: { item: CatalogBook; index: number; disabled: boolean; onPress: () => void }) {
  const { palette } = useAppTheme();
  return (
    <AppPressable accessibilityRole="button" accessibilityLabel={`Abrir PDF completo: ${item.title}`}
      disabled={disabled} onPress={onPress}
      style={({ pressed, hovered }) => [styles.catalogRow, { backgroundColor: pressed || hovered ? palette.surfaceMuted : 'transparent' }]}>
      <AppText variant="small" numberOfLines={1} style={styles.number}>{String(index + 1).padStart(2, '0')}</AppText>
      <View style={styles.rowCopy}>
        <AppText variant="label" numberOfLines={1}>{item.title}</AppText>
        <AppText variant="small" color={palette.textMuted}>
          {(item.pageCount ? `${item.pageCount} páginas · ` : '') + (item.tonality ? item.tonality : 'Hinário completo')}
        </AppText>
      </View>
      <FilePdfIcon size={18} color={palette.textMuted} weight="regular" />
    </AppPressable>
  );
}

function EmptyState({ title, description, actionLabel, onAction }: {
  title: string; description: string; actionLabel?: string; onAction?: () => void;
}) {
  const { palette } = useAppTheme();
  return (
    <View style={[styles.emptyState, { backgroundColor: palette.surfaceMuted }]}>
      <BookOpenIcon size={28} color={palette.textMuted} weight="regular" />
      <AppText variant="label" center>{title}</AppText>
      <AppText variant="small" color={palette.textMuted} center>{description}</AppText>
      {actionLabel && onAction ? <QuietButton label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

function QuietButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { palette } = useAppTheme();
  return (
    <AppPressable accessibilityRole="button" onPress={onPress}
      style={({ pressed, hovered }) => [styles.quietButton, {
        backgroundColor: pressed ? palette.surfaceAccent : hovered ? palette.surface : 'transparent',
        borderColor: palette.borderMuted,
      }]}>
      <AppText variant="caption" color={palette.actionPrimary}>{label}</AppText>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  libraryBody: { flex: 1, minHeight: 0, gap: space.md },
  searchBox: {
    minHeight: 52, borderWidth: borderWidth.thin, borderRadius: radius.md, paddingHorizontal: space.md,
    flexDirection: 'row', alignItems: 'center', gap: space.sm,
  },
  search: { flex: 1, minWidth: 0, minHeight: 48, fontSize: 15, fontFamily: 'Manrope_400Regular' },
  clearSearch: { width: 36, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  tabs: { minHeight: 44, flexDirection: 'row', borderRadius: radius.md, padding: space.xxs, gap: 2 },
  tab: { flex: 1, minWidth: 0, minHeight: 36, borderRadius: radius.sm, paddingHorizontal: 3, alignItems: 'center', justifyContent: 'center' },
  tonesScroll: { flexGrow: 0, flexShrink: 0, minHeight: 38 },
  tones: { alignItems: 'center', gap: space.xs, paddingRight: space.xs },
  toneChip: { minHeight: 36, minWidth: 42, paddingHorizontal: space.sm, borderRadius: radius.pill, borderWidth: borderWidth.thin, alignItems: 'center', justifyContent: 'center' },
  catalogSummary: { minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  summaryCopy: { flex: 1, minWidth: 0, gap: 1 },
  summaryStatus: { alignItems: 'flex-end' },
  list: { flex: 1, minHeight: 0 },
  listContent: { paddingBottom: space.md },
  emptyListContent: { flexGrow: 1, justifyContent: 'center', paddingVertical: space.md },
  catalogRow: { minHeight: ROW_HEIGHT, paddingVertical: space.sm, paddingHorizontal: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.md },
  number: { width: 34, fontSize: 11, lineHeight: 16, fontFamily: 'monospace', fontVariant: ['tabular-nums'], color: '#68756D' },
  rowCopy: { flex: 1, minWidth: 0, gap: 1 },
  iconPlaceholder: { width: 18, height: 18 },
  divider: { height: StyleSheet.hairlineWidth },
  sectionHeading: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  addButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, paddingHorizontal: space.md, borderRadius: radius.md },
  fileIcon: { width: 28, alignItems: 'center' },
  emptyState: { alignItems: 'center', justifyContent: 'center', gap: space.sm, padding: space.lg, borderRadius: radius.md, margin: space.xs },
  quietButton: { minHeight: 40, borderWidth: borderWidth.thin, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md },
  examples: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, paddingTop: space.xs },
  exampleLink: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
