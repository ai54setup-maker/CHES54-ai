# CLAUDE.md — CHES54.com (nome precedente: CHES54.ai)

Web app (PWA) di analisi scacchistica con Stockfish nel browser. Obiettivo: arrivare al livello di
Game Review di Chess.com / analisi di Lichess e pubblicarla. Licenza del progetto: **GPLv3**.

L'utente è uno studente: spiega le scelte importanti in modo chiaro, in italiano.

## Principio guida (non negoziabile)
Ogni valutazione, numero, classificazione e spiegazione mostrata all'utente deve derivare
dall'output di Stockfish. Mai stime fatte "a occhio" o da un modello linguistico.
Se una formula o un'informazione non è verificabile, dichiaralo invece di inventarla.

## Modo di lavorare
- Lavoro a fasi (0–5, vedi sotto). A fine fase: fermarsi, riassumere (fatto / file / come testare /
  problemi aperti / proposta fase successiva) e attendere conferma.
- Prima di modifiche grandi o distruttive: mostrare il piano e chiedere conferma.
- Aggiornare questo file a ogni fase (architettura, comandi, formule, soglie).
- Il progetto è in `~/Desktop/ches54-ai` (repo git, branch `main`); spostato lì dall'utente il 2026-10-18,
  al posto della vecchia copia "CHES55" che non esiste più.

## Stato delle fasi
| Fase | Contenuto | Stato |
|---|---|---|
| 0 | Audit, piano, git, CLAUDE.md | ✅ completata |
| 1 | Motore: UCI + MultiPV configurabile, worker, normalizzazione punteggi, cache | ✅ completata |
| 2 | Analisi partita: PGN, win%, classificazione, accuracy, aperture, momenti chiave | ✅ completata |
| 3 | UI di revisione: grafico, barra, linee, icone, riepilogo, "ritenta" | ✅ completata |
| 4 | Spiegazioni basate solo sulle linee del motore | ✅ completata |
| 5 | Test (perft, PGN), prestazioni, licenze, README | ✅ completata |

### Seconda serie di fasi (richiesta del 2026-10-18)
La scheda Revisione non va cambiata nel funzionamento: solo aggiunte.
| Fase | Contenuto | Stato |
|---|---|---|
| A | Libreria di partite celebri (modale, filtri, ricerca, fonti verificate) | ✅ completata |
| B | Scheda "Analisi partita" al posto di "Analisi" (ricostruzione mossa per mossa, grafico, varianti) | ✅ completata |
| C | Allenatore: suggerimenti tattici dimostrati da Stockfish | ✅ completata |
| D | Rifinitura per telefono, prestazioni, documentazione | ✅ completata |

### Terza serie di fasi (richiesta del 2026-10-21)
Nuove sezioni Lezioni e Problemi + aspetto più "premium". Revisione e Analisi partita non cambiano nel funzionamento.
| Fase | Contenuto | Stato |
|---|---|---|
| E | Nuovo logo (cavallo formato da "5" e "4") e nuovo layout: barra laterale / barra in basso, 4 sezioni, tema scuro blu notte + ciano | ✅ completata |
| F | Risolvi problemi: selezione dal database di puzzle Lichess (CC0), ogni soluzione riverificata da Stockfish | ✅ completata |
| G | Lezioni interattive (tattiche, matti di base, principi di apertura, finali di base), posizioni verificate da Stockfish | ✅ completata |
| H | Rifinitura, telefono, offline, documentazione | ✅ completata |

Esperienza principale: **Revisione** (PGN → analisi) + **Analisi partita** (ricostruzione mossa per mossa, con Allenatore;
l'analisi libera da FEN è l'opzione "Parti da una posizione").

## Stack
- JavaScript puro con moduli ES, tipi via **JSDoc**. **Nessuna build**, nessuna dipendenza npm a runtime.
- Motore: Stockfish 17.1 lite WASM single-thread (`engine/`, da nmrugg/stockfish.js, GPLv3), in Web Worker.
- Regole: chess.js 1.4.0 vendorizzato in `lib/chess.js` (BSD-2-Clause).
- Pezzi: set "cburnett" (`pieces/`).
- Server locale: `server.py` (solo file statici, porta 5454).
- Test: `node --test` (runner incluso in Node ≥ 18; qui Node 24).

## Architettura
### Attuale (dopo la fase 4)
```
src/config/engine.js      N linee, profondità (preset), movetime, hash, dimensione cache
src/config/ui.js          frecce, mosse per linea, profondità della revisione, URL esempio, prefisso localStorage
src/config/analysis.js    win%, accuracy, soglie di classificazione, Great/Brilliant, analisi partita, aperture
src/engine/uci-parser.js  parsing puro di "info …" e "bestmove …"
src/engine/score.js       toWhitePov / toPov / formatScore ("M3", "-M5", "+0.35")
src/engine/cache.js       AnalysisCache (LRU, chiave = primi 4 campi FEN)
src/engine/engine.js      class Engine(transport): analyze(fen, opts) → Promise, coda, cancelAll()
src/engine/node-transport.js  Stockfish in processo figlio (solo Node: test/strumenti)
src/analysis/winpct.js    win% da cp/matto (cp limitati a ±1000)
src/analysis/pgn.js       parser PGN proprio (intestazioni, commenti multipli, varianti, NAG, [%clk], più partite)
src/analysis/game-model.js  gameFromPgn(): semimosse con FEN prima/dopo, UCI, legalità via chess.js, fine partita
src/analysis/accuracy.js  moveAccuracy, gameAccuracy (Lichess), meanAccuracy
src/analysis/classify.js  classifyMove, errorLevel (regole Lichess), Great/Brilliant (nostre)
src/analysis/openings.js  OpeningBook: identify(fensAfter) → { bookPlies, opening }
src/analysis/key-moments.js  semimosse con la variazione di win% più grande
src/analysis/game-analyzer.js  analyzeGame(game, engine, …); analyzeMove() = unico calcolo di una mossa (classificazione,
                          precisione, spiegazioni); analyzeLine() = partita parziale con le valutazioni pronte (memo per mossa)
src/analysis/advantage.js advantageOf() "chi sta meglio e di quanto"; turningPoint() "dove ho iniziato a perdere vantaggio"
src/analysis/tactics.js   Allenatore: recognizeTactic() dà il nome a una linea del motore; coachHints(); nullMoveFen()
src/analysis/retry.js     retryCandidates(), evaluateAttempt(): "ritenta la mossa" con le stesse regole della revisione
src/analysis/material.js  materialBalance, materialAlongLine (materiale a fine scambio lungo una variante)
src/analysis/explain.js   explainMove(): fatti strutturati dimostrati dalle linee del motore (nessun testo)
src/ui/explanations.js    formatExplanation(): testo italiano + variante citata (usato anche da analyze-pgn)
scripts/analyze-pgn.mjs   analisi di un PGN da terminale (stesso codice dell'app)
scripts/build-openings.mjs  data/openings/source/*.tsv → data/openings/openings.json
data/openings/            dataset lichess-org/chess-openings (CC0), fonte e commit in source/SOURCE.md
src/ui/app.js             stato dell'interfaccia e collegamento tra i moduli (nessuna formula)
src/ui/board.js           scacchiera: drag, tocco, frecce (anche tratteggiate), icona sulla casa (badge)
src/ui/notation.js        notazione italiana, linee numerate, parsing dell'input utente
src/ui/classification.js  nomi italiani e icone SVG delle categorie (simboli standard !!, !, ?!, ?, ??)
src/ui/evalbar.js, eval-graph.js, engine-lines.js, move-list.js, summary.js   componenti grafici
src/ui/coach.js           testo italiano dei suggerimenti dell'Allenatore (solo formulazione)
src/ui/library.js         finestra "Libreria partite": indice, filtri per categoria, ricerca (senza accenti), scelta → startReview()
data/examples/catalog.json  catalogo scritto a mano (metadati, categorie, "perché è famosa", mosse citate, selettori delle fonti): NESSUNA mossa
data/examples/index.json    generato: dati mostrati nella finestra (apertura calcolata da OpeningBook)
data/examples/games/*.pgn   generati: un PGN per partita, testo originale di PGN Mentor
data/examples/SOURCES.md    generato: fonti, date di download, SHA-256, partite escluse e perché
scripts/build-examples.mjs  scarica (PGN Mentor + chessgames.com), confronta, verifica, genera i file sopra
scripts/lib/examples.mjs    controlli condivisi da script e test (checkGame, compareGames, categoriesOf)
```
`js/explain.js` (spiegazioni euristiche non basate sul motore) è stato rimosso in fase 1;
le spiegazioni torneranno in fase 4, derivate solo dalle linee del motore.

### API del motore (src/engine/engine.js)
- `Engine.inWorker()` nel browser; `new Engine(nodeTransport(path))` in Node.
- `engine.analyze(fen, { depth, multiPv, movetimeMs, onUpdate })` → `Promise<AnalysisResult>`.
  Default dalla config; `go depth D [movetime T]` (si ferma al primo limite raggiunto).
- Risultato: `{ fen, sideToMove, depth, multiPv, request, lines[{multipv, depth, score, pv}], bestMove, done, fromCache }`.
  `score` è già dal punto di vista del Bianco. Posizione senza mosse legali → `lines: []`, `bestMove: null`.
- Righe con `lowerbound`/`upperbound` vengono scartate. `onUpdate` scatta quando tutte le linee hanno la stessa profondità.
- `cancelAll()` rifiuta coda e ricerca in corso con `AnalysisCancelled`; i risultati annullati non entrano in cache.
- Cache: riuso se linee ≥ richieste e (profondità raggiunta ≥ richiesta, oppure richiesta originale
  almeno altrettanto esigente per profondità e tempo). Un risultato peggiore non sostituisce uno migliore.

### Interfaccia (fase 3)
- Due schede (dalla fase E: due delle quattro sezioni): **Revisione** (PGN o Libreria → analisi → riepilogo, grafico, scheda mossa, "ritenta") e **Analisi partita**
  (vedi fase B; `data-mode="analysis"` resta il nome interno). Giocare una mossa diversa in revisione apre una variante
  in Analisi partita (sostituisce la partita che c'era: comportamento della Revisione invariato).
- Tutte le valutazioni mostrate sono dal punto di vista del Bianco.
- Stato: `state` in app.js; posizione mostrata = `displayed()` (in "ritenta" è quella del tentativo).
- Analisi dal vivo della posizione mostrata (`requestLive`): sospesa durante la revisione, durante
  "ritenta" (linee e frecce nascoste finché l'utente non gioca) e quando in Revisione non c'è una partita.
- Salvataggio in localStorage (try/catch): modalità, preferenze, partita dell'analisi libera (PGN),
  ultima revisione (JSON con l'analisi).
- Tastiera: ← → Home End, F gira la scacchiera.
- Le icone delle categorie sono originali (cerchio + simbolo di annotazione standard): non copiare grafica di Chess.com/Lichess.

### Layout e sezioni (fase E)
- `index.html`: `.app` = `.sidebar` (logo, `nav.tabs` con 4 pulsanti `data-mode`, link informazioni) + `.main` (intestazione con
  `#section-title`/`#section-sub` presi dal pulsante attivo: testo + `data-sub`; viste `#view-board`, `#view-lessons`, `#view-puzzles`).
- Sotto 860 px la barra laterale diventa la barra di navigazione in basso (`--bottom-nav-h`), con icona + etichetta.
- `state.section` (salvata in localStorage, chiave `section`) ∈ review | analysis | lessons | puzzles; `state.mode` resta
  review | analysis (stato interno della scacchiera). `setMode()` aggiorna anche la sezione; `setSection()` per Lezioni/Problemi
  ferma l'analisi dal vivo (`cancelAll`, salvo revisione in corso) e `requestLive()` non parte finché `!onBoard()`.
- Tema: variabili in `:root` (scuro) e `:root[data-theme="light"]`; `--accent-ink` = testo sopra il colore principale
  (mai colori scritti a mano sopra `--accent`). Font Inter incluso in `fonts/` (offline).
- Logo: `icons/icon.svg` (icona completa, gradiente e alone), `icons/favicon.svg` (piatta, per 16–32 px), `icons/mark.svg`
  (solo il cavallo), `icons/apple-touch-icon.png` (quadrata, senza angoli), `icon-192/512.png`, `logo-CHES54.svg/png`.
  Le PNG si rigenerano facendo uno screenshot dell'SVG con Chromium headless alla dimensione esatta.
  Il cavallo: "5" ruotato di 30° = testa (punta = orecchio, barra = muso con la bocca, pancia = guancia); "4" = collo e petto.

### Problemi (fase F)
- `scripts/build-puzzles.mjs` (`npm run build:puzzles`, ~6 min): legge in streaming le prime 600.000 righe di
  `lichess_db_puzzle.csv.zst` (zstd di Node ≥ 23), filtra per qualità (popolarità ≥ 85, ≥ 300 partite, deviazione ≤ 90,
  ≤ 8 semimosse), tema principale (`UI_CONFIG.puzzles.themes`, temi di Lichess) × difficoltà (`levels`, punteggio Lichess),
  15 per gruppo; verifica ogni mossa con Stockfish; scrive `data/puzzles/puzzles.json` e `SOURCES.md`.
  `data/puzzles/source/` (esclusa da git) contiene le righe lette e la cache delle verifiche.
- Regole (`src/analysis/puzzle.js`, parametri `ANALYSIS_CONFIG.puzzles`, nostre):
  mossa da trovare = prima linea a profondità 18 MultiPV 2 e unica buona (2ª linea ≥ 10 punti di win% peggiore; se la 1ª è
  matto, la 2ª non deve essere un matto altrettanto veloce); all'ultima mossa basta dare matto. Risposta dell'avversario =
  prima linea a profondità 14 MultiPV 3 o ≤ 3 punti di win% peggiore. Nell'app, all'ultima mossa vale ogni matto (come Lichess).
- Formato: `{ id, fen, moves, rating, theme, level, themes, eval, url }`; `fen` è prima della mossa dell'avversario
  (`moves[0]`), che l'app gioca da sola. `eval` = prima linea nella posizione da risolvere (punto di vista del Bianco).
- Interfaccia (`src/ui/puzzles.js`, `PuzzleTrainer`, creato da app.js alla prima apertura): scacchiera propria `#pz-board`;
  mossa sbagliata → analisi della posizione dopo (`refuteDepth` 14) con freccia e linea; indizio = pezzo da muovere
  (conta come errore); statistiche in localStorage (`pzStats`), filtri `pzTheme`/`pzLevel`. Problemi nuovi prima di quelli risolti.
- Risultato del 2026-10-21: 588 problemi (matto in 1 "Esperto" ne ha solo 3: pochi candidati); 44 esclusi, quasi tutti per
  risposte dell'avversario non confermate dal motore.

### Lezioni (fase G)
- Contenuti scritti a mano in `data/lessons/lessons.json`: `categories` + `lessons[{ id, category, title, summary, steps }]`.
  Passo `explain`: `title, text, fen`, facoltativi `demo` (mosse UCI animate), `arrows` (dopo la dimostrazione), `marks`,
  `check` (`mate`, `stalemate`, `inCheck`, `attacks {from, targets}`, `pinned`). Passo `exercise`: `text, fen, success` e
  `solution` (UCI, alternate: chi risolve, risposta, …; facoltativi `tactic`, `mate`) **oppure** `accept` (mosse giuste).
- **Ogni modifica a lessons.json va verificata con `npm run check:lessons`**: scrive `verified.json` (SHA-256 del file) solo se
  tutto è confermato; `test/lessons.test.mjs` fallisce se lo SHA non corrisponde. `--explore FEN` valuta ogni mossa legale.
- Regole (`src/analysis/lesson.js`, `ANALYSIS_CONFIG.lessons`, nostre): controlli statici con chess.js (anche posizione
  illegale = chi non muove è sotto scacco, che chess.js accetta ma Stockfish no); `solution` come i problemi + `tactic` =
  `recognizeTactic` sulla linea del motore; `accept`: tutte le mosse legali a profondità 16, accettate ≤ 8 punti di win% dalla
  migliore, tutte le altre ≥ 10 (scelto 8 perché nel matto del barbiere Ch6 perde 6,3 ed è una difesa vera).
- Testi: solo concetti e fatti sulla scacchiera; nessuna valutazione scritta a mano (quelle che compaiono, es. "le difese buone
  sono…", "le uniche mosse che salvano…", sono il risultato della verifica).
- Interfaccia: `src/ui/lessons.js` (`LessonPlayer`), funzioni comuni con i Problemi in `src/ui/position.js`; `Board.setMarks()`
  per le case evidenziate. Lezioni completate in localStorage (`lessonsDone`). Orientamento = lato di chi risolve il primo esercizio.

### Dopo la fase H (2026-10-21)
- Lezioni: aggiunte "Il pezzo in presa" (controlli statici `defended` / `undefended`), "Matto con due torri", "Lo sfondamento"
  (13 in tutto). Il matto in 2 con due torri era ambiguo (anche Tb7 matta in 2): sostituito con un matto in 1.
- Problema del giorno: `dailyIndex(data, n)` in puzzle.js (giorni dal 1970 × 7919 mod n) tra i livelli
  `UI_CONFIG.puzzles.dailyLevels`; data locale del dispositivo; conta come fatto anche con indizio/soluzione;
  `pzStats.dailyLast` / `dailyStreak`. Link `?section=problemi&daily=1` (scorciatoia nel manifest).

### Sezione Aperture (2026-10-22, richiesta "quarta serie": fase 1)
- Sesta voce della barra (`data-mode="openings"`, link `?section=aperture`), `src/ui/openings.js` (`OpeningsExplorer`),
  logica pura in `src/analysis/opening-tree.js` (albero, statistiche, ripasso; testata in Node).
- **Albero** (`npm run build:opening-tree`, ~70 min la prima volta, cache in `data/openings/tree-source/`, esclusa da git): dal
  dataset lichess-org/chess-openings (CC0) un nodo per posizione (chiave = `positionKey`, le trasposizioni portano allo stesso
  nodo), archi = mosse. Ogni nodo analizzato da Stockfish (`ANALYSIS_CONFIG.openingTree`, profondità 18): `s = [cp, matto,
  mossa migliore UCI, profondità]` dal punto di vista del Bianco; la valutazione di un ramo è quella della posizione a cui porta.
  Le posizioni finali (es. matto di Légal) non hanno valutazione. File: `data/openings/tree/index.json` (catalogo: gruppo per
  prima mossa → famiglia = nome prima dei ":" → varianti con il percorso UCI) e `tree-{e4,d4,c4,Nf3,other}.json` (nodi:
  `k` chiave, `n` [eco, nome] o 0, `c` [[san, uci, id figlio]], `s`). Id dei nodi = `gruppo:numero`, radice `root`.
- **Statistiche** (`npm run build:opening-stats`, ~6 min; `-- latest 50000` per una prova): **database delle partite di Lichess
  (CC0)**, file mensile più recente letto in streaming per `UI_CONFIG.openings.games` (10 M) partite; blitz/rapid/classiche (bullet
  escluso); per ogni posizione dell'albero si conta la mossa giocata (anche se esce dall'albero, poi ci si ferma) nella **fascia di
  chi muove**, con il risultato. Fasce `ratingBands` = **punteggi Lichess, non Elo FIDE** (l'interfaccia lo dice). File
  `stats-{root,e4,d4,c4,Nf3,other}.json`: per nodo e fascia `[totale, [[san, n, vinte Bianco, patte, vinte Nero]…]]` (prime
  `topMoves`), oppure 0 sotto `minGamesShown` partite. Fonte e numeri in `data/openings/STATS-SOURCES.md`.
  **L'Opening Explorer di Lichess richiede un account (401) dal 2026: non usato.**
- Interfaccia e ripasso: vedi "Aperture, ristrutturazione" qui sotto (la prima versione con un solo pannello è stata sostituita).
- **Idee**: `data/openings/ideas.json` + `ideas.en.json` per le 20 famiglie più giocate (classifica dalle statistiche). Solo
  concetti e fatti sulla scacchiera; `test/opening-ideas.test.mjs` verifica che ogni mossa citata con il numero (es. 3...exd4)
  compaia a quel punto in una variante della famiglia.

### Aperture, ristrutturazione (2026-10-22)
- **Tre schermate** in `#view-openings` con "‹ Indietro" (`#op-back-btn`, anche Esc) e percorso (`#op-crumbs`, es.
  "Aperture › 1.d4 › Queen's Gambit › Accepted (2...dxc4)"): ① catalogo (`#op-s-catalog`: gruppi 1.e4 / 1.d4 / 1.c4 / 1.Nf3 /
  Altre, schede con nome, nome italiano, mosse iniziali, prima frase delle idee; ricerca anche con i nomi italiani di
  `UI_CONFIG.openings.italianNames`); ② apertura (`#op-s-family`: colore, Impara / Ripasso, albero delle varianti);
  ③ studio (`#op-s-study`: scacchiera + scheda, statistiche nel `details#op-details` chiuso, una riga fuori).
- Logica pura in `src/analysis/opening-study.js` (testata in `test/opening-study.test.mjs`):
  - `mergeFamilies`: le famiglie il cui nome inizia con "X " o "X," diventano rami di X nello stesso gruppo (Queen's Gambit
    + Accepted + Declined); le varianti prendono il resto del nome ("Accepted: Normal Variation").
  - `uniqueLabels`: le omonime (anche "Linea principale" = variante senza nome) si distinguono con le mosse da cui si
    separano, una mossa in più alla volta finché il nome è unico ("Linea principale (2.d4)"). 0 nomi doppi nel dataset.
  - `familyRows`: albero dalla linea principale (`mainPathOf` = variante senza nome più corta), catene senza diramazioni
    compresse in una riga; varianti che non passano dalla linea principale (trasposizioni) in "Altri ordini di mosse".
    Le righe dell'avversario iniziano con "Se …" (classe `theirs`), dipende dal colore scelto.
  - `nextStep` (app / fork / user / end), `judgeStudyMove`, `pickReview`, `migrateReps`.
- **Impara**: freccia verde + frase; l'avversario risponde da solo (`replyDelayMs`); a una diramazione dell'avversario
  senza variante scelta compaiono i pulsanti "Se gioca …: → variante". "Impara dall'inizio" segue la linea principale e poi
  le diramazioni. **Ripasso**: nessuna freccia, l'avversario segue la variante scelta da `pickReview` (prima quelle
  studiate e non imparate, altrimenti a caso); passando da Impara a Ripasso si ripassa la variante scelta (`study.chosen`).
- **Mossa fuori teoria** (qualsiasi mossa legale è permessa): viene giocata, case rosse (`board.setMarks(…, 'bad')`, CSS
  `.sq.bad`), "Nella teoria qui si gioca X", valutazione di Stockfish della mossa della teoria (dall'albero) e della tua (dal
  vivo, profondità `puzzles.refuteDepth`); dopo `OFF_THEORY_PAUSE_MS` l'app rimette la mossa della teoria con animazione.
  In Ripasso conta come errore (scatole solo dal Ripasso; Impara aggiunge la variante a quelle da ripassare).
  "Continua da qui in Analisi partita" → `openMovesInAnalysis(ucis, color)` in app.js.
- **Analisi partita**: se la posizione precedente era nel dataset e quella mostrata no, la scheda Teoria mostra "Fuori dalla
  teoria" e `#opening-out` con la mossa consigliata da Stockfish (prima linea dell'analisi dal vivo, `renderOpeningOut`).
- **Rientro**: `openingState` (schermata, gruppo, apertura, colore, modalità, variante) in localStorage → si riparte da lì.
  I ripassi della versione precedente (`openingReps`) restano, con l'apertura aggiunta (`migrateReps`).
- test:ui "aperture": gruppo 1.Cf3, ricerca "gambetto di donna", "Se 2...dxc4 → Accepted", nomi univoci, colore, Impara con
  diramazione, 3.Rd2 fuori teoria (rosso, Da4+, valutazioni), Analisi partita, Ripasso con 1 errore, ricaricamento, 375 px.

### Sostieni CHES54 (2026-10-22)
- Sezione `support` (`#view-support`, link `?section=sostieni`), **non** nella barra delle sezioni: voce discreta con cuore in
  fondo alla barra laterale (`#btn-support-side`), cuore in alto solo sotto 860 px (`#btn-support`, la barra in basso resta a 6
  voci), riquadro nella finestra Informazioni (`#about-support`). `renderTabs()` imposta titolo e sottotitolo a mano.
- `src/ui/support.js`: `validateSponsors(data, exists)` e `visibleSponsors(data)` (pure, testate in `test/sponsors.test.mjs`),
  `SupportPage` (schede degli sponsor). Link per le donazioni in `UI_CONFIG.support.donateUrl` (Buy Me a Coffee).
- **Sponsor da `data/sponsors/sponsors.json`** (istruzioni in `data/sponsors/README.md`): `id`, `name`, `city`,
  `description {it, en}`, `url` https, `logo` / `photo` (file nella stessa cartella o `null`), `hidden`. Gli sponsor nascosti
  richiedono solo id e nome e non compaiono; senza logo la scheda mostra il nome su fondo blu notte. Il test controlla anche il
  peso delle immagini (logo ≤ 200 KB, foto ≤ 400 KB). Il service worker mette in cache da solo le immagini degli sponsor
  visibili (`sponsorImages()` in sw.js), quindi per aggiungerne uno non si tocca il codice.
- Solo link normali `target="_blank" rel="sponsored noopener noreferrer"`: nessuno script o widget esterno, CSP invariata.
- Testi: "progetto gratuito e indipendente"; il test vieta "non profit", "ONLUS", "associazione", "beneficenza", "charity".
- Stato al 2026-10-22: i due sponsor (Piadineria Morgan, Scaroni A. Srl) sono visibili con link, loghi (WebP da PNG dati dall'utente, solo ridimensionati) e descrizioni provvisorie ricavate dalle informazioni dell'utente: in attesa delle frasi definitive.
- test:ui simula sponsors.json (Fetch + `Network.setBypassServiceWorker`): scheda con logo e senza, stessa altezza, rel dei link.

### Cloudflare Web Analytics (2026-11-03)
- Hosting reale: **Cloudflare Pages** (progetto ches54-ai, push su main = pubblicazione), dominio ches54.com dietro Cloudflare.
- `src/ui/analytics.js`: `shouldLoadAnalytics(cfg, hostname)` (pura) + `loadAnalytics()` chiamata da app.js all'avvio. Aggiunge lo
  script ufficiale `https://static.cloudflareinsights.com/beacon.min.js` (`type="module"`, come lo snippet del 2026-11) con
  `data-cf-beacon='{"token": "…"}'` **solo** se
  `UI_CONFIG.analytics.token` è un token valido (32 caratteri esadecimali) e l'host è ches54.com / www.ches54.com: mai in
  locale, nei test o nell'anteprima `*.pages.dev`. Token vuoto = spento. Nel pannello: "Enable with JS Snippet
  installation" (non l'inserimento automatico, che conterebbe due volte, né "excluding EU", che escluderebbe quasi tutti). Scelto il caricamento da JS invece del tag fisso
  per non contare le visite di sviluppo e tenere affidabile il controllo "nessun errore nella console".
- CSP: in più solo `https://static.cloudflareinsights.com` (script-src) e `https://cloudflareinsights.com` (connect-src);
  `test/analytics.test.mjs` controlla l'elenco esatto. Il service worker non tocca le richieste verso altri domini.
- test:ui "analytics": Brave (il browser dei test) blocca cloudflareinsights con il suo scudo (`ERR_BLOCKED_BY_CLIENT`), quindi
  il test accetta "caricato" o "bloccato da adblocker", ma mai una violazione CSP; poi simula il blocco e controlla che l'app
  funzioni. Controprova fatta: togliendo il dominio dalla CSP il test fallisce.
- Testi: Informazioni › Privacy, README («Privacy»), pagina Sostieni ("Nessun tracciamento personale"). Nessun cookie, nessun
  altro tracciamento.

### Service worker "cache prima" e aggiornamenti (2026-11-03)
- Misura su ches54.com (browser pulito, CDP con pagina + service worker + worker): prima visita ~7,4 MB (stockfish.wasm 5,4 MB
  compresso); con il vecchio "rete prima" ogni visita successiva faceva **80 richieste** di verifica (ETag/304, ~0,35 MB) e
  riscriveva tutta la cache (motore compreso). Dopo: **0 richieste** per i file dell'app nelle visite successive.
- `sw.js`: install con `new Request(f, { cache: 'no-cache' })` (mai copie vecchie dalla cache HTTP), **niente skipWaiting**
  in install; fetch = cache della VERSION corrente, poi rete + salvataggio per i file non in FILES (es. PGN della libreria);
  navigazioni → `./` (mai `index.html`, che su Pages è un redirect). Altri domini e richieste non GET non vengono toccati.
- `src/ui/update.js` (`registerServiceWorker`): versione nuova installata e in attesa → barra `#update-bar` "Nuova versione
  disponibile · Aggiorna" → `postMessage('skipWaiting')` → `controllerchange` → ricarica (solo dopo il tocco, non alla prima
  installazione). `reg.update()` quando l'app torna in primo piano. Se si ignora la barra, la versione nuova parte quando
  tutte le schede/l'app vengono chiuse.
- **Test contro le dimenticanze**: `test/sw.test.mjs` fallisce se un file servito è cambiato rispetto all'ultimo commit che ha
  modificato VERSION ma VERSION è uguale. test:ui "aggiornamento": riscrive sw.js con VERSION diversa, aspetta la barra,
  tocca Aggiorna e controlla che resti solo la cache nuova (sw.js ripristinato nel `finally`).
- Cloudflare: Pages tiene i file sulla sua CDN fino al deploy successivo e manda `max-age=0, must-revalidate` + ETag.
  La documentazione di Pages sconsiglia Cache Rules sul dominio personalizzato (file vecchi dopo un deploy, redirect rotti):
  **nessuna Cache Rule** (i nostri file non hanno l'hash nel nome). "Cache hit rate" basso nel pannello del dominio = normale
  per Pages. Purge cache solo se dopo un deploy compaiono file vecchi.

### Pubblicazione pulita, 404, robots, privacy (2026-12-21)
- Pages pubblica la cartella **`dist/`** creata da `scripts/build-site.mjs` (impostazioni Pages: build command
  `node scripts/build-site.mjs`, output `dist`): tutto il progetto tranne i file di lavoro (`EXCLUDED`: CLAUDE.md, README,
  script, test, docs, server locale…). Il sorgente completo resta pubblico su GitHub. `test/build-site.test.mjs` controlla
  che ci siano tutti i file di `FILES` di sw.js e nessun file di lavoro. **File nuovo da pubblicare = niente da fare; file di
  lavoro nuovo nella radice = aggiungerlo a `EXCLUDED`.**
- `404.html` (+ `404.css`, niente CSS inline): con questo file Pages risponde 404 agli indirizzi inesistenti invece di
  mostrare la home. Con il service worker installato le navigazioni vanno comunque a `./`.
- `robots.txt` e `sitemap.xml` (home + sezioni con `?section=`).
- Informazioni › "Chi gestisce il sito": titolare Aldimiro Scaroni, contatto aldimiro@scaroni.it, hosting Cloudflare.
- Cloudflare (pannello, 2026-12-21): TLS minimo 1.2, Always Use HTTPS, DNSSEC, Redirect Rule www → ches54.com (301, query
  conservata), DNS anti-spoofing (SPF `-all`, DMARC `p=reject`, DKIM vuoto). Rinnovo automatico dei domini lasciato spento
  di proposito dall'utente.
- test:ui "analytics" fallisce con Chrome normale (non Brave) anche prima di queste modifiche: da rivedere a parte.

### Audio e nome CHES54.com (2026-10-22)
- Nome visibile **CHES54.com** (prima CHES54.ai): titolo, logo testuale, manifest, Informazioni, PGN della sezione Gioca,
  `logo-CHES54.svg/png`. I backup esportati con `app: 'CHES54.ai'` restano importabili (`OLD_APPS` in backup.js).
- `src/ui/audio.js`: tutto generato con la Web Audio API (nessun file audio → niente copyright di terzi, funziona offline).
  Suoni dei pezzi: `playMoveSound({ capture, check })`, chiamato da `Board.setPosition` quando una mossa **animata** cambia
  la posizione (confronto dei pezzi, non dell'ultima mossa). Musica lofi: giro Rem9–Sol13–Domaj9–Lam9 a 72 BPM con swing,
  piano elettrico, basso, batteria morbida, fruscio di vinile, riverbero, melodia pentatonica casuale; programmazione con
  lookahead (setInterval 100 ms, 300 ms di anticipo).
- Pannello audio in alto (`#btn-audio`, `#audio-panel`): musica on/off + volume, suoni on/off; preferenze `musicOn`,
  `musicVol`, `sfxOn` (in BACKUP_KEYS). Musica spenta di base; se era accesa riparte al primo gesto (regola dei browser).
  `window.__ches54Audio` = contatori per i test.
- `setMode(mode, { animate })`: una mossa giocata durante la revisione apre la variante con animazione e suono.

### Versione inglese (2026-10-22)
- `src/i18n/i18n.js`: `t('testo italiano {param}', { param })` → testo nella lingua attiva; **il testo italiano è la chiave**,
  il dizionario è `src/i18n/en.js`. `setLang()` è chiamata da app.js all'avvio (scelta salvata `lang`, altrimenti italiano se il
  browser è in italiano, altrimenti inglese); in Node la lingua resta l'italiano. `translateDom()` traduce l'HTML statico
  (testi e attributi presenti nel dizionario). Pulsante IT/EN (`#btn-lang`, ricarica la pagina).
- **Regole:** ogni testo visibile nuovo va scritto come `t('…')` (mai concatenare frammenti: frasi intere con segnaposto) e
  tradotto in en.js; `test/i18n.test.mjs` estrae le chiavi da `t()` e da index.html e fallisce se ne manca una o se i segnaposto
  non coincidono. Etichette lette al caricamento dei moduli: tradurle al momento dell'uso (es. `CLASS_INFO` con getter).
- Allenatore e spiegazioni hanno funzioni inglesi complete (`formatHintEn`, `explanationEn`): le frasi italiane dipendono da
  articoli e genere. Notazione: `toItalian()` restituisce la SAN inglese quando la lingua è l'inglese; `parseUserMove` prova
  prima la notazione della lingua attiva ("R" = Re in italiano, Torre in inglese).
- Contenuti: `data/lessons/lessons.en.json` (stessi id e passi; posizioni e verifica restano in lessons.json) e
  `data/examples/index.en.json` (evento, "perché è famosa", eventuali nomi; `notMoves` = riferimenti storici che non sono mosse
  della partita). Il test verifica che ogni mossa citata in inglese sia tra le `mentions` verificate del catalogo.
- test:ui: il browser parte con `--lang=it-IT`; la prova "versione inglese" passa all'inglese e controlla che nel testo visibile
  non restino parole italiane.

### Teoria delle aperture (2026-10-22)
- `OpeningBook.bookMoves(fen)`: mosse legali che portano a posizioni del dataset, con nome se c'è; ordine alfabetico
  (il dataset non ha statistiche, e la scheda lo dice). Scheda `#opening-card` in Analisi partita (`renderOpenings`).

### Gioca e condivisione (2026-10-22)
- Sezione **Gioca** (`src/ui/play.js`, `src/analysis/play.js`): motore **separato** (`Engine.inWorker` con `playHashMb`) e
  `engine.setOptions({ 'Skill Level': n })` (svuota la cache); livelli in `ENGINE_CONFIG.playLevels` (nessuna stima di Elo).
  Con Skill Level < 20 si gioca `bestMove` (la scelta indebolita), non la prima linea. Partita in localStorage `playGame`;
  a fine partita `playPgn()` → revisione. Fine partita con le regole (`outcomeOf`) o abbandono.
- **Condivisione** (`src/analysis/share.js`): `?section=revisione#r=z<base64url deflate-raw>&d=<profondità>`. Il frammento non
  arriva al server; all'apertura `openSharedReview()` rifà la revisione alla stessa profondità (test: riepilogo identico) e
  toglie il frammento dall'indirizzo. Massimo `MAX_SHARED_PGN` caratteri.

### Backup dei dati (2026-10-22)
- `src/ui/backup.js` (puro): `BACKUP_KEYS` = tutte le chiavi di localStorage dell'app (**aggiungere qui ogni chiave nuova**),
  `makeBackup` / `readBackup` (solo chiavi note e valori di testo, max 5 MB, file estranei rifiutati). Finestra Informazioni:
  Esporta / Importa (conferma nella pagina, poi ricarica) / Cancella tutto.

### I tuoi errori (2026-10-22)
- Riepilogo della revisione: "Salva come esercizi gli errori di Bianco/Nero" (colore dell'utente riconosciuto se coincide con
  il nome cercato in "partite online"). Solo Errori ed Errori gravi con una mossa migliore. localStorage `myMistakes`
  (max `UI_CONFIG.myMistakes.max`), con l'analisi della posizione prima ridotta (`slimEval`).
- Ripasso nella sezione Problemi (`PuzzleTrainer`, `p.kind === 'mine'`): la mossa migliore è giusta subito; le altre le giudica
  `judgeMove` (retry.js, estratta da evaluateAttempt) con le regole della revisione: giusta se non è Imprecisione/Errore/Errore grave.
  La mossa della partita è sempre sbagliata. Scatole: giusta al primo colpo → +1, altrimenti 0; a `LEARNED_BOX` (3) imparato.
  Il ripasso non tocca la serie dei problemi.

### Partite online (2026-10-22)
- `src/analysis/online-games.js` (puro: nomi utente validi `^[A-Za-z0-9][A-Za-z0-9_-]{1,29}$`, indirizzi, riassunti) +
  `src/ui/online-games.js` (finestra `#dlg-online`). Lichess: `/api/games/user/{u}` con **`Accept: application/x-chess-pgn`**
  (senza, risponde una pagina HTML 404). Chess.com: archivi mensili; il mese in corso può essere elencato ma dare 404 → si salta.
- **Lichess risponde 404 ai browser "HeadlessChrome"** (filtro anti-bot): per prove reali da riga di comando impostare uno
  User-Agent da Chrome normale. test:ui simula le due API con il dominio CDP `Fetch` (`b.on('Fetch.requestPaused', …)`).
- CSP: `connect-src` include solo lichess.org e api.chess.com. Il service worker non intercetta richieste verso altri siti.

### Sicurezza per il sito pubblico (2026-10-22)
- CSP in `<meta>` di index.html: solo file del sito, `'wasm-unsafe-eval'` per Stockfish, niente script o stili inline.
  Quindi **mai `style="…"` dentro HTML generato** (usare `el.style` da JS, come in eval-graph.js e nella barra del vantaggio)
  e mai script esterni. Le violazioni CSP compaiono come errori in console e fanno fallire test:ui.
- Nessun account, cookie o statistica: tutto resta in localStorage (nota "Privacy" nella finestra Informazioni).

### Rifinitura (fase H)
- Link diretto: `?section=revisione|analisi|lezioni|problemi` (anche i nomi interni); scorciatoie dell'icona in
  `manifest.webmanifest`. Tastiera: ← → nei passi delle lezioni; → prossimo problema (dopo averlo risolto), H indizio.
- Versione 3.0.0 (`UI_CONFIG.about.version`, package.json).
- test:ui, ultima prova: **spegne il server** e ricarica l'app (l'emulazione offline di Chrome non vale per il service
  worker: con quella il test passava anche se il service worker scaricava dalla rete). Controprova: un file non in cache
  non arriva. Problemi, lezioni e Stockfish devono funzionare dalla cache.

### Riproducibilità
- Prima di ogni revisione e di ogni tentativo di "ritenta": `engine.newGame()` (UCI `ucinewgame`, svuota la
  tabella delle trasposizioni). Senza, a parità di profondità il risultato dipendeva dalle posizioni analizzate prima.
- La revisione usa la cache solo per risultati con le stesse identiche impostazioni (`exactCache`).
- Verificato: stessa partita e impostazioni → stesso risultato da terminale (`npm run analyze`) e dal browser.

### Target (approvata)
```
src/config/    analysis.js (soglie, coefficienti), engine.js (N, profondità, movetime, hash)
src/engine/    uci-parser.js (puro), engine.js (worker, Promise, coda), score.js, cache.js
src/analysis/  pgn.js, game-model.js, winpct.js, accuracy.js, classify.js, openings.js,
               key-moments.js, game-analyzer.js, explain.js
src/ui/        board.js, evalbar.js, eval-graph.js, engine-lines.js, move-list.js, summary.js, retry.js, app.js
lib/ engine/ data/openings/   librerie, Stockfish, dataset aperture
test/          *.test.mjs eseguiti con node --test
```
Regole di dipendenza: `engine/` non conosce la UI; `analysis/` lavora solo su dati (testabile in Node);
`ui/` non contiene logica scacchistica né formule.

### Analisi della partita (src/analysis/game-analyzer.js)
- Valuta con il motore la posizione iniziale e quella dopo ogni semimossa (impostazioni in
  `gameAnalysis`, MultiPV 2 per riconoscere le Great). La posizione finale, se è matto o patta
  secondo le regole (anche ripetizione e 50 mosse), non va al motore: `terminalEval()`.
- Per ogni mossa: valutazione prima (= miglior gioco nella posizione prima) e dopo (= analisi della
  posizione dopo), mossa migliore (UCI e SAN), perdita di win% di chi muove (≥ 0), precisione, categoria.
- Per giocatore: `accuracy` (formula partita di Lichess), `meanAccuracy` (media semplice), conteggi per categoria.
- Limite noto: il motore riceve solo la FEN, quindi non "vede" le ripetizioni nelle posizioni intermedie.

## Convenzioni di codice
- Nessun numero "magico": soglie, coefficienti, profondità, MultiPV, hash → `src/config/`.
- Punteggi: rappresentazione unica `{ cp: number|null, mate: number|null }` **dal punto di vista del Bianco**.
  La conversione dal punto di vista di chi muove (output UCI) avviene solo in `src/engine/score.js`.
  Matto e centipawn non si mescolano: `mate` positivo = il Bianco dà matto.
- Funzioni pure dove possibile; I/O (worker, DOM, localStorage) ai bordi.
- Identificatori in inglese, commenti e testi UI in italiano. Stile come il codice esistente
  (2 spazi, apici singoli, punto e virgola).
- Accesso a localStorage sempre in try/catch (l'app deve funzionare anche senza).
- Quando si aggiunge/rinomina un file servito, aggiornare la lista `FILES` e `VERSION` in `sw.js`.

## Comandi
```bash
npm start              # = python3 server.py → http://localhost:5454
npm test               # node --test "test/*.test.mjs" (include integrazione con Stockfish vero, ~1 s)
node --test test/engine.integration.test.mjs   # solo test con il motore reale
npm run analyze -- partita.pgn [--depth 14] [--multipv 2] [--movetime 500] [--game N] [--json]
npm run build:openings # rigenera data/openings/openings.json dopo aver aggiornato i .tsv
npm run test:ui        # test dell'interfaccia in Chromium headless (scripts/ui-test/, CHROME_PATH se non trovato)
npm run bench          # tempi di analisi (default: data/examples/games/kasparov-topalov-1999.pgn)
npm run build:examples # libreria di partite: scarica le fonti (in data/examples/source/, esclusa da git), verifica, rigenera
npm run build:puzzles  # problemi: legge il database Lichess (CC0), verifica con Stockfish, rigenera data/puzzles/
npm run check:lessons  # lezioni: verifica gli esercizi con Stockfish (--explore FEN per scriverne di nuovi)
npm run build:opening-tree   # aperture: albero dal dataset + Stockfish su ogni posizione (cache in data/openings/tree-source/)
npm run build:opening-stats  # aperture: statistiche per fascia dal database delle partite Lichess (CC0)
```
Richiede Node ≥ 22 (WebSocket integrato per test:ui; glob in `node --test`).
Prima di chiudere una modifica all'interfaccia: `npm test` e `npm run test:ui` devono passare.
`engine/package.json` (`"type": "commonjs"`) serve solo a far girare `engine/stockfish.js` in Node.
Non aprire `index.html` da `file://`: il worker di Stockfish richiede http.

## Formule e soglie
Stato: ✅ implementata e testata. "Lichess" = verificato sul sorgente il 2026-10-18:
lila `cd2656d` (analyse/AccuracyPercent.scala, tree/Advice.scala), scalachess `4666581` (eval.scala: WinPercent),
scalalib `dc09240` (Maths). "Nostro" = scelta di questo progetto (Chess.com non pubblica le sue regole).
Tutti i valori sono in `src/config/analysis.js`.

| Cosa | Formula / valore | Fonte |
|---|---|---|
| Win% | `50 + 50 * (2 / (1 + exp(-0.00368208 * cp)) - 1)`, con cp limitati a ±1000 | Lichess ✅ |
| Win% di un matto | come ±1000 cp → 97.54 / 2.46 (la barra di valutazione mostra comunque 100/0) | Lichess ✅ |
| Perdita | `max(0, win%_prima - win%_dopo)` dal punto di vista di chi muove; "dopo" = analisi della posizione dopo la mossa, anche se la mossa era la prima scelta del motore | Lichess ✅ |
| Accuracy mossa | `103.1668100711649 * exp(-0.04354415386753951 * perdita) - 3.166924740191411 + 1`, in [0, 100]; 100 se la win% non scende. Il `+1` è il "bonus di incertezza" di Lichess, assente nella formula data inizialmente | Lichess ✅ |
| Accuracy partita | `(media pesata + media armonica) / 2` per colore. Finestra = mosse/10 in [2, 8]; peso = dev. std. (popolazione) della win% nella finestra, in [0.5, 12]; armonica con valori ≥ 1. Calcolata anche la media semplice (`meanAccuracy`) | Lichess ✅ |
| Inaccuracy / Mistake / Blunder | perdita ≥ **5 / 10 / 15** punti di win%. Lichess usa 0.1/0.2/0.3 di "winning chances" su scala [-1, 1] = 5/10/15 punti su 0–100 (non 10/20/30). Scelta confermata (l'utente ha delegato la decisione, fase 3) | Lichess ✅ |
| Errori con matto | si applicano solo se prima o dopo c'è un matto. **Matto subito** (da cp a matto contro): Blunder; Mistake se prima < -700 cp; Inaccuracy se < -999. **Matto perso** (da matto a favore a cp o matto contro): Blunder; Mistake se dopo > +700; Inaccuracy se > +999. Matto più lento ma forzato: nessun errore | Lichess ✅ |
| Best | mossa giocata = prima linea del motore | Nostro |
| Excellent / Good | perdita < 2 → Excellent; altrimenti (sotto la soglia Inaccuracy) Good | Nostro |
| Great | mossa migliore + 2ª linea peggiore di ≥ 10 punti di win%. Esclusi: ricatture sulla casa appena catturata; posizioni in cui chi muove aveva già un matto forzato | Nostro |
| Brilliant | mossa migliore o perdita < 2 + **sacrificio** ≥ 2 pedoni + win% dopo ≥ 40 + win% prima ≤ 95 (salvo che il sacrificio porti a matto forzato). Sacrificio = materiale (p1 c3 a3 t5 d9) prima meno il materiale dopo la mossa e le prime 4 semimosse della linea del motore, misurato dopo ogni risposta dell'avversario e prendendo il caso migliore per chi muove (uno scambio in corso non conta). Se il motore indica che conviene non accettare il sacrificio, non è Brilliant | Nostro |
| Book | posizione dopo la mossa presente nel dataset (linee con nome **e** posizioni intermedie), solo per semimosse consecutive dall'inizio | Nostro, dati lichess-org/chess-openings |
| Nome apertura | posizione con nome più avanzata raggiunta nelle prime 40 semimosse (anche per trasposizione) | Nostro |
| Momenti chiave | fino a 5 semimosse con \|Δ win% Bianco\| ≥ 10, mostrate in ordine di gioco | Nostro |
| Ordine delle categorie | Book → errori → Brilliant → Great → Best → Excellent → Good | Nostro |

### Spiegazioni (fase 4)
Fatti ricavati SOLO da due varianti di Stockfish: **R** = mossa giocata + linea migliore della posizione dopo;
**B** = linea migliore della posizione prima. Ogni fatto contiene la variante citata (`line: { fen, pv }`).
Parametri in `explanations` di `src/config/analysis.js`. Solo per Inaccuracy/Mistake/Blunder, più Brilliant e Great.
| Fatto | Condizione |
|---|---|
| allowsMate | dopo la mossa l'avversario ha matto forzato in n (prima no); variante = mossa + 2n−1 semimosse |
| missesMate | prima chi muove aveva matto in n, dopo no; variante = B |
| allowsFork | perdita di materiale lungo R e la prima risposta in R porta un pezzo ad attaccare ≥ 2 pezzi (re o valore ≥ 3) |
| hangs | perdita ≥ valore del pezzo mosso e la prima cattura avversaria in R prende proprio quel pezzo |
| losesMaterial | perdita lungo R (con elenco delle catture avversarie) |
| missesMaterial | la mossa non perde materiale ma B ne guadagna di più; gain = differenza tra le due linee |
| sacrifice | Brilliant: materiale ceduto (stessa misura della classificazione) |
| onlyMove | Great: seconda linea MultiPV con il suo punteggio |
- **Misura del materiale** (`materialAlongLine`): si gioca la mossa + almeno 4 semimosse della linea, poi si continua
  finché la mossa successiva è una cattura (max 10). Perdita = materiale prima − dopo, confrontata con la stessa
  misura lungo B (si attribuisce alla mossa solo la differenza ≥ 1 pedone).
- **Se la variante finisce a metà di uno scambio** (ultima mossa una cattura, nessun seguito) la misura non è
  affidabile: nessun fatto sul materiale. Se nessun fatto è dimostrabile non si mostra nulla (in "ritenta" si
  mostra solo la risposta del motore).
- Massimo 2 fatti per mossa, in quest'ordine: matti, poi materiale.

### Libreria di partite (fase A)
- **Mai mosse scritte a memoria.** Fonte principale: archivi per giocatore di PGN Mentor; seconda fonte: PGN di
  chessgames.com (`/nodejs/game/viewGamePGN?text=1&gid=…`, serve uno User-Agent da browser; pausa di 1,5 s tra le richieste).
- Inclusa solo se le due fonti hanno stesse mosse e stesso risultato. Unica eccezione: una fonte si ferma prima e
  riporta le mosse mancanti, identiche, nel commento finale (matto annunciato, es. la Sempreverde).
  Le trasposizioni nell'ordine delle mosse contano come differenza (Lasker–Bauer e Levitsky–Marshall esclusi per questo).
- `mentions` nel catalogo: le mosse citate nella descrizione, con numero (es. `30.Ba3`); il test verifica che ci siano.
- Categoria "miniature" automatica: partita vinta entro `UI_CONFIG.examples.miniatureMaxMoves` (25) mosse.
- Il service worker mette in cache solo `index.json`; i PGN entrano in cache quando vengono aperti (strategia rete-poi-cache).
- La descrizione "perché è famosa" è un fatto storico, non una valutazione: i giudizi sulle mosse restano a Stockfish.

### Analisi partita (fase B)
- Stato in app.js: `state.free` = linea principale; `state.variation = { base, game }` = variante provata dalla posizione
  `base` (una mossa diversa a metà partita NON sovrascrive la linea principale); `state.redo` = mosse annullate (UCI);
  `state.side` = colore dell'utente; `state.setupDone`. Persistenti: free (PGN), side, setupDone, valutazioni (`evals`).
- Motore: prima la posizione mostrata (MultiPV `UI_CONFIG.gameMode.multiPv` = 3, profondità del riquadro Motore), poi
  Allenatore, poi `fillMissing()` valuta una alla volta le posizioni senza valutazione. Ogni nuova posizione mostrata
  incrementa `live.gen` e chiama `cancelAll()`: le risposte vecchie vengono ignorate.
- Valutazioni salvate in `gameEvals` con chiave `profondità|FEN`; `lineAnalysis()` memorizza l'analisi della linea
  (si svuota a ogni valutazione nuova) e `moveMemo` le singole mosse: 271 semimosse = 115 ms senza memo, 0,8 ms con.
- Classificazione = `analyzeMove()`, la stessa della Revisione. La profondità può differire (16 contro 14).
- Chi sta meglio (`ANALYSIS_CONFIG.advantage`, nostro): |win% − 50| < 5 equilibrio, < 15 leggero, < 30 chiaro, poi decisivo;
  matto in N; posizioni finali con le regole.
- Punto di svolta (`ANALYSIS_CONFIG.turningPoint`, nostro): se la win% del giocatore è scesa di ≥ 10 punti dal suo massimo,
  è il suo primo errore (Inaccuracy/Mistake/Blunder) dopo il massimo, altrimenti la sua mossa che ha perso più win%.
  Nessun punto se il calo è dovuto solo a mosse dell'avversario. Solo sulla linea principale.

### Allenatore (fase C)
- `tactics.js`: suggerimento solo se una linea di Stockfish lo dimostra (`ANALYSIS_CONFIG.coach`, nostro):
  - **occasione** per chi muove: 1ª linea MultiPV migliore della 2ª di ≥ 10 punti di win% E guadagno ≥ 2 pedoni lungo
    la linea (`materialAlongLine`, a scambi conclusi); oppure matto in ≤ 5 (anche senza distacco);
  - **minaccia** (solo quando tocca all'utente): analisi a profondità 12 della posizione a mossa nulla (`nullMoveFen`,
    non se sotto scacco); vale se la win% dell'avversario salirebbe di ≥ 10 punti (o matto) e la linea vince ≥ 2 pedoni.
  - Nome dalla prima mossa della linea, in quest'ordine: scoperta (un altro pezzo ora attacca un bersaglio) → forchetta
    (il pezzo mosso attacca ≥ 2 bersagli) → inchiodatura/infilata (alfiere/torre/donna vede due pezzi avversari in fila:
    davanti meno prezioso = inchiodatura, più prezioso = infilata) → pezzo in presa (cattura senza ripresa sulla casa) →
    "vince materiale". Bersagli = pezzi da 3 in su o il re.
  - Massimo 2 suggerimenti, i matti per primi.
- Interfaccia: pannello "Allenatore" (on/off, Indizio/Soluzione) + toast. Tocco = freccia (`UI_CONFIG.coachArrow`,
  rossa tratteggiata per le minacce) e variante. Nel livello Indizio, con una tattica da trovare, linee e frecce del motore
  restano nascoste finché non si tocca il suggerimento.
- Test con il vero Stockfish (`test/tactics.test.mjs`): una posizione per tipo + negativi (posizioni tranquille,
  forchetta che perde materiale).

### Rifinitura (fase D)
- Telefono (375 px, verificato da test:ui): libreria a tutto schermo, nessuno scorrimento orizzontale, elementi toccabili
  ≥ 40 px; sotto 860 px l'intestazione mostra solo l'icona del logo (fase E).
- `test/sw.test.mjs`: ogni modulo di `src/` deve essere in `FILES` di sw.js.

### Decisioni valutate e scartate
- **Perdita calcolata con il punteggio della linea MultiPV della mossa giocata** (stessa ricerca della
  valutazione "prima"): toglieva il "rumore" tra due ricerche separate, ma nascondeva informazioni vere.
  Esempio: Partita dell'Opera, 15...Cxd7 era la prima scelta a profondità 14 (+1.63), ma l'analisi della
  posizione dopo trova il matto in 2: con quella regola diventava "Best". Scartata (fase 3).
  Al suo posto l'interfaccia segnala il caso "prima scelta del motore ma classificata come errore"
  come valutazione instabile, suggerendo più profondità.

## Qualità, prestazioni, licenze (fase 5)
- Test: perft su 6 posizioni di riferimento (chessprogramming.org) con controllo incrociato via `go perft` di
  Stockfish; casi limite PGN (e.p., sottopromozione, arrocco con scacco, varianti non supportate → errore chiaro).
- Prestazioni (Apple M2 Pro, 88 posizioni, single-thread): profondità 14 + MultiPV 2 = 6,3 s (browser 6,6 s);
  MultiPV 2 raddoppia il tempo; profondità 18 = 31,5 s. La precisione varia sensibilmente con la profondità.
- Componenti e provenienza verificati per hash: `engine/` = npm stockfish@17.1.0 build lite-single-03e3232
  (sorgente: nmrugg/stockfish.js tag v17.1.0); `lib/chess.js` = npm chess.js@1.4.0 dist/esm (senza sourceMappingURL).
- Licenze: tutto GPLv3; obblighi e rischi in `docs/licenze.md`; avvisi legali nella finestra "Informazioni e licenze"
  (`UI_CONFIG.about`: copyright e sourceUrl compilati dall'utente, repository pubblico ai54setup-maker/CHES54-ai).
- Non copiare grafica, palette o suoni di Chess.com/Lichess; icone e testi originali.
