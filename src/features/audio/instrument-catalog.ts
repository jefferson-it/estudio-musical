import { TONE_PROGRAMS } from "./tone-programs";

export type InstrumentId = "piano" | "flute" | "violin" | "cello" | "trumpet" | "organ" | `t${number}`;
export type InstrumentZone = { rootMidi: number; source: number | string };
export type InstrumentDefinition = {
  id: InstrumentId;
  label: string;
  code: string;
  program: number;
  category: string;
  zones: InstrumentZone[];
  sustain: boolean;
};

const LOCAL_SOUNDS: Record<number, { id: InstrumentId; zones: InstrumentZone[] }> = {
  1: {
    id: "piano",
    zones: [
      { rootMidi: 48, source: require("../../../assets/audio/instruments/piano-c3.mp3") },
      { rootMidi: 72, source: require("../../../assets/audio/instruments/piano-c5.mp3") },
    ],
  },
  17: {
    id: "organ",
    zones: [
      { rootMidi: 36, source: require("../../../assets/audio/instruments/organ-c2.wav") },
      { rootMidi: 48, source: require("../../../assets/audio/instruments/organ-c3.wav") },
      { rootMidi: 60, source: require("../../../assets/audio/instruments/organ-c4.wav") },
      { rootMidi: 72, source: require("../../../assets/audio/instruments/organ-c5.wav") },
      { rootMidi: 84, source: require("../../../assets/audio/instruments/organ-c6.wav") },
      { rootMidi: 96, source: require("../../../assets/audio/instruments/organ-c7.wav") },
    ],
  },
  41: { id: "violin", zones: [{ rootMidi: 60, source: require("../../../assets/audio/instruments/violin-c4-vsco.wav") }] },
  43: { id: "cello", zones: [{ rootMidi: 48, source: require("../../../assets/audio/instruments/cello-c3.wav") }] },
  57: { id: "trumpet", zones: [{ rootMidi: 72, source: require("../../../assets/audio/instruments/trumpet-c5.wav") }] },
  74: {
    id: "flute",
    zones: [
      { rootMidi: 60, source: require("../../../assets/audio/instruments/flute-c4.wav") },
      { rootMidi: 72, source: require("../../../assets/audio/instruments/flute-c5.wav") },
    ],
  },
};

export function isSustainedProgram(program: number, category: string): boolean {
  const pluckedStrings = [46, 47, 178, 187];
  return ["Órgãos e acordeões", "Vozes", "Metais", "Madeiras e flautas", "Leads", "Pads"].includes(category)
    || (category === "Cordas" && !pluckedStrings.includes(program))
    || [110, 112, 133, 134, 135, 136, 137, 138, 140, 147, 156, 162, 185, 197, 200].includes(program);
}

export const INSTRUMENTS: InstrumentDefinition[] = TONE_PROGRAMS.map((program) => ({
  ...program,
  label: program.program === 17 ? "Órgão eletrônico Drawbar" : program.label,
  id: LOCAL_SOUNDS[program.program]?.id ?? program.code.toLowerCase() as InstrumentId,
  zones: LOCAL_SOUNDS[program.program]?.zones ?? [],
  sustain: isSustainedProgram(program.program, program.category),
}));

export const INSTRUMENT_CATEGORIES = [...new Set(INSTRUMENTS.map(({ category }) => category))];
export const DEFAULT_INSTRUMENT: InstrumentId = "piano";

export function getInstrument(id: string): InstrumentDefinition {
  return INSTRUMENTS.find((instrument) => instrument.id === id || instrument.code.toLowerCase() === id.toLowerCase()) ?? INSTRUMENTS[0];
}

export function searchInstruments(query: string, category?: string): InstrumentDefinition[] {
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const tokens = normalize(query).trim().split(/\s+/).filter(Boolean);
  return INSTRUMENTS.filter((instrument) => {
    if (category && instrument.category !== category) return false;
    const searchable = normalize(`${instrument.label} ${instrument.code} ${instrument.category}`);
    return tokens.every((token) => searchable.includes(token));
  });
}

export function midiFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function nearestZoneIndex(instrument: InstrumentDefinition, frequency: number): number {
  const midi = 69 + 12 * Math.log2(frequency / 440);
  return instrument.zones.reduce((bestIndex, zone, index) => {
    const bestDistance = Math.abs(instrument.zones[bestIndex].rootMidi - midi);
    return Math.abs(zone.rootMidi - midi) < bestDistance ? index : bestIndex;
  }, 0);
}
