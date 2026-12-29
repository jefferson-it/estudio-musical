# Evidências — Configurações e temas

## PROVADO

- Configurações com exatamente 7 temas prontos (Clássico, Dourado, ITA, Oceano, Violeta, Bosque e Rosé), sem editor de cores hexadecimal.
- Seção de temas recolhível e fechada por padrão, mostrando apenas o tema aplicado; ao expandir, mantém seleção pendente, prévia e confirmação explícita; restauração ao padrão.
- Persistência local e sanitização de valores legados.
- Contraste AA automatizado nos pares de texto, links, sucesso, erro, ações, teclado e pauta das paletas testadas.
- Tema Dourado: teclas pretas douradas (#D4A72C); teclas brancas preservadas.
- Tema ITA: verde exato #279B75 e âmbar exato #FFB51B.
- Tipografia 100/125/150%, alto contraste e reduzir animações preservados.
- Typecheck: exit 0.
- ESLint global: exit 0, com 3 warnings já existentes em src/features/metronome/metronome-audio-port.ts. ESLint direcionado aos arquivos desta frente: exit 0.
- Testes direcionados: 25/25 unitários (settings, teclado e partitura) e 1/1 integração de seleção/persistência de tema.
- Capturas Web anteriores: 20 PNGs; precisam ser regeneradas para refletir a remoção do editor de cores.

## NÃO PROVADO

- Suíte completa: 143 testes passaram e 2 falharam (145 no total). Falhas observadas fora desta frente:
  1. navegação do Estúdio esperava voltar a /, mas a tela ficou em /library;
  2. teste do Afinador compara 195.9977 Hz com 196 Hz usando precisão excessiva.
- Runtime nativo Android. npx @expo/agent-cli smoke --android compilou o bundle, mas falhou em boot-device ao tentar iniciar outro emulador enquanto emulator-5554 já estava ativo. Não houve validação de runtime nem captura nativa.

## PENDENTE

- A tela src/screens/studio.tsx não foi editada, conforme a restrição explícita. Ela ainda contém cores diretas para contêiner/papel da partitura. Os componentes de teclado, pauta e popups já leem tokens, mas o fundo e o contêiner da tela Estúdio não acompanham integralmente todos os temas. Para completar a cobertura visual, é necessária autorização para alterar somente essas referências de cor na tela, sem mexer no layout nem nas frentes dos outros agentes.
- Conferência visual nativa de cada tema em Home e Configurações após resolver o conflito do emulador.

## Integridade do trabalho

- Conta Remote Desktop Commander: Des.
- Diretório não possui Git inicializado; Git não foi inicializado.
- Nenhum commit, push ou publicação realizado.
- Nenhuma edição manual em android/ ou ios/.
- Metrônomo e afinador não foram alterados.

## Complemento — seção recolhível de temas

- A seção inicia fechada e exibe o nome do tema atualmente aplicado.
- Ao tocar no cabeçalho, expande os sete temas prontos e mantém prévia, seleção pendente e confirmação.
- Após aplicar um tema, o resumo recolhido passa a exibir o novo tema.
- Integração direcionada: 1/1 aprovada.
- Typecheck: exit 0.
- ESLint direcionado: exit 0, com 1 warning de require() em teste de integração.
