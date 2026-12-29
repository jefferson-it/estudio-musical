# CDN e Web locais — 29/12/2026

## PROVADO

O publisher gerou a versão local `2026.12.29.preparing.1` com zero hinos, zero hinários, zero timbres e zero assets. O manifesto marcou `status: "preparing"`.

```sh
CATALOG_VERSION=2026.12.29.preparing.1 docker compose -f compose.catalog.yaml run --build --rm catalog-publisher build
```

O Expo exportou a Web com 3.728 módulos, e os dois contêineres Nginx subiram em loopback no perfil estático.

```sh
EXPO_PUBLIC_HYMN_CDN_BASE_URL=http://127.0.0.1:5090 \
  docker compose --profile production up -d --build catalog-preview studio-web-prod
```

| Comando | Resultado |
| --- | --- |
| `curl -fsS -w '\n%{http_code} %{content_type}\n' http://127.0.0.1:5090/manifest.json` | HTTP 200, `application/json`, versão `2026.12.29.preparing.1` |
| `curl -fsS -w '\n%{http_code}\n' http://127.0.0.1:5090/healthz` | HTTP 200, corpo `ok` |
| `curl -fsS -o /dev/null -w '%{http_code} %{content_type}\n' http://127.0.0.1:5091/` | HTTP 200, `text/html` |
| `curl -fsS --compressed -o /dev/null -w '%{http_code} %{content_type}\n' http://127.0.0.1:5091/_expo/static/js/web/entry-7029eaf605ba5b0683628cf4a6dda4c4.js` | HTTP 200, `application/javascript` |

`ss -ltn 'sport = :8080 or sport = :8082 or sport = :8787 or sport = :5090 or sport = :5091'` listou escuta em `127.0.0.1:5090` e `127.0.0.1:5091`.

## NÃO PROVADO

O catálogo está vazio. Download de assets reais, recuperação offline, audição de timbre baixado, leitura de PDF remoto e operação em aparelho ou navegador dependem da validação do Jefferson. A compilação exportada e o HTTP comprovam a entrega dos arquivos pela Web. A atividade não inclui suíte de testes ou captura visual.

## PENDENTE

Autorizações dos conteúdos, definição de domínios, TLS, CORS externo e execução autorizada no servidor do Ita. Os comandos e valores a preencher estão no [guia de CDN e Web](../../architecture/ita-cdn-handoff.md).
