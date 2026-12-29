# CDN e Web no servidor do Ita

O Compose serve a CDN estática em `127.0.0.1:5090` e a Web em `127.0.0.1:5091` (nenhuma porta `8080` é publicada no host). O perfil `production` usa Nginx para os dois serviços, sempre em HTTP no loopback; o TLS e o proxy reverso ficam no host do Ita. A Web de desenvolvimento e a build estática usam a mesma porta, em execuções alternadas. **No computador local**, a versão `2026.12.29.local.3` está populada e marcada `distributionScope: loopback-only`; no servidor/domínio do Ita, a distribuição externa permanece bloqueada até autorização formal dos hinos, PDFs e demais conteúdos.

## Variáveis obrigatórias e quem as consome

Nenhum valor de `.env` é registrado aqui; listam-se apenas os nomes. Os arquivos Compose **não** montam certificados nem segredos TLS: `catalog-preview` e `studio-web-prod` publicam HTTP apenas em `127.0.0.1`, e as variáveis `ITA_*` de proxy/TLS são consumidas pelo Nginx do host Ita (modelo na seção 4).

| Variável | Consumidor | Finalidade |
| --- | --- | --- |
| `ITA_CDN_HOST` | Comando de subida + proxy Nginx do host | Nome público da CDN (`server_name` e URL base da CDN); usado na composição de `EXPO_PUBLIC_HYMN_CDN_BASE_URL` |
| `ITA_WEB_HOST` | Proxy Nginx do host | Nome público da Web (`server_name`) e origem CORS permitida no vhost da CDN |
| `ITA_PROXY_BIND_IP` | Proxy Nginx do host | IP de interface externa nas diretivas `listen` dos dois vhosts TLS (`5090`/`5091`) |
| `ITA_CDN_TLS_CERT` | Proxy Nginx do host | Caminho do certificado TLS da CDN |
| `ITA_CDN_TLS_KEY` | Proxy Nginx do host | Caminho da chave privada TLS da CDN |
| `ITA_WEB_TLS_CERT` | Proxy Nginx do host | Caminho do certificado TLS da Web |
| `ITA_WEB_TLS_KEY` | Proxy Nginx do host | Caminho da chave privada TLS da Web |
| `EXPO_PUBLIC_HYMN_CDN_BASE_URL` | `compose.yaml`: env de `studio-web` (perfil `development`) e build arg de `studio-web-prod` (perfil `production`) | URL pública da CDN embutida no bundle; nunca hardcoded no aplicativo |
| `CATALOG_VERSION` | `compose.catalog.yaml`: `catalog-publisher` | Versão imutável do manifesto e da árvore `versions/{version}/` |
| `CATALOG_SOURCE_HOST_DIR` | `compose.catalog.yaml`: bind mount de leitura do publisher | Caminho local externo ao repositório com a fonte privada do catálogo; por padrão usa `./catalog-source` |
| `CATALOG_UID` | `compose.catalog.yaml`: `catalog-publisher` | UID do processo que grava `.catalog-dist/` |
| `CATALOG_GID` | `compose.catalog.yaml`: `catalog-publisher` | GID do processo que grava `.catalog-dist/` |

`CATALOG_VERSION`, `CATALOG_UID` e `CATALOG_GID` são usados na geração do catálogo (`catalog:build`), não pelo comando de subida `production` abaixo.

## Desenvolvimento local

A preparação local separa os arquivos privados de `catalog-source/`. No atendimento de 29/12/2026, a fonte de catálogo ficou em `$HOME/Downloads/studio-music-catalog-source-20261229/`, com 486 peças, 2 livros completos e 6 timbres CC0. Para uma atualização, escolha sempre uma versão inédita (a versão `2026.12.29.local.3` já foi gerada e é imutável):

```sh
export CATALOG_SOURCE_HOST_DIR="$HOME/Downloads/studio-music-catalog-source-20261229"
export CATALOG_VERSION=VERSAO_LOCAL_NOVA
export CATALOG_UID="$(id -u)"
export CATALOG_GID="$(id -g)"
docker compose --env-file /dev/null -f compose.catalog.yaml run --build --rm catalog-publisher build
```

A saída `.catalog-dist/` é ignorada pelo Git. O publisher copia cada asset para `versions/{version}/`, compara tamanho e SHA-256 e troca o `manifest.json` ativo ao final. O manifesto de preparação local usa `distributionScope: loopback-only`; mantenha-o assim enquanto houver direitos pendentes.

Para servir CDN e Web na configuração de produção **localmente**, com a URL da CDN embutida no bundle da Web:

```sh
EXPO_NO_DOTENV=1 EXPO_PUBLIC_HYMN_CDN_BASE_URL=http://127.0.0.1:5090 \
  docker compose --env-file /dev/null --profile production up -d --build catalog-preview studio-web-prod
curl -fsS http://127.0.0.1:5090/manifest.json
curl -fsS http://127.0.0.1:5090/healthz
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:5091/
```

O preview da CDN e a Web só escutam em loopback. Não copie este catálogo para o host Ita ou para qualquer CDN pública enquanto autorizações e direitos estiverem pendentes.

## Conteúdo autorizado

O publisher lê somente as pastas de entrada local em `catalog-source/`. O formato dos hinos, PDFs completos e amostras de timbre está no [README do catálogo privado](../../catalog-source/README.md). Confira as autorizações de cada item antes de colocá-lo ali. Hinos exigem `score.mxl` e `interpretation.json`. PDF por hino, PDF de hinário e amostras de timbre são baixados sob demanda.

Use o [guia de preparo dos hinários](hymnal-preparation.md) para revisar a estrutura musical e as referências da camada de interpretação.

Para preservar instalações offline, copie toda a árvore `versions/` e promova o novo `manifest.json` somente depois que os assets da nova versão estiverem disponíveis. A saída local já adota essa ordem. Uma mudança de conteúdo exige uma nova `CATALOG_VERSION`. A saída contém tamanho e SHA-256 por asset. Distribua somente `.catalog-dist/` com os assets cuja publicação foi autorizada.

## Handoff para Jefferson

1. Escolha os valores públicos `ITA_CDN_HOST` e `ITA_WEB_HOST`. Aponte o DNS dos dois nomes ao proxy do Ita, preencha `ITA_PROXY_BIND_IP` com o IP de interface usado pelo proxy para acesso externo e providencie certificados TLS para ambos os nomes. Os caminhos no proxy são `ITA_CDN_TLS_CERT`, `ITA_CDN_TLS_KEY`, `ITA_WEB_TLS_CERT` e `ITA_WEB_TLS_KEY`. Autorize TCP 5090 e 5091 na rede conforme o acesso que o Ita aprovar.
2. Na cópia do projeto no servidor do Ita, disponibilize `.catalog-dist/` com a saída autorizada. Se os serviços de desenvolvimento ou de catálogo separado estiverem ocupando as portas nesse host, encerre-os com `docker compose stop studio-web` e `npm run catalog:down`.
3. No host, com `ITA_CDN_HOST` preenchido e exportado, execute da raiz da cópia do projeto:

   ```sh
   EXPO_PUBLIC_HYMN_CDN_BASE_URL="https://${ITA_CDN_HOST:?preencha ITA_CDN_HOST}:5090" docker compose --profile production up -d --build catalog-preview studio-web-prod
   ```

   Confira localmente, antes do proxy TLS, que o compose subiu com `status: preparing` e zero assets e que a Web responde:

   ```sh
   curl -fsS http://127.0.0.1:5090/healthz
   curl -fsS http://127.0.0.1:5090/manifest.json
   curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:5091/
   ```

4. Encaminhe `https://ITA_CDN_HOST:5090` para `http://127.0.0.1:5090` e `https://ITA_WEB_HOST:5091` para `http://127.0.0.1:5091` no proxy HTTPS do Ita. Use `ITA_PROXY_BIND_IP` (IP de interface externa) nas duas escutas TLS; o Docker permanece em `127.0.0.1` nas mesmas portas e não publica `8080`.

   **CORS e cabeçalhos da CDN:** o contêiner `catalog-preview` (`docker/catalog-server/default.conf`) já responde `Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: GET, HEAD, OPTIONS`, `Access-Control-Allow-Headers: Accept, Range, Content-Type` e `Access-Control-Expose-Headers: Accept-Ranges, Content-Range, ETag`; `OPTIONS` devolve `204`, `GET`/`HEAD` servem `manifest.json` (`Cache-Control: no-cache`) e `versions/{version}/...` (`public, max-age=31536000, immutable`), e o restante é `no-store`. Não há cookies, Auth ou credenciais, portanto `*` é seguro para o catálogo público; se o proxy restringir a origem à Web (`https://<ITA_WEB_HOST>:5091`), o aplicativo nativo continua atendido porque `fetch` nativo não envia `Origin`, e qualquer outra origem de cliente (por exemplo WebView) deve ser listada explicitamente se enviar `Origin`. O proxy deve preservar `GET`, `HEAD`, `OPTIONS` (inclusive o preflight `204`), `Range`/`If-Range`, `Accept-Ranges`, `Content-Range`, `ETag` e `Cache-Control`, sem substituir os cabeçalhos de cache do serviço. Com Nginx no host, a configuração abaixo é um modelo para os dois vhosts. Substitua os marcadores entre sinais de menor e maior antes de instalar pelo mecanismo já usado no Ita; este repositório não cria certificados nem segredos TLS.

   ```nginx
   server {
       listen <ITA_PROXY_BIND_IP>:5090 ssl;
       server_name <ITA_CDN_HOST>;
       ssl_certificate <ITA_CDN_TLS_CERT>;
       ssl_certificate_key <ITA_CDN_TLS_KEY>;

       location / {
           proxy_pass http://127.0.0.1:5090;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_set_header Range $http_range;
           proxy_set_header If-Range $http_if_range;
           proxy_hide_header Access-Control-Allow-Origin;
           proxy_hide_header Access-Control-Allow-Methods;
           proxy_hide_header Access-Control-Allow-Headers;
           proxy_hide_header Access-Control-Expose-Headers;
           add_header Access-Control-Allow-Origin "https://<ITA_WEB_HOST>:5091" always;
           add_header Access-Control-Allow-Methods "GET, HEAD, OPTIONS" always;
           add_header Access-Control-Allow-Headers "Accept, Range, Content-Type" always;
           add_header Access-Control-Expose-Headers "Accept-Ranges, Content-Range, ETag" always;
       }
   }

   server {
       listen <ITA_PROXY_BIND_IP>:5091 ssl;
       server_name <ITA_WEB_HOST>;
       ssl_certificate <ITA_WEB_TLS_CERT>;
       ssl_certificate_key <ITA_WEB_TLS_KEY>;

       location / {
           proxy_pass http://127.0.0.1:5091;
           proxy_set_header Host $host;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

   No vhost da CDN, os quatro `proxy_hide_header` removem os cabeçalhos CORS do upstream antes dos `add_header` do Nginx — sem eles, o Nginx somaria `add_header` aos cabeçalhos já enviados pelo contêiner e produziria valores duplicados de CORS. `proxy_set_header Range`/`If-Range` mantém requisições parciais explícitas, e `Cache-Control` do upstream passa intacto porque `proxy_hide_header` não o remove e `add_header` não substitui cabeçalhos vindos do upstream. Se Jefferson preferir manter `Access-Control-Allow-Origin: *` do próprio contêiner (seguro aqui porque o catálogo é público e sem credenciais), basta omitir os quatro `proxy_hide_header` e os quatro `add_header` de CORS. Os textos entre `<` e `>` no bloco Nginx são marcadores literais para substituição, não variáveis que o Nginx expande sozinho.

5. Com o proxy Nginx já configurado, valide a configuração com `nginx -t` antes de fazer o reload pelo mecanismo do Ita. A partir de um cliente externo, confira as duas URLs, o estado do manifesto e o cabeçalho CORS:

   ```sh
   curl -fsS -D - -H "Origin: https://${ITA_WEB_HOST}:5091" "https://${ITA_CDN_HOST}:5090/manifest.json"
   curl -fsS -o /dev/null -w '%{http_code}\n' "https://${ITA_WEB_HOST}:5091/"
   ```

A URL pública entra no bundle durante a compilação. Alterar o domínio da CDN exige recompilar a Web e os builds nativos que usarem essa URL. DNS, certificados, publicação e configuração do proxy dependem do Jefferson e da infraestrutura do Ita.
