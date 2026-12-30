import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import * as ScreenOrientation from 'expo-screen-orientation';
import {
  BookOpenIcon,
  BooksIcon,
  CaretLeftIcon,
  CaretRightIcon,
  FilePdfIcon,
  HouseIcon,
  PauseIcon,
  PlayIcon,
  SkipBackIcon,
  SlidersHorizontalIcon,
  type Icon,
} from 'phosphor-react-native';
import { AppState, PanResponder, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { LibraryPopup } from '@/components/studio/library-popup';
import { MusicStaff } from '@/components/studio/music-staff';
import { StudioPdfPreview } from '@/components/studio/studio-pdf-preview';
import { StudioSettingsPopup, type StudioSettingsDraft } from '@/components/studio/studio-settings-popup';
import { VirtualKeyboard, type NoteKey } from '@/components/studio/virtual-keyboard';
import { ExpoAudioPort } from '@/features/audio/audio-port';
import { DEFAULT_INSTRUMENT, midiFrequency, type InstrumentId } from '@/features/audio/instrument-catalog';
import { loadInstrumentPreference, saveInstrumentPreference } from '@/features/audio/instrument-preferences';
import { getCatalogService, type CatalogManifest } from '@/features/catalog';
import { applyMaestroInterpretation } from '@/features/music-model/maestro';
import type { Hymn } from '@/features/music-model/types';
import { parseMxl } from '@/features/musicxml/mxl';
import { parseMusicXml } from '@/features/musicxml/parser';
import { useAppTheme } from '@/features/settings/settings-context';
import { computerKeyForNote, pianoComputerKeys } from '@/features/studio/keyboard-shortcuts';
import { midiNumber, pianoNotes } from '@/features/studio/piano-notes';
import { scorePages } from '@/features/studio/score-pages';
import { loadShelf, openShelfDocument, saveShelf, storeShelfDocument, type ShelfEntry } from '@/features/studio/shelf-storage';
import { useStudio } from '@/features/studio/studio';
import { DEFAULT_STUDIO_LAYOUT, KEYBOARD_MIN_HEIGHT, KEYBOARD_MAX_HEIGHT, loadStudioLayout, saveStudioLayout, type StudioLayoutPreferences } from '@/features/studio/studio-layout-preferences';
import { borderWidth, radius, space } from '@/theme/tokens';

const FIXTURE_MUSICXML = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <movement-title>Melodia de Exemplo</movement-title>
  <part-list><score-part id="P1"><part-name>Melodia · clave de sol</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes><divisions>4</divisions><key><fifths>0</fifths><mode>major</mode></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
      <note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
      <note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
      <note><pitch><step>F</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
    </measure>
    <measure number="2">
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
      <note><pitch><step>A</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
      <note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
      <note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><type>quarter</type></note>
    </measure>
  </part>
</score-partwise>`;

type PopupName = 'library' | 'settings' | null;
type PdfSelection = { uri: string; revoke?: boolean };
type CatalogState = { manifest: CatalogManifest; offline: boolean };

function errorMessage(cause: unknown, fallback: string) {
  return cause instanceof Error ? cause.message : fallback;
}

export function StudioScreen() {
  const router = useRouter();
  const { palette } = useAppTheme();
  const params = useLocalSearchParams<{ fileUri?: string; fileName?: string; source?: string; openLibrary?: string; hymnalId?: string; hymnId?: string; openPdf?: string }>();
  const { width, height } = useWindowDimensions();
  const canSideLayout = width >= 1200 && width > height;
  const showComputerKeys = Platform.OS === 'web' && width >= 768;
  const [audioPort] = useState(() => new ExpoAudioPort());
  const [instrument, setInstrument] = useState<InstrumentId>(DEFAULT_INSTRUMENT);
  const [preferences, setPreferences] = useState(DEFAULT_STUDIO_LAYOUT);
  const [ready, setReady] = useState(false);
  const prefsRef = useRef(preferences);
  const { hino, settings: study, playback, loadHymn, setTransposition, setBpm, setRepeating, setPlaybackInstrument, setEnabledVoices, setVoiceInstrument, setVoiceOctave, play, pause, goToStart } = useStudio({ audioPort });
  const [popup, setPopup] = useState<PopupName>(null);
  const [draft, setDraft] = useState<StudioSettingsDraft>({ ...DEFAULT_STUDIO_LAYOUT, instrument: DEFAULT_INSTRUMENT });
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const settingsBusy = useRef(false);
  const [manualPage, setManualPage] = useState<{ page: number; observedMeasure: number | null }>({ page: 0, observedMeasure: null });
  const [scoreWidth, setScoreWidth] = useState(0);
  const [scoreHeight, setScoreHeight] = useState(0);
  const [workspaceHeight, setWorkspaceHeight] = useState(0);
  const [fileInfo, setFileInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [pdf, setPdf] = useState<PdfSelection | null>(null);
  const [shelfItems, setShelfItems] = useState<ShelfEntry[]>([]);
  const [catalog, setCatalog] = useState<CatalogState | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogSelection, setCatalogSelection] = useState<{ id: string; title: string; hasPdf: boolean; number?: number; kind?: 'hymn' | 'chorus' } | null>(null);
  const [opening, setOpening] = useState(false);
  const [startingPlayback, setStartingPlayback] = useState(false);
  const [orientationReady, setOrientationReady] = useState(Platform.OS === 'web');
  const playbackRequest = useRef(0);
  const openBusy = useRef(false);
  const catalogBusy = useRef(false);
  const lastRouteSource = useRef('');
  const libraryParamHandled = useRef(false);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const voices = useMemo(() => hino ? [...new Set(hino.voices.map((part) => part.voice))] : [], [hino]);
  const notes = useMemo(() => pianoNotes(preferences.octave, preferences.octaveCount), [preferences.octave, preferences.octaveCount]);
  const shortcutMap = useMemo(() => new Map(pianoComputerKeys(preferences.octave, preferences.octaveCount).map((item) => [(item.shift ? 'Shift+' : '') + item.code, item.note])), [preferences.octave, preferences.octaveCount]);
  const scoreLayout = useMemo(() => hino ? scorePages(hino) : null, [hino]);
  const pages = scoreLayout?.pages ?? [];
  const pagesPerSpread = preferences.pageMode === 'double' ? 2 : 1;
  const pageCount = Math.max(1, Math.ceil(pages.length / pagesPerSpread));
  const activeMeasure = playback.activePosition?.measure ?? null;
  const activeIndex = activeMeasure === null ? -1 : pages.findIndex(page => page.numbers.includes(activeMeasure));
  const scorePage = Math.min(pageCount - 1, activeIndex >= 0 && activeMeasure !== manualPage.observedMeasure
    ? Math.floor(activeIndex / pagesPerSpread) : manualPage.page);
  const selectPage = (page: number) => setManualPage({ page, observedMeasure: activeMeasure });
  const scoreScrollRef = useRef<import("react").ComponentRef<typeof ScrollView>>(null);
  // Em paisagem compacta, o cabeçalho editorial continua na folha, mas o
  // primeiro sistema fica visível de saída. O usuário pode rolar para o título.
  useEffect(() => {
    if (!scoreLayout || pdf || !scoreHeight || !scoreWidth) return;
    const spreadWidth = Math.max(288, Math.min(800, (scoreWidth - 16 * (pagesPerSpread - 1)) / pagesPerSpread)) * preferences.scoreZoom;
    const pageStart = scoreLayout.top + (scorePage === 0 ? 170 : 55);
    const y = scoreHeight < 160 ? Math.max(0, pageStart * spreadWidth / scoreLayout.width - 22) : 0;
    scoreScrollRef.current?.scrollTo({ y, animated: false });
  }, [scoreLayout, pdf, scorePage, scoreHeight, scoreWidth, pagesPerSpread, preferences.scoreZoom]);

  const visibleVoices = useMemo(() => {
    const filtered = voices.filter((voice) => preferences.visibleVoices.includes(voice));
    return filtered.length ? filtered : voices;
  }, [preferences.visibleVoices, voices]);
  const audibleVoices = useMemo(
    () => voices.filter((voice) => !preferences.mutedVoices.includes(voice)),
    [preferences.mutedVoices, voices],
  );
  const sideLayout = canSideLayout && preferences.arrangement === 'side';
  const availableHeight = workspaceHeight || height - 70;
  const stackedLimit = width > height ? Math.floor(availableHeight * 0.51) : availableHeight - 80;
  const keyboardMax = Math.max(KEYBOARD_MIN_HEIGHT, Math.min(KEYBOARD_MAX_HEIGHT, sideLayout ? availableHeight : stackedLimit));
  const keyboardHeight = Math.max(KEYBOARD_MIN_HEIGHT, Math.min(keyboardMax, preferences.keyboardHeight));
  const dragLimits = useRef({ height: keyboardHeight, maximum: keyboardMax });
  const dragFrom = useRef(keyboardHeight);
  const dragInitialPrefs = useRef<number | null>(null);

  const [activeMidi, setActiveMidi] = useState<ReadonlySet<number>>(new Set());
  const heldNotes = useRef(new Map<string, number>());
  const noteOn = useCallback((note: NoteKey, id: string) => {
    if (heldNotes.current.has(id)) return;
    const midi = midiNumber(note);
    heldNotes.current.set(id, midi);
    setActiveMidi(new Set(heldNotes.current.values()));
    audioPort.noteOn(midiFrequency(midi), id);
  }, [audioPort]);
  const noteOff = useCallback((id: string) => {
    if (!heldNotes.current.delete(id)) return;
    audioPort.noteOff(id);
    setActiveMidi(new Set(heldNotes.current.values()));
  }, [audioPort]);
  const releaseNotes = useCallback((prefix?: string) => {
    for (const id of heldNotes.current.keys()) {
      if (!prefix || id.startsWith(prefix)) {
        audioPort.noteOff(id);
        heldNotes.current.delete(id);
      }
    }
    setActiveMidi(new Set(heldNotes.current.values()));
  }, [audioPort]);
  const activeNotes = useMemo(() => new Set(notes.filter((note) => activeMidi.has(midiNumber(note)))), [activeMidi, notes]);

  useEffect(() => () => audioPort.dispose(), [audioPort]);
  useEffect(() => audioPort.subscribeErrors(setAudioError), [audioPort]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') releaseNotes();
    });
    return () => subscription.remove();
  }, [releaseNotes]);
  useEffect(() => () => releaseNotes('touch:'), [notes, popup, releaseNotes]);

  useEffect(() => {
    if (!showComputerKeys || popup) return;
    const editable = (target: EventTarget | null) => target instanceof HTMLElement && (
      target.isContentEditable || Boolean(target.closest('input, textarea, select, [role="textbox"]'))
    );
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.ctrlKey || event.metaKey || editable(event.target)) return;
      const chord = (event.shiftKey ? 'Shift+' : '') + event.code;
      const note = shortcutMap.get(chord);
      if (!note) return;
      event.preventDefault();
      noteOn(note, 'shortcut:' + chord);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      noteOff('shortcut:' + event.code);
      noteOff('shortcut:Shift+' + event.code);
    };
    const onBlur = () => releaseNotes();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      releaseNotes('shortcut:');
    };
  }, [noteOff, noteOn, popup, releaseNotes, shortcutMap, showComputerKeys]);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [stored, selected] = await Promise.all([loadStudioLayout(), loadInstrumentPreference()]);
        if (!active) return;
        prefsRef.current = stored;
        setPreferences(stored);
        await audioPort.setInstrument(selected);
        if (active) setInstrument(selected);
      } catch (cause) {
        if (active) setError(errorMessage(cause, 'Não foi possível carregar os ajustes do Estúdio.'));
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => { active = false; };
  }, [audioPort]);

  useEffect(() => {
    if (!ready || study.transposition === preferences.transposition) return;
    setTransposition(preferences.transposition - study.transposition);
  }, [preferences.transposition, ready, setTransposition, study.transposition]);
  useEffect(() => {
    if (ready && study.bpm !== preferences.bpm) setBpm(preferences.bpm);
  }, [preferences.bpm, ready, setBpm, study.bpm]);
  useEffect(() => {
    if (ready && study.isRepeating !== preferences.repeating) setRepeating(preferences.repeating);
  }, [preferences.repeating, ready, setRepeating, study.isRepeating]);
  useEffect(() => {
    if (ready) setPlaybackInstrument(preferences.playbackInstrument);
  }, [preferences.playbackInstrument, ready, setPlaybackInstrument]);
  useEffect(() => {
    if (!ready) return;
    setEnabledVoices(audibleVoices);
    for (const voice of voices) {
      setVoiceInstrument(voice, preferences.voiceInstruments[voice]);
      setVoiceOctave(voice, preferences.voiceOctaves[voice] ?? 0);
    }
  }, [audibleVoices, preferences.voiceInstruments, preferences.voiceOctaves, ready, setEnabledVoices, setVoiceInstrument, setVoiceOctave, voices]);

  useEffect(() => {
    dragLimits.current = { height: keyboardHeight, maximum: keyboardMax };
  }, [keyboardHeight, keyboardMax]);

  const persistPreferences = useCallback((next: StudioLayoutPreferences, keyboard?: InstrumentId) => {
    const save = saveQueue.current.catch(() => undefined).then(async () => {
      await saveStudioLayout(next);
      if (keyboard !== undefined) await saveInstrumentPreference(keyboard);
    });
    saveQueue.current = save;
    return save;
  }, []);
  const saveHeight = useCallback(() => {
    if (dragInitialPrefs.current === null) return;
    const changed = prefsRef.current.keyboardHeight !== dragInitialPrefs.current;
    dragInitialPrefs.current = null;
    if (changed) void persistPreferences(prefsRef.current).catch(() => setError('Não foi possível salvar a altura do teclado.'));
  }, [persistPreferences]);
  // O responder lê as dimensões mais recentes apenas durante o gesto.
  // eslint-disable-next-line react-hooks/refs
  const [resizeResponder] = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      dragInitialPrefs.current = prefsRef.current.keyboardHeight;
      dragFrom.current = dragLimits.current.height;
    },
    onPanResponderMove: (_, { dy }) => {
      const next = Math.round(Math.max(KEYBOARD_MIN_HEIGHT, Math.min(dragLimits.current.maximum, dragFrom.current - dy)));
      if (next === prefsRef.current.keyboardHeight) return;
      prefsRef.current = { ...prefsRef.current, keyboardHeight: next };
      setPreferences(prefsRef.current);
    },
    onPanResponderRelease: saveHeight,
    onPanResponderTerminate: saveHeight,
  }));
  const adjustHeight = (delta: number) => {
    const keyboardHeight = Math.max(KEYBOARD_MIN_HEIGHT, Math.min(dragLimits.current.maximum, dragLimits.current.height + delta));
    const next = { ...prefsRef.current, keyboardHeight };
    prefsRef.current = next;
    setPreferences(next);
    void persistPreferences(next).catch(() => setError('Não foi possível salvar a altura do teclado.'));
  };
  const adjustOctave = (delta: number) => {
    const octave = Math.max(1, Math.min(6, prefsRef.current.octave + delta));
    const next = { ...prefsRef.current, octave };
    prefsRef.current = next;
    setPreferences(next);
    void persistPreferences(next).catch(() => setError('Não foi possível salvar a oitava do teclado.'));
  };

  const openSettings = () => {
    setSettingsError(null);
    setDraft({ ...preferences, instrument });
    setPopup('settings');
  };
  const closeSettings = () => {
    if (!settingsBusy.current) setPopup(null);
  };
  const hasChanges = JSON.stringify(draft) !== JSON.stringify({ ...preferences, instrument });
  const confirmSettings = async () => {
    if (!hasChanges || settingsBusy.current) return;
    settingsBusy.current = true;
    setSaving(true);
    setSettingsError(null);
    const { instrument: keyboardInstrument, ...next } = draft;
    try {
      const patches = new Set<InstrumentId>();
      if (keyboardInstrument !== instrument) patches.add(keyboardInstrument);
      if (next.playbackInstrument !== preferences.playbackInstrument) patches.add(next.playbackInstrument);
      for (const voice of voices) {
        const id = next.voiceInstruments[voice];
        if (id && id !== preferences.voiceInstruments[voice]) patches.add(id);
      }
      await Promise.all([...patches].map((id) => audioPort.prepareInstrument(id)));
      await persistPreferences(next, keyboardInstrument);
      if (keyboardInstrument !== instrument) await audioPort.setInstrument(keyboardInstrument);
      const oldAnchor = scorePage * pagesPerSpread;
      const nextPerSpread = next.pageMode === 'double' ? 2 : 1;
      selectPage(Math.floor(oldAnchor / nextPerSpread));
      prefsRef.current = next;
      setPreferences(next);
      setInstrument(keyboardInstrument);
      setPopup(null);
    } catch (cause) {
      setSettingsError(errorMessage(cause, 'Não foi possível aplicar os ajustes.'));
    } finally {
      settingsBusy.current = false;
      setSaving(false);
    }
  };

  const refreshCatalog = useCallback(async () => {
    if (catalogBusy.current) return;
    catalogBusy.current = true;
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      setCatalog(await getCatalogService().fetchManifestResult());
    } catch (cause) {
      setCatalogError(errorMessage(cause, 'Catálogo indisponível.'));
    } finally {
      catalogBusy.current = false;
      setCatalogLoading(false);
    }
  }, []);
  const openLibrary = useCallback(() => {
    setPopup('library');
    void refreshCatalog();
  }, [refreshCatalog]);
  useEffect(() => {
    if (params.openLibrary !== '1' || libraryParamHandled.current) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      libraryParamHandled.current = true;
      openLibrary();
    });
    return () => { active = false; };
  }, [openLibrary, params.openLibrary]);

  const showScore = useCallback((parsed: Hymn, name: string) => {
    playbackRequest.current += 1;
    setStartingPlayback(false);
    const fallbackTitle = name.replace(/\.(mxl|musicxml|xml)$/i, '').replace(/[-_]+/g, ' ').trim();
    const resolved = parsed.title && parsed.title !== 'Partitura sem título'
      ? parsed
      : { ...parsed, title: fallbackTitle || 'Partitura' };
    loadHymn(resolved);
    setPdf(null);
    setCatalogSelection(null);
    setFileInfo(name);
    setManualPage({ page: 0, observedMeasure: null });
    setError(null);
    setPopup(null);
  }, [loadHymn]);
  const showPdf = useCallback((selection: PdfSelection, name: string) => {
    playbackRequest.current += 1;
    setStartingPlayback(false);
    setPdf(selection);
    setFileInfo(name);
    setError(null);
    setPopup(null);
  }, []);
  useEffect(() => () => {
    if (pdf?.revoke) URL.revokeObjectURL(pdf.uri);
  }, [pdf]);

  const openShelfFile = useCallback(async (entry: ShelfEntry) => {
    const file = await openShelfDocument(entry);
    if (entry.kind === 'pdf') {
      if (Platform.OS === 'web' && file instanceof Response) {
        showPdf({ uri: URL.createObjectURL(await file.blob()), revoke: true }, entry.name);
      } else {
        showPdf({ uri: entry.uri }, entry.name);
      }
      return;
    }
    const parsed = entry.kind === 'mxl' ? parseMxl(await file.arrayBuffer()) : parseMusicXml(await file.text());
    showScore(parsed, entry.name);
  }, [showPdf, showScore]);

  const openFile = useCallback(async (operation: () => Promise<void>) => {
    if (openBusy.current) return;
    openBusy.current = true;
    setOpening(true);
    setError(null);
    try {
      await operation();
    } catch (cause) {
      setError(errorMessage(cause, 'Não foi possível abrir o arquivo.'));
    } finally {
      openBusy.current = false;
      setOpening(false);
    }
  }, []);

  const openExample = useCallback(() => openFile(async () => {
    showScore(parseMusicXml(FIXTURE_MUSICXML), 'Partitura de exemplo');
  }), [openFile, showScore]);

  useEffect(() => {
    const uri = params.fileUri;
    const source = params.source;
    const token = uri || source;
    if (!token || token === lastRouteSource.current) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      lastRouteSource.current = token;
      if (source === 'example') return openExample();
      if (!uri) return;
      const name = params.fileName ?? 'Partitura local';
      const extension = name.split('.').pop()?.toLowerCase();
      const kind = extension === 'pdf' ? 'pdf' : extension === 'mxl' ? 'mxl' : 'musicxml';
      return openFile(() => openShelfFile({ id: uri, name, uri, kind }));
    });
    return () => { active = false; };
  }, [openExample, openFile, openShelfFile, params.fileName, params.fileUri, params.source]);

  useEffect(() => {
    let active = true;
    void loadShelf().then((items) => {
      if (active) setShelfItems(items);
    }).catch(() => {
      if (active) setError('Não foi possível carregar a estante local.');
    });
    return () => { active = false; };
  }, []);

  const pickFile = () => openFile(async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'application/vnd.recordare.musicxml+xml', 'application/vnd.recordare.musicxml', 'application/xml', 'text/xml', 'application/octet-stream'],
      copyToCacheDirectory: true,
      base64: false,
    });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    const extension = asset.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['xml', 'musicxml', 'hmx', 'mxl', 'pdf'].includes(extension)) throw new Error('Selecione MusicXML, MXL ou PDF.');
    const entry = await storeShelfDocument(asset, extension === 'pdf' ? 'pdf' : extension === 'mxl' ? 'mxl' : 'musicxml');
    const next = [entry, ...shelfItems];
    await saveShelf(next);
    setShelfItems(next);
    await openShelfFile(entry);
  });

  const openCatalogScore = (id: string, title: string) => openFile(async () => {
    if (!catalog) return;
    const service = getCatalogService();
    const item = catalog.manifest.hymns.find((hymn) => hymn.id === id);
    if (!item) throw new Error('Peça não encontrada no hinário selecionado.');
    const [bytes, interpretation] = await Promise.all([
      service.readHymnScore(catalog.manifest, id),
      service.loadHymnInterpretation(catalog.manifest, id),
    ]);
    const parsed = parseMxl(bytes.slice().buffer, { source: `catálogo ${catalog.manifest.version}/${id}/score.mxl` });
    showScore({ ...applyMaestroInterpretation(parsed, interpretation, id), title, number: item.number }, title);
    setCatalogSelection({ id, title, hasPdf: !!item.pdf, number: item.number, kind: item.kind });
  });
  const openCatalogPdf = (id: string, title: string, book: boolean) => openFile(async () => {
    if (!catalog) return;
    const service = getCatalogService();
    const uri = await (book ? service.downloadBookPdf(catalog.manifest, id) : service.downloadHymnPdf(catalog.manifest, id));
    if (book || catalogSelection?.id !== id) setCatalogSelection(null);
    showPdf({ uri, revoke: Platform.OS === 'web' && uri.startsWith('blob:') }, title);
  });

  useEffect(() => {
    if (!params.hymnalId || !params.hymnId) return;
    const routeToken = `catalog:${params.hymnalId}:${params.hymnId}:${params.openPdf === '1' ? 'pdf' : 'score'}`;
    if (lastRouteSource.current === routeToken) return;
    lastRouteSource.current = routeToken;
    let active = true;
    void openFile(async () => {
      const state = await getCatalogService().fetchManifestResult();
      if (!active) return;
      setCatalog(state);
      const edition = state.manifest.hymnals?.find((item) => item.id === params.hymnalId);
      const item = state.manifest.hymns.find((hymn) => hymn.id === params.hymnId && hymn.hymnalId === params.hymnalId);
      if (!edition || !item) throw new Error('Hino não pertence ao hinário selecionado.');
      const service = getCatalogService();
      const [bytes, interpretation] = await Promise.all([
        service.readHymnScore(state.manifest, item.id),
        service.loadHymnInterpretation(state.manifest, item.id),
      ]);
      if (!active) return;
      const parsed = parseMxl(bytes.slice().buffer, { source: `catálogo ${state.manifest.version}/${edition.id}/${item.id}/score.mxl` });
      showScore({ ...applyMaestroInterpretation(parsed, interpretation, item.id), title: item.title, number: item.number }, item.title);
      setCatalogSelection({ id: item.id, title: item.title, hasPdf: !!item.pdf, number: item.number, kind: item.kind });
      if (params.openPdf === '1' && item.pdf) {
        const uri = await service.downloadHymnPdf(state.manifest, item.id);
        if (!active) return;
        showPdf({ uri, revoke: Platform.OS === 'web' && uri.startsWith('blob:') }, `${item.title} — PDF`);
      }
    });
    return () => { active = false; };
  }, [openFile, params.hymnalId, params.hymnId, params.openPdf, showPdf, showScore]);

  const scoreNumber = catalogSelection?.number ?? hino?.number;
  const scoreHeading = pdf ? fileInfo ?? 'PDF' : hino
    ? `${scoreNumber ? `${catalogSelection?.kind === 'chorus' ? 'Coro' : 'Hino'} ${scoreNumber} · ` : ''}${hino.title}`
    : 'Estúdio Musical';

  useFocusEffect(useCallback(() => {
    if (Platform.OS === 'web') return;
    let active = true;
    setOrientationReady(false);
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE)
      .then(() => { if (active) setOrientationReady(true); })
      .catch(() => {
        if (active) {
          setError('Não foi possível aplicar a orientação paisagem. Reinstale o build de desenvolvimento do Estúdio.');
          setOrientationReady(true);
        }
      });
    return () => {
      active = false;
      void ScreenOrientation.unlockAsync().catch(() => undefined);
    };
  }, []));

  const togglePlayback = async () => {
    if (playback.isPlaying) {
      pause();
      return;
    }
    const request = ++playbackRequest.current;
    const instruments = new Set([preferences.playbackInstrument]);
    for (const voice of audibleVoices) {
      const override = preferences.voiceInstruments[voice];
      if (override) instruments.add(override);
    }
    setStartingPlayback(true);
    try {
      await audioPort.unlock();
      await Promise.all([...instruments].map((id) => audioPort.prepareInstrument(id)));
      if (playbackRequest.current === request) {
        // Reaplica o conjunto audível no próprio gesto de Play. Não depende do
        // ciclo posterior do useEffect para impedir que uma voz mutada vaze.
        setEnabledVoices(audibleVoices);
        play();
      }
    } catch (cause) {
      if (playbackRequest.current === request) setError(errorMessage(cause, 'Não foi possível preparar a reprodução.'));
    } finally {
      if (playbackRequest.current === request) setStartingPlayback(false);
    }
  };

  if (!orientationReady) return <View style={{ flex: 1, backgroundColor: palette.background }} />;

  return (
    <Screen testID="studio-screen" wide shell={false} scroll={false} contentStyle={styles.screen}>
      <View style={styles.toolbar}>
        <ToolButton testID="studio-home" label="Voltar ao início" icon={HouseIcon} onPress={() => router.replace('/')}/>
        <ToolButton testID="studio-open-library" label="Abrir estante de partituras" icon={BooksIcon} onPress={openLibrary} text={width >= 470 ? 'Estante' : undefined}/>
        <ToolButton testID="studio-open-settings" label="Configurações do Estúdio" icon={SlidersHorizontalIcon} disabled={!ready} onPress={openSettings} text={width >= 470 ? 'Configurar' : undefined}/>
        {catalogSelection?.hasPdf && hino && !pdf ? <ToolButton testID="studio-open-selected-hymn-pdf" label="Abrir PDF deste hino" icon={FilePdfIcon}
          disabled={opening} onPress={() => { void openCatalogPdf(catalogSelection.id, catalogSelection.title, false); }} text={width >= 900 ? 'PDF do hino' : undefined}/> : null}
        {catalogSelection?.hasPdf && hino && pdf ? <ToolButton testID="studio-return-to-selected-score" label="Voltar à partitura" icon={BookOpenIcon}
          onPress={() => setPdf(null)} text={width >= 900 ? 'Partitura' : undefined}/> : null}
        <View style={styles.transport}>
          <ToolButton testID="studio-go-to-start" label="Voltar ao começo" icon={SkipBackIcon} disabled={!hino} onPress={() => { playbackRequest.current += 1; setStartingPlayback(false); goToStart(); selectPage(0); }}/>
          <ToolButton testID="studio-play-toggle" label={playback.isPlaying ? 'Pausar reprodução' : 'Tocar partitura'} icon={playback.isPlaying ? PauseIcon : PlayIcon} primary disabled={!ready || !hino || startingPlayback} onPress={() => { void togglePlayback(); }}/>
        </View>
      </View>

      <View style={[styles.workspace, sideLayout ? styles.workspaceSide : null]} onLayout={(event) => setWorkspaceHeight(event.nativeEvent.layout.height)}>
        <View testID="studio-score-panel" style={[styles.scorePanel, { borderColor: palette.borderMuted, backgroundColor: palette.scoreSurface }]}>
          <View style={styles.scoreHeader}>
            <View style={styles.scoreTitle}>
              <AppText variant="label" numberOfLines={2} color={palette.scoreText}>{scoreHeading}</AppText>
            </View>
            {hino && !pdf ? <View style={styles.transport}>
              <ToolButton testID="studio-page-previous" label="Página anterior" icon={CaretLeftIcon} disabled={scorePage === 0} onPress={() => selectPage(Math.max(0, scorePage - 1))}/>
              <AppText variant="caption" color={palette.scoreMuted}>{Math.min(scorePage + 1, pageCount)}/{pageCount}</AppText>
              <ToolButton testID="studio-page-next" label="Próxima página" icon={CaretRightIcon} disabled={scorePage >= pageCount - 1} onPress={() => selectPage(Math.min(pageCount - 1, scorePage + 1))}/>
            </View> : null}
          </View>
          {startingPlayback ? <AppText variant="caption" color={palette.scoreMuted}>Preparando timbres…</AppText> : null}
          {error || playback.error || audioError ? <AppText accessibilityRole="alert" variant="caption" color={palette.error} numberOfLines={2}>{error ?? playback.error ?? audioError}</AppText> : null}
          <View style={styles.scoreViewport} onLayout={(event) => { setScoreWidth(event.nativeEvent.layout.width); setScoreHeight(event.nativeEvent.layout.height); }}>
            {pdf ? <StudioPdfPreview key={pdf.uri} uri={pdf.uri} name={fileInfo ?? 'PDF'} width={scoreWidth} zoom={preferences.scoreZoom} pageMode={preferences.pageMode}/> : hino ? (
              <ScrollView ref={scoreScrollRef} style={styles.scroll} contentContainerStyle={styles.verticalScore} nestedScrollEnabled>
                <ScrollView horizontal nestedScrollEnabled contentContainerStyle={styles.horizontalScore}>
                  <MusicStaff hymn={hino} transposition={0} activePosition={playback.activePosition} divisions={hino.divisions}
                    availableWidth={Math.max(200, scoreWidth || width - 24)} availableHeight={scoreHeight} zoom={preferences.scoreZoom} pageIndex={Math.min(scorePage, pageCount - 1)}
                    pageMode={preferences.pageMode} visibleVoices={visibleVoices}
                    orchestraMode={preferences.orchestraMode} voiceInstruments={preferences.voiceInstruments}
                    defaultInstrument={preferences.playbackInstrument}/>
                </ScrollView>
              </ScrollView>
            ) : (
              <AppPressable testID="studio-empty-score-open-library" accessibilityRole="button" onPress={openLibrary} style={({ pressed }) => [styles.emptyScore, { opacity: pressed ? 0.8 : 1 }]}>
                <BookOpenIcon size={34} color={palette.actionPrimary} weight="regular"/>
                <AppText variant="bodyStrong" color={palette.scoreText} center>Abrir estante de partituras</AppText>
              </AppPressable>
            )}
          </View>
        </View>

        <View testID="studio-keyboard-panel" style={[styles.keyboardPanel, sideLayout ? { width: Math.round(width * preferences.sideKeyboardRatio), alignSelf: 'center' } : null, { height: keyboardHeight, borderColor: palette.border, backgroundColor: palette.surface }]}>
          <View testID="studio-keyboard-resize-handle" accessible={Platform.OS === 'web' ? undefined : true} accessibilityRole="adjustable"
            accessibilityLabel="Altura do teclado" accessibilityValue={{ min: KEYBOARD_MIN_HEIGHT, max: keyboardMax, now: keyboardHeight }}
            accessibilityActions={[{ name: 'increment', label: 'Aumentar' }, { name: 'decrement', label: 'Diminuir' }]}
            onAccessibilityAction={(event) => adjustHeight(event.nativeEvent.actionName === 'increment' ? 10 : -10)}
            {...resizeResponder.panHandlers} style={styles.resizeHandle}>
            <View style={[styles.resizeGrip, { backgroundColor: palette.textMuted }]}/>
          </View>
          <View style={styles.keyboardHeader}>
            <AppText variant="label">Teclado</AppText>
            <View style={styles.transport}>
              <AppPressable accessibilityRole="button" accessibilityLabel="Oitava anterior" onPress={() => adjustOctave(-1)} disabled={!ready || preferences.octave <= 1} style={({ pressed }) => [styles.octaveButton, { borderColor: palette.borderMuted, opacity: pressed ? 0.7 : 1 }]}><AppText variant="button">−</AppText></AppPressable>
              <AppText variant="caption" color={palette.textMuted}>Dó{preferences.octave}</AppText>
              <AppPressable accessibilityRole="button" accessibilityLabel="Próxima oitava" onPress={() => adjustOctave(1)} disabled={!ready || preferences.octave >= 6} style={({ pressed }) => [styles.octaveButton, { borderColor: palette.borderMuted, opacity: pressed ? 0.7 : 1 }]}><AppText variant="button">+</AppText></AppPressable>
            </View>
          </View>
          <View testID="studio-keyboard-keys-area" style={styles.keysArea}>
            <VirtualKeyboard notes={notes} activeNoteIndex={null} activeNotes={activeNotes} showComputerKeys={showComputerKeys}
              computerKeyForNote={(note) => computerKeyForNote(note, preferences.octave)}
              onNotePress={(note) => noteOn(note, `touch:${midiNumber(note)}`)}
              onNoteRelease={(note) => noteOff(`touch:${midiNumber(note)}`)} showNoteNames={preferences.showNoteNames}/>
          </View>
        </View>
      </View>

      <LibraryPopup visible={popup === 'library'} onClose={() => setPopup(null)} onAddFile={() => { void pickFile(); }}
        onOpenExample={() => { void openExample(); }} onOpenDemoPdf={Platform.OS === 'web' ? () => showPdf({ uri: '/studio-music-pdf-example.pdf' }, 'PDF de demonstração') : undefined} onSelect={(entry) => { void openFile(() => openShelfFile(entry)); }}
        items={shelfItems} error={error} opening={opening} catalog={catalog?.manifest ?? null} catalogLoading={catalogLoading}
        catalogOffline={catalog?.offline ?? false} catalogError={catalogError} onRefresh={() => { void refreshCatalog(); }}
        onOpenCatalogScore={(id, title) => { void openCatalogScore(id, title); }}
        onOpenCatalogPdf={(id, title, book) => { void openCatalogPdf(id, title, book); }}
        selectedHymnId={catalogSelection?.id ?? null}/>
      {popup === 'settings' ? <StudioSettingsPopup visible value={draft} canSideLayout={canSideLayout} voices={voices}
        pending={hasChanges} saving={saving} error={settingsError} onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))}
        onClose={closeSettings} onConfirm={() => { void confirmSettings(); }}/> : null}
    </Screen>
  );
}

function ToolButton({ icon: Icon, label, testID, text, primary, disabled, onPress }: {
  icon: Icon;
  label: string;
  testID: string;
  text?: string;
  primary?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { palette } = useAppTheme();
  const ink = primary ? palette.actionPrimaryText : palette.text;
  return <AppPressable testID={testID} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [styles.toolButton, {
      backgroundColor: primary ? palette.actionPrimary : palette.surface,
      borderColor: primary ? palette.actionPrimary : palette.borderMuted,
      opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
    }]}>
    <Icon size={19} color={ink}/>
    {text ? <AppText variant="caption" color={ink}>{text}</AppText> : null}
  </AppPressable>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%', minHeight: 0, paddingHorizontal: space.xs, gap: space.xs },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  transport: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  toolButton: { minHeight: 44, minWidth: 44, flexDirection: 'row', gap: space.xs, paddingHorizontal: space.sm, borderRadius: radius.button, borderWidth: borderWidth.thin, justifyContent: 'center', alignItems: 'center' },
  workspace: { flex: 1, minHeight: 0, gap: space.xs },
  workspaceSide: { flexDirection: 'row', alignItems: 'stretch' },
  scorePanel: { flex: 1, minWidth: 0, minHeight: 0, borderRadius: radius.card, borderWidth: borderWidth.thin, padding: space.xs, gap: space.xs, overflow: 'hidden' },
  scoreHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.xs },
  scoreTitle: { flex: 1, minWidth: 0, paddingHorizontal: space.xs },
  scoreViewport: { flex: 1, minWidth: 0, minHeight: 0, borderRadius: radius.sm, overflow: 'hidden' },
  scroll: { flex: 1, minHeight: 0 },
  verticalScore: { flexGrow: 1, justifyContent: 'flex-start', minWidth: 0 },
  horizontalScore: { flexGrow: 1, justifyContent: 'center', alignItems: 'flex-start' },
  emptyScore: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.xs, padding: space.xs },
  keyboardPanel: { minWidth: 0, borderWidth: borderWidth.thin, borderRadius: radius.card, paddingHorizontal: space.xs, paddingBottom: space.xs, gap: space.xxs },
  keyboardHeader: { minHeight: 35, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.xs, paddingHorizontal: space.xxs },
  octaveButton: { minWidth: 36, minHeight: 34, borderWidth: borderWidth.thin, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  resizeHandle: { alignSelf: 'center', width: 66, height: 18, alignItems: 'center', justifyContent: 'center', cursor: 'ns-resize', touchAction: 'none' },
  resizeGrip: { width: 34, height: 5, borderRadius: radius.pill },
  keysArea: { flex: 1, minHeight: 0 },
});
