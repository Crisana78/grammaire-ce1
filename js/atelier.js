// L'Atelier : construire ou écrire une phrase (premier écran), puis la colorier (second écran).
// Pas d'étoiles, pas de correction.

import { h } from './dom.js';
import { SUJETS, VERBES, TEMPS_DE, INCOMPATIBLES } from './lexique.js';
import { assembler, possibles, peutFaire, conjuguer, personneDe, estElide, shuffle } from './generateur.js';
import { Coloriage, phraseFixe } from './phrase.js';
import { crayons } from './jeux.js';
import { store } from './store.js';
import { sonner } from './ui.js';

// Verbes qui vont bien tout seuls, ou avec un lieu : pas de « quoi ? » à chercher ici.
const BANQUE = VERBES.filter((v) => v.seul || v.besoin === 'ou');
const NB = 6; // propositions montrées à la fois
const verbeDe = (inf) => BANQUE.find((v) => v.inf === inf);

// La phrase en cours : elle reste là tant que l'application est ouverte.
const etat = { onglet: 'S', sujet: null, verbe: null, comps: [], tirage: {} };

const temps = () => (etat.comps.some((c) => c.k === 'hier') ? 'imparfait' : etat.comps.some((c) => c.k === 'demain') ? 'futur' : 'present');

function complementsPossibles() {
  const v = verbeDe(etat.verbe);
  const s = SUJETS.find((x) => x.t === etat.sujet);
  if (!v || !s) return [];
  // « hier » et « demain » changent le temps du verbe : on les propose avec le présent
  const hd = ['hier', 'demain'].flatMap((k) => possibles(v, s, TEMPS_DE[k], { sansQuoi: true }).quand.filter((c) => c.k === k));
  const p = possibles(v, s, temps(), { sansQuoi: true, sansHierDemain: true });
  return [...p.ou, ...p.comment, ...p.quand, ...hd];
}
/** « aller », « entrer »… demandent un lieu : on le propose d'abord. */
const manqueLieu = () => verbeDe(etat.verbe)?.besoin === 'ou' && !etat.comps.some((c) => c.q === 'ou');
const compatibles = (c) => !etat.comps.some((x) => x.q === c.q || INCOMPATIBLES.some(([a, b]) => (a === x.k && b === c.k) || (b === x.k && a === c.k)));

/** Les propositions de l'onglet ouvert (mélangées une fois, puis stables). */
function propositions() {
  const { onglet } = etat;
  let liste;
  if (onglet === 'S') liste = SUJETS.filter((s) => !etat.verbe || peutFaire(s, etat.verbe)).map((s) => ({ cle: s.t, t: s.t }));
  else if (onglet === 'V') {
    const s = SUJETS.find((x) => x.t === etat.sujet);
    liste = BANQUE.filter((v) => !s || peutFaire(s, v.inf)).map((v) => {
      const f = s ? conjuguer(v.inf, temps(), personneDe(s)) : v.inf;
      return { cle: v.inf, t: s && estElide(s.t, f) ? `j'${f}` : f };
    });
  } else liste = complementsPossibles().filter((c) => etat.comps.some((x) => x.k === c.k) || (etat.comps.length < 2 && compatibles(c) && (!manqueLieu() || c.q === 'ou'))).map((c) => ({ cle: c.k, t: c.base, c }));
  const contexte = onglet === 'C' ? `C|${etat.sujet}|${etat.verbe}` : onglet;
  const ordre = (etat.tirage[contexte] ||= new Map());
  for (const x of shuffle(liste)) if (!ordre.has(x.cle)) ordre.set(x.cle, ordre.size);
  return { liste: liste.sort((a, b) => ordre.get(a.cle) - ordre.get(b.cle)), contexte };
}

function phraseEnCours() {
  const s = SUJETS.find((x) => x.t === etat.sujet);
  if (!s || !etat.verbe) return null;
  const cs = etat.comps.map((c) => ({ ...c, devant: !!TEMPS_DE[c.k] }));
  return assembler(s, etat.verbe, temps(), cs);
}

function nettoyer() { // un nouveau sujet ou un nouveau verbe : on garde les compléments qui vont encore
  if (!etat.sujet || !etat.verbe) { etat.comps = []; return; }
  const avant = etat.comps;
  etat.comps = [];
  const ok = complementsPossibles().map((c) => c.k);
  etat.comps = avant.filter((c) => ok.includes(c.k));
}

const ONGLETS = [['S', 'Sujet'], ['V', 'Verbe'], ['C', 'Compléments'], ['E', 'Écrire']];
const propre = (s) => s.replace(/[[\]{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90);

/**
 * Premier écran : construire sa phrase. aller(texte, marquage) ouvre le coloriage.
 * { ecrire: false } : sans l'onglet « Écrire » (phrase du jour de la Cabane).
 */
export function construireAtelier(aller, { ecrire = true } = {}) {
  if (!ecrire && etat.onglet === 'E') etat.onglet = 'S';
  const zone = h('div', { class: 'chantier' });
  const bac = h('div', { class: 'bac' });
  const onglets = h('div', { class: 'onglets', role: 'tablist' });
  const bouton = h('button', { class: 'bouton', type: 'button', onclick: partir }, 'Colorier');
  const input = h('input', { type: 'text', class: 'champ long', placeholder: 'Écris ta phrase', maxlength: 90, autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': 'Ta phrase', oninput: majBouton, onkeydown: (e) => { if (e.key === 'Enter') partir(); } });
  let page = 0;

  function manque() {
    if (etat.onglet === 'E') return propre(input.value).split(' ').length >= 2 ? '' : 'Écris ta phrase.';
    if (!etat.sujet) return 'Choisis un sujet.';
    if (!etat.verbe) return 'Choisis un verbe.';
    if (manqueLieu()) return 'Ajoute un complément qui dit où.';
    return '';
  }
  function majBouton() { bouton.disabled = !!manque(); }
  function partir() {
    if (manque()) return;
    if (etat.onglet === 'E') aller(propre(input.value), null);
    else aller(phraseEnCours().texte, phraseEnCours().marquage);
  }

  function dessiner() {
    const p = phraseEnCours();
    const s = etat.sujet;
    onglets.replaceChildren(...ONGLETS.filter(([c]) => ecrire || c !== 'E').map(([c, nom]) => h('button', {
      class: `onglet theme-${c === 'E' ? 'A' : c}`, type: 'button', role: 'tab', 'aria-selected': String(etat.onglet === c),
      onclick: () => { etat.onglet = c; page = 0; dessiner(); if (c === 'E') input.focus(); },
    }, nom)));
    if (etat.onglet === 'E') {
      zone.replaceChildren(input);
      bac.replaceChildren();
      majBouton();
      return;
    }
    const conseil = manque();
    zone.replaceChildren(
      p ? phraseFixe(p.marquage) : h('div', { class: 'phrase fixe' }, h('div', { class: 'sent' }, s || etat.verbe ? phraseFixe(s ? `[S:${s[0].toUpperCase()}${s.slice(1)}] …` : `… [V:${etat.verbe}]`) : '…')),
      h('p', { class: 'conseil' }, conseil || 'Ta phrase est prête !'));
    const { liste } = propositions();
    const pages = Math.max(1, Math.ceil(liste.length / NB));
    page %= pages;
    const choisi = (x) => (etat.onglet === 'S' ? etat.sujet === x.cle : etat.onglet === 'V' ? etat.verbe === x.cle : etat.comps.some((c) => c.k === x.cle));
    bac.replaceChildren(
      ...(liste.length ? liste.slice(page * NB, page * NB + NB).map((x) => h('button', {
        class: `carton theme-${etat.onglet}`, type: 'button', 'aria-pressed': String(choisi(x)), onclick: () => prendre(x),
      }, x.t)) : [h('p', { class: 'conseil' }, 'Choisis d’abord un sujet et un verbe.')]),
      pages > 1 ? h('button', { class: 'carton autres', type: 'button', onclick: () => { page++; dessiner(); } }, 'D’autres mots') : '');
    majBouton();
  }

  function prendre(x) {
    const deja = etat.onglet === 'S' ? etat.sujet === x.cle : etat.onglet === 'V' ? etat.verbe === x.cle : etat.comps.some((c) => c.k === x.cle);
    if (etat.onglet === 'S') { etat.sujet = deja ? null : x.cle; nettoyer(); } else if (etat.onglet === 'V') { etat.verbe = deja ? null : x.cle; nettoyer(); } else etat.comps = deja ? etat.comps.filter((c) => c.k !== x.cle) : [...etat.comps, x.c];
    sonner('etape');
    dessiner();
  }
  dessiner();
  return { zone, bac, onglets, bouton };
}

/** Second écran : colorier librement. */
export function colorierAtelier() {
  const src = store.atelier?.src || 'Léo joue dans la cour.';
  const board = new Coloriage(src, { marques: store.atelier?.marques, surTouche: () => { store.atelier = { src, marques: board.marques }; } });
  const pots = crayons(['V', 'S', 'C', 'E'], { choisir: (c) => { board.crayon = c; pots.etat(c); } });
  board.crayon = 'V';
  pots.etat('V');
  return { el: board.el, outils: pots.el };
}
