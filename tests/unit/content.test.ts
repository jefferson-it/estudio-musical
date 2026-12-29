import { aboutDocument } from '@/content/legal/about';
import { cookiesDocument } from '@/content/legal/cookies';
import { legalDocumentOrder, legalDocuments } from '@/content/legal';
import { licensesDocument } from '@/content/legal/licenses';
import { privacyDocument } from '@/content/legal/privacy';
import { termsDocument } from '@/content/legal/terms';
import { LEGAL_VERSION } from '@/content/legal/version';

describe('legal content', () => {
  it('ships the five institutional documents in order, all current and versioned', () => {
    expect(legalDocumentOrder).toEqual(['terms', 'privacy', 'cookies', 'about', 'licenses']);

    for (const id of legalDocumentOrder) {
      const document = legalDocuments[id];
      expect(document.id).toBe(id);
      expect(document.status).toBe('vigente');
      expect(document.version).toBe(LEGAL_VERSION);
      expect(JSON.stringify(document)).not.toMatch(/rascunho|provis[oó]rio|revis[aã]o jur[ií]dica/i);
      expect(document.sections.length).toBeGreaterThan(2);
    }
  });

  it('describes actual local data, microphone use and disabled advertising', () => {
    const privacy = JSON.stringify(privacyDocument);
    expect(privacy).toMatch(/não habilita anúncios/i);
    expect(privacy).toMatch(/LGPD/);
    expect(privacy).toMatch(/armazenamento local/i);
    expect(privacy).toMatch(/microfone/i);
    expect(privacy).toMatch(/não grava esse áudio/i);

    const cookies = cookiesDocument;
    const cookiesText = JSON.stringify(cookies);
    expect(cookiesText).toMatch(/consentimento/i);
    expect(cookiesText).toMatch(/personaliz/i);
    expect(cookiesText).toMatch(/revoga/i);
    expect(cookiesText).toMatch(/não habilita anúncios/i);
  });

  it('credits the original owner, the collaborator and the brand', () => {
    const aboutText = JSON.stringify(aboutDocument);
    expect(aboutText).toMatch(/Leo/);
    expect(aboutText).toMatch(/dono do projeto original/);
    expect(aboutText).toMatch(/Otavio Andre Campos/);
    expect(aboutText).toMatch(/GuaraTech/);
    expect(aboutDocument.links?.[0]?.url).toBe('https://jefferson.app.br/');
  });

  it('lists real third-party components and their licenses', () => {
    const text = JSON.stringify(licensesDocument);
    expect(text).toMatch(/Expo 58\.1\.5 — MIT/);
    expect(text).toMatch(/Expo Router 58\.1\.2 — MIT/);
    expect(text).toMatch(/lucide-react-native 1\.96\.0 — ISC/);
    expect(text).toMatch(/phosphor-react-native 3\.0\.6 — MIT/);
    expect(text).toMatch(/react-native-svg 15\.16\.0 — MIT/);
    expect(text).toMatch(/expo-linear-gradient 58\.0\.4 — MIT/);
    expect(text).toMatch(/@expo-google-fonts\/manrope 0\.4\.3 — MIT/);
    expect(text).toMatch(/Manrope — SIL Open Font License 1\.1/);
    expect(text).toMatch(/família Manrope/);
  });

  it('keeps terms aligned with the acceptance behavior', () => {
    const terms = JSON.stringify(termsDocument);
    expect(terms).toMatch(/Fechar a janela ou escolher “Recusar por agora” não registra aceite/);
    expect(terms).toMatch(/nova versão/);
  });
});
