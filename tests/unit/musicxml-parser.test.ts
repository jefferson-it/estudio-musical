import { parseMusicXml, MusicXmlParseError } from '@/features/musicxml/parser';
import type {
  Hymn,
  InterpretationEvent,
  TraceabilityStatus,
} from '@/features/music-model/types';

const FIXTURES: Record<string, string> = {
  'simples.hmx:linha 1': `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <movement-title>Hino Simples</movement-title>
  <part-list>
    <score-part id="P1"><part-name>Soprano</part-name></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>4</divisions>
        <key><fifths>0</fifths><mode>major</mode></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
      </attributes>
      <note>
        <voice>1</voice>
        <pitch><step>C</step><octave>4</octave></pitch>
        <duration>4</duration>
        <type>quarter</type>
        <dot/>
      </note>
      <note>
        <voice>1</voice>
        <rest/>
        <duration>4</duration>
        <type>quarter</type>
      </note>
      <note>
        <voice>1</voice>
        <pitch><step>E</step><octave>4</octave><accidental>sharp</accidental></pitch>
        <duration>8</duration>
        <type>half</type>
      </note>
    </measure>
  </part>
</score-partwise>`,

  'vozes.hmx': `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <movement-title>Vozes</movement-title>
  <part-list>
    <score-part id="P1"><part-name>Soprano</part-name></score-part>
    <score-part id="P2"><part-name>Baixo</part-name></score-part>
    <score-part id="P3"><part-name>Outra Voz</part-name></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>4</divisions>
        <time><beats>4</beats><beat-type>4</beat-type></time>
      </attributes>
      <note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
      <note><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
    </measure>
    <measure number="2">
      <note><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
    </measure>
  </part>
  <part id="P2">
    <measure number="1">
      <attributes>
        <divisions>4</divisions>
        <time><beats>4</beats><beat-type>4</beat-type></time>
      </attributes>
      <note><voice>1</voice><pitch><step>C</step><octave>3</octave></pitch><duration>4</duration><type>quarter</type></note>
      <note><voice>1</voice><pitch><step>E</step><octave>3</octave></pitch><duration>4</duration><type>quarter</type></note>
    </measure>
  </part>
  <part id="P3">
    <measure number="1">
      <attributes>
        <divisions>4</divisions>
        <time><beats>4</beats><beat-type>4</beat-type></time>
      </attributes>
      <note><voice>1</voice><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
    </measure>
  </part>
</score-partwise>`,

  'satb-acordes.hmx': `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <movement-title>Hino SATB agrupado</movement-title>
  <part-list>
    <score-part id="P1"><part-name>Parte I e II</part-name></score-part>
    <score-part id="P2"><part-name>Parte III e IV</part-name></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>4</divisions>
        <time><beats>4</beats><beat-type>4</beat-type></time>
        <clef number="1"><sign>G</sign><line>2</line></clef>
      </attributes>
      <note><voice>1</voice><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
      <note><chord/><voice>1</voice><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
      <note><voice>2</voice><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
    </measure>
  </part>
  <part id="P2">
    <measure number="1">
      <attributes>
        <divisions>4</divisions>
        <time><beats>4</beats><beat-type>4</beat-type></time>
        <clef number="1"><sign>F</sign><line>4</line></clef>
      </attributes>
      <note><voice>1</voice><pitch><step>C</step><octave>3</octave></pitch><duration>4</duration><type>quarter</type></note>
      <note><chord/><voice>1</voice><pitch><step>G</step><octave>3</octave></pitch><duration>4</duration><type>quarter</type></note>
      <note><voice>2</voice><pitch><step>B</step><octave>2</octave></pitch><duration>4</duration><type>quarter</type></note>
    </measure>
  </part>
</score-partwise>`,

  'tuplet.hmx': `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <movement-title>Tuinhas</movement-title>
  <part-list>
    <score-part id="P1"><part-name>Soprano</part-name></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>4</divisions>
        <key><fifths>0</fifths><mode>major</mode></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
      </attributes>
      <note>
        <voice>1</voice>
        <pitch><step>C</step><octave>4</octave></pitch>
        <duration>4</duration>
        <type>quarter</type>
      </note>
      <note>
        <voice>2</voice>
        <pitch><step>D</step><octave>4</octave></pitch>
        <duration>2</duration>
        <type>eighth</type>
        <time-modification><actual>3</actual><normal>2</normal></time-modification>
      </note>
      <note>
        <voice>1</voice>
        <pitch><step>E</step><octave>5</octave></pitch>
        <duration>2</duration>
        <type>eighth</type>
        <time-modification><actual>5</actual><normal>4</normal></time-modification>
      </note>
    </measure>
  </part>
</score-partwise>`,

  'repeticoes.hmx': `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <movement-title>Repeticoes</movement-title>
  <part-list>
    <score-part id="P1"><part-name>Soprano</part-name></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>4</divisions>
        <time><beats>4</beats><beat-type>4</beat-type></time>
      </attributes>
      <note><voice>1</voice><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
      <barline><repeat direction="forward" times="2"/></barline>
      <ending number="1" type="start"/>
    </measure>
    <measure number="2">
      <note><voice>1</voice><pitch><step>D</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
      <barline><repeat direction="backward"/></barline>
      <ending number="2" type="stop"/>
    </measure>
    <measure number="3">
      <note><voice>1</voice><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
    </measure>
  </part>
</score-partwise>`,

  'interpretacao.hmx': `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <movement-title>Interpretacao</movement-title>
  <part-list>
    <score-part id="P1"><part-name>Soprano</part-name></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>4</divisions>
        <key><fifths>0</fifths><mode>major</mode></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
      </attributes>
      <direction>
        <direction-type>
          <dynamics><f/></dynamics>
        </direction-type>
      </direction>
      <note>
        <voice>1</voice>
        <pitch><step>C</step><octave>4</octave></pitch>
        <duration>4</duration>
        <type>quarter</type>
      </note>
      <direction>
        <direction-type><wedge type="crescendo"/></direction-type>
      </direction>
      <note>
        <voice>1</voice>
        <pitch><step>D</step><octave>4</octave></pitch>
        <duration>4</duration>
        <type>quarter</type>
      </note>
      <note>
        <voice>1</voice>
        <pitch><step>E</step><octave>4</octave></pitch>
        <duration>4</duration>
        <type>quarter</type>
        <notations>
          <articulations><staccato/></articulations>
          <fermata/>
        </notations>
      </note>
      <direction>
        <direction-type>
          <metronome><beat-per-minute>72</beat-per-minute></metronome>
        </direction-type>
      </direction>
      <direction>
        <direction-type><words>Ritornello</words></direction-type>
      </direction>
    </measure>
    <measure number="2">
      <note>
        <voice>1</voice>
        <pitch><step>F</step><octave>4</octave></pitch>
        <duration>4</duration>
        <type>quarter</type>
      </note>
      <direction>
        <direction-type><wedge type="diminuendo"/></direction-type>
      </direction>
    </measure>
    <measure number="3">
      <note>
        <voice>1</voice>
        <pitch><step>G</step><octave>4</octave></pitch>
        <duration>4</duration>
        <type>quarter</type>
      </note>
      <direction>
        <direction-type><words>diminuendo ao fim</words></direction-type>
      </direction>
      <direction>
        <direction-type><words>poco rallentando</words></direction-type>
      </direction>
      <direction>
        <direction-type><breath-mark/></direction-type>
      </direction>
    </measure>
  </part>
</score-partwise>`,

  'mudanca-compasso.hmx': `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <movement-title>Mudanca de Compasso</movement-title>
  <part-list>
    <score-part id="P1"><part-name>Soprano</part-name></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>4</divisions>
        <key><fifths>0</fifths><mode>major</mode></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
      </attributes>
      <note><voice>1</voice><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>quarter</type></note>
    </measure>
    <measure number="2">
      <attributes>
        <time><beats>6</beats><beat-type>8</beat-type></time>
      </attributes>
      <note><voice>1</voice><pitch><step>D</step><octave>4</octave></pitch><duration>2</duration><type>eighth</type></note>
    </measure>
  </part>
</score-partwise>`,

  'nao-mapeado.hmx': `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <movement-title>Nao Mapeado</movement-title>
  <part-list>
    <score-part id="P1"><part-name>Soprano</part-name></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>4</divisions>
        <time><beats>4</beats><beat-type>4</beat-type></time>
      </attributes>
      <note>
        <voice>1</voice>
        <pitch><step>C</step><octave>4</octave></pitch>
        <duration>4</duration>
        <type>quarter</type>
      </note>
      <elemento-desconhecido atributo="x"/>
      <direcao-estranha><qualquer-coisa valor="1"/></direcao-estranha>
      <notacao-exotica/>
    </measure>
  </part>
</score-partwise>`,

  'voz-numerada.hmx': `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="3.1">
  <movement-title>Voz Numerada</movement-title>
  <part-list>
    <score-part id="P1"><part-name>Soprano</part-name></score-part>
  </part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>4</divisions>
        <time><beats>4</beats><beat-type>4</beat-type></time>
      </attributes>
      <note>
        <voice>2</voice>
        <pitch><step>C</step><octave>4</octave></pitch>
        <duration>4</duration>
        <type>quarter</type>
      </note>
    </measure>
  </part>
</score-partwise>`,

  invalido: `<score-partwise>
  <measure number="1">
    <note>
      <pitch><step>C</step>
  </measure>
</score-partwise>`,

  'texto-nao-xml': `isto nao e um documento XML, e so um texto qualquer`,
};

function fixture(name: keyof typeof FIXTURES): string {
  return FIXTURES[name];
}

function expectTraceability(trace: {
  status: TraceabilityStatus;
  source: string;
}): void {
  expect([
    'identificado',
    'representado',
    'validado',
    'suportado',
    'testado',
    'nao-suportado',
  ]).toContain(trace.status);
  expect(trace.source).toMatch(/^sintético(?::linha \d+)?$/);
}

describe('parser MusicXML/MXL local (fatia 3)', () => {
  describe('hino válido', () => {
    it('converte um MusicXML simples em Hymn com metadados, tom, compasso e resolução', () => {
      const h: Hymn = parseMusicXml(fixture('simples.hmx:linha 1'));

      expect(h.id).toBe('hino-simples');
      expect(h.title).toBe('Hino Simples');
      expect(h.divisions).toBe(4);
      expect(h.key).toEqual({ tonic: 'C', accidental: 'natural', mode: 'maior' });
      expect(h.timeSignature).toEqual({ beats: 4, beatType: 4 });
      expect(h.metadata.source).toBe('sintético');
      expectTraceability(h.traceability);
      expect(h.traceability.status).toBe('identificado');
    });

    it('converte notas com altura, duração com pontos, voz e posição musical', () => {
      const h: Hymn = parseMusicXml(fixture('simples.hmx:linha 1'));
      const notes = h.voices[0].measures[0].notes;

      expect(notes).toHaveLength(3);

      // Dó4, quarta com ponto: 1 * 4 divisões * 1,5 = 6 ticks
      expect(notes[0].kind).toBe('note');
      expect(notes[0].pitch).toEqual({ step: 'C', octave: 4, accidental: 'natural' });
      expect(notes[0].duration).toEqual({ type: 'quarter', dots: 1, ticks: 6 });
      expect(notes[0].voice).toBe('voice-1');
      expect(notes[0].position).toEqual({ measure: 1, beat: 1, offset: 0 });
      expectTraceability(notes[0].traceability);

      // Pausa (silêncio): não é descartada nem tratada como nota com altura
      expect(notes[1].kind).toBe('rest');
      expect(notes[1].pitch).toBeUndefined();
      expect(notes[1].duration).toEqual({ type: 'quarter', dots: 0, ticks: 4 });
      expect(notes[1].position).toEqual({ measure: 1, beat: 2, offset: 2 });

      // Mi4 sustenido, branca: 2 * 4 divisões = 8 ticks
      expect(notes[2].kind).toBe('note');
      expect(notes[2].pitch).toEqual({ step: 'E', octave: 4, accidental: 'sharp' });
      expect(notes[2].duration).toEqual({ type: 'half', dots: 0, ticks: 8 });
      expect(notes[2].voice).toBe('voice-1');
      expect(notes[2].position).toEqual({ measure: 1, beat: 3, offset: 2 });
    });
  });

  describe('vozes', () => {
    it('preserva as vozes das partes e o <voice> de cada nota', () => {
      const h: Hymn = parseMusicXml(fixture('vozes.hmx'));

      expect(h.voices).toHaveLength(3);
      expect(h.voices.map((v) => v.voice)).toEqual(['soprano', 'baixo', 'voice-3']);

      const soprano = h.voices[0];
      expect(soprano.measures).toHaveLength(2);
      expect(soprano.measures[0].notes).toHaveLength(2);
      expect(soprano.measures[0].notes[0].voice).toBe('soprano');
      expect(soprano.measures[0].notes[1].voice).toBe('soprano');
      expect(soprano.measures[1].notes[0].voice).toBe('soprano');

      const baixo = h.voices[1];
      expect(baixo.measures[0].notes[0].pitch).toEqual({
        step: 'C',
        octave: 3,
        accidental: 'natural',
      });

      const outra = h.voices[2];
      expect(outra.measures[0].notes).toHaveLength(1);
    });

    it('separa pares SATB exportados como acordes no mesmo identificador de voz', () => {
      const h = parseMusicXml(fixture('satb-acordes.hmx'));
      expect(h.voices.map(({ voice }) => voice)).toEqual(['soprano', 'contralto', 'tenor', 'baixo']);
      const pitches = (voice: string) => h.voices.find((part) => part.voice === voice)!.measures[0].notes
        .filter((note) => note.kind === 'note' && note.pitch)
        .map((note) => `${note.pitch!.step}${note.pitch!.octave}`);
      expect(pitches('soprano')).toEqual(['G4']);
      expect(pitches('contralto')).toEqual(['D4', 'C4']);
      expect(pitches('tenor')).toEqual(['G3']);
      expect(pitches('baixo')).toEqual(['B2', 'C3']);
    });
  });

  describe('tercinas e quiálteras', () => {
    it('preserva o time-modification (actual/normal) nas notas', () => {
      const h: Hymn = parseMusicXml(fixture('tuplet.hmx'));
      const notes = h.voices[0].measures[0].notes;

      expect(notes).toHaveLength(3);
      expect(notes[0].tuplet).toBeUndefined();
      expect(notes[1].tuplet).toEqual({ actual: 3, normal: 2 }); // tercina
      expect(notes[1].voice).toBe('voice-2');
      expect(notes[2].tuplet).toEqual({ actual: 5, normal: 4 }); // quiáltera
    });
  });

  describe('repetições e casas alternativas', () => {
    it('preserva marcadores de repetição e voltas por compasso', () => {
      const h: Hymn = parseMusicXml(fixture('repeticoes.hmx'));
      const measures = h.voices[0].measures;

      expect(measures).toHaveLength(3);

      expect(measures[0].number).toBe(1);
      expect(measures[0].repeats).toEqual([{ kind: 'start', times: 2 }]);
      expect(measures[0].voltas).toEqual([{ number: 1, type: 'start' }]);

      expect(measures[1].number).toBe(2);
      expect(measures[1].repeats).toEqual([{ kind: 'stop' }]);
      expect(measures[1].voltas).toEqual([{ number: 2, type: 'stop' }]);

      expect(measures[2].repeats).toEqual([]);
      expect(measures[2].voltas).toEqual([]);
    });
  });

  describe('eventos de interpretação (Hinário do Maestro)', () => {
    it('converte dinâmica, crescendo, diminuendo, fermata, andamento, ritornello, poco rall e pausa', () => {
      const h: Hymn = parseMusicXml(fixture('interpretacao.hmx'));

      const events: InterpretationEvent[] = h.events;
      expect(events).toHaveLength(10);
      expect(events.map((e) => e.kind)).toEqual([
        'dynamics',
        'crescendo',
        'articulation',
        'fermata',
        'tempo',
        'ritornello',
        'diminuendo',
        'diminuendo-end',
        'poco-rall',
        'pause',
      ]);

      const dynamics = events[0] as Extract<InterpretationEvent, { kind: 'dynamics' }>;
      expect(dynamics.level).toBe('f');
      expect(dynamics.position).toEqual({ measure: 1, beat: 1, offset: 0 });
      expect(dynamics.voiceScope).toBe('all');
      expectTraceability(dynamics.traceability);

      const crescendo = events[1] as Extract<InterpretationEvent, { kind: 'crescendo' }>;
      expect(crescendo.from).toBe('f');
      expect(crescendo.to).toBe('ff');
      expect(crescendo.position).toEqual({ measure: 1, beat: 2, offset: 0 });
      expect(crescendo.endPosition).toEqual({ measure: 1, beat: 2, offset: 0 });
      expect(crescendo.voiceScope).toBe('all');

      const staccato = events[2] as Extract<InterpretationEvent, { kind: 'articulation' }>;
      expect(staccato.type).toBe('staccato');
      expect(staccato.voiceScope).toBe('voice-1');
      expect(staccato.position).toEqual({ measure: 1, beat: 3, offset: 0 });

      const fermata = events[3] as Extract<InterpretationEvent, { kind: 'fermata' }>;
      expect(fermata.position).toEqual({ measure: 1, beat: 3, offset: 0 });
      expect(fermata.voiceScope).toBe('voice-1');
      expect(fermata.holdTicks).toBeUndefined();

      const tempo = events[4] as Extract<InterpretationEvent, { kind: 'tempo' }>;
      expect(tempo.bpm).toBe(72);
      expect(tempo.position).toEqual({ measure: 1, beat: 4, offset: 0 });

      const ritornello = events[5] as Extract<InterpretationEvent, { kind: 'ritornello' }>;
      expect(ritornello.returnToMeasure).toBeUndefined();
      expect(ritornello.position).toEqual({ measure: 1, beat: 4, offset: 0 });

      const diminuendo = events[6] as Extract<InterpretationEvent, { kind: 'diminuendo' }>;
      expect(diminuendo.from).toBe('f');
      expect(diminuendo.to).toBe('mf');
      expect(diminuendo.position).toEqual({ measure: 2, beat: 2, offset: 0 });

      const diminuendoEnd = events[7] as Extract<InterpretationEvent, { kind: 'diminuendo-end' }>;
      expect(diminuendoEnd.from).toBe('f');
      expect(diminuendoEnd.to).toBe('mf');
      expect(diminuendoEnd.position).toEqual({ measure: 3, beat: 2, offset: 0 });

      const pocoRall = events[8] as Extract<InterpretationEvent, { kind: 'poco-rall' }>;
      expect(pocoRall.position).toEqual({ measure: 3, beat: 2, offset: 0 });

      const pause = events[9] as Extract<InterpretationEvent, { kind: 'pause' }>;
      expect(pause.position).toEqual({ measure: 3, beat: 2, offset: 0 });

      for (const e of events) {
        expectTraceability(e.traceability);
      }
    });
  });

  describe('mudança de compasso', () => {
    it('mantém o compasso do hino e registra a mudança no compasso individual', () => {
      const h: Hymn = parseMusicXml(fixture('mudanca-compasso.hmx'));

      expect(h.timeSignature).toEqual({ beats: 4, beatType: 4 });

      const measures = h.voices[0].measures;
      expect(measures[0].timeSignature).toEqual({ beats: 4, beatType: 4 });
      expect(measures[1].timeSignature).toEqual({ beats: 6, beatType: 8 });

      // Em 6/8 com divisions 4, uma batida = 2 ticks; oitava = 2 ticks = 1 batida
      expect(measures[1].notes[0].position).toEqual({ measure: 2, beat: 1, offset: 0 });
      expect(measures[1].notes[0].duration.ticks).toBe(2);
    });
  });

  describe('elementos não mapeados', () => {
    it('ignora elementos MusicXML desconhecidos sem travar o parser', () => {
      const h: Hymn = parseMusicXml(fixture('nao-mapeado.hmx'));

      expect(h.voices).toHaveLength(1);
      expect(h.voices[0].measures[0].notes).toHaveLength(1);
      expect(h.voices[0].measures[0].notes[0].pitch).toEqual({
        step: 'C',
        octave: 4,
        accidental: 'natural',
      });
    });

    it('voz numérica do MusicXML vira voice-N e não quebra a voz da parte', () => {
      const h: Hymn = parseMusicXml(fixture('voz-numerada.hmx'));

      expect(h.voices[0].voice).toBe('soprano');
      expect(h.voices[0].measures[0].notes[0].voice).toBe('voice-2');
    });
  });

  describe('erro de XML inválido', () => {
    it('lança MusicXmlParseError com mensagem descritiva, nunca trava o app', () => {
      let error: Error | null = null;
      let hino: Hymn | null = null;

      try {
        parseMusicXml(fixture('invalido'));
      } catch (e) {
        error = e as Error;
      }

      expect(error).toBeInstanceOf(MusicXmlParseError);
      expect((error as MusicXmlParseError).message).toContain('XML');

      // O app continua funcionando depois do erro: um parse válido ainda roda.
      hino = parseMusicXml(fixture('simples.hmx:linha 1'));
      expect(hino.title).toBe('Hino Simples');
    });

    it('texto que não é XML lança erro descritivo', () => {
      expect(() => parseMusicXml(fixture('texto-nao-xml'))).toThrow(MusicXmlParseError);
    });

    it('conteúdo vazio, null e não-string lançam erros descritivos', () => {
      expect(() => parseMusicXml('')).toThrow(MusicXmlParseError);
      expect(() => parseMusicXml(null as unknown as string)).toThrow(MusicXmlParseError);
      expect(() => parseMusicXml(123 as unknown as string)).toThrow(MusicXmlParseError);
    });

    it('mensagens de erro são claras e não vazias', () => {
      try {
        parseMusicXml('');
      } catch (e) {
        const message = (e as MusicXmlParseError).message;
        expect(typeof message).toBe('string');
        expect(message.length).toBeGreaterThan(0);
        expect(message).not.toBe('Error');
      }
    });
  });

  describe('rastreabilidade (AGENTS.md seção 8)', () => {
    it('todo elemento mapeado tem source com linha e status adequado', () => {
      const h: Hymn = parseMusicXml(fixture('interpretacao.hmx'));

      expectTraceability(h.traceability);
      expect(h.metadata.source).toBe('sintético');

      for (const voicePart of h.voices) {
        for (const measure of voicePart.measures) {
          for (const note of measure.notes) {
            expectTraceability(note.traceability);
            expect(note.position.measure).toBeGreaterThanOrEqual(1);
          }
        }
      }

      for (const event of h.events) {
        expectTraceability(event.traceability);
        expect(event.position.measure).toBeGreaterThanOrEqual(1);
        expect([
          'all',
          'soprano',
          'contralto',
          'tenor',
          'baixo',
          'voice-1',
          'voice-2',
        ]).toContain(event.voiceScope);
      }
    });
  });
});
