// Progression enregistrée sur l'iPad (localStorage), jamais sur un serveur.
//
// Quatre profils d'élèves. Chaque profil a sa propre sauvegarde :
//   « grammaire-ce1 »          profil 1 (la sauvegarde d'avant les profils devient le profil 1)
//   « grammaire-ce1:p2 » … « grammaire-ce1:p4 »
// La liste des profils (prénom, animal, identifiants) est à part :
//   « grammaire-ce1:profils »  { version, appareil, actif, profils: [{ id, nom, avatar }] }
//
// VERSION est le numéro du format de sauvegarde d'un profil. Si vous changez la forme des
// données, augmentez-le et ajoutez une étape dans migrer().

import { PALIER, SEUIL } from './parcours.js';

export const VERSION = 2;
export const VERSION_PROFILS = 1;
export const NB_PROFILS = 4;
// « ?essai=1 » : sauvegarde à part, pour les tests, sans toucher à la vraie progression.
const ESSAI = new URLSearchParams(location.search).has('essai');
const CLE = ESSAI ? 'grammaire-ce1:essai' : 'grammaire-ce1';
const CLE_PROFILS = `${CLE}:profils`;
const ANCIENNE = 'grammaire-ce1:v1';
const cleProfil = (num) => (num === 1 ? CLE : `${CLE}:p${num}`);

/** Les animaux des profils : l'enfant reconnaît le sien sans savoir lire. */
export const AVATARS = {
  renard: { emoji: '🦊', nom: 'Renard', theme: 'V' },
  panda: { emoji: '🐼', nom: 'Panda', theme: 'S' },
  poussin: { emoji: '🐥', nom: 'Poussin', theme: 'C' },
  grenouille: { emoji: '🐸', nom: 'Grenouille', theme: 'J' },
};
const ORDRE = Object.keys(AVATARS);

const lire = (cle) => {
  try { return JSON.parse(localStorage.getItem(cle)); } catch { return null; }
};
const ecrire = (cle, v) => {
  try { localStorage.setItem(cle, JSON.stringify(v)); return true; } catch { return false; } // stockage plein ou désactivé
};
const objet = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const hasard = (n) => {
  const t = new Uint8Array(n);
  try { crypto.getRandomValues(t); } catch { for (let i = 0; i < n; i++) t[i] = Math.random() * 256; }
  return [...t].map((x) => '0123456789abcdefghijklmnopqrstuvwxyz'[x % 36]).join('');
};

// ---------------------------------------------------------------------------
// La liste des profils

function lireProfils() {
  const b = objet(lire(CLE_PROFILS));
  const anciens = Array.isArray(b.profils) ? b.profils : [];
  const profils = Array.from({ length: NB_PROFILS }, (_, i) => {
    const p = objet(anciens[i]);
    const avatar = AVATARS[p.avatar] ? p.avatar : ORDRE[i];
    const nom = typeof p.nom === 'string' && p.nom.trim() ? p.nom.trim().slice(0, 20) : AVATARS[avatar].nom;
    const id = typeof p.id === 'string' && /^[0-9a-z]{4,12}$/.test(p.id) ? p.id : hasard(6);
    return { id, nom, avatar };
  });
  const actif = Number.isInteger(b.actif) && b.actif >= 1 && b.actif <= NB_PROFILS ? b.actif : 1;
  const appareil = typeof b.appareil === 'string' && /^[0-9a-z]{4,16}$/.test(b.appareil) ? b.appareil : hasard(8);
  return { version: VERSION_PROFILS, appareil, actif, profils };
}

let meta = lireProfils();
const saveMeta = () => ecrire(CLE_PROFILS, meta);
saveMeta();

// ---------------------------------------------------------------------------
// La sauvegarde d'un profil

const neuf = () => ({
  version: VERSION,
  etoiles: {}, //   { verbe: [3, 2, …] } : meilleures étoiles, niveau par niveau
  encours: {}, //   { verbe: { n, questions, pos, res } } : niveau commencé
  revoir: {}, //    { verbe: [question, …] } : questions à revoir
  lecons: {}, //    { trouver: true } : mini-leçons déjà vues
  reglages: { son: true },
  atelier: null,
  message: null,
  derniere: null, // date du dernier niveau fini (millisecondes), pour le suivi de l'enseignant
});

/** Ramène n'importe quelle sauvegarde au format actuel, sans jamais planter. */
function migrer(brut, ancien) {
  const d = neuf();
  if (objet(brut).version === VERSION) {
    for (const k of ['etoiles', 'encours', 'revoir', 'lecons']) d[k] = objet(brut[k]);
    for (const k of Object.keys(d.etoiles)) if (!Array.isArray(d.etoiles[k])) delete d.etoiles[k];
    for (const k of Object.keys(d.revoir)) if (!Array.isArray(d.revoir[k])) delete d.revoir[k];
    d.reglages = { ...d.reglages, ...objet(brut.reglages) };
    d.atelier = typeof brut.atelier?.src === 'string' ? brut.atelier : null;
    d.message = brut.message || null;
    d.derniere = Number.isFinite(brut.derniere) ? brut.derniere : null;
    return d;
  }
  // Version 1 (onglets et exercices) : les niveaux n'ont plus rien à voir. On garde le son et
  // la phrase de l'Atelier ; les étoiles repartent à zéro, et l'accueil le dit une fois.
  const v1 = objet(ancien);
  if (v1.settings) d.reglages.son = v1.settings.sound !== false;
  if (typeof v1.atelier?.src === 'string') d.atelier = { src: v1.atelier.src, marques: null };
  if (Object.values(objet(v1.ex)).some((r) => r?.stars)) d.message = 'nouveau';
  return d;
}

const lireProfil = (num) => migrer(lire(cleProfil(num)), num === 1 && !ESSAI ? lire(ANCIENNE) : null);

let data = lireProfil(meta.actif);
// Choisi pendant cette ouverture de l'application ? Sinon l'accueil demande « Qui joue ? ».
let choisi = false;

function save() {
  if (ecrire(cleProfil(meta.actif), data) && meta.actif === 1 && !ESSAI) {
    try { localStorage.removeItem(ANCIENNE); } catch { /* sans importance */ }
  }
}
save();

// Demande au navigateur de ne pas effacer ces données en cas de manque de place.
try { navigator.storage?.persist?.(); } catch { /* sans importance */ }

const REVOIR_MAX = 30;
const cle = (q) => JSON.stringify([q.k, q.s, q.mots, q.c]);
const somme = (t) => (t || []).reduce((a, b) => a + (b || 0), 0);

export const store = {
  // --- Profils
  /** Le numéro (1 à 4) du profil qui joue. */
  get actif() { return meta.actif; },
  get choisi() { return choisi; },
  /** Le profil qui joue : { numero, id, nom, avatar, emoji, theme }. */
  get profil() { return store.listeProfils()[meta.actif - 1]; },
  /** Les 4 profils, pour l'écran « Qui joue ? ». */
  listeProfils() {
    return meta.profils.map((p, i) => {
      const d = i + 1 === meta.actif ? data : lireProfil(i + 1);
      return { numero: i + 1, ...p, ...AVATARS[p.avatar], nom: p.nom, etoiles: Object.values(d.etoiles).reduce((a, t) => a + somme(t), 0) };
    });
  },
  choisir(num) {
    if (!(num >= 1 && num <= NB_PROFILS)) return;
    if (num !== meta.actif) {
      meta.actif = num;
      saveMeta();
      data = lireProfil(num);
      save();
    }
    choisi = true;
  },
  /** Revenir à l'écran « Qui joue ? ». */
  changer() { choisi = false; },
  renommer(num, nom) {
    const p = meta.profils[num - 1];
    if (!p) return;
    const propre = String(nom || '').replace(/\s+/g, ' ').trim().slice(0, 20);
    p.nom = propre || AVATARS[p.avatar].nom;
    saveMeta();
  },

  /**
   * Toute la progression de l'iPad, en lecture seule, pour le suivi de l'enseignant :
   * { version, appareil, profils: [{ id, numero, nom, avatar, derniere, etoiles: { verbe: [3, 2, …] }, revoir: { verbe: 2 } }] }
   */
  exporter() {
    return {
      version: VERSION_PROFILS,
      appareil: meta.appareil,
      profils: meta.profils.map((p, i) => {
        const d = i + 1 === meta.actif ? data : lireProfil(i + 1);
        return {
          id: p.id, numero: i + 1, nom: p.nom, avatar: p.avatar, derniere: d.derniere,
          etoiles: JSON.parse(JSON.stringify(d.etoiles)),
          revoir: Object.fromEntries(Object.entries(d.revoir).map(([ch, t]) => [ch, t.length])),
        };
      }),
    };
  },
  /** Les profils seuls (même contenu que exporter().profils). */
  profils: () => store.exporter().profils,
  get appareil() { return meta.appareil; },

  // --- Étoiles et déblocage
  etoiles: (ch, n) => data.etoiles[ch]?.[n - 1] || 0,
  total: (ch) => somme(data.etoiles[ch]),
  totalTout: () => Object.keys(data.etoiles).reduce((a, ch) => a + store.total(ch), 0),
  finis: (ch) => (data.etoiles[ch] || []).filter(Boolean).length,
  gagner(ch, n, e) {
    const t = (data.etoiles[ch] ||= []);
    while (t.length < n) t.push(0);
    t[n - 1] = Math.max(t[n - 1], e);
    data.derniere = Date.now();
    save();
  },
  /** Étoiles encore à gagner pour entrer dans le palier p (0 = le premier). */
  manquePalier(ch, p) {
    const gagnees = (data.etoiles[ch] || []).slice(0, p * PALIER).reduce((a, b) => a + (b || 0), 0);
    return Math.max(0, p * SEUIL - gagnees);
  },
  ouvert(ch, n) {
    if (n <= 1) return n === 1;
    if (store.etoiles(ch, n)) return true; // un niveau déjà réussi reste ouvert
    return store.etoiles(ch, n - 1) > 0 && store.manquePalier(ch, Math.floor((n - 1) / PALIER)) === 0;
  },
  /** Le niveau à jouer maintenant (le premier ouvert sans étoile) ; null si le palier est fermé. */
  courant(ch) {
    const n = store.finis(ch) + 1;
    return store.ouvert(ch, n) ? n : null;
  },

  // --- Niveau commencé
  encours: (ch, n) => (data.encours[ch]?.n === n ? data.encours[ch] : null),
  setEncours(ch, rec) {
    if (rec) data.encours[ch] = rec;
    else delete data.encours[ch];
    save();
  },

  // --- Questions à revoir
  revoir: (ch) => data.revoir[ch] || [],
  ajouterRevoir(ch, q) {
    const reste = store.revoir(ch).filter((x) => cle(x) !== cle(q));
    data.revoir[ch] = [q, ...reste].slice(0, REVOIR_MAX);
    save();
  },
  retirerRevoir(ch, q) {
    data.revoir[ch] = store.revoir(ch).filter((x) => cle(x) !== cle(q));
    save();
  },

  // --- Mini-leçons, réglages, atelier
  leconVue: (type) => !!data.lecons[type],
  voirLecon(type) { data.lecons[type] = true; save(); },
  get reglages() { return data.reglages; },
  regler(k, v) { data.reglages[k] = v; save(); },
  get atelier() { return data.atelier; },
  set atelier(v) { data.atelier = v; save(); },
  get message() { return data.message; },
  set message(v) { data.message = v; save(); },

  /** Efface la progression du profil qui joue (son prénom et son animal restent). */
  effacerTout() {
    data = { ...neuf(), reglages: data.reglages };
    save();
  },
};
