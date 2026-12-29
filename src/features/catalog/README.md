# Catálogo remoto

Configure a raiz pública em `EXPO_PUBLIC_HYMN_CDN_BASE_URL`. Use HTTPS no servidor do Ita. Em desenvolvimento o cliente aceita HTTP no loopback e em `10.0.2.2` para Android emulador. O preview Web exportado também aceita a CDN HTTP em loopback na porta 5090 quando a página está aberta em loopback.

O manifesto `/manifest.json` contém `schemaVersion: 1`, `version`, `generatedAt`, `status` (`preparing` ou `available`), `distributionScope` (`loopback-only` ou `public`), `hymnals[]`, `hymns[]`, `timbres[]` e `books[]`. Cada asset declara caminho relativo, tamanho em bytes, SHA-256 hexadecimal e MIME type. A consulta de manifesto é separada do download de cada item.

- Hinos e coros ficam em `versions/{version}/hymns/{id}/`, com `score.musicxml` (fonte de verdade), `score.mxl`, `interpretation.json` e `score.pdf` opcional. A peça referencia `hymnalId`, `kind` (`hymn`/`chorus`), número, título e tonalidade.
- Cada edição fica em `hymnals/{id}/hymnal.json` na origem e aparece em `hymnals[]` no manifesto, com `bookId`, `itemIds[]`, tonalidade e contagens de hinos/coros. A interface filtra as peças por edição.
- PDFs de hinários completos ficam em `versions/{version}/books/{id}/book.pdf`, com `pageCount`, papel da edição/referência, tonalidade e estado de direitos opcionais.
- Assets de timbre ficam em `versions/{version}/timbres/{id}/`.

O cache separa origens da CDN e versões. O cliente verifica o tamanho e calcula SHA-256 em blocos, inclusive ao reutilizar arquivos locais. Um download incompleto ou com integridade divergente não é promovido ao destino final. O cliente conserva o último manifesto válido quando perde acesso à origem e indica essa condição com `offline: true` em `fetchManifestResult()`. Ele só consegue abrir offline os assets já baixados.

Em Android/iOS, a validação lê blocos de até 128 KiB do filesystem do app. Na Web, o cache usa o armazenamento privado da origem (OPFS) e streams. O navegador precisa oferecer essa API e o sistema pode recuperar o espaço sob pressão. A Web devolve URLs `blob:` para o consumidor de áudio/PDF. A página pode revogar a URL de PDF após fechar o documento. A disponibilidade do shell da Web ao recarregar offline é uma validação distinta do cache de assets.

## Interface para consumidores

`getCatalogService()` devolve `CatalogService` configurado por `EXPO_PUBLIC_HYMN_CDN_BASE_URL`. Todos os métodos que leem ou baixam assets exigem o `manifest: CatalogManifest` obtido por `fetchManifest()` ou `fetchManifestResult()`; nenhum download acontece no boot.

- **Áudio (timbres remotos autorizados):** `downloadTimbreAsset(manifest, timbreId, assetPath): Promise<string>` e `downloadTimbreAssets(manifest, timbreId): Promise<string[]>`. `assetPath` é exatamente `CatalogTimbre.assets[i].path` do manifesto. O retorno é a URI local já verificada por `sizeBytes` + `sha256` (caminho no filesystem do app; `blob:` na Web, criado com o `mediaType` do asset). `downloadTimbreAssets` baixa cada asset listado sob demanda e na ordem do manifesto. O motor de áudio resolve o timbre pelo `id` em `manifest.timbres` e usa a URI como `source` da amostra; sem assets de timbre publicados, o motor permanece com os timbres locais.
- **Partitura e interpretação:** `readHymnScore(manifest, hymnId): Promise<Uint8Array>` devolve os bytes do `score.mxl` após verificação, prontos para `parseMxl(bytes.slice().buffer, { source })` sem editar o parser. `loadHymnInterpretation(manifest, hymnId): Promise<CatalogInterpretation>` valida `schemaVersion`, `hymnId` e `events[]`. `downloadHymnAssets(manifest, hymnId)` devolve `{ scoreUri, interpretationUri }` quando apenas URIs são necessárias.
- **PDFs sob demanda:** `downloadHymnPdf(manifest, hymnId): Promise<string>` e `downloadBookPdf(manifest, bookId): Promise<string>`; na Web a URI `blob:` deve ser revogada pelo consumidor após fechar o documento.
- **Offline:** `fetchManifestResult(): Promise<{ manifest: CatalogManifest; offline: boolean }>` conserva o último manifesto válido (versão ativa ou anterior) quando a rede falha; `offline: true` sinaliza honestamente a condição. Assets já em cache daquela versão continuam disponíveis; um asset ainda não baixado falha com erro explícito.

O procedimento local e o handoff para o servidor do Ita estão no [guia de CDN e Web](../../../docs/architecture/ita-cdn-handoff.md).

## Manifesto por edição e peça

O publisher também lê `hymnals/<id>/hymnal.json`. O manifesto publica `hymnals[]` com `id`, título, tonalidade, `bookId`, `itemIds[]`, contagem de hinos e coros. Cada item em `hymns[]` pode declarar `hymnalId`, `kind` (`hymn` ou `chorus`), número, título e tonalidade, além de `score.musicxml` (fonte de verdade), `score.mxl`, `interpretation.json` e PDF individual opcional. Cada asset tem tamanho e SHA-256.

A página Hinários e a Estante filtram as peças pela edição selecionada e pesquisam por número ou título. O Estúdio carrega a partitura selecionada e, quando existe PDF individual, permite abri-lo e retornar à partitura sem perder a seleção. A edição disponível no catálogo local de 29/12/2026 é apenas `la` / Lá; não listar Dó ou Sib até que existam fontes dessas edições.

`books[]` inclui `pageCount`, `role`, `tonality` e `rightsStatus` opcionais. `timbres[]` pode declarar programa, categoria e licença da amostra. `distributionScope: loopback-only` identifica conteúdo preparado para o host local; não o publicar externamente. Direitos pendentes não impedem a consulta local em localhost, mas impedem a cópia do catálogo para um host público.
