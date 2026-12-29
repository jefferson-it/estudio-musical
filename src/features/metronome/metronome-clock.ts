/**
 * src/features/metronome/metronome-clock.ts
 *
 * Relógio de agendamento do metrônomo.
 *
 * Não usa `setInterval` solto: `setInterval` acumula atraso porque cada
 * disparo é agendado a partir do disparo anterior (e não de um instante
 * ideal), e atrasos na thread de JS se somam para sempre.
 *
 * O clock mantém um instante ideal (`nextTickMs`) no relógio monotônico e,
 * a cada pulso, avança um intervalo a partir desse instante ideal. O atraso
 * do próximo `setTimeout` é `nextTickMs - agora`, de modo que um pulso
 * atrasado não atrasa o seguinte: a deriva é corrigida continuamente.
 *
 * É independente de React, Expo Router, telas e áudio. O instante de agora
 * é injetável para que testes controlem o tempo com timers falsos.
 */

export type TickHandler = (tickMs: number, skipped?: number) => void;

function defaultNowMs(): number {
  return typeof globalThis.performance?.now === 'function'
    ? performance.now()
    : Date.now();
}

export class MetronomeClock {
  private intervalMs = 0;
  private nextTickMs = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running = false;
  private onTick: TickHandler | null = null;
  private readonly now: () => number;

  constructor(now: () => number = defaultNowMs) {
    this.now = now;
  }

  /** Inicia o agendamento. O primeiro pulso ocorre após `intervalMs` ms. */
  start(intervalMs: number, onTick: TickHandler): void {
    this.stop();
    this.intervalMs = Math.max(1, intervalMs);
    this.onTick = onTick;
    this.running = true;
    this.nextTickMs = this.now() + this.intervalMs;
    this.scheduleNext();
  }

  /**
   * Muda o intervalo mantendo o metrônomo tocando. O próximo pulso é
   * reagendado a partir do instante atual, sem pular nem duplicar pulsos.
   */
  setInterval(intervalMs: number): void {
    if (!this.running) {
      this.intervalMs = Math.max(1, intervalMs);
      return;
    }
    this.intervalMs = Math.max(1, intervalMs);
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.nextTickMs = this.now() + this.intervalMs;
    this.scheduleNext();
  }

  /** Para o agendamento e limpa o timer. */
  stop(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.running = false;
    this.onTick = null;
  }

  isRunning(): boolean {
    return this.running;
  }

  private scheduleNext(): void {
    if (!this.running || !this.onTick) return;

    const delay = Math.max(0, this.nextTickMs - this.now());
    this.timer = setTimeout(() => {
      if (!this.running || !this.onTick) return;

      const missed = Math.max(0, Math.floor((this.now() - this.nextTickMs) / this.intervalMs));
      const tickMs = this.nextTickMs + missed * this.intervalMs;
      // O próximo instante ideal é calculado a partir do instante ideal
      // deste pulso (não de agora), o que corrige a deriva.
      this.nextTickMs = tickMs + this.intervalMs;
      if (missed) this.onTick(tickMs, missed);
      else this.onTick(tickMs);

      if (this.running) {
        this.scheduleNext();
      }
    }, delay);
  }
}
