import {
  ADS_ENABLED_IN_THIS_BUILD,
  DISABLED_ADS_CONSENT_SNAPSHOT,
  disabledAdsConsentAdapter,
  getAdsConsentAdapter,
  setAdsConsentAdapter,
} from '@/features/ads/ads-consent';

describe('ads consent adapter (phase 1)', () => {
  it('keeps ads disabled and never allows an ad request', async () => {
    expect(ADS_ENABLED_IN_THIS_BUILD).toBe(false);

    const adapter = getAdsConsentAdapter();
    const snapshot = await adapter.getSnapshot();

    expect(snapshot).toEqual({
      adsEnabled: false,
      status: 'not_required',
      canRequestAds: false,
      privacyOptionsRequired: false,
    });
    await expect(adapter.requestConsentInfo()).resolves.toEqual(DISABLED_ADS_CONSENT_SNAPSHOT);
    await expect(adapter.showPrivacyOptions()).resolves.toEqual(DISABLED_ADS_CONSENT_SNAPSHOT);
  });

  it('returns copies so callers cannot mutate the shared snapshot', async () => {
    const first = await disabledAdsConsentAdapter.getSnapshot();
    first.canRequestAds = true;

    const second = await disabledAdsConsentAdapter.getSnapshot();
    expect(second.canRequestAds).toBe(false);
    expect(DISABLED_ADS_CONSENT_SNAPSHOT.canRequestAds).toBe(false);
  });

  it('lets the bootstrap swap the adapter', async () => {
    const replacement = {
      getSnapshot: async () => ({ ...DISABLED_ADS_CONSENT_SNAPSHOT }),
      requestConsentInfo: jest.fn(async () => ({ ...DISABLED_ADS_CONSENT_SNAPSHOT })),
      showPrivacyOptions: jest.fn(async () => ({ ...DISABLED_ADS_CONSENT_SNAPSHOT })),
    };

    setAdsConsentAdapter(replacement);
    try {
      await getAdsConsentAdapter().requestConsentInfo();
      expect(replacement.requestConsentInfo).toHaveBeenCalledTimes(1);
    } finally {
      setAdsConsentAdapter(disabledAdsConsentAdapter);
    }
  });
});
