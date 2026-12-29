import * as WebBrowser from 'expo-web-browser';
import { Alert } from 'react-native';

/**
 * Abre um link externo em navegador/custom tab. Retorna `false` quando o
 * sistema não consegue abrir a URL, avisando a pessoa usuária.
 */
export async function openExternalUrl(url: string): Promise<boolean> {
  try {
    await WebBrowser.openBrowserAsync(url);
    return true;
  } catch {
    Alert.alert('Não foi possível abrir o link', url);
    return false;
  }
}
