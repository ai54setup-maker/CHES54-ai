// Cloudflare Web Analytics: conteggio anonimo e aggregato delle visite (senza cookie, senza profilazione).
// Lo script ufficiale viene caricato solo sul sito pubblicato (UI_CONFIG.analytics.hosts) e solo se c'è il token:
// in locale, nei test e nell'anteprima di Cloudflare Pages non parte. Nessuna parte dell'app dipende da lui:
// se un adblocker lo blocca o si è offline, l'app funziona uguale.

/** Va caricato su questo indirizzo? (pura, testata in Node) */
export function shouldLoadAnalytics(cfg, hostname) {
  return typeof cfg?.token === 'string' && /^[0-9a-f]{32}$/i.test(cfg.token) && (cfg.hosts ?? []).includes(hostname);
}

/**
 * Aggiunge lo script ufficiale (stesso file e stessi attributi dello snippet di Cloudflare:
 * <script type='module' src='…/beacon.min.js' data-cf-beacon='{"token": "…"}'>).
 * @returns {Promise<boolean>} true se lo script è stato caricato, false se non serve o non è arrivato (bloccato, offline)
 */
export function loadAnalytics(cfg, hostname = location.hostname) {
  if (!shouldLoadAnalytics(cfg, hostname)) return Promise.resolve(false);
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.type = 'module'; // come lo snippet ufficiale (il file risponde con CORS, necessario per i moduli)
    s.src = cfg.src;
    s.dataset.cfBeacon = JSON.stringify({ token: cfg.token });
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false); // bloccato o offline: nessun errore per l'utente
    document.head.append(s);
  });
}
