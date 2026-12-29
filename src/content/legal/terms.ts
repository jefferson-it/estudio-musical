import type { LegalDocument } from '@/content/legal/types';
import { LEGAL_UPDATED_AT_LABEL, LEGAL_VERSION, LEGAL_VERSION_LABEL } from '@/content/legal/version';

export const termsDocument: LegalDocument = {
  id: 'terms',
  title: 'Termos de Uso',
  shortTitle: 'Termos de Uso',
  version: LEGAL_VERSION,
  versionLabel: LEGAL_VERSION_LABEL,
  updatedAtLabel: LEGAL_UPDATED_AT_LABEL,
  status: 'vigente',
  summary:
    'Estes Termos regulam o acesso e o uso do Estúdio Musical, aplicativo independente desenvolvido sob a marca GuaraTech para apoiar o estudo e a prática musical.',
  sections: [
    {
      heading: '1. Identificação e objeto',
      paragraphs: [
        'O Estúdio Musical é um projeto independente desenvolvido e disponibilizado sob a marca GuaraTech. O aplicativo reúne ferramentas de estudo musical, como partitura, teclado, reprodução de áudio, metrônomo, afinador e consulta a materiais musicais, conforme os recursos efetivamente habilitados em cada versão.',
        'O acesso ao aplicativo implica ciência destes Termos. O aceite eletrônico é solicitado no primeiro uso e associado à versão aceita, à data e à hora do registro no próprio aparelho.',
      ],
    },
    {
      heading: '2. Condições de uso',
      paragraphs: [
        'A pessoa usuária compromete-se a utilizar o aplicativo de forma lícita, respeitosa e compatível com sua finalidade de estudo e prática musical, observando a legislação aplicável e os direitos de terceiros.',
        'Não é permitido utilizar o aplicativo para violar direitos autorais ou outros direitos de propriedade intelectual, tentar comprometer sua segurança, interferir em seu funcionamento, distribuir código malicioso ou realizar acesso não autorizado a sistemas, serviços ou conteúdos.',
        'A pessoa responsável pelo uso por crianças e adolescentes deve orientar e acompanhar a utilização de acordo com a legislação aplicável e as condições do ambiente em que o aplicativo é utilizado.',
      ],
    },
    {
      heading: '3. Conteúdo e propriedade intelectual',
      paragraphs: [
        'A marca GuaraTech, a identidade visual própria, o código e os elementos originais do Estúdio Musical pertencem aos respectivos titulares e são protegidos pela legislação aplicável. Componentes de terceiros permanecem sujeitos às licenças indicadas na seção Licenças de terceiros.',
        'Partituras, hinários, letras, gravações, amostras de áudio, capas, arranjos e demais materiais musicais podem pertencer a autores, editoras, instituições ou outros titulares. A disponibilização de um material no aplicativo não transfere sua titularidade nem concede autorização para copiá-lo, republicá-lo, comercializá-lo ou redistribuí-lo fora das permissões expressas do respectivo titular.',
        'A pessoa usuária deve respeitar os avisos de autoria e as condições de uso de cada material. A reprodução, impressão, compartilhamento ou utilização pública de conteúdo protegido depende das autorizações e exceções previstas na legislação.',
      ],
    },
    {
      heading: '4. Recursos, permissões e funcionamento',
      paragraphs: [
        'Alguns recursos dependem de conexão com a internet, arquivos compatíveis, disponibilidade dos serviços de hospedagem ou permissões concedidas pela pessoa usuária. O afinador, por exemplo, utiliza o microfone enquanto está em funcionamento e depende da autorização do sistema operacional ou do navegador.',
        'O aplicativo pode receber atualizações, correções, alterações de interface e mudanças de compatibilidade. Recursos podem ser ajustados, suspensos ou descontinuados por razões técnicas, de segurança, legais ou operacionais.',
      ],
    },
    {
      heading: '5. Responsabilidades e limitações',
      paragraphs: [
        'A pessoa usuária é responsável por manter seu aparelho atualizado, proteger seus arquivos e verificar se possui os direitos necessários sobre materiais que importar ou utilizar. Recomenda-se manter cópias próprias de arquivos importantes.',
        'O aplicativo é uma ferramenta de apoio ao estudo musical. Resultados de afinação, leitura, transposição e reprodução dependem da qualidade do sinal, do dispositivo, dos arquivos de origem e das configurações escolhidas; devem ser conferidos quando a precisão for essencial.',
        'Na extensão permitida pela legislação, não há garantia de funcionamento ininterrupto ou livre de falhas. Nenhuma disposição destes Termos exclui direitos ou responsabilidades que não possam ser afastados por lei, inclusive os previstos na legislação de proteção do consumidor.',
      ],
    },
    {
      heading: '6. Privacidade e dados',
      paragraphs: [
        'O tratamento de dados pessoais é descrito na Política de Privacidade. Preferências e o registro de aceite dos Termos são armazenados localmente no aparelho. O afinador acessa o microfone somente durante o uso do recurso e não grava nem envia áudio pelo funcionamento descrito nesta versão.',
        'A Política de Cookies explica o uso de armazenamento local na versão web. As permissões podem ser alteradas nas configurações do dispositivo ou do navegador, observadas as limitações dos recursos que dependem delas.',
      ],
    },
    {
      heading: '7. Atualizações e aceite',
      paragraphs: [
        'Estes Termos podem ser atualizados para refletir mudanças no aplicativo, nos serviços, na legislação ou nas práticas de tratamento de dados. A versão e a data de atualização ficam indicadas neste documento.',
        'Quando uma nova versão exigir novo aceite, o aplicativo apresentará os Termos atualizados antes de continuar a utilização. Fechar a janela ou escolher “Recusar por agora” não registra aceite; somente a ação “Aceitar e continuar” grava a versão aceita e a data e hora no armazenamento local do aparelho.',
      ],
    },
    {
      heading: '8. Encerramento e legislação aplicável',
      paragraphs: [
        'A pessoa usuária pode deixar de utilizar o aplicativo a qualquer momento e desinstalá-lo. A remoção dos dados locais depende também dos controles de armazenamento do sistema operacional.',
        'Estes Termos são interpretados conforme as leis da República Federativa do Brasil. Ficam preservadas as regras legais de competência e os direitos assegurados à pessoa consumidora, quando aplicáveis.',
      ],
    },
    {
      heading: '9. Contato',
      paragraphs: [
        'Informações institucionais e canais de contato do projeto estão disponíveis em https://jefferson.app.br/. Solicitações relacionadas a estes Termos devem ser encaminhadas pelos canais ali divulgados.',
      ],
    },
  ],
};
