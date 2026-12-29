import { Pause, Play } from 'lucide-react-native';
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useFocusEffect } from 'expo-router';
import {
  GestureHandlerRootView,
  PanGestureHandler,
  State,
} from 'react-native-gesture-handler';

import { AppPressable } from '@/components/app-pressable';
import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { useAppTheme } from '@/features/settings/settings-context';
import { createMetronomeEngine, type MetronomeEngine } from '@/features/metronome';
import {
  DEFAULT_BPM,
  loadMetronomePreferences,
  MAX_BPM,
  MIN_BPM,
  saveMetronomePreferences,
} from '@/features/metronome/metronome-preferences';
import {
  borderWidth,
  layout,
  radius,
  shadowFor,
  space,
  typography,
} from '@/theme/tokens';

/** Pixels verticais de arrasto para cada BPM a mais ou a menos. */
const DRAG_PIXELS_PER_BPM = 14;

export function MetronomeScreen() {
  const { palette, settings } = useAppTheme();
  const { width } = useWindowDimensions();
  const desktop = width >= 980;

  const [bpm, setBpmState] = useState(DEFAULT_BPM);
  const [beatsPerMeasure, setBeatsPerMeasureState] = useState(4);
  const [subdivision, setSubdivisionState] = useState(1);
  const [status, setStatusState] = useState<'stopped' | 'playing'>('stopped');
  const [storageError, setStorageError] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [pulseAccent, setPulseAccent] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(1);

  const engineRef = useRef<MetronomeEngine | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startY: number;
    baseBpm: number;
  }>({ active: false, startY: 0, baseBpm: DEFAULT_BPM });

  const [pulseScale] = useState(() => new Animated.Value(1));

  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const saveVersion = useRef(0);

  const startFlash = useCallback(
    (isAccent: boolean) => {
      setPulseAccent(isAccent);
      if (settings.reduceMotion) {
        return;
      }
      pulseScale.setValue(1);
      Animated.timing(pulseScale, {
        toValue: 1.07,
        duration: 90,
        useNativeDriver: true,
      }).start(() => {
        Animated.timing(pulseScale, {
          toValue: 1,
          duration: 90,
          useNativeDriver: true,
        }).start();
      });
    },
    [settings, pulseScale],
  );

  const startFlashRef = useRef(startFlash);
  useEffect(() => { startFlashRef.current = startFlash; }, [startFlash]);

  const savePrefs = useCallback(
    (next: {
      bpm: number;
      beatsPerMeasure: number;
      subdivision: number;
    }) => {
      const version = ++saveVersion.current;
      const save = saveQueue.current
        .catch(() => undefined)
        .then(() => saveMetronomePreferences(next));
      saveQueue.current = save;
      save.then(
        () => {
          if (saveVersion.current === version) setStorageError(false);
        },
        () => {
          if (saveVersion.current === version) setStorageError(true);
        },
      );
    },
    [],
  );

  const applyPreferences = useCallback(
    (next: {
      bpm: number;
      beatsPerMeasure: number;
      subdivision: number;
    }) => {
      setBpmState(next.bpm);
      setBeatsPerMeasureState(next.beatsPerMeasure);
      setSubdivisionState(next.subdivision);
      const engine = engineRef.current;
      if (!engine) return;
      engine.setBpm(next.bpm);
      engine.setBeatsPerMeasure(next.beatsPerMeasure);
      engine.setSubdivision(next.subdivision);
    },
    [],
  );

  useEffect(() => {
    let active = true;
    loadMetronomePreferences().then((preferences) => {
      if (!active) return;
      applyPreferences(preferences);
    });
    return () => {
      active = false;
    };
  }, [applyPreferences]);

  // O motor é independente de React: cria uma única vez e anexa os handlers
  // de pulso e de status aqui, depois de o tema estar disponível.
  useEffect(() => {
    const engine = engineRef.current ?? createMetronomeEngine();
    engineRef.current = engine;
    engine.setTickHandler((event) => {
      setCurrentBeat(event.beat);
      startFlashRef.current(event.isAccent);
    });
    engine.setStatusHandler((nextStatus) => {
      setStatusState(nextStatus);
    });
    engine.setErrorHandler(setAudioError);
    return () => {
      engineRef.current = null;
      engine.dispose();
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      return () => {
        // Para ao perder o foco (usuário navega para outra tela): não deixa
        // o pulso rodando quando a tela não está visível (reprodução em
        // segundo plano vem em fase própria).
        engineRef.current?.stop();
      };
    }, []),
  );

  const changeBpm = useCallback(
    (delta: number) => {
      const next = Math.min(MAX_BPM, Math.max(MIN_BPM, bpm + delta));
      setBpmState(next);
      const engine = engineRef.current;
      if (engine) engine.setBpm(next);
      void savePrefs({
        bpm: next,
        beatsPerMeasure,
        subdivision,
      });
    },
    [engineRef, bpm, beatsPerMeasure, subdivision, savePrefs],
  );

  const changeBeats = useCallback(
    (delta: number) => {
      const next = Math.min(16, Math.max(1, beatsPerMeasure + delta));
      setBeatsPerMeasureState(next);
      const engine = engineRef.current;
      if (engine) engine.setBeatsPerMeasure(next);
      void savePrefs({
        bpm,
        beatsPerMeasure: next,
        subdivision,
      });
    },
    [engineRef, bpm, beatsPerMeasure, subdivision, savePrefs],
  );

  const changeSubdivision = useCallback(
    (next: number) => {
      setSubdivisionState(next);
      const engine = engineRef.current;
      if (engine) engine.setSubdivision(next);
      void savePrefs({ bpm, beatsPerMeasure, subdivision: next });
    },
    [engineRef, bpm, beatsPerMeasure, savePrefs],
  );

  const togglePlay = useCallback(() => {
    const engine = engineRef.current;
    if (engine) engine.toggle();
  }, [engineRef]);

  const tapTempo = useCallback(() => {
    const now =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    const engine = engineRef.current;
    if (!engine) return;
    const detected = engine.tap(now);
    if (detected !== null) {
      setBpmState(detected);
      void savePrefs({
        bpm: detected,
        beatsPerMeasure,
        subdivision,
      });
    }
  }, [engineRef, beatsPerMeasure, subdivision, savePrefs]);

  const onGestureEvent = useCallback(
    (event: { nativeEvent: { translationY: number } }) => {
      const { translationY } = event.nativeEvent;
      const drag = dragRef.current;
      if (!drag) return;
      if (!drag.active) {
        drag.active = true;
        drag.startY = translationY;
        drag.baseBpm = bpm;
        return;
      }
      const delta = Math.round((translationY - drag.startY) / -DRAG_PIXELS_PER_BPM);
      const next = Math.min(MAX_BPM, Math.max(MIN_BPM, drag.baseBpm + delta));
      setBpmState(next);
      const engine = engineRef.current;
      if (engine) engine.setBpm(next);
    },
    [engineRef, bpm],
  );

  const isPlaying = status === 'playing';
  const accentBeat = currentBeat === 1;

  return (
    <GestureHandlerRootView style={styles.root}>
      <Screen testID="metronome-screen" wide contentStyle={styles.content}>
        <View style={[styles.layoutGrid, desktop ? styles.layoutDesktop : null]}>
        <View style={styles.primaryColumn}>
        <View style={styles.header}>
          <AppText variant="overline" color={palette.textMuted}>
            Pulso do estudo
          </AppText>
          <AppText variant="title" accessibilityRole="header">
            Metrônomo
          </AppText>
          <AppText variant="body" color={palette.textMuted}>
            {beatsPerMeasure} tempos por compasso · {subdivision} subdivisão{subdivision > 1 ? 's' : ''}
          </AppText>
        </View>

        {/* Pulso visual grande que acompanha o som do clique. */}
        <View style={styles.pulsePanel}>

          <View style={styles.pulseWrapper}>
            <Animated.View
              testID="metronome-pulse"
              accessibilityRole="timer"
              accessibilityLabel={`Pulso do metrônomo, batida ${currentBeat}`}
              style={[
                styles.pulse,
                {
                  borderWidth: palette.borderWidth,
                  borderColor: palette.border,
                  boxShadow: shadowFor(palette),
                  backgroundColor: pulseAccent ? palette.actionPrimary : settings.highContrast ? palette.border : palette.surfaceMuted,
                  transform: [{ scale: pulseScale }],
                },
              ]}>
              <AppText
                testID="metronome-pulse-beat"
                variant="numeric"
                center
                style={[
                  styles.pulseBeat,
                  {
                    color: pulseAccent
                      ? palette.actionPrimaryText
                      : palette.text,
                  },
                ]}>
                {currentBeat}
              </AppText>
            </Animated.View>
          </View>
          <AppText variant="caption" color={palette.textMuted} center>
            {accentBeat ? 'Acento no 1º tempo' : `Batida ${currentBeat}`}
          </AppText>
        </View>

        {/* Controles principais. */}
        <View style={styles.controls}>
          <AppPressable
            testID="metronome-play-pause"
            accessibilityRole="button"
            accessibilityLabel={
              isPlaying ? 'Parar metrônomo' : 'Iniciar metrônomo'
            }
            onPress={togglePlay}
            style={() => [
              styles.playButton,
              {
                backgroundColor: palette.actionPrimary,
                borderColor: palette.border,
                borderWidth: palette.borderWidth,
                boxShadow: shadowFor(palette),
              },
            ]}
          >
            {isPlaying ? (
              <Pause
                size={26}
                color={palette.actionPrimaryText}
                strokeWidth={2.6}
              />
            ) : (
              <Play
                size={26}
                color={palette.actionPrimaryText}
                strokeWidth={2.6}
              />
            )}
            <AppText variant="button" color={palette.actionPrimaryText}>
              {isPlaying ? 'Parar' : 'Iniciar'}
            </AppText>
          </AppPressable>

          <AppPressable
            testID="metronome-tap"
            accessibilityRole="button"
            accessibilityLabel="Toque no ritmo para descobrir o BPM"
            onPress={tapTempo}
            style={() => [
              styles.tapButton,
              { borderColor: palette.border, borderWidth: palette.borderWidth },
            ]}
          >
            <AppText variant="button" color={palette.text}>
              Toque no ritmo
            </AppText>
          </AppPressable>
        </View>
        {audioError ? <AppText accessibilityRole="alert" color={palette.dangerFg}>{audioError}</AppText> : null}

        {/* BPM: − / número (arrastável) / +. */}
        <View style={styles.bpmPanel}>
          <AppPressable
            testID="metronome-bpm-decrease"
            accessibilityRole="button"
            accessibilityLabel="Diminuir BPM"
            onPress={() => changeBpm(-1)}
            style={() => [
              styles.stepButton,
              { borderColor: palette.border, borderWidth: palette.borderWidth },
            ]}
          >
            <AppText variant="button">−</AppText>
          </AppPressable>

          <PanGestureHandler
            testID="metronome-bpm-drag"
            onGestureEvent={onGestureEvent}
            onHandlerStateChange={(event) => {
              const { state } = event.nativeEvent;
              if (
                state === State.END ||
                state === State.FAILED ||
                state === State.CANCELLED
              ) {
                const drag = dragRef.current;
                if (drag) drag.active = false;
                if (state === State.END) {
                  void savePrefs({ bpm: engineRef.current?.getState().bpm ?? bpm, beatsPerMeasure, subdivision });
                }
              }
            }}
          >
            <Animated.View
              style={[
                styles.dragSurface,
                {
                  borderColor: palette.borderMuted,
                  borderWidth: borderWidth.thin,
                  backgroundColor: palette.surfaceMuted,
                  boxShadow: shadowFor(palette),
                },
              ]}>
              <AppText
                testID="metronome-bpm"
                variant="musicalDisplay"
                center
                style={styles.bpmNumber}
              >
                {bpm}
              </AppText>
            </Animated.View>
          </PanGestureHandler>

          <AppPressable
            testID="metronome-bpm-increase"
            accessibilityRole="button"
            accessibilityLabel="Aumentar BPM"
            onPress={() => changeBpm(1)}
            style={() => [
              styles.stepButton,
              { borderColor: palette.border, borderWidth: palette.borderWidth },
            ]}
          >
            <AppText variant="button">+</AppText>
          </AppPressable>
        </View>

        <AppText variant="caption" color={palette.textMuted} center>
          Arraste o número para ajustar · {MIN_BPM} a {MAX_BPM} BPM
        </AppText>
        </View>
        <View style={[styles.settingsColumn, desktop ? styles.settingsColumnDesktop : null]}>
        {/* Compasso com acento no primeiro tempo. */}
        <View style={styles.settingsRow}>
          <View style={styles.stepper}>
            <AppPressable
              testID="metronome-beats-decrease"
              accessibilityRole="button"
              accessibilityLabel="Diminuir batidas por compasso"
              onPress={() => changeBeats(-1)}
              style={() => [
                styles.stepButton,
                { borderColor: palette.border, borderWidth: palette.borderWidth },
              ]}
            >
              <AppText variant="button">−</AppText>
            </AppPressable>
            <AppText testID="metronome-beats" variant="heading" center>
              {beatsPerMeasure}
            </AppText>
            <AppPressable
              testID="metronome-beats-increase"
              accessibilityRole="button"
              accessibilityLabel="Aumentar batidas por compasso"
              onPress={() => changeBeats(1)}
              style={() => [
                styles.stepButton,
                { borderColor: palette.border, borderWidth: palette.borderWidth },
              ]}
            >
              <AppText variant="button">+</AppText>
            </AppPressable>
          </View>
          <View style={styles.settingsCopy}>
            <AppText variant="bodyStrong">Compasso</AppText>
            <AppText variant="caption" color={palette.textMuted}>
              {beatsPerMeasure} por compasso · acento no 1º tempo
            </AppText>
          </View>
        </View>

        {/* Subdivisão por batida. */}
        <View style={styles.settingsRow}>
          <AppText variant="bodyStrong">Subdivisão</AppText>
          <View style={styles.subdivisionOptions}>
            {[1, 2, 3, 4].map((value) => (
              <AppPressable
                key={value}
                testID={`metronome-subdivision-${value}`}
                accessibilityRole="button"
                accessibilityLabel={`Subdivisão ${value}`}
                accessibilityState={{ checked: subdivision === value }}
                onPress={() => changeSubdivision(value)}
                style={() => [
                  styles.subdivisionOption,
                  {
                    borderColor: palette.border,
                    borderWidth: palette.borderWidth,
                    backgroundColor:
                      subdivision === value
                        ? palette.actionPrimary
                        : palette.surface,
                  },
                ]}>
                <AppText
                  variant="button"
                  color={
                    subdivision === value
                      ? palette.actionPrimaryText
                      : palette.text
                  }>
                  {value}×
                </AppText>
              </AppPressable>
            ))}
          </View>
          <AppText variant="caption" color={palette.textMuted}>
            Subdivisões por batida
          </AppText>
        </View>

        <AppText variant="caption" color={palette.textMuted} center>
          Preferência salva neste aparelho
        </AppText>
        {storageError ? (
          <AppText variant="caption" color={palette.dangerFg} center>
            Não foi possível salvar a preferência neste aparelho.
          </AppText>
        ) : null}
        </View>
        </View>
      </Screen>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { width: '100%', maxWidth: 1120, alignSelf: 'center', gap: space.xl },
  layoutGrid: { gap: space.xl, width: '100%' },
  layoutDesktop: { flexDirection: 'row', alignItems: 'flex-start' },
  primaryColumn: { flex: 1.15, minWidth: 0, gap: space.xl },
  settingsColumn: { flex: 0.85, minWidth: 0, gap: space.lg, paddingVertical: space.md },
  settingsColumnDesktop: { minWidth: 300, padding: space.lg },
  header: { gap: space.sm, alignItems: 'flex-start' },
  pulsePanel: {
    alignItems: 'center',
    gap: space.md,
  },
  pulseWrapper: {
    width: '100%',
    alignItems: 'center',
  },
  pulse: {
    width: 208,
    height: 208,
    borderRadius: 104,
  },
  pulseBeat: {
    position: 'absolute',
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: space.md,
    flexWrap: 'wrap',
    marginTop: space.xs,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: layout.minTouchTarget,
    minWidth: 128,
    flexGrow: 1,
    paddingHorizontal: space.md,
    borderRadius: radius.button,
  },
  tapButton: {
    minHeight: layout.minTouchTarget,
    minWidth: 128,
    flexGrow: 1,
    paddingHorizontal: space.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.button,
  },
  bpmPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    marginTop: space.xs,
  },
  stepButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.button,
  },
  dragTarget: {
    width: 110,
    height: 110,
  },
  dragSurface: {
    width: 144,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.card,
  },
  bpmNumber: {
    ...typography.musicalDisplay,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.md,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  settingsCopy: {
    gap: space.xxs,
  },
  subdivisionOptions: {
    flexDirection: 'row',
    gap: space.sm,
    flexWrap: 'wrap',
  },
  subdivisionOption: {
    minHeight: layout.minTouchTarget,
    minWidth: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.button,
  },
});
