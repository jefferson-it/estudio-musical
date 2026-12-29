# Publicidade e consentimento (Fase 1: desligado)

- Nenhum SDK de anúncios ou de consentimento está instalado.
- `ads-consent.ts` é o único ponto de entrada futuro para AdMob + UMP.
- `ADS_ENABLED_IN_THIS_BUILD === false`; `canRequestAds` é sempre `false`.
- Nenhuma chamada de anúncio deve acontecer enquanto `canRequestAds` for `false`.

## Ao integrar AdMob + UMP

1. Adicionar os SDKs e configurar os IDs no build (nunca no código-fonte).
2. Implementar `AdsConsentAdapter` com UMP (`requestConsentInfo`, `showPrivacyOptions`, `canRequestAds`).
3. Registrar o adaptador no bootstrap antes de inicializar o SDK de anúncios.
4. Chamar `requestConsentInfo` antes de qualquer `loadAd`; se `privacyOptionsRequired`, exibir a opção de privacidade em Configurações.
5. Atualizar Termos, Privacidade e Cookies, incrementar a versão legal e revisar as permissões do manifesto (incluindo `AD_ID`).
6. Só então remover o bloqueio de `AD_ID` em `app.json`, se ele for realmente necessário.
