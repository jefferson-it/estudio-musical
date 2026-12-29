import { midiFrequency, type InstrumentDefinition } from "./instrument-catalog";

export const SYNTH_SAMPLE_RATE = 22050;
export const SYNTH_ROOTS = [24, 48, 72, 96, 120] as const;

type Profile = { harmonics: number[]; decay: number; attack: number; release: number; vibrato?: number; noise?: number };
const PROFILES: Record<string, Profile> = {
  "Pianos": { harmonics: [1, .54, .22, .26, .1, .09], decay: 1.9, attack: .007, release: .25 },
  "Mallets e sinos": { harmonics: [1, .07, .47, .03, .31, .05], decay: 1.8, attack: .004, release: .32 },
  "Órgãos e acordeões": { harmonics: [1, .55, .28, .13, .16], decay: 0, attack: .023, release: .19 },
  "Guitarras e violões": { harmonics: [1, .24, .41, .19, .13, .18], decay: 2.3, attack: .008, release: .19 },
  "Baixos": { harmonics: [1, .64, .32, .1], decay: 1.5, attack: .012, release: .19 },
  "Cordas": { harmonics: [1, .45, .51, .35, .27, .17, .13, .09], decay: 0, attack: .05, release: .27, vibrato: .012 },
  "Vozes": { harmonics: [1, .12, .06, .43, .35, .22], decay: 0, attack: .08, release: .3, vibrato: .008 },
  "Metais": { harmonics: [1, .85, .74, .5, .38, .28, .21, .16], decay: 0, attack: .033, release: .2 },
  "Madeiras e flautas": { harmonics: [1, .22, .3, .08, .14, .05], decay: 0, attack: .032, release: .18, vibrato: .007 },
  "Leads": { harmonics: [1, .4, .45, .28, .24, .15, .16], decay: 0, attack: .017, release: .2 },
  "Pads": { harmonics: [1, .31, .2, .34, .11, .08], decay: 0, attack: .15, release: .42, vibrato: .014 },
  "Efeitos": { harmonics: [1, .2, .08, .29, .12], decay: 3.2, attack: .018, release: .25, noise: .24 },
  "Instrumentos do mundo": { harmonics: [1, .35, .27, .45, .19, .1], decay: 2.75, attack: .021, release: .25 },
  "Percussão": { harmonics: [1, .24, .67, .09, .4], decay: 12, attack: .003, release: .09, noise: .33 },
};

const DISTINCT_HARMONICS: Record<number, number[]> = {
  5: [1, .14, .35, .07, .2],
  7: [1, .71, .63, .52, .37, .19, .24],
  9: [1, .12, .35, .52, .17],
  12: [1, .03, .09, .12, .24],
  13: [1, .05, .57, .08, .11],
  17: [1, .69, .43, .22, .14, .08],
  18: [1, .82, .09, .41, .23, .13],
  19: [1, .73, .91, .28, .21, .35, .19],
  20: [1, .04, .4, .07, .21, .04, .12],
  21: [1, .61, .72, .28, .36, .23],
  69: [1, .73, .86, .41, .63, .19, .32],
  72: [1, .035, .54, .05, .15, .03, .13],
  74: [1, .06, .02, .025],
  81: [1, 0, .333, 0, .2, 0, .14, 0, .11],
  82: [1, .5, .333, .25, .2, .166, .14, .125],
  164: [1, .17, .076, .01],
  192: [1, .28, .52, .07, .3, .12],
};

export function timbreEnvelope(instrument: InstrumentDefinition): Profile {
  return PROFILES[instrument.category] ?? PROFILES.Pianos;
}

export function synthesizeTimbre(instrument: InstrumentDefinition, rootMidi: number): Float32Array {
  const profile = timbreEnvelope(instrument);
  const frequency = midiFrequency(rootMidi);
  const naturalDecay = profile.decay || 2.8;
  const cycles = instrument.sustain ? Math.max(1, Math.round(frequency * .45)) : 0;
  const length = cycles
    ? Math.round(cycles * SYNTH_SAMPLE_RATE / frequency)
    : Math.round(SYNTH_SAMPLE_RATE * Math.max(.24, Math.min(3.2, 6 / naturalDecay)));
  const buffer = new Float32Array(length);
  const weights = (DISTINCT_HARMONICS[instrument.program] ?? profile.harmonics).map((weight, index) => {
    // Deterministic differences between variants leave the basic character of the family intact.
    const color = ((instrument.program * 31 + index * 17) % 211 - 105) / 400;
    return frequency * (index + 1) > SYNTH_SAMPLE_RATE * .44 ? 0 : weight * (1 + (index ? color : 0));
  });
  const normalization = Math.max(1, weights.reduce((sum, value) => sum + value, 0));
  let random = instrument.program * 1973 + rootMidi;
  for (let i = 0; i < length; i++) {
    const t = i / SYNTH_SAMPLE_RATE;
    const turn = cycles ? (i / length) * cycles : t * frequency;
    const vibrato = profile.vibrato && cycles ? Math.sin(2 * Math.PI * i / length) * profile.vibrato : 0;
    let sample = 0;
    for (let h = 0; h < weights.length; h++) {
      if (!weights[h]) continue;
      const overtone = h + 1;
      const stretching = !cycles && instrument.category === "Mallets e sinos" ? 1 + h * .014 : 1;
      const damping = cycles ? 1 : Math.exp(-t * h * naturalDecay * .58);
      sample += weights[h] * Math.sin(2 * Math.PI * (turn * overtone * stretching + vibrato)) * damping;
    }
    if (profile.noise && !cycles) {
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      sample += (random / 2147483648 - 1) * profile.noise * Math.exp(-t * naturalDecay);
    }
    const envelope = cycles ? 1 : Math.exp(-t * naturalDecay) * Math.min(1, (length - 1 - i) / (SYNTH_SAMPLE_RATE * .04));
    buffer[i] = sample / normalization * envelope;
  }
  return buffer;
}

export function monoPcmWav(samples: Float32Array, sampleRate: number): Uint8Array {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const view = new DataView(bytes.buffer);
  for (const [offset, tag] of [[0, "RIFF"], [8, "WAVE"], [12, "fmt "], [36, "data"]] as const) {
    for (let i = 0; i < tag.length; i++) bytes[offset + i] = tag.charCodeAt(i);
  }
  view.setUint32(4, bytes.length - 8, true);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  view.setUint32(40, bytes.length - 44, true);
  for (let i = 0; i < samples.length; i++) {
    view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), true);
  }
  return bytes;
}
