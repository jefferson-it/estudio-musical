import type { LegalDocument } from '@/content/legal/types';
import { LEGAL_UPDATED_AT_LABEL, LEGAL_VERSION, LEGAL_VERSION_LABEL } from '@/content/legal/version';

export const cookiesDocument: LegalDocument = {
  id: 'cookies',
  title: 'Política de Cookies',
  shortTitle: 'Política de Cookies',
  version: LEGAL_VERSION,
  versionLabel: LEGAL_VERSION_LABEL,
  updatedAtLabel: LEGAL_UPDATED_AT_LABEL,
  status: 'vigente',
  summary:
    'Esta Política descreve o uso de cookies e tecnologias semelhantes no Estúdio Musical, incluindo o armazenamento local utilizado para guardar preferências e o aceite dos Termos.',
  sections: [
    {
      heading: '1. O que são cookies e tecnologias semelhantes',
      paragraphs: [
        'Cookies são pequenos arquivos que um site pode armazenar no navegador. Tecnologias semelhantes, como localStorage e armazenamento interno do aplicativo, permitem guardar informações no próprio dispositivo para manter preferências e o estado de utilização.',
      ],
    },
    {
      heading: '2. O que o Estúdio Musical utiliza',
      bullets: [
        'Preferências de aparência e acessibilidade, como tema, tamanho do texto, alto contraste e redução de animações.',
        'Preferências funcionais de ferramentas musicais, como instrumento, afinação de referência e configurações do metrônomo.',
        'Registro local da versão dos Termos aceita e da data e hora do aceite.',
        'Dados necessários para manter arquivos e materiais escolhidos pela pessoa usuária, conforme os recursos utilizados.',
      ],
    },
    {
      heading: '3. Finalidade e natureza do armazenamento',
      paragraphs: [
        'Esses registros permitem que o aplicativo mantenha as escolhas da pessoa usuária entre acessos e ofereça as funcionalidades solicitadas. São utilizados para funcionamento, personalização da interface e persistência de preferências; não são utilizados pelo Estúdio Musical para rastreamento publicitário ou criação de perfil de navegação nesta versão.',
        'Na versão web, os registros são mantidos no armazenamento local do navegador. No aplicativo instalado, são mantidos no armazenamento local do dispositivo. A tecnologia exata pode variar conforme a plataforma.',
      ],
    },
    {
      heading: '4. Publicidade e análise de uso',
      paragraphs: [
        'O Estúdio Musical não habilita anúncios nem ferramentas próprias de analytics nesta versão. Não são utilizados pelo aplicativo cookies de publicidade, pixels de rastreamento ou identificadores para personalização de anúncios.',
        'Se serviços de publicidade ou análise forem incorporados futuramente, esta Política será atualizada para identificar os fornecedores, as finalidades, os dados envolvidos e os mecanismos de escolha, consentimento e revogação aplicáveis. As integrações serão ativadas somente após a implementação dos controles exigidos pela legislação.',
      ],
    },
    {
      heading: '5. Como gerenciar ou apagar os registros',
      paragraphs: [
        'A pessoa usuária pode limpar os dados do site nas configurações do navegador ou limpar os dados do aplicativo nas configurações do dispositivo. Também pode desinstalar o aplicativo. A remoção desses registros pode restaurar as preferências ao padrão e exigir novo aceite dos Termos.',
        'Bloquear todo armazenamento local pode prejudicar o funcionamento de preferências e recursos que dependem desses registros. Os controles disponíveis variam conforme o navegador e o sistema operacional.',
      ],
    },
    {
      heading: '6. Contato e atualizações',
      paragraphs: [
        'Esta Política pode ser atualizada quando houver mudança nas tecnologias utilizadas ou nas funcionalidades do aplicativo. A versão e a data de atualização estão indicadas no início do documento. Para dúvidas, entre em contato com a GuaraTech pelo e-mail jeff.silvadsouza@gmail.com.',
      ],
    },
  ],
};
