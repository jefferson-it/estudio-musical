# Catálogo remoto

Configure a raiz pública em `EXPO_PUBLIC_HYMN_CDN_BASE_URL`. Use HTTPS no servidor do Ita. Em desenvolvimento o cliente aceita HTTP no loopback e em `10.0.2.2` para Android emulador. O preview Web exportado também aceita a CDN HTTP em loopback na porta 5090 quando a página está aberta em loopback.

O manifesto `/manifest.json` contém `schemaVersion: 1`, `version`, `generatedAt`, `status` (`preparing` ou `available`), `hymns[]`, `timbres[]` e `books[]`. Cada asset declara caminho relativo, tamanho em bytes, SHA-256 hexadecimal e MIME type. A consulta de manifesto é separada do download de cada item.

- Hinos ficam em `versions/{version}/hymns/{id}/`, com `score.mxl`, `interpretation.json` e `score.pdf` opcional.
- PDFs de hinários completos ficam em `versions/{version}/books/{id}/book.pdf`.
- Assets de timbre ficam em `versions/{version}/timbres/{id}/`.

O cache separa origens da CDN e versões. O cliente verifica o tamanho e calcula SHA-256 em blocos, inclusive ao reutilizar arquivos locais. Um download incompleto ou com integridade divergente não é promovido ao destino final. O cliente conserva o último manifesto válido quando perde acesso à origem e indica essa condição com `offline: true` em `fetchManifestResult()`. Ele só consegue abrir offline os assets já baixados.

Em Android/iOS, a validação lê blocos de até 128 KiB do filesystem do app. Na Web, o cache usa o armazenamento privado da origem (OPFS) e streams. O navegador precisa oferecer essa API e o sistema pode recuperar o espaço sob pressão. A Web devolve URLs `blob:` para o consumidor de áudio/PDF. A página pode revogar a URL de PDF após fechar o documento. A disponibilidade do shell da Web ao recarregar offline é uma validação distinta do cache de assets.

O procedimento local e o handoff para o servidor do Ita estão no [guia de CDN e Web](../../../docs/architecture/ita-cdn-handoff.md).
