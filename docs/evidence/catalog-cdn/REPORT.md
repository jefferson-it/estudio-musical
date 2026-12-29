# Relatório — catálogo estático independente de provedor

Data: 29/12/2026. Escopo: cliente de catálogo, geração Docker de diretório estático e servidor Nginx local para preview. Nenhuma publicação pública ou contratação de hospedagem foi realizada.

## PROVADO

- Contrato do manifesto versionado (schemaVersion 1), IDs únicos, paths canônicos, tamanho, MIME e SHA-256; rejeição de traversal, metadados inválidos e hashes inválidos.
- SHA-256 TypeScript com vetores conhecidos.
- Download sob demanda, validação de tamanho/hash antes de cache, cache por versão, fallback de manifesto offline e PDF opcional sob demanda (testes unitários).
- `npx @expo/agent-cli typecheck` — exit 0, sem erros de tipo.
- `npx @expo/agent-cli lint` — exit 0.
- `npm test -- --runInBand --silent` — 23 suítes, 190 testes, exit 0.
- `docker compose -f compose.catalog.yaml --profile preview config --quiet` — exit 0.
- `docker compose -f compose.catalog.yaml build catalog-publisher` — imagem construída sem AWS CLI ou cliente S3.
- Publisher Docker com fixture sintética: manifesto, caminhos, tamanho e SHA-256 conferidos independentemente; saída `FIXTURE_MANIFEST_PATH_SIZE_SHA256_OK`.
- Preview Nginx: `/healthz` e `/manifest.json` responderam HTTP 200; asset MXL sintético respondeu HTTP 200 com MIME `application/vnd.recordare.musicxml`, CORS de leitura, `nosniff` e `Cache-Control: public, max-age=31536000, immutable`; listagem de diretório respondeu 404. Container parado ao fim do teste.
- Build final do catálogo vazio após remover fixture: manifesto contém zero hinos; nenhum conteúdo musical foi incluído.
- `.env` local com permissão 600, contendo apenas URL pública vazia e versão do catálogo.

## NÃO PROVADO

- Integração do serviço às telas/fluxo de seleção e leitura do Estúdio.
- Adaptador `expo-file-system` em aparelho físico; cache offline Web.
- PDF integrado, interpretação semântica completa e MXL DEFLATE nativo.
- Hospedagem pública, HTTPS, domínio, disponibilidade, limites de tráfego e desempenho da plataforma final (ainda não escolhida).

## PENDENTE

- Escolher hospedagem estática econômica com HTTPS e limites adequados a armazenamento/tráfego.
- Definir URL pública final e configurar `EXPO_PUBLIC_HYMN_CDN_BASE_URL` no build do app.
- Fornecer conteúdo musical e comprovação de direitos/licenças antes de qualquer publicação.
- Integrar o catálogo ao fluxo visual e validar Android real.

## Segurança e escopo

- Publisher não contém upload de fornecedor, credenciais, bucket ou API de armazenamento; gera apenas arquivos estáticos.
- Nenhum domínio, conta, segredo ou credencial foi criado/inventado.
- Nenhum conteúdo musical foi publicado; fixture sintética foi removida.
- `android/` e `ios/` não foram editados manualmente.
- Não foi inicializado Git, nem realizado commit/push/deploy.
