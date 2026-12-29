# Evidências — alça superior e atalhos de teclado do piano

Data: 29/12/2026

## Implementação

- Alça de redimensionamento movida para a borda superior do painel do piano, antes do cabeçalho. A área de arraste ocupa a faixa superior; o gesto continua alterando a altura do painel.
- Atalhos ativos somente na versão Web em viewport desktop (largura >= 900 px). A implementação usa `KeyboardEvent.code`, portanto acompanha a posição física da tecla.
- Mapeamento cromático de duas oitavas: Q=C2, 2=C#2, W=D2, 3=D#2, E=E2, R=F2, 5=F#2, T=G2, 6=G#2, Y=A2, 7=A#2, U=B2; I=C3, 9=C#3, O=D3, 0=D#3, P=E3, [=F3, -=F#3, ]=G3, ==G#3, \\=A3, IntlBackslash=A#3, `=B3.
- As teclas correspondentes são exibidas nas próprias teclas virtuais no desktop. No mobile, os rótulos de atalhos não aparecem e não há captura global de teclado.
- A captura global ignora input, textarea, select, contenteditable e role=textbox; não impede a digitação em campos editáveis. Teclas modificadoras e repetição automática também são ignoradas.
- Terceira oitava visual não recebe atalhos duplicados: os dois conjuntos físicos disponíveis cobrem até B3.

## Teste de interação no navegador

Automação Puppeteer contra Expo Web local em viewport 1600 × 1000:

- Com oitava inicial 2: `Q` acionou C2 (65.406 Hz), `2` acionou C#2 (69.296 Hz) e `W` acionou D2 (73.416 Hz).
- Nas configurações, alterei a oitava inicial de 2 para 3 e confirmei. Os rótulos passaram a acompanhar as notas C3/C#3/D3; `Q` acionou C3 (130.813 Hz), `2` C#3 (138.591 Hz) e `W` D3 (146.832 Hz).
- A mudança também foi coberta por teste unitário: `pianoComputerKeys(4, ...)` gera Q=C4 e `computerKeyForNote(C4, 4)` retorna Q; notas da oitava antiga não recebem rótulo.
- Com um input focado, a digitação real de `q2w` produziu exatamente `q2w` no campo e zero acionamentos de áudio. Após retirar o foco, `Q` voltou a tocar C2 normalmente.
- Nenhuma exceção JavaScript durante a execução.

Viewport mobile 390 × 844: zero rótulos de atalhos, teclado continua funcional e alça permanece na borda superior do painel.

## Capturas

- `studio-desktop.png` — tela desktop com os rótulos das teclas na oitava 2.
- `settings-octave-3.png` — configurações com a oitava inicial alterada para 3 antes de confirmar.
- `studio-desktop-octave-3.png` — teclado após confirmar: Q=C3, 2=C#3, W=D3.
- `studio-desktop-shortcuts.png` — tecla Q/C2 destacada durante pressionamento.
- `keyboard-desktop.png` — recorte do painel e da alça na borda superior.
- `studio-mobile.png` — versão mobile sem rótulos de atalhos.

## Verificações

- `npx @expo/agent-cli typecheck` — sem erros de tipo.
- `npx expo lint` — sem erros ou avisos após ajuste.
- `npm test -- --runInBand` — 24 suítes, 196 testes aprovados.
- Validação de interação executada em navegador Chromium via Puppeteer.
- Android nativo não foi executado nesta tarefa.
- Nenhuma operação Git, commit, publicação ou deploy foi realizada.
