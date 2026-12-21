// Prepara la cartella dist/ con i soli file da pubblicare su Cloudflare Pages.
// Impostazioni di Pages: comando di build "node scripts/build-site.mjs", cartella di output "dist".
// Restano fuori i file di lavoro (appunti, script, test, server locale): il codice sorgente completo
// resta comunque pubblico nel repository GitHub, come richiede la GPL.
import { cpSync, rmSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = `${root}dist`;

// Percorsi (dalla radice del progetto) da NON pubblicare.
export const EXCLUDED = [
  '.git', '.github', '.gitignore', '.nojekyll', '.DS_Store', 'node_modules', 'dist',
  'CLAUDE.md', 'README.md', 'package.json', 'package-lock.json', 'server.py',
  'Avvia CHES54.command', 'Avvia CHES54.bat',
  'scripts', 'test', 'docs',
  'data/examples/source', 'data/puzzles/source', 'data/openings/tree-source',
];

const skip = (rel) => EXCLUDED.some((p) => rel === p || rel.startsWith(`${p}/`)) || rel.endsWith('.log');

rmSync(out, { recursive: true, force: true });
for (const name of readdirSync(root)) {
  if (skip(name)) continue;
  cpSync(`${root}${name}`, `${out}/${name}`, {
    recursive: true,
    filter: (src) => !skip(src.slice(root.length)),
  });
}
console.log('dist/ pronta');
