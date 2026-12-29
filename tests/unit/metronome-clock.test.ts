import { MetronomeClock } from '@/features/metronome/metronome-clock';

describe('metronome clock', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(0);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('schedules the first tick after the interval', () => {
    const ticks: number[] = [];
    const clock = new MetronomeClock(() => jest.now());
    clock.start(100, (tickMs) => ticks.push(tickMs));
    expect(clock.isRunning()).toBe(true);
    expect(ticks).toEqual([]);

    jest.advanceTimersByTime(99);
    expect(ticks).toEqual([]);

    jest.advanceTimersByTime(1);
    expect(ticks).toEqual([100]);
  });

  it('advances ticks from the ideal instant, correcting drift', () => {
    const ticks: number[] = [];
    const clock = new MetronomeClock(() => jest.now());
    clock.start(100, (tickMs) => ticks.push(tickMs));

    // Primeiro tick no instante ideal 100.
    jest.advanceTimersByTime(100);
    expect(ticks).toEqual([100]);

    // O relógio agenda cada batida pelo instante ideal anterior.
    jest.advanceTimersByTime(100);
    expect(ticks).toEqual([100, 200]);

    jest.advanceTimersByTime(100);
    expect(ticks).toEqual([100, 200, 300]);
  });

  it('stops and reports not running', () => {
    const clock = new MetronomeClock(() => jest.now());
    clock.start(100, () => {});
    expect(clock.isRunning()).toBe(true);
    clock.stop();
    expect(clock.isRunning()).toBe(false);
    jest.advanceTimersByTime(1000);
    expect(clock.isRunning()).toBe(false);
  });

  it('changes interval while running, rescheduling from now', () => {
    const ticks: number[] = [];
    const clock = new MetronomeClock(() => jest.now());
    clock.start(100, (tickMs) => ticks.push(tickMs));

    jest.advanceTimersByTime(50);
    expect(ticks).toEqual([]);

    // Muda o intervalo para 200 a partir de agora (t = 50).
    clock.setInterval(200);
    // O próximo tick deve ocorrer em t + 200 = 250.
    jest.advanceTimersByTime(200);
    expect(ticks).toEqual([250]);
  });

  it('does not schedule after stop', () => {
    const ticks: number[] = [];
    const clock = new MetronomeClock(() => jest.now());
    clock.start(100, (tickMs) => ticks.push(tickMs));
    jest.advanceTimersByTime(100);
    expect(ticks).toEqual([100]);

    clock.stop();
    jest.advanceTimersByTime(1000);
    expect(ticks).toEqual([100]);
  });
});
