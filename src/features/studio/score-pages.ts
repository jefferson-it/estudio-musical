import type { Hymn, VoiceId } from '@/features/music-model/types';

export const MEASURES_PER_PAGE = 2;

export function scoreMeasureNumbers(hymn: Hymn) {
  return [...new Set(hymn.voices.flatMap((part) => part.measures.map((measure) => measure.number)))].sort((left, right) => left - right);
}

export function voiceLabel(voice: VoiceId): string {
  switch (voice) {
    case 'soprano': return 'Soprano';
    case 'contralto': return 'Contralto';
    case 'tenor': return 'Tenor';
    case 'baixo': return 'Baixo';
    default: return `Voz ${voice.slice(6)}`;
  }
}
