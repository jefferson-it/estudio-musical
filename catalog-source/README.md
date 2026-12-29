# Fonte privada do catálogo

Guarde nas pastas abaixo somente arquivos com distribuição autorizada. A preparação e auditoria de material que ainda depende de autorização fica em área privada fora dessas entradas.

```text
catalog-source/hymns/<id>/score.mxl
catalog-source/hymns/<id>/interpretation.json
catalog-source/hymns/<id>/score.pdf
catalog-source/books/<id>/book.json
catalog-source/books/<id>/book.pdf
catalog-source/timbres/<id>/timbre.json
catalog-source/timbres/<id>/<arquivo de amostra>
```

`interpretation.json` exige `schemaVersion: 1`, `hymnId` idêntico ao nome da pasta e `events` como array. Título e número podem ser registrados em `title` e `number`. `score.pdf` é opcional.

Cada evento traz tipo, posição no hino, escopo por voz e referência à página de origem. Consulte o [guia de preparo dos hinários](../docs/architecture/hymnal-preparation.md) para o formato e a auditoria de interpretação.

O descriptor `book.json` tem `schemaVersion: 1`, `id` idêntico ao nome da pasta e `title`. Use uma pasta por edição e o nome `book.pdf` para o arquivo.

Exemplo de descriptor de timbre amostrado:

```json
{
  "schemaVersion": 1,
  "id": "t001",
  "title": "Piano",
  "assets": [{ "file": "c60.wav" }]
}
```

As amostras se identificam por nota MIDI no nome, como `c60.wav`, `c60.mp3` ou `c60.ogg`. O manifesto lista o conteúdo sob caminhos imutáveis com tamanho e SHA-256. O publisher conserva as versões já geradas. Escolha um novo `CATALOG_VERSION` para cada atualização. Se a entrada estiver vazia, a saída local mostra `preparing` com zero assets.
