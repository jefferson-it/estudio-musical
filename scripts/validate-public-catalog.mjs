#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readFile, realpath, readdir } from 'node:fs/promises';
import path from 'node:path';

const rootArg = process.argv[2] ?? 'cdn-public';
const root = path.resolve(rootArg);
const fail = (message) => {
  console.error(`CATALOG PUBLICATION BLOCKED: ${message}`);
  process.exit(1);
};

if (process.env.CATALOG_PUBLICATION_AUTHORIZED !== 'true') {
  fail('repository variable CATALOG_PUBLICATION_AUTHORIZED must be exactly "true".');
}

const rootReal = await realpath(root).catch(() => fail(`directory not found: ${root}`));
const manifestPath = path.join(rootReal, 'manifest.json');
const manifest = await readFile(manifestPath, 'utf8').then(JSON.parse).catch(() => fail('manifest.json is missing or invalid JSON.'));
if (manifest.schemaVersion !== 1 || manifest.status !== 'available') fail('manifest must use schemaVersion=1 and status=available.');
if (manifest.distributionScope !== 'public') fail('manifest distributionScope must be "public"; loopback-only catalogs cannot be deployed.');
if (typeof manifest.version !== 'string' || !/^[a-zA-Z0-9._-]+$/.test(manifest.version)) fail('manifest version is missing or invalid.');

const cname = await readFile(path.join(rootReal, 'CNAME'), 'utf8').catch(() => fail('CNAME file is missing.'));
if (cname.trim() !== 'sm-cdn.jefferson.app.br') fail('CNAME must contain exactly sm-cdn.jefferson.app.br.');
await lstat(path.join(rootReal, '.nojekyll')).catch(() => fail('.nojekyll file is missing.'));

const hymns = Array.isArray(manifest.hymns) ? manifest.hymns : [];
const books = Array.isArray(manifest.books) ? manifest.books : [];
const timbres = Array.isArray(manifest.timbres) ? manifest.timbres : [];
if (!hymns.length || !books.length) fail('public catalog must include hymns and books; empty catalogs are not deployable.');
for (const hymn of hymns) {
  if (hymn.rightsStatus !== 'authorized') fail(`hymn ${hymn.id ?? '(unknown)'} does not declare rightsStatus=authorized.`);
}
for (const book of books) {
  if (book.rightsStatus !== 'authorized') fail(`book ${book.id ?? '(unknown)'} does not declare rightsStatus=authorized.`);
}
for (const timbre of timbres) {
  if (timbre.sourceLicense !== 'CC0-1.0' && timbre.rightsStatus !== 'authorized') {
    fail(`timbre ${timbre.id ?? '(unknown)'} has no recognized public license or explicit authorization.`);
  }
}

const assets = [];
function collect(value) {
  if (Array.isArray(value)) return value.forEach(collect);
  if (!value || typeof value !== 'object') return;
  if (typeof value.path === 'string' && Number.isSafeInteger(value.sizeBytes) && typeof value.sha256 === 'string') assets.push(value);
  Object.values(value).forEach(collect);
}
collect(manifest);
if (!assets.length) fail('manifest contains no assets.');

const seen = new Set();
for (const asset of assets) {
  const relative = asset.path;
  if (seen.has(relative)) fail(`duplicate asset path: ${relative}`);
  seen.add(relative);
  if (relative.includes('\\') || path.posix.isAbsolute(relative) || path.posix.normalize(relative) !== relative || relative.split('/').includes('..')) {
    fail(`unsafe asset path: ${relative}`);
  }
  if (!relative.startsWith(`versions/${manifest.version}/`)) fail(`asset is outside immutable version ${manifest.version}: ${relative}`);
  if (!/^[a-f0-9]{64}$/.test(asset.sha256)) fail(`invalid SHA-256 for ${relative}`);
  const target = path.resolve(rootReal, relative);
  if (!target.startsWith(rootReal + path.sep)) fail(`asset escapes CDN root: ${relative}`);
  const info = await lstat(target).catch(() => fail(`missing asset: ${relative}`));
  if (!info.isFile() || info.isSymbolicLink()) fail(`asset is not a regular file: ${relative}`);
  const targetReal = await realpath(target);
  if (!targetReal.startsWith(rootReal + path.sep)) fail(`asset resolves outside CDN root: ${relative}`);
  if (info.size !== asset.sizeBytes) fail(`size mismatch for ${relative}: expected ${asset.sizeBytes}, got ${info.size}`);
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(targetReal)) hash.update(chunk);
  if (hash.digest('hex') !== asset.sha256) fail(`SHA-256 mismatch for ${relative}`);
}

const forbidden = /(^|\/)(\.env(?:\.|$)|.*\.(?:pem|key|p8|p12|jks|mobileprovision)|id_rsa|id_ed25519)$/i;
const legalPages = [
  'privacidade/index.html',
  'termos/index.html',
  'cookies/index.html',
  'sobre/index.html',
];
const allowedFiles = new Set([
  'CNAME', '.nojekyll', 'manifest.json', ...legalPages,
  `versions/${manifest.version}/manifest.json`,
  ...seen,
]);
let publishedBytes = 0;
async function scan(directory, prefix = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (forbidden.test(relative)) fail(`sensitive-looking file is not allowed in CDN output: ${relative}`);
    const full = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) fail(`symlink is not allowed in CDN output: ${relative}`);
    if (entry.isDirectory()) {
      await scan(full, relative);
    } else if (entry.isFile()) {
      if (!allowedFiles.has(relative)) fail(`unreferenced file is not allowed in CDN output: ${relative}`);
      publishedBytes += (await lstat(full)).size;
    } else {
      fail(`unsupported filesystem entry in CDN output: ${relative}`);
    }
  }
}
await scan(rootReal);

// GitHub Pages has a 1 GB recommended published-site limit; keep a safety margin.
if (publishedBytes > 950_000_000) fail(`published CDN payload totals ${publishedBytes} bytes; exceeds the 950 MB safety ceiling.`);
console.log(`Validated ${assets.length} assets (${publishedBytes} published bytes), ${hymns.length} hymns, ${books.length} books and ${timbres.length} timbres.`);
console.log(`Ready for https://sm-cdn.jefferson.app.br/ (catalog version ${manifest.version}).`);
