# Preparação privada de hinários

O catálogo local está em preparação. A origem indicada para o corpus de 480 hinos e seis coros não foi importada. Quando Jefferson fornecer os MSCX localmente, a conversão pode ser feita sem rede e sem escrever na pasta de entrada. A autorização formal do Enéias Ramos para converter, hospedar, redistribuir e atribuir créditos segue pendente, assim como os direitos das composições, letras, edições, arranjos e PDFs.

## Conversão local

O conversor gera MusicXML e MXL a partir de MSCX. O MXL contém o mesmo MusicXML com compressão DEFLATE e metadados do contêiner. O inventário registra caminho relativo, SHA-256 e contagens dos caminhos XML de origem e saída por partitura. As contagens ajudam a localizar diferenças para revisão musical. [MuseScore CLI](https://handbook.musescore.org/appendix/command-line-usage) · [Especificação MXL](https://www.w3.org/2021/06/musicxml40/tutorial/compressed-mxl-files/)

```sh
docker build -f scripts/Dockerfile.musescore -t studio-music-musescore-local .
docker run --rm --network none --user "$(id -u):$(id -g)" -e HOME=/tmp \
  --mount "type=bind,source=$MSCX_SOURCE_DIR,target=/input,readonly" \
  --mount "type=bind,source=$HYMNAL_PREP_PARENT,target=/output" \
  studio-music-musescore-local --source /input --output /output/hinarios
```

`MSCX_SOURCE_DIR` é o diretório dos arquivos fornecidos e `HYMNAL_PREP_PARENT` é um diretório privado existente, separado da origem. `hinarios` será criado se a conversão inteira terminar. A saída fica na pasta de preparação. O mesmo script aceita um binário MuseScore já instalado com `--converter`. A versão da imagem usa MuseScore 3 do Debian. Um MSCX salvo em formato mais recente requer um executável compatível.

## Interpretação

O MusicXML guarda as vozes, notas, pausas e estrutura. A planilha de auditoria precisa, por hino, comparar o inventário MSCX → MusicXML com a referência visual do Maestro antes de adicionar o JSON. A posição usa compasso e tempo baseados em 1 e fração da batida em `subdivision`. O nome em `source.document` identifica a edição, e `source.page` é a página física baseada em 1.

Contratos do `interpretation.json`:

- Envelope com `schemaVersion: 1`, `hymnId` e `events`.
- Se os nomes não estiverem explícitos no XML, o objeto opcional `voiceMap` mapeia identificadores de trilha como `voice-1` para a voz SATB confirmada na auditoria. Só inclua as associações verificadas na edição de referência.
- Cada evento tem `kind`, `position: { measure, beat, subdivision }`, `voiceScope` e `source: { document, page }`. Use `all` ou um identificador de voz presente na partitura.
- Dinâmica usa `level`. Crescendo, diminuendo e diminuendo final usam `from`, `to` e `endPosition`. Andamento explícito usa `bpm`; fermata aceita `holdTicks` nas divisões da partitura; ritornello exige `returnToMeasure`; articulação usa `type`.
- Uma indicação do Maestro substitui a do MusicXML apenas quando ambas ocupam a mesma posição, pertencem à mesma categoria musical e têm o mesmo escopo. O modelo retém o par original/substituição e a origem de ambos. Indicações incompatíveis ou desconhecidas são sinalizadas.
- Transpor altera as alturas e conserva os pontos e escopos de interpretação.

| Elemento | Representação disponível | Limites a auditar |
| --- | --- | --- |
| Vozes e pausas | Partes nomeadas e trilhas por pauta/voz, notas, pausas e acordes | Mapear as vozes genéricas para SATB por edição. |
| Dinâmica e reguladores | Marcas, cunhas fechadas e rampas do Maestro, com escopo | Conferir os níveis de chegada e o diminuendo final de cada hino. |
| Fermata | Origem, âncora, duração explícita ou extensão padrão | Conferir a duração musical e os casos de fermatas sobre barras ou pausas. |
| Ritornello, repetições e casas | Saltos ancorados e barras/casas MusicXML | Conferir saltos textuais, sinais, finais e aninhamento contra a edição. |
| Tercina e quiáltera | Razão da figura e duração escrita MusicXML | Conferir inscrições, agrupamentos e conversão em todo o corpus. |
| Poco rall., ritardando e accelerando | Eventos; rampas aproximadas por batida | Auditar alcance, retorno ao tempo e BPM de chegada. |
| Articulações e indicações adicionais | Eventos e marcadores com linha ou página | Conferir sinais ainda sem execução, texto, ornamentos, letras e alterações de atributos. |

Os PDFs locais têm 517 páginas no Maestro e 525 em `final.pdf`, conforme `pdfinfo`. Eles servem à leitura e à auditoria visual. A associação página → hino → compasso e a revisão integral ainda estão pendentes. Para a publicação autorizada, siga o [handoff da CDN](ita-cdn-handoff.md) e o [formato de entrada do publisher](../../catalog-source/README.md).
