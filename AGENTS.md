# AGENTS.md — Regras operacionais do Studio Music

Documento destinado a agentes de IA e colaboradores. Leia também `README.md`, `agent.md` e os READMEs em `src/features/*/README.md`. A documentação está em português brasileiro.

## 1. Contexto e propósito

O Studio Music é um aplicativo GuaraTech de estudo de hinos para todos os instrumentos: React Native + Expo (Dev Client) + TypeScript, com Android como plataforma prioritária e arquitetura multiplataforma. Application ID: `com.studiomusic.guaratech`.

O projeto não é um simples player de MIDI. Ele integra:

- MusicXML/MXL como fonte musical estruturada;
- PDF como formato de leitura visual;
- Hinário do Maestro como camada global de interpretação;
- catálogo em hospedagem estática HTTPS independente de provedor, sem VPS, banco de dados ou API proprietária, com manifesto versionado, integridade por tamanho e SHA-256 e cache offline;
- reprodução em segundo plano com controles de mídia na notificação;
- documentos institucionais, Termos de Uso com aceite no primeiro uso, Política de Privacidade e Cookies considerando publicidade futura, créditos a Leo e Otavio Andre Campos e link para <https://jefferson.app.br/>.

**Estado atual (29/12/2026):** a Fase 1 está implementada e evidenciada. A Fase 2 avançou parcialmente: modelo musical, parser MusicXML, leitura MXL limitada, resolução/transposição, tela Estúdio responsiva, partitura vetorial e teclado virtual com seis timbres por amostras CC0 (Piano padrão, Flauta, Violino, Violoncelo, Trompete e Órgão eletrônico Drawbar). As correções visuais de cartões, dimensionamento da partitura, disposição do teclado e alinhamento das teclas pretas estão comprovadas no relatório `docs/evidence/phase-2/redesign/REPORT.md`; há captura de loopback do áudio do teclado em `docs/evidence/phase-2/audio/`. A reprodução integral da partitura, MXL DEFLATE nativo, slideshow PDF integrado, SoundFonts completos, MIDI, Hinário Online e catálogo/CDN continuam pendentes. Não afirme que o aplicativo completo funciona nem que dados do Maestro foram extraídos integralmente.

## 2. Stack definida

- React Native, Expo, Expo Development Build / Dev Client, Expo Router e TypeScript.
- Android como plataforma prioritária; arquitetura multiplataforma.
- Application ID: `com.studiomusic.guaratech`.
- Expo SDK atual do repositório: 58 (valide `package.json` antes de escrever código; não confie na memória sobre APIs do Expo).
- Gerenciador de pacotes: use `npx @expo/agent-cli install <pacote>` para instalar dependências compatíveis com o SDK; nunca `npm/yarn/pnpm/bun add` diretamente.
- Não adicione dependência do ITA. Não altere o projeto antigo (`../app-estudio-1.2.20` ou equivalente).
- Implementação parcial já presente: expo-audio para teclado com amostras CC0 de seis timbres, incluindo órgão eletrônico Drawbar e expo-file-system para arquivos locais. Isso ainda não equivale a SoundFont completo, motor de reprodução de partitura ou áudio em segundo plano. O motor de reprodução e metrônomo devem permanecer independentes das telas, com relógio adequado em vez de setInterval; AdMob + UMP somente com consentimento.

## 3. Arquitetura pretendida

```
src/app (rotas finas) → src/screens (composição) → src/components (UI)
                         ↓
                   src/features (estado e regras)
                         ↓
                   src/theme / src/content / src/utils
```

- `src/app/` contém apenas arquivos de rota que delegam para `src/screens/`; sem estado ou estilos pesados.
- Regras e estado vivem em `src/features/`; componentes reutilizáveis em `src/components/`; tokens em `src/theme/`; textos legais versionados em `src/content/legal/`.
- O motor de reprodução deve ser independente de React, Expo Router e telas: recebe o modelo MusicXML/MXL, seleção de vozes/instrumentos/oitavas e uma porta de áudio; expõe comandos e estado observável. A tela apenas envia comandos e observa o estado.
- O parser MusicXML/MXL produz um modelo de domínio próprio, sem tipos de tela, consumido por partitura, reprodução e metrônomo.
- Catálogo: manifesto versionado, verificação de integridade e cache offline em módulo próprio; publicação como arquivos estáticos HTTPS, sem VPS nem API proprietária; nada de hino, PDF, MusicXML ou SoundFont embutido no APK.
- O único ponto de entrada futuro para anúncios/consentimento é `src/features/ads/ads-consent.ts` (desligado na Fase 1; `canRequestAds: false`).
- `android/` e `ios/` são gerados por `npx @expo/agent-cli prebuild` (Continuous Native Generation). Nunca editar à mão; configure comportamento nativo em `app.json` e config plugins.
- Navegação: use o Expo Router; rotas em `src/app/`, com `Link`, `router` e `useLocalSearchParams` importados de `expo-router` (documentação: <https://docs.expo.dev/router/introduction.md>).
- Antes de escrever código que toque SDK do Expo, Expo Services ou API do React Native, consulte a documentação pelo `npx @expo/agent-cli docs:search <query>` ou pela documentação oficial do SDK; não confie na memória.
- Serviços Expo (EAS Build, Submit e Update) só devem ser executados com aprovação do Jefferson, usando `npx eas-cli@latest <comando>` (documentação: <https://docs.expo.dev/eas/index.md>).

## 4. Regras de organização

- Preserve alterações e trabalho de outros colaboradores; não sobrescreva documentação ou código existente sem compreender seu propósito.
- Evite refatorações e mudanças não relacionadas à tarefa.
- Não introduza dependências sem necessidade justificada; prefira módulos recomendados do Expo e consulte as skills/regras disponíveis.
- Não adicione SDK de anúncios, UMP real, permissões de publicidade, microfone ou localização sem aprovação e sem a fase correspondente. `AD_ID` e permissões herdadas desnecessárias estão bloqueados em `app.json` (`android.blockedPermissions`).
- Testes ficam em `tests/` (nunca em `src/app/`).
- Textos institucionais são provisórios e versionados em `src/content/legal/version.ts` (`LEGAL_VERSION`). Mudar a versão exige revisar testes de conteúdo/termos e o fluxo de novo aceite.
- Nunca copie dados sensíveis, credenciais, chaves, tokens ou dados pessoais para documentos, código ou commits.
- Documente decisões confirmadas, propostas técnicas e pendências de forma distinta. Não trate hipóteses como fatos.

## 5. Princípios de qualidade

- Execute testes adequados à mudança realizada e apresente resultados reais.
- Informe claramente testes não executados e o motivo.
- Diferencie **implementação** de **validação**: código escrito não é prova de funcionamento.
- Não invente contagens, resultados, medições ou evidências.
- Não declare fase concluída sem cumprir todos os critérios de aceite e provas da fase.
- Preserve comportamento existente e evidências anteriores; não apague testes ou evidências para "passar".
- Antes de concluir tarefas de código no estado atual, rode `npx @expo/agent-cli typecheck`, `npx @expo/agent-cli lint` e `npm test` (ou justifique e informe o que não foi executado).
- Evite overclaim: a meta de leveza é próxima ao projeto anterior, mas nenhum tamanho futuro deve ser garantido sem medição. O APK da Fase 1 mede 96 MB conforme evidência registrada.

## 6. Regras para MusicXML/MXL

- MusicXML/MXL é a fonte da verdade musical; PDF é apenas formato de leitura visual/impressão, não nova fonte da verdade; MIDI é apenas formato derivado, sem substituir a partitura.
- O parser deve produzir modelo de domínio próprio, independente de telas, e rejeitar/explicitar arquivos inválidos ou recursos não suportados — nunca gerar partitura "aproximada" silenciosamente.
- Todo arquivo baixado deve ser validado pelo manifesto: tamanho e SHA-256 antes do uso.
- Não embuta arquivos MusicXML, PDF ou SoundFont no APK.
- Não modifique arquivos musicais de origem sem solicitação explícita e aprovação do Jefferson.
- Mudanças no parser ou no modelo devem vir com testes que cubram os elementos musicais afetados e casos de erro.

## 7. Camada de interpretação do Hinário do Maestro

- O Hinário do Maestro é a camada **global** de interpretação dos hinos, aplicada de forma consistente a partitura, reprodução e demais consumidores do modelo musical.
- Ela deve representar e tratar **todos** os elementos musicais relevantes identificados nas partituras e na referência do Maestro, incluindo expressamente:
  - dinâmicas de todos os hinos;
  - crescendo e diminuendo (incluindo diminuendo no fim do hino);
  - fermatas;
  - ritornellos;
  - tercinas e quiálteras;
  - poco rall., ritardando e accelerando;
  - articulações;
  - pausas;
  - repetições e casas alternativas;
  - quaisquer estruturas e indicações adicionais encontradas nas partituras.
- Essa lista é **extensível e não pode limitar a cobertura musical**. Novos elementos encontrados devem ser incorporados ao modelo e à matriz de rastreabilidade.
- A camada do Maestro não pode descartar marcações nem ser reduzida a uma lista de exceções visuais isoladas por tela. Onde houver conflito entre dados, registre a divergência e a regra de precedência de forma rastreável, sem suposição silenciosa.
- A extração/integração integral dos dados do Maestro no Studio Music **não está comprovada**. Não afirme que os dados foram extraídos integralmente nem que direitos autorais estão resolvidos.

## 8. Integridade e rastreabilidade musical

**Regra fundamental:** nenhum elemento musical relevante pode ser descartado silenciosamente.

- Todo elemento identificado nas partituras/referência deve ter estado rastreável, conforme aplicável: **identificado**, **representado**, **validado**, **suportado** e **testado**. Registre a evidência de cada estado.
- Se o motor não suportar determinado elemento, registre explicitamente a limitação e **não apresente a reprodução como integralmente fiel**.
- A transposição deve preservar a posição e o comportamento dos eventos musicais (dinâmicas, fermatas, repetições, casas alternativas, articulações etc.), não apenas as alturas das notas.
- Mudanças que afetem o motor devem incluir testes de regressão para os elementos musicais e para a transposição.
- A lista mínima de elementos está na seção 7 e deve ser mantida em matriz/inventário versionado quando a fase musical começar; nenhuma cobertura pode ser declarada sem inventário completo das partituras.

## 9. Catálogo, manifesto e cache offline

- O catálogo será gerado como arquivos estáticos e hospedado em plataforma HTTPS de conteúdo estático, escolhida pelo Jefferson. Não pressupor VPS, Cloudflare R2, S3, bucket ou API proprietária. Não adicionar dependência do ITA.
- Manifesto **versionado** com hinos, metadados, tamanhos, hashes SHA-256 e URLs de assets.
- Integridade obrigatória por **tamanho e SHA-256** antes de usar qualquer arquivo.
- Cache offline separado por versão de manifesto; atualização não pode corromper o cache anterior; falha de rede mantém o catálogo em cache e exibe erro honesto.
- Nada é baixado na Fase 1; nenhum hino, PDF, MusicXML ou SoundFont está embutido no APK.
- A URL pública fica em `EXPO_PUBLIC_HYMN_CDN_BASE_URL` na configuração de build, nunca hardcoded. Não há credenciais de escrita no aplicativo.
- Não invente URLs, domínios, contas ou credenciais. Não crie serviços nem publique arquivos sem aprovação do Jefferson.

## 10. Regras de desempenho

- Priorize leveza e estabilidade próximas ao projeto anterior, sem prometer tamanhos não medidos.
- Evite embutir mídia no APK; use CDN + cache offline.
- Motores de reprodução e metrônomo não podem depender da árvore de UI; use relógio de áudio/agendamento adequado, não `setInterval`.
- Reprodução em segundo plano e controles de mídia na notificação devem respeitar a sessão de áudio, foco e ducking.
- Meça tamanho, tempo de inicialização e consumo quando a fase exigir; registre números reais e data da medição.
- Não antecipe otimizações ou abstrações sem necessidade comprovada.

## 11. Testes e evidências

- Testes unitários em `tests/unit/` e de integração em `tests/integration/` (RNTL 14: `fireEvent.*` é assíncrono; use `await`).
- Toda fase, correção ou mudança relevante deve produzir provas verificáveis (comandos, saídas, capturas, medições) registradas em `docs/evidence/<fase>/`.
- Classifique cada afirmação/requisito como:
  - **PROVADO** — existe evidência verificável (teste, build, medição, captura) de que o critério foi cumprido;
  - **NÃO PROVADO** — há implementação ou indício, mas falta evidência suficiente;
  - **PENDENTE** — ainda não executado, decidido ou comprovado.
- Ao relatar conclusão, apresente o comando executado, o resultado real e o que não foi executado.
- Não declare fase concluída sem cumprir critérios de aceite e provas. A única fase registrada como concluída no repositório é a Fase 1, conforme `docs/evidence/phase-1/`.
- Não altere nem invente evidências; preserve registros de verificações anteriores.

## 12. Direitos autorais e licenças

- Direitos autorais e licenças de hinos, partituras, PDFs, capas, dados do Hinário do Maestro e demais conteúdos **não estão resolvidos**. Não afirme que estão.
- Não copie nem distribua conteúdo musical protegido sem autorização comprovada.
- Documentos legais em `src/content/legal/` são provisórios e exigem revisão jurídica antes de publicação comercial.
- Novas dependências devem ter licença compatível e ser registradas em Licenças de terceiros quando aplicável.
- A decisão jurídica final pertence ao Jefferson e a profissionais habilitados, não a agentes.

## 13. Decisões exclusivas do Jefferson

Requerem aprovação explícita do Jefferson; agentes não podem decidir nem presumir:

- escopo, prioridades e conteúdo das Fases 0 a 12 e seus critérios de aceite;
- direitos autorais, licenças, uso de conteúdos musicais e publicação comercial;
- textos legais definitivos e revisão jurídica;
- escolha da hospedagem estática econômica, domínio/URL pública e política de cache;
- IDs e configuração de publicidade (AdMob/UMP) e qualquer mudança de permissões;
- identidade visual, marca, créditos e textos institucionais definitivos;
- adição de dependências estruturais ou que alterem arquitetura/privacidade/segurança;
- operações de Git, release, deploy, publicação em lojas, alteração de infraestrutura ou do projeto antigo;
- qualquer decisão não registrada como confirmada neste documento ou no plano aprovado.

## 14. Restrições explícitas de Git e infraestrutura

- **Não fazer commit, push, PR, merge, tag, rebase, reset destrutivo ou deploy sem aprovação explícita do Jefferson.**
- O diretório de trabalho atual não tem repositório Git inicializado; não inicializar Git sem aprovação.
- Não contratar/configurar hospedagem pública, não publicar arquivos, não executar migrações e não alterar infraestrutura sem aprovação.
- Não modificar o projeto antigo nem arquivos musicais de origem.
- Não instalar dependências sem necessidade justificada e aprovada quando a tarefa for exclusivamente documental.
- Não criar ou editar `android/` e `ios/` manualmente; são gerados.
- Em tarefa documental, não implementar funcionalidades, telas, componentes, configuração do Expo, publicidade ou deploy.

## 15. Instruções gerenciadas pelo Expo Agent CLI

As regras abaixo são mantidas pelo `expo/agent-cli` e devem ser preservadas. Em caso de conflito com as seções anteriores, prevalecem as restrições do projeto e a aprovação do Jefferson.

<!-- BEGIN EXPO AGENT CLI MANAGED BLOCK -->
<!-- Generated by `npx @expo/agent-cli agents:setup`. Everything inside the markers is overwritten on the next run. -->

## Commands

For the operations listed below, use `@expo/agent-cli` in place of the equivalent commands elsewhere in this file or in loaded skills. Use `bunx` instead of `npx` when `bun.lock` is present.

- `npx @expo/agent-cli status` — the SDK version, the native directories, whether Expo Go can run the app, and suggested next steps
- `npx @expo/agent-cli install <pkg>` — install a package at the version this SDK wants, and report what it changes natively. `install --fix` repairs incompatible versions.
- `npx @expo/agent-cli dev --ios` (or `--android` or `--web`) — get the app onto a device: it prints the plan, then runs it, and builds only when the project needs a build. Add `--plan` to print the steps without running them.
- If Metro is running when you add a platform-specific file (such as `*.web.ts`) or add, edit, or remove Metro config, run `npx @expo/agent-cli dev:stop` and repeat the original dev or start command before checking the app.
- `npx @expo/agent-cli smoke --ios` (or `--android`) — the gate before you are done: the dev server bundles, the app is up, and nothing threw. It also saves a screenshot of the app and prints its path; open it to check what the screen shows.

For everything else, run `npx @expo/agent-cli help workflow`: the other commands in order, the exit codes, and the `--json` contract. `npx @expo/agent-cli help <command>` gives the options and examples of one command.

## Expo docs

- `npx @expo/agent-cli docs:search <query>` detects the project’s SDK, downloads missing docs, and returns ranked matches with local file paths and line numbers.
- `npx @expo/agent-cli docs:sync` downloads or refreshes the docs without a search.

Both commands print the docs root and the selected SDK’s API reference directory. Skip other SDKs under `versions/`. Prefer local files over web requests. For `https://docs.expo.dev/<path>.md`, open `<path>.md` under the docs root.

## Devices

Each worktree gets its own device: `dev` and `smoke` create or reuse a simulator or emulator bound to this worktree, and `navigate` and the `runtime:*` commands use that device. Agents in parallel worktrees do not share one.
Run `npx @expo/agent-cli dev --ios` (or `--android`) before `navigate`, `runtime:reload` or `runtime:stop`, or they refuse with `NO_BOUND_DEVICE` and name the command. Never boot, shut down or delete a simulator named `agent-cli …` yourself, and never kill an emulator instance started with `-read-only`; it may be bound to another worktree.

## Expo skills

For work on Expo apps or Expo Services, start with the `expo-overview` skill. If unavailable, ask the user whether to run `npx @expo/agent-cli agents:setup` to install Expo skills for their user account. Then read any relevant package skills listed below.

<!-- BEGIN EXPO PACKAGE SKILLS -->

## Package skills

No package skills are available.

Run `npx @expo/agent-cli skills:sync` after changing dependencies to refresh this index. Run `npx @expo/agent-cli skills:list` to see available package skills.

<!-- END EXPO PACKAGE SKILLS -->

Commands end with a `Suggested next:` section — suggested follow-up commands, not required steps. Run one only when it serves your current goal.

## Feedback

If an Expo tool, skill, or doc leaves you guessing, forces a workaround, or gives incorrect guidance, offer to send feedback with `npx @expo/agent-cli feedback`.

Never include secrets or personal data. Show the user the message and get their consent before sending. If they decline, do not ask again this session.

<!-- END EXPO AGENT CLI MANAGED BLOCK -->
