// Cloudflare Web Analytics: si carica solo sul sito pubblicato e con un token valido; la CSP permette solo i due domini
// necessari; il service worker non intercetta le richieste verso altri siti.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shouldLoadAnalytics } from '../src/ui/analytics.js';
import { UI_CONFIG } from '../src/config/ui.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const TOKEN = '0123456789abcdef0123456789abcdef';

test('analytics: solo su ches54.com e con un token valido', () => {
  const cfg = { ...UI_CONFIG.analytics, token: TOKEN };
  assert.equal(shouldLoadAnalytics(cfg, 'ches54.com'), true);
  assert.equal(shouldLoadAnalytics(cfg, 'www.ches54.com'), true);
  for (const host of ['localhost', '127.0.0.1', 'ches54-ai.pages.dev', 'abc.ches54-ai.pages.dev', 'ches54.com.evil.example']) {
    assert.equal(shouldLoadAnalytics(cfg, host), false, host);
  }
  assert.equal(shouldLoadAnalytics({ ...cfg, token: '' }, 'ches54.com'), false); // token vuoto = spento
  assert.equal(shouldLoadAnalytics({ ...cfg, token: '"><script>' }, 'ches54.com'), false);
  assert.equal(UI_CONFIG.analytics.src, 'https://static.cloudflareinsights.com/beacon.min.js');
  assert.ok(UI_CONFIG.analytics.token === '' || /^[0-9a-f]{32}$/i.test(UI_CONFIG.analytics.token), 'token nel formato di Cloudflare');
});

test('CSP: solo i domini di Cloudflare Web Analytics in più, nessuno script inline', () => {
  const csp = read('index.html').match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  const dir = (name) => csp.split(';').map((d) => d.trim().split(/\s+/)).find((d) => d[0] === name).slice(1);
  assert.deepEqual(dir('script-src'), ["'self'", "'wasm-unsafe-eval'", 'https://static.cloudflareinsights.com']);
  assert.deepEqual(dir('connect-src'), ["'self'", 'https://lichess.org', 'https://api.chess.com', 'https://cloudflareinsights.com']);
  assert.doesNotMatch(csp, /unsafe-inline|\*/);
});

test('service worker: le richieste verso altri siti (analytics compresi) non passano dalla cache', () => {
  const sw = read('sw.js');
  const handler = sw.slice(sw.indexOf("addEventListener('fetch'"));
  // Prima di respondWith: esce per i metodi diversi da GET e per le richieste verso un altro dominio
  const head = handler.slice(0, handler.indexOf('respondWith'));
  assert.match(head, /method !== 'GET'\) return/);
  assert.match(head, /origin !== location\.origin\) return/);
  assert.doesNotMatch(sw, /cloudflareinsights/);
});
