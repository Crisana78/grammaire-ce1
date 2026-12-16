// La Cabane : l'onglet qui remplace l'Atelier.
//   #/cabane             la cabane (se promener, décorer)
//   #/cabane/coffres     ouvrir ses coffres (2 par jour au plus)
//   #/cabane/boutique    meubles, murs, agrandir ; habits ; animaux
//   #/cabane/habits      habiller son personnage, changer d'animal
//   #/cabane/phrase      la phrase du jour, écrite au tableau
//   #/cabane/galerie     les cabanes des autres profils de l'iPad ; #/cabane/visite/2
// La cabane est vue de 3/4 : chaque objet est posé sur une grille de cases (voir cabane-data.js).

import { h } from './dom.js';
import { store } from './store.js';
import { sonner, boutonIcone, openOverlay, confetti } from './ui.js';
import { TAILLES, OBJETS, PRIX_TAILLE, NOM_TAILLE, ORDRE_TAILLES, MURS } from './cabane-data.js';
import * as T from './tresor.js';
import { DEPART, animaux, nomAnimal, couleurs, accessoires, PRIX_COULEUR, ENDROITS, svgPerso, dessinPerso, persoVivant } from './persos.js';
import { construireAtelier } from './atelier.js';

const LARGEUR = 944;
const HAUTEUR = 510;
const IMG = 'img/cabane/';
const ob = (id) => OBJETS[id];
const genre = (o) => (o.sol ? 'sol' : o.mur ? 'mur' : 'meuble');
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

// ---------------------------------------------------------------------------
// La géométrie de la pièce

/** Les cases qu'occupe un objet posé (un objet mural tourné va sur le mur de la fenêtre). */
function emp(p) {
  const o = ob(p.id);
  if (o.mur) return p.r ? { x: 0, y: p.y, w: 1, d: o.w } : { x: p.x, y: 0, w: o.w, d: 1 };
  return p.r ? { x: p.x, y: p.y, w: o.d, d: o.w } : { x: p.x, y: p.y, w: o.w, d: o.d };
}
// a est derrière b s'ils sont séparés sur la grille et que a est du côté du fond
const derriere = (a, b) => (a.x + a.w <= b.x + 1e-6 && !(b.y + b.d <= a.y + 1e-6)) || (a.y + a.d <= b.y + 1e-6 && !(b.x + b.w <= a.x + 1e-6));
/** L'ordre d'affichage, du fond vers nous. */
function ordre(L) {
  const n = L.length, entrees = L.map(() => 0), apres = L.map(() => []), somme = (b) => b.x + b.w + b.y + b.d, fait = L.map(() => false), sortie = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && derriere(L[i], L[j])) { apres[i].push(j); entrees[j]++; }
  while (sortie.length < n) {
    let c = -1;
    for (let i = 0; i < n; i++) if (!fait[i] && entrees[i] <= 0 && (c < 0 || somme(L[i]) < somme(L[c]))) c = i;
    if (c < 0) for (let i = 0; i < n; i++) if (!fait[i] && (c < 0 || somme(L[i]) < somme(L[c]))) c = i;
    fait[c] = true;
    sortie.push(L[c]);
    apres[c].forEach((j) => { entrees[j]--; });
  }
  return sortie;
}
const geo = (taille) => {
  const t = TAILLES[taille];
  return { ...t, P: (x, y) => [t.CX + (x - y) * t.S * 0.8660254, t.OY + (x + y) * t.S * 0.5], k: t.S / 45 };
};

/** La case sous un point de la pièce (coordonnées du dessin 944 × 510). */
function caseSous(t, px, py) {
  const u = (px - t.CX) / (t.S * 0.8660254), v = (py - t.OY) / (t.S * 0.5);
  return { x: Math.floor((u + v) / 2), y: Math.floor((v - u) / 2) };
}

/** Les couleurs des mots au tableau (vert foncé) : sujet bleu, verbe rouge, compléments jaunes. */
const CRAIE = { S: '#9CC8FF', V: '#FF9DAA', C: '#FFE07A' };
function motsDuTableau(marquage) {
  const mots = [];
  for (const m of String(marquage || '').matchAll(/\[(\w+):([^\]]*)\]|([^[\]]+)/g)) {
    const couleur = m[1] ? CRAIE[m[1][0]] || '#E8FFF4' : '#E8FFF4';
    for (const w of (m[2] ?? m[3]).split(/\s+/).filter(Boolean)) mots.push(h('span', { style: `color:${couleur}` }, w));
  }
  return mots;
}

/**
 * Dessine une pièce. d : la cabane (taille, mur, poses, phrase) ; perso : { id, tenue } ;
 * o : { vivant, pos } — vivant : le personnage respire et peut marcher.
 * Renvoie { el (s'adapte à la place), stage (944 × 510), maj(o) , marcher(x, y), arreter() }.
 */
function piece(d, perso, o = {}) {
  const stage = h('div', { class: 'cab-stage' });
  const el = h('div', { class: 'cab-piece' }, stage);
  const etat = { pos: { ...(o.pos || d.perso) }, dir: 1, deco: false, sel: -1, cible: null, tm: 0 };
  let t = geo(d.taille);
  const slot = h('div', { class: 'cab-perso' });
  const ctl = o.vivant ? persoVivant(slot, perso.id, perso.tenue, { vue: '3q' }) : (slot.innerHTML = svgPerso(perso.id, perso.tenue, { vue: '3q' }), null);
  if (!o.vivant) slot.setAttribute('aria-hidden', 'true');
  const grille = h('div', { class: 'cab-grille', 'aria-hidden': 'true' });
  let imgs = [];

  // la place du personnage : la case libre la plus proche de celle enregistrée
  const occupees = () => {
    const G = Array.from({ length: t.D }, () => new Array(t.W).fill(false));
    d.poses.forEach((p) => {
      const q = ob(p.id);
      if (q.sol || q.mur) return;
      const E = emp(p);
      for (let y = E.y; y < E.y + E.d; y++) for (let x = E.x; x < E.x + E.w; x++) if (y < t.D && x < t.W) G[y][x] = true;
    });
    return G;
  };
  const libreG = (G, x, y) => x >= 0 && y >= 0 && x < t.W && y < t.D && !G[y][x];
  function placerPerso() {
    const G = occupees();
    const p0 = { x: Math.min(Math.round(etat.pos.x), t.W - 1), y: Math.min(Math.round(etat.pos.y), t.D - 1) };
    if (libreG(G, p0.x, p0.y)) { etat.pos = p0; return; }
    let best = null;
    for (let y = 0; y < t.D; y++) for (let x = 0; x < t.W; x++) if (libreG(G, x, y)) { const e = (x - p0.x) ** 2 + (y - p0.y) ** 2; if (!best || e < best.e) best = { x, y, e }; }
    etat.pos = best ? { x: best.x, y: best.y } : p0;
  }

  function dessiner() {
    t = geo(d.taille);
    const k = t.k;
    const base = h('img', { class: 'cab-fond', src: `${IMG}piece-${d.taille}-${d.mur}.svg`, alt: '' });
    const boites = [];
    imgs = d.poses.map((p, i) => {
      const q = ob(p.id), [qx, qy] = t.P(p.x, p.y), m = !!p.r;
      const img = h('img', {
        class: 'cab-objet' + (etat.sel === i ? ' choisi' : ''), src: `${IMG}obj-${p.id}.svg`, alt: q.nom,
        style: `left:${Math.round(qx - (m ? q.vw - q.ax : q.ax) * k)}px;top:${Math.round(qy - q.ay * k)}px;width:${Math.round(q.vw * k)}px;z-index:${q.sol ? 1 : 2};${m ? 'transform:scaleX(-1);' : ''}`,
      });
      if (!q.sol && !q.mur) boites.push({ el: img, ...emp(p) });
      return img;
    });
    stage.replaceChildren(base, ...imgs, slot, tableau(), grille);
    etat.boites = boites;
    placerPerso();
    poserPerso();
    dessinerGrille();
  }
  function tableau() {
    const tb = t.tableau;
    return h('div', { class: 'cab-tableau', 'aria-label': d.phrase ? 'La phrase du jour, au tableau' : null, style: `left:${tb.x}px;top:${tb.y}px;width:${tb.largeur}px;font-size:${Math.round(t.S * 0.3)}px` },
      d.phrase ? motsDuTableau(d.phrase.marquage) : '');
  }
  function poserPerso() {
    const k = t.k, aw = Math.round(150 * k), [qx, qy] = t.P(etat.pos.x + 0.5, etat.pos.y + 0.5);
    slot.style.cssText = `left:${Math.round(qx - aw / 2)}px;top:${Math.round(qy - aw * 0.92)}px;width:${aw}px;opacity:${etat.deco ? 0.35 : 1}`;
    const L = [...etat.boites, { el: slot, x: etat.pos.x + 0.15, y: etat.pos.y + 0.15, w: 0.7, d: 0.7 }];
    ordre(L).forEach((b, i) => { b.el.style.zIndex = 10 + i; });
  }
  function dessinerGrille() {
    if (!etat.deco && !etat.cible) { grille.replaceChildren(); return; }
    const sel = etat.sel >= 0 && d.poses[etat.sel] ? emp(d.poses[etat.sel]) : null;
    const occ = new Set();
    d.poses.forEach((p) => { const E = emp(p); for (let y = E.y; y < E.y + E.d; y++) for (let x = E.x; x < E.x + E.w; x++) occ.add(`${x},${y}`); });
    const polys = [];
    for (let y = 0; y < t.D; y++) for (let x = 0; x < t.W; x++) {
      const dans = sel && x >= sel.x && x < sel.x + sel.w && y >= sel.y && y < sel.y + sel.d;
      const cible = etat.cible && etat.cible.x === x && etat.cible.y === y;
      const fond = etat.deco ? (dans ? 'rgba(255,111,174,.55)' : occ.has(`${x},${y}`) ? 'rgba(129,89,242,.22)' : 'rgba(255,255,255,.38)') : cible ? 'rgba(255,111,174,.35)' : '';
      if (!fond) continue;
      const pts = [t.P(x + 0.04, y + 0.04), t.P(x + 0.96, y + 0.04), t.P(x + 0.96, y + 0.96), t.P(x + 0.04, y + 0.96)].map((q) => q.join(',')).join(' ');
      polys.push(`<polygon points="${pts}" fill="${fond}"/>`);
    }
    grille.innerHTML = `<svg viewBox="0 0 ${LARGEUR} ${HAUTEUR}" width="${LARGEUR}" height="${HAUTEUR}">${polys.join('')}</svg>`;
  }

  // ---- marcher : chemin le plus court entre les meubles (8 directions, sans couper les coins)
  const VOIS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function chemin(G, a, tx, ty) {
    const dist = new Map(), par = new Map(), cle = (x, y) => `${x},${y}`, file = [[a.x, a.y]];
    dist.set(cle(a.x, a.y), 0);
    while (file.length) {
      const [x, y] = file.shift();
      for (const [dx, dy] of VOIS) {
        const nx = x + dx, ny = y + dy;
        if (!libreG(G, nx, ny) || dist.has(cle(nx, ny))) continue;
        if (dx && dy && (!libreG(G, x + dx, y) || !libreG(G, x, y + dy))) continue;
        dist.set(cle(nx, ny), dist.get(cle(x, y)) + 1);
        par.set(cle(nx, ny), [x, y]);
        file.push([nx, ny]);
      }
    }
    let but = null;
    for (const [kk, n] of dist) {
      const [x, y] = kk.split(',').map(Number), e = (x - tx) ** 2 + (y - ty) ** 2;
      if (!but || e < but.e || (e === but.e && n < but.n)) but = { x, y, e, n };
    }
    if (!but || (but.x === a.x && but.y === a.y)) return null;
    const route = [[but.x, but.y]];
    let c = par.get(cle(but.x, but.y));
    while (c) { route.unshift(c); c = par.get(cle(c[0], c[1])); }
    return route;
  }
  const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function arreter() {
    cancelAnimationFrame(etat.tm);
    etat.tm = 0;
    ctl?.el.classList.remove('a-walk', 'boucle');
    if (etat.cible) { etat.cible = null; dessinerGrille(); }
  }
  function tourner(dir) {
    if (dir === etat.dir) return;
    etat.dir = dir;
    if (ctl) { ctl.vue(dir > 0 ? '3q' : '3qg'); if (etat.tm) ctl.el.classList.add('a-walk', 'boucle'); } else slot.innerHTML = svgPerso(perso.id, perso.tenue, { vue: dir > 0 ? '3q' : '3qg' });
  }
  function marcher(tx, ty) {
    const depart = { x: Math.round(etat.pos.x), y: Math.round(etat.pos.y) };
    const route = chemin(occupees(), depart, tx, ty);
    if (!route) return;
    arreter();
    const fin = route[route.length - 1];
    etat.cible = { x: fin[0], y: fin[1] };
    dessinerGrille();
    const finir = () => {
      etat.pos = { x: fin[0], y: fin[1] };
      arreter();
      poserPerso();
      d.perso = { ...etat.pos };
      o.surArret?.();
    };
    if (reduit()) { finir(); return; }
    ctl?.el.classList.add('a-walk', 'boucle');
    const PAR_CASE = 300; // ms
    const t0 = performance.now();
    const pas = (now) => {
      const u = (now - t0) / PAR_CASE, i = Math.floor(u);
      if (i >= route.length - 1) { finir(); return; }
      const a = route[i], b = route[i + 1], f = u - i, dx = (b[0] - a[0]) - (b[1] - a[1]);
      if (dx) tourner(dx > 0 ? 1 : -1);
      etat.pos = { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f };
      poserPerso();
      etat.tm = requestAnimationFrame(pas);
    };
    etat.tm = requestAnimationFrame(pas);
  }

  // la pièce prend la place qu'on lui laisse, sans se déformer
  const ajuster = () => {
    const w = el.clientWidth, hh = el.clientHeight;
    if (!w || !hh) return;
    const s = Math.min(w / LARGEUR, hh / HAUTEUR);
    stage.style.transform = `translate(${(w - LARGEUR * s) / 2}px, ${(hh - HAUTEUR * s) / 2}px) scale(${s})`;
    etat.echelle = s;
  };
  if (window.ResizeObserver) new ResizeObserver(ajuster).observe(el);
  requestAnimationFrame(ajuster);

  /** La case touchée (null hors de la pièce). */
  const caseTouchee = (e) => {
    const r = stage.getBoundingClientRect(), s = etat.echelle || 1;
    const c = caseSous(t, (e.clientX - r.left) / s, (e.clientY - r.top) / s);
    return c.x >= 0 && c.y >= 0 && c.x < t.W && c.y < t.D ? c : null;
  };

  /** L'objet dessiné sous le doigt (le plus en avant ; un tapis seulement s'il n'y a rien d'autre), ou -1. */
  const objetSous = (e) => {
    let best = -1, bz = -1, tapis = -1;
    imgs.forEach((img, i) => {
      const r = img.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      if (ob(d.poses[i].id).sol) { tapis = i; return; }
      const z = Number(img.style.zIndex) || 0;
      if (z > bz) { bz = z; best = i; }
    });
    return best >= 0 ? best : tapis;
  };

  dessiner();
  return {
    el, stage, etat, caseTouchee, objetSous, marcher, arreter,
    get t() { return t; },
    maj(n = {}) { Object.assign(etat, n); dessiner(); },
    detruire() { arreter(); ctl?.destroy(); },
  };
}

// ---------------------------------------------------------------------------
// Le haut de chaque écran : retour, titre, billes

function bourse() {
  return h('span', { class: 'bourse', role: 'status', 'aria-label': `${pluriel(T.billes(), 'bille')}, ${pluriel(T.or(), 'bille')} d’or` },
    h('span', { class: 'bille', 'aria-hidden': 'true' }), h('b', null, T.billes()), h('span', { class: 'bille or', 'aria-hidden': 'true' }), h('b', null, T.or()));
}
const barre = (ctx, titre, retour, retourLabel = 'Retour') => h('header', { class: 'barre cab-barre' },
  boutonIcone('retour', retourLabel, () => ctx.aller(retour)), h('h1', null, titre), bourse());

const persoDuProfil = () => ({ id: store.profil.avatar, tenue: T.tenue() });

/** Les annonces de gains (5 jours joués…), une fenêtre à la fois. */
function montrerAnnonces() {
  const a = T.annonces();
  if (!a.length) return;
  sonner('win');
  openOverlay((fermer) => h('div', { class: 'fenetre theme-A', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Bravo' },
    h('h2', null, 'Bravo !'), a.map((t) => h('p', null, t)),
    h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: fermer }, 'Super !')));
}

// ---------------------------------------------------------------------------
// Tutoriel de Cimo : la première fois, il présente la cabane, puis l'enfant choisit son animal.

function tutoriel(ctx) {
  const etapes = [
    'Salut, moi c’est Cimo ! Bienvenue dans ta cabane.',
    'Chaque fois que tu gagnes 10 étoiles dans les chemins, tu gagnes un coffre plein de billes.',
    'Avec tes billes, tu achètes des meubles et des habits. Tu décores ta cabane comme tu veux.',
    'Chaque jour, écris une phrase au tableau : elle te rapporte 10 billes.',
    'Maintenant, choisis ton personnage. C’est lui qui vivra dans ta cabane !',
  ];
  let i = 0;
  let choix = DEPART.includes(store.profil.avatar) ? store.profil.avatar : DEPART[0];
  openOverlay((fermer) => {
    const boite = h('div', { class: 'fenetre theme-A tuto', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Cimo te présente la cabane' });
    const cimo = h('div', { class: 'tuto-cimo' });
    persoVivant(cimo, 'cimo', {}, { mood: 'n' })?.play('wave');
    const dessinerEtape = () => {
      const dernier = i === etapes.length - 1;
      boite.replaceChildren(
        h('div', { class: 'tuto-haut' }, cimo, h('p', { class: 'bulle-cimo' }, etapes[i])),
        dernier ? h('div', { class: 'tuto-choix', role: 'radiogroup', 'aria-label': 'Choisis ton personnage' }, DEPART.map((id) => h('button', {
          class: 'choix', type: 'button', role: 'radio', 'aria-checked': String(id === choix), 'aria-label': nomAnimal(id),
          onclick: () => { choix = id; sonner('etape'); dessinerEtape(); },
        }, dessinPerso(id, {}, { vue: 'tete' }), h('span', null, nomAnimal(id))))) : '',
        h('button', { class: 'bouton vert', type: 'button', 'data-autofocus': true, onclick: () => {
          sonner('ok');
          if (!dernier) { i++; dessinerEtape(); return; }
          const d = T.cabane();
          store.changerAnimal(store.actif, choix);
          d.animaux = [choix];
          d.tuto = true;
          T.enregistrer();
          fermer();
        } }, dernier ? `Je choisis : ${nomAnimal(choix)}` : 'Suite'));
    };
    dessinerEtape();
    return boite;
  }, { onClose: () => { if (!T.cabane().tuto) { T.cabane().tuto = true; T.enregistrer(); } ctx.aller('#/cabane'); } });
}

// ---------------------------------------------------------------------------
// La cabane

function ecranCabane(ctx) {
  T.recolter();
  const d = T.cabane();
  const salle = piece(d, persoDuProfil(), { vivant: true, surArret: T.enregistrer });
  const msg = h('p', { class: 'cab-msg', role: 'status' }, 'Touche le sol pour promener ton personnage.');
  const pied = h('footer', { class: 'pied cab-pied' });
  let deco = false;
  let sel = null; // { k: 'pose' | 'inv', i }

  const dire = (t) => { msg.textContent = t; };
  const t = () => salle.t;
  const MURG = (y, w) => y + w <= t().D / 2 - 1.35 || y >= t().D / 2 + 1.35; // la fenêtre, au milieu du mur de gauche
  function libre(id, x, y, r, ignore) {
    const o = ob(id), g = genre(o), A = emp({ id, x, y, r });
    if (o.mur) { if (r ? (y < 0 || y + o.w > t().D || !MURG(y, o.w)) : (x < 0 || x + o.w > t().W - 3.9)) return false; } // le tableau occupe le fond, à droite
    else if (A.x < 0 || A.y < 0 || A.x + A.w > t().W || A.y + A.d > t().D) return false;
    return !d.poses.some((p, i) => {
      if (i === ignore || genre(ob(p.id)) !== g || (o.mur && !!p.r !== !!r)) return false;
      const Q = emp(p);
      return A.x < Q.x + Q.w && Q.x < A.x + A.w && A.y < Q.y + Q.d && Q.y < A.y + A.d;
    });
  }
  const occupants = (x, y) => d.poses.map((_, i) => i).filter((i) => { const E = emp(d.poses[i]); return x >= E.x && x < E.x + E.w && y >= E.y && y < E.y + E.d; })
    .sort((i, j) => { const rang = (q) => (q.sol ? 1 : q.mur ? 2 : 3); return rang(ob(d.poses[j].id)) - rang(ob(d.poses[i].id)); });
  const nom = (id) => ob(id).nom.toLowerCase();

  function choisirPose(i) {
    sel = i >= 0 ? { k: 'pose', i } : null;
    salle.maj({ sel: i });
    dire(i >= 0 ? `Touche une case pour déplacer : ${nom(d.poses[i].id)}.` : 'Touche un objet pour le déplacer, ou choisis un objet en bas.');
    dessinerPied();
  }
  function poser(x, y) {
    if (!sel) { const L = occupants(x, y); if (L.length) choisirPose(L[0]); return; }
    if (sel.k === 'pose') {
      const L = occupants(x, y), j = L.indexOf(sel.i);
      if (j >= 0) { choisirPose(L.length > 1 ? L[(j + 1) % L.length] : -1); return; } // toucher encore : l'objet suivant de la case
    }
    const ig = sel.k === 'pose' ? sel.i : -1, id = ig >= 0 ? d.poses[ig].id : d.inv[sel.i], r = ig >= 0 && !!d.poses[ig].r, o = ob(id);
    const xx = o.mur && r ? 0 : x, yy = o.mur && !r ? 0 : y;
    if (!libre(id, xx, yy, r, ig)) { sonner('indice'); dire('Pas assez de place ici. Essaie une autre case.'); return; }
    const np = r ? { id, x: xx, y: yy, r: true } : { id, x: xx, y: yy };
    if (ig < 0) { d.poses.push(np); d.inv.splice(sel.i, 1); dire('Bien placé ! Touche un objet pour le déplacer.'); } else { d.poses[ig] = np; dire('Déplacé ! Touche un objet pour le déplacer.'); }
    sel = null;
    sonner('etape');
    T.enregistrer();
    salle.maj({ sel: -1 });
    dessinerPied();
  }
  function pivoter() {
    if (sel?.k !== 'pose') return;
    const i = sel.i, p = d.poses[i], o = ob(p.id), r = !p.r, cand = [];
    if (o.mur) { if (r) for (let y = 0; y < t().D; y++) cand.push([0, y]); else for (let x = 0; x < t().W; x++) cand.push([x, 0]); } else {
      for (let y = 0; y < t().D; y++) for (let x = 0; x < t().W; x++) if (Math.max(Math.abs(x - p.x), Math.abs(y - p.y)) <= 1) cand.push([x, y]);
      cand.sort((a, b) => Math.abs(a[0] - p.x) + Math.abs(a[1] - p.y) - Math.abs(b[0] - p.x) - Math.abs(b[1] - p.y));
    }
    const ok = cand.find(([x, y]) => libre(p.id, x, y, r, i));
    if (!ok) { sonner('indice'); dire(o.mur ? 'Pas de place sur l’autre mur.' : 'Pas assez de place pour le tourner ici. Déplace-le d’abord.'); return; }
    d.poses[i] = r ? { id: p.id, x: ok[0], y: ok[1], r: true } : { id: p.id, x: ok[0], y: ok[1] };
    sonner('etape');
    T.enregistrer();
    salle.maj({ sel: i });
    dire(o.mur ? 'Accroché sur l’autre mur.' : 'Tourné ! Touche une case pour le déplacer.');
  }
  function ranger() {
    if (sel?.k !== 'pose') return;
    const [p] = d.poses.splice(sel.i, 1);
    d.inv.unshift(p.id);
    sel = null;
    T.enregistrer();
    salle.maj({ sel: -1 });
    dire(`Rangé dans « Mes objets » : ${nom(p.id)}.`);
    dessinerPied();
  }
  function basculer(oui) {
    deco = oui;
    sel = null;
    salle.arreter();
    salle.maj({ deco, sel: -1 });
    dire(deco ? 'Touche un objet pour le déplacer, ou choisis un objet en bas.' : 'Touche le sol pour promener ton personnage.');
    dessinerPied();
  }

  function dessinerPied() {
    if (!deco) {
      const n = T.coffresAOuvrir();
      const action = (texte, hash, cls = '', extra = '') => h('button', { class: `bouton cab-action ${cls}`, type: 'button', onclick: () => ctx.aller(hash) }, texte, extra);
      pied.replaceChildren(
        action('Coffres', '#/cabane/coffres', 'rose', n ? h('span', { class: 'pastille', 'aria-label': `${n} à ouvrir` }, n) : ''),
        h('button', { class: 'bouton cab-action', type: 'button', onclick: () => basculer(true) }, 'Décorer'),
        action('Boutique', '#/cabane/boutique'),
        action('Habiller', '#/cabane/habits'),
        action(T.phraseFaiteAujourdhui() ? 'Ma phrase' : 'Phrase du jour', '#/cabane/phrase', T.phraseFaiteAujourdhui() ? '' : 'vert'),
        action('Galerie', '#/cabane/galerie'));
      return;
    }
    const inv = d.inv.map((id, i) => h('button', {
      class: 'choix cab-inv', type: 'button', 'aria-pressed': String(sel?.k === 'inv' && sel.i === i), 'aria-label': ob(id).nom,
      onclick: () => { sel = { k: 'inv', i }; salle.maj({ sel: -1 }); dire(`Touche une case pour poser : ${nom(id)}.`); dessinerPied(); },
    }, h('img', { src: `${IMG}obj-${id}.svg`, alt: '' })));
    const posee = sel?.k === 'pose';
    pied.replaceChildren(
      h('div', { class: 'cab-inventaire defile', role: 'group', 'aria-label': 'Mes objets' }, h('span', { class: 'cab-inv-titre' }, 'Mes objets'),
        inv.length ? inv : h('span', { class: 'cab-vide' }, 'Achète des objets à la boutique : ils arrivent ici.')),
      h('div', { class: 'cab-outils' },
        h('button', { class: 'bouton clair', type: 'button', disabled: !posee, onclick: pivoter }, 'Tourner'),
        h('button', { class: 'bouton clair', type: 'button', disabled: !posee, onclick: ranger }, 'Ranger'),
        h('button', { class: 'bouton vert', type: 'button', onclick: () => basculer(false) }, 'Fini')));
  }

  salle.stage.addEventListener('click', (e) => {
    if (deco && !sel) { const i = salle.objetSous(e); if (i >= 0) { sonner('etape'); choisirPose(i); return; } }
    const c = salle.caseTouchee(e);
    if (!c) return;
    if (deco) poser(c.x, c.y);
    else salle.marcher(c.x, c.y);
  });
  dessinerPied();
  ctx.montrer('La Cabane', 'cabane theme-A', barre(ctx, 'Ma cabane', '#/', 'Retour à l’accueil'), msg, salle.el, pied);
  ctx.quitter(() => salle.detruire());
  if (!d.tuto) tutoriel(ctx);
  else montrerAnnonces();
}

// ---------------------------------------------------------------------------
// Les coffres

const COFFRE = (dore) => `<svg viewBox="0 0 260 210" role="img" aria-label="${dore ? 'Un coffre doré' : 'Un coffre'}">
<defs><clipPath id="coffreForme"><path d="M30 104 Q30 30 130 30 Q230 30 230 104 Z"/><rect x="30" y="96" width="200" height="94" rx="18"/></clipPath></defs>
<ellipse cx="130" cy="196" rx="100" ry="10" fill="rgba(59,35,80,.18)"/>
<g class="coffre-corps"><rect x="30" y="96" width="200" height="94" rx="18" fill="${dore ? '#F2B829' : '#C9863F'}"/></g>
<g class="coffre-couvercle"><path d="M30 104 Q30 30 130 30 Q230 30 230 104 Z" fill="${dore ? '#FFD45E' : '#E0A458'}"/></g>
<g clip-path="url(#coffreForme)">
<rect x="66" y="20" width="18" height="180" fill="${dore ? '#FFF3B8' : '#FFD24A'}" stroke="#5b3fc0" stroke-width="4"/>
<rect x="176" y="20" width="18" height="180" fill="${dore ? '#FFF3B8' : '#FFD24A'}" stroke="#5b3fc0" stroke-width="4"/>
<rect x="20" y="96" width="220" height="16" fill="#FFB800" stroke="#5b3fc0" stroke-width="4"/>
</g>
<rect x="30" y="96" width="200" height="94" rx="18" fill="none" stroke="#5b3fc0" stroke-width="6"/>
<path d="M30 104 Q30 30 130 30 Q230 30 230 104 Z" fill="none" stroke="#5b3fc0" stroke-width="6" stroke-linejoin="round"/>
<rect x="110" y="98" width="40" height="46" rx="10" fill="#FFE07A" stroke="#5b3fc0" stroke-width="5"/>
<circle cx="130" cy="116" r="6" fill="#5b3fc0"/>
<path d="M98 46 Q112 41 124 40" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".55"/>
</svg>`;

function ecranCoffres(ctx, gain) {
  const n = T.coffresAOuvrir();
  const corps = h('div', { class: 'cab-carte coffres' });
  const serie = T.rangDansLaSerie();
  const pastilles = h('div', { class: 'serie', 'aria-label': `${serie} coffre${serie > 1 ? 's' : ''} sur 5 avant le coffre doré` },
    Array.from({ length: 5 }, (_, i) => h('span', { class: 'serie-case' + (i < serie ? ' faite' : '') + (i === 4 ? ' doree' : '') })), h('span', null, 'Le 5e coffre est doré'));
  if (gain) {
    const p = persoDuProfil();
    corps.append(
      h('div', { class: 'coffre-gain' }, dessinPerso(p.id, p.tenue, { mood: 'g', classe: 'gros' }),
        h('span', { class: 'gain' }, `+${gain.billes} `, h('span', { class: 'bille', 'aria-hidden': 'true' }), gain.or ? [` +${gain.or} `, h('span', { class: 'bille or', 'aria-hidden': 'true' })] : '')),
      h('h2', null, gain.or ? `Coffre doré ! ${gain.billes} billes et 1 bille d’or.` : `Bravo ! Tu as gagné ${gain.billes} billes.`),
      pastilles,
      h('div', { class: 'pile-boutons' },
        n && !T.tirelirePleine() ? h('button', { class: 'bouton rose', type: 'button', onclick: () => ecranCoffres(ctx) }, `Ouvrir le suivant (${n})`) : '',
        h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: () => ctx.aller('#/cabane') }, 'Aller dans ma cabane')));
  } else {
    const plein = T.tirelirePleine();
    const coffre = h('div', { class: 'coffre-dessin', html: COFFRE(T.prochainDore()) });
    const ouvrir = h('button', { class: 'bouton rose geant', type: 'button', disabled: !n || plein, onclick: () => {
      const g = T.ouvrirCoffre();
      if (!g) return;
      ouvrir.disabled = true;
      coffre.classList.add('ouvre');
      sonner('win');
      setTimeout(() => { confetti(g.or ? 90 : 40); ecranCoffres(ctx, g); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650);
    } }, 'Ouvrir le coffre');
    corps.append(pastilles, coffre,
      h('h2', null, n ? `Tu as ${pluriel(n, 'coffre')} à ouvrir.` : 'Pas de coffre à ouvrir pour l’instant.'),
      h('p', { class: 'conseil' }, plein && n ? 'Ta tirelire est pleine pour aujourd’hui. Tes coffres t’attendent demain !'
        : `Encore ${pluriel(T.etoilesAvantCoffre(), 'étoile')} pour le prochain coffre. Tu peux ouvrir ${COFFRE_JOUR()} aujourd’hui.`),
      ouvrir);
  }
  ctx.montrer('Mes coffres', 'cabane theme-A', barre(ctx, 'Mes coffres', '#/cabane'), corps);
}
const COFFRE_JOUR = () => { const r = T.COFFRES_PAR_JOUR - T.ouvertsAujourdhui(); return r > 0 ? `encore ${pluriel(r, 'coffre')}` : 'plus de coffre'; };

// ---------------------------------------------------------------------------
// La boutique

let rayon = 'cabane';
function acheter(ctx, article) {
  const assez = article.monnaie === 'or' ? T.or() >= article.prix : T.billes() >= article.prix;
  openOverlay((fermer) => h('div', { class: 'fenetre theme-A', role: 'dialog', 'aria-modal': 'true', 'aria-label': `Acheter : ${article.nom}` },
    h('div', { class: 'achat-img' }, article.image()),
    h('h2', null, article.nom),
    h('p', null, `${article.prix} `, h('span', { class: `bille${article.monnaie === 'or' ? ' or' : ''}`, 'aria-hidden': 'true' }), article.monnaie === 'or' ? ` ${article.prix > 1 ? 'billes' : 'bille'} d’or` : ' billes'),
    assez ? null : h('p', { class: 'conseil' }, 'Il te manque des billes. Gagne des étoiles pour ouvrir des coffres !'),
    h('div', { class: 'pied cote' },
      h('button', { class: 'bouton clair', type: 'button', onclick: fermer }, assez ? 'Non' : 'D’accord'),
      assez ? h('button', { class: 'bouton vert', type: 'button', 'data-autofocus': true, onclick: () => {
        if (T.payer(article.prix, article.monnaie)) { article.donner(); T.enregistrer(); sonner('win'); confetti(30); }
        fermer();
        ecranBoutique(ctx);
      } }, 'Acheter') : null)));
}

function articles() {
  const d = T.cabane(), animal = store.profil.avatar;
  if (rayon === 'cabane') {
    const L = [];
    const i = ORDRE_TAILLES.indexOf(d.taille), suivante = ORDRE_TAILLES[i + 1];
    if (suivante) {
      L.push({ nom: `Agrandir : ${NOM_TAILLE[suivante].toLowerCase()}`, note: `${TAILLES[suivante].W} × ${TAILLES[suivante].D} cases`, prix: PRIX_TAILLE[suivante], monnaie: 'or',
        image: () => h('img', { src: `${IMG}piece-${suivante}-${d.mur}.svg`, alt: '' }), donner: () => { d.taille = suivante; } });
    }
    for (const m of MURS.filter((x) => x.prix)) {
      const a = d.murs.includes(m.id);
      L.push({ nom: m.nom, note: a ? (d.mur === m.id ? 'Sur ta cabane' : 'Touche pour le mettre') : '', prix: m.prix, monnaie: 'billes', possede: a,
        image: () => h('img', { src: `${IMG}piece-${d.taille}-${m.id}.svg`, alt: '' }), donner: () => { d.murs.push(m.id); d.mur = m.id; },
        mettre: () => { d.mur = m.id; T.enregistrer(); } });
    }
    if (d.mur !== 'lilas') L.push({ nom: 'Mur lilas', note: 'Touche pour le remettre', possede: true, prix: 0, image: () => h('img', { src: `${IMG}piece-${d.taille}-lilas.svg`, alt: '' }), mettre: () => { d.mur = 'lilas'; T.enregistrer(); } });
    Object.entries(OBJETS).filter(([, o]) => o.prix > 0).sort((a, b) => a[1].prix - b[1].prix).forEach(([id, o]) => {
      const n = d.poses.filter((p) => p.id === id).length + d.inv.filter((x) => x === id).length;
      L.push({ nom: o.nom, note: n ? `Tu en as ${n}` : o.mur ? 'Au mur' : o.sol ? 'Au sol' : `${o.w} × ${o.d} case${o.w * o.d > 1 ? 's' : ''}`, prix: o.prix, monnaie: 'billes',
        image: () => h('img', { src: `${IMG}obj-${id}.svg`, alt: '' }), donner: () => { d.inv.unshift(id); } });
    });
    return L;
  }
  if (rayon === 'habits') {
    const tn = T.tenue();
    const L = accessoires().map((a) => ({
      nom: a.nom, note: d.accOk.includes(a.id) ? 'Dans tes habits' : '', prix: a.prix, monnaie: 'billes', possede: d.accOk.includes(a.id),
      image: () => dessinPerso(animal, { skin: tn.skin, acc: { ...tn.acc, [a.slot]: a.id } }, { vue: 'tete' }),
      donner: () => { d.accOk.push(a.id); d.acc[a.slot] = a.id; },
    }));
    couleurs(animal).slice(1).forEach((k) => {
      const cle = `${animal}:${k.id}`;
      L.push({ nom: `${nomAnimal(animal)} ${k.nom.toLowerCase()}`, note: 'Couleur', prix: PRIX_COULEUR, monnaie: 'billes', possede: d.couleurs.includes(cle),
        image: () => dessinPerso(animal, { skin: k.id, acc: tn.acc }, { vue: 'tete' }), donner: () => { d.couleurs.push(cle); d.skins[animal] = k.id; } });
    });
    return L.sort((a, b) => a.prix - b.prix);
  }
  return animaux().map((a) => ({
    nom: a.nom, note: d.animaux.includes(a.id) ? (a.id === animal ? 'C’est toi !' : 'Touche pour le prendre') : a.prix ? '' : 'Offert au départ',
    prix: a.prix, monnaie: 'or', possede: d.animaux.includes(a.id), horsVente: !a.prix && !d.animaux.includes(a.id),
    image: () => dessinPerso(a.id, { acc: d.acc }, { vue: 'tete' }),
    donner: () => { d.animaux.push(a.id); store.changerAnimal(store.actif, a.id); },
    mettre: () => { store.changerAnimal(store.actif, a.id); },
  }));
}

function ecranBoutique(ctx) {
  const RAYONS = [['cabane', 'Cabane'], ['habits', 'Habits'], ['animaux', 'Animaux']];
  const carte = (a) => {
    const fond = h('div', { class: 'article-img' }, a.image());
    const bouton = a.possede || a.horsVente
      ? h('span', { class: 'article-a' }, a.possede ? (a.mettre ? 'À toi' : 'À toi') : '—')
      : h('span', { class: 'article-prix' }, h('span', { class: `bille${a.monnaie === 'or' ? ' or' : ''}`, 'aria-hidden': 'true' }), ` ${a.prix}`);
    return h('button', {
      class: 'choix article' + (a.possede ? ' possede' : ''), type: 'button', disabled: !!a.horsVente,
      'aria-label': `${a.nom}${a.note ? `, ${a.note}` : ''}${a.possede ? ', à toi' : a.horsVente ? '' : `, ${a.prix} ${a.monnaie === 'or' ? 'billes d’or' : 'billes'}`}`,
      onclick: () => { if (a.possede) { if (a.mettre) { a.mettre(); sonner('etape'); ecranBoutique(ctx); } } else if (!a.horsVente) acheter(ctx, a); },
    }, fond, h('span', { class: 'article-nom' }, a.nom), a.note ? h('span', { class: 'article-note' }, a.note) : '', bouton);
  };
  const onglets = h('div', { class: 'onglets', role: 'tablist' }, RAYONS.map(([id, nom]) => h('button', {
    class: 'onglet theme-A', type: 'button', role: 'tab', 'aria-selected': String(rayon === id), onclick: () => { rayon = id; ecranBoutique(ctx); },
  }, nom)));
  ctx.montrer('La boutique', 'cabane theme-A', barre(ctx, 'La boutique', '#/cabane'), onglets,
    h('div', { class: 'cab-carte boutique defile' }, h('div', { class: 'articles' }, articles().map(carte))));
}

// ---------------------------------------------------------------------------
// Habiller son personnage

function ecranHabits(ctx) {
  const d = T.cabane(), animal = store.profil.avatar, tn = T.tenue();
  const vitrine = h('div', { class: 'vitrine' });
  persoVivant(vitrine, animal, tn, { mood: 'n' });
  const choix = (actif, label, contenu, onclick) => h('button', { class: 'choix habit', type: 'button', 'aria-pressed': String(actif), 'aria-label': label, onclick: () => { onclick(); sonner('etape'); T.enregistrer(); ecranHabits(ctx); } }, contenu);
  const titre = (t) => h('h2', { class: 'habits-titre' }, t);
  const mes = d.animaux.map((id) => choix(id === animal, nomAnimal(id), [dessinPerso(id, { skin: d.skins[id], acc: d.acc }, { vue: 'tete' }), h('span', null, nomAnimal(id))], () => store.changerAnimal(store.actif, id)));
  const cs = couleurs(animal).filter((k, i) => i === 0 || d.couleurs.includes(`${animal}:${k.id}`))
    .map((k, i) => choix((tn.skin || couleurs(animal)[0].id) === k.id, k.nom, [dessinPerso(animal, { skin: k.id, acc: d.acc }, { vue: 'tete' }), h('span', null, k.nom)], () => { d.skins[animal] = i === 0 ? undefined : k.id; }));
  const accs = accessoires();
  const parEndroit = ENDROITS.map(([slot, nomSlot]) => {
    const mes = accs.filter((a) => a.slot === slot && d.accOk.includes(a.id));
    if (!mes.length) return null;
    return [titre(nomSlot), h('div', { class: 'habits-rangee' },
      choix(d.acc[slot] === null || (d.acc[slot] === undefined), 'Rien', [h('span', { class: 'rien', 'aria-hidden': 'true' }, '∅'), h('span', null, 'Rien')], () => { d.acc[slot] = null; }),
      mes.map((a) => choix(d.acc[slot] === a.id, a.nom, [dessinPerso(animal, { skin: tn.skin, acc: { ...d.acc, [slot]: a.id } }, { vue: 'tete' }), h('span', null, a.nom)], () => { d.acc[slot] = a.id; })))];
  });
  ctx.montrer('Habiller', 'cabane theme-A', barre(ctx, 'Habiller', '#/cabane'),
    h('div', { class: 'habits' }, h('div', { class: 'cab-carte vitrine-carte' }, vitrine, h('p', { class: 'vitrine-nom' }, store.profil.nom)),
      h('div', { class: 'cab-carte habits-liste defile' },
        titre('Mon animal'), h('div', { class: 'habits-rangee' }, mes),
        titre('Couleur'), h('div', { class: 'habits-rangee' }, cs),
        parEndroit,
        h('button', { class: 'bouton clair', type: 'button', onclick: () => { rayon = 'habits'; ctx.aller('#/cabane/boutique'); } }, 'D’autres habits à la boutique'))));
}

// ---------------------------------------------------------------------------
// La phrase du jour : construite avec les étiquettes, puis écrite au tableau

function ecranPhrase(ctx) {
  const deja = T.phraseFaiteAujourdhui();
  const A = construireAtelier((texte, marquage) => {
    const g = T.ecrirePhrase(marquage || texte);
    sonner('win');
    if (g.billes) confetti(g.or ? 90 : 40);
    openOverlay((fermer) => h('div', { class: 'fenetre theme-A', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Ta phrase est au tableau' },
      h('h2', null, 'Ta phrase est au tableau !'),
      h('div', { class: 'tableau-apercu' }, motsDuTableau(marquage || texte)),
      g.billes ? h('p', null, `+${g.billes} `, h('span', { class: 'bille', 'aria-hidden': 'true' }), g.or ? [' et +1 ', h('span', { class: 'bille or', 'aria-hidden': 'true' }), ' : 5 phrases cette semaine !'] : '') : h('p', null, 'Tu as changé ta phrase du jour.'),
      h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: fermer }, 'Voir ma cabane')), { onClose: () => ctx.aller('#/cabane') });
  }, { ecrire: false });
  A.bouton.textContent = 'Écrire au tableau';
  const semaine = T.phrasesDeLaSemaine();
  const info = h('p', { class: 'cab-msg' }, deja ? 'Tu as déjà écrit ta phrase aujourd’hui. Tu peux la changer.' : `Chaque jour : +10 billes. Cette semaine : ${Math.min(semaine, 5)} / 5 phrases (5 = 1 bille d’or).`);
  ctx.montrer('La phrase du jour', 'atelier theme-A', barre(ctx, 'La phrase du jour', '#/cabane'), info,
    A.zone, h('div', { class: 'etabli' }, A.onglets, A.bac), h('footer', { class: 'pied' }, A.bouton));
}

// ---------------------------------------------------------------------------
// La galerie : les cabanes des autres profils de l'iPad

function ecranGalerie(ctx) {
  const d = T.cabane();
  const coeurs = d.recus.filter((r) => r.k === 'c').length, etoiles = d.recus.filter((r) => r.k === 'e').length;
  const autres = store.listeProfils().filter((p) => p.numero !== store.actif);
  const carte = (p) => {
    const c = T.cabaneDe(p.numero);
    const mini = piece(c, { id: p.avatar, tenue: T.tenue(p.avatar, c) });
    return h('button', { class: `choix galerie-carte theme-${p.theme}`, type: 'button', 'aria-label': `Visiter la cabane de ${p.nom}`, onclick: () => ctx.aller(`#/cabane/visite/${p.numero}`) },
      mini.el, h('span', { class: 'galerie-nom' }, dessinPerso(p.avatar, T.tenue(p.avatar, c), { vue: 'tete' }), p.nom), h('span', { class: 'article-note' }, NOM_TAILLE[c.taille]));
  };
  ctx.montrer('La galerie', 'cabane theme-A', barre(ctx, 'La galerie', '#/cabane'),
    h('p', { class: 'cab-msg' }, coeurs || etoiles ? `Les visiteurs t’ont laissé ${pluriel(coeurs, 'cœur')} et ${pluriel(etoiles, 'étoile')}.` : 'Visite les cabanes des autres élèves de cet iPad.'),
    h('div', { class: 'galerie' }, autres.map(carte)));
}

function ecranVisite(ctx, num) {
  const p = store.listeProfils()[num - 1];
  if (!p || num === store.actif) { ctx.aller('#/cabane/galerie'); return; }
  const c = T.cabaneDe(num);
  const salle = piece(c, { id: p.avatar, tenue: T.tenue(p.avatar, c) }, { vivant: true });
  const merci = h('p', { class: 'cab-msg', role: 'status' }, `Laisse un cœur ou une étoile à ${p.nom}.`);
  const laisser = (k) => () => { T.sticker(num, k); sonner('ok'); merci.textContent = k === 'c' ? `Tu as laissé un cœur à ${p.nom}.` : `Tu as laissé une étoile à ${p.nom}.`; };
  ctx.montrer(`Chez ${p.nom}`, 'cabane theme-A', barre(ctx, `Chez ${p.nom}`, '#/cabane/galerie'), merci, salle.el,
    h('footer', { class: 'pied cote' },
      h('button', { class: 'bouton rose', type: 'button', onclick: laisser('c') }, 'Un cœur'),
      h('button', { class: 'bouton', type: 'button', onclick: laisser('e') }, 'Une étoile')));
  salle.stage.addEventListener('click', (e) => { const k = salle.caseTouchee(e); if (k) salle.marcher(k.x, k.y); });
  ctx.quitter(() => salle.detruire());
}

// ---------------------------------------------------------------------------

/** Les écrans de la cabane. ctx : { montrer, aller, quitter(f) }. */
export function routeCabane(ctx, ecran, num) {
  if (ecran === 'coffres') return ecranCoffres(ctx);
  if (ecran === 'boutique') return ecranBoutique(ctx);
  if (ecran === 'habits') return ecranHabits(ctx);
  if (ecran === 'phrase') return ecranPhrase(ctx);
  if (ecran === 'galerie') return ecranGalerie(ctx);
  if (ecran === 'visite') return ecranVisite(ctx, Number(num));
  return ecranCabane(ctx);
}

/** Le texte du crayon « La Cabane » sur l'accueil. */
export function infoCabane() {
  const n = T.coffresAOuvrir();
  if (n && !T.tirelirePleine()) return `${pluriel(n, 'coffre')} !`;
  return `Coffre dans ${T.etoilesAvantCoffre()} ★`;
}
