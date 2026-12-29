/**
 * src/features/music-model/types.ts
 *
 * Modelo de domínio musical do Studio Music (Fase 2 — fatia 2).
 *
 * Define apenas TIPOS. Não há parser, motor de reprodução, transposição nem
 * áudio aqui. É o contrato entre o parser MusicXML/MXL (fatia 3), o motor de
 * reprodução/métronomo (fatias futuras) e as telas.
 *
 * Independente de React, Expo Router, telas, catálogo, CDN e áudio.
 * Nenhuma dependência nova é introduzida.
 *
 * Regras de rastreabilidade (AGENTS.md seção 8):
 *  - nenhum elemento musical relevante é descartado silenciosamente;
 *  - todo elemento tem posição musical, escopo de voz, origem rastreável
 *    (campo `source`) e status de rastreabilidade;
 *  - elementos que o motor ainda não suportam carregam status `nao-suportado`
 *    e continuam presentes no modelo — nunca somem.
 */

// ---------------------------------------------------------------------------
// Rastreabilidade
// ---------------------------------------------------------------------------

/**
 * Estado rastreável de um elemento musical, conforme AGENTS.md seção 8.
 *
 * - identificado: o elemento foi lido da partitura/referência.
 * - representado: o elemento existe neste modelo de domínio.
 * - validado: o elemento passou em validação de integridade do modelo.
 * - suportado: o motor de reprodução/partitura sabe interpretá-lo.
 * - testado: há teste cobrindo o elemento.
 * - nao-suportado: o motor não suporta o elemento; ele é mantido no modelo
 *   e sinalizado explicitamente, nunca descartado silenciosamente.
 */
export type TraceabilityStatus =
  | 'identificado'
  | 'representado'
  | 'validado'
  | 'suportado'
  | 'testado'
  | 'nao-suportado';

export interface MusicalTraceability {
  status: TraceabilityStatus;
  /**
   * Origem rastreável do elemento: caminho do arquivo de origem e, quando
   * aplicável, linha (ex.: `fixtures/synthetic.hmx:42`).
   * Use `'sintético'` para elementos criados em fixtures de teste.
   */
  source: string;
}

// ---------------------------------------------------------------------------
// Posição musical
// ---------------------------------------------------------------------------

/**
 * Âncora de todo evento e nota no modelo. Posiciona o elemento dentro do
 * compasso, independentemente de vozes ou de interpretação.
 */
export interface MusicalPosition {
  /** Número do compasso, a partir de 1. */
  measure: number;
  /** Batida dentro do compasso, a partir de 1. */
  beat: number;
  /** Offset dentro da batida, em ticks (divisões de quarta nota). */
  offset: number;
}

// ---------------------------------------------------------------------------
// Vozes
// ---------------------------------------------------------------------------

export type VoiceName = 'soprano' | 'contralto' | 'tenor' | 'baixo';

/**
 * ID de voz. Além das quatro vozes clássicas, aceita vozes genéricas
 * (`voice-1`, `voice-2`, ...) para arranjos que não se encaixam nas padrão.
 */
export type VoiceId = VoiceName | `voice-${number}`;

/**
 * Escopo de um evento de interpretação: 'all' afeta todas as vozes; um
 * VoiceId afeta apenas essa voz.
 */
export type VoiceScope = 'all' | VoiceId;

// ---------------------------------------------------------------------------
// Durações
// ---------------------------------------------------------------------------

/**
 * Tipo da duração, mesma convenção do MusicXML (whole, half, quarter, ...).
 * Usado para notação; o valor numérico para cálculos fica em `ticks`.
 */
export type DurationType =
  | 'whole'
  | 'half'
  | 'quarter'
  | 'eighth'
  | '16th'
  | '32nd'
  | '64th'
  | '128th'
  | '256th';

/**
 * semibreve, mínima, semínima, colcheia, semicolcheia, fusiná, ...
 * `ticks` já considera os pontos e é a unidade de posicionamento rítmico.
 */
export interface Duration {
  type: DurationType;
  /** Número de pontos (0 = sem ponto). Cada ponto adiciona metade do anterior. */
  dots: number;
  /** Valor em ticks (divisões de quarta nota), já considerando os pontos. */
  ticks: number;
}

// ---------------------------------------------------------------------------
// Altura e notas
// ---------------------------------------------------------------------------

export type Step = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';

export type Accidental = 'natural' | 'sharp' | 'flat' | 'double-sharp' | 'double-flat';

export interface Pitch {
  step: Step;
  octave: number;
  accidental: Accidental;
}

export type TieType = 'start' | 'stop' | 'continue';

/**
 * Tercina (3 no espaço de 2), quiáltera (5 no espaço de 4), etc.
 * Anotada na nota para redistribuição de tempo na resolução estrutural.
 */
export interface Tuplet {
  /** Número de notas realmente escritas no espaço de `normal` notas. */
  actual: number;
  /** Número de notas no espaço normal. */
  normal: number;
}

/** Dados editoriais do MusicXML, independentes da execução musical. */
export interface NoteEngraving {
  x?: number;
  stem?: 'up' | 'down' | 'none';
  chord?: boolean;
  lane?: string;
  accidental?: string;
  lyrics?: { verse: number; text: string; syllabic?: string; extend?: boolean }[];
  beams?: { number: number; type: string }[];
}

export interface Note {
  /** 'note' = nota com altura; 'rest' = pausa/silêncio (não descartado). */
  kind: 'note' | 'rest';
  /** Altura da nota. Obrigatório quando kind === 'note'. */
  pitch?: Pitch;
  duration: Duration;
  /** Voz à qual a nota pertence. */
  voice: VoiceId;
  /** Posição musical onde a nota começa. */
  position: MusicalPosition;
  engraving?: NoteEngraving;
  /** Ligação (tie) com a nota seguinte/anterior, quando houver. */
  tie?: TieType;
  /** Tuplet (tercina/quiáltera) a que a nota pertence, quando houver. */
  tuplet?: Tuplet;
  /** Rastreabilidade do elemento. */
  traceability: MusicalTraceability;
}

// ---------------------------------------------------------------------------
// Compasso
// ---------------------------------------------------------------------------

export interface TimeSignature {
  /** Numerador do compasso (ex.: 4 em 4/4). */
  beats: number;
  /** Denominador do compasso (4 = quarta nota, 8 = oitava). */
  beatType: number;
}

export type RepeatMarkerKind = 'start' | 'stop' | 'forward';

export interface RepeatMarker {
  kind: RepeatMarkerKind;
  /** Quantas vezes repete (apenas significativo para 'stop' com times). */
  times?: number;
}

/**
 * Casa alternativa (primeira/segunda casa etc.) de repetição.
 */
export interface Volta {
  /** Número da casa (1 = primeira, 2 = segunda, ...). */
  number: number;
  type: 'start' | 'stop';
}

export interface MeasureEngraving {
  width?: number;
  newSystem?: boolean;
  newPage?: boolean;
  staffDistance?: number;
  barStyle?: string;
}

export interface Measure {
  number: number;
  engraving?: MeasureEngraving;
  clef?: { sign: 'G' | 'F' | 'C'; line: number };
  /** Duração real escrita, inclusive em anacruses e compassos incompletos. */
  durationTicks?: number;
  key?: Key;
  /** Mudança de compasso neste compasso (opcional; herda do hino quando ausente). */
  timeSignature?: TimeSignature;
  notes: Note[];
  /** Marcadores de repetição neste compasso. */
  repeats: RepeatMarker[];
  /** Casas alternativas neste compasso. */
  voltas: Volta[];
}

// ---------------------------------------------------------------------------
// Tom (key)
// ---------------------------------------------------------------------------

export type KeyMode = 'maior' | 'menor';

export interface Key {
  tonic: Step;
  accidental: Accidental;
  mode: KeyMode;
}

// ---------------------------------------------------------------------------
// Metadados e hino
// ---------------------------------------------------------------------------

export interface HymnMetadata {
  /** Caminho/linha do arquivo de origem ou 'sintético'. */
  source: string;
  composer?: string;
  lyricist?: string;
  /** Versão do esquema do modelo de domínio. */
  schemaVersion: number;
}

export interface VoicePart {
  voice: VoiceId;
  instrument?: string;
  /** Identidade do pentagrama original (não da voz de playback). */
  staffId?: string;
  measures: Measure[];
}

export interface Hymn {
  id: string;
  /** Número do hino no hinário (opcional). */
  number?: number;
  title: string;
  key: Key;
  /** Compasso principal do hino; compassos individuais podem sobrescrever. */
  timeSignature: TimeSignature;
  /** Resolução rítmica: ticks por quarta nota (divisões do MusicXML). */
  divisions: number;
  /** Partes por voz. */
  voices: VoicePart[];
  /** Eventos de interpretação do Hinário do Maestro, ancorados em posição musical. */
  events: InterpretationEvent[];
  /** Indicações da partitura substituídas no mesmo ponto pela camada do Maestro. */
  interpretationOverrides?: { score: InterpretationEvent; maestro: InterpretationEvent }[];
  engraving?: { width?: number; height?: number; leftMargin?: number; rightMargin?: number; topMargin?: number; bottomMargin?: number };
  metadata: HymnMetadata;
  traceability: MusicalTraceability;
}

// ---------------------------------------------------------------------------
// Eventos de interpretação (Hinário do Maestro)
// ---------------------------------------------------------------------------

export type DynamicsLevel = 'ppp' | 'pp' | 'p' | 'mp' | 'mf' | 'f' | 'ff' | 'fff';

export type ArticulationType =
  | 'staccato'
  | 'legato'
  | 'accent'
  | 'tenuto'
  | 'marcato'
  | 'slur-start'
  | 'slur-stop';

export type InterpretationEventKind =
  | 'dynamics'
  | 'crescendo'
  | 'diminuendo'
  | 'diminuendo-end'
  | 'fermata'
  | 'ritornello'
  | 'poco-rall'
  | 'ritardando'
  | 'accelerando'
  | 'articulation'
  | 'tempo'
  | 'pause'
  | 'unsupported';

export interface InterpretationEventBase {
  kind: InterpretationEventKind;
  /** Posição musical onde o evento se aplica. */
  position: MusicalPosition;
  /** Escopo de voz: 'all' ou uma voz específica. */
  voiceScope: VoiceScope;
  /** Rastreabilidade do elemento. */
  traceability: MusicalTraceability;
}

export interface DynamicsEvent extends InterpretationEventBase {
  kind: 'dynamics';
  level: DynamicsLevel;
}

export interface CrescendoEvent extends InterpretationEventBase {
  kind: 'crescendo';
  from: DynamicsLevel;
  to: DynamicsLevel;
  endPosition: MusicalPosition;
}

export interface DiminuendoEvent extends InterpretationEventBase {
  kind: 'diminuendo';
  from: DynamicsLevel;
  to: DynamicsLevel;
  endPosition: MusicalPosition;
}

/**
 * Diminuendo no fim do hino (AGENTS.md seção 7).
 */
export interface DiminuendoEndEvent extends InterpretationEventBase {
  kind: 'diminuendo-end';
  from: DynamicsLevel;
  to: DynamicsLevel;
  endPosition: MusicalPosition;
}

export interface FermataEvent extends InterpretationEventBase {
  kind: 'fermata';
  /** Extensão adicional em ticks, quando indicada na partitura. */
  holdTicks?: number;
}

export interface RitornelloEvent extends InterpretationEventBase {
  kind: 'ritornello';
  /** Compasso para o qual o ritornello retorna, quando indicado. */
  returnToMeasure?: number;
}

export interface PocoRallentandoEvent extends InterpretationEventBase {
  kind: 'poco-rall';
}

export interface RitardandoEvent extends InterpretationEventBase {
  kind: 'ritardando';
}

export interface AccelerandoEvent extends InterpretationEventBase {
  kind: 'accelerando';
}

export interface ArticulationEvent extends InterpretationEventBase {
  kind: 'articulation';
  type: ArticulationType;
}

/** Andamento/BPM em uma posição musical. */
export interface TempoEvent extends InterpretationEventBase {
  kind: 'tempo';
  bpm: number;
}

/** Pausa/silêncio marcado na partitura (não descartado silenciosamente). */
export interface PauseEvent extends InterpretationEventBase {
  kind: 'pause';
}

export interface UnsupportedInterpretationEvent extends InterpretationEventBase {
  kind: 'unsupported';
  element: string;
  attributes?: Record<string, string>;
  notation?: string;
}

export type InterpretationEvent =
  | DynamicsEvent
  | CrescendoEvent
  | DiminuendoEvent
  | DiminuendoEndEvent
  | FermataEvent
  | RitornelloEvent
  | PocoRallentandoEvent
  | RitardandoEvent
  | AccelerandoEvent
  | ArticulationEvent
  | TempoEvent
  | PauseEvent
  | UnsupportedInterpretationEvent;
