import { useMemo, useState } from 'react';
import { CloudDownload, FilePlus2, FileText, Music2 } from 'lucide-react-native';
import { StyleSheet, TextInput, View } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { StudioPopup } from '@/components/studio/studio-popups';
import type { CatalogManifest } from '@/features/catalog';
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
};

const PER_PAGE = 20;

function searchable(text: string) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function LibraryPopup({ visible, onClose, onAddFile, onOpenExample, onOpenDemoPdf, onSelect, items, error, opening, catalog, catalogLoading, catalogOffline, catalogError, onRefresh, onOpenCatalogScore, onOpenCatalogPdf }: Props) {
  const { palette } = useAppTheme();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const catalogBooks = catalog?.books ?? [];
  const filtered = useMemo(() => {
    const term = searchable(query);
    return (catalog?.hymns ?? []).filter((item) => searchable(`${item.number ?? ''} ${item.title}`).includes(term));
  }, [catalog, query]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageEntries = filtered.slice(currentPage * PER_PAGE, (currentPage + 1) * PER_PAGE);

  return (
    <StudioPopup visible={visible} title="Estante de partituras" onClose={onClose}>
      <AppPressable testID="library-add-file" accessibilityRole="button" disabled={opening} onPress={onAddFile}
        style={({ pressed }) => [styles.addButton, { backgroundColor: palette.actionPrimary, opacity: pressed || opening ? 0.72 : 1 }]}>
        <FilePlus2 size={19} color={palette.actionPrimaryText}/>
        <AppText variant="button" color={palette.actionPrimaryText}>Pôr partitura na estante</AppText>
      </AppPressable>
      {opening ? <AppText accessibilityLiveRegion="polite" variant="caption" color={palette.textMuted}>Abrindo documento…</AppText> : null}
      {error ? <AppText accessibilityRole="alert" variant="caption" color={palette.error}>{error}</AppText> : null}

      <View style={styles.section}>
        <AppText variant="bodyStrong">Minha estante</AppText>
        <View style={styles.books}>
          {items.map((item) => <Book key={item.id} testID="library-book" title={item.name} detail={item.kind === 'pdf' ? 'PDF local' : item.kind.toUpperCase()} pdf={item.kind === 'pdf'} disabled={opening} onPress={() => onSelect(item)}/>)}
          <Book testID="library-example" title="Partitura de exemplo" detail="MusicXML · app" disabled={opening} onPress={onOpenExample}/>
          {onOpenDemoPdf ? <Book testID="library-pdf-example" title="PDF de demonstração" detail="PDF · app" pdf disabled={opening} onPress={onOpenDemoPdf}/> : null}
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <CloudDownload size={18} color={palette.actionPrimary}/>
          <AppText variant="bodyStrong">Catálogo da CDN</AppText>
        </View>
        {catalogLoading ? <AppText variant="caption" color={palette.textMuted}>Carregando catálogo…</AppText> : null}
        {!catalogLoading && !catalog && catalogError ? <>
          <AppText variant="caption" color={palette.textMuted}>Catálogo indisponível. {catalogError}</AppText>
          <CatalogButton label="Tentar novamente" onPress={onRefresh}/>
        </> : null}
        {catalogOffline ? <AppText variant="caption" color={palette.textMuted}>Catálogo em cache. Você pode abrir os documentos já baixados.</AppText> : null}
        {catalog && catalog.hymns.length === 0 && catalogBooks.length === 0 ? <AppText variant="caption" color={palette.textMuted}>Catálogo de partituras e hinários em preparação.</AppText> : null}
        {catalogBooks.length ? <View style={styles.books}>
          {catalogBooks.map((book) => <Book key={book.id} title={book.title} detail="Hinário · PDF" disabled={opening} pdf onPress={() => onOpenCatalogPdf(book.id, book.title, true)}/>)}
        </View> : null}
        {catalog?.hymns.length ? <>
          <TextInput accessibilityLabel="Buscar no catálogo" placeholder="Buscar hino por título ou número" placeholderTextColor={palette.textMuted}
            value={query} onChangeText={(value) => { setQuery(value); setPage(0); }}
            style={[styles.search, { backgroundColor: palette.background, color: palette.text, borderColor: palette.borderMuted }]}/>
          <View style={styles.books}>
            {pageEntries.map((item) => <View key={item.id} style={styles.catalogItem}>
              <Book title={item.title} detail={item.number ? `Hino ${item.number} · MXL` : 'Partitura · MXL'} disabled={opening} onPress={() => onOpenCatalogScore(item.id, item.title)}/>
              {item.pdf ? <CatalogButton label="Ver PDF" disabled={opening} onPress={() => onOpenCatalogPdf(item.id, item.title, false)}/> : null}
            </View>)}
          </View>
          {filtered.length === 0 ? <AppText variant="caption" color={palette.textMuted}>Nenhum hino encontrado.</AppText> : null}
          {pageCount > 1 ? <View style={styles.sectionHeader}>
            <CatalogButton label="Anterior" disabled={currentPage === 0} onPress={() => setPage(currentPage - 1)}/>
            <AppText variant="caption">{currentPage + 1}/{pageCount}</AppText>
            <CatalogButton label="Próxima" disabled={currentPage === pageCount - 1} onPress={() => setPage(currentPage + 1)}/>
          </View> : null}
        </> : null}
      </View>
    </StudioPopup>
  );
}

function Book({ title, detail, pdf, disabled, onPress, testID }: { title: string; detail: string; pdf?: boolean; disabled: boolean; onPress: () => void; testID?: string }) {
  const { palette } = useAppTheme();
  const Icon = pdf ? FileText : Music2;
  return <AppPressable testID={testID} disabled={disabled} accessibilityRole="button" accessibilityLabel={`Abrir ${title}, ${detail}`} onPress={onPress}
    style={({ pressed }) => [styles.book, { backgroundColor: palette.surfaceMuted, borderColor: palette.borderMuted, borderLeftColor: palette.actionPrimary, opacity: pressed || disabled ? 0.72 : 1 }]}>
    <Icon size={25} color={palette.actionPrimary}/>
    <AppText variant="caption" numberOfLines={1} ellipsizeMode="tail">{title}</AppText>
    <AppText variant="small" numberOfLines={1} ellipsizeMode="tail" color={palette.textMuted}>{detail}</AppText>
  </AppPressable>;
}

function CatalogButton({ label, disabled, onPress }: { label: string; disabled?: boolean; onPress: () => void }) {
  const { palette } = useAppTheme();
  return <AppPressable disabled={disabled} accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.action, { borderColor: palette.borderMuted, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 }]}>
    <AppText variant="caption">{label}</AppText>
  </AppPressable>;
}

const styles = StyleSheet.create({
  addButton: { minHeight: 48, borderRadius: radius.button, paddingHorizontal: space.md, paddingVertical: space.xs, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  section: { gap: space.sm },
  sectionHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  books: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  catalogItem: { maxWidth: '100%', gap: space.xxs },
  book: { width: 154, maxWidth: '100%', minHeight: 104, borderWidth: borderWidth.thin, borderLeftWidth: 5, borderRadius: radius.md, padding: space.sm, justifyContent: 'space-between', gap: space.xs },
  search: { minHeight: 44, borderWidth: borderWidth.thin, borderRadius: radius.md, paddingHorizontal: space.sm },
  action: { minHeight: 44, alignSelf: 'flex-start', borderWidth: borderWidth.thin, borderRadius: radius.md, justifyContent: 'center', paddingHorizontal: space.sm },
});
