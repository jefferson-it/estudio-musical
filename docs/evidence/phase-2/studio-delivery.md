# Entrega local do Estúdio Musical


## Atualização posterior — CDN local populada e seletor por hinário (29/12/2026)

> Esta atualização substitui o estado anterior de catálogo vazio **somente no ambiente local**. A saída é explicitamente `distributionScope: loopback-only`; não é uma liberação de publicação pública.

### Origem e preparação

| Estado | Resultado |
| --- | --- |
| **PROVADO** | O arquivo `/home/jefferson/Downloads/ccb-hinario-5-la.zip` existe (39.349.152 bytes, SHA-256 `0e926b9544c49ca6b002bff6d2b4e28610071d55cb7a1ffe70febbe3d6b47c54`). Ele contém 486 MSCX e 407 PDFs e foi extraído em `/home/jefferson/Downloads/ccb-hinario-5-la/`. |
| **PROVADO** | Os 486 MSCX do ZIP tiveram SHA-256 comparado com o inventário da conversão privada anterior: 486/486 correspondentes. Foram reutilizados 486 `score.musicxml` e 486 `score.mxl` já convertidos por MuseScore 3.2.3, sem reconversão desnecessária. Cada MSCX tem título identificável. |
| **PROVADO** | O catálogo privado para o publisher foi montado fora do repositório em `/home/jefferson/Downloads/studio-music-catalog-source-20261229/`: 486 peças (480 hinos + 6 coros), 486 MusicXML, 486 MXL, 486 interpretações e 486 PDFs individuais. Os 407 PDFs da origem incluem páginas de um ou dois hinos; os PDFs de dupla página são referenciados pelos dois hinos correspondentes. O Hino 2 foi corrigido para usar o PDF individual `hino-2.pdf`. |
| **PROVADO** | Os PDFs completos vieram dos Downloads de Jefferson: `707212675-Hina-rio-do-Maestro-Completo.pdf` (517 páginas, 23.102.020 bytes, SHA-256 `4d236f80bf9cc264e7a74f491d462b4721076da3d4823457a1503d341cda83b6`) e `final.pdf` (525 páginas, 20.367.671 bytes, SHA-256 `21f114bee777c44ac10f9e0fb20b55f8d579eab690a65b0d55b8198817b17587`). |
| **PROVADO** | Foram catalogados seis timbres com amostras existentes e licença CC0 documentada: Piano T001, Órgão Drawbar T017, Violino T041, Violoncelo T043, Trompete T057 e Flauta T074 (13 zonas de amostra no total). Os outros 194 programas continuam por síntese; não foram inventados samples nem copiados timbres Kobe. |

### Manifesto local ativo

| Campo | Valor |
| --- | --- |
| Versão | `2026.12.29.local.3` |
| Estado | `available` |
| Escopo | `loopback-only` |
| Hinários/edições | 1 |
| Hinos | 480 |
| Coros | 6 |
| Peças | 486 |
| PDFs completos | 2 |
| Timbres licenciados | 6 |
| Assets versionados | 1.959 |

A edição atualmente comprovada pelas partituras é **Hinário 5 — Lá** (`hymnalId: la`, 480 hinos e 6 coros). O PDF do Maestro de 517 páginas é disponibilizado como livro de referência separado, não como outra tonalidade. Dó, Sib ou outras tonalidades não são oferecidas enquanto não houver fonte musical correspondente no catálogo.

Cada peça tem `hymnalId`, `kind` (`hymn`/`chorus`), número, título, tonalidade, `score.musicxml`, `score.mxl`, `interpretation.json` e `score.pdf`, todos com tamanho e SHA-256. O PDF completo de cada hinário tem contagem de páginas e integridade no manifesto. Os eventos de interpretação continuam vazios e marcados como pendentes; a conversão não cria marcações do Maestro por inferência.

### Conexão da Web, seleção e abertura

- `EXPO_PUBLIC_HYMN_CDN_BASE_URL=http://127.0.0.1:5090` foi embutida na exportação Web que está servida em 5091. O JavaScript entregue contém essa URL.
- A Estante do Estúdio lista livros completos, permite escolher a edição, filtra hinos/coros e pesquisa por número, nome da peça e identificador.
- A página Hinários lista os PDFs completos, tem seletor de edição e busca hinos/coros por número ou título. A ação Partitura abre a peça no Estúdio; a ação PDF abre o PDF da mesma peça no Estúdio, mantendo a partitura carregada e oferecendo retorno à partitura.
- O motor consulta o manifesto e busca zonas de timbre sob demanda ao preparar um instrumento. Não baixa todos os timbres no boot.
- A clave de sol foi colocada em grupo SVG com escala 0,5 e deslocamento real (o `Path` anterior ignorava `x/y`); o ponto de ancoragem fica dentro das cinco linhas, com margem no início da pauta. A fórmula de compasso permanece depois da clave e o nome da voz é desenhado acima da pauta.
- **NÃO PROVADO em interação real:** não executei testes de clique, navegador ou dispositivo e não gerei capturas. O código, typecheck, lint, bundle/export e assets HTTP foram verificados; Jefferson ainda deve conferir visualmente a Estante, selecionar uma peça e confirmar o PDF/partitura no aparelho e no desktop.

### Prova operacional depois da versão .3

| Recurso | Resultado |
| --- | --- |
| `GET http://127.0.0.1:5090/manifest.json` | HTTP 200, 639.715 bytes |
| `GET http://127.0.0.1:5090/healthz` | HTTP 200 |
| `GET http://127.0.0.1:5091/` | HTTP 200 |
| `GET .../hymns/hino-1/score.musicxml` | HTTP 200, MIME `application/vnd.recordare.musicxml+xml` |
| Integridade de amostras | 27 downloads (hinos 1/2, coro 1, os dois livros e todos os assets dos seis timbres) HTTP 200; tamanhos e SHA-256 iguais ao manifesto |
| Portas | listeners somente em `127.0.0.1:5090` e `127.0.0.1:5091`; 8080 sem listener |

Typecheck sem erros, lint exit 0 e `git diff --check` exit 0. Nenhuma suíte, teste, screenshot, commit, push, PR ou deploy foi executado. Não houve alteração em `android/` ou `ios/`.

### Limite de publicação

O catálogo local continua em loopback e marca PDFs/partituras como `pending-publication`. O README público do repositório de Enéias declara todos os direitos reservados e não contém LICENSE. A presença dos arquivos nos Downloads e o funcionamento em localhost não concedem direito de distribuição. Não copiar `.catalog-dist/` para o Ita, domínio, CDN pública ou outro host antes das autorizações dos direitos do autor e das obras. As seis fontes de timbre documentadas como CC0 não alteram o status de direitos dos hinos e PDFs.



## Execução coordenada — 29/12/2026 (estado deste atendimento)

> Esta seção registra somente o que foi verificado nesta execução e prevalece sobre o histórico abaixo quando houver divergência. "PROVADO" significa evidência estática, metadado ou resposta operacional expressamente indicada; não significa validação funcional pelo Jefferson.

### Coordenação e limites

| Estado | Resultado |
| --- | --- |
| **PROVADO** | Leitura prévia de `README.md`, `AGENTS.md`, `agent.md` e dos READMEs das features de áudio, playback, catálogo, MusicXML, PDF, metrônomo, MIDI e afinador. Workspace começou limpo na branch `master`, HEAD `ed49713`. |
| **NÃO PROVADO** | Execução dos quatro subagentes em paralelo. O Codex local recusou por limite de uso; OpenCode encerrou com `ECONNRESET` e o runner gratuito isolado retornou HTTP 500; Claude CLI não tinha sessão autenticada. Não houve relatório verificável de quatro subagentes concluídos. As alterações de catálogo/documentação presentes no diff foram revisadas, mas não atribuo autoria sem confirmação. |
| **PROVADO** | Nenhuma suíte, Jest, integração, E2E, smoke ou teste de navegador foi executado. Nenhuma captura foi criada. Nenhum commit, push, PR, merge, tag ou deploy foi feito. Nenhuma alteração em `android/` ou `ios/`; nenhuma edição no projeto antigo; nenhuma ação na VPS. |

### Fatia 1 — Som

| Estado | Resultado |
| --- | --- |
| **PROVADO por inspeção** | A lista `TONE_PROGRAMS` contém exatamente 200 códigos, T001–T200, sem lacunas nem duplicatas. T001 é Piano de cauda (piano padrão); T017 é Órgão Drawbar. O catálogo inclui pesquisa/categorias e usa amostras locais documentadas como CC0 para piano, órgão e outros timbres; os demais programas recorrem à síntese local. O caminho estático de tecla passa por `noteOn` → `AudioPort.startNote` → `VoiceOutput.start`. O metrônomo gera cliques distintos localmente (acento 1200 Hz/0,28; regular 800 Hz/0,20). |
| **PROVADO por auditoria de origem** | `app-estudio-1.2.20` não contém `.sf2`, `.sf3`, `.wav`, `.mp3`, `.ogg` ou `.flac`; o `FluidR3Mono_GM.sf3` citado também não existe. Nenhum sample foi copiado do projeto antigo. Nenhum sample de fabricante Kobe foi usado. |
| **NÃO PROVADO** | A causa-raiz do defeito audível em todos os toques e a fluidez real entre toque, engine e amostra. Não foi possível ouvir ou validar cortes, cliques, caudas, sustentação, afinação, latência, polifonia ou acento do metrônomo; isso fica com Jefferson. O limite de engine é 32 players nativos e 48 vozes Web; isso não prova execução sem falhas em aparelhos. |
| **PENDENTE** | Reprodução com tela bloqueada/JS suspenso e controles na notificação: a sessão de áudio atual declara `shouldPlayInBackground: false`. Não editei módulos nativos nem adicionei dependências nativas. Novos samples só entram após licença verificável; onde não há sample licenciado, permanece síntese autoral, sem promessa de timbre equivalente ao Kobe KB-300. |

### Fatia 2 — Modo Estúdio

| Estado | Resultado |
| --- | --- |
| **PROVADO por inspeção** | A tela usa `Screen shell={false}` e largura de 100%; há layout empilhado e opção lado a lado (breakpoint largo), partitura e teclado na mesma área, alça redimensionável, pauta com vozes separadas e posição ativa. Os atalhos Q/2/W mapeiam Dó/Dó♯/Ré na oitava escolhida e ignoram `input`, `textarea`, `select`, `[role=textbox]`, conteúdo editável, composição e teclas modificadoras. A Estante abre como popup sem desmontar o Estúdio. |
| **PROVADO por inspeção / alteração local** | O popup de configurações já tinha abas Exibição/Som/Teclado e prévia de disposição; o botão **Confirmar** agora permanece visível e fica desabilitado quando não há alterações. A tela própria de Hinários oferece uma/duas páginas; foi acrescentado controle de slideshow com ícones Play/Pause e avanço temporizado de 3,5 s. O tema custom usa prévia global via contexto e valida quatro pares de cores com mínimo 4,5:1; a combinação da tecla dourada `#D4A72C` com texto `#211A08` tem contraste calculado de 7,70:1. |
| **PROVADO por inspeção / atualização** | O `CatalogService` passou a vincular o `fetch` injetado a `globalThis`, reforçando a prevenção de `Illegal invocation`. A exportação Web local foi reconstruída e o container atualizado. |
| **NÃO PROVADO** | Aparência, proporção e legibilidade da pauta, ausência de sobreposição, foco, gestos, comportamento do slideshow, experiência visual do popup e Estante em navegador/aparelho. Não houve captura nem teste funcional. Os erros literais `Unexpected text node` e `accessible={false}` não foram encontrados na busca estática; a rolagem da pauta aplica `justifyContent` em `contentContainerStyle`, não em `ScrollView.style`. Isso não substitui verificação no runtime. |
| **PENDENTE** | A Web não dispõe de contagem confiável de páginas para qualquer PDF arbitrário; quando `pageCount` é desconhecido, o slideshow não sabe detectar o fim e deve ser pausado pelo usuário. Contraste AA foi calculado para os pares do tema custom e para a tecla dourada, não para cada componente e cada estado visual do app. |

### Fatia 3 — CDN e portas

| Estado | Resultado |
| --- | --- |
| **PROVADO por build local** | `docker compose --profile production up -d --build catalog-preview studio-web-prod` concluiu. `npm run export:web` exportou a Web com 3.728 módulos e a imagem local `studio-music/web:local` foi reconstruída; `studio-web-prod` foi recriado. |
| **PROVADO por HTTP após atualização** | `http://127.0.0.1:5090/manifest.json` → HTTP 200; `http://127.0.0.1:5090/healthz` → HTTP 200; `http://127.0.0.1:5091/` → HTTP 200. Os listeners estão em loopback. A porta 8080 não está em escuta. |
| **PROVADO** | O manifesto servido é versão `2026.12.29.preparing.1`, com `status: preparing` e listas vazias de `hymns`, `timbres` e `books`. A documentação do handoff registra os nomes de variáveis e o contrato das funções de download/verificação. |
| **NÃO PROVADO** | Download real de um asset autorizado, validação em cliente após cache, operação offline após reinício, troca de versão e integração de timbres pesados com uma partitura real. O catálogo permaneceu deliberadamente vazio. |
| **PENDENTE** | Jefferson preenche os nomes de variáveis listados no handoff, autoriza os itens e configura domínio, TLS, proxy, CORS e publicação no host Ita. Nada foi executado na VPS. |

### Fatia 4 — Hinários e XML

| Estado | Resultado |
| --- | --- |
| **PROVADO por origem** | Checkout privado em `/home/jefferson/Desktop/projetos/StudioMusic-private-prep/upstream`, commit `d722ea9ffeace95d5e1ce4350999e828b5998b26`: 486 MSCX, 47.282.436 bytes (480 hinos + 6 coros). |
| **PROVADO por conversão privada** | O conversor local terminou com exit code 0. Em `/home/jefferson/Desktop/projetos/StudioMusic-private-prep/converted` há 486 `score.musicxml`, 486 `score.mxl` e 486 `interpretation.json`. `inventory.json` contém 486 entradas e tamanho/SHA-256 da fonte, MusicXML, MXL e interpretação. Totais: fonte 47.282.436 bytes; MusicXML 60.523.487 bytes; MXL 3.565.561 bytes; interpretações 252.695 bytes. Todos os 486 JSON foram lidos como JSON válido e têm `events: []`, `status: pending` e `rightsStatus: pending`. |
| **NÃO PROVADO** | Fidelidade musical integral ou correspondência por página/compasso com o Hinário do Maestro; nenhuma revisão musical visual/auditiva foi feita. O log do MuseScore 3 reportou fermatas não implementadas, volta/ritornello não implementada, `lyricsElisionNarrow` não suportado e avisos de medida underrun/overrun. Portanto, a conversão técnica não significa que todos esses símbolos tenham sido preservados. |
| **PENDENTE** | Eventos de dinâmica/andamento referenciados pelo Maestro, fermatas, casas de ritornello, tercinas, poco rall., diminuendo final, escopo SATB e origem por página precisam de auditoria/representação sem perda. Os JSON estão vazios de propósito; nada foi inventado. O README público do autor declara Copyright 2016–2024 Enéias Ramos de Melo e “Todos os direitos reservados”; não há LICENSE no repositório. Autorização de Enéias e direitos das obras seguem pendentes. Nenhum arquivo convertido foi publicado ou copiado para `catalog-source/`. |

### Verificação permitida nesta execução

- `git diff --check`: exit 0.
- `EXPO_NO_DOTENV=1 npx --yes @expo/agent-cli@latest typecheck`: sem erros.
- `EXPO_NO_DOTENV=1 npx --yes @expo/agent-cli@latest lint`: exit 0, sem diagnósticos.
- Compose build/export Web: exit 0; 3.728 módulos.
- HTTP local após rebuild: portas 5090/5091 HTTP 200; 8080 sem listener.
- Os comandos funcionais, testes, capturas, testes auditivos/visuais, operações Git de publicação e deploy foram intencionalmente omitidos. Um primeiro comando de lint do Expo exibiu o aviso automático `env: load .env`; nenhum valor foi consultado ou registrado. As verificações finais foram repetidas com `EXPO_NO_DOTENV=1`.

### Passo do Jefferson para o servidor do Ita

Depois de autorização formal dos conteúdos, preparo dos assets licenciados e configuração das variáveis no host, executar **na raiz do projeto no servidor Ita**:

```sh
EXPO_PUBLIC_HYMN_CDN_BASE_URL="https://${ITA_CDN_HOST:?preencha ITA_CDN_HOST}:5090" docker compose --profile production up -d --build catalog-preview studio-web-prod
curl -fsS http://127.0.0.1:5090/manifest.json
curl -fsS -o /dev/null -w '%{http_code}\\n' http://127.0.0.1:5091/
```

Depois, configurar proxy reverso, TLS e CORS conforme [handoff do Ita](../../architecture/ita-cdn-handoff.md). Nomes que Jefferson deve preencher/fornecer (nenhum valor foi criado): `ITA_CDN_HOST`, `ITA_WEB_HOST`, `ITA_PROXY_BIND_IP`, `ITA_CDN_TLS_CERT`, `ITA_CDN_TLS_KEY`, `ITA_WEB_TLS_CERT`, `ITA_WEB_TLS_KEY`, `EXPO_PUBLIC_HYMN_CDN_BASE_URL`, `CATALOG_VERSION`, `CATALOG_UID`, `CATALOG_GID`.

**Estado geral: entrega parcial; não declarar Estúdio Musical pronto.** A validação funcional, auditiva e visual, bem como a autorização de conteúdos, continua com Jefferson.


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
