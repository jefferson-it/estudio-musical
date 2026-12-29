import type { Hymn, VoiceId, VoicePart } from '@/features/music-model/types';

export function scoreMeasureNumbers(hymn: Hymn) {
  return [...new Set(hymn.voices.flatMap(part => part.measures.map(measure => measure.number)))].sort((a, b) => a - b);
}

export function staffIdentity(part: VoicePart): string {
  return part.staffId ?? (part.voice === 'soprano' || part.voice === 'contralto' ? 'upper'
    : part.voice === 'tenor' || part.voice === 'baixo' ? 'lower' : part.voice);
}

export function scorePages(hymn: Hymn) {
  const width = hymn.engraving?.width ?? 1329;
  const height = hymn.engraving?.height ?? width * 1.414;
  const left = hymn.engraving?.leftMargin ?? width * .055;
  const right = hymn.engraving?.rightMargin ?? left;
  const top = hymn.engraving?.topMargin ?? width * .055;
  const bottom = Math.min(hymn.engraving?.bottomMargin ?? top, top * 1.5);
  const staffs = new Set(hymn.voices.filter(part => part.measures.some(m => m.notes.length)).map(staffIdentity)).size || 1;
  const verseCount = Math.max(0, ...hymn.voices.flatMap(part => part.measures.flatMap(m => m.notes.flatMap(note => note.engraving?.lyrics?.map(l => l.verse) ?? []))));
  const staffGap = Math.max(113, 128 + verseCount * 30);
  const systemHeight = 105 + (staffs - 1) * staffGap + (staffs === 1 ? verseCount * 30 : 0);
  const systems: { numbers: number[]; widths: number[] }[] = [];
  const contentWidth = width - left - right;
  let numbers: number[] = [], widths: number[] = [];
  const flush = () => { if (numbers.length) systems.push({ numbers, widths }); numbers = []; widths = []; };
  for (const number of scoreMeasureNumbers(hymn)) {
    const measures = hymn.voices.flatMap(part => part.measures.filter(m => m.number === number));
    const explicit = measures.find(m => m.engraving?.width)?.engraving?.width;
    const positions = new Set(measures.flatMap(m => m.notes.map(n => n.position.beat + ':' + n.position.offset)));
    const natural = explicit ?? Math.max(155, 68 + positions.size * 40);
    if (numbers.length && (measures.some(m => m.engraving?.newSystem || m.engraving?.newPage) ||
        (!explicit && widths.reduce((sum, w) => sum + w, 0) + natural > contentWidth - 130))) flush();
    numbers.push(number);
    widths.push(natural);
  }
  flush();
  const pages: { systems: typeof systems; numbers: number[] }[] = [];
  let current: typeof systems = [], used = top + 165;
  for (const system of systems) {
    if (current.length && used + systemHeight > height - bottom) {
      pages.push({ systems: current, numbers: current.flatMap(s => s.numbers) });
      current = []; used = top + 55;
    }
    current.push(system); used += systemHeight;
  }
  if (current.length || !pages.length) pages.push({ systems: current, numbers: current.flatMap(s => s.numbers) });
  return { width, height, left, right, top, bottom, staffGap, systemHeight, pages };
}

export function voiceLabel(voice: VoiceId): string {
  switch (voice) {
    case 'soprano': return 'Soprano';
    case 'contralto': return 'Contralto';
    case 'tenor': return 'Tenor';
    case 'baixo': return 'Baixo';
    default: return `Voz ${voice.slice(6)}`;
  }
}
