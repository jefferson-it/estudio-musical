# Auditoria do áudio do teclado — 29/12/2026

## Observação do código

- Em [`src/components/studio/virtual-keyboard.tsx`](../../src/components/studio/virtual-keyboard.tsx#L56), teclas brancas chamam `onNotePress` no `onPressIn` (linhas 62–63); as pretas fazem o mesmo (linhas 85–92).
- Em [`src/screens/studio.tsx`](../../src/screens/studio.tsx#L151), no desktop, `keydown` mapeia a tecla e chama `audioPort.noteOn` (linhas 153–163); `keyup` libera a voz guardada para aquele código de tecla (linhas 164–168). Para o teclado visual, o painel encaminha pressionamento e soltura para `noteOn/noteOff` (linhas 385–387).
- [`src/features/audio/audio-port.ts`](../../src/features/audio/audio-port.ts#L187) implementa rampas de volume em passos temporizados de 10 ms (linhas 187–205). `noteOn` escolhe um slot livre da zona, tenta não roubar voz ativa, configura playback rate e chama `play()` (linhas 208–250). `noteOff` reduz o volume por 180 ms no padrão, ou pelo envelope configurado, e depois pausa e reposiciona o player (linhas 253–266). O pool começa com 24 players e pode crescer até 48 (linhas 22–23).
- [`src/features/audio/instrument-catalog.ts`](../../src/features/audio/instrument-catalog.ts#L15) associa as amostras aos seis instrumentos: piano (2 zonas), flauta (2), violino (1), violoncelo (1), trompete (1) e órgão (6). A seleção da amostra e o playback rate são comportamento documentado no código, não prova de qualidade sonora.
- [`assets/audio/instruments/README.md`](../../assets/audio/instruments/README.md#L1) documenta a proveniência e as licenças declaradas para as amostras que já estão no workspace. Esta auditoria não verificou essas licenças em fontes externas.

## Inspeção do projeto antigo

O projeto antigo em `/home/jefferson/Desktop/projetos/app-estudio-1.2.20` contém interface para importar SF2/SF3 e referências a um SoundFont necessário à renderização/exportação. A busca de arquivos locais de áudio/SoundFont e de documentos `LICENSE`, `COPYING` ou `NOTICE` não encontrou um pacote de instrumento local que pudesse ser incorporado com origem e licença confirmadas. A interface antiga lista links Polyphone para Flugelhorn e clarinete baixo, com observação de que a página indica domínio público e requer conta; isso, por si só, não confirma licença do arquivo, procedência ou permissão de redistribuição. Nenhum arquivo foi copiado.

## Limites da evidência e pendências

Esta nota registra leitura de código e inventário local. Ela **não** confirma em runtime que o som inicia, sustenta ou termina sem clique/estalo, nem que a latência, a polifonia ou o metrônomo são satisfatórios. Também não determina por que Jefferson ouve os defeitos relatados; essa conclusão requer reprodução e validação com ele, que não foram feitas nesta tarefa.

Não há amostras Kobe KB-300 T001–T200 auditáveis no inventário local consultado. Origem, licença e permissão de uso desses sons permanecem pendentes. Não foram baixados conteúdos nem adicionadas alternativas externas. A prova de metrônomo audível e acentuado também permanece pendente de validação em execução.

## Correção local de ciclo de vida

Na revisão posterior desta nota, foi encontrada uma causa estática e reproduzível por leitura: `setInstrument` mudava `this.instrument` antes de chamar `stop()`. Como `noteOff` escolhe o envelope consultando `this.instrument`, uma voz ainda do instrumento anterior podia receber o release do instrumento novo; a espera seguinte também era fixa em 200 ms, abaixo dos releases configurados de 220, 300 e 320 ms. A porta agora libera as vozes enquanto o instrumento anterior ainda está selecionado, espera seu release configurado e só então troca/carrega os players. Enquanto troca, novos `noteOn` são ignorados para evitar iniciar uma voz que seria removida na reconfiguração. Alteração em [`src/features/audio/audio-port.ts`](../../src/features/audio/audio-port.ts#L96).

A documentação oficial Expo SDK 58 descreve `AudioPlayer.volume` como valor entre 0 e 1 e `play()`/`pause()` como comandos `void`; não documenta envelope com agendamento de amostras. Logo, a correção evita o corte causado pelo temporizador fixo na troca de instrumento, mas não prova suavidade perceptual, ausência de clique no limite das amostras nem comportamento runtime: [Expo Audio SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/audio/).

## Comandos de inspeção usados

Comandos de leitura, sem execução de testes ou capturas:

```sh
rtk rg -n "playNote|releaseNote|Audio|sample|onPressIn|onPressOut|stop|metronome" src/features/audio src/components src/screens src/features/metronome
rtk cat src/features/audio/audio-port.ts
rtk cat src/features/audio/instrument-catalog.ts
rtk cat src/components/studio/virtual-keyboard.tsx
rtk ls -R /home/jefferson/Desktop/projetos/app-estudio-1.2.20
rtk rg -n "soundfont|SoundFont|\\.sf2|\\.wav|\\.mp3|\\.ogg|Kobe|KB-300|audio" /home/jefferson/Desktop/projetos/app-estudio-1.2.20 --glob '!*.pdf' --glob '!*.tflite' --glob '!*.min.js'
rtk rg --files /home/jefferson/Desktop/projetos/app-estudio-1.2.20 | rtk rg -i '\\.(sf2|sf3|wav|mp3|ogg|flac)$|(^|/)(license|copying|notice)(\\.|$)'
```

Consulta da API Expo Audio usada para esta correção: `https://docs.expo.dev/versions/v58.0.0/sdk/audio/` (seções `volume`, `play()` e `pause()`). A busca `rtk npx @expo/agent-cli docs:search expo-audio AudioPlayer volume playing play pause replace` ficou sem saída e foi interrompida; a página oficial versionada do SDK foi consultada em seguida. Nenhum teste ou screenshot foi executado.
