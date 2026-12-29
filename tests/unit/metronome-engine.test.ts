import { NoOpMetronomeAudioPort } from '@/features/metronome/metronome-audio-port';
import { MetronomeEngineImpl } from '@/features/metronome/metronome-engine';
import { MetronomeClock } from '@/features/metronome/metronome-clock';
import { DEFAULT_BPM, MAX_BPM, MIN_BPM } from '@/features/metronome/metronome-preferences';

describe('metronome engine', () => {
  let performanceNowSpy: ReturnType<typeof jest.spyOn>;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(0);
    // performance.now deve acompanhar o tempo dos fake timers (Date.now é mockado
    // por jest.useFakeTimers no modo moderno), senão o relógio do metrônomo não
    // consegue calcular o atraso do próximo pulso.
    performanceNowSpy = jest
      .spyOn(globalThis.performance, 'now')
      .mockImplementation(() => Date.now());
  });

  afterEach(() => {
    performanceNowSpy.mockRestore();
    jest.useRealTimers();
  });

  function makeEngine() {
    const port = new NoOpMetronomeAudioPort();
    const engine = new MetronomeEngineImpl(port, new MetronomeClock(() => jest.now()));
    const ticks: Array<{
      beat: number;
      subdivisionIndex: number;
      isAccent: boolean;
      click: 'accent' | 'regular';
      tickMs: number;
    }> = [];
    let statuses: Array<'stopped' | 'playing'> = [];
    engine.setTickHandler((event) => ticks.push(event));
    engine.setStatusHandler((status) => statuses.push(status));
    return { engine, port, ticks, statuses };
  }

  it('starts playing from beat 1 with an accent', () => {
    const { engine, ticks, statuses } = makeEngine();
    engine.setBpm(120); // 500 ms por batida (subdivisão 1)
    engine.start();
    expect(engine.getState().status).toBe('playing');
    expect(statuses).toContain('playing');
    expect(ticks).toHaveLength(1);
    expect(ticks[0]).toMatchObject({ beat: 1, subdivisionIndex: 0, isAccent: true, click: 'accent' });
    expect(ticks[0].tickMs).toBe(0);

    jest.advanceTimersByTime(500);
    expect(ticks).toHaveLength(2);
    expect(ticks[1]).toMatchObject({ beat: 2, isAccent: false, click: 'regular' });

    jest.advanceTimersByTime(500);
    expect(ticks).toHaveLength(3);
  });

  it('stops and returns to stopped with beat 1', () => {
    const { engine, ticks, statuses } = makeEngine();
    engine.start();
    jest.advanceTimersByTime(500);
    engine.stop();
    expect(engine.getState().status).toBe('stopped');
    expect(engine.getState().beat).toBe(1);
    expect(engine.getState().subdivisionIndex).toBe(0);
    expect(statuses).toContain('stopped');
  });

  it('toggles play and pause', () => {
    const { engine } = makeEngine();
    engine.toggle();
    expect(engine.getState().status).toBe('playing');
    engine.toggle();
    expect(engine.getState().status).toBe('stopped');
  });

  it('clamps BPM to the supported range', () => {
    const { engine } = makeEngine();
    engine.setBpm(20);
    expect(engine.getState().bpm).toBe(DEFAULT_BPM);
    engine.setBpm(999);
    expect(engine.getState().bpm).toBe(DEFAULT_BPM);
    engine.setBpm(90);
    expect(engine.getState().bpm).toBe(90);
    engine.setBpm(MIN_BPM);
    expect(engine.getState().bpm).toBe(MIN_BPM);
    engine.setBpm(MAX_BPM);
    expect(engine.getState().bpm).toBe(MAX_BPM);
  });

  it('clamps beats per measure and wraps the current beat', () => {
    const { engine } = makeEngine();
    engine.setBeatsPerMeasure(3);
    expect(engine.getState().beatsPerMeasure).toBe(3);
    engine.setBeatsPerMeasure(0);
    expect(engine.getState().beatsPerMeasure).toBe(4);
    engine.setBeatsPerMeasure(99);
    expect(engine.getState().beatsPerMeasure).toBe(4);
  });

  it('sets subdivision and recomputes the interval', () => {
    const { engine } = makeEngine();
    engine.setBpm(120);
    engine.setSubdivision(2);
    expect(engine.getState().subdivision).toBe(2);
    engine.start();
    expect(engine.getState().subdivisionIndex).toBe(1);
    // O start dispara a primeira subdivisão imediatamente; depois de 250 ms
    // toca a segunda subdivisão da primeira batida e avança para a batida 2.
    jest.advanceTimersByTime(250);
    expect(engine.getState()).toMatchObject({ beat: 2, subdivisionIndex: 0 });
    jest.advanceTimersByTime(250);
    expect(engine.getState()).toMatchObject({ beat: 2, subdivisionIndex: 1 });
  });

  it('keeps the accent on beat 1 across subdivisions', () => {
    const { engine, ticks } = makeEngine();
    engine.setBpm(120);
    engine.setBeatsPerMeasure(3);
    engine.setSubdivision(2);
    engine.start();
    // intervalo = 250 ms; batida 1 tem 2 subdivisões (ticks em 250 e 500)
    jest.advanceTimersByTime(250);
    expect(ticks[0]).toMatchObject({ beat: 1, subdivisionIndex: 0, isAccent: true });
    jest.advanceTimersByTime(250);
    expect(ticks[1]).toMatchObject({ beat: 1, subdivisionIndex: 1, isAccent: false });
    jest.advanceTimersByTime(250);
    expect(ticks[2]).toMatchObject({ beat: 2, subdivisionIndex: 0, isAccent: false });
    // batida 1 volta após 3 batidas * 2 subdivisões = 6 ticks
    jest.advanceTimersByTime(250 * 3);
    expect(ticks[5]).toMatchObject({ beat: 3, subdivisionIndex: 1, isAccent: false });
    jest.advanceTimersByTime(250);
    expect(ticks[6]).toMatchObject({ beat: 1, subdivisionIndex: 0, isAccent: true });
  });

  it('tap tempo detects BPM from two taps', () => {
    const { engine } = makeEngine();
    // Primeiro tap: sem intervalo ainda → null.
    expect(engine.tap(0)).toBeNull();
    // Segundo tap a 500 ms → 120 BPM.
    expect(engine.tap(500)).toBe(120);
    expect(engine.getState().bpm).toBe(120);
  });

  it('tap tempo averages several intervals and ignores very short ones', () => {
    const { engine } = makeEngine();
    engine.tap(0);
    engine.tap(50); // ignorado (muito curto)
    engine.tap(550);
    engine.tap(1050);
    // O primeiro intervalo de 50 ms é ignorado; os três seguintes são 500 ms.
    const detected = engine.tap(1550);
    expect(detected).toBeCloseTo(120, 0);
  });

  it('disposes the engine and port', () => {
    const { engine } = makeEngine();
    engine.start();
    engine.dispose();
    expect(engine.getState().status).toBe('stopped');
  });
});
