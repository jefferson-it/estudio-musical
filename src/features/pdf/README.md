# PDF — Estúdio e Hinários

Estúdio e Hinários abrem PDF local ou da CDN. A tela de Hinários tem navegação de páginas, zoom e preferência de uma ou duas páginas salva no aparelho. A web usa o leitor PDF embutido do navegador, incluindo parâmetros de página e zoom. A contagem total de PDFs arbitrários na web ainda não alimenta a paginação do app.

O módulo local `StudioPdf` rasteriza páginas sob demanda com PdfRenderer no Android e PDFKit no iOS, em resolução limitada. Ele precisa de um novo build nativo. Builds sem o módulo e PDFs que o módulo não conseguir abrir recorrem ao leitor do sistema. A validação em aparelho e no navegador fica com o Jefferson.

MusicXML/MXL continua sendo a fonte musical para reprodução e interpretação. O PDF é para leitura visual.
