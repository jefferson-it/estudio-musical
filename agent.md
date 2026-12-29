# agent.md — Studio Music (Fase 1 concluída · Fase 2 parcial)

Mapa enxuto para agentes. Leia também `README.md` e as regras de `AGENTS.md`.

## Estado

- Fase 1 (Fundação) concluída em código, testes e APK Android de release. Fase 2 parcialmente implementada; consulte docs/evidence/phase-2/verificacao.txt.
- Não há repositório Git inicializado; não commitar nem fazer push sem aprovação.
- `android/` é gerado por `npx expo prebuild --platform android`; nunca editar à mão.

## Regras do projeto

- Instalar pacotes com `npx @expo/agent-cli install <pkg>`.
- Antes de concluir: `npx @expo/agent-cli typecheck`, `npx expo lint`, `npm test`.
- `src/app/` contém apenas rotas finas; lógica vive em `src/screens`, `src/features`, `src/components`.
- Testes ficam em `tests/` (nunca dentro de `src/app/`).
- Textos institucionais são provisórios e versionados em `src/content/legal/version.ts` (`LEGAL_VERSION`). Mudou a versão → o aceite volta a ser pedido e os testes de conteúdo/termos precisam ser revistos.
- Não adicionar SDK de anúncios, UMP real ou permissões de publicidade/microfone nesta fase. O único ponto de entrada futuro é `src/features/ads/ads-consent.ts`; `AD_ID` e permissões herdadas desnecessárias estão bloqueados em `app.json` (`android.blockedPermissions`).
- Não embutir catálogo, MusicXML, PDF ou SoundFont: o catálogo será hospedado como arquivos estáticos HTTPS, sem VPS ou API proprietária, com manifesto versionado e cache offline.
- Reprodução futura deve ser um motor independente da tela (ver `src/features/playback/README.md`).

## Onde está cada coisa

| Assunto | Arquivo |
| --- | --- |
| Identidade, marca, créditos | `src/constants/identity.ts` |
| Tokens de cor, espaço, borda | `src/theme/tokens.ts` |
| Tipografia e escala de texto | `src/theme/typography.ts` |
| Preferências e tema | `src/features/settings/*` |
| Termos, aceite e política | `src/features/terms/*` |
| Janela de aceite | `src/components/terms-gate.tsx` |
| Documentos e versão legal | `src/content/legal/*` |
| Anúncios (desligado) | `src/features/ads/*` |
| Rotas | `src/app/**` |
| Telas | `src/screens/**` |
| Testes | `tests/unit/*`, `tests/integration/app.test.tsx` |
| Configuração Expo | `app.json` |
| Mock de storage/eventos | `jest.setup.ts` |

## Comandos úteis

```bash
npx @expo/agent-cli typecheck
npx expo lint
npx jest --runInBand
npx expo export --platform web
npx expo prebuild --platform android --no-install
cd android && ./gradlew assembleRelease
```

## Armadilhas conhecidas

- RNTL 14: `fireEvent.*` é assíncrono — sempre `await fireEvent...`; caso contrário ocorre `overlapping act()`.
- `lucide-react-native` é ESM; o Jest mapeia para `dist/cjs` em `package.json`.
- `renderRouter('./src/app')` recebe o caminho do app real; não mover testes para `src/app`.
- Remontar o router após navegar pode manter estado global do Expo Router nos testes; prefira validar persistência com um render novo e armazenamento semeado.
