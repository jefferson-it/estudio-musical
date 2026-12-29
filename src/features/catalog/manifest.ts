export interface CatalogAsset { path: string; sizeBytes: number; sha256: string; mediaType: string }
export interface CatalogHymn { id: string; number?: number; title: string; score: CatalogAsset; interpretation: CatalogAsset; pdf?: CatalogAsset }
export interface CatalogTimbre { id: string; title: string; assets: CatalogAsset[] }
export interface CatalogBook { id: string; title: string; pdf: CatalogAsset }
export interface CatalogManifest {
  schemaVersion: 1;
  version: string;
  generatedAt: string;
  status?: 'preparing' | 'available';
  hymns: CatalogHymn[];
  timbres?: CatalogTimbre[];
  books?: CatalogBook[];
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function asset(value: unknown, label: string): CatalogAsset {
  if (!record(value)) throw new Error('Asset inválido: ' + label);
  const path = value.path, size = value.sizeBytes, hash = value.sha256, media = value.mediaType;
  if (typeof path !== 'string' || !path || path.startsWith('/') || path.includes('\\') ||
      /^[a-z]+:/i.test(path) || path.split('/').some((p) => !p || p === '.' || p === '..' || p.endsWith('.part'))) {
    throw new Error('Caminho de asset inválido: ' + label);
  }
  if (!Number.isSafeInteger(size) || (size as number) <= 0) throw new Error('Tamanho inválido: ' + label);
  if (typeof hash !== 'string' || !/^[a-f0-9]{64}$/i.test(hash)) throw new Error('SHA-256 inválido: ' + label);
  if (typeof media !== 'string' || !media.trim()) throw new Error('MIME type inválido: ' + label);
  return { path, sizeBytes: size as number, sha256: hash.toLowerCase(), mediaType: media };
}
export function parseCatalogManifest(input: unknown): CatalogManifest {
  if (!record(input) || input.schemaVersion !== 1 || typeof input.version !== 'string' ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(input.version) || typeof input.generatedAt !== 'string' ||
      !Number.isFinite(Date.parse(input.generatedAt)) || !Array.isArray(input.hymns) ||
      (input.timbres !== undefined && !Array.isArray(input.timbres)) ||
      (input.books !== undefined && !Array.isArray(input.books)) ||
      (input.status !== undefined && input.status !== 'preparing' && input.status !== 'available')) {
    throw new Error('Manifesto inválido: schemaVersion 1 e cabeçalho obrigatório.');
  }
  const ids = new Set<string>();
  const hymns = input.hymns.map((raw, index): CatalogHymn => {
    if (!record(raw) || typeof raw.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(raw.id) ||
        typeof raw.title !== 'string' || !raw.title.trim()) throw new Error('Hino inválido no índice ' + index);
    if (ids.has(raw.id)) throw new Error('ID de hino duplicado: ' + raw.id);
    ids.add(raw.id);
    if (raw.number !== undefined && (!Number.isSafeInteger(raw.number) || (raw.number as number) <= 0)) {
      throw new Error('Número inválido para o hino ' + raw.id);
    }
    const score = asset(raw.score, raw.id + '/score.mxl');
    const interpretation = asset(raw.interpretation, raw.id + '/interpretation.json');
    const expectedRoot = 'versions/' + input.version + '/hymns/' + raw.id + '/';
    if (score.path !== expectedRoot + 'score.mxl' || interpretation.path !== expectedRoot + 'interpretation.json') {
      throw new Error('Cada hino deve usar hymns/{id}/score.mxl e interpretation.json: ' + raw.id);
    }
    const pdf = raw.pdf === undefined ? undefined : asset(raw.pdf, raw.id + '/score.pdf');
    if (pdf && (pdf.path !== expectedRoot + 'score.pdf' || pdf.mediaType !== 'application/pdf')) {
      throw new Error('PDF deve usar hymns/{id}/score.pdf: ' + raw.id);
    }
    return { id: raw.id, ...(raw.number === undefined ? {} : { number: raw.number as number }),
      title: raw.title, score, interpretation, ...(pdf ? { pdf } : {}) };
  });
  const timbreIds = new Set<string>();
  const rawTimbres = Array.isArray(input.timbres) ? input.timbres : [];
  const timbres = rawTimbres.map((raw, index): CatalogTimbre => {
    if (!record(raw) || typeof raw.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(raw.id) ||
        typeof raw.title !== 'string' || !raw.title.trim() || !Array.isArray(raw.assets) || raw.assets.length === 0) {
      throw new Error('Timbre inválido no índice ' + index);
    }
    if (timbreIds.has(raw.id)) throw new Error('ID de timbre duplicado: ' + raw.id);
    timbreIds.add(raw.id);
    const expectedRoot = 'versions/' + input.version + '/timbres/' + raw.id + '/';
    const paths = new Set<string>();
    const assets = raw.assets.map((item, assetIndex) => {
      const parsed = asset(item, raw.id + '/asset-' + assetIndex);
      if (!parsed.path.startsWith(expectedRoot) || parsed.path.length === expectedRoot.length) {
        throw new Error('Asset de timbre deve ficar sob ' + expectedRoot + ': ' + raw.id);
      }
      if (paths.has(parsed.path)) throw new Error('Asset de timbre duplicado: ' + parsed.path);
      paths.add(parsed.path);
      return parsed;
    });
    return { id: raw.id, title: raw.title, assets };
  });
  const bookIds = new Set<string>();
  const books = (Array.isArray(input.books) ? input.books : []).map((raw, index): CatalogBook => {
    if (!record(raw) || typeof raw.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(raw.id) ||
        typeof raw.title !== 'string' || !raw.title.trim()) {
      throw new Error('Hinário inválido no índice ' + index);
    }
    if (bookIds.has(raw.id)) throw new Error('ID de hinário duplicado: ' + raw.id);
    bookIds.add(raw.id);
    const pdf = asset(raw.pdf, raw.id + '/book.pdf');
    if (pdf.path !== 'versions/' + input.version + '/books/' + raw.id + '/book.pdf' ||
        pdf.mediaType !== 'application/pdf') {
      throw new Error('Hinário deve usar books/{id}/book.pdf: ' + raw.id);
    }
    return { id: raw.id, title: raw.title, pdf };
  });
  const status = hymns.length || timbres.length || books.length ? 'available' : 'preparing';
  if (input.status !== undefined && input.status !== status) {
    throw new Error('Estado do catálogo incompatível com o conteúdo do manifesto.');
  }
  return { schemaVersion: 1, version: input.version, generatedAt: input.generatedAt, status, hymns, timbres, books };
}
