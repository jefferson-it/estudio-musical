import type { LegalDocument } from '@/content/legal/types';
import {
  LEGAL_UPDATED_AT_LABEL,
  LEGAL_VERSION,
  LEGAL_VERSION_LABEL,
  PROVISIONAL_NOTICE,
} from '@/content/legal/version';

export const privacyDocument: LegalDocument = {
  id: 'privacy',
  title: 'Política de Privacidade',
  shortTitle: 'Política de Privacidade',
  version: LEGAL_VERSION,
  versionLabel: LEGAL_VERSION_LABEL,
  updatedAtLabel: LEGAL_UPDATED_AT_LABEL,
  status: 'provisorio',
  notice: PROVISIONAL_NOTICE,
  summary:
    'Esta política descreve, em caráter provisório, quais dados o Estúdio Musical trata na Fase 1 e quais temas deverão ser detalhados antes de novos recursos entrarem em operação.',
  sections: [
    {
      heading: '1. Dados tratados nesta fase',
      paragraphs: [
        'O app armazena somente neste aparelho: tema, tamanho do texto, alto contraste, preferência por reduzir animações, versão dos Termos aceita e data e hora do aceite.',
        'Nesta fase não há cadastro, login, perfil ou envio desses dados para servidores do Estúdio Musical.',
      ],
    },
    {
      heading: '2. Dados que ainda não são coletados',
      paragraphs: [
        'A Fase 1 não coleta localização, contatos, microfone, fotos, identificadores de publicidade nem dados de uso por ferramentas de analytics. O app também não inclui SDK de anúncios.',
      ],
    },
    {
      heading: '3. Recursos futuros',
      bullets: [
        'Catálogo em CDN: a busca por hinos e manifestos poderá registrar dados técnicos de conexão, como endereço IP e identificadores de rede, nos servidores do provedor de infraestrutura.',
        'Afinador: o microfone só deverá ser acessado quando o recurso existir e após permissão do sistema operacional.',
        'Reprodução de áudio e conteúdo em segundo plano: notificações e controles poderão tratar dados técnicos necessários à reprodução.',
        'Publicidade: caso anúncios sejam adotados, o consentimento aplicável deverá ser obtido antes do uso de identificadores ou dados para personalização.',
      ],
    },
    {
      heading: '4. Publicidade e consentimento',
      paragraphs: [
        'Na Fase 1 não há anúncios nem SDK de publicidade. Se isso mudar, esta política e a Política de Cookies serão atualizadas e o app deverá oferecer as escolhas de consentimento exigidas pela legislação aplicável antes de qualquer anúncio personalizado.',
      ],
    },
    {
      heading: '5. Armazenamento local e exclusão',
      paragraphs: [
        'As preferências e o aceite ficam no armazenamento local do aplicativo. Limpar os dados do app ou desinstalá-lo apaga essas informações do aparelho.',
      ],
    },
    {
      heading: '6. Direitos do titular e contato',
      paragraphs: [
        'A versão definitiva deverá explicar como exercer os direitos previstos na Lei Geral de Proteção de Dados (LGPD) e indicar um canal oficial de contato. Nenhum canal de privacidade foi publicado nesta fase.',
      ],
    },
    {
      heading: '7. Revisão desta política',
      paragraphs: [
        'Este texto é provisório e será revisado antes do lançamento comercial e sempre que um novo recurso que trate dados pessoais for ativado.',
      ],
    },
  ],
};
