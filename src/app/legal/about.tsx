import { LegalScreen } from '@/components/legal-screen';
import { aboutDocument } from '@/content/legal/about';

export default function AboutRoute() {
  return <LegalScreen document={aboutDocument} />;
}
