import type { AudioPort } from "@/features/audio/audio-port";
import { DEFAULT_INSTRUMENT, getInstrument, midiFrequency, type InstrumentId } from "@/features/audio/instrument-catalog";
import type { DynamicsLevel, Hymn, MusicalPosition, Pitch, VoiceId } from "@/features/music-model/types";
import { resolveTimeline, type PlaybackTimeline } from "@/features/music-resolution/resolution";

export type PlaybackOptions = {
  bpm: number;
  isRepeating: boolean;
  instrument: InstrumentId;
  enabledVoices?: readonly VoiceId[];
  voiceInstruments: Partial<Record<VoiceId, InstrumentId>>;
  voiceOctaves: Partial<Record<VoiceId, number>>;
};

export type PlaybackState = {
  isPlaying: boolean;
  positionTicks: number;
  activePosition: MusicalPosition | null;
  warnings: readonly string[];
  error: string | null;
};

type ScheduledNote = {
  tick: number;
  endTick: number;
  position: MusicalPosition;
  voice: VoiceId;
  midi: number;
  gain: number;
};

type TempoSegment = { tick: number; milliseconds: number; msPerTick: number };
type TransportEvent = { tick: number; position?: MusicalPosition; index?: number; start?: boolean };

const VOLUME: Record<DynamicsLevel, number> = { ppp: .27, pp: .34, p: .45, mp: .56, mf: .68, f: .81, ff: .91, fff: 1 };
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ALTER = { natural: 0, sharp: 1, flat: -1, "double-sharp": 2, "double-flat": -2 };

export const INITIAL_PLAYBACK: PlaybackState = {
  isPlaying: false,
  positionTicks: 0,
  activePosition: null,
  warnings: [],
  error: null,
};

export const DEFAULT_PLAYBACK_OPTIONS: PlaybackOptions = {
  bpm: 60,
  isRepeating: false,
  instrument: DEFAULT_INSTRUMENT,
  voiceInstruments: {},
  voiceOctaves: {},
};

function pitchMidi(pitch: Pitch): number {
  return (pitch.octave + 1) * 12 + STEP[pitch.step] + ALTER[pitch.accidental];
}

const positionKey = ({ measure, beat, offset }: MusicalPosition) => `${measure}:${beat}:${offset}`;

export class PlaybackEngine {
  private listeners = new Set<() => void>();
  private state = INITIAL_PLAYBACK;
  private options = DEFAULT_PLAYBACK_OPTIONS;
  private hymn: Hymn | null = null;
  private timeline: PlaybackTimeline | null = null;
  private notes: ScheduledNote[] = [];
  private events: TransportEvent[] = [];
  private tempos: TempoSegment[] = [];
  private totalTicks = 0;
  private eventIndex = 0;
  private origin = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private sounding = new Set<number>();
  private run = 0;
  private sequence = 0;

  constructor(private readonly audio: AudioPort) {}

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  getSnapshot = (): PlaybackState => this.state;

  private publish(patch: Partial<PlaybackState>) {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) listener();
  }

  load(hymn: Hymn, preservePosition = false): void {
    const timeline = resolveTimeline(hymn);
    const tick = preservePosition ? this.currentTick() : 0;
    const playing = preservePosition && this.state.isPlaying;
    this.halt();
    this.hymn = hymn;
    this.timeline = timeline;
    this.rebuild();
    this.publish({
      isPlaying: false,
      error: null,
      activePosition: preservePosition ? this.state.activePosition : null,
      positionTicks: Math.min(tick, this.totalTicks),
    });
    if (playing) this.resume();
  }

  configure(options: PlaybackOptions): void {
    const tempoChanged = options.bpm !== this.options.bpm;
    const tick = tempoChanged ? this.currentTick() : 0;
    const playing = this.state.isPlaying;
    this.options = options;
    for (const index of this.sounding) {
      if (options.enabledVoices && !options.enabledVoices.includes(this.notes[index].voice)) this.stopSound(index);
    }
    if (tempoChanged && this.hymn) {
      this.halt();
      this.rebuild();
      this.publish({ isPlaying: false, positionTicks: Math.min(tick, this.totalTicks) });
      if (playing) this.resume();
    }
  }

  private rebuild(): void {
    const hymn = this.hymn;
    const timeline = this.timeline;
    if (!hymn || !timeline) return;
    const notes: ScheduledNote[] = [];
    const markers: TransportEvent[] = [];
    const warnings = new Set<string>();
    const ties = new Map<string, ScheduledNote>();
    const articulations = new Map<string, (typeof hymn.events)[number][]>();
    for (const event of hymn.events) {
      if (event.kind !== "articulation") continue;
      const key = positionKey(event.position);
      const list = articulations.get(key) ?? [];
      list.push(event);
      articulations.set(key, list);
    }
    const tempoByTick = new Map<number, number>();
    for (const event of timeline.events) {
      if (event.unsupported || event.kind === "unsupported") {
        const position = event.position;
        warnings.add(`Compasso ${position.measure}, tempo ${position.beat}: ${event.originalKind ?? event.kind} (${event.source}).`);
      }
      if (event.kind === "tempo-change" && event.bpm && !event.unsupported && !event.voice) tempoByTick.set(event.ticks, event.bpm);
      if (event.kind !== "note" && event.kind !== "rest") continue;
      markers.push({ tick: event.ticks, position: event.position });
      if (event.kind !== "note" || !event.voice) continue;
      const note = event.note;
      if (!note?.pitch) {
        warnings.add(`Compasso ${event.position.measure}: evento sem altura (${event.source}).`);
        continue;
      }

      const midi = pitchMidi(note.pitch);
      const attached = articulations.get(positionKey(event.position))?.filter((a) =>
        a.kind === "articulation" && a.traceability.status !== "nao-suportado" &&
        (a.voiceScope === "all" || a.voiceScope === event.voice)) ?? [];
      const shortened = attached.some((a) => a.kind === "articulation" && a.type === "staccato");
      const accent = attached.some((a) => a.kind === "articulation" && (a.type === "accent" || a.type === "marcato"));
      const time = event.durationTicks * (shortened ? .53 : 1);
      const sound = {
        tick: event.ticks,
        endTick: event.ticks + Math.max(.01, time),
        position: event.position,
        voice: event.voice,
        midi,
        gain: Math.min(1, VOLUME[event.dynamics ?? "mf"] * (accent ? 1.2 : 1)),
      };
      const tieKey = `${event.voice}:${midi}`;
      const previous = ties.get(tieKey);
      if (previous && (note.tie === "continue" || note.tie === "stop") && Math.abs(previous.endTick - sound.tick) < .01) {
        previous.endTick = sound.endTick;
        if (note.tie === "stop") ties.delete(tieKey);
      } else {
        notes.push(sound);
        if (note.tie === "start" || note.tie === "continue") ties.set(tieKey, sound);
        else ties.delete(tieKey);
      }
    }

    const tempoAtStart = tempoByTick.get(0) ?? 60;
    const scaling = Math.max(30, Math.min(240, this.options.bpm)) / tempoAtStart;
    const msPerTick = (bpm: number) => 60_000 / (Math.max(1, hymn.divisions) * Math.max(1, bpm * scaling));
    const segments: TempoSegment[] = [{ tick: 0, milliseconds: 0, msPerTick: msPerTick(tempoAtStart) }];
    for (const [tick, bpm] of [...tempoByTick].sort(([a], [b]) => a - b)) {
      if (tick === 0) continue;
      const prior = segments[segments.length - 1];
      segments.push({ tick, milliseconds: prior.milliseconds + (tick - prior.tick) * prior.msPerTick, msPerTick: msPerTick(bpm) });
    }
    this.tempos = segments;
    this.notes = notes;
    this.events = markers;
    this.totalTicks = timeline.totalTicks;
    notes.forEach((note, index) => {
      this.totalTicks = Math.max(this.totalTicks, note.endTick);
      this.events.push({ tick: note.tick, index, start: true }, { tick: note.endTick, index, start: false });
    });
    // A liberação de uma nota acontece antes do ataque seguinte na mesma posição.
    this.events.sort((a, b) => a.tick - b.tick || Number(Boolean(a.start)) - Number(Boolean(b.start)));
    this.publish({ warnings: [...warnings] });
  }

  private msAtTick(tick: number): number {
    const segment = this.tempos.findLast((item) => tick >= item.tick);
    return segment ? segment.milliseconds + (tick - segment.tick) * segment.msPerTick : 0;
  }

  private currentTick(): number {
    if (!this.state.isPlaying) return this.state.positionTicks;
    const ms = Math.max(0, performance.now() - this.origin);
    const segment = this.tempos.findLast((item) => ms >= item.milliseconds);
    return segment ? Math.min(this.totalTicks, segment.tick + (ms - segment.milliseconds) / segment.msPerTick) : 0;
  }

  private getVoiceId(index: number): string {
    return `score:${this.sequence}:${index}`;
  }

  private startSound(index: number, currentTick: number): void {
    const note = this.notes[index];
    if (note.endTick <= currentTick || (this.options.enabledVoices && !this.options.enabledVoices.includes(note.voice))) return;
    const octave = this.options.voiceOctaves[note.voice] ?? 0;
    const frequency = midiFrequency(Math.max(0, Math.min(127, note.midi + octave * 12)));
    const instrument = getInstrument(this.options.voiceInstruments[note.voice] ?? this.options.instrument).id;
    const sound = { instrument, gain: note.gain };
    if (this.audio.noteOn && this.audio.noteOff) {
      this.sounding.add(index);
      this.audio.noteOn(frequency, this.getVoiceId(index), sound);
    } else {
      this.audio.playTone(frequency, this.msAtTick(note.endTick) - this.msAtTick(currentTick), sound);
    }
  }

  private stopSound(index: number): void {
    if (!this.sounding.delete(index)) return;
    if (this.audio.cancelNote) this.audio.cancelNote(this.getVoiceId(index));
    else this.audio.noteOff?.(this.getVoiceId(index));
  }

  private advance = (): void => {
    if (!this.state.isPlaying) return;
    const tick = this.currentTick();
    const previousEventIndex = this.eventIndex;
    let activePosition = this.state.activePosition;
    while (this.eventIndex < this.events.length && this.events[this.eventIndex].tick <= tick + .0001) {
      const event = this.events[this.eventIndex++];
      if (event.position) activePosition = event.position;
      if (event.index === undefined) continue;
      if (event.start) this.startSound(event.index, tick);
      else this.stopSound(event.index);
    }
    if (tick >= this.totalTicks) {
      this.halt();
      this.publish({ isPlaying: false, positionTicks: this.totalTicks, activePosition: null });
      if (this.options.isRepeating) this.resume();
      return;
    }
    if (this.eventIndex !== previousEventIndex) this.publish({ positionTicks: tick, activePosition });
    const target = this.msAtTick(this.events[this.eventIndex]?.tick ?? this.totalTicks);
    this.timer = setTimeout(this.advance, Math.max(1, target - (performance.now() - this.origin)));
  };

  private resume(): void {
    const tick = this.state.positionTicks >= this.totalTicks ? 0 : this.state.positionTicks;
    this.sequence++;
    this.origin = performance.now() - this.msAtTick(tick);
    this.eventIndex = this.events.findIndex((event) => event.tick >= tick);
    if (this.eventIndex < 0) this.eventIndex = this.events.length;
    this.publish({ isPlaying: true, positionTicks: tick, error: null });
    this.notes.forEach((note, index) => {
      if (note.tick < tick && note.endTick > tick) this.startSound(index, tick);
    });
    this.advance();
  }

  play = (): void => {
    if (this.state.isPlaying || !this.hymn) return;
    if (!this.audio.isAvailable && !this.audio.unlock) {
      this.publish({ error: "A saída de áudio está indisponível." });
      return;
    }
    if (!this.notes.some((note) => !this.options.enabledVoices || this.options.enabledVoices.includes(note.voice))) {
      this.publish({ error: "A partitura não tem notas executáveis nas vozes selecionadas." });
      return;
    }
    const run = ++this.run;
    void (this.audio.unlock?.() ?? Promise.resolve()).then(() => {
      if (run === this.run) this.resume();
    }).catch((error: unknown) => {
      if (run === this.run) this.publish({ error: error instanceof Error ? error.message : "Falha ao iniciar o áudio." });
    });
  };

  pause = (): void => {
    const tick = this.currentTick();
    this.halt();
    this.publish({ isPlaying: false, positionTicks: tick });
  };

  stop = (): void => {
    this.halt();
    this.publish({ isPlaying: false, positionTicks: 0, activePosition: null, error: null });
  };

  private halt(): void {
    this.run++;
    clearTimeout(this.timer);
    for (const index of this.sounding) this.stopSound(index);
    if (!(this.audio.noteOn && this.audio.noteOff)) this.audio.stop();
  }
}
