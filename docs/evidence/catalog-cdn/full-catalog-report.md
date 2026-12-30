# Relatório — catálogo público completo

Data: 30/12/2026. Escopo: preparar o artefato `cdn-public/` para o workflow `Deploy catalog CDN to GitHub Pages`, modo `full-catalog`. Não houve push nem deploy.

## Verificação

| Cenário | Status | Prova |
| --- | --- | --- |
| Manifesto público disponível | PROVADO | `cdn-public/manifest.json`: `schemaVersion=1`, `status=available`, `distributionScope=public`, versão `2026.12.29.local.4`. |
| Conteúdo e listas por tonalidade | PROVADO | 7 hinários; em cada um, 480 hinos e 6 coros. Total: 3.360 hinos + 42 coros = 3.402 registros em `hymns`. |
| PDFs de hinário | PROVADO | 8 itens em `books`, cada um com PDF, tamanho e SHA-256. |
| Assets e integridade | PROVADO | `CATALOG_PUBLICATION_AUTHORIZED=true node scripts/validate-public-catalog.mjs cdn-public` validou 10.713 assets com tamanho e SHA-256. |
| Limite de publicação | PROVADO | Validador reportou 645.274.133 bytes publicados; limite configurado: 950.000.000 bytes. |
| Páginas legais e domínio | PROVADO | `node scripts/build-legal-pages.mjs`; rotas `privacidade`, `termos`, `cookies`, `sobre`, `CNAME` e `.nojekyll` presentes; verificações de texto legal aprovadas. |
| URL usada pelo app no próximo build | PROVADO | `EXPO_PUBLIC_HYMN_CDN_BASE_URL=https://sm-cdn.jefferson.app.br`; o serviço concatena `/manifest.json`. O fallback do app também é esse host. |
| APK atualizado | PENDENTE | Nenhum binário foi reconstruído nesta entrega. A configuração aplica-se ao próximo build; o APK existente não foi alterado. |
| Deploy público | PENDENTE | Nenhum push ou execução do workflow foi feito. |
| Commit local | PENDENTE | `git add` foi bloqueado porque `.git/index.lock` não pode ser criado: o diretório `.git` está somente para leitura neste ambiente. |

## Contagem dos arrays do manifesto

| Lista | Itens |
| --- | ---: |
| `hymnals` | 7 |
| `hymns` | 3.402 |
| └ `kind=hymn` | 3.360 |
| └ `kind=chorus` | 42 |
| `books` | 8 |
| `timbres` | 6 |
| Assets verificados | 10.713 |

## Resultado do validador

```text
Validated 10713 assets (645274133 published bytes), 3402 hymns, 8 books and 6 timbres.
Ready for https://sm-cdn.jefferson.app.br/ (catalog version 2026.12.29.local.4).
```

O validador de catálogo foi ajustado para aceitar as quatro páginas legais exigidas pelo mesmo workflow e o `manifest.json` versionado dentro da pasta imutável. Esses arquivos são gerados/esperados pelo próprio fluxo de publicação.

## Limites do conteúdo musical

Os metadados de autorização de distribuição foram atualizados conforme autorização informada pelo Jefferson. O status da auditoria de interpretação do Hinário do Maestro permanece pendente; eventos musicais não foram inferidos nem declarados integralmente revisados.
