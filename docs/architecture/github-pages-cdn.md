# CDN do Estúdio Musical no GitHub Pages

## Escopo

O workflow `.github/workflows/deploy-catalog-pages.yml` publica **somente** `cdn-public/`. Ele não executa Expo, não compila a aplicação e não publica `dist/`, `android/` ou `ios/`. O disparo é exclusivamente manual (`workflow_dispatch`).

Domínio: `https://sm-cdn.jefferson.app.br/`
Repositório: `jefferson-it/estudio-musical`
Destino DNS esperado: registro CNAME `sm-cdn` apontando para `jefferson-it.github.io`.

## Bloqueio de direitos

O catálogo local atualmente está marcado `distributionScope: loopback-only`; os registros de hinos e livros estão `rightsStatus: pending-publication`. A documentação de entrega registra que a autorização pública ainda está pendente. Portanto, não copiar `.catalog-dist/` para `cdn-public/` nem disparar publicação até obter a autorização dos titulares.

Após liberação documental dos direitos, preparar uma versão pública separada e revisada do catálogo. A publicação exige cumulativamente:

1. `manifest.json` com `status: available` e `distributionScope: public`.
2. Todos os hinos e livros com `rightsStatus: authorized`.
3. Timbres sob licença CC0-1.0 ou com `rightsStatus: authorized`.
4. Todos os assets versionados presentes e íntegros.
5. Variável de repositório `CATALOG_PUBLICATION_AUTHORIZED=true`.
6. Disparo manual do workflow com `confirm_publication=true`.

O script `scripts/validate-public-catalog.mjs` verifica essas condições, os caminhos, o tamanho e o SHA-256 de cada asset. O workflow falha fechado se qualquer condição não for satisfeita.

## Configuração do GitHub

Depois de enviar os arquivos deste preparo ao repositório:

1. Em **Settings → Pages**, escolher **GitHub Actions** como Build and deployment source.
2. Em **Settings → Secrets and variables → Actions → Variables**, criar `CATALOG_PUBLICATION_AUTHORIZED` com valor `true` somente após a autorização de todos os conteúdos.
3. No provedor DNS de `jefferson.app.br`, criar `CNAME` para host `sm-cdn` e destino `jefferson-it.github.io` (sem protocolo ou caminho).
4. Aguardar a propagação DNS e a validação HTTPS pelo GitHub Pages.
5. Colocar somente a distribuição pública autorizada em `cdn-public/` e executar manualmente **Actions → Deploy catalog CDN to GitHub Pages**, marcando a confirmação.

Não habilitar publicação automática por push. A URL final do catálogo será `https://sm-cdn.jefferson.app.br/manifest.json`.

## Teste local

```sh
node --check scripts/validate-public-catalog.mjs
CATALOG_PUBLICATION_AUTHORIZED=true node scripts/validate-public-catalog.mjs cdn-public
```

O teste local deve falhar enquanto o manifesto público e os assets autorizados não estiverem presentes. Isso é intencional.
