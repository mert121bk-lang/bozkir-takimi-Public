// Bozkır Takımı · servis çalışanı
// Oyun her zaman internetten taze yüklenir (güncellemeler hemen gelir). İnternet yoksa "bağlantı yok" ekranı açılır.
const CACHE = 'bozkir-v1';
const SHELL = ['cevrimdisi.html', 'ikon-192.png', 'ikon-512.png', 'ikon-maskable-512.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).catch(() => caches.match('cevrimdisi.html'))); return; }
  const u = new URL(r.url);
  if (u.origin === location.origin && SHELL.some(f => u.pathname.endsWith('/' + f))) e.respondWith(caches.match(r).then(m => m || fetch(r)));
});
