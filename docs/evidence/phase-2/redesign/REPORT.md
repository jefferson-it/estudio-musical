# Redesign do Estúdio Musical — relatório de evidências

**Data:** 29/12/2026  
**Projeto:** `StudioMusic` · Expo SDK 58 · React Native + TypeScript  
**Referência:** `estudio-musical-prototipo-v2.html` enviado na conversa (172.620 bytes). A estrutura foi reimplementada em React Native; o HTML não foi incorporado ao app.

## PROVADO

- **Identidade e tokens:** uma identidade visual com modos claro, escuro e alto contraste. Estrutura e componentes usam tokens semânticos; os presets e a UI de tema personalizado foram removidos. Valores legados de tema são normalizados para a identidade única.
- **Home:** Estúdio em destaque; Metrônomo, Afinador e Hinários como atalhos; navegação adaptativa e rodapé com GuaraTech, créditos clicáveis e aviso de independência institucional da CCB.
- **Hinários:** rota própria `/hymnals`. A Home abre o leitor, não o Estúdio. A captura mostra o PDF demonstrativo dentro da página do Hinários; zoom, navegação, uma/duas páginas e seleção de PDF estão na UI web.
- **Estúdio:** a estante continua como popup interno do Estúdio. O botão Hinários não abre a estante. Partitura, teclado, ajuste por alça e Configurações permanecem no ambiente de trabalho. Playback usa símbolo Play/Pause com rótulo acessível.
- **Correções pontuais (29/12):** títulos de cartões em uma linha, sem quebra ou corte de texto, com redução automática de fonte e cartões em coluna abaixo de 440 px; largura da partitura medida pelo painel real; disposição empilhada/lateral escolhível e persistida; filtro de vozes visíveis persistido dentro da única janela de Configurações; teclas pretas centralizadas nas fronteiras das teclas brancas, com teste de regressão.
- **Metrônomo:** BPM e pulso protagonistas, compasso, acento, subdivisão e tap tempo; os controles se distribuem em duas áreas no desktop. O motor é criado uma vez pelo efeito da tela; o callback visual do pulso acompanha o tema sem recriar o motor.
- **Afinador:** nota em destaque, Hz, cents, medidor, correção acima/abaixo, referência Lá4 e estados visíveis de espera, solicitação, sinal fraco, afinado, permissão negada e erro. Mantidos os modos cromático, violão e violino já implementados.
- **Configurações:** categorias, seção Aparência recolhível por padrão, prévia, confirmação de alterações, tamanho de texto 100/125/150%, alto contraste e redução de animações.
- **Responsividade:** 36 medições em seis rotas — `/`, `/studio`, `/metronome`, `/tuner`, `/settings` e `/hymnals` — nas larguras 320, 390, 768, 980, 1280 e 1920 px. Zero overflow horizontal, zero ações principais fora da viewport e a página PDF presente nas seis larguras testadas.
- **Capturas:** 25 PNGs do redesign original; 7 PNGs de prova do Estúdio em retrato/paisagem, claro/escuro, disposição empilhada/lateral e fallback de paisagem móvel; 4 PNGs de cartões em 320/360/390/768 px. Nas 7 provas do Estúdio, a partitura está carregada, as 14 teclas brancas e 10 pretas estão visíveis, sem overflow vertical; console: zero erros. Nas 4 provas da Home, o título Metrônomo fica em uma linha, dentro do cartão, sem texto cortado.
- **Teclado e áudio:** teste unitário confirma que a tecla preta F♯ fica centralizada entre as brancas adjacentes; captura real de 6 s do monitor de saída PipeWire após pressionar C2, frequência calculada **65,406 Hz**, player carregado e em reprodução, PCM não silencioso (`mean -16,7 dB`, `peak -3,7 dB`). Arquivos: `../audio/keyboard-c2-loopback-proof.wav` e `../audio/keyboard-c2-loopback-proof.json`. Isso comprova emissão de sinal no output do navegador; não substitui teste auditivo em Android físico.
- **Testes:** `npm test -- --runInBand --silent` — **22/22 suítes, 178/178 testes, exit 0**.
- **Typecheck:** `npx @expo/agent-cli typecheck` — **no type errors, exit 0**.
- **Lint:** `npx expo lint` — **0 erros, 0 warnings, exit 0**.
- **Identidade de pacote:** `com.studiomusic.guaratech` preservado. Nenhuma dependência foi adicionada.
- **Identidade e créditos:** nome do app `Estúdio Musical`; Leo — dono do projeto original; Otavio Andre Campos — auxiliar; Jefferson — desenvolvedor; GuaraTech — marca do projeto.

### Arquivos de evidência

Pasta: `docs/evidence/phase-2/redesign/`

- `redesign-home-*.png`
- `redesign-studio-*.png`
- `redesign-metronome-*.png`
- `redesign-tuner-*.png`
- `redesign-settings-*.png`
- `redesign-studio-shelf-popup-desktop-light.png`
- `redesign-hymnals-*-pdf.png`
- `capture-report.json`
- `responsive-report.json`
- `../screenshots/studio-proof-*.png`
- `../screenshots/layout-final-measurements.json`
- `../screenshots/home-card-title-*.png`
- `../screenshots/home-card-title-measurements.json`
- `../audio/keyboard-c2-loopback-proof.wav`
- `../audio/keyboard-c2-loopback-proof.json`

## NÃO PROVADO

- Confirmação auditiva humana em alto-falantes/fones e teste de áudio em Android físico. A captura de loopback comprova sinal digital não silencioso no output do navegador, mas não valida percepção humana nem a rota de áudio nativa Android.
- Multitoque simultâneo e latência tátil em aparelho Android físico.
- Estados de sinal realmente afinado e sinal fraco com instrumentos físicos; a tela e os estados estão implementados, mas não foram validados com uma fonte acústica controlada.
- Navegação dupla página e contagem de páginas em um PDF real de várias páginas; o documento de demonstração usado nas capturas tem uma única página.

## PENDENTE

- **PDF dentro da estante do Estúdio:** o PDF de demonstração abre na área web via visualizador do navegador; o slideshow próprio de uma/duas páginas não está integrado ao PDF da estante. No Android/iOS, a abertura delega ao preview do sistema. Não foi incluída dependência PDF nativa porque isso exigiria aprovação.
- **Catálogo online de hinários:** CDN e acervo autorizado continuam sem configuração; a captura usa apenas o PDF sintético de demonstração.
- Smoke test nativo completo de áudio/toque em dispositivo Android físico (nenhum dispositivo Android/ADB estava conectado durante esta sessão).

## Operações de release

Nenhum commit, push, PR, merge ou deploy foi executado.
