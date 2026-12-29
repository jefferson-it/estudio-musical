export type LegalDocumentId = 'terms' | 'privacy' | 'cookies' | 'about' | 'licenses';

export type LegalLink = {
  label: string;
  url: string;
};

export type LegalSection = {
  heading: string;
  paragraphs?: readonly string[];
  bullets?: readonly string[];
};

export type LegalDocument = {
  id: LegalDocumentId;
  title: string;
  shortTitle: string;
  version: string;
  versionLabel: string;
  updatedAtLabel: string;
  status: 'provisorio';
  notice: string;
  summary: string;
  sections: readonly LegalSection[];
  links?: readonly LegalLink[];
};
