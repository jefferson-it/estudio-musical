import type { CatalogRuntime } from './catalog-runtime.types';

export type { CatalogRuntime } from './catalog-runtime.types';

async function directory(path: string, create = false): Promise<FileSystemDirectoryHandle> {
  if (!globalThis.navigator?.storage?.getDirectory) {
    throw new Error('O navegador precisa de HTTPS ou localhost e armazenamento offline disponível.');
  }
  let current = await navigator.storage.getDirectory();
  for (const segment of path.split('/').filter(Boolean)) {
    current = await current.getDirectoryHandle(segment, { create });
  }
  return current;
}

async function fileHandle(path: string, create = false): Promise<FileSystemFileHandle> {
  const slash = path.lastIndexOf('/');
  const parent = await directory(path.slice(0, slash));
  return parent.getFileHandle(path.slice(slash + 1), { create });
}

async function file(path: string): Promise<File> {
  return (await fileHandle(path)).getFile();
}

function missing(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'NotFoundError';
}

export function createExpoCatalogRuntime(): CatalogRuntime {
  const shareUrls = new Map<string, Map<string, string>>();

  return {
    async ensureDirectory(uri) {
      await directory(uri, true);
    },
    async fileInfo(uri) {
      try {
        const stored = await file(uri);
        return { exists: true, size: stored.size, modifiedAtMs: stored.lastModified };
      } catch (error) {
        if (!missing(error)) throw error;
        return { exists: false };
      }
    },
    async download(url, destination, options) {
      const result = await fetch(url, { signal: options?.signal });
      if (!result.ok) throw new Error('Download HTTP ' + result.status);
      if (!result.body) throw new Error('Resposta da CDN sem conteúdo.');
      const totalBytes = Number(result.headers.get('content-length')) || -1;
      const reader = result.body.getReader();
      const writable = await (await fileHandle(destination, true)).createWritable();
      let bytesWritten = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          await writable.write(value);
          bytesWritten += value.byteLength;
          options?.onProgress?.(bytesWritten, totalBytes);
        }
        await writable.close();
      } catch (error) {
        await writable.abort();
        throw error;
      } finally {
        reader.releaseLock();
      }
    },
    async *chunks(uri) {
      const reader = (await file(uri)).stream().getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          yield value;
        }
      } finally {
        await reader.cancel();
        reader.releaseLock();
      }
    },
    async readBytes(uri) {
      return new Uint8Array(await (await file(uri)).arrayBuffer());
    },
    async readText(uri) {
      return (await file(uri)).text();
    },
    async writeText(uri, value) {
      const writable = await (await fileHandle(uri, true)).createWritable();
      await writable.write(value);
      await writable.close();
    },
    async move(from, to) {
      const source = await file(from);
      await source.stream().pipeTo(await (await fileHandle(to, true)).createWritable());
      await this.remove(from);
    },
    async remove(uri) {
      const slash = uri.lastIndexOf('/');
      const urls = shareUrls.get(uri);
      if (urls) {
        for (const url of urls.values()) URL.revokeObjectURL(url);
        shareUrls.delete(uri);
      }
      try {
        const parent = await directory(uri.slice(0, slash));
        await parent.removeEntry(uri.slice(slash + 1));
      } catch (error) {
        if (!missing(error)) throw error;
      }
    },
    async assetUri(uri, mediaType, reuse) {
      const createUrl = async () => {
        const stored = await file(uri);
        return URL.createObjectURL(stored.slice(0, stored.size, mediaType));
      };
      if (!reuse) return createUrl();
      const urls = shareUrls.get(uri) ?? new Map<string, string>();
      shareUrls.set(uri, urls);
      const existing = urls.get(mediaType);
      if (existing) return existing;
      const url = await createUrl();
      const concurrentUrl = urls.get(mediaType);
      if (concurrentUrl) {
        URL.revokeObjectURL(url);
        return concurrentUrl;
      }
      urls.set(mediaType, url);
      return url;
    },
    withLock<T>(name: string, action: () => Promise<T>): Promise<T> {
      return navigator.locks ? navigator.locks.request(name, action) : action();
    },
  };
}

export function getCatalogCacheRoot(): string {
  return 'catalog-cache/';
}
