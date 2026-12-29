/**
 * src/features/metronome/metronome-engine.ts
 *
 * Motor do metrônomo: independente de React, Expo Router e telas.
 * Recebe uma porta de áudio, expõe comandos e estado observável por callbacks.
 * O agendamento de pulsos usa o relógio de agendamento (`MetronomeClock`),
 * não `setInterval` solto, para não acumular deriva de tempo.
 */

import type {
  ClickType,
  MetronomeAudioPort,
  MetronomeEngine,
  MetronomeState,
  MetronomeTickEvent,
} from './metronome-types';
import { MetronomeClock } from './metronome-clock';
import { ExpoMetronomeAudioPort } from './metronome-audio-port';
import {
  DEFAULT_BEATS_PER_MEASURE,
  DEFAULT_BPM,
  DEFAULT_SUBDIVISION,
  MAX_BEATS_PER_MEASURE,
  MAX_BPM,
  MIN_BEATS_PER_MEASURE,
  MIN_BPM,
  validBeatsPerMeasure,
  validBpm,
  validSubdivision,
} from './metronome-preferences';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function subdivisionIntervalMs(bpm: number, subdivision: number): number {
  return (60000 / bpm) / subdivision;
}

/** Número máximo de intervalos de tap mantidos para a média do BPM. */
const MAX_TAP_INTERVALS = 6;
/** Intervalos muito curtos (em ms) são ignorados no tap tempo (ruído de toque). */
const MIN_TAP_INTERVAL_MS = 100;

export class MetronomeEngineImpl implements MetronomeEngine {
  private readonly clock: MetronomeClock;
  private readonly port: MetronomeAudioPort;

  private bpm = DEFAULT_BPM;
  private beatsPerMeasure = DEFAULT_BEATS_PER_MEASURE;
  private subdivision = DEFAULT_SUBDIVISION;

  private status: 'stopped' | 'playing' = 'stopped';
  private beat = 1;
  private subdivisionIndex = 0;

  private tickHandler: ((event: MetronomeTickEvent) => void) | null = null;
  private statusHandler: ((status: 'stopped' | 'playing') => void) | null = null;
  private errorHandler: ((message: string | null) => void) | null = null;
  private preparing = false;
  private startToken = 0;

  private tapTimestamps: number[] = [];

  constructor(
    port: MetronomeAudioPort = new ExpoMetronomeAudioPort(),
    clock?: MetronomeClock,
  ) {
    this.port = port;
    this.clock = clock ?? new MetronomeClock();
  }

  getState(): MetronomeState {
    return {
      status: this.status,
      bpm: this.bpm,
      beatsPerMeasure: this.beatsPerMeasure,
      subdivision: this.subdivision,
      beat: this.beat,
      subdivisionIndex: this.subdivisionIndex,
      isAccent: this.beat === 1 && this.subdivisionIndex === 0,
    };
  }

  setTickHandler(handler: (event: MetronomeTickEvent) => void): void {
    this.tickHandler = handler;
  }

  setStatusHandler(handler: (status: 'stopped' | 'playing') => void): void {
    this.statusHandler = handler;
  }

  setErrorHandler(handler: (message: string | null) => void): void {
    this.errorHandler = handler;
  }

  private notifyState(): void {
    this.statusHandler?.(this.status);
  }

  private playTick(scheduled?: number, skipped = 0): void {
    if (skipped) {
      const position = (this.beat - 1) * this.subdivision + this.subdivisionIndex + skipped;
      this.beat = Math.floor(position / this.subdivision) % this.beatsPerMeasure + 1;
      this.subdivisionIndex = position % this.subdivision;
    }
    const state = this.getState();
    const isAccent = state.beat === 1 && state.subdivisionIndex === 0;
    const click: ClickType = isAccent ? 'accent' : 'regular';
    const tickMs = scheduled ?? (typeof performance !== 'undefined' &&
      typeof performance.now === 'function'
      ? performance.now()
      : Date.now());

    if (click === 'accent') {
      this.port.playAccentClick();
    } else {
      this.port.playRegularClick();
    }

    this.tickHandler?.({
      beat: state.beat,
      subdivisionIndex: state.subdivisionIndex,
      isAccent,
      click,
      tickMs,
    });

    // Avança a posição musical para o próximo pulso.
    this.subdivisionIndex += 1;
    if (this.subdivisionIndex >= this.subdivision) {
      this.subdivisionIndex = 0;
      this.beat = this.beat % this.beatsPerMeasure + 1;
    }
  }

  start(): void {
    if (this.status === 'playing' || this.preparing) return;
    if (!this.port.prepare) {
      this.begin();
      return;
    }
    const token = ++this.startToken;
    this.preparing = true;
    void this.port.prepare().then(() => {
      if (token !== this.startToken) return;
      this.preparing = false;
      this.errorHandler?.(null);
      this.begin();
    }).catch((error: unknown) => {
      if (token !== this.startToken) return;
      this.preparing = false;
      this.errorHandler?.(error instanceof Error ? error.message : 'Falha ao iniciar o áudio.');
    });
  }

  private begin(): void {
    this.status = 'playing';
    // Volta à batida 1 com acento ao iniciar.
    this.beat = 1;
    this.subdivisionIndex = 0;
    // O primeiro acento acontece imediatamente no gesto de iniciar. Além de
    // dar resposta musical rápida, isso permite desbloquear áudio no browser.
    this.playTick();
    this.clock.start(subdivisionIntervalMs(this.bpm, this.subdivision), (tickMs, skipped) => {
      this.playTick(tickMs, skipped);
    });
    this.notifyState();
  }

  stop(): void {
    this.startToken++;
    this.preparing = false;
    this.clock.stop();
    if (this.status === 'stopped') {
      this.beat = 1;
      this.subdivisionIndex = 0;
      return;
    }
    this.status = 'stopped';
    this.beat = 1;
    this.subdivisionIndex = 0;
    this.notifyState();
  }

  toggle(): void {
    if (this.status === 'playing' || this.preparing) {
      this.stop();
    } else {
      this.start();
    }
  }

  setBpm(bpm: number): void {
    const next = clamp(validBpm(bpm), MIN_BPM, MAX_BPM);
    if (next === this.bpm) return;
    this.bpm = next;
    if (this.status === 'playing') {
      this.clock.setInterval(subdivisionIntervalMs(this.bpm, this.subdivision));
    }
  }

  setBeatsPerMeasure(beats: number): void {
    const next = clamp(
      validBeatsPerMeasure(beats),
      MIN_BEATS_PER_MEASURE,
      MAX_BEATS_PER_MEASURE,
    );
    if (next === this.beatsPerMeasure) return;
    this.beatsPerMeasure = next;
    this.beat = ((this.beat - 1) % this.beatsPerMeasure) + 1;
    if (this.status === 'playing') {
      this.clock.setInterval(subdivisionIntervalMs(this.bpm, this.subdivision));
    }
  }

  setSubdivision(subdivision: number): void {
    const next = clamp(validSubdivision(subdivision), 1, 4);
    if (next === this.subdivision) return;
    this.subdivision = next;
    this.subdivisionIndex = 0;
    if (this.status === 'playing') {
      this.clock.setInterval(subdivisionIntervalMs(this.bpm, this.subdivision));
    }
  }

  /**
   * Detecta BPM a partir dos intervalos entre toques (tap tempo).
   * Retorna o BPM detectado ou null quando ainda não há intervalos suficientes.
   */
  tap(nowMs: number): number | null {
    this.tapTimestamps.push(nowMs);
    if (this.tapTimestamps.length > MAX_TAP_INTERVALS + 1) {
      this.tapTimestamps.shift();
    }

    if (this.tapTimestamps.length < 2) return null;

    let sum = 0;
    let count = 0;
    for (let i = 1; i < this.tapTimestamps.length; i++) {
      const interval = this.tapTimestamps[i] - this.tapTimestamps[i - 1];
      if (interval >= MIN_TAP_INTERVAL_MS) {
        sum += interval;
        count += 1;
      }
    }
    if (count === 0) return null;

    const detected = 60000 / (sum / count);
    this.setBpm(detected);
    return this.bpm;
  }

  dispose(): void {
    this.stop();
    this.tickHandler = null;
    this.statusHandler = null;
    this.errorHandler = null;
    this.port.dispose();
  }
}

export function createMetronomeEngine(
  port?: MetronomeAudioPort,
): MetronomeEngine {
  return new MetronomeEngineImpl(port);
}
