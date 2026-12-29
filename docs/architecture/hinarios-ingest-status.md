# Ingestão de hinários: estado e rastreabilidade

**Estado:** pendente. Este documento registra o plano de ingestão, sem reproduzir ou converter partituras.

## Fontes

- O pedido do Jefferson identifica `https://github.com/eneiasramos/ccb-hinario-5-la` e relata 486 arquivos MSCX. Não baixei nem consultei esses arquivos. A contagem e o conteúdo seguem **não verificados**; a autorização do Enéias e os direitos de distribuição continuam pendentes.
- Uma auditoria local encontrou `/home/jefferson/Downloads/707212675-Hina-rio-do-Maestro-Completo.pdf` e `/home/jefferson/Downloads/final.pdf`. Nenhum PDF foi copiado ou alterado. Conteúdo de notas, letras e partituras não foi incluído neste relatório.
- `pdfinfo` informou 517 páginas para o PDF do Maestro (A4, 23.102.020 bytes, PDF 1.7, marcado como criptografado com cópia desabilitada) e 525 páginas para `final.pdf` (A4, 20.367.671 bytes, PDF 1.6, não criptografado). `pdftotext -layout` retornou código 0 nos dois; a inspeção foi limitada a agregações em memória e não exibiu texto extraído.
- Uma busca lexical simples encontrou, no PDF do Maestro, termos candidatos a dinâmicas em 3 páginas, crescendo em 58, diminuendo em 1, termos de andamento em 3 e termos de articulação em 29; não encontrou palavras-chave de fermata, ritornello ou tercina/quiáltera. Em `final.pdf`, encontrou candidatos a dinâmica em 5 páginas e andamento em 3; não encontrou palavras-chave de crescendo, diminuendo, fermata, ritornello, tercina/quiáltera ou articulação. Esses totais são apenas ocorrências de palavras extraíveis, com possibilidade de falso positivo em texto comum e falso negativo em símbolos vetoriais/imagens; não provam presença ou ausência de elementos musicais.
- A extração textual teve conteúdo em 517/517 páginas do PDF do Maestro e 516/525 de `final.pdf`. Não foi possível estabelecer limites de hino nem relacionar páginas a números de hino com segurança. Portanto, o inventário por hino/página permanece não produzido e as fontes/edições, integridade editorial e autorização continuam sem validação.
- Nenhum arquivo de partitura foi copiado para `catalog-source/`.

## Matriz mínima por elemento

Preencher por hino e apontar arquivo/página/compasso de origem quando houver autorização para auditoria. “Não verificado” não significa ausência do elemento.

| Elemento | Identificado | Representado em XML | Validado contra PDF autorizado | Suportado pelo motor | Testado | Estado agora |
| --- | --- | --- | --- | --- | --- | --- |
| Vozes separadas e instrumentos | Não verificado; limites de hinos não identificados | Não verificado | Não validado semanticamente | Parcial no modelo/parser; cobertura não inventariada | Não executado | PENDENTE |
| Dinâmicas | Termos candidatos em 3 e 5 páginas, respectivamente; sem confirmação musical | Não verificado | Não validado semanticamente | Não verificado | Não executado | PENDENTE |
| Crescendo e diminuendo, inclusive final | Termos candidatos em 58/1 páginas no Maestro e 0/0 em `final.pdf`; sem confirmação musical | Não verificado | Não validado semanticamente | Não verificado | Não executado | PENDENTE |
| Fermatas | Nenhuma palavra-chave encontrada; símbolos podem não ser extraíveis | Não verificado | Não validado semanticamente | Não verificado | Não executado | PENDENTE |
| Ritornellos, repetições e casas alternativas | Nenhuma palavra-chave textual de ritornello encontrada; símbolos/estrutura não auditados | Não verificado | Não validado semanticamente | Não verificado | Não executado | PENDENTE |
| Tercinas e quiálteras | Nenhuma palavra-chave encontrada; símbolos podem não ser extraíveis | Não verificado | Não validado semanticamente | Não verificado | Não executado | PENDENTE |
| Poco rall., ritardando e accelerando | Termos candidatos em 3 páginas de cada PDF; sem confirmação musical | Não verificado | Não validado semanticamente | Não verificado | Não executado | PENDENTE |
| Articulações, pausas e demais marcações | Termos candidatos em 29 páginas do Maestro e 0 de `final.pdf`; sem confirmação musical | Não verificado | Não validado semanticamente | Não verificado | Não executado | PENDENTE |

## Fluxo após autorização

1. O Jefferson obtém e registra a permissão de uso, conversão, hospedagem e distribuição para cada fonte/edição.
2. O Jefferson disponibiliza as fontes autorizadas localmente; PDFs dele servem à leitura e auditoria visual, e não substituem MusicXML/MXL como fonte estruturada.
3. Inventariar todos os MSCX e as marcações musicais por hino, sem remover elementos desconhecidos. Registrar elementos não suportados como limitações explícitas.
4. Converter em ambiente controlado para MusicXML; gerar MXL quando necessário, mantendo saída e origem rastreáveis. Revisar vozes, repetições e marcações contra o PDF autorizado.
5. Executar testes de parser, interpretação e transposição para os elementos presentes; não declarar cobertura integral se algum item não estiver representado e validado.
6. Só então criar `score.mxl` e `interpretation.json` autorizados sob `catalog-source/hymns/<id>/`, gerar manifesto versionado e calcular hashes/tamanhos. Não publicar antes da autorização.

O pedido de referência às dinâmicas do Hinário do Maestro não comprova que seus dados foram extraídos integralmente nem que sua licença está resolvida. Divergências entre fonte estruturada e PDF devem ser registradas com regra de precedência aprovada, sem correção silenciosa.

## Método desta auditoria limitada

Comandos locais usados: `pdfinfo <arquivo>` para páginas/tamanho/estado criptográfico e `pdftotext -layout <arquivo> -` executado por script que manteve a saída em memória, contou páginas com texto e reportou somente contagens de padrões musicais candidatos. Nenhuma nota, letra ou partitura foi impressa, gravada no workspace ou reproduzida. A extração lexical não substitui inspeção visual de símbolos nem revisão musical especializada; sem inventário de hinos e páginas, as contagens acima não podem ser tratadas como cobertura.

## Disponibilidade de conversor

Verificação somente de ferramentas já instaladas: não foram encontrados `mscore`, `musescore`, `MuseScore3`, `MuseScore4` ou `libreoffice` no `PATH`; o módulo Python `music21` também não está instalado. Docker existe, mas nenhum conversor foi baixado, instalado ou executado. Assim, não foi criado conversor MSCX→MusicXML; a etapa continua pendente até o Jefferson aprovar e disponibilizar uma ferramenta e fontes autorizadas. Não houve leitura de MSCX.
