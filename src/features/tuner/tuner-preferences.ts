import AsyncStorage from '@react-native-async-storage/async-storage';

export const TUNER_STORAGE_KEY = '@studio-music/tuner-a4';
export const DEFAULT_A4 = 440;
export const MIN_A4 = 430;
export const MAX_A4 = 450;

export function validA4(value: unknown): number {
  const number = Number(value);
  return Number.isInteger(number) && number >= MIN_A4 && number <= MAX_A4 ? number : DEFAULT_A4;
}

export async function loadA4(): Promise<number> {
  return validA4(await AsyncStorage.getItem(TUNER_STORAGE_KEY));
}

export async function saveA4(value: number): Promise<void> {
  await AsyncStorage.setItem(TUNER_STORAGE_KEY, String(validA4(value)));
}
