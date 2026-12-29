import { LegalScreen } from '@/components/legal-screen';
import { licensesDocument } from '@/content/legal/licenses';

export default function LicensesRoute() {
  return <LegalScreen document={licensesDocument} />;
}
