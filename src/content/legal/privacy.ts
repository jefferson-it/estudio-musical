import type { LegalDocument } from '@/content/legal/types';
import { LEGAL_UPDATED_AT_LABEL, LEGAL_VERSION, LEGAL_VERSION_LABEL } from '@/content/legal/version';

export const privacyDocument: LegalDocument = {
  id: 'privacy',
  title: 'Política de Privacidade',
  shortTitle: 'Política de Privacidade',
  version: LEGAL_VERSION,
  versionLabel: LEGAL_VERSION_LABEL,
  updatedAtLabel: LEGAL_UPDATED_AT_LABEL,
  status: 'vigente',
  summary:
    'Esta Política explica quais informações são tratadas pelo Estúdio Musical, para quais finalidades, onde ficam armazenadas e como a pessoa usuária pode exercer seus direitos.',
  sections: [
    {
      heading: '1. Responsável pelo aplicativo',
      paragraphs: [
        'O Estúdio Musical é desenvolvido e disponibilizado pela GuaraTech, responsável pelo projeto. Para dúvidas, solicitações ou exercício de direitos relacionados a esta Política, entre em contato com a GuaraTech pelo e-mail jeff.silvadsouza@gmail.com. Esta Política aplica-se ao aplicativo e aos recursos efetivamente disponibilizados nesta versão.',
      ],
    },
    {
      heading: '2. Informações tratadas',
      bullets: [
        'Preferências do aplicativo: tema, tamanho do texto, alto contraste, redução de animações, instrumento, afinação de referência, preferências do metrônomo, disposição do estúdio e outros ajustes necessários ao funcionamento dos recursos escolhidos.',
        'Aceite dos Termos: versão aceita e data e hora do aceite, armazenadas localmente para controlar a versão vigente.',
        'Arquivos e materiais escolhidos pela pessoa usuária: podem ser acessados para abrir, importar, organizar ou reproduzir o conteúdo solicitado.',
        'Afinador: recebe áudio do microfone em tempo real enquanto o recurso está ativo para estimar a frequência e a nota musical. O aplicativo não grava esse áudio nem o envia a um servidor por meio do funcionamento do afinador nesta versão.',
        'Acesso a recursos hospedados: quando a pessoa usuária solicita um arquivo ou material disponibilizado em servidor, o dispositivo realiza a conexão necessária. O provedor de hospedagem e a infraestrutura de rede podem receber dados técnicos da conexão, como endereço IP, data, hora e informações do navegador ou dispositivo.',
      ],
    },
    {
      heading: '3. Finalidades e bases do tratamento',
      paragraphs: [
        'As informações locais são utilizadas para guardar preferências, manter o estado de utilização, registrar o aceite dos Termos e oferecer as funcionalidades solicitadas. O acesso ao microfone é utilizado exclusivamente para a análise de frequência do afinador, após a permissão do sistema ou navegador.',
        'Quando houver comunicação com serviços de hospedagem, os dados técnicos da conexão são tratados para entregar os arquivos solicitados, manter a segurança e prevenir abuso. O tratamento observa as bases legais aplicáveis da Lei nº 13.709/2018 (Lei Geral de Proteção de Dados — LGPD), conforme a finalidade concreta, incluindo execução de funcionalidades solicitadas, cumprimento de obrigações legais, exercício regular de direitos e legítimo interesse quando cabível.',
      ],
    },
    {
      heading: '4. Microfone e permissões',
      paragraphs: [
        'O afinador solicita acesso ao microfone quando a pessoa usuária abre e inicia esse recurso. O áudio é analisado no próprio dispositivo para identificar a frequência fundamental. A escuta é encerrada quando o recurso deixa de estar ativo, conforme o comportamento do sistema ou navegador.',
        'A permissão pode ser negada ou revogada nas configurações do dispositivo ou navegador. Sem ela, o afinador não consegue analisar o som captado pelo microfone. O aplicativo não utiliza o microfone para publicidade ou gravação de conversas.',
      ],
    },
    {
      heading: '5. Armazenamento, retenção e exclusão',
      paragraphs: [
        'As preferências e o registro de aceite são mantidos no armazenamento local do aplicativo ou do navegador. Arquivos importados e materiais salvos permanecem sob os controles de armazenamento do dispositivo e da própria pessoa usuária.',
        'Essas informações locais podem ser removidas ao limpar os dados do aplicativo, limpar os dados do site no navegador ou desinstalar o aplicativo, conforme os recursos do sistema operacional. A exclusão local não apaga registros técnicos que possam ter sido mantidos pelo provedor de hospedagem de acordo com suas próprias políticas e obrigações.',
      ],
    },
    {
      heading: '6. Compartilhamento e terceiros',
      paragraphs: [
        'As informações armazenadas localmente não são transmitidas à GuaraTech para criação de perfil ou publicidade nesta versão. Quando um arquivo hospedado é solicitado, os dados técnicos indispensáveis à conexão são recebidos pelo provedor responsável pela infraestrutura de entrega. Os serviços de terceiros utilizados pelo próprio dispositivo ou navegador também podem tratar dados conforme suas políticas.',
        'O Estúdio Musical não habilita anúncios nem ferramentas próprias de analytics nesta versão. Não comercializamos dados pessoais. Qualquer integração futura que altere essas práticas exigirá atualização das informações e adoção das medidas legais e de transparência aplicáveis antes de sua ativação.',
      ],
    },
    {
      heading: '7. Segurança',
      paragraphs: [
        'São adotadas medidas técnicas compatíveis com a arquitetura do aplicativo para limitar o tratamento ao necessário e manter os dados locais sob o controle do dispositivo. Nenhum sistema é completamente livre de riscos; recomenda-se proteger o aparelho, utilizar versões atualizadas do sistema e evitar compartilhar arquivos pessoais em ambientes não confiáveis.',
      ],
    },
    {
      heading: '8. Direitos da pessoa titular',
      paragraphs: [
        'Nos termos da LGPD e observadas as condições legais, a pessoa titular pode solicitar confirmação da existência de tratamento, acesso, correção, informação sobre compartilhamento, anonimização, bloqueio ou eliminação de dados tratados em desconformidade, portabilidade quando aplicável, informações sobre consentimento e sua revogação, além dos demais direitos previstos em lei.',
        'Como a maior parte das informações desta versão fica somente no aparelho, a própria pessoa usuária pode consultar ou apagar esses dados pelos controles do aplicativo, navegador ou sistema operacional. Para solicitações relacionadas a dados eventualmente tratados por serviços do projeto, entre em contato com a GuaraTech pelo e-mail jeff.silvadsouza@gmail.com.',
      ],
    },
    {
      heading: '9. Crianças e adolescentes',
      paragraphs: [
        'O aplicativo não solicita cadastro nem coleta deliberadamente dados pessoais de crianças. A utilização por crianças e adolescentes deve ocorrer com orientação e acompanhamento de seus responsáveis, respeitada a legislação aplicável e o melhor interesse de crianças e adolescentes.',
      ],
    },
    {
      heading: '10. Alterações e contato',
      paragraphs: [
        'Esta Política pode ser atualizada para refletir alterações no aplicativo, nos serviços, na legislação ou nas práticas de tratamento. A versão e a data de atualização são indicadas no início do documento.',
        'Para dúvidas ou solicitações sobre privacidade e proteção de dados, entre em contato com a GuaraTech pelo e-mail jeff.silvadsouza@gmail.com.',
      ],
    },
  ],
};
