export interface CatalogAsset { path: string; sizeBytes: number; sha256: string; mediaType: string }
export interface CatalogHymn {
  id: string;
  number?: number;
  title: string;
  hymnalId?: string;
  kind?: 'hymn' | 'chorus';
  tonality?: string;
  rightsStatus?: string;
  score: CatalogAsset;
  musicxml?: CatalogAsset;
  interpretation: CatalogAsset;
  pdf?: CatalogAsset;
}
export interface CatalogTimbre {
  id: string;
  title: string;
  assets: CatalogAsset[];
  program?: number;
  category?: string;
  sourceLicense?: string;
}
export interface CatalogBook {
  id: string;
  title: string;
  pdf: CatalogAsset;
  pageCount?: number;
  role?: string;
  tonality?: string;
  rightsStatus?: string;
}
export interface CatalogHymnal {
  id: string;
  title: string;
  tonality: string;
  bookId: string;
  itemIds: string[];
  hymnCount: number;
  chorusCount: number;
  description?: string;
  rightsStatus?: string;
}
export interface CatalogManifest {
  schemaVersion: 1;
  version: string;
  generatedAt: string;
  status?: 'preparing' | 'available';
  distributionScope?: 'loopback-only' | 'public';
  hymnals?: CatalogHymnal[];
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
      (input.hymnals !== undefined && !Array.isArray(input.hymnals)) ||
      (input.status !== undefined && input.status !== 'preparing' && input.status !== 'available') ||
      (input.distributionScope !== undefined && input.distributionScope !== 'loopback-only' && input.distributionScope !== 'public')) {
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
    const musicxml = raw.musicxml === undefined ? undefined : asset(raw.musicxml, raw.id + '/score.musicxml');
    const interpretation = asset(raw.interpretation, raw.id + '/interpretation.json');
    const expectedRoot = 'versions/' + input.version + '/hymns/' + raw.id + '/';
    if ((score.path !== expectedRoot + 'score.mxl' && score.path !== expectedRoot + 'score-mxl.mxl') ||
        (musicxml && musicxml.path !== expectedRoot + 'score.musicxml') ||
        interpretation.path !== expectedRoot + 'interpretation.json') {
      throw new Error('Cada hino deve usar score.mxl e interpretation.json em hymns/{id}/: ' + raw.id);
    }
    if (musicxml && musicxml.mediaType !== 'application/vnd.recordare.musicxml+xml' && musicxml.mediaType !== 'application/xml') {
      throw new Error('MusicXML precisa de MIME type MusicXML/XML: ' + raw.id);
    }
    const hymnalId = raw.hymnalId;
    if (hymnalId !== undefined && (typeof hymnalId !== 'string' || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(hymnalId))) {
      throw new Error('Hinário inválido para o hino ' + raw.id);
    }
    const kind = raw.kind === undefined ? 'hymn' : raw.kind;
    if (kind !== 'hymn' && kind !== 'chorus') throw new Error('Tipo de peça inválido: ' + raw.id);
    const tonality = raw.tonality;
    if (tonality !== undefined && (typeof tonality !== 'string' || !tonality.trim())) throw new Error('Tonalidade inválida: ' + raw.id);
    const pdf = raw.pdf === undefined ? undefined : asset(raw.pdf, raw.id + '/score.pdf');
    if (pdf && ((pdf.path !== expectedRoot + 'score.pdf' && pdf.path !== expectedRoot + 'score-pdf.pdf') || pdf.mediaType !== 'application/pdf')) {
      throw new Error('PDF deve usar hymns/{id}/score.pdf: ' + raw.id);
    }
    return {
      id: raw.id,
      ...(raw.number === undefined ? {} : { number: raw.number as number }),
      title: raw.title,
      ...(typeof hymnalId === 'string' ? { hymnalId } : {}),
      kind,
      ...(typeof tonality === 'string' ? { tonality } : {}),
      ...(typeof raw.rightsStatus === 'string' ? { rightsStatus: raw.rightsStatus } : {}),
      score,
      ...(musicxml ? { musicxml } : {}),
      interpretation,
      ...(pdf ? { pdf } : {}),
    };
  });
  hymns.sort((a, b) => {
    const kindOrder = (a.kind === 'chorus' ? 1 : 0) - (b.kind === 'chorus' ? 1 : 0);
    if (kindOrder !== 0) return kindOrder;
    const numberOrder = (a.number ?? Number.MAX_SAFE_INTEGER) - (b.number ?? Number.MAX_SAFE_INTEGER);
    return numberOrder || a.id.localeCompare(b.id, 'pt-BR', { numeric: true });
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
    const program = raw.program;
    const category = raw.category;
    const sourceLicense = raw.sourceLicense;
    if (program !== undefined && (!Number.isSafeInteger(program) || (program as number) < 1 || (program as number) > 200)) {
      throw new Error('Programa de timbre inválido: ' + raw.id);
    }
    if (category !== undefined && (typeof category !== 'string' || !category.trim())) throw new Error('Categoria de timbre inválida: ' + raw.id);
    if (sourceLicense !== undefined && (typeof sourceLicense !== 'string' || !sourceLicense.trim())) throw new Error('Licença de timbre inválida: ' + raw.id);
    return {
      id: raw.id, title: raw.title, assets,
      ...(typeof program === 'number' ? { program } : {}),
      ...(typeof category === 'string' ? { category } : {}),
      ...(typeof sourceLicense === 'string' ? { sourceLicense } : {}),
    };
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
    if ((pdf.path !== 'versions/' + input.version + '/books/' + raw.id + '/book.pdf' &&
        pdf.path !== 'versions/' + input.version + '/books/' + raw.id + '/book-pdf.pdf') ||
        pdf.mediaType !== 'application/pdf') {
      throw new Error('Hinário deve usar books/{id}/book.pdf: ' + raw.id);
    }
    const pageCount = raw.pageCount;
    if (pageCount !== undefined && (!Number.isSafeInteger(pageCount) || (pageCount as number) <= 0)) {
      throw new Error('Contagem de páginas inválida: ' + raw.id);
    }
    const role = raw.role;
    const tonality = raw.tonality;
    const rightsStatus = raw.rightsStatus;
    if (role !== undefined && (typeof role !== 'string' || !role.trim())) throw new Error('Role inválida: ' + raw.id);
    if (tonality !== undefined && (typeof tonality !== 'string' || !tonality.trim())) throw new Error('Tonalidade inválida: ' + raw.id);
    if (rightsStatus !== undefined && typeof rightsStatus !== 'string') throw new Error('Direitos inválidos: ' + raw.id);
    return {
      id: raw.id,
      title: raw.title,
      pdf,
      ...(typeof pageCount === 'number' ? { pageCount } : {}),
      ...(typeof role === 'string' ? { role } : {}),
      ...(typeof tonality === 'string' ? { tonality } : {}),
      ...(typeof rightsStatus === 'string' ? { rightsStatus } : {}),
    };
  });
  const hymnalIds = new Set<string>();
  const hymnals = (Array.isArray(input.hymnals) ? input.hymnals : []).map((raw, index): CatalogHymnal => {
    if (!record(raw) || typeof raw.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(raw.id) ||
        typeof raw.title !== 'string' || !raw.title.trim() || typeof raw.tonality !== 'string' || !raw.tonality.trim() ||
        typeof raw.bookId !== 'string' || !bookIds.has(raw.bookId) || !Array.isArray(raw.itemIds) || raw.itemIds.length === 0 ||
        !Number.isSafeInteger(raw.hymnCount) || (raw.hymnCount as number) < 0 ||
        !Number.isSafeInteger(raw.chorusCount) || (raw.chorusCount as number) < 0) {
      throw new Error('Hinário inválido no índice ' + index);
    }
    if (hymnalIds.has(raw.id)) throw new Error('Hinário duplicado: ' + raw.id);
    hymnalIds.add(raw.id);
    const itemIds = new Set<string>();
    for (const itemId of raw.itemIds) {
      if (typeof itemId !== 'string' || itemIds.has(itemId)) throw new Error('Peça duplicada ou inválida no hinário ' + raw.id);
      itemIds.add(itemId);
      const item = hymns.find((hymn) => hymn.id === itemId);
      if (!item || item.hymnalId !== raw.id) throw new Error('Peça fora do hinário ' + raw.id + ': ' + itemId);
    }
    const hymnCount = hymns.filter((item) => item.hymnalId === raw.id && item.kind !== 'chorus').length;
    const chorusCount = hymns.filter((item) => item.hymnalId === raw.id && item.kind === 'chorus').length;
    if (hymnCount !== raw.hymnCount || chorusCount !== raw.chorusCount || itemIds.size !== hymnCount + chorusCount) {
      throw new Error('Contagem de peças incompatível no hinário ' + raw.id);
    }
    if (raw.description !== undefined && (typeof raw.description !== 'string' || !raw.description.trim())) {
      throw new Error('Descrição inválida no hinário ' + raw.id);
    }
    return {
      id: raw.id, title: raw.title, tonality: raw.tonality, bookId: raw.bookId,
      itemIds: [...itemIds], hymnCount, chorusCount,
      ...(typeof raw.description === 'string' ? { description: raw.description } : {}),
      ...(typeof raw.rightsStatus === 'string' ? { rightsStatus: raw.rightsStatus } : {}),
    };
  });
  const status = hymns.length || timbres.length || books.length ? 'available' : 'preparing';
  if (input.status !== undefined && input.status !== status) {
    throw new Error('Estado do catálogo incompatível com o conteúdo do manifesto.');
  }
  return {
    schemaVersion: 1, version: input.version, generatedAt: input.generatedAt, status,
    ...(input.distributionScope === 'loopback-only' || input.distributionScope === 'public'
      ? { distributionScope: input.distributionScope } : {}),
    hymnals, hymns, timbres, books,
  };
}
