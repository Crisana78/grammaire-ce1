// Les jeux. Chaque jeu reçoit une question (voir js/parcours.js) et l'api de l'écran :
//   api.consigne(texte)   la seule ligne de consigne
//   api.info(texte)       un petit message, sans essai compté
//   api.indice(texte)     un indice, après un essai raté
//   api.faute()           compte un essai raté
//   api.bouton(oui)       montre ou cache « Vérifier »
//   api.gagne(texte)      la question est réussie
//   api.montre(texte)     la réponse est montrée (troisième essai)
// et renvoie { el, outils, verifier(), debut() }.

import { h } from './dom.js';
import { Coloriage, phraseFixe, morceaux } from './phrase.js';
import { cap, lowerFirst, parse, textOf, norm } from './text.js';
import { jugerComplement, jugerConjugaison, jugerInfinitif, jugerPronom, jugerSujet } from './juger.js';
import { AU_TEMPS } from './parcours.js';
import { sonner } from './ui.js';

/** Les trois étapes : indice doux, indice fort, réponse montrée. */
function essais(api) {
  let n = 0;
  return {
    neuf() { n = 0; },
    rate({ indice, fort, zone, montrer }) {
      n++;
      api.faute();
      if (n === 1) api.indice(indice);
      else if (n === 2) { api.indice(fort); zone?.(); } else { n = 0; montrer(); }
    },
  };
}

// ---------------------------------------------------------------------------
// Les crayons

const CRAYONS = { V: 'Verbe', S: 'Sujet', C: 'Compléments', E: 'Gomme' };
export function crayons(cats, { choisir = null } = {}) {
  const boutons = new Map(cats.map((c) => [c, h(choisir ? 'button' : 'span', {
    class: `crayon crayon-${c}`, type: choisir ? 'button' : null, 'aria-label': `Crayon ${CRAYONS[c]}`, onclick: choisir ? () => choisir(c) : null,
  }, h('span', { class: 'crayon-nom' }, CRAYONS[c]))]));
  return {
    el: h('div', { class: 'crayons' }, [...boutons.values()]),
    etat(actif, finis = []) {
      for (const [c, b] of boutons) {
        b.classList.toggle('actif', c === actif);
        b.classList.toggle('fini', finis.includes(c));
        if (choisir) b.setAttribute('aria-pressed', String(c === actif));
        else if (c === actif) b.setAttribute('aria-current', 'step');
        else b.removeAttribute('aria-current');
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Colorier : les consignes et les indices selon l'erreur

const A_COLORIER = {
  V: (n) => (n > 1 ? `Colorie les ${n} verbes en rouge.` : 'Colorie le verbe en rouge.'),
  S: (n) => (n > 1 ? `Colorie les ${n} sujets en bleu.` : 'Colorie le sujet en bleu.'),
  C: (n) => (n > 1 ? `Colorie les ${n} compléments en jaune.` : 'Colorie le complément en jaune.'),
};
const FORT = {
  V: 'Change le temps dans ta tête : hier, demain. Le mot qui change est le verbe.',
  S: 'Pose la question avec le verbe : « Qui est-ce qui … ? ».',
  C: 'Pose les questions après le verbe : qui ? quoi ? où ? quand ? comment ?',
};

/** L'indice dépend du mot colorié par erreur : nom du sujet, complément, petit mot… */
function indiceColoriage(board, cat, r) {
  const mot = (i) => board.tokens[i].t;
  if (r.faux.length) {
    const i = r.faux[0];
    const role = board.role[i];
    const groupe = board.spans.find((s) => i >= s.start && i <= s.end);
    const g = groupe ? board.texte(groupe) : mot(i);
    if (cat === 'V') {
      if (role === 'S') return groupe.end > groupe.start ? `« ${g} », c'est qui fait l'action. Cherche ce que l'on fait.` : `« ${mot(i)} » dit qui. Cherche ce que l'on fait.`;
      if (role === 'C') return `« ${g} » donne une précision. Cherche ce que l'on fait.`;
      return `« ${mot(i)} » ne dit pas ce que l'on fait. Cherche le verbe.`;
    }
    if (cat === 'S') {
      if (role === 'V') return `« ${mot(i)} » est le verbe. Cherche qui fait l'action.`;
      if (role === 'C') return `« ${g} » est un complément. Cherche qui fait l'action.`;
    }
    if (cat === 'C' && role) return `« ${g} » est ${role === 'V' ? 'le verbe' : 'le sujet'}. Cherche qui, quoi, où, quand ou comment.`;
    return `« ${mot(i)} » n'en fait pas partie.`;
  }
  const manque = r.total - r.entiers;
  const i = r.oublies[0];
  const s = board.spans.find((x) => i >= x.start && i <= x.end);
  const entame = s.end > s.start && board.marques.slice(s.start, s.end + 1).includes(cat);
  if (entame) return 'Presque ! Il manque un mot dans le groupe.';
  const nom = { V: 'verbe', S: 'sujet', C: 'complément' }[cat];
  return `C'est juste ! Il reste ${manque} ${nom}${manque > 1 ? 's' : ''} à trouver.`;
}

const EXPLIQUE = {
  V: (t) => (t.length > 1 ? `Les verbes sont « ${t.join(' » et « ')} » : c'est ce que l'on fait.` : `Le verbe est « ${t[0]} » : c'est ce que l'on fait.`),
  S: (t) => (t.length > 1 ? `Les sujets sont « ${t.join(' » et « ')} ».` : `Le sujet est « ${t[0]} » : c'est qui fait l'action.`),
  C: (t) => (t.length > 1 ? `Les compléments sont « ${t.join(' » et « ')} ».` : `Le complément est « ${t[0]} ».`),
};

function jeuColorier(q, api) {
  const etapes = q.steps;
  let k = 0;
  let aide = false; // une étape a été montrée
  const ess = essais(api);
  const board = new Coloriage(q.s, { surTouche: (ev) => { if (ev === 'change') api.effacerIndice(); } });
  const pots = crayons(etapes);

  function etape() {
    board.crayon = etapes[k];
    pots.etat(etapes[k], etapes.slice(0, k));
    api.consigne(A_COLORIER[etapes[k]](board.nombre(etapes[k])));
    ess.neuf();
  }
  function suite(message) {
    board.fixer(etapes[k]);
    k++;
    if (k < etapes.length) {
      sonner('etape');
      etape();
      if (message) api.info(message);
      return;
    }
    board.crayon = null;
    pots.etat(null, etapes);
    if (aide) api.montre(message || 'Regarde bien la phrase coloriée.');
    else api.gagne();
  }
  return {
    el: board.el,
    outils: pots.el,
    debut: etape,
    verifier() {
      const cat = etapes[k];
      const r = board.verifier(cat);
      if (r.vide) return api.info('Touche un mot, ou glisse ton doigt dessus.');
      if (r.ok) return suite();
      board.secouer(r.faux);
      ess.rate({
        indice: indiceColoriage(board, cat, r),
        fort: FORT[cat],
        zone: () => board.montrerZone(r.oublies[0] ?? board.role.indexOf(cat)),
        montrer: () => { aide = true; suite(EXPLIQUE[cat](board.spans.filter((s) => s.cat === cat).map((s) => board.texte(s)))); },
      });
    },
  };
}

// ---------------------------------------------------------------------------
// Sujet pas à pas : le verbe, la question, le sujet

function jeuPas(q, api) {
  let phase = 'V';
  let aide = false;
  const ess = essais(api);
  const board = new Coloriage(q.s, { surTouche: (ev) => { if (ev === 'change') api.effacerIndice(); } });
  const pots = crayons(['V', 'S']);
  const outils = h('div', { class: 'outils-pile' }, pots.el);
  const sujet = board.texte(board.spans.find((s) => s.cat === 'S'));

  function passer(p) {
    phase = p;
    ess.neuf();
    if (p === 'V') {
      board.crayon = 'V';
      pots.etat('V');
      api.consigne('1. Colorie le verbe en rouge.');
    } else if (p === 'Q') {
      board.crayon = null;
      pots.etat(null, ['V']);
      api.consigne('2. Pose la question : touche la bulle.');
      api.bouton(false);
      outils.replaceChildren(h('button', { class: 'bulle-question', type: 'button', onclick: () => passer('S') }, `Qui est-ce qui ${q.qv} ?`));
    } else if (p === 'S') {
      sonner('etape');
      board.crayon = 'S';
      pots.etat('S', ['V']);
      outils.replaceChildren(pots.el);
      api.consigne(`3. Qui est-ce qui ${q.qv} ? Colorie la réponse en bleu.`);
      api.bouton(true);
    }
  }
  return {
    el: board.el,
    outils,
    debut: () => passer('V'),
    verifier() {
      const cat = phase;
      const r = board.verifier(cat);
      if (r.vide) return api.info('Touche un mot, ou glisse ton doigt dessus.');
      const avancer = (message) => {
        board.fixer(cat);
        if (cat === 'V') { passer('Q'); if (message) api.info(`${message} Pose la question : touche la bulle.`); return; }
        board.crayon = null;
        pots.etat(null, ['V', 'S']);
        if (aide) api.montre(message || `Le sujet est « ${sujet} ».`);
        else api.gagne(`Oui ! Le sujet est « ${sujet} ».`);
      };
      if (r.ok) return avancer();
      board.secouer(r.faux);
      ess.rate({
        indice: indiceColoriage(board, cat, r),
        fort: cat === 'V' ? FORT.V : `Réponds à la question : qui est-ce qui ${q.qv} ?`,
        zone: () => board.montrerZone(r.oublies[0] ?? board.role.indexOf(cat)),
        montrer: () => { aide = true; avancer(EXPLIQUE[cat]([cat === 'V' ? board.texte(board.spans.find((s) => s.cat === 'V')) : sujet])); },
      });
    },
  };
}

// ---------------------------------------------------------------------------
// Barrer les intrus, entourer les verbes

const NATURE = {
  nom: (m) => `« ${m} » est un nom : on peut dire « ${/^[aeiouyéèêâîôû]|^h(?!aricot|ibou|érisson|amster)/i.test(m) ? "l'" : 'le ou la '}${m} ».`,
  adjectif: (m) => `« ${m} » dit comment est une chose. Ce n'est pas ce que l'on fait.`,
  adverbe: (m) => `« ${m} » dit comment on fait. Ce n'est pas le verbe.`,
};

function jeuMots(q, api) {
  const barrer = q.mode === 'barrer';
  const bon = (m) => (m.n === 'verbe') !== barrer; // ce mot doit-il être touché ?
  const ess = essais(api);
  let fini = false;
  const mots = q.mots.map((m) => {
    const x = { ...m, pris: false };
    x.el = h('button', { class: 'mot', type: 'button', 'aria-pressed': 'false', onclick: () => { if (!fini) { prendre(x, !x.pris); api.effacerIndice(); } } }, m.t);
    return x;
  });
  const prendre = (x, oui) => {
    x.pris = oui;
    x.el.classList.toggle(barrer ? 'raye' : 'entoure', oui); // pas « barre » : c'est le haut de l'écran
    x.el.classList.remove('zone', 'non');
    x.el.setAttribute('aria-pressed', String(oui));
  };
  const terminer = () => {
    fini = true;
    mots.forEach((x) => { prendre(x, bon(x)); x.el.disabled = true; x.el.classList.toggle('verbe', x.n === 'verbe'); });
  };
  const verbes = q.mots.filter((m) => m.n === 'verbe').map((m) => m.t).join(', ');
  return {
    el: h('div', { class: 'mots' }, mots.map((x) => x.el)),
    outils: null,
    debut: () => api.consigne(barrer ? 'Barre les mots qui ne sont pas des verbes.' : 'Entoure les verbes.'),
    verifier() {
      if (!mots.some((x) => x.pris)) return api.info(`Touche un mot pour ${barrer ? 'le barrer' : "l'entourer"}.`);
      const faux = mots.filter((x) => x.pris && !bon(x));
      const oublies = mots.filter((x) => !x.pris && bon(x));
      if (!faux.length && !oublies.length) { terminer(); return api.gagne(); }
      faux.forEach((x) => { x.el.classList.remove('non'); void x.el.offsetWidth; x.el.classList.add('non'); });
      const x = faux[0];
      ess.rate({
        indice: !x ? `C'est juste ! Il reste ${oublies.length} mot${oublies.length > 1 ? 's' : ''} à ${barrer ? 'barrer' : 'entourer'}.`
          : x.n === 'verbe' ? `« ${x.t} » est un verbe : on peut dire « il faut ${x.t} ».` : NATURE[x.n](x.t),
        fort: 'Dis « il faut » devant chaque mot. Si ça va, c’est un verbe.',
        zone: () => [...faux, ...oublies].forEach((y) => y.el.classList.add('zone')),
        montrer: () => { terminer(); api.montre(`Les verbes sont : ${verbes}. On peut dire « il faut » devant.`); },
      });
    },
  };
}

// ---------------------------------------------------------------------------
// Choisir une réponse : pronom, question, moment

const LIBELLES = {
  ou: 'où ?', quand: 'quand ?', qui: 'qui ?', quoi: 'quoi ?', comment: 'comment ?', passe: 'Hier', present: 'Aujourd’hui', futur: 'Demain',
};
const morceau = (s, cat) => { const { tokens, spans } = parse(s); const x = spans.find((y) => y.cat === cat); return x ? textOf(tokens, x.start, x.end) : ''; };

function jeuChoix(q, api) {
  const ess = essais(api);
  const libelle = (o) => LIBELLES[o] || o;
  const el = h('div', { class: 'pile' }, phraseFixe(q.s));
  let fini = false;
  const boutons = q.options.map((o) => h('button', { class: 'choix', type: 'button', onclick: () => toucher(o) }, libelle(o)));
  const finir = () => {
    fini = true;
    boutons.forEach((b, i) => { b.disabled = true; b.classList.toggle('bon', q.options[i] === q.bon); });
    if (q.t === 'pronom') {
      const debut = /^\[S:/.test(q.s);
      el.append(phraseFixe(q.s.replace(/\[S:[^\]]+\]/, `[S:${debut ? cap(q.bon) : q.bon}]`), 'apparait'));
    }
  };
  function analyse(o) {
    if (q.t === 'pronom') return jugerPronom(q.bon, morceau(q.s, 'S'), o);
    if (q.t === 'question') {
      const c = lowerFirst(morceau(q.s, 'C'));
      const pas = { ou: 'ne dit pas un lieu', quand: 'ne dit pas un moment', comment: 'ne dit pas une manière de faire', qui: 'ne parle pas de quelqu’un', quoi: 'ne parle pas d’une chose' };
      const oui = { ou: 'dit un lieu', quand: 'dit un moment', comment: 'dit une manière de faire', qui: 'parle de quelqu’un', quoi: 'parle d’une chose' };
      return { indice: `« ${c} » ${pas[o]}.`, fort: `« ${c} » ${oui[q.bon]}.` };
    }
    const v = morceau(q.s, 'V');
    return { indice: `Essaie : « ${libelle(o)}, … ${v} ». Est-ce que ça va ?`, fort: `Regarde la fin du verbe : « ${v} ».` };
  }
  function toucher(o) {
    if (fini) return;
    if (o === q.bon) { finir(); return api.gagne(); }
    const b = boutons[q.options.indexOf(o)];
    b.classList.add('pale');
    const a = analyse(o);
    ess.rate({
      ...a,
      zone: () => el.querySelectorAll('.tk.debut, .tk.fin').forEach((x) => x.classList.add('zone')),
      montrer: () => {
        finir();
        const c = { pronom: `On remplace « ${morceau(q.s, 'S')} » par « ${q.bon} ».`, question: `${a.fort} La question est « ${libelle(q.bon)} ».`, temps: `« ${morceau(q.s, 'V')} » va avec « ${libelle(q.bon).toLowerCase()} ».` };
        api.montre(c[q.t]);
      },
    });
  }
  const consignes = { pronom: 'Quel mot peut remplacer le sujet bleu ?', question: 'À quelle question répond le groupe jaune ?', temps: 'Quand est-ce que ça se passe ?' };
  return { el, outils: h('div', { class: 'rangee' }, boutons), sansBouton: true, debut: () => api.consigne(consignes[q.t]), verifier() {} };
}

// ---------------------------------------------------------------------------
// Écrire au clavier

function champ(modele, valider) {
  const input = h('input', {
    type: 'text', class: 'champ', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': 'Ta réponse', maxlength: 60,
    style: `width:${Math.max(7, modele.length + 3)}ch`,
    onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); valider(); } },
  });
  return input;
}
/** Une ligne avec une case : « {jouer} ». */
function ligneACase(gabarit, input) {
  const [avant, apres] = gabarit.split(/\{[^}]*\}/);
  const ligne = h('div', { class: 'sent' });
  if (avant) ligne.append(...morceaux(avant));
  ligne.append(h('span', { class: 'unit' }, input, apres && /^[^\s]/.test(apres) ? morceaux(apres)[0] : null));
  const reste = apres && /^[^\s]/.test(apres) ? morceaux(apres).slice(1) : morceaux(apres || '');
  ligne.append(...reste);
  return h('div', { class: 'phrase' }, ligne);
}
const focaliser = (input) => { if (!matchMedia('(pointer: coarse)').matches) input.focus({ preventScroll: true }); };
const fermer = (input, texte, cls) => { input.value = texte; input.readOnly = true; input.blur(); input.classList.add(cls); };

function jeuSaisie(q, api) {
  const reponses = /\{([^}]*)\}/.exec(q.s)[1].split('|');
  const ess = essais(api);
  const input = champ(reponses[0], () => api.valider());
  const el = h('div', { class: 'pile' },
    q.emoji && h('div', { class: 'image', 'aria-hidden': 'true' }, q.emoji),
    q.haut && phraseFixe(q.haut, 'petite'),
    ligneACase(q.s, input));
  const consigne = {
    pronom: 'Écris il, elle, ils ou elles.',
    image: 'Regarde l’image et écris le sujet.',
    trou: 'Réponds à la question : écris le sujet.',
    conj: q.donne ? `Écris le verbe « ${q.donne} » ${AU_TEMPS[q.temps]}.` : `Écris le verbe ${AU_TEMPS[q.temps]}.`,
  }[q.t];
  const juger = (v) => {
    if (q.t === 'pronom') return jugerPronom(q.bon, morceau(q.haut, 'S'), v);
    if (q.t === 'conj') return jugerConjugaison(q, v);
    return jugerSujet({ ...q, reponses }, v);
  };
  return {
    el,
    outils: null,
    debut: () => { api.consigne(consigne); focaliser(input); },
    verifier() {
      if (!norm(input.value)) { input.focus(); return api.info('Écris ta réponse dans la case.'); }
      const r = juger(input.value);
      if (r.ok) { fermer(input, input.value.trim(), 'bon'); return api.gagne(); }
      ess.rate({
        ...r,
        zone: () => input.classList.add('zone'),
        montrer: () => {
          fermer(input, reponses[0], 'montre');
          api.montre(q.t === 'conj' ? `La réponse est « ${reponses[0]} ». ${r.fort}` : `La réponse est « ${reponses[0]} ».`);
        },
      });
    },
  };
}

/**
 * Première étape de deux jeux : trouver le verbe et le colorier en rouge.
 * Quand c'est fait (ou montré au troisième essai), appelle trouve(aide, message).
 */
function chercherVerbe(q, api, ess, trouve) {
  const board = new Coloriage(q.s, { surTouche: (ev) => { if (ev === 'change') api.effacerIndice(); } });
  const pots = crayons(['V']);
  const nb = board.nombre('V');
  const finir = (aide, message) => { board.fixer('V'); board.crayon = null; sonner('etape'); trouve(aide, message); };
  return {
    board,
    pots,
    debut() {
      board.crayon = 'V';
      pots.etat('V');
      api.consigne(`1. ${nb > 1 ? `Trouve les ${nb} verbes et colorie-les` : 'Trouve le verbe et colorie-le'} en rouge.`);
    },
    verifier() {
      const r = board.verifier('V');
      if (r.vide) return api.info('Touche un mot, ou glisse ton doigt dessus.');
      if (r.ok) return finir(false);
      board.secouer(r.faux);
      ess.rate({
        indice: indiceColoriage(board, 'V', r),
        fort: FORT.V,
        zone: () => board.montrerZone(r.oublies[0] ?? board.role.indexOf('V')),
        montrer: () => finir(true, EXPLIQUE.V(board.spans.filter((s) => s.cat === 'V').map((s) => board.texte(s)))),
      });
    },
  };
}

/** Trouver le verbe, puis dire s'il est au passé, au présent ou au futur. */
function jeuTemps(q, api) {
  const ess = essais(api);
  const noms = { passe: 'passé', present: 'présent', futur: 'futur' };
  const sens = { passe: 'c’est déjà fini', present: 'ça se passe maintenant', futur: 'ça va arriver plus tard' };
  const verbe = morceau(q.s, 'V');
  const moment = morceau(q.s, 'C');
  let aide = false;
  let fini = false;
  const boutons = Object.keys(noms).map((o) => h('button', { class: 'choix', type: 'button', onclick: () => toucher(o) }, noms[o]));
  const etape1 = chercherVerbe(q, api, ess, (aMontre, message) => {
    aide = aMontre;
    ess.neuf();
    api.bouton(false);
    outils.replaceChildren(h('div', { class: 'rangee' }, boutons));
    const suite = `2. « ${verbe} » : passé, présent ou futur ? Touche la bonne bulle.`;
    api.consigne(suite);
    if (message) api.info(`${message} Est-il au passé, au présent ou au futur ?`);
  });
  const outils = h('div', { class: 'outils-pile' }, etape1.pots.el);
  const finir = () => {
    fini = true;
    boutons.forEach((b, i) => { b.disabled = true; b.classList.toggle('bon', Object.keys(noms)[i] === q.bon); });
  };
  function toucher(o) {
    if (fini) return;
    const dit = `« ${verbe} » est au ${noms[q.bon]} : « ${lowerFirst(moment)} », ${sens[q.bon]}.`;
    if (o === q.bon) { finir(); return aide ? api.montre(dit) : api.gagne(`Oui ! « ${verbe} » est au ${noms[q.bon]}.`); }
    boutons[Object.keys(noms).indexOf(o)].classList.add('pale');
    ess.rate({
      indice: `Regarde le début de la phrase : « ${moment} ».`,
      fort: `« ${moment} » : est-ce déjà fini, maintenant, ou plus tard ?`,
      zone: () => etape1.board.montrerZone(0),
      montrer: () => { finir(); api.montre(dit); },
    });
  }
  return { el: etape1.board.el, outils, debut: etape1.debut, verifier: etape1.verifier };
}

/** Trouver le verbe, puis écrire son infinitif. */
function jeuInfinitif(q, api) {
  const { tokens, spans } = parse(q.s);
  const verbes = spans.filter((s) => s.cat === 'V').map((s) => textOf(tokens, s.start, s.end));
  const ess = essais(api);
  let k = 0;
  let aide = false;
  let input;
  let cherche = true; // d'abord trouver le verbe : il n'est pas encore rouge
  const etape1 = chercherVerbe(q, api, ess, (aMontre, message) => {
    cherche = false;
    aide = aMontre;
    etape1.pots.el.hidden = true;
    etape();
    if (message) api.info(`${message} Écris son infinitif.`);
  });
  const el = h('div', { class: 'pile' }, etape1.board.el);
  function etape() {
    input = champ(q.inf[k], () => api.valider());
    // seul le verbe du moment est rouge
    let i = -1;
    const s = q.s.replace(/\[([VSC]):([^\]]+)\]/g, (tout, cat, mot) => (cat === 'V' && ++i === k ? tout : mot));
    el.replaceChildren(phraseFixe(s), ligneACase(`Il faut {${q.inf[k]}}.`, input));
    api.consigne(verbes.length > 1 ? `2. Écris l'infinitif du verbe rouge (${k + 1} sur ${verbes.length}).` : "2. Écris l'infinitif du verbe rouge.");
    ess.neuf();
    focaliser(input);
  }
  function suite(message) {
    k++;
    if (k < verbes.length) { sonner('etape'); etape(); api.ajuster(); if (message) api.info(message); return; }
    if (aide) api.montre(message || 'Relis bien les infinitifs.');
    else api.gagne();
  }
  return {
    el,
    outils: etape1.pots.el,
    debut: etape1.debut,
    verifier() {
      if (cherche) return etape1.verifier();
      if (!norm(input.value)) { input.focus(); return api.info('Écris ta réponse dans la case.'); }
      const r = jugerInfinitif(q.inf[k], verbes[k], input.value);
      if (r.ok) { fermer(input, q.inf[k], 'bon'); return suite(); }
      ess.rate({
        ...r,
        zone: () => input.classList.add('zone'),
        montrer: () => { aide = true; fermer(input, q.inf[k], 'montre'); suite(`L'infinitif de « ${verbes[k]} » est « ${q.inf[k]} ».`); },
      });
    },
  };
}

function jeuComplement(q, api) {
  const ess = essais(api);
  const input = champ(q.ex.padEnd(14), () => api.valider());
  const question = LIBELLES[q.q];
  const el = h('div', { class: 'pile' }, ligneACase(q.s, input));
  const adulte = h('button', { class: 'choix adulte', type: 'button', hidden: true, onclick: () => { fermer(input, input.value.trim(), 'bon'); adulte.hidden = true; api.gagne('Merci ! On continue.'); } }, "L'adulte a vu");
  const finir = () => { adulte.hidden = true; };
  return {
    el,
    outils: adulte,
    debut: () => { api.consigne(`Écris un complément qui répond à : ${question}`); focaliser(input); },
    verifier() {
      adulte.hidden = true;
      if (norm(input.value).length < 2) { input.focus(); return api.info('Écris ta réponse dans la case.'); }
      const r = jugerComplement(q, input.value);
      if (r.ok) { fermer(input, input.value.trim(), 'bon'); finir(); return api.gagne(); }
      if (r.doute) { adulte.hidden = false; return api.info('Je ne suis pas sûr. Montre à l’adulte.'); }
      ess.rate({
        ...r,
        zone: () => input.classList.add('zone'),
        montrer: () => { finir(); fermer(input, q.ex, 'montre'); api.montre(`On peut écrire « ${q.ex} » : ça répond à « ${question} ».`); },
      });
    },
  };
}

// ---------------------------------------------------------------------------
// Déplacer un complément : le toucher, puis choisir sa place

function jeuBouge(q, api) {
  const groupes = q.c.map((s) => ({ mobile: s.includes('*'), prenom: s.includes('^'), t: s.replace(/[*^]/g, '') }));
  const ess = essais(api);
  let choisi = null;
  let fini = false;
  const forme = (g, premier) => (premier ? cap(g.t) : g.prenom ? g.t : lowerFirst(g.t));
  const el = h('div', { class: 'groupes' });
  const bDebut = h('button', { class: 'choix', type: 'button', onclick: () => deplacer(true) }, 'Au début');
  const bFin = h('button', { class: 'choix', type: 'button', onclick: () => deplacer(false) }, 'À la fin');

  function dessiner(ordre = groupes) {
    el.replaceChildren(...ordre.map((g, i) => h('span', { class: 'groupe-boite' },
      h('button', {
        class: 'groupe' + (g === choisi ? ' choisi' : '') + (fini && g.mobile ? ' complement' : ''), type: 'button', disabled: fini, 'aria-pressed': String(g === choisi),
        onclick: () => { choisi = g; api.effacerIndice(); api.consigne('Où veux-tu le mettre ?'); dessiner(ordre); },
      }, forme(g, i === 0)),
      i === 0 && g.mobile ? ',' : i === ordre.length - 1 ? '.' : null)));
    bDebut.disabled = bFin.disabled = !choisi || fini;
  }
  function deplacer(debut) {
    const reste = groupes.filter((g) => g !== choisi);
    if (groupes.indexOf(choisi) === (debut ? 0 : groupes.length - 1)) return api.info(`Il est déjà ${debut ? 'au début' : 'à la fin'}. Choisis l'autre place.`);
    if (choisi.mobile) {
      fini = true;
      dessiner(debut ? [choisi, ...reste] : [...reste, choisi]);
      return api.gagne('Bravo ! La phrase reste juste.');
    }
    const c = forme(choisi, false);
    const bon = groupes.find((g) => g.mobile);
    choisi = null;
    dessiner();
    ess.rate({
      indice: `« ${c} » ne peut pas bouger. Cherche le groupe qui dit où ou quand.`,
      fort: `Essaie avec le groupe « ${forme(bon, false)} ».`,
      zone: () => el.children[groupes.indexOf(bon)].firstChild.classList.add('zone'),
      montrer: () => {
        fini = true;
        const autres = groupes.filter((g) => g !== bon);
        dessiner(groupes[0] === bon ? [...autres, bon] : [bon, ...autres]);
        api.montre(`« ${forme(bon, false)} » peut changer de place : la phrase reste juste.`);
      },
    });
  }
  return { el, outils: h('div', { class: 'rangee' }, bDebut, bFin), sansBouton: true, debut: () => { api.consigne('Touche le complément qui peut bouger, puis choisis sa place.'); dessiner(); }, verifier() {} };
}

// ---------------------------------------------------------------------------
const JEUX = { mark: jeuColorier, pas: jeuPas, mots: jeuMots, choix: jeuChoix, saisie: jeuSaisie, inf: jeuInfinitif, temps: jeuTemps, comp: jeuComplement, bouge: jeuBouge };
export const creerJeu = (q, api) => JEUX[q.k](q, api);
