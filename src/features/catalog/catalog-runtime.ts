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
      return info.exists
        ? { exists: true, size: info.size, ...(info.modificationTime ? { modifiedAtMs: info.modificationTime * 1000 } : {}) }
        : { exists: false };
    },
    async download(url, destination, options) {
      await File.downloadFileAsync(url, new File(destination), {
        idempotent: true,
        signal: options?.signal,
        onProgress: ({ bytesWritten, totalBytes }) => options?.onProgress?.(bytesWritten, totalBytes),
      });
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
