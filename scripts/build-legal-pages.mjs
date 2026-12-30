import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cache = new Map();

function loadTs(relativePath) {
  const absolute = path.resolve(root, relativePath);
  if (cache.has(absolute)) return cache.get(absolute).exports;
  const source = fs.readFileSync(absolute, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  cache.set(absolute, module);
  const localRequire = (specifier) => {
    if (specifier.startsWith('@/')) return loadTs('src/' + specifier.slice(2) + '.ts');
    throw new Error('Import não previsto no exportador legal: ' + specifier);
  };
  new Function('require', 'module', 'exports', output)(localRequire, module, module.exports);
  return module.exports;
}

const documents = [
  ['privacidade', loadTs('src/content/legal/privacy.ts').privacyDocument],
  ['termos', loadTs('src/content/legal/terms.ts').termsDocument],
  ['cookies', loadTs('src/content/legal/cookies.ts').cookiesDocument],
  ['sobre', loadTs('src/content/legal/about.ts').aboutDocument],
];

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

function render(document, slug) {
  const sections = document.sections.map((section) => {
    const paragraphs = (section.paragraphs ?? []).map((p) => '<p>' + escapeHtml(p) + '</p>').join('\n');
    const bullets = section.bullets?.length
      ? '<ul>' + section.bullets.map((item) => '<li>' + escapeHtml(item) + '</li>').join('') + '</ul>'
      : '';
    return '<section><h2>' + escapeHtml(section.heading) + '</h2>' + paragraphs + bullets + '</section>';
  }).join('\n');
  const links = (document.links ?? []).map((link) =>
    '<li><a href="' + escapeHtml(link.url) + '">' + escapeHtml(link.label) + '</a></li>').join('');
  const description = escapeHtml(document.summary);
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="index,follow">
<meta name="description" content="${description}">
<link rel="canonical" href="https://sm-cdn.jefferson.app.br/${slug}">
<title>${escapeHtml(document.title)} · Estúdio Musical</title>
<style>
:root{color-scheme:light;--ink:#18231f;--muted:#58665f;--paper:#f6f3ec;--surface:#fffefa;--line:#d9ded6;--accent:#287a65}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.75 system-ui,-apple-system,"Segoe UI",sans-serif}
main{width:min(860px,calc(100% - 32px));margin:48px auto;padding:clamp(24px,5vw,56px);background:var(--surface);border:1px solid var(--line);border-radius:22px}
header{padding-bottom:24px;border-bottom:1px solid var(--line)}.brand{color:var(--accent);font-size:.8rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
h1{font-size:clamp(2rem,5vw,2.8rem);line-height:1.15;margin:12px 0}h2{font-size:1.22rem;line-height:1.35;margin:32px 0 10px}
p,li{color:var(--ink)}p{margin:10px 0}ul{padding-left:24px}li{margin:8px 0}.meta{color:var(--muted);font-size:.9rem}
footer{border-top:1px solid var(--line);margin-top:36px;padding-top:18px;color:var(--muted);font-size:.9rem}a{color:var(--accent)}
@media(max-width:600px){main{margin:16px auto;border-radius:14px}}
</style>
</head>
<body><main>
<header><div class="brand">GuaraTech · Estúdio Musical</div><h1>${escapeHtml(document.title)}</h1>
<div class="meta">Versão ${escapeHtml(document.versionLabel)} · Atualizado em ${escapeHtml(document.updatedAtLabel)}</div>
<p>${description}</p></header>
${sections}
${links ? '<section><h2>Links institucionais</h2><ul>' + links + '</ul></section>' : ''}
<footer>Documento institucional vigente do Estúdio Musical · ${escapeHtml(document.title)} · Versão ${escapeHtml(document.versionLabel)}</footer>
</main></body></html>`;
}

for (const [slug, document] of documents) {
  const destination = path.join(root, 'cdn-public', slug, 'index.html');
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, render(document, slug) + '\n');
  console.log(destination);
}
