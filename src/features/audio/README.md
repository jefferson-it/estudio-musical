# Áudio do Estúdio

O teclado e a partitura usam a mesma porta polifônica. O teclado escolhe seu timbre pela preferência salva. A partitura pode escolher um timbre próprio e substituí-lo por voz. A troca preserva a cauda das notas em curso. O player nativo reserva cada canal desde o carregamento até o término do reposicionamento em zero. Na web, o Web Audio aplica o ataque e a soltura no relógio do dispositivo e mantém um buffer decodificado por amostra recente.

## Diagnóstico estático

O toque já chegava a `ExpoAudioPort.noteOn` com uma frequência. Na implementação anterior, o player recebia uma razão de `setPlaybackRate` para transpor a amostra, mantendo a correção de altura ativa por padrão em Android e iOS. No código instalado do SDK 58, `AudioPlayer.kt` inicializa `preservesPitch = true` e envia pitch 1 para o Media3 nesse modo. No iOS, `AudioPlayer.swift` inicializa `shouldCorrectPitch = true` e `AudioModule.swift` também aplica correção ao mudar a velocidade. O erro desse caminho é comum a todos os instrumentos amostrados. Foram identificados também o descarte de novos toques durante a troca do banco, o reaproveitamento de alguns canais antes do fim de `seekTo`, a ausência de espera para carregamento em canais novos e a repetição de arquivos comprimidos sem uma junção PCM contínua.

O backend nativo desativa a correção antes de aplicar a razão de afinação. O backend web usa a razão no `AudioBufferSourceNode`. As amostras de sustentação do projeto foram preparadas para loops WAV com junção suave. A mudança de timbre aquece amostras do novo banco sem encerrar canais do anterior. A soltura usa envelope por nota. A polifonia é limitada a 32 canais nativos ou 48 na web, preservando notas em curso ao atingir o limite.

## Timbres e fontes

O catálogo tem 200 programas em categorias pesquisáveis, com nomes em português, os códigos da tabela 18 do manual KB-300 e sons independentes do fabricante. Os seis instrumentos amostrados mantêm os IDs anteriores. Os demais usam amostras autorizadas da CDN quando publicadas ou síntese original por família e programa, sem SoundFont residente. Essa síntese é uma alternativa própria e a semelhança sonora com o teclado de referência ainda não foi avaliada.

- Referência dos códigos e nomes. [Downloads oficiais Kobe Music](https://www.kobemusic.com.br/pagina/downloads.html)
- Origem e licenças das amostras existentes. [Proveniência e licença](../../../assets/audio/instruments/README.md)

Na CDN, o ID do timbre corresponde ao código em minúsculas, por exemplo `t005`. Cada amostra é nomeada `c{MIDI}.wav`, `c{MIDI}.mp3` ou `c{MIDI}.ogg`, com MIME de áudio e MIDI raiz único entre 0 e 127. Para sons sustentados, o arquivo deve ser um loop preparado, preferencialmente WAV. O banco é obtido por seleção, com arquivos verificados pelo catálogo e mantidos no cache por versão. O motor prepara até quatro zonas do registro central e carrega as demais ao tocar. As seis amostras locais prioritárias e a síntese funcionam sem catálogo publicado.

## Estado

**PROVADO por inspeção**: código do SDK e caminho de transposição anterior, referências aos arquivos presentes, proveniência registrada das amostras locais, 200 códigos e preparação/consumo das zonas da CDN.

**NÃO PROVADO**: afinação ou latência em dispositivo, continuidade audível das junções, fluidez de nota e soltura, carga de polifonia, qualidade da síntese e decodificação de um banco autorizado remoto. Suítes e capturas foram reservadas ao Jefferson.

**PENDENTE**: reprodução musical em segundo plano com sessão de mídia e notificação reais. O agendador da partitura depende do relógio monotônico em JavaScript. O player de amostra individual do Expo não representa a sequência polifônica inteira para os controles de mídia do sistema.
