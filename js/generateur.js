// Générateur de phrases. Tout est calculé sur l'iPad à partir des banques de js/lexique.js.
//
// Le hasard est « à graine » : avecGraine('verbe-23', …) redonne toujours les mêmes phrases.
// Une phrase est toujours correcte parce que le générateur choisit :
//  - un verbe que le sujet peut faire (un animal ne fait que les actions de sa liste) ;
//  - des compléments que ce verbe accepte ;
//  - un temps et des compléments de temps qui vont avec (hier → passé, demain → futur) ;
//  - la forme du verbe qui va avec le sujet.
// La correction est calculée en même temps : chaque morceau porte son rôle (S, V ou C).

import {
  SUJETS, SUJETS_LONGS, PAIRES, PAIRES_COMPLETES, PAIRES_ANIMAUX, ANIMAUX_SEULEMENT, INFINITIFS_EN_PLUS, OU, QUAND, TEMPS_DE, TEMPS_INTERDITS, COMMENT, ADVERBES, INCOMPATIBLES, VERBES, ANIMAUX,
  IRREGULIERS, NOMS, NOMS_PROCHES, ADJECTIFS, INFINITIFS_AMBIGUS, ENFANTS_SEULEMENT, POSSESSIFS, PLURIEL_SEULEMENT,
  HUMAINS_SEULEMENT, QUAND_LIMITE, QUAND_HUMAINS, PONCTUELS, HABITUDES, OU_EN_TETE, FEMININS, ADJ, NOMS_ADJ, H_ASPIRE, ACTIONS_DE_TOUS,
} from './lexique.js';

// Réglages du hasard, faciles à changer :
export const SUJET_POIDS = [['pronom', 0.35], ['gn', 0.5], ['prenom', 0.15]];
export const TEMPS_POIDS = [['present', 0.45], ['imparfait', 0.275], ['futur', 0.275]];
export const EN_TETE = 0.3;
export const PART_ANIMAUX = 0.4; // parmi les groupes nominaux sujets

// --- Hasard à graine --------------------------------------------------------------
let alea = Math.random;

function melangeur(graine) { // hachage du texte, puis « mulberry32 »
  let a = 2166136261;
  for (const ch of String(graine)) a = Math.imul(a ^ ch.charCodeAt(0), 16777619);
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Exécute f avec un hasard reproductible. */
export function avecGraine(graine, f) {
  const avant = alea;
  alea = melangeur(graine);
  try { return f(); } finally { alea = avant; }
}
export const chance = (p) => alea() < p;
export const pick = (a) => a[Math.floor(alea() * a.length)];
export const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const tirer = (poids) => { let r = alea(); for (const [k, p] of poids) if ((r -= p) < 0) return k; return poids[poids.length - 1][0]; };

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const VOYELLE = /^[aâeéèêiîoôuûyh]/i; // h muet : j'habite (aucun verbe à h aspiré dans la banque)

// --- Conjugaison ----------------------------------------------------------------
const FINALES = {
  present: ['e', 'es', 'e', 'ons', 'ez', 'ent'],
  imparfait: ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'],
  futur: ['ai', 'as', 'a', 'ons', 'ez', 'ont'],
  passeSimple: ['ai', 'as', 'a', 'âmes', 'âtes', 'èrent'],
};
/** personne : 0 à 5 (je, tu, il/elle, nous, vous, ils/elles) */
export function conjuguer(inf, temps, personne) {
  if (IRREGULIERS[inf]) return IRREGULIERS[inf][temps][personne];
  const fin = FINALES[temps][personne];
  if (temps === 'futur') return inf + fin;
  let rad = inf.slice(0, -2);
  if (/^[aoâ]/.test(fin)) {
    if (rad.endsWith('g')) rad += 'e'; //                          nous mangeons, je mangeais
    else if (rad.endsWith('c')) rad = `${rad.slice(0, -1)}ç`; //  nous commençons, je commençais
  }
  return rad + fin;
}
export const personneDe = (s) => s.p - 1 + (s.pl ? 3 : 0);
export const estElide = (sujet, forme) => sujet === 'je' && VOYELLE.test(forme);
/** Le pronom qui remplace un sujet : il, elle, ils, elles (ou le pronom lui-même). */
export const pronomDe = (s) => (s.nature === 'pronom' ? s.t : (FEMININS.has(s.base ?? s.t) ? 'elle' : 'il') + (s.pl ? 's' : ''));

/** « son livre » → « mon livre » avec je, « leur livre » avec ils… (aussi « le jour de son anniversaire »). */
export function accorderPossessif(texte, personne) {
  return texte.split(' ').map((m) => (POSSESSIFS[m] ? POSSESSIFS[m][personne] : m)).join(' ');
}

// --- Adjectifs : « le chat curieux », « un gros gâteau », « de petits lapins » -------------
const DETS = {
  le: ['m', false], un: ['m', false], mon: ['m', false], ton: ['m', false], son: ['m', false], du: ['m', false],
  la: ['f', false], une: ['f', false], ma: ['f', false], ta: ['f', false], sa: ['f', false],
  notre: [null, false], votre: [null, false], leur: [null, false],
  les: [null, true], des: [null, true], mes: [null, true], tes: [null, true], ses: [null, true], nos: [null, true], vos: [null, true], leurs: [null, true],
};
/** Ajoute un adjectif accordé à un groupe de deux mots (« le chat », « des pommes »), sinon null.
 *  sortes : les sortes de noms permises (pour ne jamais orner un animal complément). */
export function orner(texte, sortes) {
  const mots = texte.split(' ');
  if (mots.length !== 2 || !DETS[mots[0]]) return null;
  const [det, mot] = mots;
  const [gDet, pl] = DETS[det];
  const nom = NOMS_ADJ.find((x) => (pl ? x.pl : x.sg) === mot && (!sortes || sortes.includes(x.sorte)));
  if (!nom || (gDet && gDet !== nom.g)) return null;
  const voyelle = VOYELLE.test(mot) && !H_ASPIRE.includes(mot);
  const choix = ADJ.filter((x) => (x.pour.includes(nom.sorte) || nom.plus.includes(x.m)) && (!x.avant || pl || nom.g === 'f' || !voyelle || x.mv)
    && !(det === 'du' && x.sorte === 'taille')); // pas « du fromage minuscule »
  if (!choix.length) return null;
  const x = pick(choix);
  let forme = nom.g === 'f' ? (pl ? x.fp : x.f) : (pl ? x.mp : x.m);
  if (!x.avant) return `${det} ${mot} ${forme}`;
  if (!pl && nom.g === 'm' && voyelle) forme = x.mv;
  return `${det === 'des' ? 'de' : det} ${forme} ${mot}`;
}
/** Le même sujet, avec un adjectif (null si ce sujet n'en prend pas). */
function sujetOrne(s) {
  const t = s.nature === 'gn' && orner(s.t);
  return t ? { ...s, t, base: s.t, orne: true } : null;
}

/** Ce complément peut-il aller en tête de phrase ? (tous les « quand », certains « où ») */
export const peutEtreEnTete = (c, inf) => c.q === 'quand' || (c.q === 'ou' && OU_EN_TETE.includes(inf));

/** Les compléments de la phrase vont-ils avec ce temps ? (pas « Demain, il jouait ») */
export function vaAvecLeTemps(complements, inf, temps) {
  const ks = complements.map((c) => c.k);
  if (ks.some((k) => TEMPS_INTERDITS[temps].includes(k))) return false;
  if (temps === 'imparfait' && PONCTUELS.includes(inf) && !ks.some((k) => HABITUDES.includes(k))) return false;
  return true;
}
const vontEnsemble = (cs) => !INCOMPATIBLES.some(([a, b]) => cs.some((c) => c.k === a) && cs.some((c) => c.k === b));

// --- Compléments possibles pour un verbe et un sujet -------------------------------
/** Ce sujet peut-il faire ce verbe ? */
export const peutFaire = (sujet, inf) => (ANIMAUX[sujet.type] ? ANIMAUX[sujet.type].verbes.includes(inf) : !ANIMAUX_SEULEMENT.includes(inf))
  && !sujet.pasVerbes?.includes(inf)
  && (!sujet.metier || ACTIONS_DE_TOUS.includes(inf) || inf in sujet.metier); // le coiffeur n'arrose pas les courgettes

export function possibles(verbe, sujet, temps, { sansHierDemain = false, sansQuoi = false } = {}) {
  const animal = ANIMAUX[sujet.type];
  let quoi = verbe.quoi || [];
  let qui = animal ? [] : verbe.qui || [];
  let ou = verbe.ou || [];
  let comment = verbe.comment || [];
  if (animal) {
    quoi = animal.quoi?.[verbe.inf] || (verbe.inf === 'boire' ? ["de l'eau"] : []); // ce que cet animal mange, aime, creuse…
    const permis = new Set([...ou, ...(animal.plus?.[verbe.inf] || []), ...(animal.libre?.includes(verbe.inf) ? animal.ou : [])]);
    ou = animal.ou.filter((k) => permis.has(k));
    comment = comment.filter((k) => !HUMAINS_SEULEMENT.includes(k));
  } else if (sujet.metier?.[verbe.inf]) {
    quoi = sujet.metier[verbe.inf]; // le boulanger cuit du pain, le facteur apporte une lettre
  }
  if (sujet.adulte) [quoi, qui] = [quoi, qui].map((l) => l.filter((t) => !ENFANTS_SEULEMENT.includes(t)));
  quoi = quoi.filter((t) => !sujet.t.includes(t));
  const noms = sujet.t.split(' ').map(sansS); //             pas « Mes amis invitent leurs amis »
  qui = qui.filter((t) => !noms.includes(sansS(t.split(' ').pop())));
  if (!sujet.pl) comment = comment.filter((k) => !PLURIEL_SEULEMENT.includes(k));
  if (sujet.pasOu) ou = ou.filter((k) => !sujet.pasOu.includes(k));
  let quand = (verbe.quand ?? Object.keys(QUAND)).filter((k) => !TEMPS_INTERDITS[temps].includes(k));
  if (sansHierDemain) quand = quand.filter((k) => !TEMPS_DE[k]);
  quand = quand.filter((k) => !QUAND_LIMITE[k] || QUAND_LIMITE[k].includes(verbe.inf));
  if (animal) quand = quand.filter((k) => !QUAND_HUMAINS.includes(k));
  if (sujet.pasQuand) quand = quand.filter((k) => !sujet.pasQuand.includes(k));
  return {
    // quoi ou qui : une seule place dans la phrase, juste après le verbe
    quoi: sansQuoi ? [] : [...quoi.map((t) => ({ q: 'quoi', k: t, base: t })), ...qui.map((t) => ({ q: 'qui', k: t, base: t }))],
    ou: ou.map((k) => ({ q: 'ou', k, base: OU[k] })),
    comment: comment.map((k) => ({ q: 'comment', k, base: COMMENT[k] })),
    quand: quand.map((k) => ({ q: 'quand', k, base: QUAND[k] })),
  };
}

const sansS = (m) => m.replace(/s$/, '');
// Jamais d'adjectif sur un animal ou une personne complément (« qui ? » ou « quoi ? » : on hésite).
const SORTES_QUOI = ['nourriture', 'objet', 'habit', 'oeuvre', 'plante'];
/** Parfois, un adjectif sur le complément « quoi » : « Léo mange une pomme croquante. » */
function orneQuoi(cs, part) {
  const c = cs.find((x) => x.q === 'quoi');
  if (!c || !chance(part)) return;
  const t = orner(c.base, SORTES_QUOI);
  if (t) c.base = t;
}
const objet = (c) => c.q === 'quoi' || c.q === 'qui';

function choisirComplements(verbe, choix, n) {
  if (n === 0) return verbe.seul ? [] : null;
  const dispo = Object.keys(choix).filter((q) => choix[q].length);
  if (verbe.besoin && !dispo.includes(verbe.besoin)) return null;
  const questions = verbe.besoin ? [verbe.besoin, ...shuffle(dispo.filter((q) => q !== verbe.besoin))] : shuffle(dispo);
  if (questions.length < n) return null;
  const cs = questions.slice(0, n).map((q) => ({ ...pick(choix[q]) }));
  return vontEnsemble(cs) ? cs : null;
}

/** Au plus un complément en tête : « hier » ou « demain » toujours, sinon un complément déplaçable si tete. */
function placer(cs, infs, tete) {
  const hierDemain = cs.find((c) => TEMPS_DE[c.k]);
  if (hierDemain) { hierDemain.devant = true; return true; }
  if (!tete) return true;
  const mobiles = cs.filter((c) => infs.every((inf) => peutEtreEnTete(c, inf)));
  if (!mobiles.length) return false;
  pick(mobiles).devant = true;
  return true;
}

function tirerSujet({ longs = 0, nature, filtre }) {
  const n = nature || tirer(SUJET_POIDS);
  const long = n === 'gn' && chance(longs);
  // un groupe long : écrit à la main (« le petit chat noir ») ou bien un sujet et un adjectif
  const orne = long && chance(0.5);
  let banque = long && !orne ? SUJETS_LONGS : SUJETS.filter((s) => s.nature === n);
  if (orne) banque = banque.map(sujetOrne).filter(Boolean);
  let ok = filtre ? banque.filter(filtre) : banque;
  if (n === 'gn') { // beaucoup d'animaux dans la banque : on garde plus de personnes que d'animaux
    const animaux = ok.filter((s) => ANIMAUX[s.type]);
    if (animaux.length && animaux.length < ok.length) ok = chance(PART_ANIMAUX) ? animaux : ok.filter((s) => !ANIMAUX[s.type]);
  }
  return ok.length ? pick(ok) : null;
}

// --- Une phrase -------------------------------------------------------------------
/**
 * Fabrique une phrase.
 *   comps          nombre de compléments (0, 1 ou 2)
 *   temps          imposer un temps ; sinon, au hasard dès qu'il y a un complément
 *   tete           part des phrases avec un complément en tête
 *   longs          part des groupes nominaux longs (« le petit chat noir »)
 *   nature         imposer 'pronom', 'gn' ou 'prenom'
 *   sansQuoi       seulement des compléments où, quand, comment
 *   sansElision    pas de « j' »
 *   filtreSujet, filtreVerbe, accepte : pour ne garder que certaines phrases
 */
export function phrase(o = {}) {
  const { comps = 0, sansElision = true } = o;
  const t = o.temps ?? (comps > 0 ? tirer(TEMPS_POIDS) : 'present');
  const tete = comps > 0 && chance(o.tete ?? EN_TETE);
  for (let essai = 0; essai < 3000; essai++) {
    const sujet = tirerSujet({ longs: o.longs, nature: o.nature, filtre: o.filtreSujet });
    if (!sujet) continue;
    const verbe = pick(VERBES.filter((v) => peutFaire(sujet, v.inf) && (!o.filtreVerbe || o.filtreVerbe(v)) && !(o.sansQuoi && v.besoin === 'quoi')));
    if (!verbe) continue;
    if (sansElision && estElide(sujet.t, conjuguer(verbe.inf, t, personneDe(sujet)))) continue;
    const cs = choisirComplements(verbe, possibles(verbe, sujet, t, o), comps);
    if (!cs || (comps && !vaAvecLeTemps(cs, verbe.inf, t)) || !placer(cs, [verbe.inf], tete)) continue;
    if (o.longs) orneQuoi(cs, o.longs / 2);
    const p = assembler(sujet, verbe.inf, t, cs);
    if (!o.accepte || o.accepte(p)) return p;
  }
  throw new Error(`Pas de phrase possible : ${JSON.stringify(o)}`);
}

/** La même phrase à un autre temps, ou avec un autre sujet. */
export const refaire = (p, { temps = p.verbe.temps, sujet = p.sujet } = {}) => assembler(sujet, p.verbe.inf, temps, p.complements);

/** Les compléments placés après le verbe : adverbe court, quoi ou qui, où, « avec soin », quand. */
function apresLeVerbe(reste) {
  const de = (q, test = () => true) => reste.find((c) => c.q === q && test(c));
  return [de('comment', (c) => ADVERBES.has(c.k)), reste.find(objet), de('ou'), de('comment', (c) => !ADVERBES.has(c.k)), de('quand')].filter(Boolean);
}

export function assembler(sujet, inf, temps, cs) {
  const pers = personneDe(sujet);
  const forme = conjuguer(inf, temps, pers);
  const comps = cs.map((c) => ({ q: c.q, k: c.k, base: c.base, devant: !!c.devant, t: accorderPossessif(c.base, pers) }));
  const devant = comps.find((c) => c.devant);
  // r = rôle (S, V, C) ; colle = pas d'espace avant (élision « j'aime »)
  const parts = [];
  if (devant) parts.push({ t: devant.t, r: 'C', virgule: true, c: devant });
  const elision = estElide(sujet.t, forme);
  parts.push({ t: elision ? "j'" : sujet.t, r: 'S' });
  parts.push({ t: forme, r: 'V', colle: elision });
  for (const c of apresLeVerbe(comps.filter((x) => !x.devant))) parts.push({ t: c.t, r: 'C', c });
  return finir({ parts, sujet, verbe: { inf, temps, forme, pers }, complements: comps });
}

function finir(p) {
  p.parts[0].t = cap(p.parts[0].t);
  p.verbes ??= [p.verbe];
  p.temps = p.verbes[0].temps;
  p.texte = ecrire(p);
  p.marquage = ecrire(p, (x) => (x.r ? `[${x.r}:${x.t}]` : x.t));
  return p;
}

/**
 * Une phrase avec deux verbes.
 *   sujets: 1 → « Léo mange et boit. » ou « Léo rit puis il court. »
 *   sujets: 2 → « Léo chante et Lina danse. »
 */
export function phraseDouble({ comps = 0, sujets = 1, longs = 0, tete = EN_TETE, temps } = {}) {
  const t = temps ?? (comps ? tirer(TEMPS_POIDS) : 'present');
  const devant = comps > 0 && chance(tete);
  for (let essai = 0; essai < 3000; essai++) {
    const infs = pick(PAIRES);
    const [va, vb] = infs.map((inf) => VERBES.find((v) => v.inf === inf));
    const a = tirerSujet({ longs, filtre: (s) => peutFaire(s, infs[0]) });
    const puis = sujets === 1 && chance(0.4);
    const b = sujets === 1 ? a : tirerSujet({ nature: chance(0.5) ? 'gn' : 'prenom', longs, filtre: (s) => peutFaire(s, infs[1]) });
    if (!a || !b || !peutFaire(b, infs[1])) continue;
    if (sujets === 2 && ((a.base ?? a.t) === (b.base ?? b.t) || a.nature === 'pronom' || a.type !== b.type)) continue;
    const fa = conjuguer(infs[0], t, personneDe(a));
    const fb = conjuguer(infs[1], t, personneDe(b));
    if (estElide(a.t, fa) || estElide(a.t, fb)) continue;
    let cs = [];
    if (comps) {
      const pa = possibles(va, a, t, { sansQuoi: true });
      const pb = possibles(vb, b, t, { sansQuoi: true });
      const communs = ['ou', 'quand'].flatMap((q) => pa[q].filter((c) => pb[q].some((d) => d.k === c.k)));
      if (!communs.length) continue;
      cs = [{ ...pick(communs) }];
      if (!placer(cs, infs, devant)) continue;
    }
    const c = cs[0] && { ...cs[0], t: accorderPossessif(cs[0].base, personneDe(a)) };
    const parts = [];
    if (c?.devant) parts.push({ t: c.t, r: 'C', virgule: true, c });
    parts.push({ t: a.t, r: 'S' }, { t: fa, r: 'V' }, { t: puis ? 'puis' : 'et', r: null });
    if (sujets === 2) parts.push({ t: b.t, r: 'S' });
    else if (puis) parts.push({ t: pronomDe(a), r: 'S' });
    parts.push({ t: fb, r: 'V' });
    if (c && !c.devant) parts.push({ t: c.t, r: 'C', c });
    return finir({
      parts, sujet: a, sujet2: b, complements: c ? [c] : [],
      verbe: { inf: infs[0], temps: t, forme: fa, pers: personneDe(a) },
      verbes: [{ inf: infs[0], temps: t, forme: fa, pers: personneDe(a) }, { inf: infs[1], temps: t, forme: fb, pers: personneDe(b) }],
    });
  }
  throw new Error('Pas de phrase à deux verbes possible.');
}

/**
 * Deux verbes qui ont chacun leur complément, et souvent un moment au début :
 * « Ce matin, mon grand chien mange un os et boit de l'eau. »
 *   longs : part des sujets avec un adjectif ; moment : part des phrases avec « quand » en tête
 */
export function phraseDoubleComplete({ longs = 0.4, moment = 0.5, temps } = {}) {
  const t = temps ?? tirer(TEMPS_POIDS);
  const avecMoment = chance(moment);
  const puis = chance(0.35);
  const animal = chance(0.35);
  const nature = animal || chance(0.6) ? 'gn' : undefined;
  for (let essai = 0; essai < 5000; essai++) {
    const infs = pick(animal ? PAIRES_ANIMAUX : PAIRES_COMPLETES);
    const [va, vb] = infs.map((inf) => VERBES.find((v) => v.inf === inf));
    const sujet = tirerSujet({ longs, nature, filtre: (s) => !!ANIMAUX[s.type] === animal && infs.every((inf) => peutFaire(s, inf)) });
    if (!sujet) continue;
    const pers = personneDe(sujet);
    const formes = infs.map((inf) => conjuguer(inf, t, pers));
    if (formes.some((f) => estElide(sujet.t, f))) continue;
    const [pa, pb] = [va, vb].map((v) => possibles(v, sujet, t));
    const choisir = (p, v, pas = []) => { // « quoi » d'abord quand le verbe en a un
      const qs = ['quoi', 'comment', 'ou'].filter((q) => p[q].length && !pas.includes(q));
      const q = qs[0] === 'quoi' && (v.besoin === 'quoi' || chance(0.7)) ? 'quoi' : v.besoin === 'quoi' || !qs.length ? null : pick(qs);
      return q && { ...pick(p[q]) };
    };
    const a = choisir(pa, va);
    const b = a && choisir(pb, vb, a.q === 'ou' || a.q === 'comment' ? [a.q] : []); // pas deux lieux
    if (!b || a.k === b.k) continue;
    const cs = [a, b];
    if (avecMoment) {
      const communs = pa.quand.filter((c) => pb.quand.some((d) => d.k === c.k));
      if (!communs.length) continue;
      cs.push({ ...pick(communs), devant: true });
    }
    if (!vontEnsemble(cs) || !infs.every((inf) => vaAvecLeTemps(cs, inf, t))) continue;
    if (chance(longs / 2)) orneQuoi(cs, 1);
    const comps = cs.map((c) => ({ ...c, t: accorderPossessif(c.base, pers) }));
    const parts = [];
    if (comps[2]) parts.push({ t: comps[2].t, r: 'C', virgule: true, c: comps[2] });
    parts.push({ t: sujet.t, r: 'S' }, { t: formes[0], r: 'V' }, { t: comps[0].t, r: 'C', c: comps[0] }, { t: puis ? 'puis' : 'et', r: null });
    if (puis) parts.push({ t: pronomDe(sujet), r: 'S' });
    parts.push({ t: formes[1], r: 'V' }, { t: comps[1].t, r: 'C', c: comps[1] });
    return finir({ parts, sujet, complements: comps, verbes: infs.map((inf, i) => ({ inf, temps: t, forme: formes[i], pers })) });
  }
  throw new Error('Pas de phrase à deux verbes avec compléments possible.');
}

/** Écrit la phrase : ecrire(p) → texte ; ecrire(p, (x) => …) → marquage, cases à remplir… */
export function ecrire(p, rendu = (x) => x.t) {
  let s = '';
  p.parts.forEach((x, i) => {
    s += (i === 0 || x.colle ? '' : ' ') + rendu(x, i) + (x.virgule ? ',' : '');
  });
  return `${s}.`;
}

// --- Mots seuls (barrer, entourer) : jamais un mot à la fois nom et verbe ---------------
export const INFINITIFS_SEULS = [...VERBES.map((v) => v.inf).filter((inf) => !INFINITIFS_AMBIGUS.includes(inf)), ...INFINITIFS_EN_PLUS];
/** difficulté 1 : des noms ; 2 : + adjectifs ; 3 : + noms proches des verbes et adverbes. */
export function listeMots(difficulte = 1) {
  const verbes = shuffle(INFINITIFS_SEULS).slice(0, 3).map((t) => ({ t, n: 'verbe' }));
  const noms = shuffle(NOMS).map((t) => ({ t, n: 'nom' }));
  const adj = shuffle(ADJECTIFS).map((t) => ({ t, n: 'adjectif' }));
  const proches = shuffle(NOMS_PROCHES).map((t) => ({ t, n: 'nom' }));
  const adv = shuffle(['vite', 'doucement', 'lentement', 'tranquillement']).map((t) => ({ t, n: 'adverbe' }));
  const autres = difficulte === 1 ? noms.slice(0, 2) : difficulte === 2 ? [noms[0], noms[1], adj[0]] : [proches[0], adj[0], adv[0]];
  return shuffle([...verbes, ...autres]);
}
