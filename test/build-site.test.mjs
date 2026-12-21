// La cartella pubblicata (dist/) deve contenere tutto ciò che serve all'app e niente file di lavoro.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';

const root = (p) => new URL(`../${p}`, import.meta.url);

test('build-site: dist/ ha i file dell\'app e non quelli di lavoro', () => {
  execFileSync(process.execPath, [new URL('../scripts/build-site.mjs', import.meta.url).pathname], { stdio: 'ignore' });
  const sw = readFileSync(root('sw.js'), 'utf8');
  const list = [...sw.matchAll(/'([\w./-]+\.(?:js|json|css|html|svg|png|wasm|md|webmanifest))'/g)].map((m) => m[1]);
  for (const f of ['index.html', 'sw.js', '_headers', '404.html', '404.css', 'robots.txt', 'sitemap.xml', 'LICENSE', ...list]) {
    assert.ok(existsSync(root(`dist/${f}`)) || existsSync(root(`dist/src/${f}`)), `${f} manca in dist/`);
  }
  for (const f of ['CLAUDE.md', 'README.md', 'server.py', 'package.json', 'scripts', 'test', 'docs', '.git', 'dist']) {
    assert.ok(!existsSync(root(`dist/${f}`)), `${f} non deve essere pubblicato`);
  }
});
