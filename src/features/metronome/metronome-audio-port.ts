/**
 * Porta de áudio do metrônomo.
 * Cliques sintetizados localmente, sem permissões de microfone ou arquivos remotos.
 */
import type { AudioPlayer, AudioStatus } from 'expo-audio';
import { Platform } from 'react-native';
import type { ClickType, MetronomeAudioPort } from './metronome-types';

const SAMPLE_RATE = 22050;
const CLICK_DURATION_MS = 40;
const ATTACK_SECONDS = 0.002;
const ACCENT_FREQUENCY_HZ = 1200;
const ACCENT_AMPLITUDE = 0.28;
const REGULAR_FREQUENCY_HZ = 800;
const REGULAR_AMPLITUDE = 0.2;
const ACCENT_FILE = 'studio-music-metronome-accent.wav';
const REGULAR_FILE = 'studio-music-metronome-regular.wav';

function createClickWav(frequencyHz: number, durationMs: number, amplitude: number): Uint8Array {
  const sampleCount = Math.max(1, Math.floor(SAMPLE_RATE * durationMs / 1000));
  const attackSamples = Math.floor(SAMPLE_RATE * ATTACK_SECONDS);
  const bytes = new Uint8Array(44 + sampleCount * 2);
  const view = new DataView(bytes.buffer);
  const writeText = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index++) bytes[offset + index] = value.charCodeAt(index);
  };
  writeText(0, 'RIFF');
  view.setUint32(4, 36 + sampleCount * 2, true);
  writeText(8, 'WAVE');
  writeText(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, 'data');
  view.setUint32(40, sampleCount * 2, true);
  for (let index = 0; index < sampleCount; index++) {
    const time = index / SAMPLE_RATE;
    const envelope = index < attackSamples
      ? index / Math.max(1, attackSamples)
      : Math.cos(((index - attackSamples) / Math.max(1, sampleCount - attackSamples)) * Math.PI / 2);
    const sample = Math.sin(2 * Math.PI * frequencyHz * time) * amplitude * envelope;
    view.setInt16(44 + index * 2, Math.round(sample * 32767), true);
  }
  return bytes;
}

function waitUntilLoaded(player: AudioPlayer): Promise<void> {
  if (player.isLoaded) return Promise.resolve();
  return new Promise((resolve, reject) => {
    let subscription: { remove: () => void } | null = null;
    const timeout = setTimeout(() => {
      subscription?.remove();
      reject(new Error('Tempo esgotado ao carregar o clique do metrônomo.'));
    }, 10000);
    subscription = player.addListener('playbackStatusUpdate', (status: AudioStatus) => {
      if (status.error) {
        clearTimeout(timeout);
        subscription?.remove();
        reject(new Error(status.error));
      } else if (status.isLoaded) {
        clearTimeout(timeout);
        subscription?.remove();
        resolve();
      }
    });
    if (player.isLoaded) {
      clearTimeout(timeout);
      subscription.remove();
      resolve();
    }
  });
}

export class NoOpMetronomeAudioPort implements MetronomeAudioPort {
  readonly isAvailable = false;
  playAccentClick(): void {}
  playRegularClick(): void {}
  dispose(): void {}
}

export class ExpoMetronomeAudioPort implements MetronomeAudioPort {
  private players: Record<ClickType, AudioPlayer | null> = { accent: null, regular: null };
  private initialized = false;
  private initialization: Promise<void> | null = null;
  private initializationError: string | null = null;
  private browserContext: AudioContext | null = null;
  private disposed = false;

  get lastError(): string | null {
    return this.initializationError;
  }

  constructor() {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && window.AudioContext) {
      try {
        this.browserContext = new window.AudioContext();
      } catch (cause) {
        this.initializationError = cause instanceof Error ? cause.message : 'AudioContext indisponível.';
      }
    } else if (Platform.OS !== 'web') {
      // Native players and the audio session are prepared before the first metronome gesture.
      void this.initialize();
    }
  }

  get isAvailable(): boolean {
    if (Platform.OS === 'web') return this.browserContext !== null && !this.disposed;
    return this.initialized && this.players.accent?.isLoaded === true && this.players.regular?.isLoaded === true;
  }

  private async initialize(): Promise<void> {
    if (this.initialized) return;
    if (this.initialization) return this.initialization;

    this.initialization = (async () => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const audio = require('expo-audio') as typeof import('expo-audio');
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const fileSystem = require('expo-file-system') as typeof import('expo-file-system');
      await audio.setAudioModeAsync({
        playsInSilentMode: true,
        interruptionMode: 'mixWithOthers',
        allowsRecording: false,
        shouldPlayInBackground: false,
        shouldRouteThroughEarpiece: false,
      });
      if (this.disposed) return;

      const definitions = [
        { type: 'accent' as const, name: ACCENT_FILE, wav: createClickWav(ACCENT_FREQUENCY_HZ, CLICK_DURATION_MS, ACCENT_AMPLITUDE) },
        { type: 'regular' as const, name: REGULAR_FILE, wav: createClickWav(REGULAR_FREQUENCY_HZ, CLICK_DURATION_MS, REGULAR_AMPLITUDE) },
      ];
      const nextPlayers: Record<ClickType, AudioPlayer | null> = { accent: null, regular: null };

      for (const definition of definitions) {
        if (this.disposed) return;
        const file = new fileSystem.File(fileSystem.Paths.cache, definition.name);
        if (!file.exists || file.size === 0) {
          if (file.exists) file.delete();
          file.create();
          await file.write(definition.wav);
        }
        if (this.disposed) return;
        // Use the File URI. Paths.cache is a Directory object, not a URI string.
        const player = audio.createAudioPlayer({ uri: file.uri }, { updateInterval: 50 });
        player.volume = 1;
        nextPlayers[definition.type] = player;
        this.players = nextPlayers;
        await waitUntilLoaded(player);
      }
      if (this.disposed) return;

      this.players = nextPlayers;
      this.initialized = true;
      this.initializationError = null;
    })().catch((cause: unknown) => {
      this.initializationError = cause instanceof Error ? cause.message : 'Falha ao inicializar o áudio do metrônomo.';
      console.error('[MetronomeAudio] initialization failed:', this.initializationError);
      this.initialized = false;
      for (const player of Object.values(this.players)) player?.remove();
      this.players = { accent: null, regular: null };
    }).finally(() => {
      this.initialization = null;
    });

    return this.initialization;
  }

  async prepare(): Promise<void> {
    if (this.disposed) return;
    if (Platform.OS === 'web' && this.browserContext) {
      if (this.browserContext.state !== 'running') await this.browserContext.resume();
      if (this.browserContext.state === 'running') return;
    } else if (Platform.OS !== 'web') {
      await this.initialize();
      if (this.isAvailable) return;
    }
    throw new Error(this.initializationError ?? 'Saída de áudio do metrônomo indisponível.');
  }

  private async play(clickType: ClickType): Promise<void> {
    if (this.disposed) return;
    if (Platform.OS === 'web' && this.browserContext) {
      try {
        const context = this.browserContext;
        if (context.state === 'suspended') await context.resume();
        if (context.state !== 'running') throw new Error('O navegador não liberou a saída de áudio.');
        const isAccent = clickType === 'accent';
        const now = context.currentTime;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(isAccent ? ACCENT_FREQUENCY_HZ : REGULAR_FREQUENCY_HZ, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(isAccent ? ACCENT_AMPLITUDE : REGULAR_AMPLITUDE, now + ATTACK_SECONDS);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + CLICK_DURATION_MS / 1000);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(now);
        oscillator.stop(now + CLICK_DURATION_MS / 1000);
      } catch (cause) {
        this.initializationError = cause instanceof Error ? cause.message : 'Não foi possível emitir o clique.';
      }
      return;
    }

    await this.initialize();
    if (this.disposed) return;
    const player = this.players[clickType];
    if (!player) return;
    try {
      await player.seekTo(0);
      if (!this.disposed) player.play();
    } catch (cause) {
      this.initializationError = cause instanceof Error ? cause.message : 'Não foi possível reproduzir o clique.';
    }
  }

  playAccentClick(): void {
    void this.play('accent');
  }

  playRegularClick(): void {
    void this.play('regular');
  }

  dispose(): void {
    this.disposed = true;
    void this.browserContext?.close();
    this.browserContext = null;
    for (const player of Object.values(this.players)) player?.remove();
    this.players = { accent: null, regular: null };
    this.initialized = false;
  }
}
