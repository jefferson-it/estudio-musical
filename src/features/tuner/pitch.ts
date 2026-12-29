export type PitchReading = {
  frequency: number;
  note: string;
  octave: number;
  cents: number;
};

const NOTE_NAMES = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'];

export function frequencyForMidi(midi: number, a4 = 440): number {
  return a4 * 2 ** ((midi - 69) / 12);
}

export function centsFromTarget(frequency: number, targetFrequency: number): number | null {
  if (!Number.isFinite(frequency) || frequency <= 0 || !Number.isFinite(targetFrequency) || targetFrequency <= 0) return null;
  return 1200 * Math.log2(frequency / targetFrequency);
}

export function nearestNote(frequency: number, a4 = 440): PitchReading | null {
  if (!Number.isFinite(frequency) || frequency <= 0 || !Number.isFinite(a4) || a4 <= 0) return null;
  const exactMidi = 69 + 12 * Math.log2(frequency / a4);
  const midi = Math.round(exactMidi);
  return {
    frequency,
    note: NOTE_NAMES[((midi % 12) + 12) % 12],
    octave: Math.floor(midi / 12) - 1,
    cents: (exactMidi - midi) * 100,
  };
}

/** Difference function with a normalized valley threshold. Returns null for silence/noise. */
export function detectFundamental(samples: Float32Array, sampleRate: number): number | null {
  if (samples.length < 512 || !Number.isFinite(sampleRate) || sampleRate <= 0) return null;
  let mean = 0;
  for (let i = 0; i < samples.length; i++) mean += samples[i];
  mean /= samples.length;
  let energy = 0;
  for (let i = 0; i < samples.length; i++) {
    const value = samples[i] - mean;
    energy += value * value;
  }
  if (Math.sqrt(energy / samples.length) < 0.005) return null;

  const minLag = Math.max(2, Math.floor(sampleRate / 1200));
  const maxLag = Math.min(Math.floor(sampleRate / 70), Math.floor(samples.length / 2));
  const differences = new Float32Array(maxLag + 1);
  const normalized = new Float32Array(maxLag + 1);
  const comparisonLength = samples.length - maxLag;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < comparisonLength; i++) {
      const delta = samples[i] - samples[i + lag];
      sum += delta * delta;
    }
    differences[lag] = sum;
  }

  let cumulative = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    cumulative += differences[lag];
    normalized[lag] = (differences[lag] * (lag - minLag + 1)) / Math.max(cumulative, 1e-12);
  }

  // Escolhe o primeiro vale completo abaixo do limiar, não o primeiro ponto
  // que cruza o limiar. O ponto anterior ao período real também pode cruzá-lo.
  let bestLag = -1;
  for (let lag = minLag + 1; lag < maxLag; lag++) {
    const score = normalized[lag];
    if (score < 0.3 && score <= normalized[lag - 1] && score <= normalized[lag + 1]) {
      bestLag = lag;
      break;
    }
  }
  if (bestLag < 0) return null;

  const left = differences[bestLag - 1] ?? differences[bestLag];
  const center = differences[bestLag];
  const right = differences[bestLag + 1] ?? center;
  const denominator = left - 2 * center + right;
  const correction = Math.abs(denominator) > 1e-12 ? 0.5 * (left - right) / denominator : 0;
  return sampleRate / (bestLag + Math.max(-0.5, Math.min(0.5, correction)));
}

/** Suaviza leituras sucessivas e atravessa perdas breves sem apagar a nota. */
export class PitchTracker {
  private recent: number[] = [];
  private lastGood = -Infinity;

  reset() {
    this.recent = [];
    this.lastGood = -Infinity;
  }

  update(frequency: number | null, timestamp: number): { frequency: number | null; fresh: boolean } {
    if (frequency !== null && Number.isFinite(frequency) && frequency > 0) {
      if (timestamp - this.lastGood > 0.65) this.recent = [];
      this.recent = [...this.recent.slice(-2), frequency];
      this.lastGood = timestamp;
      const sorted = [...this.recent].sort((a, b) => a - b);
      return { frequency: sorted[Math.floor(sorted.length / 2)], fresh: true };
    }
    if (timestamp - this.lastGood <= 0.65 && this.recent.length) {
      const sorted = [...this.recent].sort((a, b) => a - b);
      return { frequency: sorted[Math.floor(sorted.length / 2)], fresh: false };
    }
    this.recent = [];
    return { frequency: null, fresh: false };
  }
}
