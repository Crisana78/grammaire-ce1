// La Cabane : l'onglet qui remplace l'Atelier.
//   #/cabane             la cabane (se promener, décorer) ; #/cabane/decorer : directement en décoration
//   #/cabane/coffres     ouvrir ses coffres (2 par jour au plus), depuis l'accueil
//   #/cabane/boutique    objets ; cabane (agrandir, murs, sol) ; habits ; animaux
//   #/cabane/habits      habiller son personnage, changer d'animal
//   #/cabane/phrase      la phrase du jour, écrite au tableau (bouton en haut de l'accueil)
//   #/cabane/galerie     les cabanes des autres profils de l'iPad ; #/cabane/visite/2
// La cabane est vue de 3/4 : chaque objet est posé sur une grille de cases (voir cabane-data.js).

import { h } from './dom.js';
import { store } from './store.js';
import { sonner, boutonIcone, openOverlay, confetti } from './ui.js';
import { TAILLES, OBJETS, PRIX_TAILLE, NOM_TAILLE, ORDRE_TAILLES, MURS, CADEAU, SOLS, TEINTES } from './cabane-data.js';
import * as T from './tresor.js';
import { DEPART, PRIX_DEPART, animaux, nomAnimal, couleurs, accessoires, PRIX_COULEUR, ENDROITS, svgPerso, dessinPerso, persoVivant } from './persos.js';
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

/**
 * Le sol de la pièce (une chaîne <svg> 944 × 510, posée sur le dessin des murs) :
 * type 'parquet' | 'carrelage' | 'moquette', teinte : un id de TEINTES.
 */
function svgSol(taille, type = 'parquet', teinte = 'miel') {
  const t = geo(taille), [dessus, ligne, gauche, droite, clair] = (TEINTES.find((x) => x.id === teinte) || TEINTES[0]).c;
  const P = (x, y) => t.P(x, y).map((v) => Math.round(v * 10) / 10).join(',');
  const e = Math.round(t.S * 3) / 10;
  const bas = (x, y) => { const [a, b] = t.P(x, y); return `${Math.round(a * 10) / 10},${Math.round((b + e) * 10) / 10}`; };
  const trait = 'stroke="#5b3fc0" stroke-width="3" stroke-linejoin="round"';
  const L = [
    `<polygon points="${P(0, t.D)} ${P(t.W, t.D)} ${bas(t.W, t.D)} ${bas(0, t.D)}" fill="${gauche}" ${trait}/>`,
    `<polygon points="${P(t.W, 0)} ${P(t.W, t.D)} ${bas(t.W, t.D)} ${bas(t.W, 0)}" fill="${droite}" ${trait}/>`,
    `<polygon points="${P(0, 0)} ${P(t.W, 0)} ${P(t.W, t.D)} ${P(0, t.D)}" fill="${dessus}" ${trait}/>`,
  ];
  const seg = (a, b, c, d, op, w = 2) => `<path d="M${P(a, b)}L${P(c, d)}" stroke="${ligne}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
  if (type === 'carrelage') {
    for (let y = 0; y < t.D; y++) for (let x = 0; x < t.W; x++) if ((x + y) % 2) L.push(`<polygon points="${P(x, y)} ${P(x + 1, y)} ${P(x + 1, y + 1)} ${P(x, y + 1)}" fill="${clair}"/>`);
    for (let y = 1; y < t.D; y++) L.push(seg(0, y, t.W, y, 0.6));
    for (let x = 1; x < t.W; x++) L.push(seg(x, 0, x, t.D, 0.6));
  } else if (type === 'moquette') {
    for (let y = 0; y < t.D * 2; y++) for (let x = 0; x < t.W * 2; x++) {
      const [a, b] = t.P((x + 0.25 + (y % 2) * 0.5) / 2, (y + 0.5) / 2);
      L.push(`<circle cx="${Math.round(a)}" cy="${Math.round(b)}" r="${Math.round(t.S * 0.05 * 10) / 10}" fill="${ligne}" opacity="0.35"/>`);
    }
    L.push(`<polygon points="${P(0.25, 0.25)} ${P(t.W - 0.25, 0.25)} ${P(t.W - 0.25, t.D - 0.25)} ${P(0.25, t.D - 0.25)}" fill="none" stroke="${clair}" stroke-width="3" opacity="0.7"/>`);
  } else {
    const n = Math.round(t.D / 0.75);
    for (let k = 1; k * 0.75 < t.D - 0.1; k++) L.push(seg(0, k * 0.75, t.W, k * 0.75, 0.55));
    for (let k = 0; k <= n; k++) {
      const y0 = k * 0.75, y1 = Math.min(t.D, y0 + 0.75);
      if (y1 - y0 < 0.2) continue;
      for (let x = (k % 2 ? 1.5 : 0.75) + (k % 3) * 0.5; x < t.W - 0.2; x += 2.25) L.push(seg(x, y0, x, y1, 0.45));
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 944 510" aria-hidden="true">${L.join('')}</svg>`;
}
/** Le fond d'une pièce : les murs (dessin) et le sol par-dessus. */
function fondPiece(taille, mur, sol, teinte, cls = 'cab-fond') {
  const f = h('div', { class: `${cls} fond-piece`, 'aria-hidden': 'true' }, h('img', { src: `${IMG}piece-${taille}-${mur}.svg`, alt: '' }));
  f.insertAdjacentHTML('beforeend', svgSol(taille, sol, teinte));
  return f;
}

/** La case sous un point de la pièce (coordonnées du dessin 944 × 510). */
function caseSous(t, px, py) {
  const u = (px - t.CX) / (t.S * 0.8660254), v = (py - t.OY) / (t.S * 0.5);
  return { x: Math.floor((u + v) / 2), y: Math.floor((v - u) / 2) };
}

/** Le dessin d'un objet est-il plein en ce point (u, v de 0 à 1) ? null si on ne peut pas savoir. */
const MASQUES = new Map();
function opaque(img, u, v, miroir) {
  let m = MASQUES.get(img.src);
  if (!m) {
    if (!img.complete || !img.naturalWidth) return null;
    try {
      const w = 120, hh = Math.max(1, Math.round((120 * img.naturalHeight) / img.naturalWidth));
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = hh;
      const g = cv.getContext('2d');
      g.drawImage(img, 0, 0, w, hh);
      m = { w, h: hh, a: g.getImageData(0, 0, w, hh).data };
    } catch { m = { echec: true }; }
    MASQUES.set(img.src, m);
  }
  if (m.echec) return null;
  const x = Math.min(m.w - 1, Math.max(0, Math.floor((miroir ? 1 - u : u) * m.w))), y = Math.min(m.h - 1, Math.max(0, Math.floor(v * m.h)));
  return m.a[(y * m.w + x) * 4 + 3] > 40;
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
    const base = fondPiece(d.taille, d.mur, d.sol, d.teinte);
    const boites = [];
    // un objet que l'on fait glisser est dessiné à sa place d'arrivée (etat.apercu)
    const A = etat.apercu;
    const vues = d.poses.map((p, i) => (A && A.ignore === i ? A.pose : p));
    if (A && A.ignore < 0) vues.push(A.pose);
    imgs = vues.map((p, i) => {
      const q = ob(p.id), [qx, qy] = t.P(p.x, p.y), m = !!p.r;
      const glisse = A && (A.ignore === i || (A.ignore < 0 && i === vues.length - 1));
      const img = h('img', {
        class: 'cab-objet' + (etat.sel === i ? ' choisi' : '') + (glisse ? ` glisse${A.ok ? '' : ' pas-ici'}` : ''), src: `${IMG}obj-${p.id}.svg`, alt: q.nom,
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
    // en décoration, le personnage s'efface : il ne cache plus les objets
    slot.style.cssText = `left:${Math.round(qx - aw / 2)}px;top:${Math.round(qy - aw * 0.92)}px;width:${aw}px;${etat.deco ? 'visibility:hidden' : ''}`;
    const L = [...etat.boites, { el: slot, x: etat.pos.x + 0.15, y: etat.pos.y + 0.15, w: 0.7, d: 0.7 }];
    ordre(L).forEach((b, i) => { b.el.style.zIndex = 10 + i; });
  }
  function dessinerGrille() {
    if (!etat.deco && !etat.cible) { grille.replaceChildren(); return; }
    const A = etat.apercu;
    const sel = A ? emp(A.pose) : etat.sel >= 0 && d.poses[etat.sel] ? emp(d.poses[etat.sel]) : null;
    const occ = new Set();
    d.poses.forEach((p, i) => { if (A && A.ignore === i) return; const E = emp(p); for (let y = E.y; y < E.y + E.d; y++) for (let x = E.x; x < E.x + E.w; x++) occ.add(`${x},${y}`); });
    const polys = [];
    for (let y = 0; y < t.D; y++) for (let x = 0; x < t.W; x++) {
      const dans = sel && x >= sel.x && x < sel.x + sel.w && y >= sel.y && y < sel.y + sel.d;
      const cible = etat.cible && etat.cible.x === x && etat.cible.y === y;
      // en glissant : les cases où l'objet peut aller sont vertes ; sa place est rose (violette s'il n'y tient pas)
      const fond = A ? (dans ? (A.ok ? 'rgba(255,111,174,.6)' : 'rgba(129,89,242,.45)') : A.places.has(`${x},${y}`) ? 'rgba(31,181,116,.32)' : 'rgba(255,255,255,.22)')
        : etat.deco ? (dans ? 'rgba(255,111,174,.55)' : occ.has(`${x},${y}`) ? 'rgba(129,89,242,.22)' : 'rgba(255,255,255,.38)') : cible ? 'rgba(255,111,174,.35)' : '';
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

  /** L'objet dessiné sous le doigt : le plus en avant dont le dessin est vraiment là (pas un coin transparent), ou -1. */
  const objetSous = (e) => {
    const L = imgs.map((img, i) => ({ img, i, z: Number(img.style.zIndex) || 0 })).sort((a, b) => b.z - a.z);
    let boite = -1;
    for (const { img, i } of L) {
      if (i >= d.poses.length) continue;
      const r = img.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) continue;
      const plein = opaque(img, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, !!d.poses[i].r);
      if (plein === true) return i;
      if (plein === null && boite < 0) boite = i; // dessin pas encore prêt : on garde la boîte
    }
    return boite;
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

export function bourse() {
  return h('span', { class: 'bourse', role: 'status', 'aria-label': `${pluriel(T.billes(), 'bille')}, ${pluriel(T.or(), 'bille')} d’or` },
    h('span', { class: 'bille', 'aria-hidden': 'true' }), h('b', null, T.billes()), h('span', { class: 'bille or', 'aria-hidden': 'true' }), h('b', null, T.or()));
}
const barre = (ctx, titre, retour, retourLabel = 'Retour') => h('header', { class: 'barre cab-barre' },
  boutonIcone('retour', retourLabel, () => ctx.aller(retour)), h('h1', null, titre), bourse());

const persoDuProfil = () => ({ id: store.profil.avatar, tenue: T.tenue() });

/** Les annonces de gains (5 jours joués…), une fenêtre à la fois. */
export function montrerAnnonces() {
  const a = T.annonces();
  if (!a.length) return;
  sonner('win');
  openOverlay((fermer) => h('div', { class: 'fenetre theme-A', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Bravo' },
    h('h2', null, 'Bravo !'), a.map((t) => h('p', null, t)),
    h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: fermer }, 'Super !')));
}

// ---------------------------------------------------------------------------
// Tutoriel de Cimo : la première fois, sur l'accueil. Il explique le jeu, l'enfant choisit son
// personnage, puis Cimo lui offre un premier coffre avec un objet pour sa cabane (vide au départ).

export function tutoriel(ctx) {
  const L = store.limite;
  const etapes = [
    'Salut, moi c’est Cimo\u00a0! Je vais te montrer comment ça marche.',
    L ? `Joue dans les chemins pour gagner des étoiles. Chaque jour, tu peux faire ${L} nouveaux niveaux dans chaque chemin.` : 'Joue dans les chemins pour gagner des étoiles.',
    `Chaque jour, toutes les ${T.ETOILES_PAR_COFFRE} étoiles gagnées, tu débloques un coffre plein de billes, jusqu’à ${T.COFFRES_PAR_JOUR} coffres par jour.`,
    'Et chaque jour, ton personnage a un souhait\u00a0: joue un niveau du chemin qu’il te demande pour gagner 10 billes.',
    'Avec tes billes, tu achètes des objets pour décorer ta cabane. Pour l’instant, elle est toute vide\u00a0!',
    'Chaque jour, écris aussi la phrase du jour\u00a0: elle te rapporte 10 billes.',
    'Maintenant, choisis ton personnage. C’est lui qui vivra dans ta cabane\u00a0!',
  ];
  let i = 0;
  let choix = DEPART.includes(store.profil.avatar) ? store.profil.avatar : DEPART[0];
  let cadeau = null; // null : pas encore ; 'ferme' ; puis l'objet reçu
  openOverlay((fermer) => {
    const boite = h('div', { class: 'fenetre theme-A tuto', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Cimo te montre le jeu' });
    const cimo = h('div', { class: 'tuto-cimo' });
    persoVivant(cimo, 'cimo', {}, { mood: 'n' })?.play('wave');
    const suite = (texte, f, cls = 'vert') => h('button', { class: `bouton ${cls}`, type: 'button', 'data-autofocus': true, onclick: () => { sonner('ok'); f(); } }, texte);
    const dessinerEtape = () => {
      if (cadeau) {
        const ferme = cadeau === 'ferme';
        const coffre = h('div', { class: 'coffre-dessin dore', html: `<span class="coffre-rayons"></span>${COFFRE(true)}<span class="coffre-pop"></span>` });
        const ouvrir = suite('Ouvrir le coffre', () => {
          ouvrir.disabled = true;
          const vite = matchMedia('(prefers-reduced-motion: reduce)').matches;
          coffre.classList.add('ouvre');
          setTimeout(() => coffre.classList.add('serre'), vite ? 0 : 650);
          setTimeout(() => { coffre.classList.add('eclate'); sonner('win'); confetti(60); }, vite ? 0 : 970);
          setTimeout(() => { cadeau = T.ouvrirCadeau() || CADEAU; dessinerEtape(); }, vite ? 0 : 1350);
        }, 'rose');
        boite.replaceChildren(
          h('div', { class: 'tuto-haut' }, cimo, h('p', { class: 'bulle-cimo' }, ferme ? 'Pour bien commencer, je t’offre un coffre\u00a0!' : `Un ${OBJETS[cadeau].nom.toLowerCase()}\u00a0! Va vite le poser dans ta cabane.`)),
          ferme ? coffre : h('div', { class: 'cadeau-objet' }, h('img', { src: `${IMG}obj-${cadeau}.svg`, alt: OBJETS[cadeau].nom })),
          ferme ? ouvrir : h('div', { class: 'rangee' },
            suite('Plus tard', () => fermer(), 'clair'),
            suite('Aller dans ma cabane', () => { fermer(); ctx.aller('#/cabane/decorer'); })));
        return;
      }
      const dernier = i === etapes.length - 1;
      boite.replaceChildren(
        h('div', { class: 'tuto-haut' }, cimo, h('p', { class: 'bulle-cimo' }, etapes[i])),
        dernier ? h('div', { class: 'tuto-choix', role: 'radiogroup', 'aria-label': 'Choisis ton personnage' }, DEPART.map((id) => h('button', {
          class: 'choix', type: 'button', role: 'radio', 'aria-checked': String(id === choix), 'aria-label': nomAnimal(id),
          onclick: () => { choix = id; sonner('etape'); dessinerEtape(); },
        }, dessinPerso(id, {}, { vue: 'tete' }), h('span', null, nomAnimal(id))))) : '',
        suite(dernier ? `Je choisis : ${nomAnimal(choix)}` : 'Suite', () => {
          if (!dernier) { i++; dessinerEtape(); return; }
          const d = T.cabane();
          store.changerAnimal(store.actif, choix);
          d.animaux = [choix];
          d.tuto = true;
          T.enregistrer();
          cadeau = d.cadeau ? null : 'ferme';
          if (cadeau) dessinerEtape(); else fermer();
        }));
    };
    dessinerEtape();
    return boite;
  }, { onClose: () => { if (!T.cabane().tuto) { T.cabane().tuto = true; T.enregistrer(); } ctx.redessiner?.(); } });
}

// ---------------------------------------------------------------------------
// La cabane

function ecranCabane(ctx, decorer = false) {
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
    dire(i >= 0 ? `Fais glisser ${nom(d.poses[i].id)}, ou touche une case. Tu peux aussi le tourner ou le ranger.` : 'Fais glisser un objet pour le déplacer, ou choisis un objet en bas.');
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
    salle.el.classList.toggle('deco', deco);
    dire(deco ? 'Fais glisser un objet pour le déplacer. Touche-le pour le tourner ou le ranger.' : 'Touche le sol pour promener ton personnage.');
    dessinerPied();
  }

  function dessinerPied() {
    if (!deco) {
      const action = (texte, hash, cls = '', extra = '') => h('button', { class: `bouton cab-action ${cls}`, type: 'button', onclick: () => ctx.aller(hash) }, texte, extra);
      pied.replaceChildren(
        h('button', { class: 'bouton cab-action rose', type: 'button', onclick: () => basculer(true) }, 'Décorer', d.inv.length ? h('span', { class: 'pastille', 'aria-label': `${d.inv.length} objet${d.inv.length > 1 ? 's' : ''} à poser` }, d.inv.length) : ''),
        h('button', { class: 'bouton cab-action vert', type: 'button', onclick: () => { rayon = 'objets'; ctx.aller('#/cabane/boutique'); } }, 'Boutique'),
        action('Habiller', '#/cabane/habits'),
        action('Galerie', '#/cabane/galerie'));
      return;
    }
    const inv = d.inv.map((id, i) => h('button', {
      class: 'choix cab-inv', type: 'button', 'aria-pressed': String(sel?.k === 'inv' && sel.i === i), 'aria-label': ob(id).nom,
      onclick: () => { if (ignorerClic) return; sel = { k: 'inv', i }; salle.maj({ sel: -1 }); dire(`Fais glisser ${nom(id)} dans la pièce, ou touche une case.`); dessinerPied(); },
      onpointerdown: (e) => { e.preventDefault(); glisserDuSac(e, i); },
    }, h('img', { src: `${IMG}obj-${id}.svg`, alt: '' })));
    const posee = sel?.k === 'pose';
    pied.replaceChildren(
      h('div', { class: 'cab-inventaire defile', role: 'group', 'aria-label': 'Mes objets' }, h('span', { class: 'cab-inv-titre' }, 'Mes objets'),
        inv.length ? inv : h('span', { class: 'cab-vide' }, 'Achète des objets à la boutique (onglet Objets)\u00a0: ils arrivent ici.')),
      h('div', { class: 'cab-outils' },
        h('button', { class: 'bouton clair', type: 'button', disabled: !posee, onclick: pivoter }, 'Tourner'),
        h('button', { class: 'bouton clair', type: 'button', disabled: !posee, onclick: ranger }, 'Ranger'),
        h('button', { class: 'bouton vert', type: 'button', onclick: () => basculer(false) }, 'Fini')));
  }

  // ---- glisser un objet du doigt (ou de la souris) : les cases où on peut le lâcher s'allument en vert
  let glisse = null; // { id, r, ignore, ox, oy, x0, y0, bouge, cle }
  let ignorerClic = false;
  const placeDe = (g, c) => { const o = ob(g.id), x = c.x - g.ox, y = c.y - g.oy; return { x: o.mur && g.r ? 0 : x, y: o.mur && !g.r ? 0 : y }; };
  function commencer(e, g) {
    glisse = { ...g, x0: e.clientX, y0: e.clientY, bouge: false, cle: '' };
    const places = new Set();
    for (let y = -4; y < t().D + 4; y++) for (let x = -4; x < t().W + 4; x++) {
      const q = placeDe(glisse, { x, y });
      if (x >= 0 && y >= 0 && x < t().W && y < t().D && libre(g.id, q.x, q.y, g.r, g.ignore)) places.add(`${x},${y}`);
    }
    glisse.places = places;
    try { e.target.setPointerCapture?.(e.pointerId); } catch { /* sans importance */ }
  }
  function suivre(e) {
    if (!glisse) return;
    if (!glisse.bouge && Math.hypot(e.clientX - glisse.x0, e.clientY - glisse.y0) < 10) return;
    // depuis « Mes objets », glisser de côté fait défiler la liste : on ne prend l'objet qu'en montant
    if (!glisse.bouge && glisse.ignore < 0 && Math.abs(e.clientX - glisse.x0) > 2 * Math.abs(e.clientY - glisse.y0)) { glisse = null; return; }
    if (!glisse.bouge) { glisse.bouge = true; sel = null; dire('Glisse-le sur une case verte, puis lâche-le.'); }
    e.preventDefault();
    const c = salle.caseTouchee(e);
    const cle = c ? `${c.x},${c.y}` : 'dehors';
    if (cle === glisse.cle) return;
    glisse.cle = cle;
    if (!c) { salle.maj({ apercu: null, sel: -1 }); return; }
    const q = placeDe(glisse, c);
    const pose = glisse.r ? { id: glisse.id, x: q.x, y: q.y, r: true } : { id: glisse.id, x: q.x, y: q.y };
    const ok = glisse.places.has(cle);
    salle.maj({ apercu: { pose, ok, ignore: glisse.ignore, places: glisse.places }, sel: -1 });
  }
  function lacher(e) {
    if (!glisse) return;
    const g = glisse;
    glisse = null;
    if (!g.bouge) return; // un simple toucher : le clic s'en occupe
    ignorerClic = true;
    setTimeout(() => { ignorerClic = false; }, 50);
    const A = salle.etat.apercu;
    if (A && A.ok) {
      if (g.ignore >= 0) d.poses[g.ignore] = A.pose;
      else { d.poses.push(A.pose); d.inv.splice(g.inv, 1); }
      sonner('etape');
      T.enregistrer();
      sel = null;
      salle.maj({ apercu: null, sel: -1 });
      dire(g.ignore >= 0 ? 'Déplacé ! Fais glisser un autre objet, ou touche-le pour le tourner.' : 'Bien placé ! Fais glisser un objet pour le déplacer.');
      dessinerPied();
    } else {
      salle.maj({ apercu: null, sel: -1 });
      if (A) sonner('indice');
      dire('Il ne tient pas ici. Essaie sur une case verte.');
    }
  }
  salle.stage.addEventListener('pointerdown', (e) => {
    if (!deco) return;
    const i = salle.objetSous(e);
    if (i < 0) return;
    const p = d.poses[i], c = salle.caseTouchee(e) || { x: p.x, y: p.y };
    const E = emp(p);
    commencer(e, { id: p.id, r: !!p.r, ignore: i, ox: Math.min(Math.max(c.x - p.x, 0), E.w - 1), oy: Math.min(Math.max(c.y - p.y, 0), E.d - 1) });
  });
  addEventListener('pointermove', suivre, { passive: false });
  addEventListener('pointerup', lacher);
  addEventListener('pointercancel', lacher);
  ctx.quitter(() => { removeEventListener('pointermove', suivre); removeEventListener('pointerup', lacher); removeEventListener('pointercancel', lacher); salle.detruire(); });
  /** Glisser un objet de « Mes objets » vers la pièce. */
  const glisserDuSac = (e, i) => {
    const id = d.inv[i], o = ob(id);
    commencer(e, { id, r: false, ignore: -1, inv: i, ox: o.mur ? Math.floor(o.w / 2) : Math.floor(o.w / 2), oy: o.mur ? 0 : Math.floor(o.d / 2) });
  };

  salle.stage.addEventListener('click', (e) => {
    if (ignorerClic) return;
    if (deco && !sel) { const i = salle.objetSous(e); if (i >= 0) { sonner('etape'); choisirPose(i); return; } }
    const c = salle.caseTouchee(e);
    if (!c) return;
    if (deco) poser(c.x, c.y);
    else salle.marcher(c.x, c.y);
  });
  dessinerPied();
  ctx.montrer('La Cabane', 'cabane theme-A', barre(ctx, 'Ma cabane', '#/', 'Retour à l’accueil'), msg, salle.el, pied);
  if (decorer || (!d.poses.length && d.inv.length)) basculer(true);
  else if (!d.poses.length) dire('Ta cabane est vide. Achète des objets à la boutique pour la décorer !');
  montrerAnnonces();
}

// ---------------------------------------------------------------------------
// Les coffres

/** Un petit coffre (accueil, série de 5). */
export const MINI = (dore) => `<svg viewBox="0 0 40 34" aria-hidden="true"><rect x="4" y="15" width="32" height="16" rx="4" fill="${dore ? '#F2B829' : '#C9863F'}" stroke="#5b3fc0" stroke-width="2.5"/><path d="M4 17 Q4 4 20 4 Q36 4 36 17 Z" fill="${dore ? '#FFD45E' : '#E0A458'}" stroke="#5b3fc0" stroke-width="2.5" stroke-linejoin="round"/><rect x="16" y="14" width="8" height="9" rx="2" fill="#FFE07A" stroke="#5b3fc0" stroke-width="2"/><path d="M11 8 Q14 6.5 17 6.3" stroke="#fff" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".6"/></svg>`;
/** La coche verte d'un coffre déjà ouvert. */
export const COCHE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1FB574" stroke="#fff" stroke-width="2"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export const COFFRE = (dore) => {
  const u = dore ? 'd' : 'n'; // deux coffres peuvent être à l'écran : des identifiants à eux
  const corps = dore ? '#F2B829' : '#C9863F', couv = dore ? '#FFD45E' : '#E0A458', sangle = dore ? '#FFF3B8' : '#FFD24A';
  return `<svg viewBox="0 0 260 210" role="img" aria-label="${dore ? 'Un coffre doré' : 'Un coffre'}">
<defs><clipPath id="cfc${u}"><path d="M30 104 Q30 30 130 30 Q230 30 230 104 Z"/></clipPath><clipPath id="cfb${u}"><rect x="30" y="96" width="200" height="94" rx="18"/></clipPath>
<radialGradient id="cfl${u}"><stop offset="0" stop-color="#FFFBE0"/><stop offset=".5" stop-color="#FFE27A"/><stop offset="1" stop-color="#FFE27A" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="130" cy="196" rx="100" ry="10" fill="rgba(59,35,80,.18)"/>
<ellipse class="coffre-lueur" cx="130" cy="98" rx="110" ry="60" fill="url(#cfl${u})"/>
<g class="coffre-corps">
<rect x="30" y="96" width="200" height="94" rx="18" fill="${corps}"/>
<g clip-path="url(#cfb${u})"><rect x="66" y="90" width="18" height="110" fill="${sangle}" stroke="#5b3fc0" stroke-width="4"/><rect x="176" y="90" width="18" height="110" fill="${sangle}" stroke="#5b3fc0" stroke-width="4"/>
<rect x="20" y="96" width="220" height="16" fill="#FFB800" stroke="#5b3fc0" stroke-width="4"/></g>
<rect x="30" y="96" width="200" height="94" rx="18" fill="none" stroke="#5b3fc0" stroke-width="6"/>
<rect x="110" y="98" width="40" height="46" rx="10" fill="#FFE07A" stroke="#5b3fc0" stroke-width="5"/>
<circle cx="130" cy="116" r="6" fill="#5b3fc0"/>
</g>
<g class="coffre-couvercle">
<path d="M30 104 Q30 30 130 30 Q230 30 230 104 Z" fill="${couv}"/>
<g clip-path="url(#cfc${u})"><rect x="66" y="20" width="18" height="90" fill="${sangle}" stroke="#5b3fc0" stroke-width="4"/><rect x="176" y="20" width="18" height="90" fill="${sangle}" stroke="#5b3fc0" stroke-width="4"/></g>
<path d="M30 104 Q30 30 130 30 Q230 30 230 104 Z" fill="none" stroke="#5b3fc0" stroke-width="6" stroke-linejoin="round"/>
<path d="M98 46 Q112 41 124 40" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".55"/>
</g>
</svg>`;
};

/**
 * L'ouverture d'un coffre, sans changer d'écran : le couvercle se soulève, une lumière brille,
 * le coffre se contracte puis éclate (pop) ; les billes s'envolent vers le compteur en haut,
 * qui monte une bille après l'autre. Le personnage, au-dessus, sourit et sautille.
 * zone : l'élément du coffre ; g : { billes, or } ; perso : l'élément du personnage. Renvoie une promesse.
 */
export function animerCoffre(zone, g, perso) {
  const bourseEl = document.querySelector('.bourse');
  const [nb, no] = bourseEl ? [...bourseEl.querySelectorAll('b')] : [];
  const avant = { billes: T.billes() - g.billes, or: T.or() - g.or };
  const fini = () => { if (nb) nb.textContent = T.billes(); if (no) no.textContent = T.or(); };
  perso?.classList.add('sautille');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { fini(); zone.classList.add('eclate'); return Promise.resolve(); }
  if (nb) nb.textContent = avant.billes;
  if (no) no.textContent = avant.or;
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  return (async () => {
    zone.classList.add('ouvre'); //       0,0 s : le couvercle se soulève, la lumière sort
    sonner('etape');
    await attendre(650);
    zone.classList.add('serre'); //       0,65 s : le coffre se contracte
    await attendre(320);
    zone.classList.add('eclate'); //      0,97 s : pop !
    sonner('win');
    confetti(g.or ? 70 : 30);
    // les billes partent du coffre vers le compteur
    const r0 = zone.getBoundingClientRect();
    const x0 = r0.left + r0.width / 2, y0 = r0.top + r0.height * 0.55;
    const vol = (cible, classe, n, compteur, depart) => {
      if (!cible) return [];
      const rc = cible.getBoundingClientRect();
      return Array.from({ length: n }, (_, i) => new Promise((ok) => {
        const bi = h('span', { class: `bille volante ${classe}`, 'aria-hidden': 'true' });
        document.body.append(bi);
        const ang = (i / n) * Math.PI * 2, rx = Math.cos(ang) * (60 + Math.random() * 50), ry = Math.sin(ang) * (40 + Math.random() * 40) - 40;
        const xf = rc.left + rc.width / 2 - x0, yf = rc.top + rc.height / 2 - y0;
        const anim = bi.animate([
          { transform: `translate(${x0}px, ${y0}px) scale(0.4)`, opacity: 0 },
          { transform: `translate(${x0 + rx}px, ${y0 + ry}px) scale(1.25)`, opacity: 1, offset: 0.3 },
          { transform: `translate(${x0 + rx * 0.6 + xf * 0.5}px, ${y0 + yf * 0.5 - 60}px) scale(1)`, opacity: 1, offset: 0.65 },
          { transform: `translate(${x0 + xf}px, ${y0 + yf}px) scale(0.7)`, opacity: 0.9 },
        ], { duration: 900 + Math.random() * 250, delay: i * 70, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' });
        anim.onfinish = () => {
          bi.remove();
          if (compteur) compteur.textContent = String(Math.min(depart.fin, depart.v + Math.round(((i + 1) / n) * (depart.fin - depart.v))));
          bourseEl?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 160 });
          if (i % 3 === 0) sonner('ok');
          ok();
        };
      }));
    };
    const billesVol = vol(bourseEl?.querySelector('.bille:not(.or)'), '', 12, nb, { v: avant.billes, fin: T.billes() });
    const orVol = g.or ? vol(bourseEl?.querySelector('.bille.or'), 'or', 1, no, { v: avant.or, fin: T.or() }) : [];
    await Promise.all([...billesVol, ...orVol]);
    fini();
    setTimeout(() => perso?.classList.remove('sautille'), 1600);
  })();
}

function ecranCoffres(ctx) {
  const n = T.coffresAOuvrir();
  const corps = h('div', { class: 'cab-carte coffres' });
  const serie = T.rangDansLaSerie();
  // la série de 5 : quatre petits coffres, puis le coffre doré, plus grand ; une coche verte sur ceux déjà ouverts
  const pastilles = (k) => h('div', { class: 'serie', role: 'img', 'aria-label': `${k} coffre${k > 1 ? 's' : ''} ouvert${k > 1 ? 's' : ''} sur 5. Le 5e coffre est doré.` },
    Array.from({ length: 5 }, (_, i) => h('span', { class: 'serie-coffre' + (i < k ? ' faite' : '') + (i === 4 ? ' doree' : '') + (i === k ? ' prochain' : ''), html: MINI(i === 4) + (i < k ? `<span class="serie-coche">${COCHE}</span>` : '') })),
    h('span', { class: 'serie-texte' }, 'Le 5e est en or\u00a0!'));
  const tous = T.tousDebloques();
  const p = persoDuProfil();
  const perso = h('div', { class: 'coffre-perso' }, dessinPerso(p.id, p.tenue, { mood: 'n' }));
  const coffre = h('div', { class: 'coffre-dessin' + (T.prochainDore() ? ' dore' : ''), html: `<span class="coffre-rayons"></span>${COFFRE(T.prochainDore())}<span class="coffre-pop"></span>` });
  const titre = h('h2', null, n ? `Tu as ${pluriel(n, 'coffre')} à ouvrir.` : 'Pas de coffre à ouvrir pour l’instant.');
  const prochain = () => (T.tousDebloques() ? 'Tu as débloqué tous tes coffres pour aujourd’hui\u00a0! Tu peux continuer à t’entraîner.'
    : `Encore ${pluriel(T.etoilesAvantCoffre(), 'étoile')} aujourd’hui pour le prochain coffre (${T.COFFRES_PAR_JOUR} coffres par jour).`);
  const conseil = h('p', { class: 'conseil' }, prochain());
  const serieEl = pastilles(serie);
  const boutons = h('div', { class: 'pile-boutons' });
  const ouvrir = h('button', { class: 'bouton rose geant', type: 'button', disabled: !n, onclick: async () => {
    const g = T.ouvrirCoffre();
    if (!g) return;
    ouvrir.disabled = true;
    perso.replaceChildren(dessinPerso(p.id, p.tenue, { mood: 'g' }));
    await animerCoffre(coffre, g, perso);
    coffre.append(h('span', { class: 'gain gain-coffre' }, `+${g.billes} `, h('span', { class: 'bille', 'aria-hidden': 'true' }), g.or ? [' +1 ', h('span', { class: 'bille or', 'aria-hidden': 'true' })] : ''));
    const reste = T.coffresAOuvrir();
    titre.textContent = g.or ? `Coffre doré ! ${g.billes} billes et 1 bille d’or.` : `Bravo ! Tu as gagné ${g.billes} billes.`;
    conseil.textContent = reste ? '' : prochain();
    serieEl.replaceWith(pastilles(T.rangDansLaSerie() || (g.or ? 5 : 0)));
    boutons.replaceChildren(
      reste ? h('button', { class: 'bouton rose', type: 'button', onclick: () => ecranCoffres(ctx) }, `Ouvrir le suivant (${reste})`) : '',
      h('button', { class: 'bouton', type: 'button', onclick: () => ctx.aller('#/cabane') }, 'Aller dans ma cabane'),
      h('button', { class: 'bouton clair', type: 'button', onclick: () => ctx.aller('#/') }, 'Retour à l’accueil'));
    boutons.querySelector('button')?.focus();
  } }, 'Ouvrir le coffre');
  boutons.append(ouvrir);
  corps.append(serieEl, h('div', { class: 'coffre-scene' }, perso, coffre), titre, conseil, boutons);
  ctx.montrer('Mes coffres', 'cabane theme-A', barre(ctx, 'Mes coffres', '#/', 'Retour à l’accueil'), corps);
}

// ---------------------------------------------------------------------------
// La boutique

let rayon = 'objets';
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
  const mini = (taille, mur, sol, teinte) => () => fondPiece(taille, mur, sol, teinte, 'fond-mini');
  if (rayon === 'cabane') {
    // la pièce elle-même : agrandir, murs, type et couleur du sol
    const L = [];
    const i = ORDRE_TAILLES.indexOf(d.taille), suivante = ORDRE_TAILLES[i + 1];
    if (suivante) {
      L.push({ nom: `Agrandir : ${NOM_TAILLE[suivante].toLowerCase()}`, note: `${TAILLES[suivante].W} × ${TAILLES[suivante].D} cases`, prix: PRIX_TAILLE[suivante], monnaie: 'or',
        image: mini(suivante, d.mur, d.sol, d.teinte), donner: () => { d.taille = suivante; } });
    }
    const option = (nom, possede, actif, prix, image, donner, mettre) => ({
      nom, note: possede ? (actif ? 'Dans ta cabane' : 'Touche pour le mettre') : '', prix, monnaie: 'billes', possede, image, donner, mettre: () => { mettre(); T.enregistrer(); },
    });
    const parPrix = (a, b) => a.prix - b.prix;
    const murs = MURS.filter((m) => m.prix || d.mur !== 'lilas')
      .map((m) => option(m.nom, d.murs.includes(m.id), d.mur === m.id, m.prix, mini(d.taille, m.id, d.sol, d.teinte), () => { d.murs.push(m.id); d.mur = m.id; }, () => { d.mur = m.id; }));
    const sols = SOLS.filter((x) => x.prix || d.sol !== 'parquet')
      .map((x) => option(x.nom, d.sols.includes(x.id), d.sol === x.id, x.prix, mini(d.taille, d.mur, x.id, d.teinte), () => { d.sols.push(x.id); d.sol = x.id; }, () => { d.sol = x.id; }));
    const teintes = TEINTES.filter((x) => x.prix || d.teinte !== 'miel')
      .map((x) => option(`Sol ${x.nom}`, d.teintes.includes(x.id), d.teinte === x.id, x.prix, mini(d.taille, d.mur, d.sol, x.id), () => { d.teintes.push(x.id); d.teinte = x.id; }, () => { d.teinte = x.id; }));
    return [
      ...(L.length ? [{ titre: 'Agrandir' }, ...L] : []),
      { titre: 'Les murs' }, ...murs.sort(parPrix),
      { titre: 'Le sol' }, ...sols.sort(parPrix),
      { titre: 'La couleur du sol' }, ...teintes.sort(parPrix),
    ];
  }
  if (rayon === 'objets') {
    return Object.entries(OBJETS).filter(([, o]) => o.prix > 0).sort((a, b) => a[1].prix - b[1].prix).map(([id, o]) => {
      const n = d.poses.filter((p) => p.id === id).length + d.inv.filter((x) => x === id).length;
      return { nom: o.nom, note: n ? `Tu en as ${n}` : o.mur ? 'Au mur' : o.sol ? 'Au sol' : `${o.w} × ${o.d} case${o.w * o.d > 1 ? 's' : ''}`, prix: o.prix, monnaie: 'billes',
        image: () => h('img', { src: `${IMG}obj-${id}.svg`, alt: '' }), donner: () => { d.inv.unshift(id); } };
    });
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
    nom: a.nom, note: d.animaux.includes(a.id) ? (a.id === animal ? 'C’est toi !' : 'Touche pour le prendre') : '',
    prix: a.prix || PRIX_DEPART, monnaie: 'or', possede: d.animaux.includes(a.id),
    image: () => dessinPerso(a.id, { acc: d.acc }, { vue: 'tete' }),
    donner: () => { d.animaux.push(a.id); store.changerAnimal(store.actif, a.id); },
    mettre: () => { store.changerAnimal(store.actif, a.id); },
  }));
}

function ecranBoutique(ctx) {
  const RAYONS = [['cabane', 'Cabane'], ['objets', 'Objets'], ['habits', 'Habits'], ['animaux', 'Animaux']];
  const carte = (a) => {
    if (a.titre) return h('h2', { class: 'articles-titre' }, a.titre);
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
      h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: fermer }, 'Super !')), { onClose: () => ctx.aller('#/') });
  }, { ecrire: false });
  A.bouton.textContent = 'Écrire au tableau';
  const semaine = T.phrasesDeLaSemaine();
  const info = h('p', { class: 'cab-msg' }, deja ? 'Tu as déjà écrit ta phrase aujourd’hui. Tu peux la changer.' : `Chaque jour : +10 billes. Cette semaine : ${Math.min(semaine, 5)} / 5 phrases (5 = 1 bille d’or).`);
  ctx.montrer('La phrase du jour', 'atelier theme-A', barre(ctx, 'La phrase du jour', '#/', 'Retour à l’accueil'), info,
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
  return ecranCabane(ctx, ecran === 'decorer');
}

/** Le texte du crayon « La Cabane » sur l'accueil : les objets à poser, sinon rien. */
export function infoCabane() {
  const n = T.cabane().inv.length;
  return n ? `${n} à poser` : '';
}
