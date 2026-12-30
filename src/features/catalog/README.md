# Catálogo offline do Estúdio Musical

O aplicativo não depende de CDN, VPN ou conexão de rede para iniciar e utilizar seus recursos locais. O manifesto mínimo de catálogo é embarcado em `bundled-manifest.ts`; sem `EXPO_PUBLIC_HYMN_CDN_BASE_URL`, `CatalogService` retorna esse manifesto local com `offline: true` e não faz requisições de rede.

Os timbres locais e suas amostras ficam em `assets/audio/instruments/` e são empacotados pelo Metro/Android junto com o aplicativo. O motor usa essas amostras sem consultar a CDN.

## Conteúdo musical

O manifesto embutido atual está deliberadamente em `preparing`, com `hymnals`, `hymns`, `timbres` e `books` vazios. O repositório não contém os arquivos de hinários/partituras e a autorização para converter, embutir, hospedar e distribuir o material indicado continua pendente. Portanto, nenhum hino, partitura ou PDF protegido é incorporado nesta build.

Quando fontes estruturadas e permissões escritas estiverem disponíveis, os arquivos autorizados serão colocados no catálogo de origem, validados por tamanho e SHA-256, e incorporados como assets locais versionados. A leitura dos assets empacotados deverá continuar sem rede; a CDN poderá existir apenas como canal opcional de atualização, nunca como requisito de execução.

## API de runtime

`getCatalogService()` aceita configuração sem URL. Nesse modo, `fetchManifestResult()` devolve o manifesto embarcado, `offline: true`, sem tocar em fetch, filesystem ou CDN. Com uma URL HTTPS explicitamente configurada, o serviço remoto legado continua disponível e conserva seu cache versionado e sua verificação de integridade.
