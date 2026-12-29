import { memo, useMemo } from 'react';
import { Circle, Ellipse, G, Line, Path, Rect, Svg, Text as SvgText } from 'react-native-svg';

import type { Accidental, Hymn, InterpretationEvent, Measure, MusicalPosition, Note, Pitch, Step, VoiceId } from '@/features/music-model/types';
import { transpose } from '@/features/music-resolution/resolution';
import { useAppTheme } from '@/features/settings/settings-context';
import { MEASURES_PER_PAGE, scoreMeasureNumbers, voiceLabel } from '@/features/studio/score-pages';

export type MusicStaffProps = {
  hymn: Hymn;
  transposition: number;
  activePosition: MusicalPosition | null;
  divisions?: number;
  testID?: string;
  availableWidth?: number;
  zoom?: number;
  pageIndex?: number;
  pageMode?: 'single' | 'double';
  visibleVoices?: string[];
};

const LINE = 12;
const HALF_LINE = LINE / 2;
const GUTTER = 16;
const HEADER = 62;
const NOTE_RX = 7;
const STEP_INDEX: Record<Step, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const ACCIDENTALS: Record<Accidental, string> = { natural: '♮', sharp: '♯', flat: '♭', 'double-sharp': '𝄪', 'double-flat': '𝄫' };
const FLAGS: Partial<Record<Note['duration']['type'], number>> = { eighth: 1, '16th': 2, '32nd': 3, '64th': 4, '128th': 5, '256th': 6 };

type Clef = NonNullable<Measure['clef']>;

function pitchIndex(pitch: Pitch) {
  return 7 * pitch.octave + STEP_INDEX[pitch.step];
}

function unitsFromBottom(pitch: Pitch, clef: Clef) {
  const anchor = { G: pitchIndex({ step: 'G', octave: 4, accidental: 'natural' }), F: 24, C: 28 };
  return pitchIndex(pitch) - anchor[clef.sign] + (clef.line - 1) * 2;
}

function defaultClef(voice: VoiceId): Clef {
  return voice === 'baixo' || voice === 'tenor' ? { sign: 'F', line: 4 } : { sign: 'G', line: 2 };
}

function labelEvent(event: InterpretationEvent): string {
  switch (event.kind) {
    case 'dynamics': return event.level;
    case 'tempo': return `♩ = ${event.bpm}`;
    case 'fermata': return 'fermata';
    case 'crescendo': return 'cresc.';
    case 'diminuendo':
    case 'diminuendo-end': return 'dim.';
    case 'poco-rall': return 'poco rall.';
    case 'ritardando': return 'rit.';
    case 'accelerando': return 'accel.';
    case 'articulation': return event.type;
    case 'ritornello': return 'ritornello';
    case 'pause': return 'pausa';
    case 'unsupported': return event.element;
  }
}

function ClefSymbol({ clef, x, y, ink }: { clef: Clef; x: number; y: number; ink: string }) {
  if (clef.sign === 'G') {
    return <Path testID="music-clef-treble" d="M 4 24 C 18 32 21 21 16 8 C 8 -17 8 -33 16 -39 C 29 -30 16 -21 6 -12 C -9 2 4 16 15 10 C 27 5 17 -9 10 -3 C 4 1 8 5 11 5" x={x} y={y} fill="none" stroke={ink} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" />;
  }
  if (clef.sign === 'F') {
    return <G x={x} y={y}>
      <Path d="M 3 -2 C -1 -16 24 -18 22 -3 C 21 9 9 17 0 21 C 13 10 17 2 16 -5 C 15 -12 8 -12 6 -7 Z" fill={ink} />
      <Circle cx={5} cy={-3} r={3.2} fill={ink} />
      <Circle cx={27} cy={-6} r={2.2} fill={ink} />
      <Circle cx={27} cy={6} r={2.2} fill={ink} />
    </G>;
  }
  return <G x={x} y={y}>
    <Path d="M 1 -21 V 21 M 6 -21 V 21 M 11 -19 C 26 -23 27 -8 14 -4 L 9 0 L 14 4 C 27 8 26 23 11 19" fill="none" stroke={ink} strokeWidth={2.5} />
  </G>;
}

function RestSymbol({ x, y, note, ink }: { x: number; y: number; note: Note; ink: string }) {
  const { type, dots } = note.duration;
  const flags = FLAGS[type] ?? 0;
  return <G x={x} y={y}>
    {type === 'whole' || type === 'half' ? <Rect x={-6} y={type === 'whole' ? 0 : -5} width={12} height={5} fill={ink} />
      : type === 'quarter' ? <Path d="M -3 -15 L 5 -5 L -3 2 L 2 8 Q -7 7 -2 15" fill="none" stroke={ink} strokeWidth={2.3} strokeLinejoin="round" />
      : <>
          <Line x1={4} x2={-3} y1={-12} y2={flags * 4 + 1} stroke={ink} strokeWidth={1.6} />
          {Array.from({ length: flags }, (_, index) => <G key={index} y={index * 5 - 11}>
            <Circle cx={-4} cy={0} r={2.7} fill={ink} />
            <Path d="M -4 2 Q 2 7 4 0" fill="none" stroke={ink} strokeWidth={1.4} />
          </G>)}
        </>}
    {Array.from({ length: dots }, (_, index) => <Circle key={`dot-${index}`} cx={10 + 5 * index} cy={-3} r={1.6} fill={ink} />)}
  </G>;
}

export const MusicStaff = memo(function MusicStaff({ hymn, transposition, activePosition, divisions, testID, availableWidth = 580, zoom = 1, pageIndex = 0, pageMode = 'single', visibleVoices }: MusicStaffProps) {
  const { palette } = useAppTheme();
  const scored = useMemo(() => transposition ? transpose(hymn, transposition) : hymn, [hymn, transposition]);
  const allNumbers = useMemo(() => scoreMeasureNumbers(scored), [scored]);
  const density = useMemo(() => {
    const onsets = new Map<number, Set<string>>();
    for (const part of scored.voices) {
      for (const measure of part.measures) {
        const positions = onsets.get(measure.number) ?? new Set<string>();
        for (const { position } of measure.notes) positions.add(`${position.beat}:${position.offset}`);
        onsets.set(measure.number, positions);
      }
    }
    return onsets;
  }, [scored]);
  const voices = visibleVoices?.length ? scored.voices.filter((part) => visibleVoices.includes(part.voice)) : scored.voices;
  const pagesPerSpread = pageMode === 'double' ? 2 : 1;
  const firstPage = pagesPerSpread * pageIndex;
  const pages = Array.from({ length: pagesPerSpread }, (_, index) => {
    const page = firstPage + index;
    const numbers = allNumbers.slice(page * MEASURES_PER_PAGE, (page + 1) * MEASURES_PER_PAGE);
    return { page, numbers };
  }).filter(({ numbers }, index) => numbers.length || index === 0);
  const measureWidth = Math.max(120, ...pages.flatMap(({ numbers }) => numbers.map((measure) => 40 + 23 * (density.get(measure)?.size ?? 0))));
  const pageWidth = Math.max(
    GUTTER * 2 + HEADER + MEASURES_PER_PAGE * measureWidth,
    (availableWidth - GUTTER * (pages.length - 1)) / pages.length,
  );
  const totalWidth = pageWidth * pages.length + GUTTER * (pages.length - 1);
  const visibleNumbers = new Set(pages.flatMap(({ numbers }) => numbers));
  const visibleEvents = scored.events.filter((event) => visibleNumbers.has(event.position.measure));
  const ink = palette.scoreText;
  const activeInk = palette.actionPrimary;
  let nextTop = 36;
  const rows = voices.map((part, voiceIndex) => {
    let clef = defaultClef(part.voice);
    let signature = scored.timeSignature;
    const contexts = new Map<number, { measure: Measure; clef: Clef; signature: Hymn['timeSignature'] }>();
    for (const measure of part.measures) {
      clef = measure.clef ?? clef;
      signature = measure.timeSignature ?? signature;
      if (visibleNumbers.has(measure.number)) contexts.set(measure.number, { measure, clef, signature });
    }
    const steps = [...contexts.values()].flatMap((context) => context.measure.notes.flatMap((note) => note.pitch ? [unitsFromBottom(note.pitch, context.clef)] : []));
    const top = nextTop + HALF_LINE * Math.max(0, Math.max(8, ...steps) - 8) + 24;
    nextTop = top + LINE * 4 + HALF_LINE * Math.max(0, -Math.min(0, ...steps)) + 52;
    return { part, voiceIndex, contexts, top };
  });

  return (
    <Svg testID={testID ?? 'music-staff'} width={totalWidth * zoom} height={nextTop * zoom} viewBox={`0 0 ${totalWidth} ${nextTop}`}>
      {pages.map(({ page, numbers }, pageOffset) => {
        const origin = pageOffset * (pageWidth + GUTTER);
        const barWidth = (pageWidth - GUTTER * 2 - HEADER) / Math.max(1, numbers.length);
        return <G key={`page-${page}`} x={origin}>
          <Rect x={0.5} y={0.5} width={pageWidth - 1} height={nextTop - 1} rx={5} fill={palette.scoreSurface} stroke={palette.borderMuted} />
          <SvgText x={pageWidth - GUTTER} y={21} fontSize={11} textAnchor="end" fill={palette.scoreMuted}>{page + 1}</SvgText>
          {rows.map(({ part, voiceIndex, contexts, top }) => {
            const bottom = top + 4 * LINE;
            const first = numbers.map((number) => contexts.get(number)).find(Boolean);
            const clef = first?.clef ?? defaultClef(part.voice);
            const signature = first?.signature ?? scored.timeSignature;
            const voiceInk = palette.staffVoiceColors[voiceIndex % palette.staffVoiceColors.length] || ink;
            return <G key={`voice-${voiceIndex}-${part.voice}`}>
              <SvgText x={GUTTER} y={top - 30} fontSize={13} fontWeight="bold" fill={voiceInk}>{voiceLabel(part.voice)}</SvgText>
              {Array.from({ length: 5 }, (_, line) => <Line key={`staff-${line}`} x1={GUTTER} x2={pageWidth - GUTTER} y1={top + line * LINE} y2={top + line * LINE} stroke={palette.staffLine} strokeWidth={1}/>)}
              <ClefSymbol clef={clef} x={GUTTER + 2} y={bottom - (clef.line - 1) * LINE} ink={ink} />
              <SvgText x={GUTTER + 41} y={top + 21} fontSize={20} fontWeight="bold" fill={ink}>{signature.beats}</SvgText>
              <SvgText x={GUTTER + 41} y={top + 43} fontSize={20} fontWeight="bold" fill={ink}>{signature.beatType}</SvgText>
              {numbers.map((number, barIndex) => {
                const context = contexts.get(number);
                const previous = contexts.get(numbers[barIndex - 1]);
                const barClef = context?.clef ?? clef;
                const barSignature = context?.signature ?? signature;
                const clefChange = barIndex > 0 && previous && (barClef.line !== previous.clef.line || barClef.sign !== previous.clef.sign);
                const signatureChange = barIndex > 0 && previous && (barSignature.beats !== previous.signature.beats || barSignature.beatType !== previous.signature.beatType);
                const mx = GUTTER + HEADER + barIndex * barWidth;
                const barEnd = mx + barWidth;
                const ticksPerBeat = ((divisions ?? scored.divisions) || 4) * 4 / barSignature.beatType;
                const notes = context?.measure.notes ?? [];
                const ticks = (position: MusicalPosition) => (position.beat - 1) * ticksPerBeat + position.offset;
                const duration = context?.measure.durationTicks ?? Math.max(barSignature.beats * ticksPerBeat, ...notes.map((note) => ticks(note.position) + note.duration.ticks));
                const start = mx + 22 + (clefChange ? 34 : 0) + (signatureChange ? 24 : 0);
                const xAt = (position: MusicalPosition) => start + ticks(position) / Math.max(1, duration) * Math.max(0, barEnd - start - 13);
                const events = visibleEvents.filter((event) => event.position.measure === number && (event.voiceScope === part.voice || (voiceIndex === 0 && event.voiceScope === 'all')));
                const repeat = context?.measure.repeats ?? [];
                const volta = context?.measure.voltas.find((item) => item.type === 'start');
                const barActive = activePosition?.measure === number;
                const lastAlteration = new Map<string, Accidental>();
                const sortedNotes = notes.slice().sort((left, right) => ticks(left.position) - ticks(right.position));
                return <G key={`bar-${number}`}>
                  {barActive ? <Rect x={mx + 1} y={top - 4} width={barWidth - 2} height={bottom - top + 8} rx={3} fill={activeInk} opacity={0.08}/> : null}
                  <SvgText x={mx + 3} y={top - 10} fontSize={11} fill={ink}>{number}</SvgText>
                  <Line x1={mx} x2={mx} y1={top} y2={bottom} stroke={palette.staffLine} strokeWidth={1}/>
                  <Line x1={barEnd} x2={barEnd} y1={top} y2={bottom} stroke={palette.staffLine} strokeWidth={1}/>
                  {clefChange ? <ClefSymbol clef={barClef} x={mx + 4} y={bottom - (barClef.line - 1) * LINE} ink={ink}/> : null}
                  {signatureChange ? <G x={mx + (clefChange ? 35 : 5)}>
                    <SvgText x={0} y={top + 21} fontSize={16} fill={ink}>{barSignature.beats}</SvgText>
                    <SvgText x={0} y={top + 40} fontSize={16} fill={ink}>{barSignature.beatType}</SvgText>
                  </G> : null}
                  {repeat.some((marker) => marker.kind !== 'stop') ? <RepeatDots x={mx + 5} y={top + LINE * 1.5} ink={ink}/> : null}
                  {repeat.some((marker) => marker.kind === 'stop') ? <RepeatDots x={barEnd - 7} y={top + LINE * 1.5} ink={ink}/> : null}
                  {volta ? <SvgText x={barEnd - 22} y={top - 10} fontSize={11} fill={ink}>{volta.number + '.'}</SvgText> : null}
                  {sortedNotes.map((note, noteIndex) => {
                    const position = note.position;
                    const active = barActive && activePosition?.beat === position.beat && activePosition.offset === position.offset;
                    const x = xAt(position);
                    const fill = active ? activeInk : voiceInk;
                    const id = `${part.voice}-${number}-${position.beat}-${position.offset}-${noteIndex}`;
                    if (note.kind === 'rest') return <G key={`rest-${id}`} testID={`rest-${id}`}>
                      <RestSymbol x={x} y={top + 2 * LINE} note={note} ink={fill}/>
                    </G>;
                    if (!note.pitch) return null;
                    const step = unitsFromBottom(note.pitch, barClef);
                    const y = bottom - step * HALF_LINE;
                    const pitchName = note.pitch.step + note.pitch.octave;
                    const alteration = note.pitch.accidental;
                    const showAccidental = alteration !== 'natural' || (lastAlteration.get(pitchName) ?? 'natural') !== 'natural';
                    lastAlteration.set(pitchName, alteration);
                    const target = note.tie === 'start' || note.tie === 'continue'
                      ? sortedNotes.slice(noteIndex + 1).find((candidate) => candidate.pitch?.step === note.pitch?.step && candidate.pitch?.octave === note.pitch?.octave && candidate.pitch?.accidental === alteration)
                      : undefined;
                    return <G key={`note-${id}`}>
                      <StaffNote id={id} note={note} step={step} x={x} y={y} ink={fill} paper={palette.scoreSurface} active={active} accidental={showAccidental ? alteration : undefined}/>
                      {note.tie === 'start' || note.tie === 'continue' ? <Tie start={x + 6} end={target ? xAt(target.position) - 6 : barEnd - 3} y={y + 6} ink={fill}/> : null}
                      {!sortedNotes.slice(0, noteIndex).some((candidate) => (candidate.tie === 'start' || candidate.tie === 'continue') && candidate.pitch?.step === note.pitch?.step && candidate.pitch?.octave === note.pitch?.octave && candidate.pitch?.accidental === alteration) && (note.tie === 'stop' || note.tie === 'continue') ? <Tie start={mx + 3} end={x - 6} y={y + 6} ink={fill}/> : null}
                    </G>;
                  })}
                  {events.length ? <SvgText x={mx + 5} y={bottom + 24 + HALF_LINE * Math.max(0, ...notes.map((note) => note.pitch ? -unitsFromBottom(note.pitch, barClef) : 0))} fontSize={10} fill={ink}>
                    {events.map(labelEvent).join(' · ')}
                  </SvgText> : null}
                </G>;
              })}
            </G>;
          })}
        </G>;
      })}
    </Svg>
  );
});

function RepeatDots({ x, y, ink }: { x: number; y: number; ink: string }) {
  return <G><Circle cx={x} cy={y} r={2} fill={ink} /><Circle cx={x} cy={y + LINE} r={2} fill={ink} /></G>;
}

function Tie({ start, end, y, ink }: { start: number; end: number; y: number; ink: string }) {
  if (end <= start) return null;
  return <Path d={`M ${start} ${y} Q ${(start + end) / 2} ${y + 10} ${end} ${y}`} fill="none" stroke={ink} strokeWidth={1}/>;
}

function StaffNote({ id, note, step, x, y, ink, paper, active, accidental }: { id: string; note: Note; step: number; x: number; y: number; ink: string; paper: string; active: boolean; accidental?: Accidental }) {
  const stemDown = step >= 4;
  const direction = stemDown ? 1 : -1;
  const stemX = x - direction * (NOTE_RX - 1);
  const stemEnd = y + direction * (33 + Math.max(0, (FLAGS[note.duration.type] ?? 0) - 2) * 4);
  const flags = FLAGS[note.duration.type] ?? 0;
  const whole = note.duration.type === 'whole';
  const open = whole || note.duration.type === 'half';
  const ledger = step > 8 ? Math.floor((step - 8) / 2) : Math.floor(Math.max(0, -step) / 2);
  return <G>
    {Array.from({ length: ledger }, (_, index) => {
      const units = step > 8 ? 10 + index * 2 : -2 - index * 2;
      const ledgerY = y + (step - units) * HALF_LINE;
      return <Line key={`ledger-${units}`} x1={x - 11} x2={x + 11} y1={ledgerY} y2={ledgerY} stroke={ink} strokeWidth={1} />;
    })}
    {active ? <Circle cx={x} cy={y} r={12} fill={ink} opacity={0.21} /> : null}
    {accidental ? <SvgText testID={`accidental-${id}`} x={x - 12} y={y + 4} fontSize={15} textAnchor="end" fill={ink}>{ACCIDENTALS[accidental]}</SvgText> : null}
    <Ellipse testID={`note-${id}`} cx={x} cy={y} rx={NOTE_RX} ry={4.4} originX={x} originY={y} rotation={whole ? 0 : -17} fill={open ? paper : ink} stroke={ink} strokeWidth={open ? 1.8 : 0.8} />
    {!whole ? <Line testID={`stem-${id}`} x1={stemX} x2={stemX} y1={y} y2={stemEnd} stroke={ink} strokeWidth={1.5} /> : null}
    {Array.from({ length: flags }, (_, index) => {
      const flagY = stemEnd - direction * index * 5.2;
      return <Path key={`flag-${index}`} d={`M ${stemX} ${flagY} q 13 ${-direction * 8} 9 ${-direction * 17}`} fill="none" stroke={ink} strokeWidth={1.7}/>;
    })}
    {Array.from({ length: note.duration.dots }, (_, index) => <Circle key={`dot-${index}`} cx={x + 11 + 5 * index} cy={y - (step % 2 === 0 ? 3 : 0)} r={1.6} fill={ink} />)}
    {note.tuplet ? <SvgText x={x} y={stemEnd + direction * 9} fontSize={9} textAnchor="middle" fill={ink}>{note.tuplet.actual}</SvgText> : null}
  </G>;
}
