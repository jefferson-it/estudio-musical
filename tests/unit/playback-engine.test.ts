import type { AudioPort, ToneOptions } from '@/features/audio/audio-port';
import type { Hymn, VoiceId } from '@/features/music-model/types';
import { DEFAULT_PLAYBACK_OPTIONS, PlaybackEngine } from '@/features/playback/playback-engine';

const VOICES: VoiceId[] = ['soprano', 'contralto', 'tenor', 'baixo'];
const PITCHES = [
  { step: 'C' as const, octave: 5, accidental: 'natural' as const },
  { step: 'E' as const, octave: 4, accidental: 'natural' as const },
  { step: 'G' as const, octave: 3, accidental: 'natural' as const },
  { step: 'C' as const, octave: 3, accidental: 'natural' as const },
];

function testHymn(): Hymn {
  return {
    id: 'satb-isolamento',
    number: 1,
    title: 'SATB — isolamento',
    key: { tonic: 'C', accidental: 'natural', mode: 'maior' },
    timeSignature: { beats: 4, beatType: 4 },
    divisions: 4,
    voices: VOICES.map((voice, index) => ({
      voice,
      measures: [{
        number: 1,
        durationTicks: 16,
        notes: [{
          kind: 'note',
          pitch: PITCHES[index],
          duration: { type: 'quarter', dots: 0, ticks: 4 },
          voice,
          position: { measure: 1, beat: 1, offset: 0 },
          traceability: { status: 'representado', source: 'teste-satb' },
        }],
        repeats: [],
        voltas: [],
      }],
    })),
    events: [],
    metadata: { source: 'teste-satb', schemaVersion: 1 },
    traceability: { status: 'representado', source: 'teste-satb' },
  } as Hymn;
}

class RecordingAudioPort implements AudioPort {
  isAvailable = true;
  noteOnCalls: Array<{ frequency: number; voiceId: string; options?: ToneOptions }> = [];
  cancelled: string[] = [];
  released: string[] = [];
  playTone(): void {}
  noteOn(frequency: number, voiceId: string, options?: ToneOptions): void {
    this.noteOnCalls.push({ frequency, voiceId, options });
  }
  noteOff(voiceId: string): void { this.released.push(voiceId); }
  cancelNote(voiceId: string): void { this.cancelled.push(voiceId); }
  unlock(): Promise<void> { return Promise.resolve(); }
  stop(): void {}
}

function playbackOptions(enabledVoices: readonly VoiceId[]) {
  return { ...DEFAULT_PLAYBACK_OPTIONS, enabledVoices };
}

const ALL_NON_EMPTY_SUBSETS = Array.from({ length: 15 }, (_, index) =>
  VOICES.filter((_, voiceIndex) => Boolean((index + 1) & (1 << voiceIndex))),
);

describe('PlaybackEngine — isolamento de vozes', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('toca exclusivamente as vozes marcadas em todas as 15 combinações SATB', async () => {
    for (const selected of ALL_NON_EMPTY_SUBSETS) {
      const audio = new RecordingAudioPort();
      const engine = new PlaybackEngine(audio);
      engine.configure(playbackOptions(selected));
      engine.load(testHymn());
      engine.play();
      await jest.advanceTimersByTimeAsync(0);

      const expectedIds = selected.map((voice) => 'score:1:' + VOICES.indexOf(voice)).sort();
      const receivedIds = audio.noteOnCalls.map(({ voiceId }) => voiceId).sort();
      expect(receivedIds).toEqual(expectedIds);
      expect(audio.noteOnCalls).toHaveLength(selected.length);
      engine.stop();
    }
  });

  it('silencia e cancela imediatamente as notas ativas quando uma voz é desmarcada', async () => {
    const audio = new RecordingAudioPort();
    const engine = new PlaybackEngine(audio);
    engine.configure(playbackOptions(VOICES));
    engine.load(testHymn());
    engine.play();
    await jest.advanceTimersByTimeAsync(0);
    expect(audio.noteOnCalls).toHaveLength(4);

    engine.configure(playbackOptions(['soprano']));
    expect(audio.cancelled.sort()).toEqual(['score:1:1', 'score:1:2', 'score:1:3']);
    expect(audio.cancelled).not.toContain('score:1:0');
    engine.stop();
  });

  it('não inicia áudio quando nenhuma voz está habilitada', async () => {
    const audio = new RecordingAudioPort();
    const engine = new PlaybackEngine(audio);
    engine.configure(playbackOptions([]));
    engine.load(testHymn());
    engine.play();
    await jest.advanceTimersByTimeAsync(0);
    expect(audio.noteOnCalls).toHaveLength(0);
    expect(engine.getSnapshot().isPlaying).toBe(false);
  });
});