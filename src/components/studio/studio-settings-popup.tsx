import { useState } from 'react';
import {
  CaretDownIcon,
  EyeIcon,
  EyeSlashIcon,
  MusicNoteIcon,
  SpeakerHighIcon,
  SpeakerSlashIcon,
  XIcon,
} from 'phosphor-react-native';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { VirtualKeyboard } from '@/components/studio/virtual-keyboard';
import { INSTRUMENTS, getInstrument, searchInstruments, type InstrumentId } from '@/features/audio/instrument-catalog';
import type { VoiceId } from '@/features/music-model/types';
import { useAppTheme } from '@/features/settings/settings-context';
import { pianoNotes } from '@/features/studio/piano-notes';
import { voiceLabel } from '@/features/studio/score-pages';
import { KEYBOARD_MIN_HEIGHT, KEYBOARD_MAX_HEIGHT, type StudioLayoutPreferences } from '@/features/studio/studio-layout-preferences';
import { borderWidth, radius, space } from '@/theme/tokens';

export type StudioSettingsDraft = StudioLayoutPreferences & { instrument: InstrumentId };

type Props = {
  visible: boolean;
  value: StudioSettingsDraft;
  canSideLayout: boolean;
  maxOctaves?: number;
  voices?: VoiceId[];
  pending?: boolean;
  saving?: boolean;
  error?: string | null;
  onChange: (patch: Partial<StudioSettingsDraft>) => void;
  onClose: () => void;
  onConfirm: () => void;
};
type Tab = 'display' | 'sound' | 'keyboard';
type Category = (typeof INSTRUMENTS)[number]['category'];
type InstrumentTarget = 'keyboard' | 'playback';
const TABS: { id: Tab; label: string }[] = [
  { id: 'display', label: 'Exibição' },
  { id: 'sound', label: 'Som' },
  { id: 'keyboard', label: 'Teclado' },
];
const CATEGORIES = [...new Set(INSTRUMENTS.map((instrument) => instrument.category))];
const INSTRUMENTS_PER_PAGE = 24;

export function StudioSettingsPopup({ visible, value, canSideLayout, maxOctaves = 3, voices = [], pending = false, saving = false, error, onChange, onClose, onConfirm }: Props) {
  const { palette, settings } = useAppTheme();
  const { width, height } = useWindowDimensions();
  const [tab, setTab] = useState<Tab>('display');
  const [target, setTarget] = useState<InstrumentTarget>('keyboard');
  const [openVoicePicker, setOpenVoicePicker] = useState<VoiceId | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category>();
  const [page, setPage] = useState(0);
  const instruments = searchInstruments(query, category);
  const selectedInstrument = target === 'playback' ? value.playbackInstrument : value.instrument;
  const selectInstrument = (instrument?: InstrumentId) => {
    if (instrument && target === 'playback') onChange({ playbackInstrument: instrument });
    else if (instrument) onChange({ instrument });
  };
  const showPreview = width >= 760 && height >= 500;

  return (
    <Modal visible={visible} transparent animationType={settings.reduceMotion ? 'none' : 'fade'} onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.backdrop, { backgroundColor: palette.overlay }]}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Fechar configurações" style={StyleSheet.absoluteFill}/>
        <View accessibilityViewIsModal style={[styles.dialog, { height: Math.floor(height * 0.85), backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={[styles.header, { borderBottomColor: palette.borderMuted }]}>
            <AppText variant="heading" style={styles.headerTitle}>Configurações do Estúdio</AppText>
            <AppPressable testID="studio-settings-close" accessibilityRole="button" accessibilityLabel="Fechar configurações" onPress={onClose} disabled={saving} style={({ pressed }) => [styles.iconButton, { backgroundColor: palette.surfaceMuted, opacity: pressed ? 0.75 : 1 }]}>
              <XIcon size={22} color={palette.text} weight="regular"/>
            </AppPressable>
          </View>
          <View style={[styles.tabs, { borderBottomColor: palette.borderMuted }]} accessibilityRole="tablist">
            {TABS.map((item) => <AppPressable key={item.id} testID={`studio-settings-tab-${item.id}`} accessibilityRole="tab" accessibilityState={{ selected: tab === item.id }} onPress={() => setTab(item.id)} style={({ pressed }) => [styles.tab, { backgroundColor: tab === item.id ? palette.surfaceAccent : 'transparent', borderColor: tab === item.id ? palette.accent : 'transparent', opacity: pressed ? 0.82 : 1 }]}>
              <AppText variant="label" color={tab === item.id ? palette.accent : palette.textMuted}>{item.label}</AppText>
            </AppPressable>)}
          </View>
          <View style={styles.body}>
            <ScrollView key={tab} style={styles.content} contentContainerStyle={styles.contentInner} keyboardShouldPersistTaps="handled">
              {tab === 'display' ? <>
                <Section title="Disposição do Estúdio">
                  <View style={styles.layoutChoices}>
                    {(['stacked', 'side'] as const).map((arrangement) => {
                      const selected = value.arrangement === arrangement;
                      const disabled = arrangement === 'side' && !canSideLayout;
                      return <AppPressable key={arrangement} disabled={disabled} testID={`studio-settings-layout-${arrangement}`} accessibilityRole="button" accessibilityState={{ selected, disabled }} onPress={() => onChange({ arrangement })} style={({ pressed }) => [styles.layoutChoice, { backgroundColor: selected ? palette.surfaceAccent : palette.surfaceMuted, borderColor: selected ? palette.accent : palette.border, opacity: disabled ? 0.55 : pressed ? 0.75 : 1 }]}>
                        <LayoutPreview arrangement={arrangement} keyboardHeight={value.keyboardHeight} ratio={value.sideKeyboardRatio}/>
                        <AppText variant="caption">{arrangement === 'side' ? 'Lado a lado' : 'Partitura em cima'}</AppText>
                      </AppPressable>;
                    })}
                  </View>
                  {!canSideLayout ? <AppText variant="caption" color={palette.textMuted}>Lado a lado está disponível a partir de 1.200 px de largura, na paisagem.</AppText> : null}
                  <Stepper label="Altura do teclado" value={value.keyboardHeight} display={`${value.keyboardHeight} px`} min={KEYBOARD_MIN_HEIGHT} max={KEYBOARD_MAX_HEIGHT} step={10} onChange={(keyboardHeight) => onChange({ keyboardHeight })}/>
                  {value.arrangement === 'side' ? <Stepper label="Largura do teclado" value={Math.round(value.sideKeyboardRatio * 100)} display={`${Math.round(value.sideKeyboardRatio * 100)}%`} min={38} max={48} step={2} onChange={(percent) => onChange({ sideKeyboardRatio: percent / 100 })}/> : null}
                </Section>
                <Section title="Partitura">
                  <Row label="Páginas visíveis">
                    <Choice testID="studio-settings-pages-single" label="Uma" selected={value.pageMode === 'single'} onPress={() => onChange({ pageMode: 'single' })}/>
                    <Choice testID="studio-settings-pages-double" label="Duas" selected={value.pageMode === 'double'} onPress={() => onChange({ pageMode: 'double' })}/>
                  </Row>
                  <Row label="Leitura da partitura">
                    <Choice testID="studio-settings-score-standard" label="Por vozes" selected={!value.orchestraMode} onPress={() => onChange({ orchestraMode: false })}/>
                    <Choice testID="studio-settings-score-orchestra" label="Modo orquestra" selected={value.orchestraMode} onPress={() => onChange({ orchestraMode: true })}/>
                  </Row>
                  <AppText variant="caption" color={palette.textMuted}>O modo orquestra reúne todas as vozes e identifica o instrumento de cada uma, independentemente das vozes ocultas na leitura individual.</AppText>
                  <Stepper label="Zoom" value={Math.round(value.scoreZoom * 100)} display={`${Math.round(value.scoreZoom * 100)}%`} min={75} max={150} step={5} onChange={(percent) => onChange({ scoreZoom: percent / 100 })}/>
                </Section>
              </> : null}
              {tab === 'sound' ? <>
                <Section title="Andamento e tom">
                  <Stepper label="Andamento" value={value.bpm} display={`${value.bpm} BPM`} min={30} max={240} onChange={(bpm) => onChange({ bpm })}/>
                  <Stepper label="Transposição" value={value.transposition} display={value.transposition === 0 ? 'Original' : `${value.transposition > 0 ? '+' : ''}${value.transposition}`} min={-12} max={12} onChange={(transposition) => onChange({ transposition })}/>
                  <Row label="Repetir reprodução"><Toggle label="Repetir reprodução" testID="studio-settings-repeat" value={value.repeating} onPress={() => onChange({ repeating: !value.repeating })}/></Row>
                </Section>
                {voices.length > 0 ? <Section title="Vozes da partitura e da reprodução">
                  <AppText variant="caption" color={palette.textMuted}>Escolha separadamente o que aparece na pauta, o que será ouvido e o instrumento de cada voz.</AppText>
                  <View style={styles.voiceList}>
                    {voices.map((item) => {
                      const visible = !value.visibleVoices.length || value.visibleVoices.includes(item);
                      const audible = !value.mutedVoices.includes(item);
                      const selectedVoiceInstrument = value.voiceInstruments[item];
                      const instrumentLabel = selectedVoiceInstrument ? getInstrument(selectedVoiceInstrument).label : `Padrão · ${getInstrument(value.playbackInstrument).label}`;
                      return <View key={item} style={[styles.voiceCard, { backgroundColor: palette.surfaceMuted, borderColor: palette.borderMuted }]}>
                        <View style={styles.voiceCardHeader}>
                          <AppText variant="bodyStrong">{voiceLabel(item)}</AppText>
                          <View style={styles.voiceActions}>
                            <AppPressable testID={`studio-voice-score-${item}`} accessibilityRole="switch" accessibilityLabel={`${visible ? 'Ocultar' : 'Mostrar'} ${voiceLabel(item)} na partitura`}
                              accessibilityState={{ checked: visible }} disabled={visible && value.visibleVoices.length === 1}
                              onPress={() => {
                                const current = value.visibleVoices.length ? voices.filter((part) => value.visibleVoices.includes(part)) : voices;
                                const next = visible ? current.filter((part) => part !== item) : [...current, item];
                                onChange({ visibleVoices: next.length === voices.length ? [] : next });
                              }} style={({ pressed }) => [styles.voiceAction, { borderColor: visible ? palette.actionPrimary : palette.borderMuted, opacity: pressed ? 0.72 : 1 }]}>
                              {visible ? <EyeIcon size={16} color={palette.actionPrimary} weight="regular"/> : <EyeSlashIcon size={16} color={palette.textMuted} weight="regular"/>}
                              <AppText variant="small" color={visible ? palette.actionPrimary : palette.textMuted}>Pauta</AppText>
                            </AppPressable>
                            <AppPressable testID={`studio-voice-audio-${item}`} accessibilityRole="switch" accessibilityLabel={`${audible ? 'Silenciar' : 'Ouvir'} ${voiceLabel(item)}`}
                              accessibilityState={{ checked: audible }} onPress={() => onChange({ mutedVoices: audible
                                ? [...new Set([...value.mutedVoices, item])] : value.mutedVoices.filter((part) => part !== item) })}
                              style={({ pressed }) => [styles.voiceAction, { borderColor: audible ? palette.actionPrimary : palette.borderMuted, opacity: pressed ? 0.72 : 1 }]}>
                              {audible ? <SpeakerHighIcon size={16} color={palette.actionPrimary} weight="regular"/> : <SpeakerSlashIcon size={16} color={palette.textMuted} weight="regular"/>}
                              <AppText variant="small" color={audible ? palette.actionPrimary : palette.textMuted}>{audible ? 'Som' : 'Mudo'}</AppText>
                            </AppPressable>
                          </View>
                        </View>
                        <AppPressable testID={`studio-voice-instrument-${item}`} accessibilityRole="button" accessibilityLabel={`Escolher instrumento para ${voiceLabel(item)}`}
                          accessibilityState={{ expanded: openVoicePicker === item }} onPress={() => { setOpenVoicePicker((current) => current === item ? null : item); setQuery(''); setCategory(undefined); setPage(0); }}
                          style={({ pressed }) => [styles.voiceInstrument, { backgroundColor: palette.surface, borderColor: openVoicePicker === item ? palette.actionPrimary : palette.borderMuted, opacity: pressed ? 0.76 : 1 }]}>
                          <MusicNoteIcon size={17} color={palette.actionPrimary} weight="regular"/>
                          <AppText testID={`studio-voice-instrument-label-${item}`} variant="caption" style={styles.voiceInstrumentText}>{instrumentLabel}</AppText>
                          <CaretDownIcon size={17} color={openVoicePicker === item ? palette.actionPrimary : palette.textMuted} weight="regular" style={openVoicePicker === item ? { transform: [{ rotate: '180deg' }] } : undefined}/>
                        </AppPressable>
                        {openVoicePicker === item ? (
                          <View testID={`studio-settings-voice-instrument-picker-${item}`} style={[styles.voicePicker, { backgroundColor: palette.surface, borderColor: palette.borderMuted }]}>
                            <AppText variant="caption" color={palette.textMuted}>Instrumento de {voiceLabel(item)}</AppText>
                            <TextInput testID={`studio-settings-voice-search-${item}`} accessibilityLabel={`Buscar instrumento para ${voiceLabel(item)}`}
                              placeholder="Buscar instrumento" placeholderTextColor={palette.textMuted} value={query}
                              onChangeText={(text) => { setQuery(text); setPage(0); }}
                              style={[styles.search, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}/>
                            <ScrollView horizontal keyboardShouldPersistTaps="handled" contentContainerStyle={styles.categories}>
                              <Choice label="Todas" selected={!category} onPress={() => { setCategory(undefined); setPage(0); }}/>
                              {CATEGORIES.map((entry) => <Choice key={entry} label={entry} selected={category === entry} onPress={() => { setCategory(entry); setPage(0); }}/>) }
                            </ScrollView>
                            <View style={styles.choices}>
                              <Choice testID={`studio-settings-voice-instrument-${item}-default`}
                                label={`Mesmo da reprodução · ${getInstrument(value.playbackInstrument).label}`}
                                selected={!selectedVoiceInstrument} onPress={() => {
                                  onChange({ voiceInstruments: { ...value.voiceInstruments, [item]: undefined } });
                                  setOpenVoicePicker(null); setQuery(''); setCategory(undefined); setPage(0);
                                }}/>
                              {instruments.slice(page * INSTRUMENTS_PER_PAGE, (page + 1) * INSTRUMENTS_PER_PAGE).map((entry) => (
                                <Choice key={entry.id} testID={`studio-settings-voice-instrument-${item}-${entry.id}`}
                                  label={entry.code ? `${entry.code} · ${entry.label}` : entry.label}
                                  selected={entry.id === selectedVoiceInstrument}
                                  onPress={() => {
                                    onChange({ voiceInstruments: { ...value.voiceInstruments, [item]: entry.id } });
                                    setOpenVoicePicker(null); setQuery(''); setCategory(undefined); setPage(0);
                                  }}/>
                              ))}
                            </View>
                            {instruments.length === 0 ? <AppText variant="caption" color={palette.textMuted}>Nenhum instrumento encontrado.</AppText> : null}
                            {instruments.length > INSTRUMENTS_PER_PAGE ? (
                              <Row label={`${page + 1}/${Math.ceil(instruments.length / INSTRUMENTS_PER_PAGE)}`}>
                                <Choice label="Anterior" disabled={page === 0} onPress={() => setPage(page - 1)}/>
                                <Choice label="Próxima" disabled={(page + 1) * INSTRUMENTS_PER_PAGE >= instruments.length} onPress={() => setPage(page + 1)}/>
                              </Row>
                            ) : null}
                            <Stepper label={`Oitava de ${voiceLabel(item).toLowerCase()}`} value={value.voiceOctaves[item] ?? 0}
                              display={String(value.voiceOctaves[item] ?? 0)} min={-2} max={2}
                              onChange={(octave) => onChange({ voiceOctaves: { ...value.voiceOctaves, [item]: octave } })}/>
                          </View>
                        ) : null}
                      </View>;
                    })}
                  </View>
                </Section> : null}
                <Section title="Instrumento padrão">
                  <View style={styles.choices}>
                    <Choice label="Teclado" selected={target === 'keyboard'} onPress={() => setTarget('keyboard')}/>
                    <Choice label="Reprodução" selected={target === 'playback'} onPress={() => setTarget('playback')}/>
                  </View>

                  <AppText variant="caption" color={palette.textMuted}>
                    {selectedInstrument ? getInstrument(selectedInstrument).label : 'Mesmo instrumento da reprodução'}
                  </AppText>
                  <TextInput accessibilityLabel="Buscar instrumento" placeholder="Buscar por nome ou código" placeholderTextColor={palette.textMuted} value={query} onChangeText={(text) => { setQuery(text); setPage(0); }} style={[styles.search, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}/>
                  <ScrollView horizontal keyboardShouldPersistTaps="handled" contentContainerStyle={styles.categories}>
                    <Choice label="Todas as categorias" selected={!category} onPress={() => { setCategory(undefined); setPage(0); }}/>
                    {CATEGORIES.map((item) => <Choice key={item} label={item} selected={category === item} onPress={() => { setCategory(item); setPage(0); }}/>)}
                  </ScrollView>
                  <View style={styles.choices}>
                    {instruments.slice(page * INSTRUMENTS_PER_PAGE, (page + 1) * INSTRUMENTS_PER_PAGE).map((item) => <Choice key={item.id} testID={`studio-settings-instrument-${item.id}`} label={item.code ? item.code + ' · ' + item.label : item.label} selected={item.id === selectedInstrument} onPress={() => selectInstrument(item.id)}/>)}
                  </View>
                  {instruments.length === 0 ? <AppText variant="caption" color={palette.textMuted}>Nenhum instrumento encontrado.</AppText> : null}
                  {instruments.length > INSTRUMENTS_PER_PAGE ? <Row label={`${page + 1}/${Math.ceil(instruments.length / INSTRUMENTS_PER_PAGE)}`}>
                    <Choice label="Anterior" disabled={page === 0} onPress={() => setPage(page - 1)}/>
                    <Choice label="Próxima" disabled={(page + 1) * INSTRUMENTS_PER_PAGE >= instruments.length} onPress={() => setPage(page + 1)}/>
                  </Row> : null}
                </Section>
              </> : null}
              {tab === 'keyboard' ? <Section title="Teclado">
                <Stepper label="Oitava inicial" value={value.octave} min={1} max={6} onChange={(octave) => onChange({ octave })}/>
                <Row label="Quantidade de oitavas">{[1, 2, 3].map((count) => <Choice key={count} testID={`studio-settings-octaves-${count}`} label={`${count}`} disabled={count > maxOctaves} selected={value.octaveCount === count} onPress={() => onChange({ octaveCount: count })}/>)}</Row>
                <View style={styles.pianoPreview} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <VirtualKeyboard notes={pianoNotes(value.octave, value.octaveCount)} activeNoteIndex={null} showNoteNames={value.showNoteNames}/>
                </View>
                <Row label="Mostrar nomes das notas"><Toggle label="Mostrar nomes das notas" testID="studio-settings-note-names" value={value.showNoteNames} onPress={() => onChange({ showNoteNames: !value.showNoteNames })}/></Row>
              </Section> : null}
            </ScrollView>
            {showPreview ? <View style={[styles.preview, { backgroundColor: palette.surfaceMuted, borderLeftColor: palette.borderMuted }]}>
              <AppText variant="label">Prévia do Estúdio</AppText>
              <LayoutPreview arrangement={value.arrangement} keyboardHeight={value.keyboardHeight} ratio={value.sideKeyboardRatio} octave={value.octave} octaveCount={value.octaveCount} pages={value.pageMode === 'double' ? 2 : 1} zoom={value.scoreZoom}/>
              <AppText variant="caption" color={palette.textMuted}>{value.bpm} BPM · {getInstrument(value.instrument).label}</AppText>
            </View> : null}
          </View>
          {error ? <AppText accessibilityRole="alert" variant="caption" color={palette.error} style={styles.error}>{error}</AppText> : null}
          <View style={[styles.footer, { borderTopColor: palette.borderMuted }]}>
            <Choice testID="studio-settings-cancel" label="Cancelar" disabled={saving} onPress={onClose}/>
            <AppPressable testID="studio-settings-confirm" disabled={!pending || saving} accessibilityRole="button" onPress={onConfirm} style={({ pressed }) => [styles.confirm, { backgroundColor: palette.actionPrimary, opacity: !pending || saving ? 0.5 : pressed ? 0.75 : 1 }]}>
              <AppText variant="button" color={palette.actionPrimaryText}>{saving ? 'Aplicando…' : 'Confirmar'}</AppText>
            </AppPressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <View style={styles.section}><AppText variant="bodyStrong">{title}</AppText>{children}</View>;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  const { palette } = useAppTheme();
  return <View style={[styles.row, { borderTopColor: palette.borderMuted }]}>
    <AppText variant="label" style={styles.rowLabel}>{label}</AppText>
    <View style={styles.choices}>{children}</View>
  </View>;
}

function Stepper({ label, value, display, min, max, step = 1, onChange }: { label: string; value: number; display?: string; min: number; max: number; step?: number; onChange: (next: number) => void }) {
  return <Row label={label}>
    <Choice label="−" accessibilityLabel={`Diminuir ${label.toLowerCase()}`} disabled={value <= min} onPress={() => onChange(Math.max(min, value - step))}/>
    <AppText variant="label" style={styles.numeric}>{display ?? value}</AppText>
    <Choice label="+" accessibilityLabel={`Aumentar ${label.toLowerCase()}`} disabled={value >= max} onPress={() => onChange(Math.min(max, value + step))}/>
  </Row>;
}

function Choice({ label, selected = false, disabled = false, accessibilityLabel, onPress, testID }: { label: string; selected?: boolean; disabled?: boolean; accessibilityLabel?: string; onPress: () => void; testID?: string }) {
  const { palette } = useAppTheme();
  return <AppPressable testID={testID} accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.choice, { backgroundColor: selected ? palette.surfaceAccent : palette.surface, borderColor: selected ? palette.accent : palette.border, opacity: disabled ? 0.48 : pressed ? 0.75 : 1 }]}>
    <AppText variant="caption" color={selected ? palette.accent : palette.text}>{label}</AppText>
  </AppPressable>;
}

function Toggle({ label, value, onPress, testID }: { label: string; value: boolean; onPress: () => void; testID?: string }) {
  const { palette } = useAppTheme();
  return <AppPressable testID={testID} accessibilityLabel={label} accessibilityRole="switch" accessibilityState={{ checked: value }} onPress={onPress} style={({ pressed }) => [styles.toggleTarget, { opacity: pressed ? 0.75 : 1 }]}>
    <View style={[styles.toggle, { backgroundColor: value ? palette.actionPrimary : palette.surfaceMuted, borderColor: value ? palette.actionPrimary : palette.border }]}>
      <View style={[styles.thumb, { backgroundColor: value ? palette.actionPrimaryText : palette.textMuted, alignSelf: value ? 'flex-end' : 'flex-start' }]}/>
    </View>
  </AppPressable>;
}

function LayoutPreview({ arrangement, keyboardHeight, ratio, octave = 3, octaveCount = 1, pages = 1, zoom = 1 }: { arrangement: 'side' | 'stacked'; keyboardHeight: number; ratio: number; octave?: number; octaveCount?: number; pages?: number; zoom?: number }) {
  const { palette } = useAppTheme();
  const side = arrangement === 'side';
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.previewDiagram, { backgroundColor: palette.background, flexDirection: side ? 'row' : 'column' }]}>
    <View style={[styles.previewPages, { backgroundColor: palette.scoreSurface }]}>
      {Array.from({ length: pages }, (_, page) => <View key={page} style={[styles.previewPage, { borderColor: palette.borderMuted }]}>
        {Array.from({ length: 5 }, (_, line) => <View key={line} style={{ height: StyleSheet.hairlineWidth, marginVertical: 1.2 * zoom, backgroundColor: palette.staffLine }}/>)}
      </View>)}
    </View>
    <View style={side ? { width: `${Math.round(ratio * 100)}%`, height: 36 + keyboardHeight / 12, alignSelf: 'center' } : { height: 11 + keyboardHeight / 10 }}>
      <VirtualKeyboard notes={pianoNotes(octave, octaveCount)} activeNoteIndex={null}/>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.md },
  dialog: { width: '100%', maxWidth: 880, borderRadius: radius.popup, borderWidth: borderWidth.thin, overflow: 'hidden' },
  header: { paddingHorizontal: space.md, paddingVertical: space.xs, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, borderBottomWidth: borderWidth.thin },
  headerTitle: { flex: 1, minWidth: 0 },
  iconButton: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', gap: space.xs, padding: space.xs, borderBottomWidth: borderWidth.thin },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, borderWidth: borderWidth.thin },
  body: { flex: 1, flexDirection: 'row', minHeight: 0 },
  content: { flex: 1, minWidth: 0 },
  contentInner: { padding: space.md, gap: space.lg },
  section: { gap: space.sm },
  voiceList: { gap: space.xs },
  voiceCard: { borderWidth: borderWidth.thin, borderRadius: radius.md, padding: space.sm, gap: space.xs },
  voiceCardHeader: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: space.xs },
  voiceActions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  voiceAction: { minHeight: 38, borderWidth: borderWidth.thin, borderRadius: radius.sm, paddingHorizontal: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  voiceInstrument: { minHeight: 42, borderWidth: borderWidth.thin, borderRadius: radius.sm, paddingHorizontal: space.sm, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  voiceInstrumentText: { flex: 1 },
  voicePicker: { borderWidth: borderWidth.thin, borderRadius: radius.md, padding: space.sm, gap: space.sm },
  layoutChoices: { flexDirection: 'row', gap: space.sm },
  layoutChoice: { flex: 1, minWidth: 0, borderWidth: borderWidth.thin, borderRadius: radius.md, padding: space.xs, gap: space.xs },
  row: { minHeight: 48, borderTopWidth: borderWidth.hairline, paddingVertical: space.xs, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: space.xs },
  rowLabel: { flexGrow: 1, flexShrink: 1 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.xs },
  categories: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  numeric: { minWidth: 32, textAlign: 'center', fontVariant: ['tabular-nums'] },
  choice: { minHeight: 44, minWidth: 44, maxWidth: '100%', paddingHorizontal: space.sm, alignItems: 'center', justifyContent: 'center', borderWidth: borderWidth.thin, borderRadius: radius.sm },
  search: { minHeight: 44, borderWidth: borderWidth.thin, borderRadius: radius.md, paddingHorizontal: space.sm, fontFamily: 'Manrope_400Regular', fontSize: 16 },
  toggleTarget: { minHeight: 44, justifyContent: 'center' },
  toggle: { width: 52, height: 30, borderWidth: borderWidth.thin, borderRadius: radius.pill, padding: 3, justifyContent: 'center' },
  thumb: { width: 22, height: 22, borderRadius: radius.pill },
  pianoPreview: { height: 98, overflow: 'hidden', borderRadius: radius.sm },
  preview: { width: 220, padding: space.md, borderLeftWidth: borderWidth.thin, gap: space.sm },
  previewDiagram: { height: 82, gap: space.xs, padding: space.xs, borderRadius: radius.sm },
  previewPages: { flexDirection: 'row', flex: 1, minWidth: 0, minHeight: 0, padding: space.xxs, gap: space.xxs },
  previewPage: { flex: 1, borderWidth: borderWidth.hairline, justifyContent: 'center', padding: space.xxs },
  error: { paddingHorizontal: space.md, paddingVertical: space.xs },
  footer: { padding: space.xs, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: space.sm, borderTopWidth: borderWidth.thin },
  confirm: { minHeight: 44, minWidth: 110, paddingHorizontal: space.md, borderRadius: radius.button, justifyContent: 'center', alignItems: 'center' },
});
