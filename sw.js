// Service worker: hanya menyimpan berkas tampilan. Data dari Apps Script tidak pernah disimpan di sini.
// VERSI berganti otomatis saat aplikasi dirakit. Bila mengubah berkas sendiri, ganti juga nilainya.
const VERSI = 'magic-pos-85ac372078';
const ASET = ["./", "./index.html", "./manifest.json", "./css/style.css", "./css/plus-jakarta-sans.woff2", "./js/qr.js", "./js/inti.js", "./js/halaman.js", "./js/lanjutan.js", "./js/modul.js", "./ikon/ikon-192.png", "./ikon/ikon-512.png", "./js/config.js"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => c.addAll(ASET.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('magic-pos-') && x !== VERSI).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // config.js selalu dicoba dari jaringan dulu, supaya perubahan GAS_URL langsung berlaku.
  if (u.pathname.endsWith('/js/config.js')) {
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const s = r.clone(); caches.open(VERSI).then(c => c.put('./js/config.js', s)); } return r; }).catch(() => caches.match('./js/config.js')));
    return;
  }
  const kunci = e.request.mode === 'navigate' ? './index.html' : e.request;
  e.respondWith(caches.open(VERSI).then(c => c.match(kunci, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
