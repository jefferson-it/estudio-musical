/**
 * Ponto único de consentimento de publicidade.
 *
 * Na Fase 1 não existe SDK de anúncios nem de consentimento: o adaptador
 * desligado informa que anúncios estão desativados e nega qualquer solicitação
 * de anúncio. Ao integrar AdMob + UMP, registre um novo adaptador no bootstrap
 * do app (por exemplo, em `src/app/_layout.tsx`) antes de inicializar anúncios.
 */

export type AdsConsentStatus =
  | 'not_requested'
  | 'required'
  | 'obtained'
  | 'not_required'
  | 'unknown';

export type AdsConsentSnapshot = {
  /** Se o build atual tem anúncios habilitados. */
  adsEnabled: boolean;
  /** Estado do consentimento segundo o provedor (UMP, no futuro). */
  status: AdsConsentStatus;
  /** Porteiro único: nenhuma chamada de anúncio deve ocorrer com `false`. */
  canRequestAds: boolean;
  /** Se a opção "Privacidade e anúncios" deve aparecer nas Configurações. */
  privacyOptionsRequired: boolean;
};

export interface AdsConsentAdapter {
  getSnapshot: () => Promise<AdsConsentSnapshot>;
  /** No futuro: carrega o formulário UMP e retorna o estado atualizado. */
  requestConsentInfo: () => Promise<AdsConsentSnapshot>;
  /** No futuro: reabre o formulário para alterar ou revogar a escolha. */
  showPrivacyOptions: () => Promise<AdsConsentSnapshot>;
}

export const ADS_ENABLED_IN_THIS_BUILD = false as const;

export const DISABLED_ADS_CONSENT_SNAPSHOT: AdsConsentSnapshot = Object.freeze({
  adsEnabled: false,
  status: 'not_required',
  canRequestAds: false,
  privacyOptionsRequired: false,
});

export const disabledAdsConsentAdapter: AdsConsentAdapter = {
  getSnapshot: async () => ({ ...DISABLED_ADS_CONSENT_SNAPSHOT }),
  requestConsentInfo: async () => ({ ...DISABLED_ADS_CONSENT_SNAPSHOT }),
  showPrivacyOptions: async () => ({ ...DISABLED_ADS_CONSENT_SNAPSHOT }),
};

let activeAdapter: AdsConsentAdapter = disabledAdsConsentAdapter;

export function getAdsConsentAdapter(): AdsConsentAdapter {
  return activeAdapter;
}

/**
 * Troca o adaptador ativo. Só deve ser usado pelo bootstrap (ou por testes)
 * ao plugar um provedor real; na Fase 1 nada chama esta função em produção.
 */
export function setAdsConsentAdapter(adapter: AdsConsentAdapter): void {
  activeAdapter = adapter;
}
