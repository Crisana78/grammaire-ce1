// Grammaire CE1 — les écrans. On passe de l'un à l'autre, rien ne défile :
//   #/                  « Qui joue ? » à l'ouverture, puis l'accueil
//   #/verbe             leçon du chemin
//   #/verbe/chemin      carte des niveaux (seul le chemin glisse, dans son cadre)
//   #/verbe/7/lecon     mini-leçon
//   #/verbe/7           jeu, puis fin de niveau
//   #/cabane …          la Cabane (voir cabane.js) ; #/atelier, #/atelier/colorier restent ouverts

import { h, rich } from './dom.js';
import { store } from './store.js';
import { CHEMINS, TYPES, PALIER, niveau, questions, etoiles, manque } from './parcours.js';
import { creerJeu } from './jeux.js';
import { phraseFixe } from './phrase.js';
import { mascot, setMood, sonner, rangEtoiles, boutonIcone, icone, openOverlay, confetti, bravo } from './ui.js';
import { voiceButton, stopVoice, warmVoice, withTitle } from './voice.js';
import { lectureSuivie } from './lecture.js';
import { construireAtelier, colorierAtelier } from './atelier.js';
import { ouvrirReglages } from './reglages.js';
import { COURS } from './cours.js';
import { routeCabane, infoCabane, tutoriel, bourse, montrerAnnonces, MINI, COCHE } from './cabane.js';
import * as T from './tresor.js';
import { noterJour, tenue, cabaneDe } from './tresor.js';
import { dessinPerso, persoVivant } from './persos.js';
import { decor, nuage, bordDuChemin } from './decor.js';

const app = document.getElementById('app');
document.body.prepend(decor());
// « il faut… » reste sur une seule ligne : espaces insécables entre les guillemets.
const nbsp = (s) => String(s).replace(/«[^»\n]{1,16}»/g, (m) => m.replace(/ /g, '\u00a0')).replace(/\s+([?!:;»→])/g, ' $1').replace(/«\s+/g, '« ').replace(/\s+…/g, ' …');

/** L'étoile dorée du jeu, suivie d'un nombre (« 12 étoiles » pour la voix). */
const etoile = () => h('span', { class: 'etoile oui', 'aria-hidden': 'true' }, '★');
const nbEtoiles = (n) => [etoile(), ` ${n}`];

// ---------------------------------------------------------------------------
// Navigation

const aller = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };

// Ce qu'un écran doit arrêter en partant (le personnage qui marche…).
let quitterEcran = null;
const quitter = (f) => { quitterEcran = f; };

function route() {
  stopVoice();
  quitterEcran?.();
  quitterEcran = null;
  document.querySelectorAll('.overlay').forEach((o) => o.remove());
  const [, id, num, suite] = location.hash.split('/');
  if (id === 'atelier') return num === 'colorier' ? ecranColorier() : ecranAtelier();
  if (id) store.choisir(store.actif); // ouvert directement sur un écran : on garde l'élève d'avant
  if (id === 'cabane') return routeCabane({ montrer, aller, quitter }, num, suite);
  const chemin = CHEMINS.find((c) => c.id === id);
  if (!chemin) return store.choisi ? ecranAccueil() : ecranQuiJoue();
  if (!num) return ecranCours(chemin);
  const n = Number(num);
  if (!Number.isInteger(n) || n < 1 || !store.ouvert(chemin.id, n)) return ecranCarte(chemin);
  const v = niveau(chemin.id, n);
  if (v.type && (suite === 'lecon' || !store.leconVue(v.type))) return ecranLecon(chemin, v);
  return ecranJeu(chemin, v);
}
window.addEventListener('hashchange', route);

/** Affiche un écran : il prend toute la fenêtre, jamais plus. */
function montrer(titre, cls, ...contenu) {
  document.title = `${titre} – Grammaire CE1`;
  document.body.dataset.theme = /theme-(\w)/.exec(cls)?.[1] || ''; // le décor prend la couleur du chemin
  app.replaceChildren(h('div', { class: `ecran ${cls}` }, contenu));
  scrollTo(0, 0);
  ajuster();
}

/** Réduit la taille des textes d'une zone jusqu'à ce que tout tienne. */
function ajuster() {
  for (const z of app.querySelectorAll('[data-ajuste]')) {
    let t = Number(z.dataset.ajuste);
    z.style.fontSize = `${t}px`;
    while (t > 18 && (z.scrollHeight > z.clientHeight + 1 || z.scrollWidth > z.clientWidth + 1)) z.style.fontSize = `${--t}px`;
  }
}

// La hauteur utile : sur l'iPad, le clavier en cache une partie.
function mesurer() {
  const vv = window.visualViewport;
  const hauteur = Math.round(vv ? vv.height * vv.scale : innerHeight);
  document.documentElement.style.setProperty('--h', `${hauteur}px`);
  document.documentElement.classList.toggle('bas', hauteur < 560);
  scrollTo(0, 0);
  ajuster();
}
addEventListener('resize', mesurer);
window.visualViewport?.addEventListener('resize', mesurer);
// Quand on tourne l'iPad, la bonne taille arrive parfois un peu après : on remesure.
if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(mesurer)).observe(document.body);

// ---------------------------------------------------------------------------
// Accueil : une boîte de crayons, un par chemin

function boutonSon() {
  const maj = () => {
    const oui = store.reglages.son;
    b.replaceChildren(icone(oui ? 'son' : 'muet'));
    b.setAttribute('aria-label', oui ? 'Couper le son' : 'Mettre le son');
  };
  const b = boutonIcone('son', 'Son', () => { store.regler('son', !store.reglages.son); maj(); sonner('ok'); });
  maj();
  return b;
}

// « Qui joue ? » : quatre bulles, une par élève. L'animal suffit pour se reconnaître.
function ecranQuiJoue() {
  const bulle = (p) => h('button', {
    class: `profil theme-${p.theme}`, type: 'button',
    'aria-label': `${p.nom}, ${p.etoiles} étoile${p.etoiles > 1 ? 's' : ''}`,
    onclick: () => { store.choisir(p.numero); sonner('ok'); route(); },
  }, h('span', { class: 'profil-animal', 'aria-hidden': 'true' }, persoDe(p)), h('span', { class: 'profil-nom' }, p.nom), h('span', { class: 'profil-etoiles' }, nbEtoiles(p.etoiles)));
  montrer('Qui joue ?', 'quijoue',
    h('header', { class: 'barre' }, h('span', { class: 'rond-vide' }), h('span'), ouvrirReglages.bouton(() => aller('#/'))),
    h('div', { class: 'titre-jeu' }, h('h1', null, 'Qui joue ?')),
    h('nav', { class: 'profils', 'aria-label': 'Choisis ton nom' }, store.listeProfils().map(bulle)));
}

/** La bulle du joueur, en haut à gauche : son personnage et son prénom (toucher = changer d'élève). */
function boutonProfil() {
  const p = store.profil;
  return h('button', { class: `joueur theme-${p.theme}`, type: 'button', 'aria-label': `Changer d’élève (c’est ${p.nom})`, onclick: () => { store.changer(); aller('#/'); } },
    h('span', { class: 'rond profil-rond' }, persoDe(p)), h('span', { class: 'joueur-nom' }, p.nom));
}

/** Le personnage d'un profil, habillé comme dans sa cabane. */
export const persoDe = (p) => dessinPerso(p.avatar, tenue(p.avatar, cabaneDe(p.numero)), { vue: 'tete' });

/** Le personnage du joueur, à la place de l'ancienne mascotte (humeur : 'happy' | 'joy' | 'think'). */
function compagnon(humeur = 'happy', cls = '') {
  const el = h('span', { class: `mascot compagnon ${cls}`.trim(), 'aria-hidden': 'true' });
  humeurDe(el, humeur);
  return el;
}
function humeurDe(el, humeur) {
  if (el.dataset.mood === humeur) return;
  el.dataset.mood = humeur;
  const p = store.profil;
  el.replaceChildren(dessinPerso(p.avatar, tenue(p.avatar, cabaneDe(p.numero)), { vue: 'tete', mood: humeur === 'joy' ? 'g' : 'n' }));
}

/** Le bouton « Phrase du jour », en haut à droite de l'accueil. */
function boutonPhrase() {
  const faite = T.phraseFaiteAujourdhui();
  return h('button', { class: `bouton phrase-jour ${faite ? 'clair' : 'vert'}`, type: 'button', 'aria-label': faite ? 'Ma phrase du jour, déjà écrite' : 'Phrase du jour : 10 billes', onclick: () => aller('#/cabane/phrase') },
    faite ? 'Ma phrase ✓' : ['Phrase du jour ', h('span', { class: 'gain-mini' }, '+10 ', h('span', { class: 'bille', 'aria-hidden': 'true' }))]);
}

/** Le tableau de bord : le titre, le personnage, les coffres du jour et son souhait. */
const TOUS_DEBLOQUES = 'Tu as débloqué tous tes coffres pour aujourd’hui\u00a0! Tu peux continuer à t’entraîner.';
function tableauDeBord() {
  const p = store.profil;
  const n = T.coffresAOuvrir();
  const tous = T.tousDebloques();
  const debloques = T.debloquesAujourdhui();
  const avant = T.etoilesAvantCoffre();
  const fait = T.ETOILES_PAR_COFFRE - avant;
  const perso = h('div', { class: 'bord-perso' });
  const ctl = persoVivant(perso, p.avatar, T.tenue(), { mood: n || tous ? 'g' : 'n' });
  ctl?.play?.('wave');
  quitter(() => ctl?.destroy?.());
  const L = store.limite;
  const sh = T.souhait(), chSouhait = CHEMINS.find((c) => c.id === sh.chemin);
  return h('aside', { class: 'bord' },
    h('h1', { class: 'bord-titre', 'aria-label': 'Grammaire CE1' }, 'Grammaire', h('small', null, 'CE1')),
    perso,
    // les 3 coffres du jour sont débloqués : le personnage le dit (les étoiles ne se gardent pas pour demain)
    tous ? h('p', { class: 'bord-coffre bord-bulle', role: 'status' }, TOUS_DEBLOQUES)
      : h('div', { class: 'bord-coffre' },
        h('div', { class: 'jauge-texte' }, h('span', null, 'Prochain coffre'), h('b', null, `${fait} / ${T.ETOILES_PAR_COFFRE} `, etoile())),
        h('div', { class: 'jauge', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': T.ETOILES_PAR_COFFRE, 'aria-valuenow': fait, 'aria-label': 'Étoiles gagnées aujourd’hui pour le prochain coffre' },
          h('span', { style: `width:${(fait / T.ETOILES_PAR_COFFRE) * 100}%` }))),
    n || !tous ? h('button', { class: 'bouton rose bord-bouton', type: 'button', disabled: !n, onclick: () => aller('#/cabane/coffres') },
      n ? ['Ouvrir mes coffres', h('span', { class: 'pastille' }, n)] : `Encore ${avant} étoile${avant > 1 ? 's' : ''}`) : '',
    h('div', { class: 'bord-jour' },
      // coffres du jour : coche verte = débloqué aujourd'hui ; bulle vide = pas encore
      h('span', { class: 'bord-ligne' }, 'Coffres du jour ', h('span', { class: 'points-jour', role: 'img', 'aria-label': `${debloques} débloqué${debloques > 1 ? 's' : ''} sur ${T.COFFRES_PAR_JOUR}` },
        Array.from({ length: T.COFFRES_PAR_JOUR }, (_, i) => h('span', { class: `point-jour ${i < debloques ? 'fait' : ''}`, html: i < debloques ? COCHE : '' })))),
      // le souhait du personnage : le chemin le moins joué ; +10 billes au premier niveau réussi
      h('button', { class: 'bord-ligne souhait', type: 'button', onclick: () => aller(`#/${sh.chemin}/chemin`),
        'aria-label': sh.fait ? `Souhait de ${p.nom} réalisé : ${chSouhait.nom}` : `Souhait de ${p.nom} : un niveau de ${chSouhait.nom}, 10 billes` },
      'Mon souhait ', h('span', { class: `mini-chemin theme-${chSouhait.cat}` }, chSouhait.nom),
      sh.fait ? h('span', { class: 'point-jour fait', html: COCHE }) : h('span', { class: 'gain-mini' }, `+${T.BILLES_SOUHAIT} `, h('span', { class: 'bille', 'aria-hidden': 'true' }))),
      L ? h('span', { class: 'bord-ligne niveaux-jour' }, 'Nouveaux niveaux ', h('span', { class: 'mini-chemins' }, CHEMINS.map((c) => h('span', { class: `mini-chemin theme-${c.cat}`, 'aria-label': `${c.nom} : ${store.nouveauxDuJour(c.id)} sur ${L}` }, `${Math.min(store.nouveauxDuJour(c.id), L)}/${L}`)))) : ''));
}

function ecranAccueil() {
  T.recolter(); // une porte franchie : 1 bille d'or (annoncée ci-dessous)
  const crayon = (cat, nom, hash, info, dit) => h('button', { class: `menu theme-${cat}`, type: 'button', 'aria-label': dit, onclick: () => aller(hash) },
    h('span', { class: 'menu-nom' }, nom), h('span', { class: 'menu-info' }, info));
  const info = infoCabane();
  montrer('Accueil', 'accueil',
    h('header', { class: 'barre' },
      h('span', { class: 'rangee-rond' }, boutonSon(), boutonProfil()),
      h('span', { class: 'rangee-rond' }, boutonPhrase(), bourse(), ouvrirReglages.bouton(() => aller('#/')))),
    h('div', { class: 'accueil-corps' },
      h('nav', { class: 'menus', 'aria-label': 'Choisis un chemin' },
        CHEMINS.map((c) => crayon(c.cat, c.nom, `#/${c.id}`, nbEtoiles(store.total(c.id)), `${c.nom}, ${store.total(c.id)} étoiles`)),
        crayon('A', 'La Cabane', '#/cabane', info, `La Cabane${info ? `, ${info}` : ''}`)),
      tableauDeBord()));
  if (!T.cabane().tuto) tutoriel({ aller, redessiner: () => { if (!location.hash.startsWith('#/cabane')) route(); } });
  else if (store.message !== 'nouveau') montrerAnnonces();
  else {
    openOverlay((fermer) => h('div', { class: 'fenetre', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Le jeu a changé' },
      h('h2', null, 'Le jeu a changé !'),
      h('p', null, 'Il y a maintenant des chemins de niveaux. Les étoiles repartent à zéro.'),
      h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: fermer }, 'D’accord')), { onClose: () => { store.message = null; } });
  }
}

// ---------------------------------------------------------------------------
// Leçon du chemin, puis « Jouer » ouvre la carte des niveaux

function ecranCours(chemin) {
  const L = COURS[chemin.id];
  // les blocs que la lecture suivie connaît : p1, p2… (points), ex1, ex2… (exemples), astuce
  const points = L.points.map((p) => h('li', null, rich(nbsp(p))));
  const exemples = L.exemples.map((e) => phraseFixe(e));
  const astuce = h('span', null, rich(nbsp(L.astuce)));
  const suivre = L.lecture && (() => lectureSuivie({
    ...Object.fromEntries(points.map((li, i) => [`p${i + 1}`, li])),
    ...Object.fromEntries(exemples.map((e, i) => [`ex${i + 1}`, e])),
    astuce,
  }, L.lecture));
  montrer(L.titre, `cours theme-${chemin.cat}`,
    h('header', { class: 'barre' }, boutonIcone('retour', "Retour à l'accueil", () => aller('#/')), h('span'), h('span')),
    h('main', { class: 'carte-lecon', 'data-ajuste': 27 },
      h('div', { class: 'lecon-tete' },
        compagnon('happy', 'petite'),
        h('h1', null, h('span', { class: 'souligne' }, L.titre)),
        voiceButton(() => withTitle(L.titre, [...L.points, `Exemple : ${L.exemples.join(' ')}`, L.astuce]), undefined, L.audio, suivre)),
      h('ul', { class: 'lecon-points' }, points),
      h('div', { class: 'lecon-bas' },
        h('div', { class: 'exemple' }, exemples),
        h('p', { class: 'astuce' }, h('span', { 'aria-hidden': 'true' }, '💡'), astuce))),
    h('footer', { class: 'pied' }, h('button', { class: 'bouton vert geant', type: 'button', onclick: () => aller(`#/${chemin.id}/chemin`) }, 'Jouer !')));
}

// ---------------------------------------------------------------------------
// Carte : le chemin est un trait de crayon, les niveaux sont des bonbons posés dessus

const PAS = 112; //  distance entre deux niveaux
const PORTE = 120; // place de la porte entre deux paliers
const dernierVu = {}; // où était la mascotte, pour la faire avancer

function ecranCarte(chemin) {
  const id = chemin.id;
  const finis = store.finis(id);
  const courant = store.courant(id);
  const pos = courant || finis; // palier fermé : la mascotte attend au dernier niveau
  const palier = Math.floor((pos - 1) / PALIER);
  const total = (palier + 1) * PALIER;
  const L = Math.min(innerWidth - 32, 700);
  const x = (n) => L / 2 + Math.sin((n - 1) * 0.95) * (L / 2 - 90);
  const bas = (n) => 90 + (n - 1) * PAS + Math.floor((n - 1) / PALIER) * PORTE;
  const H = bas(total) + PORTE + 60;
  const y = (n) => H - bas(n);

  const trait = (de, a) => {
    let d = `M ${x(de)} ${y(de)}`;
    for (let n = de; n < a; n++) {
      const m = (y(n) + y(n + 1)) / 2;
      d += ` C ${x(n)} ${m}, ${x(n + 1)} ${m}, ${x(n + 1)} ${y(n + 1)}`;
    }
    return d;
  };
  const bulle = (n) => {
    const e = store.etoiles(id, n);
    const ouvert = store.ouvert(id, n);
    const v = niveau(id, n);
    return h('button', {
      class: 'niveau' + (n === courant ? ' courant' : '') + (e ? ' fini' : '') + (ouvert ? '' : ' ferme') + (v.defi ? ' defi' : v.melange ? ' melange' : ''),
      type: 'button', style: `left:${x(n)}px;top:${y(n)}px`, disabled: !ouvert,
      'aria-label': `Niveau ${n}${v.defi ? ', grande épreuve' : v.melange ? ', mélange' : ''}${e ? `, ${e} étoile${e > 1 ? 's' : ''}` : ouvert ? '' : ', fermé'}`,
      onclick: () => aller(`#/${id}/${n}`),
    }, h('span', { class: 'niveau-num' }, n), e ? rangEtoiles(e) : null,
      !ouvert && n === finis + 1 && store.limiteAtteinte(id) ? h('span', { class: 'demain' }, 'Demain') : null);
  };
  const portes = [];
  for (let p = 1; p <= palier + 1; p++) {
    const reste = store.manquePalier(id, p);
    portes.push(h('div', { class: 'porte' + (reste ? '' : ' ouverte'), style: `top:${(y(p * PALIER) + (p <= palier ? y(p * PALIER + 1) : y(p * PALIER) - PAS - PORTE)) / 2}px` },
      nuage('seuil'), h('span', { class: 'porte-texte' }, reste ? [icone('cadenas'), `Encore ${reste} `, etoile()] : `Palier ${p + 1}`)));
  }
  const bonhomme = h('div', { class: 'bonhomme' }, persoDe(store.profil));
  const poser = (n) => { bonhomme.style.left = `${x(n) + (x(n) > L / 2 ? -84 : 84)}px`; bonhomme.style.top = `${y(n)}px`; };
  const avant = dernierVu[id] && dernierVu[id] <= total ? dernierVu[id] : pos;
  poser(avant);
  dernierVu[id] = pos;

  // Le côté libre du chemin est décoré.
  const bords = [];
  let dernier = 0;
  for (let n = 1; n <= total; n++) {
    const cote = Math.sin((n - 1) * 0.95);
    if (Math.abs(cote) < 0.5 || n - dernier < 2) continue;
    dernier = n;
    bords.push(bordDuChemin(bords.length, cote > 0 ? 10 : L - 130, y(n) - 40));
  }

  const route = h('div', { class: 'chemin', style: `width:${L}px;height:${H}px` },
    h('div', { class: 'traits', 'aria-hidden': 'true', html: `<svg width="${L}" height="${H}" fill="none" stroke-linecap="round"><path class="trait ombre" d="${trait(1, total)}"/><path class="trait bordure" d="${trait(1, total)}"/><path class="trait" d="${trait(1, total)}"/>${pos > 1 ? `<path class="trait fait" d="${trait(1, pos)}"/>` : ''}<path class="trait pointille" d="${trait(1, total)}"/></svg>` }),
    Array.from({ length: total }, (_, i) => bulle(i + 1)), portes, bonhomme);
  route.prepend(...bords);
  const cadre = h('div', { class: 'cadre', tabindex: -1 }, route);

  // Palier fermé : on propose de rejouer le niveau qui a le moins d'étoiles.
  let jouer = courant;
  if (!jouer) for (let n = 1; n <= finis; n++) if (!jouer || store.etoiles(id, n) < store.etoiles(id, jouer)) jouer = n;

  // Assez de nouveaux niveaux aujourd'hui sur ce chemin : on peut rejouer, la suite attend demain.
  const aDemain = store.limiteAtteinte(id) ? h('p', { class: 'a-demain', role: 'status' }, `Bravo, ${store.limite} nouveaux niveaux aujourd’hui ! La suite t’attend demain. Tu peux rejouer un niveau pour t’entraîner.`) : null;
  montrer(chemin.nom, `carte theme-${chemin.cat}`,
    h('header', { class: 'barre' },
      boutonIcone('retour', 'Retour à la leçon', () => aller(`#/${id}`)),
      h('h1', null, chemin.nom),
      h('span', { class: 'compte', 'aria-label': `${store.total(id)} étoiles` }, nbEtoiles(store.total(id)))),
    cadre,
    h('footer', { class: 'pied' }, aDemain,
      h('button', { class: 'bouton vert geant', type: 'button', onclick: () => aller(`#/${id}/${jouer}`) }, courant ? `Jouer le niveau ${courant}` : `Rejouer le niveau ${jouer}`)));
  cadre.scrollTop = y(pos) - cadre.clientHeight * 0.6;
  if (avant !== pos) requestAnimationFrame(() => requestAnimationFrame(() => poser(pos)));
}

// ---------------------------------------------------------------------------
// Mini-leçon : une règle, un exemple, un bouton

const lecture = (T) => [`${T.titre}.`, T.regle, T.exemple];

/** La règle et l'exemple d'une mini-leçon, et leur lecture suivie (blocs regle et exemple). */
function regleExemple(T, cls) {
  const regle = h('p', { class: 'regle' }, rich(nbsp(T.regle)));
  const exemple = phraseFixe(T.exemple, cls);
  return { regle, exemple, suivre: T.lecture && (() => lectureSuivie({ regle, exemple }, T.lecture)) };
}

function ecranLecon(chemin, v) {
  const T = TYPES[v.type];
  const R = regleExemple(T);
  montrer(T.titre, `lecon theme-${chemin.cat}`,
    h('header', { class: 'barre' }, boutonIcone('retour', 'Retour au chemin', () => aller(`#/${chemin.id}/chemin`)), h('span'), h('span', { class: 'rond-vide' })),
    h('div', { class: 'lecon-corps', 'data-ajuste': 34 },
      h('h1', null, T.titre),
      R.regle,
      R.exemple),
    h('footer', { class: 'pied cote' },
      voiceButton(() => lecture(T), undefined, T.audio, R.suivre),
      h('button', { class: 'bouton vert', type: 'button', onclick: () => { store.voirLecon(v.type); if (location.hash.endsWith('/lecon')) aller(`#/${chemin.id}/${v.n}`); else route(); } }, 'Jouer !')));
}

function ouvrirAide(chemin, type) {
  const T = TYPES[type];
  const R = regleExemple(T, 'petite');
  openOverlay((fermer) => h('div', { class: `fenetre theme-${chemin.cat}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': `Aide : ${T.titre}` },
    compagnon('happy', 'petite'),
    h('h2', null, T.titre),
    R.regle,
    R.exemple,
    h('div', { class: 'rangee' }, voiceButton(() => lecture(T), undefined, T.audio, R.suivre), h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: fermer }, 'J’ai compris'))));
}

// ---------------------------------------------------------------------------
// Jeu : la progression, la consigne, la phrase, les outils, le bouton

/** revision : questions ratées à rejouer (sans étoiles). */
function ecranJeu(chemin, v, revision = null) {
  const id = chemin.id;
  let rec = revision ? { n: v.n, questions: revision, pos: 0, res: [] } : store.encours(id, v.n);
  if (!rec || !rec.questions?.length || rec.pos >= rec.questions.length || rec.questions.some((q) => !TYPES[q.type])) {
    rec = { n: v.n, questions: questions(id, v.n, store.revoir(id)), pos: 0, res: [] };
  }
  const total = rec.questions.length;
  let fautes = 0;
  let consigne = '';
  let jeu = null;
  let fini = false;

  const bonhomme = compagnon('happy', 'petite');
  const texte = h('p', { class: 'consigne-texte', role: 'status', 'aria-live': 'polite' });
  const bulle = h('div', { class: 'consigne' }, bonhomme, texte);
  const points = h('div', { class: 'points', role: 'img' });
  const scene = h('div', { class: 'scene', 'data-ajuste': 46 });
  const outils = h('div', { class: 'outils' });
  const bouton = h('button', { class: 'bouton', type: 'button', onclick: () => (fini ? suivante() : jeu.verifier()) }, 'Vérifier');

  const dire = (genre, t) => {
    bulle.className = `consigne ${genre}`;
    texte.textContent = nbsp(t);
    humeurDe(bonhomme, genre === 'bravo' ? 'joy' : genre === 'indice' ? 'think' : 'happy');
    ajuster(); // une bulle sur deux lignes laisse moins de place à la phrase
  };
  const clore = (genre, t) => {
    fini = true;
    const premier = fautes === 0;
    const q = rec.questions[rec.pos];
    rec.res[rec.pos] = premier;
    if (premier) store.retirerRevoir(id, q);
    else store.ajouterRevoir(id, q);
    rec.pos++;
    if (!revision) store.setEncours(id, rec.pos < total ? rec : null);
    dire(genre, t);
    bouton.hidden = false;
    bouton.textContent = 'Continuer';
    bouton.classList.add('vert');
    dessinerPoints();
    ajuster();
    bouton.focus({ preventScroll: true });
  };
  const api = {
    consigne(t) { consigne = t; dire('', t); },
    info: (t) => dire('', t),
    indice(t) { sonner('indice'); dire('indice', t); },
    effacerIndice() { if (bulle.classList.contains('indice') || texte.textContent !== nbsp(consigne)) dire('', consigne); },
    faute() { fautes++; },
    bouton(oui) { bouton.hidden = !oui; },
    valider: () => (fini ? suivante() : jeu.verifier()),
    gagne(t) { sonner('ok'); clore('bravo', t || bravo()); },
    montre: (t) => clore('indice', t),
    ajuster,
  };
  function dessinerPoints() {
    const faits = rec.res.length;
    points.setAttribute('aria-label', `Question ${Math.min(faits + 1, total)} sur ${total}`);
    points.replaceChildren(...Array.from({ length: total }, (_, i) => h('span', { class: 'point' + (i < faits ? (rec.res[i] ? ' premier' : ' aide') : '') }, i < faits ? (rec.res[i] ? '★' : '✓') : '')));
  }
  function poser() {
    fini = false;
    fautes = 0;
    jeu = creerJeu(rec.questions[rec.pos], api);
    scene.replaceChildren(jeu.el);
    outils.replaceChildren(jeu.outils || '');
    bouton.textContent = 'Vérifier';
    bouton.classList.remove('vert');
    bouton.hidden = !!jeu.sansBouton;
    dessinerPoints();
    jeu.debut();
    ajuster();
  }
  function suivante() {
    if (rec.pos < total) return poser();
    const ratees = rec.questions.filter((_, i) => !rec.res[i]);
    ecranFin(chemin, v, rec.res.filter((r) => !r).length, total, ratees, !!revision);
  }

  montrer(`${chemin.nom}, niveau ${v.n}`, `jeu theme-${chemin.cat}`,
    h('header', { class: 'barre' },
      boutonIcone('fermer', 'Quitter le niveau', () => aller(`#/${id}/chemin`)),
      points,
      h('button', { class: 'rond aide', type: 'button', 'aria-label': 'Aide', onclick: () => ouvrirAide(chemin, rec.questions[Math.min(rec.pos, total - 1)].type) }, '?')),
    bulle, scene, outils, h('footer', { class: 'pied' }, bouton));
  poser();
}

// ---------------------------------------------------------------------------
// Fin de niveau

function ecranFin(chemin, v, erreurs, total, ratees, revision) {
  const id = chemin.id;
  const e = etoiles(erreurs, total);
  const avantTous = T.tousDebloques();
  if (!revision) store.gagner(id, v.n, e);
  // 5 jours joués dans la semaine : 1 bille d'or ; souhait du personnage : +10 billes (voir tresor.js)
  const gainSouhait = noterJour(id, !revision && e > 0);
  const tousMaintenant = !avantTous && T.tousDebloques();
  const bulles = [
    tousMaintenant ? TOUS_DEBLOQUES : '',
    gainSouhait ? `Merci, c’était mon souhait ! +${gainSouhait} billes.` : '',
  ].filter(Boolean);
  const m = manque(erreurs, total);
  const prochain = store.ouvert(id, v.n + 1) ? v.n + 1 : null;
  const titre = revision ? (ratees.length ? 'Tu progresses !' : 'Tout est réussi !') : v.defi ? 'Grande épreuve réussie !' : e === 3 ? 'Bravo !' : 'Niveau réussi !';
  const phrase = revision ? (ratees.length ? `Il reste ${ratees.length} question${ratees.length > 1 ? 's' : ''} à revoir.` : 'Tu as corrigé toutes tes erreurs.')
    : m ? `Encore ${m} erreur${m > 1 ? 's' : ''} de moins pour ${e + 1} étoiles.` : 'Tu as toutes les étoiles de ce niveau.';
  const reste = store.manquePalier(id, Math.floor(v.n / PALIER));
  const bloque = !prochain && store.limiteAtteinte(id) && !store.etoiles(id, v.n + 1) ? ` C’était ton ${store.limite}e nouveau niveau aujourd’hui : la suite t’attend demain !`
    : !prochain && v.n % PALIER === 0 && reste ? ` Il faut encore ${reste} étoile${reste > 1 ? 's' : ''} pour ouvrir la porte.` : '';
  montrer('Fin du niveau', `fin theme-${chemin.cat}` + (v.defi ? ' fete' : ''),
    h('div', { class: 'fin-corps' },
      h('div', { class: 'fin-perso' }, dessinPerso(store.profil.avatar, T.tenue(), { mood: 'g' })),
      bulles.length ? h('p', { class: 'fin-bulle', role: 'status' }, bulles.map((b) => h('span', null, b))) : '',
      h('h1', null, titre),
      !revision && rangEtoiles(e, 'grosses'),
      h('p', { class: 'conseil' }, phrase + bloque)),
    h('footer', { class: 'pied pile-boutons' },
      prochain ? h('button', { class: 'bouton vert', type: 'button', onclick: () => aller(`#/${id}/${prochain}`) }, `Jouer le niveau ${prochain}`) : null,
      ratees.length ? h('button', { class: 'bouton clair', type: 'button', onclick: () => ecranJeu(chemin, v, ratees) }, 'Refaire mes erreurs') : null,
      h('button', { class: `bouton ${prochain ? 'clair' : ''}`, type: 'button', onclick: () => aller(`#/${id}/chemin`) }, 'Voir le chemin')));
  sonner('win');
  confetti(v.defi ? 140 : e === 3 ? 50 : 24);
  if (v.defi) setTimeout(() => app.querySelector('.fete') && confetti(120), 900);
}

// ---------------------------------------------------------------------------
// Atelier

function ecranAtelier() {
  const A = construireAtelier((src) => { store.atelier = { src, marques: null }; aller('#/atelier/colorier'); });
  montrer('Atelier', 'atelier theme-A',
    h('header', { class: 'barre' }, boutonIcone('retour', "Retour à l'accueil", () => aller('#/')), h('h1', null, 'Construis ta phrase'), h('span', { class: 'rond-vide' })),
    A.zone, h('div', { class: 'etabli' }, A.onglets, A.bac), h('footer', { class: 'pied' }, A.bouton));
}

function ecranColorier() {
  const A = colorierAtelier();
  montrer('Atelier', 'jeu theme-A',
    h('header', { class: 'barre' }, boutonIcone('retour', 'Changer de phrase', () => aller('#/atelier')), h('h1', null, 'Colorie ta phrase'), h('span', { class: 'rond-vide' })),
    h('div', { class: 'scene', 'data-ajuste': 46 }, A.el), h('div', { class: 'outils' }, A.outils));
}

// ---------------------------------------------------------------------------
// Hors ligne : le service worker garde l'application en cache (en local : avec ?sw=1).

if ('serviceWorker' in navigator) {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!local || new URLSearchParams(location.search).has('sw')) {
    addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
}

mesurer();
route();
if (!new URLSearchParams(location.search).has('essai')) setTimeout(warmVoice, 1500); // pour que « Écouter » réponde vite
