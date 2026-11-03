// Regola di CLAUDE.md: ogni file servito va nella lista FILES di sw.js (per l'uso offline).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const root = (p) => new URL(`../${p}`, import.meta.url);
const sw = readFileSync(root('sw.js'), 'utf8');

test('sw.js: tutti i moduli di src/ (tranne quelli solo per Node) sono nella cache offline', () => {
  const modules = readdirSync(root('src'), { recursive: true })
    .filter((f) => f.endsWith('.js') && !f.endsWith('node-transport.js'));
  const missing = modules.filter((f) => !sw.includes(`'${f}'`));
  assert.deepEqual(missing, []);
});

test('sw.js: i file elencati esistono', () => {
  const list = [...sw.matchAll(/'([\w./-]+\.(?:js|json|css|html|svg|png|wasm|md|webmanifest))'/g)].map((m) => m[1]);
  // I moduli sono elencati senza "src/" (vedi .map in sw.js); gli altri file dalla radice.
  for (const f of list) assert.ok(existsSync(root(f)) || existsSync(root(`src/${f}`)), `${f} non esiste`);
});

// Con "cache prima" i telefoni vedono un file nuovo solo se cambia VERSION: se cambia un file servito dall'app, anche
// VERSION deve essere cambiata rispetto all'ultimo commit che l'ha modificata.
test('sw.js: VERSION cambiata se sono cambiati file serviti (altrimenti i telefoni non si aggiornano)', async (t) => {
  const { execFileSync } = await import('node:child_process');
  const git = (...args) => execFileSync('git', args, { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).trim();
  let base;
  try { base = git('log', '-1', '--format=%H', '-G', "^const VERSION = '", '--', 'sw.js'); } catch { return t.skip('git non disponibile'); }
  if (!base) return t.skip('nessun commit con VERSION');
  const versionOf = (text) => text.match(/^const VERSION = '([^']+)'/m)?.[1];
  const served = (f) => /^(index\.html|style\.css|manifest\.webmanifest|LICENSE|THIRD-PARTY-NOTICES\.md|(src|lib|engine|pieces|icons|fonts|data)\/)/.test(f)
    && !/(^|\/)(source|tree-source)\//.test(f) && !/^data\/.*\.md$/.test(f) && !/^engine\/(README\.md|package\.json)$/.test(f);
  const changed = [...git('diff', '--name-only', base).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')]
    .filter(Boolean).filter(served);
  if (!changed.length) return;
  assert.notEqual(versionOf(sw), versionOf(git('show', `${base}:sw.js`)),
    `file serviti cambiati (${changed.slice(0, 5).join(', ')}${changed.length > 5 ? '…' : ''}) ma VERSION in sw.js è la stessa`);
});
