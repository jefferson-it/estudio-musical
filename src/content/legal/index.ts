import { aboutDocument } from '@/content/legal/about';
import { cookiesDocument } from '@/content/legal/cookies';
import { licensesDocument } from '@/content/legal/licenses';
import { privacyDocument } from '@/content/legal/privacy';
import { termsDocument } from '@/content/legal/terms';
import type { LegalDocument, LegalDocumentId } from '@/content/legal/types';

export const legalDocuments: Record<LegalDocumentId, LegalDocument> = {
  terms: termsDocument,
  privacy: privacyDocument,
  cookies: cookiesDocument,
  about: aboutDocument,
  licenses: licensesDocument,
};

export const legalDocumentOrder: readonly LegalDocumentId[] = [
  'terms',
  'privacy',
  'cookies',
  'about',
  'licenses',
];

export type { LegalDocument, LegalDocumentId };
