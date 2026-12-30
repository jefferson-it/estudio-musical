import type { CatalogManifest } from './manifest';

/**
 * Minimal catalog metadata shipped inside every app build.
 * Rights-restricted hymn content is deliberately not bundled until its
 * source files and written distribution permissions are available.
 */
export const BUNDLED_CATALOG_MANIFEST: CatalogManifest = {
  schemaVersion: 1,
  version: '2026.12.29.bundled',
  generatedAt: '2026-12-29T00:00:00.000Z',
  status: 'preparing',
  distributionScope: 'public',
  hymnals: [],
  hymns: [],
  timbres: [],
  books: [],
};
