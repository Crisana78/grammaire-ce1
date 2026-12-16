// Lecture suivie : pendant qu'une voix enregistrée lit la leçon, un trait lumineux avance sous
// les mots, comme le doigt d'un enfant. Le reste de la leçon est atténué pendant l'écoute.
// « ne … pas » peut aussi venir entourer le verbe d'un exemple, comme des lunettes.
//
// Le minutage (champ lecture de cours.js ou de parcours.js) est une liste de groupes de mots :
//   [début, fin, bloc, premier, dernier]       trait sous les mots premier → dernier du bloc
//                                               (dernier = -1 : jusqu'au bout du bloc)
//   [début, fin, 'np', bloc, [verbes], premier, dernier]
//                                               « ne » et « pas » entourent les verbes (numéros
//                                               de mots), le trait passe sur premier → dernier
//   [début, fin, 'dit', bloc, mot, mot…]        ces mots battent doucement (« le verbe est… »)
// Les temps sont en secondes dans le fichier audio. Les mots se comptent à partir de 0, dans
// l'ordre de l'écran ; seuls comptent les morceaux qui ont une lettre ou un chiffre (« → », « - »
// et la ponctuation seule ne comptent pas). Les blocs sont nommés par l'écran (app.js).

import { h } from './dom.js';

const MOT = /[\p{L}\d]/u;
const NS = 'http://www.w3.org/2000/svg';

/** Découpe le texte d'un bloc en mots (.lw) ; une phrase coloriée a déjà ses mots (.tk). */
function mots(bloc) {
  if (!bloc.dataset.lw) {
    bloc.dataset.lw = '1';
    const tks = bloc.querySelectorAll('.tk');
    if (tks.length) for (const tk of tks) tk.classList.add('lw');
    else {
      const textes = [];
      const marche = document.createTreeWalker(bloc, NodeFilter.SHOW_TEXT);
      while (marche.nextNode()) textes.push(marche.currentNode);
      for (const t of textes) {
        const morceaux = t.data.split(/([ \n\t]+)/); // l'espace insécable reste dans le mot
        if (morceaux.length === 1 && !t.data.trim()) continue;
        t.replaceWith(...morceaux.filter(Boolean).map((m) => (/^[ \n\t]+$/.test(m) ? m : h('span', { class: 'lw' }, m))));
      }
    }
  }
  return [...bloc.querySelectorAll('.lw')].filter((w) => !w.closest('.ins') && MOT.test(w.textContent));
}

/** Prépare la lecture suivie d'un écran. blocs : { nom: élément }. Renvoie { debut(horloge), fin(complet) }. */
export function lectureSuivie(blocs, groupes) {
  const liste = Object.values(blocs).filter(Boolean);
  const racines = new Set(liste.map((b) => b.parentElement));
  const mot = Object.fromEntries(Object.entries(blocs).filter(([, b]) => b).map(([k, b]) => [k, mots(b)]));
  for (const b of liste) b.classList.add('bloc-lu');

  // « ne … pas » : glissés autour du verbe, cachés jusqu'à leur tour
  const lunettes = [];
  for (const g of groupes.filter((x) => x[2] === 'np' && mot[x[3]])) {
    const bloc = blocs[g[3]];
    for (const i of g[4]) {
      const v = mot[g[3]][i];
      if (!v || v.previousElementSibling?.classList.contains('ins')) continue;
      const ne = h('span', { class: 'ins' }, h('span', { class: 'lw np ne' }, 'ne'));
      const pas = h('span', { class: 'ins' }, h('span', { class: 'lw np pas' }, 'pas'));
      v.before(ne);
      v.after(pas);
      lunettes.push({ bloc, v, ne, pas });
    }
    if (!bloc.querySelector(':scope > svg.lunettes')) {
      bloc.classList.add('avec-lunettes');
      bloc.append(document.createElementNS(NS, 'svg'));
      bloc.lastChild.setAttribute('class', 'lunettes');
      bloc.lastChild.setAttribute('aria-hidden', 'true');
    }
  }

  // Le temps de chaque mot, selon sa longueur
  const temps = new Map(); // mot → [[début, fin, groupe]…] (un mot peut être lu deux fois)
  const battent = []; // [mot, début, fin]
  groupes.forEach((g, gi) => {
    if (g[2] === 'dit') { for (const i of g.slice(4)) if (mot[g[3]]?.[i]) battent.push([mot[g[3]][i], g[0], g[1]]); return; }
    const np = g[2] === 'np';
    const nom = np ? g[3] : g[2];
    const ws = mot[nom];
    if (!ws) return;
    const [a, b] = np ? [g[5], g[6]] : [g[3], g[4]];
    let choix = ws.slice(a, b < 0 ? undefined : b + 1);
    if (np) { // les mots dans l'ordre de l'écran, avec « ne » et « pas »
      const tous = [...blocs[nom].querySelectorAll('.lw')].filter((w) => MOT.test(w.textContent));
      const de = tous.indexOf(choix[0]), a2 = tous.indexOf(choix[choix.length - 1]);
      choix = tous.slice(de, a2 + 1);
      if (choix[0]?.previousElementSibling?.classList.contains('ins')) choix.unshift(choix[0].previousElementSibling.firstChild); // « ne » quand le trait commence au verbe
      if (choix[choix.length - 1]?.nextElementSibling?.classList.contains('ins')) choix.push(choix[choix.length - 1].nextElementSibling.firstChild);
    }
    const poids = choix.map((w) => w.textContent.replace(/[^\p{L}\d]/gu, '').length + 1.5);
    const total = poids.reduce((x, y) => x + y, 0);
    let t = g[0];
    choix.forEach((w, i) => {
      const d = (g[1] - g[0]) * poids[i] / total;
      if (!temps.has(w)) temps.set(w, []);
      temps.get(w).push([t, t + d, gi]);
      t += d;
    });
  });
  for (const l of temps.values()) l.sort((x, y) => x[0] - y[0]);
  // les groupes dans l'ordre de l'audio : [début, bloc, numéro du groupe]
  const debuts = groupes.map((g, gi) => [g[0], g[2] === 'np' ? g[3] : g[2], gi]).filter((d) => groupes[d[2]][2] !== 'dit').sort((x, y) => x[0] - y[0]);

  // Quand « ne » et « pas » arrivent, la phrase ne doit pas prendre une ligne de plus :
  // on calcule ici de combien la réduire (elle rapetisse doucement au moment voulu).
  const lignes = (bloc) => new Set([...bloc.querySelectorAll('.tk')].map((w) => Math.round(w.getBoundingClientRect().bottom / 10))).size;
  function mesurer() {
    for (const bloc of new Set(lunettes.map((l) => l.bloc))) {
      const ins = [...bloc.querySelectorAll('.ins')];
      const avant = lignes(bloc);
      bloc.classList.add('mesure');
      ins.forEach((x) => x.classList.add('on'));
      let k = 1;
      while (k > 0.72 && lignes(bloc) > avant) { k -= 0.04; bloc.style.fontSize = `${k}em`; }
      bloc.style.fontSize = '';
      ins.forEach((x) => x.classList.remove('on'));
      void bloc.offsetWidth; // fixe l'état caché avant de rendre les animations, sinon « ne … pas » clignote
      bloc.classList.remove('mesure');
      bloc.dataset.serre = k < 1 ? k.toFixed(2) : '';
    }
  }

  let horloge = null;
  let boucle = 0;

  function dessiner() {
    for (const l of lunettes) {
      const svg = l.bloc.querySelector(':scope > svg.lunettes');
      if (!svg) continue;
      const on = l.ne.classList.contains('on') && l.pas.classList.contains('on');
      if (!l.forme) {
        l.forme = [0, 1, 2].map((i) => svg.appendChild(document.createElementNS(NS, i < 2 ? 'ellipse' : 'path')));
      }
      const r = svg.getBoundingClientRect();
      const k = r.width / (svg.clientWidth || r.width) || 1;
      const boite = (el) => { const b = el.getBoundingClientRect(); return { x: (b.left - r.left) / k, y: (b.top - r.top) / k, w: b.width / k, h: b.height / k }; };
      const a = boite(l.ne.firstChild), c = boite(l.pas.firstChild), m = boite(l.v);
      const [o1, o2, pont] = l.forme;
      const marge = parseFloat(getComputedStyle(l.ne.firstChild).fontSize) * 0.22 || 6; // suit la taille du texte
      for (const [o, b, vu] of [[o1, a, l.ne.classList.contains('on')], [o2, c, l.pas.classList.contains('on')]]) {
        o.setAttribute('cx', b.x + b.w / 2); o.setAttribute('cy', b.y + b.h / 2 + 1);
        o.setAttribute('rx', b.w / 2 + marge); o.setAttribute('ry', b.h / 2 + 3);
        o.style.opacity = vu ? 1 : 0;
      }
      const x1 = a.x + a.w / 2 + (a.w / 2 + marge) * 0.6, x2 = c.x + c.w / 2 - (c.w / 2 + marge) * 0.6, haut = Math.min(m.y, a.y) - 12;
      pont.setAttribute('d', `M${x1},${a.y + 2} C${x1 + 10},${haut} ${x2 - 10},${haut} ${x2},${c.y + 2}`);
      pont.style.opacity = on && Math.abs(a.y - c.y) < 4 ? 1 : 0;
    }
  }

  function image() {
    if (!liste.some((b) => b.isConnected)) return;
    if (horloge) {
      const t = horloge();
      const [, actif, groupe] = debuts.filter(([t0]) => t0 - 0.05 <= t).pop() ?? [];
      for (const [nom, b] of Object.entries(blocs)) b?.classList.toggle('dim', !!actif && nom !== actif);
      for (const [w, l] of temps) {
        // la lecture de ce mot qui compte maintenant : la dernière commencée (sinon la première)
        const [t0, t1, gi] = l.filter(([d]) => d - 0.05 <= t).pop() ?? l[0];
        w.style.setProperty('--p', Math.max(0, Math.min(1, (t - t0) / (t1 - t0))).toFixed(3));
        w.classList.toggle('cur', t >= t0 && t < t1 + 0.12);
        w.classList.toggle('lu', gi === groupe && t >= t1); // le trait reste sous le morceau en cours seulement
        if (w.classList.contains('np') && t >= l[0][0] - 0.4 && !w.parentElement.classList.contains('on')) {
          w.parentElement.classList.add('on');
          const bloc = w.closest('.avec-lunettes');
          if (bloc?.dataset.serre) bloc.style.fontSize = `${bloc.dataset.serre}em`;
        }
      }
      for (const [w, t0, t1] of battent) w.classList.toggle('dit', t >= t0 && t < t1);
    }
    if (lunettes.length) dessiner();
    boucle = requestAnimationFrame(image);
  }

  return {
    /** horloge() : le temps écoulé dans le fichier audio, en secondes. */
    debut(h0) {
      for (const l of lunettes) { l.ne.classList.remove('on'); l.pas.classList.remove('on'); l.bloc.style.fontSize = ''; }
      if (lunettes.length) mesurer();
      horloge = h0;
      for (const r of racines) r.classList.add('lecture');
      cancelAnimationFrame(boucle);
      image();
    },
    /** Fin de l'audio ou bouton « Arrêter » : le trait s'efface, les lunettes déjà posées restent. */
    fin() {
      horloge = null;
      for (const r of racines) r.classList.remove('lecture');
      for (const b of liste) b.classList.remove('dim');
      for (const w of temps.keys()) { w.classList.remove('cur', 'lu'); w.style.removeProperty('--p'); }
      for (const [w] of battent) w.classList.remove('dit');
    },
  };
}
