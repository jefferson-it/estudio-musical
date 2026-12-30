# Catálogo offline do Estúdio Musical

O aplicativo não depende de CDN, VPN ou conexão de rede para iniciar e utilizar seus recursos locais. O manifesto mínimo de catálogo é embarcado em `bundled-manifest.ts`; sem `EXPO_PUBLIC_HYMN_CDN_BASE_URL`, `CatalogService` retorna esse manifesto local com `offline: true` e não faz requisições de rede.

Os timbres locais e suas amostras ficam em `assets/audio/instruments/` e são empacotados pelo Metro/Android junto com o aplicativo. O motor usa essas amostras sem consultar a CDN.

## Conteúdo musical

O manifesto versionado em `bundled-manifest.json` e os assets sob `assets/catalog/versions/` são empacotados no aplicativo. O bundle contém sete tonalidades com 480 hinos e seis coros em cada uma, oito PDFs completos, PDFs individuais disponíveis e os seis timbres. A ordem na estante é numérica para os hinos e coloca os coros depois do hino 480.

O catálogo embutido funciona sem rede e verifica tamanho e SHA-256 dos assets quando são extraídos do bundle. O MXL contém o MusicXML comprimido, por isso o bundle não duplica os mesmos dados como XML descompactado. Em builds de produção, o serviço usa o catálogo embutido; a configuração remota existente fica restrita ao desenvolvimento.

## API de runtime

`getCatalogService()` aceita configuração sem URL. Nesse modo, `fetchManifestResult()` devolve o manifesto embarcado, `offline: true`, sem tocar em fetch, filesystem ou CDN. Com uma URL HTTPS explicitamente configurada, o serviço remoto legado continua disponível e conserva seu cache versionado e sua verificação de integridade.
