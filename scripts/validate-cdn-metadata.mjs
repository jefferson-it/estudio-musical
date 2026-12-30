#!/usr/bin/env node
import { readFile, readdir, lstat } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve(process.argv[2] ?? 'cdn-public');
const fail = (message) => {
  console.error(`CDN METADATA PUBLICATION BLOCKED: ${message}`);
  process.exit(1);
};

const manifestPath = path.join(root, 'manifest.json');
const manifest = await readFile(manifestPath, 'utf8')
  .then(JSON.parse)
  .catch(() => fail('manifest.json is missing or invalid JSON.'));

if (manifest.schemaVersion !== 1 ||
    typeof manifest.version !== 'string' ||
    !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(manifest.version) ||
    !Number.isFinite(Date.parse(manifest.generatedAt))) {
  fail('manifest header is invalid.');
}
if (manifest.status !== 'preparing' || manifest.distributionScope !== 'public') {
  fail('metadata-only manifest must be status=preparing and distributionScope=public.');
}
for (const key of ['hymnals', 'hymns', 'timbres', 'books']) {
  if (!Array.isArray(manifest[key]) || manifest[key].length !== 0) {
    fail(`${key} must be an empty array; no catalog metadata or assets may be published in metadata-only mode.`);
  }
}
const expectedKeys = ['schemaVersion', 'version', 'generatedAt', 'status', 'distributionScope', 'hymnals', 'hymns', 'timbres', 'books'];
if (Object.keys(manifest).sort().join('|') !== [...expectedKeys].sort().join('|')) {
  fail('manifest contains unexpected fields.');
}
const cname = await readFile(path.join(root, 'CNAME'), 'utf8').catch(() => fail('CNAME is missing.'));
if (cname.trim() !== 'sm-cdn.jefferson.app.br') fail('CNAME must be sm-cdn.jefferson.app.br.');
await lstat(path.join(root, '.nojekyll')).catch(() => fail('.nojekyll is missing.'));

const legalPages = [
  'privacidade/index.html',
  'termos/index.html',
  'cookies/index.html',
  'sobre/index.html',
];
for (const page of legalPages) {
  const html = await readFile(path.join(root, page), 'utf8').catch(() => fail(`legal page is missing: ${page}`));
  if (!html.includes('<!doctype html>') || !html.includes('Estúdio Musical')) {
    fail(`legal page is not a valid Estúdio Musical HTML document: ${page}`);
  }
}

const allowed = new Set([
  'CNAME', '.nojekyll', 'manifest.json',
  ...legalPages,
]);
const scan = async (directory, prefix = '') => {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink()) fail(`symlink is forbidden: ${relative}`);
    if (entry.isDirectory()) {
      await scan(path.join(directory, entry.name), relative);
    } else if (!entry.isFile() || !allowed.has(relative)) {
      fail(`metadata-only publication contains an unexpected file: ${relative}`);
    }
  }
};
await scan(root);
console.log(`Validated safe metadata-only manifest ${manifest.version}; catalog arrays are empty and four legal pages are present.`);
