import { SITE_URL } from '@/constants/identity';
import type { LegalDocument } from '@/content/legal/types';
import {
  LEGAL_UPDATED_AT_LABEL,
  LEGAL_VERSION,
  LEGAL_VERSION_LABEL,
} from '@/content/legal/version';

export const aboutDocument: LegalDocument = {
  id: 'about',
  title: 'Sobre e créditos',
  shortTitle: 'Sobre e créditos',
  version: LEGAL_VERSION,
  versionLabel: LEGAL_VERSION_LABEL,
  updatedAtLabel: LEGAL_UPDATED_AT_LABEL,
  status: 'vigente',
  summary:
    'O Estúdio Musical é um projeto independente da GuaraTech para estudo musical, com partituras, teclado e ferramentas de apoio. Não é um aplicativo oficial da CCB nem possui vínculo institucional com a igreja.',
  sections: [
    {
      heading: 'O que o Estúdio Musical quer ser',
      paragraphs: [
        'A proposta é reunir partituras, reprodução com vozes, instrumentos e oitavas escolhíveis, metrônomo e afinador em um único lugar, com leveza e leitura confortável.',
        'O piano é o instrumento padrão do teclado. A disponibilidade de partituras, hinários e timbres do catálogo depende das autorizações dos respectivos titulares.',
      ],
    },
    {
      heading: 'Marca e origem',
      paragraphs: [
        'Estúdio Musical é um projeto da marca GuaraTech. A identidade visual foi inspirada no projeto original de Leo; esta é uma reconstrução independente, feita do zero, sem reutilização do código do aplicativo anterior.',
      ],
    },
    {
      heading: 'Independência institucional',
      paragraphs: [
        'Este projeto não tem relação institucional com a Congregação Cristã no Brasil (CCB): não é oficial, não é mantido, aprovado, patrocinado ou vinculado à CCB. A referência a hinos e ao contexto musical não representa endosso da instituição. Os créditos e as responsabilidades de cada participante estão descritos abaixo.',
      ],
    },
    {
      heading: 'Créditos e desenvolvimento',
      bullets: [
        'Leo — dono do projeto original.',
        'Otavio Andre Campos — auxiliar do projeto.',
        'Jefferson — desenvolvedor do Estúdio Musical.',
        'GuaraTech — responsável pelo projeto Estúdio Musical.',
        'Contato institucional da GuaraTech: jeff.silvadsouza@gmail.com.',
      ],
    },
    {
      heading: 'Tecnologia',
      paragraphs: [
        'Aplicativo multiplataforma feito com React Native, Expo e dev client, em TypeScript, com navegação por Expo Router. A mesma base de código atende Android, iOS e web.',
      ],
    },
    {
      heading: 'Estado do projeto',
      paragraphs: [
        'O aplicativo está em desenvolvimento contínuo. A disponibilidade de hinários, partituras e outros materiais depende da confirmação dos direitos e das autorizações aplicáveis a cada conteúdo.',
      ],
    },
  ],
  links: [
    { label: 'Contato GuaraTech: jeff.silvadsouza@gmail.com', url: 'mailto:jeff.silvadsouza@gmail.com' },
    { label: 'Portfólio do desenvolvedor (jefferson.app.br)', url: SITE_URL },
    { label: 'Instagram · Leo', url: 'https://instagram.com/leo_bianchini1' },
    { label: 'Instagram · Otavio Andre Campos', url: 'https://instagram.com/o_tavio.ac' },
    { label: 'Instagram · Jefferson', url: 'https://instagram.com/jeff.silva_souza' },
  ],
};
