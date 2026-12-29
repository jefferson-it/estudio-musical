# Evidências — órgão eletrônico no teclado

## Implementação

- Adicionado **Órgão eletrônico** (emulação Drawbar estilo Hammond) ao seletor de timbres. O piano continua sendo o padrão; permanecem Flauta, Violino, Violoncelo e Trompete.
- Amostras CC0 preparadas em seis zonas (C2, C3, C4, C5, C6 e C7), usando os pontos de loop `loop_start`/`loop_end` declarados no SFZ original. O motor reutiliza o pool polifônico existente e mantém o órgão sustentado enquanto a nota toca.
- A escolha é persistida na preferência `@studio-music/audio/instrument/v1`; o teste e a execução no navegador confirmam a restauração após recarregar o Estúdio.
- O piano continua como seleção inicial quando não existe preferência salva.

## Proveniência e licença conferidas

- Roberto / FreePats, **Drawbar Organ Emulation**, versão 2019-07-12, gravado do setBfree; imitação de órgão eletromecânico estilo Hammond.
- Página oficial do projeto identifica a fonte e declara **CC0 1.0**: https://freepats.zenvoid.org/Organ/electric-organ.html
- O pacote SFZ original contém `readme.txt` com a declaração CC0 e o arquivo `.sfz` com os seis pontos de loop usados nesta conversão. Download consultado: `DrawbarOrganEmulation-SFZ-20190712.tar.xz`.
- Os seis MP3s locais são conversões mono 22,05 kHz / 48 kbit/s, normalizadas para -18 LUFS / -1,5 dBTP. Tamanho agregado aproximado: 140 KB. SHA-256 individual registrado no histórico de validação local.
- Não é um SoundFont completo nem uma simulação de drawbars ajustáveis/rotary speaker; é um timbre amostrado de órgão Drawbar, sustentado por loop.

## Provas

- `settings-organ-selected.png` — opção selecionada antes de confirmar.
- `settings-organ-persisted.png` — opção selecionada depois de reiniciar/recarregar a tela, provando persistência.
- `studio-organ-playing.png` — Estúdio após a troca de timbre.
- `organ-sample-loopback.wav` — captura de loopback da saída real do desktop ao reproduzir o mesmo arquivo MP3 instalado (`paplay`); 48 kHz, estéreo, pico 13.140 e RMS 3.832,7 (amostras PCM int32). Confirma sinal audível, não silêncio. Arquivo pronto para reprodução local: `paplay docs/evidence/phase-2/audio-organ/organ-sample-loopback.wav`.
- Console do navegador: `ready organ 8 8`; três notas acionadas produziram `player.play organ true true`, sem exceções JavaScript.

## Testes

- `npx @expo/agent-cli typecheck` — aprovado.
- `npx expo lint` — aprovado.
- `npx jest tests/unit/audio-port.test.ts tests/unit/instrument-preferences.test.ts tests/unit/content.test.ts --runInBand` — 3 suítes / 12 testes aprovados.
- Teste unitário cobre seis zonas, loop sustentado, execução de nota e persistência da seleção `organ`.
- `npx jest --runInBand` — 24 suítes / 198 testes aprovados.
- `npx expo export --platform web` — aprovado; bundle inclui os seis assets do órgão.

## Limitações

- Captura loopback foi feita reproduzindo o asset instalado diretamente no dispositivo; a integração do app foi validada separadamente pelo navegador (carregamento do órgão e `player.play`). O Chromium automatizado headless não oferece saída de áudio física; não foi usada sua captura silenciosa como prova.
- Android nativo ainda não foi testado nesta tarefa.
- Sem commit, push ou deploy.
