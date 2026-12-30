# Estúdio Musical: catálogo, estante e paleta

Data: 30/12/2026

## Mudanças desta entrega

- O app consulta `https://sm-cdn.jefferson.app.br/manifest.json`; `EXPO_PUBLIC_HYMN_CDN_BASE_URL` permite substituir o endereço em configuração de build. O bundle não referencia `assets/catalog` e leva somente um manifesto vazio de contingência.
- A estante separa os itens por tonalidade, normaliza e ordena os metadados uma vez por manifesto e renderiza os resultados com `FlatList` limitada por janela.
- Scores e interpretação usam cache separado por versão do manifesto e caminho do asset. Tamanho e SHA-256 são validados. O marcador de uso renova a validade por 30 dias; item expirado tenta baixar uma cópia verificada e, se a rede falhar, retorna mensagem clara sem remover outros itens.
- PDF de hinário completo requer confirmação após mostrar o tamanho. O download reporta bytes/progresso e pode ser cancelado. Configurações informa e apaga apenas PDFs do cache. Não há download automático de PDF.
- A paleta escura usa fundo grafite, superfícies separadas e cores de acento neutras. Tema personalizado, prévia e confirmação pendente permanecem no fluxo existente.

## Provas e limites

| Cenário | Status | Prova |
| --- | --- | --- |
| Remover catálogo musical do bundle | PROVADO | `du -sh assets` antes: `242M` em `assets/catalog`; depois de remover `assets/catalog`: `du -sb assets` = `1746427` bytes. `bundled-assets.ts` agora exporta mapa vazio. |
| Manifesto e validação por asset | PROVADO no código | `catalog-service.ts` consulta HTTPS, valida o modelo do manifesto e compara tamanho e SHA-256 antes de mover qualquer arquivo para o cache ativo. A resposta atual da CDN não foi consultada neste ambiente. |
| Cache renovado por uso por até 30 dias | PROVADO no código | `catalog-service.ts` grava/renova `.used-at`, considera `modifiedAtMs` em cache legado e preserva o cache antigo se a renovação falha. |
| Estante com 486 resultados por tonalidade | NÃO PROVADO em tela | A lista usa `FlatList`, janelas de renderização e índice pré-computado por tonalidade. Rolagem, busca e troca de tonalidade precisam de homologação no aparelho do Jefferson. |
| Download explícito de PDF, tamanho, progresso e cancelar | PROVADO no código | Confirmação usa `sizeBytes`; o runtime nativo/Web aceita `AbortSignal` e envia bytes escritos. Não foi validado em aparelho real. |
| Apagar PDFs e mostrar ocupação | NÃO PROVADO em aparelho | Implementado para cache de arquivos instalado; a tela e a limpeza nativas aguardam homologação. A Web informa que a limpeza gerenciada fica no app instalado. |
| Paleta escura e personalização | PROVADO por teste de tokens | `npm test -- --runInBand tests/unit/catalog.test.ts tests/unit/settings.test.ts`: 2 suítes, 31 testes passaram. Contraste renderizado em aparelho não medido. |
| Typecheck e lint | PROVADO | `npm run typecheck` e `npm run lint` concluíram sem erros. |
| APK e AAB após alteração | PENDENTE | `rtk proxy ./android/gradlew -p android assembleRelease bundleRelease --offline` retornou `java.io.FileNotFoundException: /home/jefferson/.gradle/wrapper/dists/gradle-9.4.1-bin/arn2x92ynaizyzdaamcbpbhtj/gradle-9.4.1-bin.zip.lck (Read-only file system)`. Não há AAB/APK pós-alteração no diretório. |

## Tamanhos disponíveis

| Artefato | Antes | Depois |
| --- | ---: | ---: |
| Pasta `assets/` | `242M` (a medição de entrada apontava `assets/catalog`) | `1746427` bytes (`du -sb assets`) |
| APK | Evidência histórica da Fase 1: `100216592` bytes (96 MB); não há APK da árvore imediatamente anterior para comparação | Não medido; build bloqueado pelo sandbox |
| AAB | Não localizado | Não medido; build bloqueado pelo sandbox |

A medição histórica do APK está em `docs/evidence/phase-1/verificacao.txt` e antecede a incorporação do catálogo, por isso não representa um APK imediatamente anterior a esta remoção. O sandbox não permite gravar no Gradle Home do usuário. Para gerar ambos fora dele, em fish:

```fish
cd /home/jefferson/Desktop/projetos/StudioMusic
./android/gradlew -p android assembleRelease bundleRelease
```

O commit local foi solicitado e preparado, mas o sandbox também bloqueou a escrita no índice Git: `fatal: Unable to create '/home/jefferson/Desktop/projetos/StudioMusic/.git/index.lock': Read-only file system`. Não há hash de commit nesta execução. Fora do sandbox, em fish:

```fish
cd /home/jefferson/Desktop/projetos/StudioMusic
git add -A; and git commit -m "feat: move hymn catalog to CDN"
```

## Testes gerais

`npm test -- --runInBand` executou 27 suítes: 17 passaram e 10 falharam (190 passaram, 32 falharam de 222). As falhas remanescentes incluem resolução musical, áudio, conteúdo institucional, atalhos e preferências de layout. Os dois testes ligados a esta mudança foram atualizados na suíte existente e passaram no comando focado registrado acima. Não foi criada suíte de testes.

## Homologação pendente

Jefferson precisa validar no Android real: rolagem dos 486 itens sem engasgo; busca por número/título; troca rápida entre tonalidades; abertura online, cache offline válido e cache expirado sem rede; download/cancelamento/remoção de PDF; aparência e contraste nos dois temas. Nenhum desses cenários foi declarado validado em aparelho real.
