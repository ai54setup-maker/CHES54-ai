// Aggiornamento dell'app: il service worker serve tutto dalla cache, quindi una versione nuova (VERSION cambiata in
// sw.js) si scarica in background e resta "in attesa". Qui la si nota e si mostra la barra "Nuova versione disponibile":
// "Aggiorna" chiede al service worker nuovo di attivarsi e ricarica la pagina con la versione nuova.

/**
 * Registra il service worker e collega la barra di aggiornamento.
 * @param {HTMLElement} bar barra con un pulsante [data-update]
 */
export function registerServiceWorker(bar) {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  let reloading = false;
  let wanted = false; // la pagina si ricarica solo dopo "Aggiorna" (non alla prima installazione)
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!wanted || reloading) return;
    reloading = true;
    location.reload();
  });
  const offer = (worker) => {
    if (!navigator.serviceWorker.controller) return; // prima installazione: niente da aggiornare
    bar.hidden = false;
    bar.querySelector('[data-update]').onclick = () => {
      wanted = true;
      bar.querySelector('[data-update]').disabled = true;
      worker.postMessage('skipWaiting');
    };
  };
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    if (reg.waiting) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
    });
    // L'app sul telefono può restare aperta a lungo: si ricontrolla quando torna in primo piano
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
  }).catch(() => { /* offline non disponibile */ });
}
