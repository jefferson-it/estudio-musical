import { File, FileMode } from 'expo-file-system';
import * as FileSystem from 'expo-file-system/legacy';
import type { CatalogRuntime } from './catalog-runtime.types';

export type { CatalogRuntime } from './catalog-runtime.types';

const READ_CHUNK_SIZE = 128 * 1024;

export function createExpoCatalogRuntime(): CatalogRuntime {
  return {
    async ensureDirectory(uri) {
      await FileSystem.makeDirectoryAsync(uri, { intermediates: true });
    },
    async fileInfo(uri) {
      const info = await FileSystem.getInfoAsync(uri);
      return info.exists ? { exists: true, size: info.size } : { exists: false };
    },
    async download(url, destination) {
      const result = await FileSystem.downloadAsync(url, destination);
      if (result.status < 200 || result.status >= 300) throw new Error('Download HTTP ' + result.status);
    },
    async *chunks(uri) {
      const handle = new File(uri).open(FileMode.ReadOnly);
      try {
        while (true) {
          const bytes = await handle.readBytes(READ_CHUNK_SIZE);
          if (!bytes.byteLength) break;
          yield bytes;
        }
      } finally {
        handle.close();
      }
    },
    readBytes(uri) {
      return new File(uri).bytes();
    },
    readText(uri) {
      return FileSystem.readAsStringAsync(uri);
    },
    writeText(uri, value) {
      return FileSystem.writeAsStringAsync(uri, value);
    },
    move(from, to) {
      return FileSystem.moveAsync({ from, to });
    },
    remove(uri) {
      return FileSystem.deleteAsync(uri, { idempotent: true });
    },
  };
}

export function getCatalogCacheRoot(): string {
  if (!FileSystem.documentDirectory) throw new Error('Armazenamento persistente indisponível.');
  return FileSystem.documentDirectory + 'catalog-cache/';
}
