# Configurações do Estúdio — evidências

## Implementação

A proposta do arquivo `studio-music-configuracoes.html` foi reimplementada como interface React Native. Nenhum HTML/CSS do protótipo foi incorporado ao app.

- Janela modal contida, com limite de largura/altura, abas Exibição / Som / Teclado e rodapé fixo com Cancelar e Confirmar.
- Em desktop, prévia do Estúdio em coluna lateral; em telas compactas, prévia acima do conteúdo da aba. Conteúdo das abas rola sem empurrar o rodapé para fora da janela.
- Exibição: Partitura em cima ou Lado a lado (esta última respeita o limite atual de tela larga), altura/largura do teclado, Uma/Duas páginas e zoom.
- Som: seis timbres existentes (piano padrão, flauta, violino, violoncelo, trompete e órgão eletrônico), andamento 30–240 BPM, transposição de -12 a +12 semitons e preferência de repetição.
- Teclado: oitava inicial, extensão de 1/2/3 oitavas (respeitando a limitação de tela compacta), prévia de teclas brancas/pretas e nomes das notas.
- O estado de edição é rascunho. Selecionar timbre não muda o áudio nem grava a preferência antes de Confirmar. Cancelar/fechar descarta o rascunho.
- Preferências de layout, altura, páginas, zoom, oitava, extensão, BPM, transposição e repetição ficam em `@studio-music/studio-layout/v2`; instrumento permanece no armazenamento já existente `@studio-music/audio/instrument/v1`. A sanitização migra os campos novos sem apagar as preferências anteriores e limita valores fora da faixa.
- Componentes e estilos usam React Native, `AppPressable`, `AppText` e tokens/paleta do tema. A antiga configuração monolítica foi substituída; popups não relacionados continuam preservados.

## Capturas — Web / Chromium

Doze capturas reais, uma por aba, tema e formato de tela:

| Tela | Claro | Escuro |
| --- | --- | --- |
| Desktop · Exibição | `desktop-light-display.png` | `desktop-dark-display.png` |
| Desktop · Som | `desktop-light-sound.png` | `desktop-dark-sound.png` |
| Desktop · Teclado | `desktop-light-keyboard.png` | `desktop-dark-keyboard.png` |
| Mobile 390×844 · Exibição | `mobile-light-display.png` | `mobile-dark-display.png` |
| Mobile 390×844 · Som | `mobile-light-sound.png` | `mobile-dark-sound.png` |
| Mobile 390×844 · Teclado | `mobile-light-keyboard.png` | `mobile-dark-keyboard.png` |

Todas as seis combinações de dispositivo/tema abriram sem exceções JavaScript. O modal desktop permanece centrado e limitado (940 px máx.); no mobile, permanece dentro do viewport com rolagem interna e ações sempre visíveis.

## Fluxos funcionais

- Selecionar Órgão eletrônico e cancelar: nenhuma preferência de instrumento é gravada.
- Alterar disposição para Lado a lado, largura, páginas Duas, zoom, órgão, BPM 62, transposição +2, repetição, oitava 3, extensão 3 e ocultar nomes; confirmar: todos os valores foram gravados.
- Recarregar a tela: instrumento e todas as preferências voltaram com os mesmos valores; o teclado atualizou a oitava/atalhos e a disposição lateral foi aplicada.
- Console do navegador: zero exceções durante as quatro combinações de tema/dispositivo e o fluxo de persistência.

## Testes e build

- `npx @expo/agent-cli typecheck` — sem erros de tipos.
- `npx expo lint` — sem erros ou avisos.
- `npx jest --runInBand` — 25 suítes / 202 testes aprovados.
- `npx expo export --platform web` — exportação concluída.
- Testes novos: `tests/unit/studio-settings-popup.test.tsx` e cobertura de migração/sanitização em `tests/unit/studio-layout-preferences.test.ts`; integração existente atualizada para o novo popup.

## Limitações explícitas

- A opção Repetir é armazenada e refletida no estado de estudo, mas a repetição automática ao fim da timeline ainda não está implementada pelo motor de reprodução; a interface informa essa limitação em vez de prometer comportamento inexistente.
- A seleção de vozes continua disponível apenas após carregar uma partitura, conforme o fluxo já existente; o popup informa essa disponibilidade.
- A disposição Lado a lado só é habilitada em telas largas (paisagem e largura mínima de 1200 px), conforme a regra atual do Estúdio.
- Android nativo não foi validado nesta tarefa. Export Web e Chromium não substituem smoke em aparelho.
- Nenhum commit, push ou deploy foi realizado.
