import { Asset } from "expo-asset";

import { SYNTH_SAMPLE_RATE, synthesizeTimbre } from "./synth-timbre";
import type { PlayingVoice, VoiceEnvelope, VoiceOutput, VoiceSample } from "./voice-output-types";

const MAX_BUFFERS = 36;
const MAX_VOICES = 48;

export function createVoiceOutput(): VoiceOutput {
  let context: AudioContext | undefined;
  let mixer: DynamicsCompressorNode | undefined;
  let voices = 0;
  let disposed = false;
  const buffers = new Map<string, Promise<AudioBuffer>>();

  function getContext(): AudioContext {
    if (disposed) throw new Error("O áudio foi encerrado.");
    if (!context) {
      if (typeof AudioContext === "undefined") throw new Error("Áudio indisponível neste navegador.");
      context = new AudioContext({ latencyHint: "interactive" });
      mixer = context.createDynamicsCompressor();
      mixer.threshold.value = -7;
      mixer.knee.value = 12;
      mixer.ratio.value = 5;
      mixer.connect(context.destination);
    }
    return context;
  }

  function load(sample: VoiceSample): Promise<AudioBuffer> {
    const previous = buffers.get(sample.key);
    if (previous) {
      buffers.delete(sample.key);
      buffers.set(sample.key, previous);
      return previous;
    }
    const task = (async () => {
      const audioContext = getContext();
      if (sample.source !== undefined) {
        const url = typeof sample.source === "number" ? Asset.fromModule(sample.source).uri : sample.source;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`A amostra não pôde ser carregada (HTTP ${response.status}).`);
        return audioContext.decodeAudioData(await response.arrayBuffer());
      }
      const pcm = synthesizeTimbre(sample.instrument, sample.rootMidi);
      const buffer = audioContext.createBuffer(1, pcm.length, SYNTH_SAMPLE_RATE);
      buffer.getChannelData(0).set(pcm);
      return buffer;
    })();
    buffers.set(sample.key, task);
    if (buffers.size > MAX_BUFFERS) buffers.delete(buffers.keys().next().value!);
    void task.catch(() => {
      if (buffers.get(sample.key) === task) buffers.delete(sample.key);
    });
    return task;
  }

  return {
    async unlock() {
      const audioContext = getContext();
      if (audioContext.state !== "running") await audioContext.resume();
    },
    async prepare(sample) {
      await load(sample);
    },
    async start(sample, ratio, envelope: VoiceEnvelope, onEnded, canStart): Promise<PlayingVoice | undefined> {
      const audioContext = getContext();
      const buffer = await load(sample);
      if (!canStart() || disposed || audioContext.state !== "running") return;
      if (voices >= MAX_VOICES) throw new Error("Limite de 48 notas simultâneas atingido.");
      const source = audioContext.createBufferSource();
      const gain = audioContext.createGain();
      source.buffer = buffer;
      source.playbackRate.value = ratio;
      source.loop = sample.instrument.sustain;
      source.connect(gain);
      gain.connect(mixer!);
      const start = audioContext.currentTime;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(envelope.volume, start + envelope.attack);
      source.onended = () => {
        voices--;
        source.disconnect();
        gain.disconnect();
        onEnded();
      };
      source.start(start);
      voices++;

      let released = false;
      return {
        release() {
          if (released) return;
          released = true;
          const time = audioContext.currentTime;
          const volume = envelope.volume * Math.max(0, Math.min(1, (time - start) / envelope.attack));
          gain.gain.cancelScheduledValues(time);
          gain.gain.setValueAtTime(volume, time);
          gain.gain.linearRampToValueAtTime(0, time + envelope.release);
          source.stop(time + envelope.release);
        },
        cancel() {
          const time = audioContext.currentTime;
          gain.gain.cancelScheduledValues(time);
          gain.gain.setValueAtTime(0, time);
          source.stop(time);
        },
      };
    },
    dispose() {
      disposed = true;
      buffers.clear();
      void context?.close().catch(() => undefined);
    },
  };
}
