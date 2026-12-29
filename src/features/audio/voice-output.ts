import type { AudioPlayer, AudioStatus } from "expo-audio";

import { monoPcmWav, SYNTH_SAMPLE_RATE, synthesizeTimbre } from "./synth-timbre";
import type { PlayingVoice, VoiceOutput, VoiceSample } from "./voice-output-types";

const MAX_PLAYERS = 32;

type Slot = {
  player: AudioPlayer;
  reserved: boolean;
  sampleKey: string;
  touched: number;
  ramp?: ReturnType<typeof setTimeout>;
  finish?: () => void;
  ready: Promise<void>;
  remove: () => void;
};

let session: Promise<void> | undefined;

export function prepareAudioSession(): Promise<void> {
  if (!session) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const audio = require("expo-audio") as typeof import("expo-audio");
    session = audio.setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: "mixWithOthers",
      shouldPlayInBackground: false,
      shouldRouteThroughEarpiece: false,
    }).catch((error: unknown) => { session = undefined; throw error; });
  }
  return session;
}

function prepareSource(sample: VoiceSample): number | { uri: string } {
  if (typeof sample.source === "number") return sample.source;
  if (typeof sample.source === "string") return { uri: sample.source };
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { File, Paths } = require("expo-file-system") as typeof import("expo-file-system");
  const file = new File(Paths.cache, `studio-timbre-v1-${sample.instrument.program}-${sample.rootMidi}.wav`);
  if (!file.exists || !file.size) {
    file.create({ overwrite: true });
    file.write(monoPcmWav(synthesizeTimbre(sample.instrument, sample.rootMidi), SYNTH_SAMPLE_RATE));
  }
  return { uri: file.uri };
}

export function createVoiceOutput(): VoiceOutput {
  const slots: Slot[] = [];
  let disposed = false;
  let sequence = 0;

  function acquire(sample: VoiceSample): Slot {
    if (disposed) throw new Error("O áudio foi encerrado.");
    const idle = slots.find((slot) => !slot.reserved && slot.sampleKey === sample.key);
    if (idle) {
      idle.reserved = true;
      idle.touched = ++sequence;
      return idle;
    }
    if (slots.length >= MAX_PLAYERS) {
      const oldest = slots.filter((slot) => !slot.reserved).sort((a, b) => a.touched - b.touched)[0];
      if (!oldest) throw new Error("Limite de 32 notas simultâneas atingido.");
      oldest.remove();
      slots.splice(slots.indexOf(oldest), 1);
    }

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const audio = require("expo-audio") as typeof import("expo-audio");
    const player = audio.createAudioPlayer(prepareSource(sample), { updateInterval: 80, keepAudioSessionActive: true });
    player.shouldCorrectPitch = false;
    player.loop = sample.instrument.sustain;
    player.volume = 0;

    let ready: () => void = () => undefined;
    let failed: (error: Error) => void = () => undefined;
    const loaded = new Promise<void>((resolve, reject) => { ready = resolve; failed = reject; });
    const timeout = setTimeout(() => failed(new Error("Tempo esgotado ao carregar a amostra.")), 8000);
    const slot: Slot = {
      player,
      sampleKey: sample.key,
      reserved: true,
      touched: ++sequence,
      ready: loaded.finally(() => clearTimeout(timeout)),
      remove() {
        clearTimeout(slot.ramp);
        failed(new Error("A amostra foi liberada."));
        subscription.remove();
        player.remove();
      },
    };
    const subscription = player.addListener("playbackStatusUpdate", (status: AudioStatus) => {
      if (status.error) {
        failed(new Error(status.error));
        slot.finish?.();
      } else if (status.isLoaded) {
        ready();
      }
      if (status.didJustFinish && !player.loop) slot.finish?.();
    });
    if (player.isLoaded) ready();
    slots.push(slot);
    return slot;
  }

  async function readySlot(sample: VoiceSample): Promise<Slot> {
    await prepareAudioSession();
    const slot = acquire(sample);
    try {
      await slot.ready;
      if (disposed) throw new Error("O áudio foi encerrado.");
      return slot;
    } catch (error) {
      const index = slots.indexOf(slot);
      if (index >= 0) {
        slot.remove();
        slots.splice(index, 1);
      }
      throw error;
    }
  }

  return {
    unlock: prepareAudioSession,
    async prepare(sample, polyphony = 1) {
      await prepareAudioSession();
      const available = slots.filter((slot) => slot.sampleKey === sample.key && !slot.reserved);
      for (const slot of available) slot.reserved = true;
      try {
        const count = Math.max(0, polyphony - available.length);
        await Promise.all(Array.from({ length: count }, async () => {
          const slot = await readySlot(sample);
          slot.reserved = false;
        }));
      } finally {
        for (const slot of available) slot.reserved = false;
      }
    },
    async start(sample, ratio, envelope, onEnded, canStart): Promise<PlayingVoice | undefined> {
      const slot = await readySlot(sample);
      if (!canStart() || disposed) {
        slot.reserved = false;
        return;
      }
      const player = slot.player;
      let currentVolume = 0;
      let finishing = false;
      let releasing = false;

      function finish() {
        if (disposed || finishing) return;
        finishing = true;
        clearTimeout(slot.ramp);
        slot.finish = undefined;
        player.pause();
        player.volume = 0;
        void player.seekTo(0).then(() => {
          slot.reserved = false;
        }).catch(() => {
          const index = slots.indexOf(slot);
          if (index >= 0) {
            slot.remove();
            slots.splice(index, 1);
          }
        });
        onEnded();
      }

      function ramp(target: number, seconds: number, done?: () => void) {
        clearTimeout(slot.ramp);
        const started = performance.now();
        const initial = currentVolume;
        const step = () => {
          if (disposed || finishing) return;
          const progress = Math.min(1, (performance.now() - started) / (seconds * 1000));
          const eased = progress * progress * (3 - 2 * progress);
          currentVolume = initial + (target - initial) * eased;
          player.volume = currentVolume;
          if (progress === 1) done?.();
          else slot.ramp = setTimeout(step, 8);
        };
        slot.ramp = setTimeout(step, 5);
      }

      slot.finish = finish;
      try {
        player.setPlaybackRate(ratio);
        player.play();
        ramp(envelope.volume * .68, envelope.attack);
      } catch (error) {
        finish();
        throw error;
      }
      return {
        release() {
          if (releasing) return;
          releasing = true;
          ramp(0, envelope.release, finish);
        },
        cancel: finish,
      };
    },
    dispose() {
      disposed = true;
      for (const slot of slots) slot.remove();
      slots.length = 0;
    },
  };
}
