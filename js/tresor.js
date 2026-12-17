// Le trésor et la cabane du profil qui joue : billes, billes d'or, coffres, objets, tenue.
// Rangé à part dans le localStorage (store.cabaneBrute / store.ecrireCabane), jamais envoyé.
//
// Les règles (document « La Cabane : récapitulatif ») :
//   - seules les étoiles gagnées aujourd'hui remplissent les coffres : un coffre toutes les 10 étoiles,
//     3 coffres au plus par jour, pas de réserve d'étoiles pour le lendemain (refaire un niveau réussi
//     ne compte que pour les étoiles en plus) ; un coffre débloqué peut s'ouvrir plus tard ;
//   - la cabane commence vide ; à la fin du tutoriel, Cimo offre un coffre avec un tapis rond ;
//   - un coffre = 25 billes ; chaque 5e coffre est doré : + 1 bille d'or ;
//   - souhait du personnage : chaque jour, il réclame le chemin le moins joué ; le premier niveau réussi
//     sur ce chemin rapporte 10 billes ;
//   - phrase du jour : 10 billes une fois par jour ; 5 phrases dans la semaine = 1 bille d'or ;
//   - porte franchie sur un chemin : 1 bille d'or, au plus 1 par jour ;
//   - 5 jours joués dans la semaine : 1 bille d'or.

import { store, AVATARS } from './store.js';
import { CHEMINS, PALIER } from './parcours.js';
import { OBJETS, TAILLES, CADEAU, SOLS, TEINTES } from './cabane-data.js';

export const ETOILES_PAR_COFFRE = 10;
export const BILLES_PAR_COFFRE = 25;
export const COFFRES_PAR_JOUR = 3;
export const BILLES_PHRASE = 10;
export const BILLES_SOUHAIT = 10;

/** « 2026-12-16 », à l'heure de l'iPad. */
export const aujourdhui = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** La semaine (du lundi au dimanche) : la date de son lundi. */
export function semaineDe(d = new Date()) {
  const l = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  l.setDate(l.getDate() - ((l.getDay() + 6) % 7));
  return aujourdhui(l);
}

const entier = (x, min = 0) => (Number.isInteger(x) && x >= min ? x : min);
const liste = (x, ok) => (Array.isArray(x) ? x.filter(ok) : []);
const objet = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const estObjet = (id) => typeof id === 'string' && !!OBJETS[id];
const pose = (p) => p && estObjet(p.id) && Number.isInteger(p.x) && Number.isInteger(p.y);

function neuve(avatar) {
  return {
    v: 1, billes: 0, or: 0, coffres: 0,
    debloques: 0, jc: { jour: '', n: 0 }, // coffres débloqués en tout ; débloqués aujourd'hui
    vus: {}, souhait: null, // dernier jour joué sur chaque chemin ; souhait du jour { jour, chemin, fait }
    animaux: [avatar], couleurs: [], skins: {}, acc: {}, accOk: [],
    taille: 'petite', mur: 'lilas', murs: ['lilas'],
    sol: 'parquet', sols: ['parquet'], teinte: 'miel', teintes: ['miel'],
    poses: [], inv: [], perso: { x: 3, y: 2 },
    phrase: null,
    semaine: { id: '', phrases: 0, jours: [], orPhrases: false, orJours: false },
    portes: null, porteJour: '',
    tuto: false, cadeau: false, recus: [], annonces: [],
  };
}

/** Ramène une sauvegarde au bon format, sans jamais planter. */
export function normaliser(brut, avatar) {
  const d = neuve(avatar);
  const b = objet(brut);
  if (b.v !== 1) return d;
  for (const k of ['billes', 'or', 'coffres']) d[k] = entier(b[k]);
  // une cabane d'avant la v16 n'a pas « debloques » : ses coffres gagnés sont repris (voir c())
  d.debloques = Math.max(d.coffres, entier(b.debloques));
  const jc = objet(b.jc);
  d.jc = { jour: typeof jc.jour === 'string' ? jc.jour : '', n: Math.min(COFFRES_PAR_JOUR, entier(jc.n)) };
  d.vus = Object.fromEntries(Object.entries(objet(b.vus)).filter(([k, v]) => CHEMINS.some((ch) => ch.id === k) && typeof v === 'string'));
  const sh = objet(b.souhait);
  if (typeof sh.jour === 'string' && CHEMINS.some((ch) => ch.id === sh.chemin)) d.souhait = { jour: sh.jour, chemin: sh.chemin, fait: !!sh.fait };
  d.animaux = [...new Set([avatar, ...liste(b.animaux, (a) => !!AVATARS[a])])];
  d.couleurs = liste(b.couleurs, (c) => typeof c === 'string');
  d.skins = Object.fromEntries(Object.entries(objet(b.skins)).filter(([, v]) => typeof v === 'string'));
  for (const [k, v] of Object.entries(objet(b.acc))) if (['tete', 'visage', 'cou'].includes(k) && (v === null || typeof v === 'string')) d.acc[k] = v;
  d.accOk = liste(b.accOk, (a) => typeof a === 'string');
  if (TAILLES[b.taille]) d.taille = b.taille;
  d.murs = [...new Set(['lilas', ...liste(b.murs, (m) => typeof m === 'string')])];
  if (d.murs.includes(b.mur)) d.mur = b.mur;
  d.sols = [...new Set(['parquet', ...liste(b.sols, (x) => SOLS.some((o) => o.id === x))])];
  if (d.sols.includes(b.sol)) d.sol = b.sol;
  d.teintes = [...new Set(['miel', ...liste(b.teintes, (x) => TEINTES.some((o) => o.id === x))])];
  if (d.teintes.includes(b.teinte)) d.teinte = b.teinte;
  if (Array.isArray(b.poses)) d.poses = b.poses.filter(pose).map((p) => (p.r ? { id: p.id, x: p.x, y: p.y, r: true } : { id: p.id, x: p.x, y: p.y }));
  d.inv = liste(b.inv, estObjet);
  const pp = objet(b.perso);
  if (Number.isInteger(pp.x) && Number.isInteger(pp.y)) d.perso = { x: pp.x, y: pp.y };
  const ph = objet(b.phrase);
  if (typeof ph.jour === 'string' && typeof ph.marquage === 'string') d.phrase = { jour: ph.jour, marquage: ph.marquage.slice(0, 300) };
  const s = objet(b.semaine);
  d.semaine = { id: typeof s.id === 'string' ? s.id : '', phrases: entier(s.phrases), jours: liste(s.jours, (j) => typeof j === 'string').slice(-7), orPhrases: !!s.orPhrases, orJours: !!s.orJours };
  d.portes = Number.isInteger(b.portes) ? b.portes : null;
  d.porteJour = typeof b.porteJour === 'string' ? b.porteJour : '';
  d.tuto = !!b.tuto;
  d.cadeau = !!b.cadeau || d.tuto; // une cabane d'avant le cadeau avait déjà ses objets
  d.recus = liste(b.recus, (r) => r && (r.k === 'c' || r.k === 'e')).slice(-12).map((r) => ({ k: r.k, de: String(r.de || '').slice(0, 20) }));
  d.annonces = liste(b.annonces, (a) => typeof a === 'string').slice(-5);
  return d;
}

// La cabane du profil qui joue, relue quand l'élève change.
let actif = 0;
let cab = null;
function c() {
  if (actif !== store.actif || !cab) {
    actif = store.actif;
    const brut = store.cabaneBrute();
    cab = normaliser(brut, store.profil.avatar);
    // passage à la v16 : les coffres gagnés avec l'ancienne règle (toutes les étoiles) restent à ouvrir
    if (brut && brut.v === 1 && brut.debloques === undefined) cab.debloques = Math.max(cab.coffres, Math.floor(store.totalTout() / ETOILES_PAR_COFFRE));
  }
  return cab;
}
const save = () => store.ecrireCabane(cab);

/** Relire (après « Effacer la progression », par exemple). */
export function relire() { cab = null; }

/** La cabane d'un autre profil, en lecture seule (galerie). */
export const cabaneDe = (num) => (num === store.actif ? c() : normaliser(store.cabaneBrute(num), store.listeProfils()[num - 1].avatar));

// ---------------------------------------------------------------------------
// Coffres

/** Les coffres débloqués aujourd'hui (0 à 3), d'après les étoiles gagnées aujourd'hui. */
export function debloquesAujourdhui() {
  const d = c(), j = aujourdhui();
  if (d.jc.jour !== j) d.jc = { jour: j, n: 0 };
  const n = Math.min(COFFRES_PAR_JOUR, Math.floor(store.etoilesDuJour() / ETOILES_PAR_COFFRE));
  if (n > d.jc.n) { d.debloques += n - d.jc.n; d.jc.n = n; save(); }
  return d.jc.n;
}
/** Les 3 coffres du jour sont-ils débloqués ? */
export const tousDebloques = () => debloquesAujourdhui() >= COFFRES_PAR_JOUR;
export const coffresAOuvrir = () => { debloquesAujourdhui(); return Math.max(0, c().debloques - c().coffres); };
/** Les étoiles à gagner aujourd'hui avant le prochain coffre (1 à 10 ; 0 quand les 3 sont débloqués). */
export const etoilesAvantCoffre = () => (tousDebloques() ? 0 : ETOILES_PAR_COFFRE - (store.etoilesDuJour() % ETOILES_PAR_COFFRE));
/** Le prochain coffre sera-t-il doré ? */
export const prochainDore = () => (c().coffres + 1) % 5 === 0;
export const rangDansLaSerie = () => c().coffres % 5; // coffres déjà ouverts dans la série de 5

/** Ouvre un coffre : { billes, or } gagnés, ou null si rien à ouvrir aujourd'hui. */
export function ouvrirCoffre() {
  if (!coffresAOuvrir()) return null;
  const d = c();
  d.coffres++;
  const or = d.coffres % 5 === 0 ? 1 : 0;
  d.billes += BILLES_PAR_COFFRE;
  d.or += or;
  save();
  return { billes: BILLES_PAR_COFFRE, or };
}

/** Le coffre offert par Cimo à la fin du tutoriel : un premier objet (une seule fois). */
export function ouvrirCadeau() {
  const d = c();
  if (d.cadeau) return null;
  d.cadeau = true;
  d.inv.unshift(CADEAU);
  save();
  return CADEAU;
}

// ---------------------------------------------------------------------------
// Gains de la semaine et des portes

function semaine() {
  const d = c();
  const id = semaineDe();
  if (d.semaine.id !== id) d.semaine = { id, phrases: 0, jours: [], orPhrases: false, orJours: false };
  return d.semaine;
}

/** Les portes franchies sur tous les chemins (entrer dans le palier 2 = 1 porte). */
export const portesFranchies = () => CHEMINS.reduce((a, ch) => a + Math.max(0, Math.floor((store.finis(ch.id) - 1) / PALIER)), 0);

/** Le souhait du personnage aujourd'hui : { chemin, fait } (le chemin le moins joué, choisi une fois par jour). */
export function souhait() {
  const d = c(), j = aujourdhui();
  if (d.souhait?.jour !== j) {
    // le chemin joué il y a le plus longtemps (ou jamais), puis celui qui a le moins d'étoiles
    const L = [...CHEMINS].sort((a, b) => (d.vus[a.id] || '').localeCompare(d.vus[b.id] || '') || store.total(a.id) - store.total(b.id));
    d.souhait = { jour: j, chemin: L[0].id, fait: false };
    save();
  }
  return d.souhait;
}

/**
 * À appeler quand un niveau est fini : note le jour joué (et le chemin).
 * reussi : le niveau a au moins une étoile. Renvoie les billes du souhait (0 ou BILLES_SOUHAIT).
 */
export function noterJour(chemin, reussi = false) {
  const d = c();
  const s = semaine();
  const j = aujourdhui();
  let gainSouhait = 0;
  if (chemin) {
    const sh = souhait();
    if (reussi && sh.chemin === chemin && !sh.fait) { sh.fait = true; d.billes += BILLES_SOUHAIT; gainSouhait = BILLES_SOUHAIT; }
    d.vus[chemin] = j;
  }
  if (!s.jours.includes(j)) s.jours.push(j);
  if (s.jours.length >= 5 && !s.orJours) {
    s.orJours = true;
    d.or++;
    d.annonces.push('Tu as joué 5 jours cette semaine\u00a0: 1\u00a0bille\u00a0d’or\u00a0!');
  }
  recolter();
  save();
  return gainSouhait;
}

/** Les gains en attente (porte franchie : 1 bille d'or par jour au plus). */
export function recolter() {
  const d = c();
  semaine();
  const portes = portesFranchies();
  if (d.portes === null || d.portes > portes) d.portes = Math.min(d.portes ?? 0, portes); // première fois : les portes d'avant comptent aussi
  if (portes > d.portes && d.porteJour !== aujourdhui()) {
    d.portes++;
    d.porteJour = aujourdhui();
    d.or++;
    d.annonces.push('Tu as ouvert une porte sur un chemin\u00a0: 1\u00a0bille\u00a0d’or\u00a0!');
  }
  save();
}

/** Les messages à montrer une fois (gains de la semaine…). */
export function annonces() {
  const d = c();
  const a = d.annonces;
  if (a.length) { d.annonces = []; save(); }
  return a;
}

// ---------------------------------------------------------------------------
// La phrase du jour

export const phraseDuJour = () => c().phrase;
export const phraseFaiteAujourdhui = () => c().phrase?.jour === aujourdhui();
export const phrasesDeLaSemaine = () => semaine().phrases;

/** Écrit la phrase au tableau. Renvoie les gains : { billes, or } (0 si déjà écrite aujourd'hui). */
export function ecrirePhrase(marquage) {
  const d = c();
  const s = semaine();
  const gain = { billes: 0, or: 0 };
  if (!phraseFaiteAujourdhui()) {
    gain.billes = BILLES_PHRASE;
    s.phrases++;
    if (s.phrases >= 5 && !s.orPhrases) { s.orPhrases = true; gain.or = 1; }
  }
  d.phrase = { jour: aujourdhui(), marquage };
  d.billes += gain.billes;
  d.or += gain.or;
  save();
  return gain;
}

// ---------------------------------------------------------------------------
// Acheter, s'habiller, décorer

export const billes = () => c().billes;
export const or = () => c().or;
export const cabane = () => c();
/** Enregistre la cabane après un changement (objets posés, personnage déplacé…). */
export const enregistrer = () => save();

/** Paie si l'enfant a assez : true si c'est fait. monnaie : 'billes' | 'or'. */
export function payer(prix, monnaie = 'billes') {
  const d = c();
  if (d[monnaie] < prix) return false;
  d[monnaie] -= prix;
  save();
  return true;
}

/** La tenue d'un animal : { skin, acc } (les accessoires vont à tous les animaux). */
export const tenue = (animal = store.profil.avatar, d = c()) => ({ skin: d.skins[animal], acc: d.acc });
export function sticker(num, k) {
  const d = cabaneDe(num);
  d.recus = [...d.recus, { k, de: store.profil.nom }].slice(-12);
  store.ecrireCabane(d, num);
}
