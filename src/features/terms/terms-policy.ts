import { LEGAL_VERSION } from '@/content/legal/version';

export const CURRENT_TERMS_VERSION = LEGAL_VERSION;

export type TermsAcceptance = {
  version: string;
  acceptedAt: string;
};

/**
 * O aceite só vale para a versão exata que foi aceita.
 * Versão ausente, diferente ou registro inválido exigem novo aceite.
 */
export function needsTermsAcceptance(
  acceptance: TermsAcceptance | null,
  currentVersion: string = CURRENT_TERMS_VERSION,
): boolean {
  return !acceptance || acceptance.version !== currentVersion;
}

export function sanitizeTermsAcceptance(value: unknown): TermsAcceptance | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  const candidate = value as Record<string, unknown>;
  const { version, acceptedAt } = candidate;

  if (typeof version !== 'string' || version.trim().length === 0) {
    return null;
  }

  if (typeof acceptedAt !== 'string' || Number.isNaN(Date.parse(acceptedAt))) {
    return null;
  }

  return { version, acceptedAt };
}

export function createTermsAcceptance(
  version: string = CURRENT_TERMS_VERSION,
  now: Date = new Date(),
): TermsAcceptance {
  return { version, acceptedAt: now.toISOString() };
}

export function formatAcceptanceDate(isoDate: string): string {
  const date = new Date(isoDate);

  if (Number.isNaN(date.getTime())) {
    return 'data inválida';
  }

  const pad = (value: number) => String(value).padStart(2, '0');

  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} às ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}
