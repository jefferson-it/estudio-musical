import { requireOptionalNativeModule } from 'expo';

import type { StudioPdfReader } from './StudioPdf.types';

export default requireOptionalNativeModule<StudioPdfReader>('StudioPdf');
