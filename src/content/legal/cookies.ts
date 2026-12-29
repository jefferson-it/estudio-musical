import type { LegalDocument } from '@/content/legal/types';
import {
  LEGAL_UPDATED_AT_LABEL,
  LEGAL_VERSION,
  LEGAL_VERSION_LABEL,
  PROVISIONAL_NOTICE,
} from '@/content/legal/version';

export const cookiesDocument: LegalDocument = {
  id: 'cookies',
  title: 'Política de Cookies',
  shortTitle: 'Política de Cookies',
  version: LEGAL_VERSION,
  versionLabel: LEGAL_VERSION_LABEL,
  updatedAtLabel: LEGAL_UPDATED_AT_LABEL,
  status: 'provisorio',
  notice: PROVISIONAL_NOTICE,
  summary:
    'Esta política explica, em caráter provisório, como o Estúdio Musical usa armazenamento local hoje e como cookies ou identificadores poderão ser usados caso anúncios sejam adotados no futuro. Nenhum anúncio está ativo nesta fase.',
  sections: [
    {
      heading: '1. Cookies, identificadores e armazenamento local',
      paragraphs: [
        'Cookies são pequenos arquivos gravados no navegador ou em um ambiente web. Identificadores são códigos associados a um dispositivo ou aplicativo. O armazenamento local é o espaço do próprio app ou navegador usado para guardar preferências.',
        'Nesta fase, o Estúdio Musical não utiliza cookies de publicidade, rastreamento ou analytics.',
      ],
    },
    {
      heading: '2. O que é usado hoje',
      bullets: [
        'Preferências de aparência e acessibilidade: tema, tamanho do texto, alto contraste e redução de animações.',
        'Aceite dos Termos de Uso: versão aceita e data e hora do registro.',
        'Na versão web, esses mesmos dados podem ficar no armazenamento local do navegador.',
        'Esses itens são estritamente necessários para lembrar as escolhas da pessoa usuária e não são usados para publicidade.',
      ],
    },
    {
      heading: '3. Se anúncios forem adotados no futuro',
      paragraphs: [
        'Poderemos integrar um provedor de anúncios, como o Google AdMob, e uma plataforma de consentimento, como o Google UMP (User Messaging Platform). Nenhum desses componentes está incluído ou ativo na Fase 1.',
        'Antes de qualquer anúncio personalizado, o app deverá informar as finalidades e pedir consentimento onde exigido, permitindo aceitar, recusar ou escolher finalidades. Anúncios não personalizados ainda poderão usar dados técnicos limitados, conforme as regras do provedor e a legislação aplicável, e isso será detalhado na versão definitiva.',
      ],
    },
    {
      heading: '4. Personalização de anúncios',
      paragraphs: [
        'Com consentimento válido, identificadores do dispositivo e dados de uso poderão ser usados para selecionar, exibir e medir anúncios. Sem consentimento, o app deverá operar no modo permitido pela plataforma de consentimento e pela legislação aplicável, sem usar identificadores para personalização quando isso depender de autorização.',
      ],
    },
    {
      heading: '5. Como revogar ou alterar a escolha',
      paragraphs: [
        'Quando houver anúncios, a tela de Configurações oferecerá uma opção de privacidade e anúncios para reabrir as opções de consentimento e alterar ou revogar a escolha a qualquer momento.',
        'Nesta fase, como não há anúncios nem consentimento de publicidade coletado, não existe escolha publicitária a revogar dentro do app.',
      ],
    },
    {
      heading: '6. Controles do sistema operacional',
      paragraphs: [
        'A pessoa usuária também pode gerenciar permissões e o identificador de publicidade nas configurações do sistema operacional, inclusive redefinir ou excluir esse identificador no Android, quando aplicável.',
      ],
    },
    {
      heading: '7. Estado desta política',
      paragraphs: [
        'Este texto é provisório. A versão aplicável ao uso de anúncios só será publicada quando o recurso for ativado, após revisão jurídica, e um novo aceite será solicitado se a versão dos Termos mudar.',
      ],
    },
  ],
};
