jest.mock('expo-audio', () => {
  const players: Array<Record<string, any>> = [];
  const createAudioPlayer = jest.fn((source: number) => {
    const player: Record<string, any> = {
      source,
      isLoaded: true,
      playing: false,
      currentTime: 0,
      volume: 1,
      loop: false,
      setPlaybackRate: jest.fn(),
      play: jest.fn(function (this: Record<string, any>) { this.playing = true; }),
      pause: jest.fn(function (this: Record<string, any>) { this.playing = false; }),
      seekTo: jest.fn(async function (this: Record<string, any>, seconds: number) { this.currentTime = seconds; }),
      replace: jest.fn(function (this: Record<string, any>, nextSource: number) { this.source = nextSource; this.isLoaded = true; }),
      remove: jest.fn(),
      addListener: jest.fn(() => ({ remove: jest.fn() })),
    };
    players.push(player);
    return player;
  });
  return {
    createAudioPlayer,
    setAudioModeAsync: jest.fn(async () => undefined),
    __players: players,
  };
});

import { ExpoAudioPort } from '@/features/audio/audio-port';
import { DEFAULT_INSTRUMENT, INSTRUMENTS } from '@/features/audio/instrument-catalog';

const mockedAudio = jest.requireMock('expo-audio') as {
  createAudioPlayer: jest.Mock;
  setAudioModeAsync: jest.Mock;
  __players: Array<Record<string, any>>;
};

describe('ExpoAudioPort', () => {
  beforeEach(() => {
    mockedAudio.__players.length = 0;
    mockedAudio.createAudioPlayer.mockClear();
    mockedAudio.setAudioModeAsync.mockClear();
  });

  it('usa piano como padrão e prepara um pool polifônico local', async () => {
    const port = new ExpoAudioPort();
    await port.setInstrument(DEFAULT_INSTRUMENT);

    expect(mockedAudio.setAudioModeAsync).toHaveBeenCalledWith(expect.objectContaining({
      playsInSilentMode: true,
      allowsRecording: false,
      shouldPlayInBackground: false,
    }));
    expect(mockedAudio.createAudioPlayer).toHaveBeenCalledTimes(24);
    expect(port.isAvailable).toBe(true);
    expect(INSTRUMENTS.map(({ id }) => id)).toEqual(['piano', 'flute', 'violin', 'cello', 'trumpet', 'organ']);

    port.dispose();
  });

  it('carrega as seis zonas CC0 do órgão eletrônico e mantém o som sustentado', async () => {
    const organ = INSTRUMENTS.find(({ id }) => id === 'organ');
    expect(organ?.label).toBe('Órgão eletrônico');
    expect(organ?.zones.map(({ rootMidi }) => rootMidi)).toEqual([36, 48, 60, 72, 84, 96]);
    expect(organ?.sustain).toBe(true);
    const port = new ExpoAudioPort();
    await port.setInstrument('organ');
    expect(port.isAvailable).toBe(true);
    expect(mockedAudio.__players).toHaveLength(24);
    expect(mockedAudio.__players.every((player) => player.loop === true)).toBe(true);
    port.playTone(261.625565, 1200);
    expect(mockedAudio.__players.some((player) => player.play.mock.calls.length === 1)).toBe(true);
    port.dispose();
  });

  it('mantém notas simultâneas e expande o pool em vez de interromper uma voz ativa', async () => {
    const port = new ExpoAudioPort();
    await port.setInstrument(DEFAULT_INSTRUMENT);
    for (let index = 0; index < 13; index++) port.noteOn(261.625565, `voice:${index}`);
    const playing = mockedAudio.__players.filter((player) => player.play.mock.calls.length > 0);
    expect(playing).toHaveLength(13);
    expect(mockedAudio.__players).toHaveLength(25);
    expect(playing.every((player) => player.pause.mock.calls.length === 0)).toBe(true);
    port.dispose();
  });

  it('aplica ataque e release graduais antes de liberar a voz', async () => {
    jest.useFakeTimers();
    const port = new ExpoAudioPort();
    await port.setInstrument(DEFAULT_INSTRUMENT);
    port.noteOn(261.625565, 'held-note');
    const player = mockedAudio.__players.find((candidate) => candidate.play.mock.calls.length > 0);
    expect(player).toBeDefined();
    expect(player?.volume).toBe(0);
    jest.advanceTimersByTime(20);
    expect(player?.volume).toBeGreaterThan(0);
    port.noteOff('held-note');
    jest.advanceTimersByTime(180);
    await Promise.resolve();
    expect(player?.volume).toBe(0);
    expect(player?.pause).toHaveBeenCalled();
    port.dispose();
    jest.useRealTimers();
  });

  it('emite nota e troca o timbre no mesmo motor sem recriar os players', async () => {
    const port = new ExpoAudioPort();
    await port.setInstrument(DEFAULT_INSTRUMENT);

    port.playTone(440, 300);
    expect(mockedAudio.__players.some((player) => player.play.mock.calls.length === 1)).toBe(true);

    const playerIds = [...mockedAudio.__players];
    await port.setInstrument('flute');

    expect(mockedAudio.__players).toHaveLength(24);
    expect(mockedAudio.__players.every((player, index) => player === playerIds[index])).toBe(true);
    expect(mockedAudio.__players.every((player) => player.replace.mock.calls.length === 1)).toBe(true);

    port.dispose();
  });
});
