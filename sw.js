/* Dienstfit: Dateien für das Lesen ohne Netz aufheben. Bau e17bc9ebfa00 */
const LAGER = "dienstfit-e17bc9ebfa00";
self.addEventListener("install", () => { self.skipWaiting(); });
self.addEventListener("activate", (ev) => {
  ev.waitUntil(caches.keys().then((namen) => Promise.all(namen.filter((n) => n.indexOf("dienstfit-") === 0 && n !== LAGER).map((n) => caches.delete(n)))).then(() => self.clients.claim()));
});
function ablegen(anfrage, antwort) {
  if (antwort && antwort.ok && antwort.type === "basic") { const kopie = antwort.clone(); caches.open(LAGER).then((c) => c.put(anfrage, kopie)).catch(() => {}); }
  return antwort;
}
self.addEventListener("fetch", (ev) => {
  const anfrage = ev.request;
  if (anfrage.method !== "GET") return;
  const adresse = new URL(anfrage.url);
  if (adresse.origin !== self.location.origin) return;
  const pfad = adresse.pathname;
  const schluessel = adresse.origin + pfad; // ohne Zusätze hinter dem Fragezeichen
  if (/\/daten\/[a-z]+-[0-9a-f]{12}(-[0-9]+)?\.bin$/.test(pfad)) {
    // Pakete tragen die Baunummer im Namen und ändern sich nie: erst im Lager nachsehen
    ev.respondWith(caches.open(LAGER).then((c) => c.match(schluessel)).then((da) => da || fetch(anfrage).then((a) => ablegen(schluessel, a))));
    return;
  }
  if (/\/bilder\//.test(pfad) || /\/icon-[0-9]+\.png$/.test(pfad)) {
    // Bilder: sofort aus dem Lager, im Hintergrund auffrischen
    ev.respondWith(caches.open(LAGER).then((c) => c.match(schluessel)).then((da) => {
      const neu = fetch(anfrage).then((a) => ablegen(schluessel, a)).catch(() => da);
      return da || neu;
    }));
    return;
  }
  // Startseite, Stylesheet und der Rest: erst das Netz, ohne Netz das Lager
  ev.respondWith(fetch(anfrage).then((a) => ablegen(schluessel, a)).catch(() => caches.open(LAGER).then((c) => c.match(schluessel)).then((da) => da || Response.error())));
});
