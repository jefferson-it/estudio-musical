# CDN e Web no servidor do Ita

O Compose serve a CDN estática em `127.0.0.1:5090` e a Web em `127.0.0.1:5091`. O perfil `production` usa Nginx para os dois serviços. A Web de desenvolvimento e a build estática usam a mesma porta, em execuções alternadas. O catálogo local fica em **preparação** enquanto o manifesto tiver zero assets autorizados.

## Desenvolvimento local

Para gerar outro manifesto local, use um identificador novo em `CATALOG_VERSION`. A primeira geração cria `.catalog-dist/`, o manifesto ativo e o arquivo imutável da versão.

```sh
mkdir -p .catalog-dist
CATALOG_VERSION=VERSAO_NOVA CATALOG_UID="$(id -u)" CATALOG_GID="$(id -g)" npm run catalog:build
npm run catalog:up
docker compose up -d --build studio-web
curl -fsS http://127.0.0.1:5090/manifest.json
curl -fsS http://127.0.0.1:5090/healthz
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:5091/
```

Para executar a mesma configuração de contêineres da entrega do Ita, localmente, encerre primeiro os dois serviços acima e informe a URL de loopback para a compilação:

```sh
docker compose stop studio-web
npm run catalog:down
EXPO_PUBLIC_HYMN_CDN_BASE_URL=http://127.0.0.1:5090 \
  docker compose --profile production up -d --build catalog-preview studio-web-prod
```

## Conteúdo autorizado

O publisher lê somente as pastas de entrada local em `catalog-source/`. O formato dos hinos, PDFs completos e amostras de timbre está no [README do catálogo privado](../../catalog-source/README.md). Confira as autorizações de cada item antes de colocá-lo ali. Hinos exigem `score.mxl` e `interpretation.json`. PDF por hino, PDF de hinário e amostras de timbre são baixados sob demanda.

Use o [guia de preparo dos hinários](hymnal-preparation.md) para revisar a estrutura musical e as referências da camada de interpretação.

Para preservar instalações offline, copie toda a árvore `versions/` e promova o novo `manifest.json` somente depois que os assets da nova versão estiverem disponíveis. A saída local já adota essa ordem. Uma mudança de conteúdo exige uma nova `CATALOG_VERSION`. A saída contém tamanho e SHA-256 por asset. Distribua somente `.catalog-dist/` com os assets cuja publicação foi autorizada.

## Handoff para Jefferson

1. Escolha os valores públicos `ITA_CDN_HOST` e `ITA_WEB_HOST`. Aponte o DNS dos dois nomes ao proxy do Ita, preencha `ITA_PROXY_BIND_IP` com o IP de interface usado pelo proxy para acesso externo e providencie certificados TLS para ambos os nomes. Os caminhos no proxy são `ITA_CDN_TLS_CERT`, `ITA_CDN_TLS_KEY`, `ITA_WEB_TLS_CERT` e `ITA_WEB_TLS_KEY`. Autorize TCP 5090 e 5091 na rede conforme o acesso que o Ita aprovar.
2. Na cópia do projeto no servidor do Ita, disponibilize `.catalog-dist/` com a saída autorizada. Se os serviços de desenvolvimento ou de catálogo separado estiverem ocupando as portas nesse host, encerre-os com `docker compose stop studio-web` e `npm run catalog:down`.
3. No host, com `ITA_CDN_HOST` preenchido e exportado, execute da raiz da cópia do projeto:

   ```sh
   EXPO_PUBLIC_HYMN_CDN_BASE_URL="https://${ITA_CDN_HOST:?preencha ITA_CDN_HOST}:5090" \
     docker compose --profile production up -d --build catalog-preview studio-web-prod
   curl -fsS http://127.0.0.1:5090/manifest.json
   curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:5091/
   ```

4. Encaminhe `https://ITA_CDN_HOST:5090` para `http://127.0.0.1:5090` e `https://ITA_WEB_HOST:5091` para `http://127.0.0.1:5091` no proxy HTTPS do Ita. Use um IP de interface externo para as duas escutas TLS. O Docker já usa o loopback nessas mesmas portas. No destino CDN, use `https://ITA_WEB_HOST:5091` como origem CORS permitida. Preserve GET, HEAD, OPTIONS, o cabeçalho Range e os cabeçalhos de cache e de intervalo devolvidos pelo serviço. Com Nginx no host, a configuração abaixo é um modelo para os dois vhosts. Substitua os marcadores entre sinais de menor e maior antes de instalar pelo mecanismo já usado no Ita.

   ```nginx
   server {
       listen <ITA_PROXY_BIND_IP>:5090 ssl;
       server_name <ITA_CDN_HOST>;
       ssl_certificate <ITA_CDN_TLS_CERT>;
       ssl_certificate_key <ITA_CDN_TLS_KEY>;

       location / {
           proxy_pass http://127.0.0.1:5090;
           proxy_set_header Host $host;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_hide_header Access-Control-Allow-Origin;
           add_header Access-Control-Allow-Origin "https://<ITA_WEB_HOST>:5091" always;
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

5. Com o proxy Nginx já configurado, valide a configuração com `nginx -t` antes de fazer o reload pelo mecanismo do Ita. A partir de um cliente externo, confira as duas URLs, o estado do manifesto e o cabeçalho CORS:

   ```sh
   curl -fsS -D - -H "Origin: https://${ITA_WEB_HOST}:5091" "https://${ITA_CDN_HOST}:5090/manifest.json"
   curl -fsS -o /dev/null -w '%{http_code}\n' "https://${ITA_WEB_HOST}:5091/"
   ```

A URL pública entra no bundle durante a compilação. Alterar o domínio da CDN exige recompilar a Web e os builds nativos que usarem essa URL. DNS, certificados, publicação e configuração do proxy dependem do Jefferson e da infraestrutura do Ita.
