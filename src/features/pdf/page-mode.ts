import AsyncStorage from '@react-native-async-storage/async-storage';

export type PdfPageMode = 'single' | 'double';
const STORAGE_KEY = 'studio-music:hymnal-page-mode';

export async function loadPdfPageMode(): Promise<PdfPageMode> {
  return await AsyncStorage.getItem(STORAGE_KEY) === 'double' ? 'double' : 'single';
}

export function savePdfPageMode(mode: PdfPageMode): Promise<void> {
  return AsyncStorage.setItem(STORAGE_KEY, mode);
}
