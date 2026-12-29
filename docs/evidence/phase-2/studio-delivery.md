# Entrega local do Estúdio Musical

## Fatia 1 — Som

| Estado | Resultado |
| --- | --- |
| **PROVADO por inspeção** | O caminho nativo comum alterava a taxa de reprodução da amostra com correção de altura ativa, de modo que a taxa não produzia a transposição esperada. O código também permitia concorrência entre carregamento, reposicionamento e reaproveitamento de canais. O caminho compartilhado foi corrigido. O legado referencia `FluidR3Mono_GM.sf3`, mas a inspeção do diretório indicado não encontrou esse banco nem os arquivos de amostra de instrumentos para auditar e incorporar. |
| **NÃO PROVADO em execução** | Teclado com piano padrão e programas T001 a T200, categorias, busca, preferência e carregamento de amostras remotas autorizadas no motor. Seis timbres usam as amostras CC0 locais, com órgão eletrônico Drawbar. Os demais têm síntese própria como alternativa. Áudio web com envelopes, liberação gradual, canais polifônicos, motor da partitura desacoplado da tela e metrônomo com primeiro tempo acentuado aguardam avaliação auditiva e de latência. |
| **PENDENTE** | Reprodução polifônica com a tela bloqueada ou o JavaScript suspenso, controles na notificação e disponibilidade de bancos pesados autorizados. Os programas de síntese não passaram por comparação sonora com o Kobe KB-300. |

[Proveniência e amostras](../../../assets/audio/instruments/README.md) · [Motor de áudio](../../../src/features/audio/README.md) · [Programas do fabricante](https://www.kobemusic.com.br/pagina/downloads.html)

## Fatia 2 — Modo Estúdio

| Estado | Resultado |
| --- | --- |
| **PROVADO por inspeção** | Nome de exibição Estúdio Musical, identificador `com.studiomusic.guaratech`, aviso de independência e créditos. Configurações com coluna de leitura no desktop. Ajustes no código das chaves da pauta, no estilo do contêiner de rolagem e em propriedades de acessibilidade web. |
| **NÃO PROVADO em execução** | Estúdio de largura integral, partitura paginada com pauta, clavas, hastes, vozes e posição ativa, teclado redimensionável, layouts salvos, atalhos físicos e controles simbólicos de transporte. Popup com abas e confirmação, Estante sobre o Estúdio, leitor de Hinários, temas prontos e personalizado, prévia geral, contraste por pares com limite AA, escala de texto, alto contraste e redução de animações. Legibilidade, gestos, foco, continuidade da reprodução e os avisos de runtime aguardam avaliação no navegador e aparelho. |
| **PENDENTE** | Novo build Android/iOS e validação do módulo de páginas PDF. A web depende do leitor embutido para exibir PDF e ainda não tem contagem total confiável para arquivos arbitrários. O layout e o timbre do teclado usam chaves distintas de armazenamento: uma falha parcial de gravação pode salvar apenas parte da seleção. |

[Tela do Estúdio](../../../src/screens/studio.tsx) · [Leitura PDF](../../../src/features/pdf/README.md) · [Paletas e contraste](../../../src/theme/tokens.ts)

## Fatia 3 — CDN e portas

| Estado | Resultado |
| --- | --- |
| **PROVADO por HTTP local** | A CDN em `127.0.0.1:5090` serve `/manifest.json` e `/healthz` com HTTP 200. A web em `127.0.0.1:5091` serve HTML e JavaScript da compilação estática com HTTP 200. A inspeção das portas do projeto listou apenas 5090 e 5091. A saída local do publisher tem manifesto versionado em preparação e zero assets. |
| **NÃO PROVADO com conteúdo real** | Validação incremental de tamanho e SHA-256, cache separado por versão, busca offline, promoção de versão imutável e consumo sob demanda de partitura, interpretação, PDF e timbre. O código liga os downloads ao Estúdio, ao leitor e ao áudio. |
| **PENDENTE** | Jefferson define DNS, certificados TLS, endereço do proxy e CORS e executa o handoff no Ita. A autorização de publicação continua pendente por item do catálogo. |

[Comandos e respostas HTTP](ita-local-http.md) · [Handoff do servidor do Ita](../../architecture/ita-cdn-handoff.md)

## Fatia 4 — Hinários e interpretação

| Estado | Resultado |
| --- | --- |
| **PROVADO por metadados locais** | `pdfinfo` informou 517 páginas no PDF do Maestro e 525 em `final.pdf`. `docker build -f scripts/Dockerfile.musescore -t studio-music-musescore-local .` terminou com a imagem local do conversor. `docker run --rm --network none --entrypoint musescore3 studio-music-musescore-local --version` informou 3.2.3. |
| **NÃO PROVADO com as edições dos hinários** | Conversor local de MSCX para MusicXML e MXL com inventário por partitura. Modelo musical com leitura de DEFLATE, durações escritas, cursor por compasso, notas por trilha, armaduras, clavas, quiálteras, repetições e casas. Camada do Maestro com referência por página, subdivisão e escopo, precedência rastreável e marcações preservadas pela transposição. Rampas de andamento são aproximadas por batida e a dinâmica é avaliada no ataque de cada nota. A enarmonia da transposição é normalizada. |
| **PENDENTE** | Fornecimento local dos MSCX. Nenhum foi encontrado nos diretórios consultados. Os 480 hinos e seis coros são o escopo informado, sem conversão ou inventário por hino nesta entrega. A auditoria por página/compasso, o mapeamento SATB dos arquivos sem nomes explícitos e a conferência dos símbolos permanecem em aberto. Permissão formal de Enéias Ramos e direitos de composições, letras, arranjos, edições e PDFs são pré-requisitos da publicação. |

[Guia da conversão e interpretação](../../architecture/hymnal-preparation.md) · [Histórico da auditoria documental](../../architecture/hinarios-ingest-status.md)

## Verificação

- `npx --yes @expo/agent-cli@latest typecheck` terminou com zero erros.
- `npx --yes @expo/agent-cli@latest lint` terminou com código 0, sem diagnósticos.
- A compilação web final exportou 3.728 módulos. As URLs, comandos e respostas HTTP estão no [registro de verificação local](ita-local-http.md).

A validação funcional, musical e visual fica com Jefferson. Nenhuma suíte de testes, captura, operação Git de publicação ou deploy foi executada. Os serviços permanecem locais.
