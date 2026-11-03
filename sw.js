// Service worker: salva l'app (motore compreso) e la serve dalla cache ("cache prima"): apertura immediata, uguale
// online e offline. Cambia VERSION quando aggiorni i file: il browser ricontrolla sw.js a ogni apertura (no-cache in
// _headers), scarica la versione nuova in background e l'app mostra "Nuova versione disponibile · Aggiorna".
const VERSION = 'ches54-v34';
const FILES = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  ...[
    'config/engine.js', 'config/analysis.js', 'config/ui.js',
    'engine/engine.js', 'engine/uci-parser.js', 'engine/score.js', 'engine/cache.js',
    'analysis/winpct.js', 'analysis/pgn.js', 'analysis/game-model.js', 'analysis/accuracy.js',
    'analysis/classify.js', 'analysis/openings.js', 'analysis/key-moments.js',
    'analysis/game-analyzer.js', 'analysis/retry.js', 'analysis/material.js', 'analysis/explain.js',
    'analysis/advantage.js', 'analysis/tactics.js', 'analysis/puzzle.js', 'analysis/lesson.js', 'analysis/online-games.js', 'analysis/my-mistakes.js', 'analysis/play.js', 'analysis/share.js', 'analysis/opening-tree.js', 'analysis/opening-study.js',
    'ui/app.js', 'ui/board.js', 'ui/notation.js', 'ui/classification.js', 'ui/evalbar.js',
    'ui/eval-graph.js', 'ui/engine-lines.js', 'ui/move-list.js', 'ui/summary.js', 'ui/explanations.js',
    'ui/library.js', 'ui/coach.js', 'ui/puzzles.js', 'ui/lessons.js', 'ui/position.js', 'ui/online-games.js', 'ui/backup.js', 'ui/play.js', 'ui/audio.js', 'ui/openings.js', 'ui/support.js', 'ui/analytics.js', 'ui/update.js', 'i18n/i18n.js', 'i18n/en.js',
  ].map((f) => `src/${f}`),
  'lib/chess.js',
  'engine/stockfish.js',
  'engine/stockfish.wasm',
  'data/openings/openings.json',
  // Libreria: solo l'indice; i PGN si scaricano quando servono (e poi restano in cache, vedi 'fetch').
  'data/examples/index.json',
  'data/examples/index.en.json',
  'data/puzzles/puzzles.json',
  // Aperture: catalogo, albero e statistiche (~qualche MB in tutto), idee delle famiglie principali
  'data/openings/tree/index.json',
  ...['root', 'e4', 'd4', 'c4', 'Nf3', 'other'].map((g) => `data/openings/tree/stats-${g}.json`),
  ...['e4', 'd4', 'c4', 'Nf3', 'other'].map((g) => `data/openings/tree/tree-${g}.json`),
  'data/openings/ideas.json',
  'data/openings/ideas.en.json',
  'data/lessons/lessons.json',
  'data/sponsors/sponsors.json',
  'data/lessons/lessons.en.json',
  'LICENSE',
  'THIRD-PARTY-NOTICES.md',
  'fonts/inter-latin.woff2',
  'icons/icon.svg',
  'icons/favicon.svg',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  ...['w', 'b'].flatMap((c) => ['K', 'Q', 'R', 'B', 'N', 'P'].map((p) => `pieces/${c}${p}.svg`)),
];

// Immagini degli sponsor visibili, lette da sponsors.json: si aggiungono sponsor senza modificare questo file
function sponsorImages(cache) {
  return fetch('data/sponsors/sponsors.json', { cache: 'no-cache' })
    .then((r) => r.json())
    .then((d) => cache.addAll(d.sponsors.filter((s) => s.hidden !== true).flatMap((s) => [s.logo, s.photo]).filter(Boolean).map((f) => fresh(`data/sponsors/${f}`))))
    .catch(() => {}); // un'immagine mancante non deve bloccare l'installazione
}

// In installazione ogni file viene chiesto al server ("no-cache"): mai una copia vecchia dalla memoria del browser
const fresh = (f) => new Request(f, { cache: 'no-cache' });

self.addEventListener('install', (e) => {
  // Niente skipWaiting qui: la versione nuova aspetta che l'utente tocchi "Aggiorna" (messaggio sotto), così una pagina
  // aperta non si ritrova con file di due versioni diverse. Alla prima installazione si attiva subito comunque.
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map(fresh)).then(() => sponsorImages(c))));
});

self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Cache prima: i file dell'app vengono dalla cache di questa VERSION (una sola versione coerente, nessuna richiesta al
// server); quelli non ancora in cache (es. le partite della libreria) si scaricano e si salvano al primo uso.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Solo i file dell'app: le richieste ad altri siti (Lichess, Chess.com, Cloudflare Web Analytics) vanno direttamente
  // in rete, senza cache: se falliscono (offline, adblocker) l'errore resta loro e non tocca l'app
  if (new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    // Apertura della pagina (anche con ?section=… o #r=…): sempre la pagina principale salvata
    const key = e.request.mode === 'navigate' ? './' : e.request;
    const hit = await cache.match(key, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok && !res.redirected) cache.put(e.request, res.clone());
    return res;
  }));
});
