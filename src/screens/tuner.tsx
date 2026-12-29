import { requestRecordingPermissionsAsync, useAudioStream, type AudioStreamBuffer } from 'expo-audio';
import { useFocusEffect } from 'expo-router';
import { MicrophoneIcon } from 'phosphor-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { useAppTheme } from '@/features/settings/settings-context';
import { centsFromTarget, detectFundamental, frequencyForMidi, nearestNote, PitchTracker, type PitchReading } from '@/features/tuner/pitch';
import { DEFAULT_A4, loadA4, MAX_A4, MIN_A4, saveA4 } from '@/features/tuner/tuner-preferences';
import { TunerGauge } from '@/features/tuner/tuner-gauge';
import { TunerHistory, type HistoryPoint } from '@/features/tuner/tuner-history';
import { WebMicrophone } from '@/features/tuner/web-microphone';
import { layout, radius, shadowFor, space } from '@/theme/tokens';

type Mode = 'chromatic' | 'guitar' | 'violin';
type Status = 'idle' | 'requesting' | 'listening' | 'denied' | 'error';
const STRINGS = {
  guitar: [{ label: 'Mi2', midi: 40 }, { label: 'Lá2', midi: 45 }, { label: 'Ré3', midi: 50 }, { label: 'Sol3', midi: 55 }, { label: 'Si3', midi: 59 }, { label: 'Mi4', midi: 64 }],
  violin: [{ label: 'Sol3', midi: 55 }, { label: 'Ré4', midi: 62 }, { label: 'Lá4', midi: 69 }, { label: 'Mi5', midi: 76 }],
};

export function TunerScreen() {
  const { palette } = useAppTheme();
  const { width } = useWindowDimensions();
  const desktop = width >= 980;
  const [a4, setA4] = useState(DEFAULT_A4);
  const [mode, setMode] = useState<Mode>('chromatic');
  const [stringIndex, setStringIndex] = useState(0);
  const [status, setStatus] = useState<Status>('idle');
  const [reading, setReading] = useState<PitchReading | null>(null);
  const [signalFresh, setSignalFresh] = useState(false);
  const [inputLevel, setInputLevel] = useState(0);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [storageError, setStorageError] = useState(false);
  const active = useRef(false);
  const listening = useRef(false);
  const sampleWindow = useRef<number[]>([]);
  const lastAnalysis = useRef(-1);
  const tracker = useRef(new PitchTracker());
  const requestEpoch = useRef(0);
  const reference = useRef(a4);
  const targetMidi = useRef<number | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const saveVersion = useRef(0);
  const webCapture = useRef<WebMicrophone | null>(null);
  useEffect(() => {
    reference.current = a4;
  }, [a4]);
  useEffect(() => {
    targetMidi.current = mode === 'chromatic' ? null : STRINGS[mode][stringIndex]?.midi ?? null;
  }, [mode, stringIndex]);

  const onBuffer = useCallback((buffer: AudioStreamBuffer) => {
    if (!active.current || !listening.current) return;
    const pcm = new Float32Array(buffer.data);
    const stride = Math.max(1, Math.round(buffer.sampleRate / 12000));
    const window = sampleWindow.current;
    let energy = 0;
    let count = 0;
    for (let i = 0; i < pcm.length; i += stride * buffer.channels) {
      const sample = pcm[i];
      window.push(sample);
      energy += sample * sample;
      count++;
    }
    if (window.length > 2048) window.splice(0, window.length - 2048);
    if (window.length < 2048 || buffer.timestamp - lastAnalysis.current < 0.12) return;
    lastAnalysis.current = buffer.timestamp;
    setInputLevel(Math.min(1, Math.sqrt(energy / Math.max(1, count)) * 12));
    const detected = detectFundamental(Float32Array.from(window), buffer.sampleRate / stride);
    const tracked = tracker.current.update(detected, buffer.timestamp);
    const note = tracked.frequency ? nearestNote(tracked.frequency, reference.current) : null;
    const target = targetMidi.current === null ? null : frequencyForMidi(targetMidi.current, reference.current);
    const deviation = note ? target === null ? note.cents : centsFromTarget(note.frequency, target) : null;
    setReading(note);
    setSignalFresh(tracked.fresh);
    setHistory((previous) => [...previous.slice(-89), tracked.fresh ? deviation : null]);
  }, []);
  const { stream } = useAudioStream({ sampleRate: 48000, channels: 1, encoding: 'float32', onBuffer });

  useEffect(() => {
    let mounted = true;
    loadA4().then((value) => { if (mounted) setA4(value); }).catch(() => { if (mounted) setStorageError(true); });
    return () => { mounted = false; };
  }, []);
  const stopCapture = useCallback(() => {
    requestEpoch.current += 1;
    listening.current = false;
    webCapture.current?.stop();
    stream?.stop();
    sampleWindow.current = [];
    tracker.current.reset();
    setReading(null);
    setSignalFresh(false);
    setInputLevel(0);
    setStatus('idle');
  }, [stream]);
  const startListening = useCallback(async () => {
    if (listening.current) return;
    const epoch = ++requestEpoch.current;
    setStatus('requesting');
    try {
      if (Platform.OS === 'web') {
        sampleWindow.current = [];
        tracker.current.reset();
        lastAnalysis.current = -1;
        listening.current = true;
        webCapture.current ??= new WebMicrophone();
        await webCapture.current.start(onBuffer);
        if (!active.current || epoch !== requestEpoch.current) {
          listening.current = false;
          webCapture.current.stop();
          return;
        }
        setStatus('listening');
        return;
      }
      const permission = await requestRecordingPermissionsAsync();
      if (!active.current || epoch !== requestEpoch.current) return;
      if (!permission.granted) { setStatus('denied'); return; }
      sampleWindow.current = [];
      tracker.current.reset();
      lastAnalysis.current = -1;
      listening.current = true;
      await stream.start();
      if (!active.current || epoch !== requestEpoch.current) { listening.current = false; stream.stop(); return; }
      setStatus('listening');
    } catch (error) {
      listening.current = false;
      webCapture.current?.stop();
      stream?.stop();
      if (active.current) setStatus(error instanceof Error && ['NotAllowedError', 'PermissionDeniedError'].includes(error.name) ? 'denied' : 'error');
    }
  }, [onBuffer, stream]);
  useFocusEffect(useCallback(() => {
    active.current = true;
    void startListening();
    return () => {
      active.current = false;
      stopCapture();
      setHistory([]);
    };
  }, [startListening, stopCapture]));
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onVisibility = () => {
      if (document.hidden) stopCapture();
      else if (active.current) void startListening();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [startListening, stopCapture]);
  const changeA4 = (delta: number) => {
    const next = Math.max(MIN_A4, Math.min(MAX_A4, a4 + delta));
    setA4(next);
    setReading((current) => current ? nearestNote(current.frequency, next) : null);
    setHistory([]);
    const version = ++saveVersion.current;
    const save = saveQueue.current.catch(() => undefined).then(() => saveA4(next));
    saveQueue.current = save;
    save.then(
      () => { if (saveVersion.current === version) setStorageError(false); },
      () => { if (saveVersion.current === version) setStorageError(true); },
    );
  };

  const selectedString = mode === 'chromatic' ? null : STRINGS[mode][stringIndex];
  const targetFrequency = selectedString ? frequencyForMidi(selectedString.midi, a4) : null;
  const cents = reading ? targetFrequency === null ? reading.cents : centsFromTarget(reading.frequency, targetFrequency) ?? 0 : 0;
  const tuned = reading !== null && signalFresh && Math.abs(cents) <= 5;
  const changeMode = (value: Mode) => {
    setMode(value);
    setStringIndex(0);
    setHistory([]);
  };
  const changeString = (index: number) => {
    setStringIndex(index);
    setHistory([]);
  };
  const statusLabel = status === 'denied'
    ? 'Permissão negada'
    : status === 'error'
      ? 'Erro no microfone'
      : status === 'requesting'
        ? 'Pedindo acesso'
        : reading && !signalFresh
          ? 'Sinal fraco'
          : tuned
            ? 'Afinado'
            : status === 'listening'
              ? reading ? 'Ajustando' : 'Aguardando nota'
              : 'Aguardando';
  const statusColor = status === 'denied' || status === 'error'
    ? palette.error
    : tuned
      ? palette.success
      : status === 'listening'
        ? palette.actionPrimary
        : palette.textMuted;

  return <Screen testID="tuner-screen" wide contentStyle={styles.content}>
    <View style={styles.heading}>
      <AppText variant="overline" color={palette.link}>Escuta e afinação</AppText>
      <AppText variant="title" accessibilityRole="header">Afinador</AppText>
      <AppText variant="body" color={palette.textMuted}>A escuta começa ao abrir. Toque uma nota de cada vez; escolha uma corda se quiser uma meta específica.</AppText>
    </View>
    <View style={[styles.layoutGrid, desktop ? styles.layoutDesktop : null]}>
    <View style={styles.primaryColumn}>
    <View style={[styles.card, styles.heroCard, { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: palette.borderWidth, boxShadow: shadowFor(palette) }]}>
      <View style={styles.heroTop}>
        <AppText variant="label" color={palette.textMuted}>Lá4 = {a4} Hz</AppText>
        <View
          testID="tuner-status"
          accessibilityLiveRegion="polite"
          style={[styles.statusPill, { borderColor: statusColor, backgroundColor: palette.surfaceMuted }]}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <AppText variant="caption" color={palette.text}>{statusLabel}</AppText>
        </View>
      </View>
      <View style={styles.options}>{([['chromatic', 'Cromático'], ['guitar', 'Violão'], ['violin', 'Violino']] as const).map(([value, label]) => <AppPressable key={value} testID={`tuner-mode-${value}`} accessibilityRole="radio" accessibilityState={{ checked: mode === value }} onPress={() => changeMode(value)} style={() => [styles.option, { borderColor: palette.border, borderWidth: palette.borderWidth, backgroundColor: mode === value ? palette.actionPrimary : palette.surface }]}><AppText variant="button" color={mode === value ? palette.actionPrimaryText : palette.text}>{label}</AppText></AppPressable>)}</View>
      {mode !== 'chromatic' ? <View style={styles.options}>{STRINGS[mode].map((string, index) => <AppPressable key={`${string.label}-${index}`} testID={`tuner-string-${index}`} accessibilityRole="radio" accessibilityLabel={`Corda ${string.label}`} accessibilityState={{ checked: stringIndex === index }} onPress={() => changeString(index)} style={() => [styles.stringOption, { borderColor: palette.border, borderWidth: palette.borderWidth, backgroundColor: stringIndex === index ? palette.actionPrimary : palette.surface }]}><AppText variant="label" color={stringIndex === index ? palette.actionPrimaryText : palette.text}>{string.label}</AppText></AppPressable>)}</View> : null}
      <AppText testID="tuner-target" variant="caption" color={palette.textMuted} center>{selectedString ? `Meta: corda ${selectedString.label} · calculada automaticamente` : 'Meta: nota cromática mais próxima'}</AppText>
      <TunerGauge cents={cents} hasReading={reading !== null && signalFresh} />
      <View style={styles.notePanel}>
        <AppText testID="tuner-note" variant="musicalDisplay" center adjustsFontSizeToFit numberOfLines={1} color={reading && !signalFresh ? palette.textMuted : palette.text} style={styles.note}>{reading ? `${reading.note}${reading.octave}` : '—'}</AppText>
        <AppText testID="tuner-frequency" variant="bodyStrong" center color={palette.textMuted}>{reading ? `${reading.frequency.toFixed(1)} Hz${signalFresh ? '' : ' · última leitura'}` : status === 'listening' ? 'Aproxime o instrumento do microfone' : 'Aguardando microfone'}</AppText>
      </View>
      {status === 'listening' ? <View style={styles.inputRow}>
        <AppText variant="caption" color={palette.textMuted}>Entrada</AppText>
        <View testID="tuner-input-level" accessibilityLabel={`Nível do microfone ${Math.round(inputLevel * 100)} por cento`} style={[styles.inputTrack, { backgroundColor: palette.surfaceMuted, borderColor: palette.borderMuted }]}>
          <View style={[styles.inputFill, { width: `${Math.max(2, inputLevel * 100)}%`, backgroundColor: inputLevel >= 0.06 ? palette.success : palette.error }]} />
        </View>
        <AppText variant="caption" color={palette.textMuted}>{inputLevel >= 0.06 ? 'Sinal' : 'Baixo'}</AppText>
      </View> : null}
      <View style={[styles.centsPanel, { backgroundColor: tuned ? palette.success : palette.surfaceMuted, borderColor: tuned ? palette.success : palette.borderMuted }]}>
        <AppText testID="tuner-cents" variant="subheading" center color={tuned ? palette.actionPrimaryText : palette.text}>{reading ? `${cents > 0 ? '+' : ''}${Math.round(cents)} cents · ${!signalFresh ? 'Sinal fraco' : tuned ? 'Afinado' : Math.abs(cents) > 50 ? 'Fora da faixa' : cents < 0 ? 'Abaixo' : 'Acima'}` : 'Desvio — cents'}</AppText>
      </View>
      <View style={[styles.historyPanel, { borderColor: palette.borderMuted }]}>
        <AppText variant="label">Histórico do desvio</AppText>
        <AppText variant="caption" color={palette.textMuted}>Centro = afinado · bordas = fora da faixa</AppText>
        <TunerHistory points={history} />
      </View>
    </View>
    </View>
    <View style={styles.sideColumn}>
    {Platform.OS === 'web' ? <AppText variant="caption" color={palette.textMuted}>Permita o microfone no navegador. Use HTTPS ou localhost.</AppText> : null}
    {status === 'denied' || status === 'error' ? <View style={[styles.card, { backgroundColor: palette.dangerBg, borderColor: palette.error, borderWidth: palette.borderWidth }]}>
      <AppText testID={status === 'denied' ? 'tuner-permission-denied' : 'tuner-microphone-error'} variant="body" color={palette.dangerFg}>{status === 'denied' ? 'Microfone sem permissão. Autorize nas configurações do navegador ou aparelho e tente novamente.' : 'Não foi possível iniciar o microfone. No navegador, confira HTTPS ou localhost e toque em tentar novamente.'}</AppText>
      <AppPressable testID="tuner-retry-button" accessibilityRole="button" accessibilityLabel="Tentar acessar microfone novamente" onPress={() => { void startListening(); }} style={() => [styles.listenButton, { backgroundColor: palette.actionPrimary, borderColor: palette.border, borderWidth: palette.borderWidth }]}><MicrophoneIcon size={22} color={palette.actionPrimaryText} weight="regular" /><AppText variant="button" color={palette.actionPrimaryText}>Tentar novamente</AppText></AppPressable>
    </View> : null}
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border, borderWidth: palette.borderWidth }]}>
      <AppText variant="subheading">Referência Lá4</AppText>
      <View style={styles.reference}>
        <AppPressable testID="tuner-a4-decrease" accessibilityRole="button" accessibilityLabel="Diminuir referência" onPress={() => changeA4(-1)} style={() => [styles.stepButton, { borderColor: palette.border, borderWidth: palette.borderWidth }]}><AppText variant="button">−</AppText></AppPressable>
        <AppText testID="tuner-a4" variant="heading">{a4} Hz</AppText>
        <AppPressable testID="tuner-a4-increase" accessibilityRole="button" accessibilityLabel="Aumentar referência" onPress={() => changeA4(1)} style={() => [styles.stepButton, { borderColor: palette.border, borderWidth: palette.borderWidth }]}><AppText variant="button">+</AppText></AppPressable>
      </View>
      <AppText variant="caption" color={palette.textMuted} center>De {MIN_A4} a {MAX_A4} Hz · salvo neste aparelho</AppText>
      {storageError ? <AppText variant="caption" color={palette.dangerFg}>Não foi possível salvar a referência neste aparelho.</AppText> : null}
    </View>
    </View>
    </View>
  </Screen>;
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 1120, alignSelf: 'center', gap: space.xl },
  layoutGrid: { width: '100%', gap: space.xl },
  layoutDesktop: { flexDirection: 'row', alignItems: 'flex-start' },
  primaryColumn: { flex: 1.25, minWidth: 0, gap: space.md },
  sideColumn: { flex: 0.75, minWidth: 0, gap: space.md },
  heading: { gap: space.sm },
  card: { borderRadius: radius.card, padding: space.lg, gap: space.md, backgroundColor: 'transparent' },
  heroCard: { padding: space.md, gap: space.xs },
  heroTop: { paddingHorizontal: space.xs, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm },
  statusPill: { minHeight: layout.minTouchTarget, borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: space.md, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  statusDot: { width: 9, height: 9, borderRadius: radius.pill },
  notePanel: { paddingVertical: space.xs, paddingHorizontal: space.xs, gap: space.xs },
  note: { width: '100%' },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.sm },
  inputTrack: { flex: 1, height: 10, borderWidth: 1, borderRadius: radius.pill, overflow: 'hidden' },
  inputFill: { height: '100%', borderRadius: radius.pill },
  centsPanel: { alignSelf: 'center', maxWidth: '100%', borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: space.xl, paddingVertical: space.sm },
  historyPanel: { borderTopWidth: 2, paddingTop: space.md, gap: space.xs },
  listenButton: { minHeight: layout.minTouchTarget, padding: space.md, borderRadius: radius.button, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  option: { minHeight: layout.minTouchTarget, borderRadius: radius.chip, paddingHorizontal: space.md, paddingVertical: space.sm, justifyContent: 'center' },
  stringOption: { minHeight: layout.minTouchTarget, minWidth: 56, borderRadius: radius.chip, paddingHorizontal: space.md, paddingVertical: space.sm, alignItems: 'center', justifyContent: 'center' },
  reference: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xl, flexWrap: 'wrap' },
  stepButton: { width: layout.minTouchTarget, height: layout.minTouchTarget, alignItems: 'center', justifyContent: 'center', borderRadius: radius.button },
});
