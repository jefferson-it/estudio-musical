import * as FileSystem from 'expo-file-system/legacy';

import { getCatalogCacheRoot } from './catalog-runtime';

async function listPdfs(directory: string): Promise<{ uri: string; size: number }[]> {
  let names: string[];
  try {
    names = await FileSystem.readDirectoryAsync(directory);
  } catch {
    return [];
  }
  const results: { uri: string; size: number }[] = [];
  for (const name of names) {
    const uri = directory + name;
    const info = await FileSystem.getInfoAsync(uri);
    if (!info.exists) continue;
    if (info.isDirectory) results.push(...await listPdfs(uri + '/'));
    else if (/\.pdf$/i.test(name)) results.push({ uri, size: info.size });
  }
  return results;
}

export async function cachedCatalogPdfBytes(): Promise<number> {
  const files = await listPdfs(getCatalogCacheRoot());
  return files.reduce((total, file) => total + file.size, 0);
}

export async function clearCachedCatalogPdfs(): Promise<number> {
  const files = await listPdfs(getCatalogCacheRoot());
  const total = files.reduce((sum, file) => sum + file.size, 0);
  await Promise.all(files.flatMap(({ uri }) => [
    FileSystem.deleteAsync(uri, { idempotent: true }),
    FileSystem.deleteAsync(uri + '.used-at', { idempotent: true }),
  ]));
  return total;
}
