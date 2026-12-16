// Les chemins de niveaux : Verbe, Sujet, Compléments, Conjugaison.
//
// Les premiers niveaux sont écrits ici (PLANS). Après, les niveaux sont fabriqués sans fin
// (SUITE), avec une difficulté qui monte doucement. Un niveau donne toujours les mêmes
// questions : la graine du hasard est « chemin-numéro ».
//
// Notation des phrases : [V:mange] verbe, [S:Léo] sujet, [C:dans la cour] complément, [X:jupe] mot barré, [O:manger] mot entouré ;
// {jouer} case à remplir ({ils|elles} : plusieurs réponses) ; {?ou:dans la cour} réponse libre.

import { phrase, phraseDouble, phraseDoubleComplete, ecrire, refaire, listeMots, avecGraine, pick, chance, shuffle, conjuguer, personneDe, pronomDe, peutEtreEnTete, estElide } from './generateur.js';
import { SUJETS, IMAGES, TEMPS_DE, PONCTUELS, QUI_OU_QUOI, MOMENTS, AVEC_SEMAINE } from './lexique.js';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------------------------------------------------------------------
// Les types d'exercices : la mini-leçon (une règle, un exemple) et la fabrique de questions.
// regle : rappel de la leçon, montré dans la mini-leçon et l'aide « ? » (\n = retour à la ligne).
// audio : fichier lu par « Écouter » (voir README, « Les voix enregistrées ») ; sans audio, la voix Brindille lit le texte.
// faire(o, d) : o = réglages du niveau, d = difficulté ; lire(texte) : question écrite à la main.

const toutes = (p) => p.marquage;
const seulement = (r) => (x) => (x.r === r ? `[${r}:${x.t}]` : x.t);
/** Réglages de phrase pour une difficulté d (1, 2, 3…). */
function reglages(o, d) {
  return {
    comps: o.comps ?? (d < 3 ? 1 : d < 6 ? pick([1, 1, 2]) : pick([1, 2, 2])),
    longs: o.longs ?? Math.min(0.7, 0.1 * d),
    tete: o.tete ?? Math.min(0.6, 0.2 + 0.05 * d),
  };
}
const texte = (n, f) => Array.from({ length: n }, f);
/** Les phrases d'un petit texte, avec des verbes tous différents. */
function petitTexte(o, d) {
  const ps = [];
  const temps = d < 2 ? 'present' : pick(['present', 'imparfait', 'futur']); // un seul temps par texte
  for (const _ of texte(o.phrases ?? (d < 5 ? 2 : 3), () => 0)) {
    ps.push(phrase({ ...reglages({ ...o, comps: o.comps ?? pick([0, 1, 1]) }, d), temps, accepte: (p) => !ps.some((q) => q.verbe.inf === p.verbe.inf) }));
  }
  return ps;
}
/** « Qui est-ce qui est ? » ne se dit pas. */
const seDemande = (v) => !['être', 'avoir', 'aller'].includes(v.inf);
const infinitifs = (ps) => ps.flatMap((p) => p.verbes.map((v) => v.inf));

// Le sujet à écrire : « le chien », « un chien », « mon chien »…
const DETS = {
  m: ['le', 'un', 'ce', 'mon', 'ton', 'son', 'notre', 'votre', 'leur'],
  f: ['la', 'une', 'cette', 'ma', 'ta', 'sa', 'notre', 'votre', 'leur'],
  p: ['les', 'des', 'ces', 'mes', 'tes', 'ses', 'nos', 'vos', 'leurs'],
};
const PRONOMS = ['il', 'elle', 'ils', 'elles'];

// --- Compléments : les cinq questions, dans l'ordre de la leçon
export const QUESTIONS = ['ou', 'quand', 'qui', 'quoi', 'comment'];
/** Une phrase avec un complément qui répond à la question q (cible), pour que chaque question revienne aussi souvent. */
function phraseAvec(q, o, d, garde = () => true) {
  const r = reglages(o, d);
  if (r.comps === 1 && q !== 'ou' && q !== 'quand') r.tete = 0; // seuls où et quand vont au début
  const bon = (x) => x.r === 'C' && x.c.q === q && garde(x.c) && !(q === 'quoi' && QUI_OU_QUOI.test(x.c.k));
  const p = phrase({ ...r, accepte: (y) => y.parts.some(bon) });
  return { p, cible: pick(p.parts.filter(bon)) };
}
/** Trois questions au choix ; « qui ? » et « quoi ? » sont toujours proposées ensemble. */
function troisQuestions(bon) {
  const proche = { qui: 'quoi', quoi: 'qui' }[bon];
  const autres = shuffle(QUESTIONS.filter((q) => q !== bon && q !== proche));
  const prises = [bon, ...(proche ? [proche] : []), ...autres].slice(0, 3);
  return QUESTIONS.filter((q) => prises.includes(q));
}

// --- Passé, présent ou futur ? La phrase commence par un moment : « Hier, Léo jouait au parc. »
export const MOMENT_DE = { imparfait: 'passe', passeSimple: 'passe', present: 'present', futur: 'futur' };
/** Une phrase au temps voulu ; le moment qui va devant est choisi ici (hier, en ce moment, bientôt…). */
function phraseDatee(temps, o, d) {
  const p = phrase({
    ...reglages(o, d), comps: d < 2 ? pick([0, 1]) : d < 5 ? 1 : pick([1, 1, 2]), tete: 0, temps,
    filtreVerbe: (v) => (!v.quand || (v.quand.includes('hier') && v.quand.includes('demain'))) && (temps === 'futur' || !PONCTUELS.includes(v.inf)),
    accepte: (x) => x.complements.every((c) => c.q !== 'quand'),
  });
  const moments = MOMENTS[temps].filter((m) => !m.includes('semaine') || AVEC_SEMAINE.includes(p.verbe.inf));
  const [s, ...reste] = p.parts;
  return ecrire({ parts: [{ t: cap(pick(moments)), r: 'C', virgule: true }, { ...s, t: p.sujet.t }, ...reste] }, (x) => `[${x.r}:${x.t}]`);
}

// --- Conjugaison : 1er groupe, être et avoir
export const NOM_TEMPS = { present: 'présent', imparfait: 'imparfait', futur: 'futur', passeSimple: 'passé simple' };
export const AU_TEMPS = { present: 'au présent', imparfait: "à l'imparfait", futur: 'au futur', passeSimple: 'au passé simple' };
const REPERE = { present: "aujourd'hui", imparfait: 'hier', futur: 'demain', passeSimple: 'hier' };
export const verbeConjugable = (inf) => (/er$/.test(inf) && !['aller', 'crier', 'habiter'].includes(inf) && !PONCTUELS.includes(inf)) || inf === 'être' || inf === 'avoir';
/** Une phrase pour conjuguer : sans complément de temps (le repère « Hier, » est ajouté devant). */
const phraseConj = (temps, accepte = () => true) => phrase({
  comps: 1, temps, tete: 0, sansElision: false, nature: chance(0.6) ? 'pronom' : undefined,
  filtreVerbe: (v) => verbeConjugable(v.inf),
  filtreSujet: temps === 'passeSimple' ? (s) => s.p === 3 : undefined,
  accepte: (p) => p.complements.every((c) => c.q !== 'quand') && accepte(p),
});
/** « Hier, Léo jouait dans le jardin. » */
function avecRepere(p, temps, rendu) {
  const colle = estElide(p.sujet.t, p.verbe.forme);
  const [s, ...reste] = p.parts;
  return ecrire({ parts: [{ t: cap(REPERE[temps]), r: null, virgule: true }, { ...s, t: colle ? "j'" : p.sujet.t }, ...reste] }, rendu);
}
const trou = (x) => (x.r === 'V' ? `{${x.t}}` : x.t);
const infoConj = (p) => ({ inf: p.verbe.inf, temps: p.verbe.temps, pers: p.verbe.pers });

// Lecture suivie des mini-leçons du Verbe (voir js/lecture.js) : blocs regle et exemple.
const LU_TROUVER = [[0.00, 3.40, 'regle', 0, -1], [5.15, 6.69, 'exemple', 0, -1], [8.13, 9.51, 'np', 'exemple', [2], 0, 2], [10.11, 12.06, 'dit', 'exemple', 2]];
const LU_INTRUS = [[0.00, 2.55, 'regle', 0, 5], [2.87, 3.35, 'regle', 6, 6], [9.04, 9.74, 'exemple', 0, 0], [12.66, 13.39, 'exemple', 1, 1], [15.44, 16.80, 'dit', 'exemple', 1]];
const LU_INFINITIF = [[0.00, 3.56, 'regle', 0, 5], [6.94, 7.41, 'exemple', 0, 1], [9.18, 9.89, 'np', 'exemple', [1], 0, 1], [10.53, 11.66, 'dit', 'exemple', 1],
  [12.74, 14.76, 'regle', 6, 10], [15.90, 17.23, 'exemple', 2, 4], [19.35, 20.07, 'dit', 'exemple', 4]];
const LU_DEUX = [[0.35, 1.90, 'regle', 0, 5], [2.35, 4.21, 'regle', 6, -1], [6.93, 9.88, 'exemple', 0, -1], [10.42, 14.12, 'np', 'exemple', [5, 7], 2, 10], [15.07, 17.25, 'dit', 'exemple', 5, 7]];
const LU_TEMPS = [[5.78, 9.98, 'regle', 0, -1], [12.63, 14.44, 'exemple', 0, 4], [15.59, 17.40, 'dit', 'exemple', 2], [17.99, 21.15, 'dit', 'exemple', 0], [23.80, 25.18, 'exemple', 5, 5]];

// Lecture suivie des mini-leçons du Sujet (voix Ophélie ; Hugo pour le verbe dans LU_VERBE_SUJET).
const LU_PAS = [[0.00, 2.70, 'regle', 0, 7], [3.82, 5.30, 'regle', 8, -1], [7.50, 9.03, 'exemple', 0, -1], [9.64, 10.94, 'dit', 'exemple', 1],
  [13.22, 14.19, 'dit', 'exemple', 1], [14.77, 15.76, 'dit', 'exemple', 0]];
const LU_PRONOM = [[0.00, 1.31, 'regle', 0, 2], [1.97, 3.71, 'regle', 3, 4], [4.28, 4.65, 'regle', 5, 5], [5.19, 5.60, 'regle', 6, 6], [6.18, 7.77, 'regle', 7, 9],
  [8.22, 9.49, 'regle', 10, -1], [11.36, 12.42, 'exemple', 0, 1], [13.49, 14.82, 'dit', 'exemple', 0], [15.09, 16.88, 'dit', 'exemple', 2], [18.61, 19.52, 'exemple', 2, 3]];
const LU_VERBE_SUJET = [[0.00, 3.03, 'regle', 0, 5], [3.72, 6.97, 'regle', 6, -1], [8.68, 10.18, 'exemple', 0, -1], [11.40, 12.19, 'np', 'exemple', [2], 2, 2],
  [12.64, 14.27, 'dit', 'exemple', 2], [14.89, 15.83, 'dit', 'exemple', 2], [16.29, 17.04, 'dit', 'exemple', 0, 1]];
const LU_ECRIRE_SUJET = [[0.00, 1.57, 'regle', 0, 4], [2.37, 5.44, 'regle', 5, -1]];
const LU_DEUX_SUJETS = [[0.00, 1.77, 'regle', 0, 5], [2.10, 3.87, 'regle', 6, -1], [6.48, 8.55, 'exemple', 0, -1], [10.42, 10.97, 'dit', 'exemple', 1], [11.29, 11.89, 'dit', 'exemple', 4],
  [16.89, 17.92, 'dit', 'exemple', 1], [18.37, 18.73, 'dit', 'exemple', 0], [19.43, 20.50, 'dit', 'exemple', 4], [20.89, 21.33, 'dit', 'exemple', 3],
  [21.85, 23.10, 'dit', 'exemple', 1, 4], [23.10, 24.48, 'dit', 'exemple', 0, 3]];

export const TYPES = {
  // ------------------------------------------------------------------ Verbe
  trouver: {
    titre: 'Trouve le verbe',
    regle: 'Pour trouver le verbe, utilise « ne… pas ».',
    exemple: 'Le chat [V:mange] sa pâtée.',
    audio: 'audio/verbe/trouver-tous.mp3',
    lecture: LU_TROUVER,
    faire: (o, d) => ({ k: 'mark', steps: ['V'], s: toutes(phrase(reglages(o, d))) }),
    lire: (s) => ({ k: 'mark', steps: ['V'], s }),
  },
  tous: {
    titre: 'Trouve tous les verbes',
    regle: 'Pour trouver le verbe, utilise « ne… pas ».',
    exemple: 'Le chat [V:mange] sa pâtée.',
    audio: 'audio/verbe/trouver-tous.mp3',
    lecture: LU_TROUVER,
    faire: (o, d) => ({ k: 'mark', steps: ['V'], s: petitTexte(o, d).map(toutes).join(' ') }),
    lire: (s) => ({ k: 'mark', steps: ['V'], s }),
  },
  barrer: {
    titre: 'Barre les intrus',
    regle: "Pour trouver l'infinitif d'un verbe, utilise « il faut… ».",
    exemple: '[X:jupe] - [V:manger]',
    audio: 'audio/verbe/barrer-entourer.mp3',
    lecture: LU_INTRUS,
    faire: (o, d) => ({ k: 'mots', mode: 'barrer', mots: listeMots(o.mots ?? Math.min(3, 1 + Math.floor(d / 3))) }),
  },
  entourer: {
    titre: 'Entoure les verbes',
    regle: "Pour trouver l'infinitif d'un verbe, utilise « il faut… ».",
    exemple: 'jupe - [O:manger]',
    audio: 'audio/verbe/barrer-entourer.mp3',
    lecture: LU_INTRUS,
    faire: (o, d) => ({ k: 'mots', mode: 'entourer', mots: listeMots(o.mots ?? Math.min(3, 1 + Math.floor(d / 3))) }),
  },
  infinitif: {
    titre: "L'infinitif",
    regle: "Pour trouver le verbe, utilise « ne… pas ».\nPour trouver l'infinitif d'un verbe, utilise « il faut… ».",
    exemple: 'Ils [V:jouent]. Il faut [V:jouer].',
    audio: 'audio/verbe/infinitif.mp3',
    lecture: LU_INFINITIF,
    // l'enfant trouve d'abord le verbe : il n'est rouge qu'après
    faire: (o, d) => { const p = phrase(reglages(o, d)); return { k: 'inf', s: toutes(p), inf: infinitifs([p]) }; },
    lire: (t) => { const [s, inf] = t.split(' = '); return { k: 'inf', s, inf: inf.split(', ') }; },
  },
  deux: {
    titre: 'Deux verbes',
    regle: 'Une phrase peut avoir **deux verbes**. Utilise « ne… pas » pour les trouver.',
    exemple: 'Ce matin, le petit Léo [V:saute] et [V:joue] dans la cour.',
    audio: 'audio/verbe/deux.mp3',
    lecture: LU_DEUX,
    faire: (o, d) => ({ k: 'mark', steps: ['V'], s: toutes(phraseDoubleComplete({ longs: 0.5, moment: d < 2 ? 0.3 : 0.6 })) }),
    lire: (s) => ({ k: 'mark', steps: ['V'], s }),
  },
  passePresentFutur: {
    titre: 'Passé, présent, futur',
    regle: "Utilise les compléments : hier, aujourd'hui ou demain.",
    exemple: 'Hier, Léo [V:jouait] au parc. → passé',
    audio: 'audio/verbe/passe-present-futur.mp3',
    lecture: LU_TEMPS,
    faire: (o, d) => { const temps = pick(['imparfait', 'present', 'futur']); return { k: 'temps', s: phraseDatee(temps, o, d), bon: MOMENT_DE[temps] }; },
    lire: (t) => { const [s, bon] = t.split(' = '); return { k: 'temps', s, bon }; },
  },

  // ------------------------------------------------------------------ Sujet
  pas: {
    titre: 'Pas à pas',
    regle: 'Trouve le verbe, puis demande « **Qui est-ce qui** … ? ». La réponse est le sujet.',
    exemple: '[S:Anthony] [V:lance] une balle.',
    audio: 'audio/sujet/pas.mp3',
    lecture: LU_PAS,
    faire: (o, d) => { const p = phrase({ ...reglages(o, d), filtreVerbe: seDemande }); return { k: 'pas', s: toutes(p), qv: conjuguer(p.verbe.inf, p.temps, 2) }; },
    lire: (t) => { const [s, qv] = t.split(' = '); return { k: 'pas', s, qv }; },
  },
  pronomChoix: {
    titre: 'Choisis le pronom',
    regle: 'Les pronoms personnels **il, elle, nous, vous, ils** ou **elles**, peuvent remplacer un sujet.',
    exemple: '[S:Lina] danse. [S:Elle] danse.',
    audio: 'audio/sujet/pronom.mp3',
    lecture: LU_PRONOM,
    faire: (o, d) => { const p = phrase({ ...reglages(o, d), nature: chance(0.8) ? 'gn' : 'prenom' }); return { k: 'choix', t: 'pronom', s: ecrire(p, seulement('S')), options: PRONOMS, bon: pronomDe(p.sujet) }; },
    lire: (t) => { const [s, bon] = t.split(' = '); return { k: 'choix', t: 'pronom', s, options: PRONOMS, bon }; },
  },
  pronom: {
    titre: 'Écris le pronom',
    regle: 'Les pronoms personnels **il, elle, nous, vous, ils** ou **elles**, peuvent remplacer un sujet.',
    exemple: '[S:Lina] danse. [S:Elle] danse.',
    audio: 'audio/sujet/pronom.mp3',
    lecture: LU_PRONOM,
    faire: (o, d) => TYPES.pronom.lire((() => { const p = phrase({ ...reglages(o, d), nature: chance(0.8) ? 'gn' : 'prenom' }); return `${ecrire(p, seulement('S'))} = ${pronomDe(p.sujet)}`; })()),
    lire: (t) => { const [s, pr] = t.split(' = '); return { k: 'saisie', t: 'pronom', haut: s, s: s.replace(/\[S:[^\]]+\]/, (_, i) => `{${i === 0 ? cap(pr) : pr}}`), bon: pr }; },
  },
  verbeSujet: {
    titre: 'Le verbe, puis le sujet',
    regle: 'Pour trouver le verbe, utilise « ne… pas ».\nPour trouver le sujet, utilise « Qui est-ce qui… ? ».',
    exemple: '[S:Les enfants] [V:jouent] dans le jardin.',
    audio: 'audio/sujet/verbe-sujet.mp3',
    lecture: LU_VERBE_SUJET,
    faire: (o, d) => ({ k: 'mark', steps: ['V', 'S'], s: toutes(phrase(reglages(o, d))) }),
    lire: (s) => ({ k: 'mark', steps: ['V', 'S'], s }),
  },
  ecrireSujet: {
    titre: 'Écris le sujet',
    regle: 'Tu dois **écrire le sujet**. Pour t’aider, regarde l’image ou réponds à la question.',
    exemple: 'Qui est-ce qui [V:dort] ? [S:Le chat].',
    audio: 'audio/sujet/ecrire-sujet.mp3',
    lecture: LU_ECRIRE_SUJET,
    faire: (o, d) => {
      if (chance(0.5)) {
        const p = phrase({ ...reglages(o, d), longs: 0, filtreSujet: (s) => !!IMAGES[s.t] });
        const img = IMAGES[p.sujet.t];
        const reponses = (m) => [m, ...img.noms.flatMap((nom) => DETS[img.g].map((x) => `${x} ${nom}`))].join('|');
        return { k: 'saisie', t: 'image', emoji: img.e, noms: img.noms, s: ecrire(p, (x) => (x.r === 'S' ? `{${reponses(x.t)}}` : x.t)), bon: p.sujet.t };
      }
      const p = phrase({ ...reglages(o, d), nature: chance(0.8) ? 'gn' : 'prenom', filtreVerbe: seDemande });
      return { k: 'saisie', t: 'trou', haut: p.texte, s: `Qui est-ce qui [V:${conjuguer(p.verbe.inf, p.temps, 2)}] ? {${cap(p.sujet.t)}}.`, bon: p.sujet.t };
    },
  },
  deuxSujets: {
    titre: 'Deux verbes, deux sujets',
    regle: 'Dans une phrase avec plusieurs verbes, chaque verbe peut avoir **son sujet**.',
    exemple: '[S:Léo] [V:chante] et [S:Lina] [V:danse].',
    audio: 'audio/sujet/deux-sujets.mp3',
    lecture: LU_DEUX_SUJETS,
    faire: (o, d) => ({ k: 'mark', steps: ['V', 'S'], s: toutes(phraseDouble({ sujets: 2, comps: d < 4 ? 0 : 1, longs: Math.min(0.6, 0.1 * d) })) }),
  },

  // ------------------------------------------------------------------ Compléments
  // Les cinq questions de la leçon : où, quand, qui, quoi, comment.
  colorier: {
    titre: 'Colorie tout',
    regle: 'Le complément répond à **où, quand, qui, quoi** ou **comment**. Colorie-le en jaune.',
    exemple: '[S:Léo] [V:mange] [C:un fruit].',
    faire: (o, d) => ({ k: 'mark', steps: ['V', 'S', 'C'], s: toutes(phraseAvec(pick(QUESTIONS), o, d).p) }),
    lire: (s) => ({ k: 'mark', steps: ['V', 'S', 'C'], s }),
  },
  deplacer: {
    titre: 'Déplace le complément',
    regle: 'Le complément qui dit **où** ou **quand** va au début ou à la fin. La phrase reste juste.',
    exemple: '[C:Le soir], Léo joue. Léo joue [C:le soir].',
    faire: (o, d) => {
      const mobile = (p, x) => x.r === 'C' && peutEtreEnTete(x.c, p.verbe.inf);
      const p = phrase({
        ...reglages(o, d), sansHierDemain: true,
        accepte: (x) => {
          const n = x.parts.filter((y) => mobile(x, y)).length;
          return !x.complements.some((c) => c.q === 'comment') && n > 0 && !(x.parts[0].r === 'C' && n > 1);
        },
      });
      return { k: 'bouge', c: p.parts.map((x) => (mobile(p, x) ? '*' : '') + (x.r === 'S' && (p.sujet.nature === 'prenom') ? '^' : '') + x.t) };
    },
    lire: (t) => ({ k: 'bouge', c: t.split('|') }),
  },
  question: {
    titre: 'Quelle question ?',
    regle: 'Pose la question **après le verbe** : Léo mange **quoi ?** Léo invite **qui ?**',
    exemple: 'Léo mange [C:un fruit]. Quoi ?',
    faire: (o, d) => {
      const bon = pick(QUESTIONS);
      const { p, cible } = phraseAvec(bon, o, d);
      return { k: 'choix', t: 'question', s: ecrire(p, (x) => (x === cible ? `[C:${x.t}]` : x.t)), options: troisQuestions(bon), bon };
    },
    lire: (t) => { const [s, bon] = t.split(' = '); return { k: 'choix', t: 'question', s, options: troisQuestions(bon), bon }; },
  },
  complement: {
    titre: 'Écris un complément',
    regle: 'Réponds à la question. Regarde bien si la phrase est au **passé**, au **présent** ou au **futur**.',
    exemple: 'Demain, Léo jouera [C:dans la cour].',
    faire: (o, d) => {
      const { p, cible } = phraseAvec(pick(QUESTIONS), o, d, (c) => !TEMPS_DE[c.k]);
      return { k: 'comp', q: cible.c.q, temps: p.temps, forme: pronomEtForme(p), s: ecrire(p, (x) => (x === cible ? `{?${x.c.q}:${x.t}}` : x.t)), ex: cible.t };
    },
    lire: (t) => { const [s, temps, forme] = t.split(' = '); const m = /\{\?(\w+):([^}]+)\}/.exec(s); return { k: 'comp', q: m[1], ex: m[2], temps, forme, s }; },
  },

  // ------------------------------------------------------------------ Conjugaison
  reconnaitre: {
    titre: 'Quand ça se passe ?',
    regle: 'Le verbe dit **quand** : hier, il jouait. Aujourd’hui, il joue. Demain, il jouera.',
    exemple: 'Demain, Léo [V:jouera].',
    faire: (o) => {
      const temps = chance(0.5) ? o.temps : pick(['present', 'imparfait', 'futur'].filter((t) => t !== o.temps));
      const p = phraseConj(temps);
      return { k: 'choix', t: 'temps', s: ecrire(p, seulement('V')), options: ['passe', 'present', 'futur'], bon: MOMENT_DE[temps], ...infoConj(p) };
    },
  },
  motChange: {
    titre: 'Un seul mot change',
    regle: 'Quand on change le temps, seul **le verbe** change.',
    exemple: "Aujourd'hui, il [V:joue]. Demain, il [V:jouera].",
    faire: (o) => {
      const de = o.temps === 'present' ? pick(['imparfait', 'futur']) : 'present';
      const meme = (p) => { const r = refaire(p, { temps: o.temps }); return (o.temps !== 'passeSimple' || p.sujet.p === 3) && estElide(p.sujet.t, p.verbe.forme) === estElide(p.sujet.t, r.verbe.forme) && r.verbe.forme !== p.verbe.forme; };
      const p = phraseConj(de, meme);
      const r = refaire(p, { temps: o.temps });
      return { k: 'saisie', t: 'conj', haut: avecRepere(p, de, seulement('V')), s: avecRepere(r, o.temps, trou), bon: r.verbe.forme, ...infoConj(r) };
    },
  },
  conjuguer: {
    titre: 'Conjugue le verbe',
    regle: 'La **fin** du verbe change avec le sujet et avec le temps.',
    exemple: 'Je [V:joue], nous [V:jouons].',
    faire: (o) => { const p = phraseConj(o.temps); return { k: 'saisie', t: 'conj', donne: p.verbe.inf, s: avecRepere(p, o.temps, trou), bon: p.verbe.forme, ...infoConj(p) }; },
  },
  transposer: {
    titre: 'Le sujet change',
    regle: 'Quand le sujet change, **le verbe change** aussi. Le temps reste pareil.',
    exemple: '[S:Je] [V:joue]. [S:Nous] [V:jouons].',
    faire: (o) => {
      const p = phraseConj(o.temps, (x) => x.sujet.type === 'humain' && !x.complements.some((c) => c.k === 'ensemble') && !x.sujet.pasOu);
      const autres = SUJETS.filter((s) => s.nature === 'pronom' && personneDe(s) !== p.verbe.pers && (o.temps !== 'passeSimple' || s.p === 3));
      const r = refaire(p, { sujet: pick(autres) });
      return { k: 'saisie', t: 'conj', haut: ecrire(p, seulement('V')), s: ecrire(r, trou), bon: r.verbe.forme, ...infoConj(r) };
    },
  },
};
function pronomEtForme(p) {
  return `${pronomDe(p.sujet)} ${p.verbe.forme}`;
}

// ---------------------------------------------------------------------------
// Les niveaux écrits à la main.

const M = { melange: true };
const PLANS = {
  verbe: [
    { type: 'trouver', ecrits: ['[S:Léo] [V:joue].', '[S:Le chat] [V:dort].', '[S:Lina] [V:danse].', '[S:Les oiseaux] [V:chantent].', '[S:Nous] [V:marchons].', '[S:Le chien] [V:court].'] },
    { type: 'trouver', ecrits: ['[S:Tom] [V:mange].', '[S:Ma sœur] [V:rit].', '[S:Les filles] [V:sautent].', '[S:Tu] [V:parles].', '[S:Le cheval] [V:boit].', '[S:Mes amis] [V:nagent].'] },
    { type: 'tous', ecrits: ['[S:Léo] [V:chante]. [S:Lina] [V:danse].', '[S:Le chien] [V:court]. [S:Le chat] [V:dort].', '[S:Paul] [V:mange]. [S:Tom] [V:boit].', '[S:Les enfants] [V:jouent]. [S:Les oiseaux] [V:chantent].', '[S:Je] [V:saute]. [S:Tu] [V:danses]. [S:Il] [V:rit].', '[S:Les filles] [V:marchent]. [S:Les garçons] [V:courent]. [S:Léa] [V:nage].'] },
    { type: 'barrer', o: { mots: 1 } },
    { type: 'entourer', o: { mots: 2 } },
    { type: 'infinitif', ecrits: ['[S:Ils] [V:jouent]. = jouer', '[S:Le chat] [V:dort]. = dormir', '[S:Nous] [V:chantons]. = chanter', '[S:Lina] [V:danse]. = danser', '[S:Le cheval] [V:court]. = courir', '[S:Tu] [V:marches]. = marcher'] },
    M,
    { type: 'trouver', ecrits: ['[S:Léo] [V:mange] [C:un fruit].', '[S:Les enfants] [V:jouent] [C:dans la cour].', '[S:La vache] [V:dort] [C:dans le champ].', '[S:Ma mère] [V:prépare] [C:un gâteau].', '[S:Nous] [V:nagions] [C:à la piscine].', '[S:Le chien] [V:creusera] [C:un trou].'] },
    { type: 'trouver', ecrits: ['[S:La maîtresse] [V:raconte] [C:une histoire].', '[S:Les chats] [V:sautaient] [C:sur le toit].', '[S:Mon frère] [V:range] [C:sa chambre].', '[S:Vous] [V:marcherez] [C:dans la forêt].', '[S:Paul] [V:regarde] [C:les oiseaux].', '[S:Les élèves] [V:travaillent] [C:en silence].'] },
    { type: 'trouver', ecrits: ['[S:Les filles] [V:jouent] [C:dans le jardin] [C:le soir].', '[S:Léa] [V:mange] [C:un gâteau] [C:dans la cuisine].', '[S:Le loup] [V:marchait] [C:dans la forêt] [C:la nuit].', '[S:Mon père] [V:coupe] [C:du pain] [C:avec soin].', '[S:Tu] [V:porteras] [C:ton sac] [C:à l’école].', '[S:Les vaches] [V:mangent] [C:de l’herbe] [C:dans le champ].'] },
    { type: 'trouver', ecrits: ['[C:Hier], [S:le chat] [V:mangeait] [C:du poisson].', '[C:Le soir], [S:Tom] [V:lave] [C:la table].', '[C:Demain], [S:nous] [V:jouerons] [C:au parc].', '[C:Dans la classe], [S:les élèves] [V:comptent] [C:vite].', '[C:Le matin], [S:les oiseaux] [V:chantent] [C:dans l’arbre].', '[C:En été], [S:Inès] [V:nage] [C:dans la mer].'] },
    M,
    { type: 'deux', ecrits: ['[S:Léo] [V:mange] [C:une pomme] et [V:boit] [C:de l’eau].', '[S:Mon grand chien] [V:mange] [C:un os] et [V:boit] [C:de l’eau].', '[S:Les filles] [V:chantent] [C:une chanson] et [V:dansent] [C:ensemble].', '[S:Nous] [V:rangeons] [C:nos jeux] et [V:regardons] [C:un livre].', '[S:Le petit lapin blanc] [V:saute] [C:dans le jardin] et [V:mange] [C:une carotte].', '[S:Lina] [V:dessine] [C:un lion] puis [S:elle] [V:range] [C:sa chambre].'] },
    { type: 'deux', ecrits: ['[C:Ce matin], [S:le petit chat noir] [V:boit] [C:de l’eau] et [V:dort] [C:sous le lit].', '[S:Les enfants] [V:courent] [C:vite] et [V:sautent] [C:dans le sable].', '[C:Le soir], [S:Paul] [V:mange] [C:des légumes] et [V:écoute] [C:une histoire].', '[S:Ma grande sœur] [V:coupe] [C:un melon] puis [S:elle] [V:mange] [C:une banane].', '[C:Après l’école], [S:Tom] [V:termine] [C:ses devoirs] et [V:joue] [C:au parc].', '[C:Demain], [S:nous] [V:planterons] [C:des tomates] et [V:arroserons] [C:les fleurs].'] },
    { type: 'deux', ecrits: ['[C:Hier], [S:le grand cheval blanc] [V:mangeait] [C:de l’herbe] puis [S:il] [V:galopait] [C:dans le champ].', '[S:Les garçons] [V:lancent] [C:le ballon] et [V:courent] [C:vite].', '[C:Dimanche], [S:mon père] [V:préparera] [C:un gâteau] et [V:invitera] [C:la voisine].', '[S:Léa] [V:caresse] [C:la chèvre] et [V:brosse] [C:le cheval].', '[C:Tous les jours], [S:les petits oiseaux] [V:mangent] [C:du grain] et [V:chantent] [C:dans l’arbre].', '[C:Demain], [S:tu] [V:travailleras] [C:bien] puis [S:tu] [V:joueras] [C:dans la cour].'] },
    { type: 'passePresentFutur', ecrits: ['[C:Hier], [S:Léo] [V:jouait] [C:au parc]. = passe', '[C:Demain], [S:nous] [V:mangerons] [C:des fraises]. = futur', '[C:En ce moment], [S:les enfants] [V:dansent]. = present', '[C:La semaine dernière], [S:ma sœur] [V:nageait] [C:à la piscine]. = passe', '[C:Maintenant], [S:le lion] [V:dort] [C:dans la savane]. = present', '[C:Bientôt], [S:Tom] [V:visitera] [C:la ferme]. = futur'] },
    M,
  ],
  sujet: [
    { type: 'pas', ecrits: ['[S:Léo] [V:joue]. = joue', '[S:Le chat] [V:dort]. = dort', '[S:Les oiseaux] [V:chantent]. = chante', '[S:Lina] [V:danse]. = danse', '[S:Les enfants] [V:courent]. = court', '[S:Ma sœur] [V:rit]. = rit'] },
    { type: 'pas', ecrits: ['[S:Le chien] [V:mange] [C:dans la cuisine]. = mange', '[S:Mes amis] [V:jouent] [C:au parc]. = joue', '[S:La vache] [V:marche] [C:dans le champ]. = marche', '[S:Les élèves] [V:travaillent] [C:en silence]. = travaille', '[S:Paul] [V:nage] [C:à la piscine]. = nage', '[S:Les filles] [V:dansaient] [C:dans la cour]. = dansait'] },
    { type: 'pronomChoix', ecrits: ['[S:Léo] joue. = il', '[S:Lina] danse. = elle', '[S:Les garçons] courent. = ils', '[S:Les filles] chantent. = elles', '[S:Le chat] dort. = il', '[S:La vache] mange. = elle'] },
    { type: 'pronom', ecrits: ['[S:Mon frère] mange un fruit. = il', '[S:La maîtresse] raconte une histoire. = elle', '[S:Les chiens] courent dans la rue. = ils', '[S:Ma mère] prépare le repas. = elle', '[S:Les enfants] jouent au parc. = ils', '[S:Les filles] rient ensemble. = elles'] },
    { type: 'verbeSujet', ecrits: ['[S:Les enfants] [V:jouent] [C:dans le jardin].', '[S:Le loup] [V:marche] [C:dans la forêt].', '[S:Ma sœur] [V:dessine] [C:des fleurs].', '[S:Nous] [V:nageons] [C:à la piscine].', '[S:Les chats] [V:dorment] [C:sur le toit].', '[S:Tom] [V:range] [C:son sac].'] },
    { type: 'verbeSujet', ecrits: ['[S:Mes parents] [V:préparent] [C:le repas].', '[S:Tu] [V:chantes] [C:dans la classe].', '[S:La petite fille] [V:caresse] [C:le chat].', '[S:Les vaches] [V:mangeaient] [C:de l’herbe].', '[S:Mon oncle] [V:travaillera] [C:à la ferme].', '[S:Vous] [V:regardez] [C:le ciel].'] },
    { type: 'ecrireSujet', o: { comps: 1, tete: 0, longs: 0 } },
    M,
  ],
  complements: [
    { type: 'colorier', ecrits: ['[S:Léo] [V:joue] [C:dans la cour].', '[S:Lina] [V:mange] [C:un fruit].', '[S:Le chat] [V:dort] [C:sur le toit].', '[S:Tom] [V:invite] [C:ses amis].', '[S:Les élèves] [V:travaillent] [C:en silence].', '[S:Nous] [V:dansons] [C:le soir].'] },
    { type: 'colorier', ecrits: ['[C:Le matin], [S:les oiseaux] [V:chantent].', '[S:Mon père] [V:lave] [C:la voiture].', '[C:Dans la forêt], [S:le loup] [V:marche].', '[S:Les filles] [V:écoutaient] [C:la maîtresse].', '[C:Demain], [S:nous] [V:jouerons].', '[S:Le chien] [V:court] [C:dans le champ].'] },
    { type: 'deplacer', ecrits: ['^Léo|joue|*le soir', 'Les enfants|courent|*dans la cour', '*Le matin|les oiseaux|chantent', 'Le chat|dort|*la nuit', '*Dans le jardin|^Lina|danse', 'Nous|nageons|*en été'] },
    { type: 'question', ecrits: ['Léo joue [C:dans la cour]. = ou', 'Lina mange [C:un fruit]. = quoi', 'Tom invite [C:ses amis]. = qui', '[C:Demain], nous jouerons. = quand', 'Les élèves travaillent [C:en silence]. = comment', 'Ma mère prépare [C:le repas]. = quoi'] },
    { type: 'complement', ecrits: ['Les enfants jouent {?ou:dans la cour}. = present = ils jouent', 'Le chat dort {?ou:sur le toit}. = present = il dort', 'Lina mange {?quoi:un gâteau}. = present = elle mange', 'Paul dessine {?quoi:une étoile}. = present = il dessine', 'Léa invite {?qui:ses amis}. = present = elle invite', 'Tom marche {?comment:doucement}. = present = il marche'] },
    { type: 'complement', ecrits: ['Léo jouera au parc {?quand:demain}. = futur = il jouera', 'Les filles dansaient {?quand:hier}. = imparfait = elles dansaient', 'Le facteur rentrera {?quand:ce soir}. = futur = il rentrera', 'Nous travaillons à l’école {?quand:le matin}. = present = nous travaillons', 'Le loup marchait {?ou:dans la forêt}. = imparfait = il marchait', 'Tu nageras {?quand:bientôt}. = futur = tu nageras'] },
    { type: 'colorier', ecrits: ['[S:Léo] [V:mange] [C:un gâteau] [C:dans la cuisine].', '[S:Les filles] [V:dansent] [C:ensemble] [C:dans le jardin].', '[C:Dimanche], [S:nous] [V:inviterons] [C:nos amis].', '[S:Les élèves] [V:travaillent] [C:à l’école] [C:en silence].', '[C:Hier], [S:le cheval] [V:courait] [C:dans le champ].', '[S:Tu] [V:marcheras] [C:lentement] [C:dans la forêt].'] },
    { type: 'deplacer', ecrits: ['Les enfants|jouent|*dans la cour|*le matin', '^Tom|mange|un fruit|*le matin', 'Ma mère|prépare|le repas|*dans la cuisine', 'Mes cousins|arrivent|à la ferme|*ce soir', '^Léa|nage|*dans la mer|*en été', 'Les chats|sont|sur le toit|*la nuit'] },
    { type: 'complement', o: { comps: 2 } },
    M,
  ],
  conjugaison: ['present', 'imparfait', 'futur', 'passeSimple'].flatMap((temps) => [
    ...['reconnaitre', 'motChange', 'conjuguer', 'transposer'].map((type) => ({ type, o: { temps } })), M]),
};

// Après les niveaux écrits : les types s'enchaînent dans cet ordre.
const SUITE = {
  verbe: ['trouver', 'deux', 'infinitif', 'tous', 'entourer', 'passePresentFutur', 'trouver', 'barrer'],
  sujet: ['verbeSujet', 'deuxSujets', 'pronom', 'verbeSujet', 'ecrireSujet', 'pas', 'pronomChoix'],
  complements: ['colorier', 'complement', 'question', 'deplacer'],
  conjugaison: ['conjuguer', 'motChange', 'transposer', 'reconnaitre'],
};
const TOUS_TEMPS = ['present', 'imparfait', 'futur', 'passeSimple'];

export const CHEMINS = [
  { id: 'verbe', cat: 'V', nom: 'Verbe' },
  { id: 'sujet', cat: 'S', nom: 'Sujet' },
  { id: 'complements', cat: 'C', nom: 'Compléments' },
  { id: 'conjugaison', cat: 'J', nom: 'Conjugaison' },
];
export const PALIER = 10; //  niveaux par palier
export const SEUIL = 23; //   étoiles à gagner par palier (sur 30) pour passer au suivant

// ---------------------------------------------------------------------------
/** Description d'un niveau : { n, type, o, nb, melange, defi, d, ecrits }. */
export function niveau(chemin, n) {
  const plan = PLANS[chemin];
  const defi = n % 10 === 0 && (n > plan.length || !!plan[n - 1].melange); // l'épreuve longue
  if (n <= plan.length) {
    const p = plan[n - 1];
    return { n, d: 1, o: {}, ...p, defi, nb: defi ? 10 : p.nb ?? TYPES[p.type]?.nb ?? 6 };
  }
  const d = 2 + Math.floor((n - plan.length - 1) / 5);
  if (n % 5 === 0) return { n, melange: true, defi, d, o: {}, nb: defi ? 10 : 6 };
  const rang = n - plan.length - 1 - (Math.floor(n / 5) - Math.floor(plan.length / 5)); // sans compter les mélanges
  const suite = SUITE[chemin];
  const type = suite[rang % suite.length];
  return { n, type, d, defi, o: chemin === 'conjugaison' ? { temps: TOUS_TEMPS[(rang + Math.floor(rang / 4)) % 4] } : {}, nb: TYPES[type].nb ?? 6 };
}

/** Les types déjà vus avant ce niveau (avec leurs réglages), pour les épreuves Mélange. */
function dejaVus(chemin, n) {
  const vus = new Map();
  for (let i = Math.max(1, n - 30); i < n; i++) {
    const v = niveau(chemin, i);
    if (!v.melange) vus.set(v.type + (v.o.temps || ''), v);
  }
  return [...vus.values()];
}

const cle = (q) => JSON.stringify([q.k, q.s, q.mots, q.c]);

/**
 * Les questions d'un niveau, toujours les mêmes pour un même numéro.
 * Dans une épreuve Mélange, les questions « à revoir » de l'élève passent en premier.
 */
export function questions(chemin, n, aRevoir = []) {
  const v = niveau(chemin, n);
  return avecGraine(`${chemin}-${n}`, () => {
    if (v.ecrits) return v.ecrits.map((t) => ({ type: v.type, ...TYPES[v.type].lire(t) }));
    // (une question d'un ancien type d'exercice est oubliée)
    const liste = v.melange ? aRevoir.filter((q) => TYPES[q.type]).slice(0, Math.floor(v.nb / 2)) : [];
    const vues = new Set(liste.map(cle));
    const sources = v.melange ? shuffle(dejaVus(chemin, n)) : [v];
    for (let i = 0, essais = 0; liste.length < v.nb; i++) {
      const src = sources[i % sources.length];
      // les niveaux écrits restent faciles, même repris dans un mélange avancé
      const q = { type: src.type, ...TYPES[src.type].faire(v.melange && v.d > 1 ? { temps: src.o.temps } : src.ecrits && !src.o?.comps ? { comps: src.n < 8 && chemin === 'verbe' ? 0 : 1, ...src.o } : src.o, v.d) };
      if (vues.has(cle(q)) && essais++ < 200) continue;
      vues.add(cle(q));
      liste.push(q);
    }
    return liste;
  });
}

/** Nombre d'étoiles : 3 pour 0 ou 1 erreur sur 6, 2 jusqu'à la moitié, sinon 1. */
export const etoiles = (erreurs, nb) => (erreurs <= Math.max(1, Math.round(nb / 6)) ? 3 : erreurs <= nb / 2 ? 2 : 1);
/** Combien d'erreurs de moins pour avoir une étoile de plus ? */
export function manque(erreurs, nb) {
  const e = etoiles(erreurs, nb);
  if (e === 3) return 0;
  let x = erreurs;
  while (etoiles(x, nb) === e) x--;
  return erreurs - x;
}
