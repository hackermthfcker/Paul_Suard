// Garde l'appli sur le téléphone pour l'ouvrir hors ligne. Les deux lignes suivantes sont écrites par outils/version.mjs.
const VERSION = "ae50caa5641b";
const FICHIERS = ["./","app.js","donnees.js","images/fixe_calque_couteau.webp","images/fixe_icone_couteau.webp","images/fixe_perso_pell.webp","images/fixe_perso_sayce.webp","images/icone-180.png","images/icone-192.png","images/icone-512.png","manifest.webmanifest","polices/almendra-sc-400.woff2","polices/cinzel-600.woff2","polices/cinzel-700.woff2","polices/cinzel-decorative-700.woff2","polices/im-fell-english-sc-400.woff2","polices/marcellus-sc-400.woff2","polices/medievalsharp-400.woff2","polices/pirata-one-400.woff2","polices/uncial-antiqua-400.woff2","regles.js","style.css","theme.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open("app-" + VERSION).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("app-") && n !== "app-" + VERSION).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (u.pathname.startsWith("/img/")) { // images importées : ne changent jamais
    e.respondWith(caches.open("images").then(async c => { const r = await c.match(e.request); if (r) return r; const n = await fetch(e.request); if (n.ok) c.put(e.request, n.clone()); return n; }));
    return;
  }
  e.respondWith(caches.open("app-" + VERSION).then(async c => (await c.match(e.request.mode === "navigate" ? "./" : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
