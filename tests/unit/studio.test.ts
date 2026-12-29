/**
 * tests/unit/studio.test.ts
 *
 * Testes de `useStudio` (Onda 2 — fatia "estado e controles de estudo").
 *
 * Fixtures sintéticas, sem áudio, sem React renderizado na tela, sem Expo
 * Router. Exercita o hook com `renderHook` + `act`.
 */

import { act, renderHook } from '@testing-library/react-native';

import type { AudioPort } from '@/features/audio/audio-port';
import { NoOpAudioPort } from '@/features/audio/audio-port';
import type {
  Hymn,
  MusicalPosition,
  MusicalTraceability,
  VoiceId,
} from '@/features/music-model/types';
import { transpose } from '@/features/music-resolution/resolution';
import { useStudio } from '@/features/studio/studio';

function traceability(source = 'sintético'): MusicalTraceability {
  return { status: 'representado', source };
}

function position(measure: number, beat: number, offset = 0): MusicalPosition {
  return { measure, beat, offset };
}

function hymn(overrides: Partial<Hymn> = {}): Hymn {
  return {
    id: 'hino-sintetico-001',
    number: 1,
    title: 'Hino Sintético',
    key: { tonic: 'C', accidental: 'natural', mode: 'maior' },
    timeSignature: { beats: 4, beatType: 4 },
    divisions: 4,
    voices: [
      {
        voice: 'soprano',
        measures: [
          {
            number: 1,
            notes: [
              {
                kind: 'note',
                pitch: { step: 'C', octave: 4, accidental: 'natural' },
                duration: { type: 'quarter', dots: 0, ticks: 4 },
                voice: 'soprano',
                position: position(1, 1),
                traceability: traceability(),
              },
            ],
            repeats: [],
            voltas: [],
          },
        ],
      },
    ],
    events: [],
    metadata: { source: 'sintético', schemaVersion: 1 },
    traceability: traceability(),
    ...overrides,
  };
}

class FakeAudioPort implements AudioPort {
  isAvailable = true;
  playToneCalls: [number, number][] = [];
  stopCalls = 0;

  playTone(_frequency: number, _durationMs: number): void {
    this.playToneCalls.push([_frequency, _durationMs]);
  }

  stop(): void {
    this.stopCalls += 1;
  }
}

describe('useStudio — estado e controles de estudo', () => {
  it('inicia sem hino, com settings padrão e reprodução parada', async () => {
    const { result } = await renderHook(() => useStudio());

    expect(result.current.hino).toBeNull();
    expect(result.current.settings).toEqual({
      voiceInstruments: {},
      voiceOctaves: {},
      transposition: 0,
      bpm: 60,
      isRepeating: false,
    });
    expect(result.current.playback).toEqual({
      isPlaying: false,
      positionTicks: 0,
      activePosition: null,
    });
  });

  it('carrega hino e expõe o estado inicial de reprodução', async () => {
    const { result } = await renderHook(() => useStudio());
    const h = hymn();

    await act(() => result.current.loadHymn(h));

    expect(result.current.hino).toBe(h);
    expect(result.current.playback).toEqual({
      isPlaying: false,
      positionTicks: 0,
      activePosition: null,
    });
    expect(result.current.settings.transposition).toBe(0);
    expect(result.current.settings.bpm).toBe(60);
  });

  describe('setTransposition', () => {
    it('transpõe o hino pelo music-resolution e reflete em settings.transposition', async () => {
      const { result } = await renderHook(() => useStudio());

      await act(() => result.current.loadHymn(hymn()));
      await act(() => result.current.setTransposition(2));

      expect(result.current.settings.transposition).toBe(2);
      expect(result.current.hino).toEqual(transpose(hymn(), 2));
      // Posição (e eventos) preservados pela transposição.
      expect(result.current.hino!.voices[0].measures[0].notes[0].position).toEqual(
        position(1, 1),
      );
    });

    it('sem hino não transpõe e não lança', async () => {
      const { result } = await renderHook(() => useStudio());

      let error: Error | null = null;
      await act(() => {
        try {
          result.current.setTransposition(5);
        } catch (e) {
          error = e as Error;
        }
      });
      expect(error).toBeNull();
      expect(result.current.hino).toBeNull();
      expect(result.current.settings.transposition).toBe(0);
    });
  });

  describe('configurações de voz e andamento', () => {
    it('setVoiceInstrument atualiza apenas o instrumento da voz', async () => {
      const { result } = await renderHook(() => useStudio());
      await act(() => result.current.loadHymn(hymn()));

      await act(() => result.current.setVoiceInstrument('soprano', 'piano'));

      expect(result.current.settings.voiceInstruments).toEqual({ soprano: 'piano' });
      expect(result.current.settings.voiceOctaves).toEqual({});
      expect(result.current.settings.transposition).toBe(0);
      expect(result.current.settings.bpm).toBe(60);
    });

    it('setVoiceOctave atualiza apenas a oitava da voz', async () => {
      const { result } = await renderHook(() => useStudio());
      await act(() => result.current.loadHymn(hymn()));

      await act(() => result.current.setVoiceOctave('tenor', 3));

      expect(result.current.settings.voiceOctaves).toEqual({ tenor: 3 });
      expect(result.current.settings.voiceInstruments).toEqual({});
      expect(result.current.settings.bpm).toBe(60);
    });

    it('setBpm atualiza apenas o andamento', async () => {
      const { result } = await renderHook(() => useStudio());

      await act(() => result.current.setBpm(120));

      expect(result.current.settings.bpm).toBe(120);
      expect(result.current.settings.transposition).toBe(0);
      expect(result.current.settings.isRepeating).toBe(false);
    });
  });

  describe('toggleRepeat', () => {
    it('altera isRepeating de falso para verdadeiro e de volta', async () => {
      const { result } = await renderHook(() => useStudio());

      expect(result.current.settings.isRepeating).toBe(false);
      await act(() => result.current.toggleRepeat());
      expect(result.current.settings.isRepeating).toBe(true);
      await act(() => result.current.toggleRepeat());
      expect(result.current.settings.isRepeating).toBe(false);
    });
  });

  describe('reprodução', () => {
    it('agenda as notas da voz carregada e emite o tom no tempo musical', async () => {
      jest.useFakeTimers();
      const port = new FakeAudioPort();
      const { result } = await renderHook(() => useStudio({ audioPort: port }));
      await act(() => result.current.loadHymn(hymn()));
      await act(() => result.current.play());
      expect(result.current.playback.isPlaying).toBe(true);
      await act(() => jest.advanceTimersByTime(0));
      expect(port.playToneCalls).toHaveLength(1);
      expect(port.playToneCalls[0][0]).toBeCloseTo(261.63, 1);
      expect(result.current.playback.activePosition).toEqual(position(1, 1));
      await act(() => result.current.pause());
      expect(result.current.playback.isPlaying).toBe(false);
      expect(port.stopCalls).toBeGreaterThan(0);
      jest.useRealTimers();
    });

    it('agenda notas simultâneas de todas as vozes da partitura', async () => {
      jest.useFakeTimers();
      const port = new FakeAudioPort();
      const soprano = hymn().voices[0];
      const bass = {
        voice: 'bass' as VoiceId,
        measures: [{
          number: 1,
          notes: [{
            kind: 'note' as const,
            pitch: { step: 'C' as const, octave: 3, accidental: 'natural' as const },
            duration: { type: 'quarter' as const, dots: 0, ticks: 4 },
            voice: 'bass' as VoiceId,
            position: position(1, 1),
            traceability: traceability(),
          }],
          repeats: [],
          voltas: [],
        }],
      };
      const { result } = await renderHook(() => useStudio({ audioPort: port }));
      await act(() => result.current.loadHymn(hymn({ voices: [soprano, bass] })));
      await act(() => result.current.play());
      await act(() => jest.advanceTimersByTime(0));
      expect(port.playToneCalls).toHaveLength(2);
      const frequencies = port.playToneCalls.map(([frequency]) => frequency).sort((a, b) => a - b);
      expect(frequencies[0]).toBeCloseTo(130.81, 1);
      expect(frequencies[1]).toBeCloseTo(261.63, 1);
      await act(() => result.current.pause());
      jest.useRealTimers();
    });

    it('goToStart cancela a agenda e zera a posição', async () => {
      jest.useFakeTimers();
      const port = new FakeAudioPort();
      const { result } = await renderHook(() => useStudio({ audioPort: port }));
      await act(() => result.current.loadHymn(hymn()));
      await act(() => result.current.play());
      await act(() => result.current.goToStart());
      expect(result.current.playback.isPlaying).toBe(false);
      expect(result.current.playback.positionTicks).toBe(0);
      expect(result.current.playback.activePosition).toBeNull();
      expect(port.stopCalls).toBeGreaterThan(0);
      jest.useRealTimers();
    });

    it('sem hino, ações de reprodução não quebram', async () => {
      const { result } = await renderHook(() => useStudio());
      await act(() => result.current.play());
      await act(() => result.current.pause());
      await act(() => result.current.stop());
      await act(() => result.current.goToStart());
      expect(result.current.playback.isPlaying).toBe(false);
    });
  });
});
