// Service worker : met l'application en cache pour qu'elle marche hors ligne.
// Stratégie « cache d'abord, mise à jour en arrière-plan » : l'élève voit tout
// de suite la version en cache ; une nouvelle version publiée sur GitHub Pages
// arrive au lancement suivant.
// Pensez à changer VERSION quand vous ajoutez ou renommez un fichier.
const VERSION = 'grammaire-ce1-v16';

const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/app.js',
  'js/dom.js',
  'js/atelier.js',
  'js/cours.js',
  'js/decor.js',
  'js/generateur.js',
  'js/lexique.js',
  'js/jeux.js',
  'js/juger.js',
  'js/parcours.js',
  'js/phrase.js',
  'js/reglages.js',
  'js/store.js',
  'js/suivi.js',
  'js/text.js',
  'js/ui.js',
  'js/voice.js',
  'js/lecture.js',
  'js/voice-worker.js',
  'js/cabane.js',
  'js/cabane-data.js',
  'js/tresor.js',
  'js/persos.js',
  // La Cabane : les personnages de « Calcul malin » et les dessins de la pièce (vue 3/4).
  'vendor/cmpersos/cm-personnages.js',
  'img/cabane/obj-aquarium.svg',
  'img/cabane/obj-armoire.svg',
  'img/cabane/obj-balle.svg',
  'img/cabane/obj-bureau.svg',
  'img/cabane/obj-cactus.svg',
  'img/cabane/obj-cadre.svg',
  'img/cabane/obj-chaise.svg',
  'img/cabane/obj-chevet.svg',
  'img/cabane/obj-coffre.svg',
  'img/cabane/obj-commode.svg',
  'img/cabane/obj-coussins.svg',
  'img/cabane/obj-etagere.svg',
  'img/cabane/obj-etagmur.svg',
  'img/cabane/obj-fauteuil.svg',
  'img/cabane/obj-horloge.svg',
  'img/cabane/obj-lampe.svg',
  'img/cabane/obj-lit.svg',
  'img/cabane/obj-ourson.svg',
  'img/cabane/obj-panier.svg',
  'img/cabane/obj-plante.svg',
  'img/cabane/obj-poubelle.svg',
  'img/cabane/obj-pouf.svg',
  'img/cabane/obj-superpose.svg',
  'img/cabane/obj-tablebasse.svg',
  'img/cabane/obj-tabouret.svg',
  'img/cabane/obj-tapis.svg',
  'img/cabane/obj-tapiscarre.svg',
  'img/cabane/obj-tele.svg',
  'img/cabane/obj-tipi.svg',
  'img/cabane/obj-toboggan.svg',
  'img/cabane/piece-grande-etoiles.svg',
  'img/cabane/piece-grande-lilas.svg',
  'img/cabane/piece-grande-menthe.svg',
  'img/cabane/piece-grande-nuages.svg',
  'img/cabane/piece-grande-pois.svg',
  'img/cabane/piece-moyenne-etoiles.svg',
  'img/cabane/piece-moyenne-lilas.svg',
  'img/cabane/piece-moyenne-menthe.svg',
  'img/cabane/piece-moyenne-nuages.svg',
  'img/cabane/piece-moyenne-pois.svg',
  'img/cabane/piece-petite-etoiles.svg',
  'img/cabane/piece-petite-lilas.svg',
  'img/cabane/piece-petite-menthe.svg',
  'img/cabane/piece-petite-nuages.svg',
  'img/cabane/piece-petite-pois.svg',
  // Voix Brindille (2,2 Mo) : gardée en cache pour lire les leçons sans Internet.
  'vendor/brindille/tts.js',
  'vendor/brindille/tts.wasm',
  'vendor/brindille/model/tts.alk',
  'vendor/brindille/model/lex.alk',
  'vendor/brindille/model/fr.dict.bin',
  'vendor/brindille/model/tts.params.bin',
  'vendor/brindille/model/tts.json',
  // QR codes du suivi enseignant.
  'vendor/qr/qrcode.mjs',
  'vendor/qr/jsQR.js',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];

// Voix enregistrées des leçons (MP3, voir README « Les voix enregistrées »).
// Chacune est mise en cache à part : un fichier manquant ne bloque pas l'installation.
const SONS = [
  'audio/verbe/lecon.mp3',
  'audio/verbe/trouver-tous.mp3',
  'audio/verbe/barrer-entourer.mp3',
  'audio/verbe/infinitif.mp3',
  'audio/verbe/deux.mp3',
  'audio/verbe/passe-present-futur.mp3',
  'audio/sujet/lecon.mp3',
  'audio/sujet/pas.mp3',
  'audio/sujet/pronom.mp3',
  'audio/sujet/verbe-sujet.mp3',
  'audio/sujet/ecrire-sujet.mp3',
  'audio/sujet/deux-sujets.mp3',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(ASSETS)
        .then(() => Promise.all(SONS.map((f) => cache.add(f).catch(() => {})))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = await cache.match(req, { ignoreSearch: true });
    const network = fetch(req)
      .then((res) => {
        if (res && res.ok) cache.put(req, res.clone());
        return res;
      })
      .catch(() => null);

    if (cached) {
      event.waitUntil(network);
      return cached;
    }
    const res = await network;
    if (res) return res;
    if (req.mode === 'navigate') return (await cache.match('index.html')) || Response.error();
    return Response.error();
  })());
});
