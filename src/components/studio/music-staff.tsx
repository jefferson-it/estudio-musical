import { memo, useMemo } from 'react';
import { View } from 'react-native';
import { Circle, Ellipse, G, Line, Path, Rect, Svg, Text as SvgText } from 'react-native-svg';

import type { Accidental, Hymn, InterpretationEvent, Measure, MusicalPosition, Note, Pitch, Step, VoiceId } from '@/features/music-model/types';
import { getInstrument, type InstrumentId } from '@/features/audio/instrument-catalog';
import { transpose } from '@/features/music-resolution/resolution';
import { useAppTheme } from '@/features/settings/settings-context';
import { scorePages, staffIdentity, voiceLabel } from '@/features/studio/score-pages';

export type MusicStaffProps = {
  hymn: Hymn;
  transposition: number;
  activePosition: MusicalPosition | null;
  divisions?: number;
  testID?: string;
  availableWidth?: number;
  availableHeight?: number;
  zoom?: number;
  pageIndex?: number;
  pageMode?: 'single' | 'double';
  visibleVoices?: string[];
  orchestraMode?: boolean;
  voiceInstruments?: Partial<Record<string, InstrumentId>>;
  defaultInstrument?: InstrumentId;
};

const LINE = 10;
const HALF_LINE = LINE / 2;
const GUTTER = 16;
const HEADER = 145;
const NOTE_RX = 6.5;
const STEP_INDEX: Record<Step, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const ACCIDENTALS: Record<Accidental, string> = { natural: '♮', sharp: '♯', flat: '♭', 'double-sharp': '𝄪', 'double-flat': '𝄫' };
const FLAGS: Partial<Record<Note['duration']['type'], number>> = { eighth: 1, '16th': 2, '32nd': 3, '64th': 4, '128th': 5, '256th': 6 };
const SHARP_ORDER: Step[] = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
const FLAT_ORDER: Step[] = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
const MAJOR_FIFTHS: Record<string, number> = {
  C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, 'F#': 6, 'C#': 7,
  F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7,
};
const MINOR_FIFTHS: Record<string, number> = {
  A: 0, E: 1, B: 2, 'F#': 3, 'C#': 4, 'G#': 5, 'D#': 6, 'A#': 7,
  D: -1, G: -2, C: -3, F: -4, Bb: -5, Eb: -6, Ab: -7,
};

type Clef = NonNullable<Measure['clef']>;

function keySignature(key: Hymn['key']): { step: Step; accidental: 'sharp' | 'flat' }[] {
  const suffix = key.accidental === 'sharp' ? '#' : key.accidental === 'flat' ? 'b' : '';
  const fifths = (key.mode === 'menor' ? MINOR_FIFTHS : MAJOR_FIFTHS)[key.tonic + suffix] ?? 0;
  const order = fifths >= 0 ? SHARP_ORDER : FLAT_ORDER;
  return order.slice(0, Math.abs(fifths)).map((step) => ({ step, accidental: fifths >= 0 ? 'sharp' : 'flat' }));
}

function keySignaturePitch(step: Step, index: number, accidental: 'sharp' | 'flat', clef: Clef): Pitch {
  const trebleSharps = [5, 5, 5, 5, 4, 5, 4];
  const trebleFlats = [4, 5, 4, 5, 4, 5, 4];
  const bassSharps = [3, 3, 3, 3, 2, 3, 2];
  const bassFlats = [2, 3, 2, 3, 2, 3, 2];
  const isTreble = clef.sign === 'G';
  const octave = isTreble
    ? accidental === 'sharp' ? trebleSharps[index] : trebleFlats[index]
    : accidental === 'sharp' ? bassSharps[index] : bassFlats[index];
  return { step, octave, accidental };
}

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
    case 'articulation': return '';
    case 'ritornello': return 'ritornello';
    case 'pause': return 'pausa';
    case 'unsupported': return '';
  }
}

function ClefSymbol({ clef, x, y, ink }: { clef: Clef; x: number; y: number; ink: string }) {
  if (clef.sign === 'G') {
    // A clave de sol tem G4 como âncora (segunda linha de baixo). A escala
    // ocupa cerca de 3,5 espaços da pauta e o grupo aplica o deslocamento SVG;
    // Path não possui coordenadas x/y próprias, portanto não pode ser movido assim.
    const scale = 0.82;
    return <G transform={`translate(${x + 6.5}, ${y - 2.5}) scale(${scale})`}>
      <Path testID="music-clef-treble" d="M 4 24 C 18 32 21 21 16 8 C 8 -17 8 -33 16 -39 C 29 -30 16 -21 6 -12 C -9 2 4 16 15 10 C 27 5 17 -9 10 -3 C 4 1 8 5 11 5" fill="none" stroke={ink} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" />
    </G>;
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

export const MusicStaff = memo(function MusicStaff({ hymn, transposition, activePosition, divisions, testID, availableWidth = 580, zoom = 1, pageIndex = 0, pageMode = 'single', visibleVoices, orchestraMode = false, voiceInstruments = {}, defaultInstrument = 'piano' }: MusicStaffProps) {
  const { palette } = useAppTheme();
  const scored = useMemo(() => transposition ? transpose(hymn, transposition) : hymn, [hymn, transposition]);
  const layout = useMemo(() => scorePages(scored), [scored]);
  const spread = pageMode === 'double' ? 2 : 1;
  const pages = layout.pages.slice(pageIndex * spread, (pageIndex + 1) * spread);
  const displayWidth = Math.max(288, Math.min(800, (availableWidth - GUTTER * (pages.length - 1)) / Math.max(1, pages.length))) * zoom;
  const ink = '#171717';
  const paper = '#ffffff';
  const activeInk = palette.actionPrimary;
  const selected = scored.voices.filter(part => (orchestraMode || !visibleVoices?.length || visibleVoices.includes(part.voice)) && part.measures.some(m => m.notes.length));
  const groups = [...new Set(selected.map(staffIdentity))].map(id => selected.filter(part => staffIdentity(part) === id));
  const { width, height, left, right, top, bottom, staffGap, systemHeight } = layout;
  const drawPage = (page: typeof pages[number], pageNumber: number) => {
    const staffLeft = left + 20;
    const staffRight = width - right;
    const systemStart = top + (pageNumber === 0 ? 170 : 55);
    const extra = page.systems.length > 1 ? Math.max(0, Math.min(75, (height - bottom - systemStart - systemHeight * page.systems.length) / (page.systems.length - 1))) : 0;
    return <Svg key={pageNumber} testID={pageNumber === pageIndex * spread ? testID ?? 'music-staff' : 'music-staff-next'} width={displayWidth} height={displayWidth * height / width} viewBox={`0 0 ${width} ${height}`}>
      <Rect width={width} height={height} fill={paper}/>
      {pageNumber === 0 ? <>
        <SvgText x={left} y={top + 32} fontFamily="serif" fontSize={36} fill={ink}>{scored.number ?? ''}</SvgText>
        <SvgText x={width / 2} y={top + 46} textAnchor="middle" fontFamily="serif" fontSize={47} fill={ink}>{scored.title}</SvgText>
        {scored.metadata.composer ? <SvgText x={staffRight} y={top + 89} textAnchor="end" fontFamily="serif" fontSize={25} fill={ink}>{scored.metadata.composer}</SvgText> : null}
      </> : <SvgText x={staffRight} y={top + 20} textAnchor="end" fontSize={20} fill={ink}>{pageNumber + 1}</SvgText>}
      {page.systems.map((system, systemIndex) => {
        const systemTop = systemStart + systemIndex * (systemHeight + extra);
        const totalNatural = system.widths.reduce((a, b) => a + b, 0);
        const hasSourceWidths = system.numbers.every(n => scored.voices.some(p => p.measures.some(m => m.number === n && m.engraving?.width)));
        const header = hasSourceWidths ? 0 : HEADER;
        const factor = (staffRight - staffLeft - header) / Math.max(1, totalNatural);
        const bars = system.numbers.map((number, index) => ({
          number, index, x: staffLeft + header + system.widths.slice(0, index).reduce((a, b) => a + b, 0) * factor,
          width: system.widths[index] * factor,
        }));
        const lastBottom = systemTop + Math.max(0, groups.length - 1) * staffGap + LINE * 4;
        return <G key={system.numbers[0]}>
          {pageNumber !== 0 || systemIndex !== 0 ? <SvgText x={staffLeft} y={systemTop - 20} fontSize={15} fontFamily="serif" fill={ink}>{system.numbers[0]}</SvgText> : null}
          {groups.length > 1 ? <>
            <Line x1={staffLeft} x2={staffLeft} y1={systemTop} y2={lastBottom} stroke={ink} strokeWidth={1.2}/>
            <Path d={`M ${staffLeft - 2} ${systemTop} C ${staffLeft - 30} ${systemTop + 35} ${staffLeft + 3} ${(systemTop + lastBottom)/2 - 28} ${staffLeft - 17} ${(systemTop + lastBottom)/2} C ${staffLeft + 3} ${(systemTop + lastBottom)/2 + 28} ${staffLeft - 30} ${lastBottom - 35} ${staffLeft - 2} ${lastBottom} C ${staffLeft - 19} ${lastBottom - 35} ${staffLeft + 10} ${(systemTop + lastBottom)/2 + 28} ${staffLeft - 17} ${(systemTop + lastBottom)/2} C ${staffLeft + 10} ${(systemTop + lastBottom)/2 - 28} ${staffLeft - 19} ${systemTop + 35} ${staffLeft - 2} ${systemTop} Z`} fill={ink}/>
          </> : null}
          {groups.map((parts, row) => {
            const yTop = systemTop + row * staffGap;
            const yBottom = yTop + 4 * LINE;
            const first = parts[0].measures.find(m => m.number === system.numbers[0]);
            const clef = first?.clef ?? defaultClef(parts[0].voice);
            const signature = first?.timeSignature ?? scored.timeSignature;
            const accidentals = keySignature(first?.key ?? scored.key);
            const firstSystem = pageNumber === 0 && systemIndex === 0;
            return <G key={staffIdentity(parts[0])}>
              {orchestraMode ? <SvgText x={staffLeft} y={yTop - 34} fontSize={15} fill={ink}>{parts.map(p => voiceLabel(p.voice) + ' · ' + getInstrument(voiceInstruments[p.voice] ?? defaultInstrument).label).join(' / ')}</SvgText> : null}
              {Array.from({length: 5}, (_, line) => <Line key={line} x1={staffLeft} x2={staffRight} y1={yTop + line * LINE} y2={yTop + line * LINE} stroke={ink} strokeWidth={1.1}/>)}
              <ClefSymbol clef={clef} x={staffLeft + 6} y={yBottom - (clef.line - 1) * LINE} ink={ink}/>
              {accidentals.map(({step, accidental}, index) => <SvgText key={step} x={staffLeft + 42 + index * 10} y={yBottom - unitsFromBottom(keySignaturePitch(step,index,accidental,clef),clef) * HALF_LINE + 4} fontSize={23} textAnchor="middle" fill={ink}>{ACCIDENTALS[accidental]}</SvgText>)}
              {firstSystem ? <G x={staffLeft + 48 + accidentals.length * 10}>
                <SvgText y={yTop + 17} fontSize={23} fontWeight="bold" fontFamily="serif" fill={ink}>{signature.beats}</SvgText>
                <SvgText y={yTop + 38} fontSize={23} fontWeight="bold" fontFamily="serif" fill={ink}>{signature.beatType}</SvgText>
              </G> : null}
              {bars.map(bar => {
                const {number, index, x, width: barWidth} = bar;
                const end = x + barWidth;
                const measures = parts.flatMap(part => part.measures.filter(m => m.number === number));
                const measure = measures[0];
                const barClef = measure?.clef ?? clef;
                const barSignature = measure?.timeSignature ?? signature;
                const keyAcc = keySignature(measure?.key ?? scored.key);
                const previous = parts[0].measures.find(m => m.number === system.numbers[index - 1]);
                const clefChanged = index > 0 && previous?.clef && (previous.clef.sign !== barClef.sign || previous.clef.line !== barClef.line);
                const timeChanged = index > 0 && previous?.timeSignature && (previous.timeSignature.beats !== barSignature.beats || previous.timeSignature.beatType !== barSignature.beatType);
                const keyChanged = index > 0 && previous?.key && JSON.stringify(previous.key) !== JSON.stringify(measure?.key);
                const ticks = (position: MusicalPosition) => (position.beat - 1) * ((divisions ?? scored.divisions) * 4 / barSignature.beatType) + position.offset;
                const allNotes = scored.voices.flatMap(part => part.measures.find(m => m.number === number)?.notes ?? []);
                const duration = Math.max(1, measure?.durationTicks ?? barSignature.beats * (divisions ?? scored.divisions) * 4 / barSignature.beatType, ...allNotes.map(n => ticks(n.position) + n.duration.ticks));
                const onsetX = new Map<number, number>();
                for (const note of allNotes) if (note.engraving?.x !== undefined) {
                  const t = ticks(note.position);
                  onsetX.set(t, Math.min(onsetX.get(t) ?? Infinity, note.engraving.x));
                }
                const inset = (index === 0 && hasSourceWidths ? HEADER : 22) + (clefChanged ? 35 : 0) + (timeChanged ? 28 : 0) + (keyChanged ? 70 : 0);
                const xAt = (position: MusicalPosition) => {
                  const sourceX = onsetX.get(ticks(position));
                  return hasSourceWidths && sourceX !== undefined ? x + sourceX * factor : x + inset + ticks(position)/duration * Math.max(0, barWidth - inset - 15);
                };
                const entries = parts.flatMap(part => (part.measures.find(m => m.number === number)?.notes ?? []).slice().sort((a,b) => ticks(a.position)-ticks(b.position)).map((note, i) => ({note, id: `${part.voice}-${number}-${note.position.beat}-${note.position.offset}-${i}`, part})))
                  .sort((a,b) => ticks(a.note.position)-ticks(b.note.position));
                const beamRuns: { entries: typeof entries; level: number }[] = [];
                for (const part of parts) {
                  const pending = new Map<number, typeof entries>();
                  for (const entry of entries.filter(e => e.part === part && e.note.pitch && !e.note.engraving?.chord)) {
                    for (const beam of entry.note.engraving?.beams ?? []) {
                      if (beam.type === 'begin') pending.set(beam.number, [entry]);
                      else if (beam.type === 'continue' && pending.has(beam.number)) pending.get(beam.number)!.push(entry);
                      else if (beam.type === 'end' && pending.has(beam.number)) {
                        const run = [...pending.get(beam.number)!, entry];
                        pending.delete(beam.number);
                        const directions = new Set(run.map(e => e.note.engraving?.stem));
                        if (directions.size === 1 && !directions.has(undefined) && !directions.has('none')) beamRuns.push({entries: run, level: beam.number});
                      }
                    }
                  }
                }
                const beamed = new Set(beamRuns.flatMap(run => run.entries.map(e => e.id)));
                const seen = new Map<string, Accidental>();
                const lyricSeen = new Set<string>();
                const events = scored.events.filter(e => e.position.measure === number && (parts.some(p => p.voice === e.voiceScope) || (row === 0 && e.voiceScope === 'all')));
                const eventSymbols = events.filter(e => e.kind !== 'unsupported' && e.traceability.status !== 'nao-suportado');
                const repeat = measure?.repeats ?? [];
                const volta = measure?.voltas.find(v => v.type === 'start');
                const highlighted = activePosition?.measure === number;
                return <G key={number}>
                  {highlighted ? <Rect x={x} y={yTop - 5} width={barWidth} height={LINE * 4 + 10} fill={activeInk} opacity={.08}/> : null}
                  <Line x1={end} x2={end} y1={yTop} y2={yBottom} stroke={ink} strokeWidth={1.15}/>
                  {measure?.engraving?.barStyle === 'light-heavy' || repeat.some(r => r.kind === 'stop') ? <Line x1={end - 4} x2={end - 4} y1={yTop} y2={yBottom} stroke={ink} strokeWidth={3.5}/> : null}
                  {repeat.some(r => r.kind !== 'stop') ? <RepeatDots x={x + 12} y={yTop + LINE * 1.5} ink={ink}/> : null}
                  {repeat.some(r => r.kind === 'stop') ? <RepeatDots x={end - 12} y={yTop + LINE * 1.5} ink={ink}/> : null}
                  {row === 0 && volta ? <G><Path d={`M ${x} ${yTop-15} v -16 H ${end}`} stroke={ink} fill="none"/><SvgText x={x+5} y={yTop-18} fontSize={15} fill={ink}>{volta.number}.</SvgText></G> : null}
                  {clefChanged ? <ClefSymbol clef={barClef} x={x+3} y={yBottom-(barClef.line-1)*LINE} ink={ink}/> : null}
                  {timeChanged ? <G x={x+(clefChanged?34:5)}><SvgText y={yTop+17} fontSize={20} fill={ink}>{barSignature.beats}</SvgText><SvgText y={yBottom-2} fontSize={20} fill={ink}>{barSignature.beatType}</SvgText></G> : null}
                  {keyChanged ? keyAcc.map(({step,accidental},i) => <SvgText key={step} x={x+45+i*10} y={yBottom-unitsFromBottom(keySignaturePitch(step,i,accidental,barClef),barClef)*HALF_LINE+4} fontSize={20} fill={ink}>{ACCIDENTALS[accidental]}</SvgText>) : null}
                  {entries.map(({note, id, part}) => {
                    const nx = xAt(note.position);
                    const active = highlighted && activePosition?.beat === note.position.beat && activePosition.offset === note.position.offset;
                    const color = active ? activeInk : ink;
                    const step = note.pitch ? unitsFromBottom(note.pitch, barClef) : 4;
                    const ny = yBottom - step * HALF_LINE;
                    const alteration = note.pitch?.accidental;
                    const pitchName = note.pitch ? note.pitch.step + note.pitch.octave : '';
                    const prior = seen.get(pitchName) ?? keyAcc.find(k => k.step === note.pitch?.step)?.accidental ?? 'natural';
                    const show = alteration && (prior !== alteration || note.engraving?.accidental);
                    if (alteration) seen.set(pitchName, alteration);
                    const sameChord = entries.filter(e => e.note.pitch && note.pitch && e.note.engraving?.lane && e.note.engraving.lane === note.engraving?.lane && ticks(e.note.position) === ticks(note.position) && e.note.duration.ticks === note.duration.ticks);
                    const chordSteps = sameChord.map(e => unitsFromBottom(e.note.pitch!, barClef));
                    const stemDown = note.engraving?.stem ? note.engraving.stem === 'down' : step >= 4;
                    const primary = sameChord.length < 2 || note === sameChord.reduce((a,b) => (stemDown ? unitsFromBottom(a.note.pitch!,barClef) < unitsFromBottom(b.note.pitch!,barClef) : unitsFromBottom(a.note.pitch!,barClef) > unitsFromBottom(b.note.pitch!,barClef)) ? a : b).note;
                    const chordSpan = chordSteps.length ? (Math.max(...chordSteps)-Math.min(...chordSteps))*HALF_LINE : 0;
                    return <G key={id}>
                      {note.kind === 'rest' ? <G testID={`rest-${id}`}><RestSymbol x={nx} y={yTop + 2*LINE} note={note} ink={color}/></G> : note.pitch ? <StaffNote id={id} note={note} step={step} x={nx} y={ny} ink={color} paper={paper} active={active} accidental={show ? alteration : undefined} stemDown={stemDown} hideStem={!primary || note.engraving?.stem === 'none'} chordSpan={chordSpan} hideFlags={beamed.has(id)}/> : null}
                      {note.tie === 'start' || note.tie === 'continue' ? <Tie start={nx+6} end={entries.find(e => e.part === part && ticks(e.note.position)>ticks(note.position) && JSON.stringify(e.note.pitch)===JSON.stringify(note.pitch)) ? xAt(entries.find(e => e.part === part && ticks(e.note.position)>ticks(note.position) && JSON.stringify(e.note.pitch)===JSON.stringify(note.pitch))!.note.position)-6 : end-3} y={ny+7} ink={color}/> : null}
                      {(note.tie === 'stop' || note.tie === 'continue') && !entries.some(e => e.part===part && ticks(e.note.position)<ticks(note.position) && (e.note.tie==='start'||e.note.tie==='continue') && JSON.stringify(e.note.pitch)===JSON.stringify(note.pitch)) ? <Tie start={x+3} end={nx-6} y={ny+7} ink={color}/> : null}
                      {note.engraving?.lyrics?.map(l => {
                        const k = ticks(note.position)+':'+l.verse+':'+l.text;
                        if (lyricSeen.has(k)) return null;
                        lyricSeen.add(k);
                        const ly = yBottom + 50 + (l.verse-1)*25;
                        return <G key={k}><SvgText x={nx} y={ly} fontFamily="serif" fontSize={20} textAnchor="middle" fill={ink}>{l.text}</SvgText>{l.syllabic==='begin'||l.syllabic==='middle' ? <SvgText x={nx+Math.max(18,l.text.length*6+11)} y={ly} fontSize={19} fill={ink}>-</SvgText> : null}</G>;
                      })}
                    </G>;
                  })}
                  {beamRuns.map((run,i) => {
                    const points = run.entries.map(({note}) => {
                      const step = unitsFromBottom(note.pitch!,barClef);
                      const down = note.engraving?.stem === 'down';
                      const direction = down ? 1 : -1;
                      return { x: xAt(note.position)-direction*(NOTE_RX-1), y: yBottom-step*HALF_LINE+direction*(33+Math.max(0,(FLAGS[note.duration.type]??0)-2)*4-(run.level-1)*5.2) };
                    });
                    return <Path key={i} d={points.map((point,j)=>`${j?'L':'M'} ${point.x} ${point.y}`).join(' ')} stroke={ink} strokeWidth={4.5} fill="none"/>;
                  })}
                  {eventSymbols.map((event, i) => {
                    const ex = Math.min(end-8, xAt(event.position));
                    if (event.kind === 'pause') return <SvgText key={i} x={ex} y={yTop-10} fontSize={23} fill={ink}>’</SvgText>;
                    if (event.kind === 'fermata') return <G key={i}><Path d={`M ${ex-10} ${yTop-19} Q ${ex} ${yTop-35} ${ex+10} ${yTop-19}`} fill="none" stroke={ink} strokeWidth={2}/><Circle cx={ex} cy={yTop-20} r={2.5} fill={ink}/></G>;
                    if (event.kind === 'articulation') {
                      if (event.type === 'slur-start') {
                        const stop = scored.events.find(e => e.kind === 'articulation' && e.type === 'slur-stop' && e.voiceScope === event.voiceScope && (e.position.measure > number || e.position.measure === number && ticks(e.position)>ticks(event.position)));
                        const to = stop?.position.measure === number ? xAt(stop.position) : end - 4;
                        return stop ? <Path key={i} d={`M ${ex} ${yTop-10} Q ${(ex+to)/2} ${yTop-30} ${to} ${yTop-10}`} fill="none" stroke={ink} strokeWidth={1.6}/> : null;
                      }
                      if (event.type === 'slur-stop') {
                        const start = scored.events.find(e => e.kind==='articulation' && e.type==='slur-start' && e.voiceScope===event.voiceScope && e.position.measure===number && ticks(e.position)<ticks(event.position));
                        return start ? null : <Path key={i} d={`M ${x+3} ${yTop-10} Q ${(x+ex)/2} ${yTop-30} ${ex} ${yTop-10}`} fill="none" stroke={ink} strokeWidth={1.6}/>;
                      }
                      const symbol = event.type==='staccato'?'·':event.type==='accent'?'>':event.type==='tenuto'?'–':event.type==='marcato'?'^':'';
                      return <SvgText key={i} x={ex} y={yTop-8} fontSize={19} fill={ink}>{symbol}</SvgText>;
                    }
                    if (event.kind === 'crescendo' || event.kind === 'diminuendo' || event.kind === 'diminuendo-end') {
                      const to = event.endPosition.measure===number ? xAt(event.endPosition) : end-6;
                      const a=event.kind==='crescendo'?0:5,b=event.kind==='crescendo'?5:0, ey=yTop-23;
                      return <Path key={i} d={`M ${ex} ${ey-a} L ${to} ${ey-b} M ${ex} ${ey+a} L ${to} ${ey+b}`} fill="none" stroke={ink}/>;
                    }
                    return <SvgText key={i} x={ex} y={yTop-22-i*16} fontSize={20} fontFamily="serif" fontStyle="italic" fill={ink}>{labelEvent(event)}</SvgText>;
                  })}
                </G>;
              })}
            </G>;
          })}
        </G>;
      })}
    </Svg>;
  };
  return <View style={{ flexDirection: 'row', gap: GUTTER, alignItems: 'flex-start' }}>{pages.map((page,index) => drawPage(page, pageIndex * spread + index))}</View>;
});

function RepeatDots({ x, y, ink }: { x: number; y: number; ink: string }) {
  return <G><Circle cx={x} cy={y} r={2} fill={ink} /><Circle cx={x} cy={y + LINE} r={2} fill={ink} /></G>;
}

function Tie({ start, end, y, ink }: { start: number; end: number; y: number; ink: string }) {
  if (end <= start) return null;
  return <Path d={`M ${start} ${y} Q ${(start + end) / 2} ${y + 10} ${end} ${y}`} fill="none" stroke={ink} strokeWidth={1}/>;
}

function StaffNote({ id, note, step, x, y, ink, paper, active, accidental, stemDown: forcedStem, hideStem, chordSpan = 0, hideFlags }: { id: string; note: Note; step: number; x: number; y: number; ink: string; paper: string; active: boolean; accidental?: Accidental; stemDown?: boolean; hideStem?: boolean; chordSpan?: number; hideFlags?: boolean }) {
  const stemDown = forcedStem ?? step >= 4;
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
    {!whole && !hideStem ? <Line testID={`stem-${id}`} x1={stemX} x2={stemX} y1={y - direction * chordSpan} y2={stemEnd} stroke={ink} strokeWidth={1.5} /> : null}
    {Array.from({ length: hideStem || hideFlags ? 0 : flags }, (_, index) => {
      const flagY = stemEnd - direction * index * 5.2;
      return <Path key={`flag-${index}`} d={`M ${stemX} ${flagY} q 13 ${-direction * 8} 9 ${-direction * 17}`} fill="none" stroke={ink} strokeWidth={1.7}/>;
    })}
    {Array.from({ length: note.duration.dots }, (_, index) => <Circle key={`dot-${index}`} cx={x + 11 + 5 * index} cy={y - (step % 2 === 0 ? 3 : 0)} r={1.6} fill={ink} />)}
    {note.tuplet ? <SvgText x={x} y={stemEnd + direction * 9} fontSize={9} textAnchor="middle" fill={ink}>{note.tuplet.actual}</SvgText> : null}
  </G>;
}
