// fx-82CW-emulator – service worker
// Gjør at emulatoren kan installeres og virker uten nett.
// Henter alltid nyeste versjon når det er nett, og bruker lagret kopi når det ikke er det.
// Øk versjonsnummeret når filene endres.
const VERSJON = "fx82cw-1.7.2";
const FILER = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSJON).then(c => c.addAll(FILER.map(f => new Request(f, { cache: "reload" })))));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(navn => Promise.all(navn.filter(n => n.startsWith("fx82cw-") && n !== VERSJON).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  // Spør alltid serveren om filen er endret (GitHub Pages ber ellers nettleseren bruke gammel kopi i 10 min)
  const hent = req.mode === "navigate" ? fetch(req.url, { cache: "no-cache", credentials: "same-origin" }) : fetch(req, { cache: "no-cache" });
  e.respondWith(
    hent
      .then(svar => {
        if (svar && svar.ok) {
          const kopi = svar.clone();
          caches.open(VERSJON).then(c => c.put(req, kopi));
        }
        return svar;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then(lagret => lagret || (req.mode === "navigate" ? caches.match("./index.html") : undefined)))
  );
});
