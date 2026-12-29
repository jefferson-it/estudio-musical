/**
 * src/features/metronome/metronome-types.ts
 *
 * Tipos do metrônomo: estado, preferências e eventos de pulso.
 * Puro (sem React, Expo Router, telas nem áudio).
 */

export type MetronomeStatus = 'stopped' | 'playing';

/** Tipo do clique: acento no primeiro tempo ou pulso regular. */
export type ClickType = 'accent' | 'regular';

/** Preferências persistidas no aparelho. */
export type MetronomePreferences = {
  /** Batidas por minuto. */
  bpm: number;
  /** Batidas por compasso (1 a 16). */
  beatsPerMeasure: number;
  /** Subdivisões por batida (1, 2, 3 ou 4). */
  subdivision: number;
};

/** Um pulso do metrônomo (um clique agendado). */
export type MetronomeTickEvent = {
  /** Batida corrente dentro do compasso (1-based). */
  beat: number;
  /** Índice da subdivisão dentro da batida (0-based). */
  subdivisionIndex: number;
  /** Verdadeiro no primeiro pulso do compasso (batida 1, subdivisão 1). */
  isAccent: boolean;
  click: ClickType;
  /** Momento ideal do agendamento em ms (relógio monotônico). */
  tickMs: number;
};

export type MetronomeState = Readonly<{
  status: MetronomeStatus;
  bpm: number;
  beatsPerMeasure: number;
  subdivision: number;
  beat: number; // 1-based; 0 quando parado
  subdivisionIndex: number; // 0 quando parado
  isAccent: boolean;
}>;

export type MetronomeEngine = {
  /** Estado atual do motor. */
  getState(): MetronomeState;
  /** Inicia a reprodução a partir da batida 1 com acento. */
  start(): void;
  /** Para a reprodução e volta à batida 1. */
  stop(): void;
  /** Alterna entre tocar e parado. */
  toggle(): void;
  /** Define o BPM (clampeado à faixa suportada). Reagenda se estiver tocando. */
  setBpm(bpm: number): void;
  /** Define batidas por compasso (clampeado). */
  setBeatsPerMeasure(beats: number): void;
  /** Define subdivisões por batida (1, 2, 3 ou 4). */
  setSubdivision(subdivision: number): void;
  /**
   * Registra um toque no ritmo (tap tempo) e retorna o BPM detectado ou null
   * quando ainda não há intervalos suficientes.
   */
  tap(nowMs: number): number | null;
  /** Handler invocado a cada pulso agendado. */
  setTickHandler(handler: (event: MetronomeTickEvent) => void): void;
  /** Handler invocado quando o status de reprodução muda. */
  setStatusHandler(handler: (status: MetronomeStatus) => void): void;
  setErrorHandler(handler: (message: string | null) => void): void;
  /** Libera recursos (timer e áudio). */
  dispose(): void;
};

export interface MetronomeAudioPort {
  prepare?(): Promise<void>;
  playAccentClick(): void;
  playRegularClick(): void;
  readonly isAvailable: boolean;
  dispose(): void;
}
