import { LegalScreen } from '@/components/legal-screen';
import { cookiesDocument } from '@/content/legal/cookies';

export default function CookiesRoute() {
  return <LegalScreen document={cookiesDocument} />;
}
