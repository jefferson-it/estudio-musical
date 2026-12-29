# Evidências — correção da partitura e layout do Estúdio

Data: 29/12/2026

## Alterações

- A posição vertical passou a depender exclusivamente de letra e oitava. Acidentes (#, b, natural e duplos) são símbolos gráficos próprios e não deslocam a nota na pauta.
- Cabeças de notas proporcionais ao espaçamento da pauta; hastes com orientação conforme a posição em relação à linha central e comprimento proporcional; sem haste para semibreves; cabeças vazadas para mínimas.
- Linhas suplementares acima e abaixo da pauta; margem horizontal interna e largura mínima por compasso para evitar colisão de cabeças em telas estreitas.
- A amostra passou a ser uma melodia de clave de sol explicitamente declarada. Foi removida a parte de baixo que era desenhada indevidamente na mesma clave de sol.
- O Estúdio sem shell deixa de herdar o limite de largura do conteúdo institucional, usando a área útil inteira. Altura padrão do teclado aumentada para 220 px.
- Janela de configurações com corpo rolável e rodapé de confirmação preservado no limite vertical da janela.

## Evidências visuais

- `studio-desktop.png` — 1600 × 1000, exemplo carregado.
- `studio-mobile.png` — 390 × 844, exemplo carregado; sem overflow horizontal da página.
- `studio-settings-desktop.png` — confirmação visível no desktop.
- `studio-settings-mobile.png` — confirmação visível no mobile.

Capturas feitas em navegador headless contra o servidor Expo Web local. As duas resoluções carregaram a partitura e 8 cabeças de notas; sem exceções JavaScript de página.

## Verificações

- `npx @expo/agent-cli typecheck` — passou, sem erros de tipo.
- `npx expo lint` — passou.
- `npx jest tests/unit/music-staff.test.ts --runInBand` — 12 testes passaram, incluindo posições de E4, C4 suplementar, B4 e F5.
- `npm test -- --runInBand` — 23 suítes / 190 testes passaram na execução final.
- `npx expo export --platform web` — passou; bundle web exportado.

## Limites

- Capturas e exportação são da plataforma Web. Não havia dispositivo/emulador Android vinculado ao worktree; validação nativa Android não foi executada.
- Não foram alterados arquivos MusicXML de origem; somente a fixture sintética embutida na tela de demonstração.
- Nenhuma operação Git, commit, publicação ou deploy foi realizada.
