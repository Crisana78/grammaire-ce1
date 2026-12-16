// Le trésor et la cabane du profil qui joue : billes, billes d'or, coffres, objets, tenue.
// Rangé à part dans le localStorage (store.cabaneBrute / store.ecrireCabane), jamais envoyé.
//
// Les règles (document « La Cabane : récapitulatif ») :
//   - un coffre toutes les 10 étoiles ; les coffres se calculent à partir des meilleures étoiles,
//     donc refaire un niveau réussi ne rapporte rien ;
//   - un coffre = 25 billes ; chaque 5e coffre est doré : + 1 bille d'or ;
//   - tirelire du jour : 2 coffres ouverts au plus par jour, les autres attendent ;
//   - phrase du jour : 10 billes une fois par jour ; 5 phrases dans la semaine = 1 bille d'or ;
//   - porte franchie sur un chemin : 1 bille d'or, au plus 1 par jour ;
//   - 5 jours joués dans la semaine : 1 bille d'or.

import { store, AVATARS } from './store.js';
import { CHEMINS, PALIER } from './parcours.js';
import { OBJETS, TAILLES, DEPART } from './cabane-data.js';

export const ETOILES_PAR_COFFRE = 10;
export const BILLES_PAR_COFFRE = 25;
export const COFFRES_PAR_JOUR = 2;
export const BILLES_PHRASE = 10;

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
    tirelire: { jour: '', n: 0 },
    animaux: [avatar], couleurs: [], skins: {}, acc: {}, accOk: [],
    taille: 'petite', mur: 'lilas', murs: ['lilas'],
    poses: DEPART.map((p) => ({ ...p })), inv: [], perso: { x: 3, y: 2 },
    phrase: null,
    semaine: { id: '', phrases: 0, jours: [], orPhrases: false, orJours: false },
    portes: null, porteJour: '',
    tuto: false, recus: [], annonces: [],
  };
}

/** Ramène une sauvegarde au bon format, sans jamais planter. */
export function normaliser(brut, avatar) {
  const d = neuve(avatar);
  const b = objet(brut);
  if (b.v !== 1) return d;
  for (const k of ['billes', 'or', 'coffres']) d[k] = entier(b[k]);
  const t = objet(b.tirelire);
  d.tirelire = { jour: typeof t.jour === 'string' ? t.jour : '', n: entier(t.n) };
  d.animaux = [...new Set([avatar, ...liste(b.animaux, (a) => !!AVATARS[a])])];
  d.couleurs = liste(b.couleurs, (c) => typeof c === 'string');
  d.skins = Object.fromEntries(Object.entries(objet(b.skins)).filter(([, v]) => typeof v === 'string'));
  for (const [k, v] of Object.entries(objet(b.acc))) if (['tete', 'visage', 'cou'].includes(k) && (v === null || typeof v === 'string')) d.acc[k] = v;
  d.accOk = liste(b.accOk, (a) => typeof a === 'string');
  if (TAILLES[b.taille]) d.taille = b.taille;
  d.murs = [...new Set(['lilas', ...liste(b.murs, (m) => typeof m === 'string')])];
  if (d.murs.includes(b.mur)) d.mur = b.mur;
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
    cab = normaliser(store.cabaneBrute(), store.profil.avatar);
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

export const coffresGagnes = () => Math.floor(store.totalTout() / ETOILES_PAR_COFFRE);
export const coffresAOuvrir = () => Math.max(0, coffresGagnes() - c().coffres);
/** Les étoiles qui manquent avant le prochain coffre (1 à 10). */
export const etoilesAvantCoffre = () => {
  const t = store.totalTout();
  return ETOILES_PAR_COFFRE - (t % ETOILES_PAR_COFFRE);
};
const tirelire = () => (c().tirelire.jour === aujourdhui() ? c().tirelire.n : 0);
export const ouvertsAujourdhui = tirelire;
export const tirelirePleine = () => tirelire() >= COFFRES_PAR_JOUR;
/** Le prochain coffre sera-t-il doré ? */
export const prochainDore = () => (c().coffres + 1) % 5 === 0;
export const rangDansLaSerie = () => c().coffres % 5; // coffres déjà ouverts dans la série de 5

/** Ouvre un coffre : { billes, or } gagnés, ou null si rien à ouvrir aujourd'hui. */
export function ouvrirCoffre() {
  if (!coffresAOuvrir() || tirelirePleine()) return null;
  const d = c();
  d.tirelire = { jour: aujourdhui(), n: tirelire() + 1 };
  d.coffres++;
  const or = d.coffres % 5 === 0 ? 1 : 0;
  d.billes += BILLES_PAR_COFFRE;
  d.or += or;
  save();
  return { billes: BILLES_PAR_COFFRE, or };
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

/** À appeler quand un niveau est fini : note le jour joué. */
export function noterJour() {
  const d = c();
  const s = semaine();
  const j = aujourdhui();
  if (!s.jours.includes(j)) s.jours.push(j);
  if (s.jours.length >= 5 && !s.orJours) {
    s.orJours = true;
    d.or++;
    d.annonces.push('Tu as joué 5 jours cette semaine\u00a0: 1 bille d’or\u00a0!');
  }
  recolter();
  save();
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
    d.annonces.push('Tu as ouvert une porte sur un chemin\u00a0: 1 bille d’or\u00a0!');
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
