import type { CatalogAsset, CatalogHymn, CatalogManifest } from './manifest';
import { parseCatalogManifest } from './manifest';
import { BUNDLED_CATALOG_MANIFEST } from './bundled-manifest';
import BUNDLED_ASSET_MODULES from './bundled-assets';
import { Asset } from 'expo-asset';
import { parseCatalogInterpretation, type CatalogInterpretation } from './interpretation';
import { decodeBase64, Sha256, sha256 } from './sha256';
import { createExpoCatalogRuntime, getCatalogCacheRoot, type CatalogRuntime } from './catalog-runtime';

export interface CatalogConfig { baseUrl?: string }
export interface CatalogManifestResult { manifest: CatalogManifest; offline: boolean }

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '10.0.2.2']);
const WEB_LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

export function getCatalogConfig(): CatalogConfig {
  if (!__DEV__) return {};
  const baseUrl = process.env.EXPO_PUBLIC_HYMN_CDN_BASE_URL?.trim().replace(/\/+$/, '');
  if (!baseUrl) return {};
  let parsed: URL;
  try {
    parsed = new URL(baseUrl);
  } catch {
    throw new Error('EXPO_PUBLIC_HYMN_CDN_BASE_URL não é uma URL válida.');
  }
  const localDevelopment = __DEV__ && LOCAL_HOSTS.has(parsed.hostname);
  const localWebPreview = WEB_LOOPBACK_HOSTS.has(globalThis.location?.hostname) &&
    WEB_LOOPBACK_HOSTS.has(parsed.hostname) && parsed.port === '5090';
  const allowHttp = parsed.protocol === 'http:' && (localDevelopment || localWebPreview);
  if ((parsed.protocol !== 'https:' && !allowHttp) || parsed.search || parsed.hash ||
      parsed.username || parsed.password) {
    throw new Error('A CDN deve usar HTTPS. HTTP é permitido apenas em desenvolvimento local ou no preview web em loopback.');
  }
  return { baseUrl };
}

let sharedService: CatalogService | undefined;

export function getCatalogService(): CatalogService {
  sharedService ??= new CatalogService(getCatalogConfig());
  return sharedService;
}

function fileUri(root: string, version: string, path: string): string {
  const prefix = 'versions/' + version + '/';
  if (!path.startsWith(prefix)) throw new Error('Asset fora da versão do manifesto.');
  const relative = path.slice(prefix.length).split('/');
  if (relative.some(part => !part || part === '.' || part === '..' || part.includes('\\'))) {
    throw new Error('Caminho de asset inválido.');
  }
  return root + encodeURIComponent(version) + '/' + relative.map(encodeURIComponent).join('/');
}

function hymnById(manifest: CatalogManifest, id: string): CatalogHymn {
  const hymn = manifest.hymns.find(item => item.id === id);
  if (!hymn) throw new Error('Hino não encontrado: ' + id);
  return hymn;
}

export class CatalogService {
  private readonly runtime: CatalogRuntime;
  private readonly root: string;
  private readonly downloads = new Map<string, Promise<string>>();
  private manifestRequest?: Promise<CatalogManifestResult>;
  private readonly request: typeof fetch;

  constructor(
    private readonly config: CatalogConfig,
    runtime?: CatalogRuntime,
    cacheRoot?: string,
    // O fetch nativo do navegador exige Window/globalThis como receptor, inclusive se injetado desvinculado.
    request?: typeof fetch,
  ) {
    this.request = request
      ? request.bind(globalThis) as typeof fetch
      : globalThis.fetch.bind(globalThis);
    this.runtime = runtime ?? createExpoCatalogRuntime();
    const urlBytes = Uint8Array.from(encodeURIComponent(config.baseUrl ?? 'bundled://catalog'), char => char.charCodeAt(0));
    this.root = cacheRoot ?? getCatalogCacheRoot() + sha256(urlBytes) + '/';
  }

  private lock<T>(key: string, action: () => Promise<T>): Promise<T> {
    return this.runtime.withLock ? this.runtime.withLock(key, action) : action();
  }

  async fetchManifest(): Promise<CatalogManifest> {
    return (await this.fetchManifestResult()).manifest;
  }

  fetchManifestResult(): Promise<CatalogManifestResult> {
    this.manifestRequest ??= this.lock(this.root + 'manifest', () => this.refreshManifest())
      .finally(() => { this.manifestRequest = undefined; });
    return this.manifestRequest;
  }

  private async refreshManifest(): Promise<CatalogManifestResult> {
    if (!this.config.baseUrl) {
      return { manifest: parseCatalogManifest(BUNDLED_CATALOG_MANIFEST), offline: true };
    }
    const active = this.root + 'active-version.txt';
    const previous = this.root + 'previous-version.txt';
    const cachedManifestUri = (version: string) => this.root + 'manifest-' + encodeURIComponent(version) + '.json';
    await this.runtime.ensureDirectory(this.root);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    try {
      const response = await this.request(this.config.baseUrl + '/manifest.json', {
        headers: { Accept: 'application/json' },
        cache: 'no-cache',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('Falha ao obter manifesto: HTTP ' + response.status + '.');
      const manifest = parseCatalogManifest(await response.json());
      const versioned = cachedManifestUri(manifest.version);
      const content = JSON.stringify(manifest);
      const existing = await this.runtime.readText(versioned)
        .then(value => parseCatalogManifest(JSON.parse(value)))
        .catch(() => undefined);

      if (existing) {
        if (JSON.stringify(existing) !== content) {
          throw new Error('A CDN alterou uma versão imutável do manifesto: ' + manifest.version);
        }
      } else {
        const temporary = versioned + '.part';
        try {
          await this.runtime.writeText(temporary, content);
          await this.runtime.move(temporary, versioned);
        } catch (error) {
          await this.runtime.remove(temporary);
          throw error;
        }
      }

      const previousVersion = (await this.runtime.readText(active).catch(() => '')).trim();
      if (manifest.version !== previousVersion) {
        if (previousVersion) await this.runtime.writeText(previous, previousVersion);
        await this.runtime.writeText(active, manifest.version);
      }
      return { manifest, offline: false };
    } catch (networkError) {
      for (const pointer of [active, previous]) {
        try {
          const version = (await this.runtime.readText(pointer)).trim();
          if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(version)) continue;
          const cached = JSON.parse(await this.runtime.readText(cachedManifestUri(version)));
          const manifest = parseCatalogManifest(cached);
          if (manifest.version === version) return { manifest, offline: true };
        } catch {
          continue;
        }
      }
      throw networkError;
    } finally {
      clearTimeout(timeout);
    }
  }

  async downloadHymnAssets(
    manifest: CatalogManifest,
    id: string,
  ): Promise<{ scoreUri: string; interpretationUri: string }> {
    const hymn = hymnById(manifest, id);
    const [scoreUri, interpretationUri] = await Promise.all([
      this.downloadAsset(manifest, hymn.score),
      this.downloadAsset(manifest, hymn.interpretation),
    ]);
    return { scoreUri, interpretationUri };
  }

  async readHymnScore(manifest: CatalogManifest, id: string): Promise<Uint8Array> {
    const score = hymnById(manifest, id).score;
    const path = await this.ensureAsset(manifest, score);
    if (this.runtime.readBytes) return this.runtime.readBytes(path);
    if (this.runtime.readBase64) return decodeBase64(await this.runtime.readBase64(path));
    throw new Error('Leitura binária do catálogo indisponível.');
  }

  async loadHymnInterpretation(manifest: CatalogManifest, id: string): Promise<CatalogInterpretation> {
    const interpretation = hymnById(manifest, id).interpretation;
    const bundledModule = BUNDLED_ASSET_MODULES[interpretation.path];
    if (bundledModule !== undefined && typeof bundledModule !== 'number') {
      return parseCatalogInterpretation(bundledModule, id);
    }
    const path = await this.ensureAsset(manifest, interpretation);
    return parseCatalogInterpretation(JSON.parse(await this.runtime.readText(path)), id);
  }

  async downloadHymnPdf(manifest: CatalogManifest, id: string): Promise<string> {
    const hymn = hymnById(manifest, id);
    if (!hymn.pdf) throw new Error('PDF não disponível para o hino ' + id);
    return this.downloadAsset(manifest, hymn.pdf, false);
  }

  async downloadBookPdf(manifest: CatalogManifest, id: string): Promise<string> {
    const book = manifest.books?.find(item => item.id === id);
    if (!book) throw new Error('Hinário PDF não encontrado: ' + id);
    return this.downloadAsset(manifest, book.pdf, false);
  }

  async downloadTimbreAsset(manifest: CatalogManifest, id: string, path: string): Promise<string> {
    const asset = manifest.timbres?.find(item => item.id === id)?.assets.find(item => item.path === path);
    if (!asset) throw new Error('Arquivo de timbre não encontrado: ' + path);
    return this.downloadAsset(manifest, asset);
  }

  async downloadTimbreAssets(manifest: CatalogManifest, id: string): Promise<string[]> {
    const timbre = manifest.timbres?.find(item => item.id === id);
    if (!timbre) throw new Error('Timbre não encontrado: ' + id);
    const uris: string[] = [];
    for (const asset of timbre.assets) uris.push(await this.downloadAsset(manifest, asset));
    return uris;
  }

  private async downloadAsset(manifest: CatalogManifest, asset: CatalogAsset, reuse = true): Promise<string> {
    const path = await this.ensureAsset(manifest, asset);
    return this.runtime.assetUri ? this.runtime.assetUri(path, asset.mediaType, reuse) : path;
  }

  private ensureAsset(manifest: CatalogManifest, asset: CatalogAsset): Promise<string> {
    const destination = fileUri(this.root, manifest.version, asset.path);
    const existing = this.downloads.get(destination);
    if (existing) return existing;
    const pending = this.lock(destination, () => this.resolveAsset(asset, destination))
      .finally(() => { this.downloads.delete(destination); });
    this.downloads.set(destination, pending);
    return pending;
  }

  private async resolveAsset(asset: CatalogAsset, destination: string): Promise<string> {
    const bundledModule = BUNDLED_ASSET_MODULES[asset.path];
    if (bundledModule !== undefined) {
      if (typeof bundledModule !== 'number') {
        throw new Error('Asset embutido tem tipo inválido: ' + asset.path);
      }
      const bundled = await Asset.fromModule(bundledModule as number).downloadAsync();
      if (!bundled.localUri) throw new Error('Asset embutido indisponível: ' + asset.path);
      const bundledInfo = await this.runtime.fileInfo(bundled.localUri);
      if (!bundledInfo.exists || bundledInfo.size !== asset.sizeBytes || !(await this.checkDigest(bundled.localUri, asset))) {
        throw new Error('Integridade divergente no asset embutido: ' + asset.path);
      }
      return bundled.localUri;
    }
    const directory = destination.slice(0, destination.lastIndexOf('/') + 1);
    await this.runtime.ensureDirectory(directory);
    const cached = await this.runtime.fileInfo(destination);
    if (cached.exists) {
      if (cached.size === asset.sizeBytes && await this.checkDigest(destination, asset)) return destination;
      await this.runtime.remove(destination);
    }

    const partial = destination + '.part';
    try {
      await this.runtime.remove(partial);
      const url = this.config.baseUrl + '/' + asset.path.split('/').map(encodeURIComponent).join('/');
      await this.runtime.download(url, partial);
      const info = await this.runtime.fileInfo(partial);
      if (!info.exists || info.size !== asset.sizeBytes) throw new Error('Tamanho divergente em ' + asset.path + '.');
      if (!(await this.checkDigest(partial, asset))) throw new Error('SHA-256 divergente em ' + asset.path + '.');
      await this.runtime.move(partial, destination);
      return destination;
    } catch (error) {
      await this.runtime.remove(partial);
      throw error;
    }
  }

  private async checkDigest(path: string, asset: CatalogAsset): Promise<boolean> {
    if (this.runtime.chunks) {
      const digest = new Sha256();
      let length = 0;
      for await (const chunk of this.runtime.chunks(path)) {
        length += chunk.byteLength;
        if (length > asset.sizeBytes) return false;
        digest.update(chunk);
      }
      return length === asset.sizeBytes && digest.digest() === asset.sha256;
    }
    if (this.runtime.readBase64) {
      const bytes = decodeBase64(await this.runtime.readBase64(path));
      return bytes.byteLength === asset.sizeBytes && sha256(bytes) === asset.sha256;
    }
    throw new Error('Verificação de integridade do catálogo indisponível.');
  }
}
