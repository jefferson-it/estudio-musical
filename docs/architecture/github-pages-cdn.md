# CDN do Estúdio Musical no GitHub Pages

## Escopo

O workflow `.github/workflows/deploy-catalog-pages.yml` publica **somente** `cdn-public/`. Ele não executa Expo, não compila a aplicação e não publica `dist/`, `android/` ou `ios/`. O disparo é exclusivamente manual (`workflow_dispatch`).

Domínio: `https://sm-cdn.jefferson.app.br/`
URL de projeto GitHub Pages: `https://jefferson-it.github.io/estudio-musical/`
Repositório: `jefferson-it/estudio-musical`
Destino DNS esperado: registro CNAME `sm-cdn` apontando para `jefferson-it.github.io`.

## Modo metadata-only (seguro enquanto os direitos estão pendentes)

O workflow oferece `metadata-only` e `full-catalog`. O modo padrão `metadata-only` publica apenas `CNAME`, `.nojekyll` e `manifest.json` vazio, com `status: preparing`, `distributionScope: public` e arrays `hymnals`, `hymns`, `timbres` e `books` vazios. Isso permite verificar o endpoint e a conectividade sem distribuir títulos, partituras, PDFs, livros, amostras ou qualquer asset do catálogo.

O script `scripts/validate-cdn-metadata.mjs` falha se o manifesto contiver registros/ativos ou se houver qualquer arquivo adicional no diretório. Não habilitar listagem, conteúdo de catálogo, nem ativos neste modo.

## Bloqueio do catálogo completo

O catálogo local está marcado `distributionScope: loopback-only`; os registros de hinos e livros estão `rightsStatus: pending-publication`. Portanto, não copiar `.catalog-dist/` para `cdn-public/` nem executar `full-catalog` até obter autorização dos titulares.

A publicação integral exige cumulativamente:

1. Manifesto com `status: available` e `distributionScope: public`.
2. Todos os hinos e livros com `rightsStatus: authorized`.
3. Timbres sob licença CC0-1.0 ou com `rightsStatus: authorized`.
4. Todos os assets versionados presentes e íntegros.
5. Variável de repositório `CATALOG_PUBLICATION_AUTHORIZED=true`.
6. Disparo manual do workflow em modo `full-catalog` com `confirm_publication=true`.

O script `scripts/validate-public-catalog.mjs` verifica essas condições, os caminhos, o tamanho e o SHA-256 de cada asset. O workflow falha fechado se qualquer condição não for satisfeita.

## Configuração do GitHub

1. Em **Settings → Pages**, escolher **GitHub Actions** como Build and deployment source.
2. Configurar o domínio personalizado `sm-cdn.jefferson.app.br` em **Settings → Pages → Custom domain** depois de confirmar que o DNS CNAME `sm-cdn` aponta para `jefferson-it.github.io`.
3. Para catálogo integral, criar `CATALOG_PUBLICATION_AUTHORIZED=true` em **Settings → Secrets and variables → Actions → Variables** somente após autorização formal de todos os conteúdos.
4. Executar manualmente **Actions → Deploy catalog CDN to GitHub Pages**, usando `metadata-only` enquanto os direitos estiverem pendentes. O modo integral permanece bloqueado até a liberação documental.

Não habilitar publicação automática por push. Os endpoints são `/manifest.json` tanto no domínio customizado quanto na URL de projeto.
