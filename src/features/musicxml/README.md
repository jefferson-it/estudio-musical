# MusicXML / MXL — implementação parcial

MusicXML alimenta o modelo de partitura e a resolução da reprodução. O leitor MXL trata ZIP armazenado e DEFLATE com fflate, interpreta o contêiner e valida o tamanho e o CRC do arquivo interno. A CDN valida também o tamanho e o SHA-256 do MXL antes de disponibilizá-lo. A execução nativa e o corpus de hinários aguardam validação.

## Estrutura e interpretação

- O parser produz um modelo de domínio próprio, sem tipos de tela.
- A estrutura mantém cursores MusicXML, trilhas, duração escrita, alterações, armadura, clave, repetições e casas.
- Indicações sem suporte aparecem com a linha de origem. Há limites em grupos de compasso, abreviaturas editoriais, ornamentos e demais elementos que exigem validação com a fonte.
- O Maestro usa âncora, escopo e página auditáveis. Veja o [guia de preparação](../../../docs/architecture/hymnal-preparation.md).
