import type { LegalDocument } from '@/content/legal/types';
import {
  LEGAL_UPDATED_AT_LABEL,
  LEGAL_VERSION,
  LEGAL_VERSION_LABEL,
  PROVISIONAL_NOTICE,
} from '@/content/legal/version';

export const termsDocument: LegalDocument = {
  id: 'terms',
  title: 'Termos de Uso',
  shortTitle: 'Termos de Uso',
  version: LEGAL_VERSION,
  versionLabel: LEGAL_VERSION_LABEL,
  updatedAtLabel: LEGAL_UPDATED_AT_LABEL,
  status: 'provisorio',
  notice: PROVISIONAL_NOTICE,
  summary:
    'Este rascunho descreve os temas que os Termos de Uso definitivos deverão tratar. Ele registra o aceite da versão provisória e será substituído por um texto revisado antes da oferta comercial do aplicativo.',
  sections: [
    {
      heading: '1. Objeto do aplicativo',
      paragraphs: [
        'O Estúdio Musical é um aplicativo em desenvolvimento pela marca GuaraTech para estudo de hinos e conteúdo musical. Nesta primeira fase, estão disponíveis apenas a fundação do app, as preferências locais e os documentos institucionais.',
        'Partituras, catálogo de hinos, reprodução de áudio, metrônomo e afinador ainda não foram implementados e serão objeto de termos próprios ou de uma revisão deste documento quando entrarem em operação.',
      ],
    },
    {
      heading: '2. Uso do aplicativo',
      paragraphs: [
        'O uso pretendido é pessoal e educacional. Regras definitivas sobre idade mínima, uso por menores, uso comercial e responsabilidades do usuário ainda precisam ser redigidas e validadas juridicamente.',
      ],
    },
    {
      heading: '3. Conteúdo musical e propriedade intelectual',
      paragraphs: [
        'A marca GuaraTech, a identidade visual e o código desta reconstrução pertencem aos seus respectivos titulares. Créditos ao projeto original e a terceiros são apresentados na tela “Sobre e créditos”.',
        'A origem, as autorizações e as licenças de hinos, partituras, gravações e outros conteúdos que vierem a ser distribuídos deverão ser documentadas antes de qualquer disponibilização.',
      ],
    },
    {
      heading: '4. Disponibilidade e limitações',
      paragraphs: [
        'O aplicativo está em desenvolvimento e pode mudar, apresentar falhas ou ficar indisponível. Não há, nesta fase, compromisso definitivo de disponibilidade contínua, ausência de erros ou adequação a uma finalidade específica.',
      ],
    },
    {
      heading: '5. Aceite e versionamento',
      paragraphs: [
        'O aceite é solicitado no primeiro uso e fica registrado apenas neste aparelho, junto com a versão aceita e a data e hora do registro. Fechar ou recusar a janela não registra aceite.',
        'Se este documento passar a ter uma nova versão, o app solicitará um novo aceite antes de considerar os Termos atualizados como aceitos.',
      ],
    },
    {
      heading: '6. Privacidade e contato',
      paragraphs: [
        'O tratamento de dados nesta fase está resumido na Política de Privacidade e na Política de Cookies. Canais oficiais de atendimento e foro competente ainda não foram definidos e deverão constar da versão definitiva.',
      ],
    },
    {
      heading: '7. Próxima revisão',
      paragraphs: [
        'Antes de publicar o aplicativo em lojas ou iniciar oferta comercial, este texto deverá passar por revisão jurídica e receber versão definitiva, com data e histórico de alterações.',
      ],
    },
  ],
};
