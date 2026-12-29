# Arquitetura — Fase 1 e preparação das próximas fases

## Camadas

```
src/app (rotas finas) → src/screens (composição) → src/components (UI)
                         ↓
                   src/features (estado e regras)
                         ↓
                   src/theme / src/content / src/utils
```

- Rotas em `src/app/` apenas delegam para telas; nenhum estado ou estilo pesado vive nelas.
- `AppThemeProvider` hidrata preferências do AsyncStorage em `@studio-music/settings/v1`, sanitiza cada campo e serializa gravações em fila.
- `TermsProvider` hidrata o aceite de `@studio-music/terms-acceptance/v1`. A janela só grava no aceite explícito; fechar/recusar apenas dispensam a janela naquela sessão.
- O layout raiz aguarda fontes + hidratação dos dois contextos antes de esconder a splash e montar o `Stack`.

## Decisões de interface

- Tema por tokens semânticos (`paletteFor`), com paletas clara, escura e duas de alto contraste.
- Cartões coloridos com os mesmos pares de cor em claro/escuro; alto contraste usa paleta própria.
- Escala de texto 1 / 1.15 / 1.3 aplicada a todas as variantes via `scaledTextStyle`.
- Reduzir animações desliga a animação de navegação, da janela de termos e dos deslocamentos de toque.
- Telas de Estúdio, Metrônomo e Afinador não exibem nenhum controle desativado fingindo funcionar.

## Preparação futura (sem implementação nesta fase)

### Motor de reprodução

`src/features/playback/` será um módulo independente de React, Expo Router e telas: recebe o modelo MusicXML/MXL, seleção de vozes/instrumentos/oitavas e uma porta de áudio; expõe comandos e um estado observável. A tela de Estúdio apenas envia comandos e observa o estado.

### MusicXML / MXL e PDF

MusicXML/MXL é a fonte da verdade dos hinos. O parser produzirá um modelo de domínio próprio, consumido por partitura, reprodução e metrônomo. PDF será apenas formato de saída/impressão.

### Catálogo em CDN

O catálogo virá de uma CDN externa (Cloudflare R2) com manifesto versionado, verificação de integridade e cache offline. Nada é baixado e nenhum hino, PDF ou SoundFont está embutido no APK nesta fase. URLs e credenciais ficam em configuração de build.

### Anúncios e consentimento

Nenhum SDK de anúncios ou de consentimento está instalado. `src/features/ads/ads-consent.ts` define a interface futura (AdMob + UMP) e o estado desligado (`canRequestAds: false`). O passo a passo de integração está em `src/features/ads/README.md`. A Política de Cookies já descreve o uso futuro e a revogação; `com.google.android.gms.permission.AD_ID` está bloqueado via `app.json`.

### Afinador

Nenhuma permissão de microfone é declarada nesta fase. Quando existir, o microfone só será pedido ao ativar o afinador.
