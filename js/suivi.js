// Suivi des élèves pour l'enseignant, sans Internet.
//
// - iPad élève : Réglages → « Montrer à l'enseignant » affiche un QR code qui contient la
//   progression des profils de cet iPad (prénom, étoiles, questions à revoir, dernière activité).
// - iPad enseignant : Réglages → « Cet iPad est celui de l'enseignant », puis « Tableau de bord ».
//   « Scanner un iPad » ouvre la caméra dans l'application et lit le QR code.
//
// Rien ne passe par un serveur : le QR code va d'un écran à l'autre. Les résultats reçus sont
// rangés sur l'iPad enseignant, à part de sa propre progression (clé « grammaire-ce1:suivi »).
// Il faut scanner DEPUIS l'application : sur iPad, l'application installée et Safari ne
// partagent pas leurs données.

import { h } from './dom.js';
import { openOverlay, sonner } from './ui.js';
import { CHEMINS, PALIER, SEUIL } from './parcours.js';
// « import * » : AVATARS et store.profils() n'existent qu'avec les profils d'élèves.
import * as Stock from './store.js';

const { store } = Stock;
const emoji = (avatar) => Stock.AVATARS?.[avatar]?.emoji || '';

const ESSAI = new URLSearchParams(location.search).has('essai');
const CLE = ESSAI ? 'grammaire-ce1:suivi-essai' : 'grammaire-ce1:suivi';
const SAUVEGARDE = ESSAI ? 'grammaire-ce1:essai' : 'grammaire-ce1'; // la progression de store.js
const ENTETE = 'GCE1'; //    début de chaque QR code de l'application, version 1 du format
const MAX_NIVEAUX = 300; //  niveaux transmis par chemin (largement assez)

const lire = (cle) => { try { return JSON.parse(localStorage.getItem(cle)); } catch { return null; } };
const objet = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const texte = (x, max = 40) => (typeof x === 'string' ? x.slice(0, max) : '');
const nombre = (x) => (Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const coder = (t) => {
  let s = '';
  for (let i = 0; i < t.length; i += 3) s += B64[(t[i] || 0) * 16 + (t[i + 1] || 0) * 4 + (t[i + 2] || 0)];
  return s.replace(/A+$/, '');
};
const decoder = (s) => {
  const t = [];
  for (const ch of s) { const v = Math.max(0, B64.indexOf(ch)); t.push(v >> 4, (v >> 2) & 3, v & 3); }
  while (t.length && !t[t.length - 1]) t.pop();
  return t;
};
const aleatoire = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);

// --- Ce que l'iPad garde pour le suivi ---------------------------------------------------
let suivi = (() => {
  const d = objet(lire(CLE));
  return {
    version: 1,
    ipad: texte(d.ipad, 16) || aleatoire(), // identifiant de cet iPad, créé une fois
    enseignant: d.enseignant === true,
    numeros: objet(d.numeros), //               { idIpad: 1 } : « iPad 1 », dans l'ordre des scans
    eleves: objet(d.eleves), //                 { 'idIpad/idProfil': élève reçu }
  };
})();
function garder() {
  try { localStorage.setItem(CLE, JSON.stringify(suivi)); } catch { /* stockage plein : tant pis */ }
}
garder();

/** L'identifiant de l'iPad : celui des profils d'élèves s'il existe. */
const idIpad = () => { try { return texte(store.exporter?.().appareil, 16) || suivi.ipad; } catch { return suivi.ipad; } };

// --- Lire les profils de cet iPad -----------------------------------------------------------
// Avec les profils d'élèves, store.profils() rend : [{ id, nom, avatar, derniere, etoiles, revoir }]
// (avatar : 'renard', 'panda'… voir AVATARS dans store.js).
// Sans profils (une seule progression par iPad), on lit la sauvegarde directement.
function profilsLocaux() {
  let liste;
  if (typeof store.profils === 'function') liste = store.profils();
  else {
    const d = objet(lire(SAUVEGARDE));
    liste = [{ id: 'p1', nom: '', avatar: '', derniere: d.derniere, etoiles: d.etoiles, revoir: d.revoir }];
  }
  return (Array.isArray(liste) ? liste : []).map((p) => ({
    id: texte(p?.id, 16) || 'p1',
    nom: texte(p?.nom),
    avatar: texte(p?.avatar, 16),
    derniere: nombre(p?.derniere),
    etoiles: CHEMINS.map((c) => (Array.isArray(p?.etoiles?.[c.id]) ? p.etoiles[c.id] : [])),
    revoir: CHEMINS.map((c) => { const r = p?.revoir?.[c.id]; return Array.isArray(r) ? r.length : nombre(r); }),
  }));
}

// --- Le contenu du QR code -----------------------------------------------------------------
// GCE1{"i":idIpad,"t":secondes,"p":[{"d":idProfil,"n":prénom,"a":avatar,"l":secondes,
//        "e":["3321…", …],"r":[2, …]}]}
// « e » : une chaîne par chemin (ordre de CHEMINS). Les étoiles (0 à 3) sont groupées par
// trois niveaux dans un caractère (64 possibilités) : le QR code reste petit et facile à lire.
// Tout est en ASCII (les accents sont écrits é) : le QR code est lu sans surprise.
export function contenuQR() {
  const p = profilsLocaux().map((x) => ({
    d: x.id, n: x.nom, a: x.avatar, l: Math.floor(x.derniere / 1000),
    e: x.etoiles.map((t) => coder(t.slice(0, MAX_NIVEAUX).map((v) => Math.min(3, nombre(v))))),
    r: x.revoir,
  }));
  const json = JSON.stringify({ i: idIpad(), t: Math.floor(Date.now() / 1000), p });
  return ENTETE + json.replace(/[\u007f-￿]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

/** Lit un QR code. Rend null si ce n'est pas un QR code de l'application. */
export function lireQR(s) {
  if (typeof s !== 'string' || !s.startsWith(ENTETE)) return null;
  let d;
  try { d = JSON.parse(s.slice(ENTETE.length)); } catch { return null; }
  if (!d || typeof d.i !== 'string' || !Array.isArray(d.p)) return null;
  return {
    ipad: texte(d.i, 16),
    quand: nombre(d.t) * 1000,
    profils: d.p.slice(0, 8).map((x) => ({
      id: texte(x?.d, 16) || 'p1',
      nom: texte(x?.n),
      avatar: texte(x?.a, 16),
      derniere: nombre(x?.l) * 1000,
      etoiles: CHEMINS.map((c, i) => decoder(texte(x?.e?.[i], MAX_NIVEAUX / 3))),
      revoir: CHEMINS.map((c, i) => nombre(x?.r?.[i])),
    })),
  };
}

/** Range les élèves d'un QR code lu. Rend { num, noms }. */
function recevoir(lu) {
  if (!suivi.numeros[lu.ipad]) suivi.numeros[lu.ipad] = Math.max(0, ...Object.values(suivi.numeros).map(nombre)) + 1;
  const num = suivi.numeros[lu.ipad];
  // Le dernier scan d'un iPad remplace le précédent : un profil supprimé sur l'iPad disparaît.
  for (const k of Object.keys(suivi.eleves)) if (suivi.eleves[k].ipad === lu.ipad) delete suivi.eleves[k];
  const scan = Date.now();
  for (const p of lu.profils) {
    const etoiles = Object.fromEntries(CHEMINS.map((c, i) => [c.id, p.etoiles[i]]));
    const revoir = Object.fromEntries(CHEMINS.map((c, i) => [c.id, p.revoir[i]]));
    suivi.eleves[`${lu.ipad}/${p.id}`] = { ipad: lu.ipad, profil: p.id, nom: p.nom, avatar: p.avatar, derniere: p.derniere, scan, etoiles, revoir };
  }
  garder();
  return { num, noms: lu.profils.map((p, i) => p.nom || `Élève ${i + 1}`) };
}

// --- Les chiffres d'un chemin ------------------------------------------------------------------
export function bilan(t = [], revoir = 0) {
  const somme = (n) => t.slice(0, n).reduce((a, b) => a + (b || 0), 0);
  let portes = 0; // portes franchies : palier fini et assez d'étoiles
  while (t[(portes + 1) * PALIER - 1] > 0 && somme((portes + 1) * PALIER) >= (portes + 1) * SEUIL) portes++;
  let atteint = 0;
  t.forEach((v, i) => { if (v > 0) atteint = i + 1; });
  return { atteint, etoiles: somme(t.length), trois: t.filter((v) => v === 3).length, portes, revoir };
}

// --- Petits morceaux d'interface -------------------------------------------------------------
const fenetre = (titre, cls, ...contenu) => h('div', { class: `fenetre ${cls}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': titre }, h('h2', null, titre), contenu);
const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const date = (ms) => {
  if (!ms) return '—';
  const d = new Date(ms);
  const deux = (n) => String(n).padStart(2, '0');
  return `${JOURS[d.getDay()]} ${deux(d.getDate())}/${deux(d.getMonth() + 1)} à ${d.getHours()} h ${deux(d.getMinutes())}`;
};
const nomEleve = (e) => e.nom || 'Sans prénom';
const etiquetteIpad = (e) => `iPad ${suivi.numeros[e.ipad] || '?'}`;

// --- iPad élève : le QR code ----------------------------------------------------------------
async function svgQR(s) {
  const { default: qrcode } = await import('../vendor/qr/qrcode.mjs');
  const qr = qrcode(0, 'L');
  qr.addData(s, 'Byte');
  qr.make();
  const n = qr.getModuleCount();
  const m = 4; // marge blanche, nécessaire pour la lecture
  let chemin = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) chemin += `M${x + m} ${y + m}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges" role="img" aria-label="QR code des résultats"><rect width="100%" height="100%" fill="#fff"/><path d="${chemin}" fill="#000"/></svg>`;
}

export function montrerQR() {
  const profils = profilsLocaux();
  const noms = profils.map((p) => p.nom).filter(Boolean);
  openOverlay((fermer) => {
    const cadre = h('div', { class: 'qr-cadre' }, h('p', { class: 'conseil' }, 'Préparation…'));
    svgQR(contenuQR())
      .then((svg) => { cadre.innerHTML = svg; })
      .catch(() => { cadre.replaceChildren(h('p', { class: 'conseil' }, 'Le QR code n’a pas pu être fabriqué.')); });
    return fenetre('Résultats pour l’enseignant', 'suivi-qr',
      noms.length ? h('p', { class: 'qr-noms' }, noms.join(' · ')) : null,
      cadre,
      h('p', { class: 'conseil' }, 'Sur l’iPad de l’enseignant : Réglages, Tableau de bord, Scanner un iPad. Montez la luminosité si la lecture hésite.'),
      h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: fermer }, 'Fermer'));
  });
}

// --- iPad enseignant : la caméra ----------------------------------------------------------------
let lecteur = null;
const chargerLecteur = () => (lecteur ||= new Promise((ok, ko) => {
  if (self.jsQR) { ok(self.jsQR); return; }
  const s = h('script', { src: new URL('../vendor/qr/jsQR.js', import.meta.url).href });
  s.onload = () => (self.jsQR ? ok(self.jsQR) : ko(new Error('jsQR')));
  s.onerror = () => { lecteur = null; ko(new Error('jsQR')); };
  document.head.append(s);
}));

function scanner(apres) {
  let flux = null;
  let arret = false;
  let face = 'environment';
  const video = h('video', { class: 'scan-video', playsinline: true, muted: true, autoplay: true, 'aria-hidden': 'true' });
  video.muted = true;
  const etat = h('p', { class: 'conseil', role: 'status' }, 'Ouverture de la caméra…');
  const toile = document.createElement('canvas');
  const ctx = toile.getContext('2d', { willReadFrequently: true });

  const couper = () => { flux?.getTracks().forEach((t) => t.stop()); flux = null; };
  const ouvrir = async () => {
    couper();
    if (!navigator.mediaDevices?.getUserMedia) { etat.textContent = 'La caméra n’est pas disponible ici. Ouvrez l’application installée sur l’iPad.'; return; }
    try {
      flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: face, width: { ideal: 1280 } }, audio: false });
      if (arret) { couper(); return; }
      video.srcObject = flux;
      await video.play().catch(() => {});
      etat.textContent = 'Visez le QR code de l’iPad élève.';
    } catch {
      etat.textContent = 'La caméra est refusée. Autorisez-la dans Réglages de l’iPad, puis réessayez.';
    }
  };

  let jsQR = null;
  let dernier = 0;
  const regarder = (t) => {
    if (arret) return;
    requestAnimationFrame(regarder);
    if (!jsQR || !flux || video.readyState < 2 || t - dernier < 200) return;
    dernier = t;
    const l = Math.min(800, video.videoWidth);
    const hauteur = Math.round((video.videoHeight * l) / video.videoWidth);
    if (!l || !hauteur) return;
    toile.width = l; toile.height = hauteur;
    ctx.drawImage(video, 0, 0, l, hauteur);
    const code = jsQR(ctx.getImageData(0, 0, l, hauteur).data, l, hauteur, { inversionAttempts: 'dontInvert' });
    if (!code?.data) return;
    const lu = lireQR(code.data);
    if (!lu) { etat.textContent = 'Ce QR code ne vient pas de l’application Grammaire.'; return; }
    arret = true;
    couper();
    sonner('ok');
    const { num, noms } = recevoir(lu);
    fermerScan();
    resultat(num, noms, apres);
  };

  const fermerScan = openOverlay((fermer) => fenetre('Scanner un iPad', 'suivi-scan',
    h('div', { class: 'scan-cadre' }, video, h('span', { class: 'scan-viseur', 'aria-hidden': 'true' })),
    etat,
    h('div', { class: 'rangee' },
      h('button', { class: 'bouton clair', type: 'button', onclick: () => { face = face === 'environment' ? 'user' : 'environment'; ouvrir(); } }, 'Changer de caméra'),
      h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: fermer }, 'Fermer'))),
  { onClose: () => { arret = true; couper(); } });

  chargerLecteur()
    .then((f) => { jsQR = f; ouvrir(); requestAnimationFrame(regarder); })
    .catch(() => { etat.textContent = 'Le lecteur de QR code n’a pas pu être chargé.'; });
}

function resultat(num, noms, apres) {
  openOverlay((fermer) => fenetre(`iPad ${num} reçu`, 'suivi-recu',
    h('p', null, noms.length ? noms.join(' · ') : 'Aucun élève sur cet iPad.'),
    h('div', { class: 'rangee' },
      h('button', { class: 'bouton clair', type: 'button', onclick: () => { fermer(); scanner(apres); } }, 'Scanner un autre iPad'),
      h('button', { class: 'bouton vert', type: 'button', 'data-autofocus': true, onclick: () => { fermer(); tableau(); } }, 'Voir le tableau'))));
}

// --- iPad enseignant : le tableau de bord --------------------------------------------------------
function trier() {
  return Object.entries(suivi.eleves).sort(([, a], [, b]) =>
    (suivi.numeros[a.ipad] || 0) - (suivi.numeros[b.ipad] || 0) || nomEleve(a).localeCompare(nomEleve(b), 'fr'));
}

const caseChemin = (e, c) => {
  const b = bilan(e.etoiles?.[c.id], e.revoir?.[c.id]);
  return h('td', { class: `suivi-case theme-${c.cat}` },
    b.atteint ? h('span', { class: 'suivi-niv' }, `Niv. ${b.atteint}`) : h('span', { class: 'suivi-niv vide' }, '—'),
    b.atteint ? h('small', null, `${b.etoiles} ★`) : null,
    b.revoir ? h('small', null, `${b.revoir} à revoir`) : null);
};

export function tableau() {
  openOverlay((fermer) => {
    const lignes = trier();
    const scans = lignes.map(([, e]) => e.scan).filter(Boolean);
    return fenetre('Suivi de la classe', 'suivi',
      h('p', { class: 'conseil' }, lignes.length
        ? `${lignes.length} élève${lignes.length > 1 ? 's' : ''} · dernier scan : ${date(Math.max(...scans))}`
        : 'Aucun résultat pour l’instant. Sur chaque iPad élève : Réglages, Montrer à l’enseignant.'),
      lignes.length ? h('div', { class: 'suivi-cadre' }, h('table', { class: 'suivi-table' },
        h('thead', null, h('tr', null, h('th', null, 'Élève'), CHEMINS.map((c) => h('th', { class: `theme-${c.cat}` }, c.nom)), h('th', null, 'Joué le'))),
        h('tbody', null, lignes.map(([cle, e]) => h('tr', { tabindex: 0, role: 'button', 'aria-label': `Détail de ${nomEleve(e)}`,
          onclick: () => { fermer(); detail(cle); }, onkeydown: (ev) => { if (ev.key === 'Enter') { fermer(); detail(cle); } } },
          h('th', { scope: 'row' }, h('span', { class: 'suivi-nom' }, emoji(e.avatar) ? `${emoji(e.avatar)} ` : '', nomEleve(e)), h('small', null, etiquetteIpad(e))),
          CHEMINS.map((c) => caseChemin(e, c)),
          h('td', { class: 'suivi-date' }, e.derniere ? [date(e.derniere).split(' à ')[0], h('small', null, date(e.derniere).split(' à ')[1])] : '—')))))) : null,
      h('div', { class: 'rangee' },
        h('button', { class: 'bouton vert', type: 'button', 'data-autofocus': true, onclick: () => { fermer(); scanner(); } }, 'Scanner un iPad'),
        h('button', { class: 'bouton clair', type: 'button', onclick: fermer }, 'Fermer')),
      lignes.length ? h('div', { class: 'reglages-bas' }, h('span'),
        h('button', { class: 'lien', type: 'button', onclick: () => { fermer(); effacerSuivi(); } }, 'Effacer tout le suivi…')) : null);
  });
}

function detail(cle) {
  const e = suivi.eleves[cle];
  if (!e) { tableau(); return; }
  openOverlay((fermer) => fenetre(`${emoji(e.avatar) ? `${emoji(e.avatar)} ` : ''}${nomEleve(e)}`, 'suivi suivi-detail',
    h('p', { class: 'conseil' }, `${etiquetteIpad(e)} · joué le ${date(e.derniere)} · scanné le ${date(e.scan)}`),
    h('div', { class: 'suivi-cadre' }, CHEMINS.map((c) => {
      const t = e.etoiles?.[c.id] || [];
      const b = bilan(t, e.revoir?.[c.id]);
      const montres = Math.max(PALIER, Math.ceil((b.atteint + 1) / PALIER) * PALIER);
      return h('section', { class: `suivi-chemin theme-${c.cat}` },
        h('h3', null, c.nom, h('small', null, b.atteint
          ? ` · niveau ${b.atteint} · ${b.etoiles} ★ · ${b.trois} niveau${b.trois > 1 ? 'x' : ''} à 3 ★ · ${b.portes} porte${b.portes > 1 ? 's' : ''} · ${b.revoir} à revoir`
          : ' · pas encore commencé')),
        b.atteint ? h('div', { class: 'suivi-niveaux' }, Array.from({ length: montres }, (_, i) =>
          h('span', { class: `pastille e${t[i] || 0}`, title: `Niveau ${i + 1} : ${t[i] || 0} étoile${t[i] > 1 ? 's' : ''}` }, String(i + 1)))) : null);
    })),
    h('p', { class: 'suivi-legende' }, h('span', { class: 'pastille e3' }, '3'), ' 3 étoiles ', h('span', { class: 'pastille e2' }, '2'), ' 2 étoiles ',
      h('span', { class: 'pastille e1' }, '1'), ' 1 étoile ', h('span', { class: 'pastille e0' }, '·'), ' pas encore'),
    h('div', { class: 'rangee' }, h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: () => { fermer(); tableau(); } }, 'Retour au tableau')),
    h('div', { class: 'reglages-bas' }, h('span'),
      h('button', { class: 'lien', type: 'button', onclick: () => { fermer(); retirer(cle); } }, 'Retirer cet élève du suivi…'))));
}

function confirmer(titre, phrase, action, suite) {
  openOverlay((fermer) => fenetre(titre, '',
    h('p', null, phrase),
    h('div', { class: 'rangee' },
      h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: () => { fermer(); suite(); } }, 'Garder'),
      h('button', { class: 'bouton clair', type: 'button', onclick: () => { action(); garder(); fermer(); suite(); } }, 'Effacer'))));
}
function retirer(cle) {
  const e = suivi.eleves[cle];
  confirmer('Retirer cet élève ?', `${nomEleve(e)} disparaît du tableau de cet iPad. Sa progression sur son iPad ne change pas. Un nouveau scan le remettra.`,
    () => { delete suivi.eleves[cle]; }, tableau);
}
function effacerSuivi() {
  confirmer('Effacer tout le suivi ?', 'Les résultats reçus sont effacés de cet iPad. La progression des élèves sur leurs iPad ne change pas.',
    () => { suivi.eleves = {}; suivi.numeros = {}; }, tableau);
}

// --- Dans les Réglages ----------------------------------------------------------------------
/** Les éléments à ajouter au panneau Réglages. fermerPanneau ferme le panneau avant d'ouvrir. */
export function elementsReglages(fermerPanneau) {
  const zone = h('div', { class: 'reglages-suivi' });
  const dessiner = () => zone.replaceChildren(
    h('div', { class: 'rangee' },
      h('button', { class: 'bouton clair', type: 'button', onclick: () => { fermerPanneau(); montrerQR(); } }, 'Montrer à l’enseignant'),
      suivi.enseignant ? h('button', { class: 'bouton vert', type: 'button', onclick: () => { fermerPanneau(); tableau(); } }, 'Tableau de bord') : null),
    h('label', { class: 'case-enseignant' },
      h('input', { type: 'checkbox', checked: suivi.enseignant, 'aria-label': 'Cet iPad est celui de l’enseignant', onchange: (ev) => { suivi.enseignant = ev.target.checked; garder(); dessiner(); } }),
      ' Cet iPad est celui de l’enseignant'));
  dessiner();
  return zone;
}
