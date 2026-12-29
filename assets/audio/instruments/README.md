# Amostras de instrumentos do Estúdio Musical

As amostras originais do projeto são mono MP3 derivadas de fontes publicadas sob **CC0 1.0 Universal**. O piano usa o decaimento da gravação. Flauta, violino, violoncelo, trompete e órgão usam os arquivos WAV de sustentação descritos abaixo.

## Proveniência e licença

- **Piano Kawai C3/C5** — Kawai Grand Piano, VCSL, via recorte de amostra CC0 publicado em [Felucca](https://github.com/hugelton/Felucca), commit `b8e9fde1197b7491d96a0f1cd992a5b0729f3ff4`. A atribuição do repositório declara VCSL e VSCO-2 CE sob CC0 1.0.
- **Flauta C4/C5** — Versilian Studios / Sam Gossner, VSCO 2 Community Edition, commit `52ceb8232052f43e60090dbdccc6eff7d0252ac2`.
- **Violino C4 (substituto de maior duração)** — Versilian Studios / Sam Gossner, VSCO 2 Community Edition, commit `52ceb8232052f43e60090dbdccc6eff7d0252ac2`, arquivo original `Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_C4_f.wav` (44,1 kHz estéreo, 13,232 s). Licença CC0 1.0 no `LICENSE` do mesmo commit. Convertido para MP3 mono 44,1 kHz / 96 kbit/s, normalizado a -18 LUFS / -1,5 dBTP; arquivo local `violin-c4-vsco.mp3` (159.600 bytes). Crédito: Versilian Studios / Sam Gossner; a documentação da VSCO 2 CE pede crédito de cortesia.
- **Violoncelo C3** — Versilian Studios / Sam Gossner, VSCO 2 Community Edition, mesmo commit.
- **Trompete C5** — Versilian Studios / Sam Gossner, VSCO 2 Community Edition, mesmo commit.

A licença CC0 foi conferida na página oficial do [VSCO 2 Community Edition](https://versilian-studios.com/vsco-community/) e nos arquivos `LICENSE` e `Readme.txt` do repositório oficial `sgossner/VSCO-2-CE`, commit `52ceb8232052f43e60090dbdccc6eff7d0252ac2`. A conversão preserva a origem e a licença do sample. CC0 não exige atribuição; os créditos e links são mantidos aqui por transparência. Não há amostras de licença desconhecida ou conteúdo extraído de software proprietário.


## Auditoria do projeto antigo `app-estudio-1.2.20`

O diretório `/home/jefferson/Desktop/projetos/app-estudio-1.2.20` foi inspecionado recursivamente. Não há arquivos de áudio de instrumentos (`.sf2`, `.sf3`, `.wav`, `.mp3`, `.ogg` ou `.flac`) disponíveis para incorporação. O código do motor SpessaSynth está presente, mas é código de reprodução, não gravação de timbres. O build antigo referencia `assets/www/FluidR3Mono_GM.sf3`, porém o arquivo não existe no diretório auditado nem foi encontrado no diretório pessoal. A licença do FluidR3 original é MIT com atribuição, mas não foi possível conferir o conteúdo e a procedência do arquivo exato que o app antigo esperava carregar. Por isso, nenhum sample foi copiado do projeto antigo. O SpessaSynth é Apache-2.0; essa licença não cobre os samples externos.

## Órgão eletrônico (Drawbar / estilo Hammond)

- **Fonte:** Roberto, projeto FreePats, *Drawbar Organ Emulation*, versão 2019-07-12, gravado do sintetizador setBfree. Página oficial: https://freepats.zenvoid.org/Organ/electric-organ.html. Pacote de origem: `DrawbarOrganEmulation-SFZ-20190712.tar.xz`.
- **Licença:** CC0 1.0 Universal, declarada pelo autor na página oficial e no `readme.txt` do pacote. A amostra é uma emulação de órgão eletromecânico (estilo Hammond), não gravação de instrumento comercial/proprietário.
- **Preparação local:** seis zonas C2, C3, C4, C5, C6 e C7; cada MP3 foi extraído exclusivamente do intervalo `loop_start`/`loop_end` definido no SFZ original, convertido para mono 22,05 kHz / 48 kbit/s e normalizado a -18 LUFS / -1,5 dBTP. O player repete o trecho de sustentação enquanto a nota permanece ativa.
- **Arquivos:** `organ-c2.mp3`, `organ-c3.mp3`, `organ-c4.mp3`, `organ-c5.mp3`, `organ-c6.mp3`, `organ-c7.mp3`.
- **Crédito de cortesia:** Roberto / FreePats; setBfree (fonte de síntese). CC0 não exige atribuição, mas os créditos são mantidos por transparência.

## WAV de sustentação

O áudio usa onze derivados de sustentação mono PCM de 16 bits a 22,05 kHz. São os arquivos `organ-c2.wav` a `organ-c7.wav`, `flute-c4.wav`, `flute-c5.wav`, `violin-c4-vsco.wav`, `cello-c3.wav` e `trumpet-c5.wav`, cada um derivado do MP3 de mesmo nome e com a licença da amostra documentada acima. Foi usado um trecho após o ataque, com ajuste de fase por diferença quadrática e interpolação cossenoidal numa sobreposição de 48 ms para evitar uma descontinuidade abrupta na junção. O ataque e o decaimento da tecla são aplicados por voz. A percepção da junção precisa de validação em dispositivo.
