# Configurações e temas

O módulo de preferências guarda themePreference, themeId, textSize, highContrast e reduceMotion no AsyncStorage local. A versão anterior das preferências é migrada pela sanitização: campos novos ausentes recebem o padrão sem apagar os ajustes existentes.

## Temas

- **Clássico:** claro, escuro ou seguindo o sistema.
- **Dourado:** teclas pretas do piano em dourado (#D4A72C), mantendo as teclas brancas.
- **ITA:** verde #279B75 e âmbar #FFB51B.
- **Oceano:** azul profundo e turquesa.
- **Violeta:** índigo e lavanda.
- **Bosque:** verde-musgo e folha.
- **Rosé:** vinho e rosa suave.

A escolha fica em estado de rascunho. A prévia acompanha as alterações e **Confirmar tema** só aparece quando há uma mudança pendente. O tema ativo não muda antes da confirmação. **Voltar ao padrão** prepara Clássico/Sistema para confirmação.

Alto contraste é uma camada independente de acessibilidade e prevalece sobre as cores do tema enquanto estiver ativo. O tamanho de texto continua em 100%, 125% e 150%; reduzir animações mantém seu armazenamento e comportamento anteriores.

## Contraste e tokens

src/theme/tokens.ts concentra as paletas e os tokens específicos de teclado e partitura. A suíte tests/unit/settings.test.ts verifica os pares de texto, sucesso, erro, links, ações, teclado e partitura para as paletas claro/escuro, alto contraste, todos os temas prontos.

Teclado virtual, pauta vetorial e separadores de popups consomem tokens do tema. As cores de contêiner e papel definidas diretamente em src/screens/studio.tsx permanecem fora deste escopo, conforme a instrução de não alterar a tela Estúdio; por isso, a integração visual do Estúdio ainda não é integral.

## Provas

- npx @expo/agent-cli typecheck
- npx expo lint
- npm test
- Capturas Web em docs/evidence/settings-themes/, com Home e Configurações em configurações visuais dos temas prontos (capturas anteriores precisam ser regeneradas após a remoção do editor).

O smoke Android compilou o bundle, mas não abriu o app: o CLI tentou iniciar outro emulador e falhou porque já havia uma instância em execução. A validação nativa Android fica pendente.
