import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DocumentPickerAsset } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

const KEY = '@studio-music/shelf/v2';

export type ShelfEntry = { id: string; name: string; uri: string; kind: 'musicxml' | 'mxl' | 'pdf' };

export async function loadShelf(): Promise<ShelfEntry[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is ShelfEntry =>
      !!item && typeof item.id === 'string' && typeof item.name === 'string' &&
      typeof item.uri === 'string' && ['musicxml','mxl','pdf'].includes(item.kind)
    ) : [];
  } catch { return []; }
}

export async function saveShelf(items: ShelfEntry[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(items));
}

async function webShelf() {
  if (!navigator.storage?.getDirectory) {
    throw new Error('O armazenamento local da estante requer HTTPS ou localhost e um navegador compatível.');
  }
  return (await navigator.storage.getDirectory()).getDirectoryHandle('studio-shelf', { create: true });
}

export async function storeShelfDocument(asset: DocumentPickerAsset, kind: ShelfEntry['kind']): Promise<ShelfEntry> {
  const id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2) + '.' + kind;
  if (Platform.OS === 'web') {
    const selected = asset.file ?? await (await fetch(asset.uri)).blob();
    const directory = await webShelf();
    const target = await directory.getFileHandle(id, { create: true });
    try {
      await selected.stream().pipeTo(await target.createWritable());
    } catch (cause) {
      await directory.removeEntry(id).catch(() => undefined);
      throw cause;
    }
    return { id, name: asset.name, uri: 'studio-shelf:' + id, kind };
  }
  const directory = new Directory(Paths.document, 'studio-shelf');
  directory.create({ idempotent: true, intermediates: true });
  const copy = new File(directory, id);
  await new File(asset.uri).copy(copy);
  return { id, name: asset.name, uri: copy.uri, kind };
}

export async function openShelfDocument(entry: ShelfEntry): Promise<Response | File> {
  if (Platform.OS !== 'web') return new File(entry.uri);
  if (entry.uri === 'studio-shelf:' + entry.id) {
    const handle = await (await webShelf()).getFileHandle(entry.id);
    return new Response(await handle.getFile(), {
      headers: { 'Content-Type': entry.kind === 'pdf' ? 'application/pdf' : 'application/octet-stream' },
    });
  }
  const response = await fetch(entry.uri);
  if (!response.ok) throw new Error('Arquivo indisponível na estante. Adicione o arquivo novamente.');
  return response;
}
