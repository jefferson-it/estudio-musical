import { getCatalogService } from "@/features/catalog";

import { DEFAULT_INSTRUMENT, getInstrument, midiFrequency, type InstrumentDefinition, type InstrumentId } from "./instrument-catalog";
import { SYNTH_ROOTS, timbreEnvelope } from "./synth-timbre";
import { createVoiceOutput } from "./voice-output";
import type { PlayingVoice, VoiceSample } from "./voice-output-types";

export type ToneOptions = { instrument?: InstrumentId; gain?: number };

export interface AudioPort {
  playTone(frequency: number, durationMs: number, options?: ToneOptions): void;
  noteOn?(frequency: number, voiceId: string, options?: ToneOptions): void;
  noteOff?(voiceId: string): void;
  cancelNote?(voiceId: string): void;
  setInstrument?(instrument: InstrumentId): Promise<void> | void;
  prepareInstrument?(instrument: InstrumentId): Promise<void>;
  unlock?(): Promise<void>;
  stop(): void;
  readonly isAvailable: boolean;
}

type NoteRequest = {
  endAt: number | null;
  playing?: PlayingVoice;
  releaseTimer?: ReturnType<typeof setTimeout>;
  cancelled: boolean;
};

const TIMBRE_URL_TTL = 60_000;
const TAP_MS = 45;

function sampleForFrequency(instrument: InstrumentDefinition, frequency: number): VoiceSample {
  const keyBase = instrument.code.toLowerCase();
  const midi = 69 + 12 * Math.log2(frequency / 440);
  const nearest = instrument.zones.reduce<(typeof instrument.zones)[number] | undefined>((best, zone) =>
    !best || Math.abs(zone.rootMidi - midi) < Math.abs(best.rootMidi - midi) ? zone : best, undefined);
  if (nearest && Math.abs(nearest.rootMidi - midi) <= 12.001) {
    return { ...nearest, instrument, key: `${keyBase}:${nearest.source}:${nearest.rootMidi}` };
  }
  const rootMidi = SYNTH_ROOTS.reduce((best, root) => Math.abs(root - midi) < Math.abs(best - midi) ? root : best);
  return { rootMidi, instrument, key: `synth:${keyBase}:${rootMidi}` };
}

export class ExpoAudioPort implements AudioPort {
  private output = createVoiceOutput();
  private selected = DEFAULT_INSTRUMENT;
  private changeToken = 0;
  private requests = new Map<string, NoteRequest>();
  private pending = new Set<NoteRequest>();
  private definitions = new Map<InstrumentId, InstrumentDefinition>();
  private preparing = new Map<InstrumentId, Promise<void>>();
  private manifestRequest?: { deadline: number; manifest: ReturnType<ReturnType<typeof getCatalogService>["fetchManifest"]> };
  private disposed = false;
  private sequence = 0;
  private message: string | null = null;
  private errorListeners = new Set<(message: string | null) => void>();

  get isAvailable(): boolean { return !this.disposed && !this.message; }
  get lastError(): string | null { return this.message; }

  constructor() {
    // Prepare only the default instrument; additional timbres are fetched when selected.
    void this.prepareInstrument(DEFAULT_INSTRUMENT).catch((cause: unknown) => this.reportError(cause));
  }

  subscribeErrors(listener: (message: string | null) => void): () => void {
    this.errorListeners.add(listener);
    listener(this.message);
    return () => { this.errorListeners.delete(listener); };
  }

  private reportError(error?: unknown) {
    if (this.disposed) return;
    const message = error === undefined ? null : error instanceof Error ? error.message : "Falha na saída de áudio.";
    if (message === this.message) return;
    this.message = message;
    for (const listener of this.errorListeners) listener(message);
  }

  unlock(): Promise<void> {
    return this.output.unlock();
  }

  private async resolveInstrument(base: InstrumentDefinition): Promise<InstrumentDefinition> {
    // Prefer the versioned CDN sample zones when the local manifest has them.
    // Bundled CC0 zones remain the fallback if the local CDN is unavailable.
    let service: ReturnType<typeof getCatalogService>;
    try {
      service = getCatalogService();
    } catch {
      return base;
    }
    if (!this.manifestRequest || Date.now() >= this.manifestRequest.deadline) {
      this.manifestRequest = { deadline: Date.now() + TIMBRE_URL_TTL, manifest: service.fetchManifest() };
    }
    const manifest = await this.manifestRequest.manifest.catch(() => undefined);
    const remote = manifest?.timbres?.find((item) => item.id === base.code.toLowerCase() || item.id === base.id);
    if (!manifest || !remote) return base;

    const roots = new Set<number>();
    const descriptors = remote.assets.map((asset) => {
      const name = asset.path.split("/").pop() ?? "";
      const match = /^c(\d{1,3})\.(wav|mp3|ogg)$/i.exec(name);
      const rootMidi = match ? Number(match[1]) : -1;
      if (rootMidi < 0 || rootMidi > 127 || roots.has(rootMidi) || !asset.mediaType.startsWith("audio/")) {
        throw new Error(`Amostra de ${base.code} incompatível: use c{MIDI}.wav, .mp3 ou .ogg com altura raiz única.`);
      }
      roots.add(rootMidi);
      return { rootMidi, path: asset.path };
    });
    const zones: InstrumentDefinition["zones"] = [];
    for (const { rootMidi, path } of descriptors) {
      const source = await service.downloadTimbreAsset(manifest, remote.id, path);
      zones.push({ rootMidi, source });
    }
    return { ...base, zones };
  }

  prepareInstrument(id: InstrumentId): Promise<void> {
    if (this.disposed) return Promise.reject(new Error("O áudio foi encerrado."));
    const base = getInstrument(id);
    const previous = this.preparing.get(base.id);
    if (previous) return previous;
    if (this.definitions.has(base.id)) return Promise.resolve();
    const task = (async () => {
      const instrument = await this.resolveInstrument(base);
      if (this.disposed) return;
      const warmSamples = new Map([48, 60, 72, 84].map((note) => {
        const sample = sampleForFrequency(instrument, midiFrequency(note));
        return [sample.key, sample];
      }));
      // Keep room for a chord and overlapping release tails in each warmed
      // pitch zone. The first notes after an instrument change must not wait
      // for native players to be constructed while the keys are being pressed.
      await Promise.all([...warmSamples.values()].map((sample) => this.output.prepare(sample, 6)));
      if (!this.disposed) this.definitions.set(base.id, instrument);
    })().finally(() => this.preparing.delete(base.id));
    this.preparing.set(base.id, task);
    return task;
  }

  async setInstrument(id: InstrumentId): Promise<void> {
    const token = ++this.changeToken;
    const instrument = getInstrument(id);
    await this.prepareInstrument(instrument.id);
    if (!this.disposed && token === this.changeToken) {
      this.selected = instrument.id;
      this.reportError();
    }
  }

  noteOn(frequency: number, voiceId: string, options?: ToneOptions): void {
    this.startNote(frequency, voiceId, undefined, options);
  }

  private startNote(frequency: number, voiceId: string, durationMs?: number, options?: ToneOptions): void {
    if (this.disposed || !Number.isFinite(frequency) || frequency <= 0 || this.requests.has(voiceId)) return;
    const instrumentId = options?.instrument ?? this.selected;
    const instrument = this.definitions.get(instrumentId) ?? getInstrument(instrumentId);
    const sample = sampleForFrequency(instrument, frequency);
    const ratio = frequency / midiFrequency(sample.rootMidi);
    if (ratio < .1 || ratio > 2.001) {
      this.reportError(new Error("A nota está fora da extensão disponível para este timbre."));
      return;
    }
    const envelope = timbreEnvelope(instrument);
    const startedAt = performance.now();
    const request: NoteRequest = { endAt: null, cancelled: false };
    this.requests.set(voiceId, request);
    this.pending.add(request);
    const canStart = () => !this.disposed && !request.cancelled;

    void this.output.unlock().then(() => this.output.start(sample, Math.min(2, ratio), {
      attack: Math.max(.008, envelope.attack),
      release: envelope.release,
      volume: .34 * Math.max(.05, Math.min(1, options?.gain ?? 1)),
    }, () => this.finishRequest(voiceId, request), canStart)).then((playing) => {
      this.pending.delete(request);
      if (!playing) {
        this.finishRequest(voiceId, request);
        return;
      }
      if (this.disposed || request.cancelled) {
        playing.cancel();
        return;
      }
      request.playing = playing;
      this.reportError();
      if (request.endAt !== null || durationMs !== undefined) {
        const timeLeft = durationMs === undefined
          ? TAP_MS
          : Math.max(TAP_MS, durationMs - (performance.now() - startedAt));
        request.releaseTimer = setTimeout(() => this.releaseRequest(voiceId, request), timeLeft);
      }
    }).catch((cause: unknown) => {
      this.pending.delete(request);
      this.finishRequest(voiceId, request);
      if (!request.cancelled) this.reportError(cause);
    });
  }

  private finishRequest(voiceId: string, request: NoteRequest): void {
    clearTimeout(request.releaseTimer);
    if (this.requests.get(voiceId) === request) this.requests.delete(voiceId);
  }

  private releaseRequest(voiceId: string, request: NoteRequest): void {
    request.playing?.release();
    this.finishRequest(voiceId, request);
  }

  noteOff(voiceId: string): void {
    const request = this.requests.get(voiceId);
    if (!request) return;
    request.endAt = performance.now();
    if (request.playing) this.releaseRequest(voiceId, request);
    else this.finishRequest(voiceId, request);
  }

  cancelNote(voiceId: string): void {
    const request = this.requests.get(voiceId);
    if (!request) return;
    request.cancelled = true;
    this.releaseRequest(voiceId, request);
  }

  playTone(frequency: number, durationMs: number, options?: ToneOptions): void {
    if (Number.isFinite(durationMs) && durationMs > 0) this.startNote(frequency, `tone:${++this.sequence}`, durationMs, options);
  }

  stop(): void {
    for (const request of this.pending) request.cancelled = true;
    for (const id of this.requests.keys()) this.cancelNote(id);
  }

  dispose(): void {
    this.stop();
    this.disposed = true;
    this.output.dispose();
    this.errorListeners.clear();
  }
}

export class NoOpAudioPort implements AudioPort {
  readonly isAvailable = false;
  playTone(_frequency: number, _durationMs: number): void {}
  noteOn(_frequency: number, _voiceId: string): void {}
  noteOff(_voiceId: string): void {}
  stop(): void {}
}
