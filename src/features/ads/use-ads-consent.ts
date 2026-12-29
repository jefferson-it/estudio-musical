import { useEffect, useState } from 'react';

import {
  DISABLED_ADS_CONSENT_SNAPSHOT,
  getAdsConsentAdapter,
  type AdsConsentSnapshot,
} from '@/features/ads/ads-consent';

export function useAdsConsent(): AdsConsentSnapshot {
  const [snapshot, setSnapshot] = useState<AdsConsentSnapshot>(() => ({
    ...DISABLED_ADS_CONSENT_SNAPSHOT,
  }));

  useEffect(() => {
    let active = true;

    getAdsConsentAdapter()
      .getSnapshot()
      .then((next) => {
        if (active) setSnapshot(next);
      })
      .catch(() => {
        if (active) setSnapshot({ ...DISABLED_ADS_CONSENT_SNAPSHOT });
      });

    return () => {
      active = false;
    };
  }, []);

  return snapshot;
}
