import { LegalScreen } from '@/components/legal-screen';
import { termsDocument } from '@/content/legal/terms';

export default function TermsRoute() {
  return <LegalScreen document={termsDocument} />;
}
