import { parseMusicXml } from '@/features/musicxml/parser';
import { scorePages, staffIdentity } from '@/features/studio/score-pages';

const xml = `<score-partwise><work><work-title>Exercício editorial</work-title></work><defaults><page-layout><page-width>1329</page-width><page-height>1880</page-height></page-layout></defaults><part-list><score-part id="P1"><part-name>Soprano</part-name></score-part></part-list><part id="P1">
<measure number="1" width="450"><attributes><divisions>4</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note default-x="140"><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><voice>1</voice><stem>up</stem><lyric number="1"><syllabic>single</syllabic><text>Ex</text></lyric></note></measure>
<measure number="2" width="450"><note default-x="30"><rest/><duration>4</duration><type>quarter</type><voice>1</voice></note></measure>
<measure number="3" width="900"><print new-system="yes"/><note default-x="140"><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type><voice>1</voice></note></measure>
</part></score-partwise>`;

test('preserva os limites de sistema, dimensões, largura, letra e stem sem alterar a duração', () => {
  const hymn = parseMusicXml(xml);
  const part = hymn.voices[0];
  expect(staffIdentity(part)).toBe('P1/1');
  expect(part.measures[0].notes[0].engraving).toMatchObject({ x:140, stem:'up', lyrics:[{verse:1,text:'Ex'}] });
  expect(part.measures[0].notes[0].duration.ticks).toBe(4);
  const layout = scorePages(hymn);
  expect(layout.width).toBe(1329);
  expect(layout.height).toBe(1880);
  expect(layout.pages[0].systems.map(s => s.numbers)).toEqual([[1,2],[3]]);
  expect(layout.pages[0].numbers).toEqual([1,2,3]);
});

test('a paginação nunca perde nem duplica compassos', () => {
  const hymn = parseMusicXml(xml);
  const part = hymn.voices[0];
  part.measures = Array.from({length:40}, (_, i) => ({...part.measures[0],number:i+1,engraving:{width:800,newSystem:true}}));
  const pages = scorePages(hymn).pages;
  expect(pages.length).toBeGreaterThan(1);
  expect(pages.flatMap(p => p.numbers)).toEqual(Array.from({length:40},(_,i)=>i+1));
});
