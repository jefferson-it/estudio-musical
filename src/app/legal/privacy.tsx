import { LegalScreen } from '@/components/legal-screen';
import { privacyDocument } from '@/content/legal/privacy';

export default function PrivacyRoute() {
  return <LegalScreen document={privacyDocument} />;
}
