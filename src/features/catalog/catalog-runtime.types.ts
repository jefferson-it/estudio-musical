export interface CatalogRuntime {
  ensureDirectory(uri: string): Promise<void>;
  fileInfo(uri: string): Promise<{ exists: boolean; size?: number; modifiedAtMs?: number }>;
  download(
    url: string,
    destination: string,
    options?: { signal?: AbortSignal; onProgress?: (bytesWritten: number, totalBytes: number) => void },
  ): Promise<void>;
  chunks?(uri: string): AsyncIterable<Uint8Array>;
  readBytes?(uri: string): Promise<Uint8Array>;
  /** Compatibilidade com adaptadores injetados. Os adaptadores do aplicativo usam chunks. */
  readBase64?(uri: string): Promise<string>;
  readText(uri: string): Promise<string>;
  writeText(uri: string, value: string): Promise<void>;
  move(from: string, to: string): Promise<void>;
  remove(uri: string): Promise<void>;
  assetUri?(uri: string, mediaType: string, reuse: boolean): Promise<string>;
  withLock?<T>(name: string, action: () => Promise<T>): Promise<T>;
}
