# Estúdio Musical — GuaraTech

Aplicativo de estudo de hinos para todos os instrumentos, em construção com **React Native**, **Expo** (Development Build / Dev Client) e **TypeScript**, com **Android como plataforma prioritária** e arquitetura multiplataforma.

- Marca: **GuaraTech**
- Application ID: `com.studiomusic.guaratech`
- Versão atual do projeto: `0.1.0`
- Site institucional: <https://jefferson.app.br/>
- Créditos: **Leo** (dono do projeto original), **Otavio Andre Campos** (auxiliar) e **Jefferson** (desenvolvedor).
- Projeto não oficial da GuaraTech, sem vínculo institucional com a CCB.

> A Fase 1 está concluída e evidenciada. A entrega atual do Estúdio tem implementação parcial e validação limitada à análise estática, compilação web e respostas HTTP locais. O [relatório por fatia](docs/evidence/phase-2/studio-delivery.md) indica o que depende de avaliação do Jefferson, autorização de conteúdo ou implementação adicional.

## Sumário

- [O que é o Estúdio Musical](#o-que-é-o-studio-music)
- [Problema que resolve](#problema-que-resolve)
- [Objetivos](#objetivos)
- [Identidade, documentos institucionais e créditos](#identidade-documentos-institucionais-e-créditos)
- [Tecnologias escolhidas](#tecnologias-escolhidas)
- [Como o aplicativo será organizado](#como-o-aplicativo-será-organizado)
- [Funcionalidades planejadas](#funcionalidades-planejadas)
- [Arquitetura musical](#arquitetura-musical)
- [Catálogo e CDN](#catálogo-e-cdn)
- [Fases do projeto](#fases-do-projeto)
- [Estado atual](#estado-atual)
- [Pendências relevantes](#pendências-relevantes)
- [Comandos](#comandos)
- [Documentos](#documentos)

## O que é o Estúdio Musical

O Estúdio Musical é um aplicativo para estudo de hinos em todos os instrumentos, com:

- Home vertical organizada em quatro cartões-botão: **Estúdio**, **Metrônomo**, **Afinador** e **Configurações**.
- Partituras dos hinos em **MusicXML/MXL** como fonte musical estruturada e **PDF** como formato de leitura visual.
- Camada global de interpretação do **Hinário do Maestro**, que define como a música escrita é interpretada na reprodução.
- Catálogo estático HTTPS com hospedagem planejada no servidor do Ita, manifesto versionado, integridade e cache offline.
- Reprodução em segundo plano com controles de mídia na notificação.
- Documentos institucionais: Termos de Uso, Política de Privacidade, Política de Cookies, Sobre e créditos e Licenças de terceiros.

O projeto **não se reduz a um player de MIDI**: o planejamento cobre partitura, interpretação musical, transposição, estudo e distribuição do catálogo.

## Problema que resolve

Estudantes e músicos de hinos precisam de uma forma confiável de consultar a partitura, ouvir a música com as indicações expressivas corretas e estudar em qualquer instrumento, inclusive offline. Muitas soluções reduzem a música a notas MIDI ou descartam dinâmicas, fermatas, repetições e outras marcações essenciais.

O Estúdio Musical propõe centralizar o estudo em torno de uma fonte musical estruturada (MusicXML/MXL), de uma interpretação musical completa e rastreável (Hinário do Maestro) e de um catálogo leve, versionado e verificável.

## Objetivos

- Oferecer estudo de hinos para todos os instrumentos, com Home vertical simples (**Estúdio**, **Metrônomo**, **Afinador**, **Configurações**).
- Usar MusicXML/MXL como fonte da verdade musical e PDF como leitura visual, sem substituir um pelo outro.
- Preservar a interpretação do Hinário do Maestro como camada global, sem descarte silencioso de elementos musicais relevantes.
- Distribuir catálogo e mídia por CDN externa, com manifesto versionado, integridade por tamanho e SHA-256 e cache offline.
- Oferecer reprodução em segundo plano com controles de mídia na notificação, com foco em leveza e estabilidade.
- Manter conformidade documental e de privacidade, considerando publicidade futura (AdMob/UMP) apenas com consentimento.
- Manter identidade própria (GuaraTech), créditos a Leo e Otavio Andre Campos e link institucional para <https://jefferson.app.br/>.

## Identidade, documentos institucionais e créditos

- **Termos de Uso** com aceite explícito e versionado no primeiro uso; fechar ou recusar não registra aceite; nova versão exige novo aceite. A versão vigente dos documentos é `2026.2`.
- **Política de Privacidade** e **Política de Cookies** descrevem o armazenamento local, o uso do microfone no afinador e a ausência de anúncios e analytics próprios nesta versão. Uma integração futura de publicidade exigirá atualização desses documentos e dos controles de consentimento.
- **Sobre e créditos** com referência a **Leo** (dono do projeto original) e **Otavio Andre Campos**.
- **Licenças de terceiros**.
- **Link institucional** para <https://jefferson.app.br/> no rodapé da Home.

Os documentos institucionais vigentes ficam em `src/content/legal/` e devem ser atualizados sempre que houver mudança material nos recursos ou nas práticas descritas.

## Tecnologias escolhidas

Decisões confirmadas:

- **React Native** com **Expo** (SDK 58 no estado atual do repositório), **Expo Development Build / Dev Client**, **Expo Router** e **TypeScript**.
- **Android como plataforma prioritária**, com arquitetura multiplataforma.
- **Application ID:** `com.studiomusic.guaratech`.
- **MusicXML/MXL** como fonte musical estruturada.
- **PDF** como formato de leitura visual.
- **Hinário do Maestro** como camada global de interpretação.
- **Hospedagem estática HTTPS** independente de provedor; não exige VPS, banco de dados, bucket S3 ou API proprietária.
- **Manifesto versionado**, integridade por **tamanho e SHA-256** e **cache offline**.
- **Reprodução em segundo plano** e **controles de mídia na notificação**.

Estado atual do repositório: Expo SDK 58, React Native 0.88, React 19, Expo Router 58, TypeScript 6, AsyncStorage, `expo-audio`, `expo-document-picker`, `expo-file-system`, `lucide-react-native`, `react-native-svg`, fontes Fraunces e Manrope (`@expo-google-fonts`). Testes com Jest + `jest-expo` + Testing Library (RNTL 14).

O Estúdio inclui leitura MusicXML/MXL, partitura vetorial, reprodução em primeiro plano, teclado, metrônomo e afinador. O teclado combina amostras CC0 e timbres de síntese própria. A integração do catálogo suporta conteúdo autorizado sob demanda. A navegação e a rasterização de páginas PDF no dispositivo precisam de um novo build nativo com o módulo local `StudioPdf`.

## Como o aplicativo será organizado

Estrutura atual do repositório:

```
src/app/                  rotas finas do Expo Router (apenas arquivos de rota)
src/screens/              telas: home, studio, metronome, tuner, settings
src/components/           componentes reutilizáveis de interface
src/features/settings/    preferências, tema e persistência
src/features/terms/       política, armazenamento e contexto do aceite
src/features/ads/         adaptador de consentimento (desligado na Fase 1)
src/features/<módulo>/    README de preparação: playback, audio, midi, musicxml, pdf, catalog, metronome, tuner
src/content/legal/        documentos institucionais vigentes e versionados
src/theme/                tokens, tipografia e tema de navegação
src/constants/            identidade do app
src/utils/                utilidades (link externo)
tests/unit/               testes unitários
tests/integration/        testes de fluxo com o app real via renderRouter
assets/                   ícone, splash, favicon e fontes SVG de origem
scripts/                  geração dos assets de marca
docs/                     arquitetura e evidências
android/                  gerado por `expo prebuild` (não editar à mão, não versionado)
```

Camadas planejadas: `src/app` (rotas finas) → `src/screens` (composição) → `src/components` (UI), com regras e estado em `src/features` e apoio em `src/theme`, `src/content` e `src/utils`. Detalhes em [`docs/architecture/phase-1.md`](docs/architecture/phase-1.md).

## Funcionalidades planejadas

- **Home vertical** com **Estúdio**, **Metrônomo**, **Afinador** e **Configurações**.
- **Estúdio:** seleção de hinos e instrumentos, partitura (MusicXML/MXL e PDF), transposição, seleção de vozes/oitavas e reprodução com interpretação do Hinário do Maestro.
- **Metrônomo:** BPM, fórmula de compasso, acentuação e subdivisões, com motor de tempo independente da tela.
- **Afinador:** detecção de frequência fundamental e desvio em cents, com referência de afinação configurável e permissão de microfone solicitada apenas ao ativar o recurso.
- **Configurações:** temas Clássico (claro/escuro/sistema), Dourado, ITA, Oceano, Violeta, Bosque e Rosé com prévia e confirmação; tamanho de texto, alto contraste, redução de animações, documentos institucionais, aceite de termos, privacidade e anúncios (quando houver SDK).
- **Documentos institucionais** e **Termos de Uso** com aceite no primeiro uso.
- **Publicidade futura** (AdMob/UMP) somente com consentimento; na Fase 1 não há SDK de anúncios e `AD_ID` está bloqueado no manifesto Android.
- **Reprodução em segundo plano** com notificação de mídia e controles remotos.
- **Catálogo sincronizado por CDN**, com manifesto versionado, verificação de integridade e cache offline.
- **Créditos** a Leo e Otavio Andre Campos e **link institucional** <https://jefferson.app.br/>.

A Fase 1 cobre a fundação (Home, preferências, Termos e documentos institucionais). A Fase 2 avançou parcialmente no núcleo musical e na tela Estúdio; consulte a matriz de evidências antes de considerar qualquer recurso concluído.

## Arquitetura musical

- **MusicXML/MXL** é a fonte da verdade dos hinos: notas, vozes, letras, compassos, dinâmicas, articulações e estrutura de repetição. O parser deve produzir um modelo de domínio próprio, sem tipos de tela, consumido por partitura, reprodução e metrônomo.
- **PDF** é o formato de leitura visual/impressão, derivado da mesma fonte musical; não é uma nova fonte da verdade nem substitui MusicXML/MXL.
- **Hinário do Maestro** é a camada global de interpretação: define posição e comportamento das marcações musicais sobre a partitura e a reprodução. Não deve ser tratada como simples capa visual nem como lista de exceções isoladas por tela.
- **Cobertura musical completa e extensível:** dinâmicas de todos os hinos, crescendo, diminuendo, diminuendo no fim do hino, fermatas, ritornellos, tercinas, quiálteras, poco rall., ritardando, accelerando, articulações, pausas, repetições, casas alternativas e estruturas/indicações adicionais encontradas nas partituras. A lista não limita a cobertura.
- **Sem descarte silencioso:** nenhum elemento musical relevante pode ser ignorado sem registro. Todo elemento identificado deve ter estado rastreável — identificado, representado, validado, suportado e testado, conforme aplicável.
- **Limitações explícitas:** se o motor não suportar um elemento, deve registrar a limitação e não apresentar a reprodução como integralmente fiel.
- **Transposição:** deve preservar a posição e o comportamento dos eventos musicais (dinâmicas, fermatas, repetições, casas, articulações etc.).
- **Dados do Maestro:** a extração/integração integral dos dados do Hinário do Maestro no Estúdio Musical **não está concluída nem comprovada** neste repositório. O projeto anterior serve apenas como referência e não deve ser alterado.

## Catálogo e CDN

- Jefferson definiu o servidor do Ita para a distribuição. O catálogo e a Web são artefatos estáticos servidos pelo Docker Compose, com publicação pendente.
- O catálogo tem manifesto versionado e cache offline. A integridade dos assets é verificada por tamanho e SHA-256 calculado em blocos.
- O publisher gera `.catalog-dist/` com a versão ativa e preserva os arquivos de versões anteriores. O estado local é **em preparação** enquanto faltarem assets autorizados.
- A CDN local usa `127.0.0.1:5090`. A Web usa `127.0.0.1:5091` em desenvolvimento e no perfil `production`.
- A URL pública de CDN entra na compilação via `EXPO_PUBLIC_HYMN_CDN_BASE_URL`. Domínios, proxy HTTPS, CORS e autorização de publicação são definidos na entrega ao Ita.

## Fases do projeto

O plano aprovado organiza o projeto em **Fases 0 a 12**, cada uma com escopo, critérios de aceite e provas. A classificação de evidências usa **PROVADO**, **NÃO PROVADO** e **PENDENTE**.

| Fase | Situação registrada no repositório |
| --- | --- |
| Fase 0 | Não detalhada em documento versionado neste repositório; consultar o plano aprovado do Jefferson. |
| Fase 1 — Fundação | Implementada em código, com testes, export web e APK Android de release registrados em `docs/evidence/phase-1/`. |
| Fase 2 — Núcleo musical / Estúdio | Parcialmente implementada; critérios completos e provas visuais ainda pendentes. Ver `docs/evidence/phase-2/verificacao.txt`. |
| Fases 3 a 12 | Não iniciadas. Escopo, critérios de aceite e provas previstos no plano aprovado; ainda não transcritos para o repositório. |

> As fases seguintes não devem ser iniciadas nem ter escopo inferido sem que seus critérios de aceite e provas estejam registrados e aprovados. Consulte também `AGENTS.md`.

## Estado atual

**Implementado e evidenciado na Fase 1** (ver [`docs/evidence/phase-1/verificacao.txt`](docs/evidence/phase-1/verificacao.txt)):

- Home vertical com Estúdio, Metrônomo, Afinador e Configurações; telas de recurso com estado vazio honesto e sem controles falsos.
- Temas Clássico, Dourado, ITA, Oceano, Violeta, Bosque e Rosé (com prévia, confirmação e persistência local), tamanho de texto 100/125/150%, alto contraste e redução de animações.
- Termos de Uso no primeiro uso com aceite explícito e versionado; fechar ou recusar não grava aceite.
- Cinco telas institucionais versionadas (Termos, Privacidade, Cookies, Sobre e créditos, Licenças de terceiros).
- Política de Cookies preparada para anúncios futuros, sem SDK de anúncios e com `AD_ID` e permissões herdadas desnecessárias bloqueados em `app.json`.
- Rodapé na Home com Termos de Uso, link para <https://jefferson.app.br/> e créditos.
- Pastas preparadas (sem implementação) para playback, áudio, MIDI, MusicXML, PDF, catálogo, metrônomo, afinador e consentimento de anúncios.

Evidências registradas em 28/12/2026: `typecheck`, `lint`, 5 suítes/51 testes Jest, export web e APK Android de release (96 MB / 100.216.592 bytes, SHA-256 registrado na evidência).

**Fase 2 — pendente ou parcial:** validação do MXL DEFLATE e do leitor PDF em Android/iOS, conferência musical dos hinos, conteúdo autorizado da CDN, operação offline em aparelho, SoundFonts completos, MIDI e reprodução em segundo plano com controles de mídia.

## Pendências relevantes

- **Direitos autorais e licenças** dos hinos, partituras, PDFs, capas, dados do Hinário do Maestro e demais conteúdos: **não resolvidos**; revisão jurídica pendente.
- **Identificação jurídica e canal de privacidade**: completar os dados formais do responsável pelo tratamento e confirmar o canal oficial para solicitações LGPD antes da distribuição comercial.
- **Extração/integração integral dos dados do Hinário do Maestro** no Estúdio Musical: não comprovada neste repositório.
- **Hospedagem pública estática no Ita**: domínios, proxy HTTPS e liberação do conteúdo pendentes.
- **Escopo detalhado e critérios de aceite das Fases 0 e 3 a 12**: devem ser registrados a partir do plano aprovado antes de executar cada fase. A Fase 2 permanece parcialmente implementada e não concluída.
- **Cobertura musical completa**: inventário e matriz de rastreabilidade dos elementos das partituras ainda não produzidos.
- **Publicidade futura**: IDs, SDK e configuração AdMob/UMP pendentes; integração somente após consentimento e revisão legal.
- **Meta de leveza**: próxima ao projeto anterior, sem garantia de tamanho ainda não medido para as fases futuras (o APK da Fase 1 mede 96 MB).
- **Decisões reservadas ao Jefferson** listadas em `AGENTS.md` (publicação, CDN, credenciais, jurídico, fases, dependências estruturais, Git e infraestrutura).

## Comandos

```bash
npm install                 # dependências
npm start                   # servidor de desenvolvimento (dev client)
npm run android             # compila e instala o dev client no Android
npm run typecheck           # tsc --noEmit
npm run lint                # expo lint
npm test                    # testes unitários e de integração
npm run export:web          # exporta a versão web para dist/
npm run prebuild:android    # gera android/ (não versionado)
npm run android:release     # gera o APK de release

# Docker — catálogo local e desenvolvimento Web
npm run catalog:build
npm run catalog:up
docker compose up --build -d studio-web

# Parar o desenvolvimento antes de liberar as mesmas portas ao perfil estático
docker compose stop studio-web
npm run catalog:down

# Docker — catálogo e build Web de produção, para uso local
EXPO_PUBLIC_HYMN_CDN_BASE_URL=http://127.0.0.1:5090 \
  docker compose --profile production up --build -d catalog-preview studio-web-prod
docker compose --profile production down
```

Em cada geração, use um novo `CATALOG_VERSION`. Abra a CDN em `http://127.0.0.1:5090/manifest.json` e a Web em `http://127.0.0.1:5091`. Consulte o [guia para o servidor do Ita](docs/architecture/ita-cdn-handoff.md) para a configuração de publicação.

Todos os comandos acima também estão disponíveis via `make` (`make help` lista os alvos):
`make install`, `make start`, `make android`, `make typecheck`, `make lint`, `make test`, `make test-web`, `make build-android`, etc.

Instalação de novos pacotes deve usar `npx @expo/agent-cli install <pacote>`.

## Documentos

- [`AGENTS.md`](AGENTS.md) — regras operacionais para agentes de IA e colaboradores.
- [`agent.md`](agent.md) — mapa enxuto do repositório.
- [Arquitetura e preparação das próximas fases](docs/architecture/phase-1.md)
- [Evidências da Fase 1](docs/evidence/phase-1/)

## Aviso

Os documentos em `src/content/legal/` estão consolidados como versão vigente `2026.2` e descrevem o funcionamento observado nesta versão do aplicativo. A identificação jurídica completa do responsável e o canal específico para solicitações LGPD ainda precisam ser formalizados antes da distribuição comercial. Os direitos autorais e as licenças dos conteúdos musicais permanecem sujeitos à autorização de cada titular; a publicação pública continua bloqueada até essa comprovação.
