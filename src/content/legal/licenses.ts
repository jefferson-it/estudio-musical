import type { LegalDocument } from '@/content/legal/types';
import {
  LEGAL_UPDATED_AT_LABEL,
  LEGAL_VERSION,
  LEGAL_VERSION_LABEL,
  PROVISIONAL_NOTICE,
} from '@/content/legal/version';

export const licensesDocument: LegalDocument = {
  id: 'licenses',
  title: 'Licenças de terceiros',
  shortTitle: 'Licenças de terceiros',
  version: LEGAL_VERSION,
  versionLabel: LEGAL_VERSION_LABEL,
  updatedAtLabel: LEGAL_UPDATED_AT_LABEL,
  status: 'provisorio',
  notice: PROVISIONAL_NOTICE,
  summary:
    'O Estúdio Musical usa componentes de código aberto. Esta lista reúne componentes incorporados ao aplicativo e as licenças declaradas por seus projetos.',
  sections: [
    {
      heading: 'Núcleo e navegação',
      bullets: [
        'Expo 58.1.5 — MIT',
        'Expo Router 58.1.2 — MIT',
        'React 19.3.0 — MIT',
        'React Native 0.88.2 — MIT',
        'React Native Screens 4.31.0 — MIT',
        'React Native Safe Area Context 5.11.1 — MIT',
        'React Native Gesture Handler 3.3.0 — MIT',
        'React Native Reanimated 4.7.1 — MIT',
        'React Native Worklets 0.13.3 — MIT',
      ],
    },
    {
      heading: 'Módulos Expo',
      bullets: [
        'expo-constants 58.0.16 — MIT',
        'expo-dev-client 58.0.23 — MIT',
        'expo-font 58.0.12 — MIT',
        'expo-linear-gradient 58.0.4 — MIT',
        'expo-linking 58.0.18 — MIT',
        'expo-splash-screen 58.0.16 — MIT',
        'expo-status-bar 58.0.6 — MIT',
        'expo-system-ui 58.0.7 — MIT',
        'expo-web-browser 58.1.0 — MIT',
      ],
    },
    {
      heading: 'Armazenamento, ícones e gráficos',
      bullets: [
        '@react-native-async-storage/async-storage 2.2.0 — MIT',
        'lucide-react-native 1.96.0 — ISC',
        'phosphor-react-native 3.0.6 — MIT',
        'react-native-svg 15.16.0 — MIT',
      ],
    },
    {
      heading: 'Plataforma web',
      bullets: ['react-dom 19.3.0 — MIT', 'react-native-web 0.21.4 — MIT'],
    },
    {
      heading: 'Partituras compactadas',
      bullets: ['fflate 0.8.3 — MIT. Descompressão de partituras MusicXML no formato MXL.'],
    },
    {
      heading: 'Amostras de instrumentos',
      bullets: [
        'Piano, flauta, violino, violoncelo e trompete — Versilian Studios / VCSL, VSCO 2 Community Edition — CC0 1.0.',
        'Órgão eletrônico Drawbar (estilo Hammond) — Roberto / FreePats, gravado do setBfree, versão 2019-07-12 — CC0 1.0.',
        'As amostras locais foram recortadas para reprodução no teclado. A documentação do projeto registra a proveniência, as opções de conversão e os links de origem.',
      ],
    },
    {
      heading: 'Tipografia',
      bullets: [
        '@expo-google-fonts/manrope 0.4.3 — MIT.',
        'Manrope — SIL Open Font License 1.1 (OFL-1.1).',
      ],
      paragraphs: [
        'A interface usa a família Manrope, com pesos Regular, Medium e SemiBold. A licença do pacote e a licença da fonte são distintas.',
      ],
    },
    {
      heading: 'Observações sobre as licenças',
      paragraphs: [
        'MIT e ISC permitem usar, copiar, modificar e distribuir o software, desde que sejam preservados os avisos de direitos autorais e de licença.',
        'Os textos integrais acompanham cada pacote e estão disponíveis nos repositórios oficiais de cada projeto. Esta página deverá ser gerada ou conferida automaticamente a cada atualização de dependências.',
      ],
    },
  ],
};
