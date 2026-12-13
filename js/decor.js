// Le décor derrière tous les écrans : ciel, nuages, collines et bulles de savon.
// Plusieurs plans (du flou au net) donnent la profondeur. Il ne gêne jamais le toucher.

import { h } from './dom.js';

const NUAGE = '<path d="M28 74a22 22 0 01-2-44 32 32 0 0160-9 24 24 0 0138 13 20 20 0 01-2 40z"/>';
export const nuage = (cls, style) => h('span', { class: `nuage ${cls}`, style, 'aria-hidden': 'true', html: `<svg viewBox="0 0 148 80" focusable="false">${NUAGE}</svg>` });

// gauche %, haut %, taille (vmax), plan (loin, milieu, pres), durée de flottement
const BULLES = [
  [4, 16, 8, 'loin', 13], [88, 9, 10, 'loin', 15], [72, 40, 6, 'loin', 12], [14, 58, 7, 'loin', 16],
  [1, 34, 11, 'milieu', 14], [91, 30, 9, 'milieu', 17], [18, 5, 4.5, 'milieu', 11], [81, 66, 5, 'milieu', 13],
  [-4, 72, 15, 'pres', 18], [90, 74, 17, 'pres', 20], [8, 49, 3, 'pres', 10], [94, 56, 3.5, 'pres', 12],
];

export function decor() {
  return h('div', { class: 'decor', 'aria-hidden': 'true' },
    h('span', { class: 'soleil' }),
    nuage('n1'), nuage('n2'), nuage('n3'),
    BULLES.slice(0, 4).map(bulle),
    h('div', { class: 'collines', html: `<svg viewBox="0 0 1200 360" preserveAspectRatio="none" focusable="false">
      <path class="c1" d="M0 150C150 40 300 50 470 130S800 220 960 110s200-40 240-10v260H0z"/>
      <path class="c2" d="M0 230C120 170 260 130 420 200s330 90 480 20 240-40 300-20v160H0z"/>
      <path class="c3" d="M0 300c180-70 360-60 560-10s430 30 640-40v110H0z"/></svg>` }),
    h('div', { class: 'fleurs' }, [6, 17, 31, 64, 78, 93].map((x, i) => fleur(`left:${x}%;bottom:${[7, 2, 4, 3, 6, 2][i]}%`, i))),
    BULLES.slice(4).map(bulle));
}

const bulle = ([x, y, t, plan, d], i) => h('i', { class: `savon ${plan}`, style: `left:${x}%;top:${y}%;width:${t}vmax;height:${t}vmax;animation-duration:${d}s;animation-delay:${-i * 2.3}s` });

const PETALES = ['#FF9CCB', '#C6A6FF', '#FFFFFF'];
export const fleur = (style, i = 0) => h('span', { class: 'fleur', style, 'aria-hidden': 'true', html: `<svg viewBox="0 0 60 90" focusable="false"><path d="M30 40q-4 26 0 50" stroke="#4DBB8B" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M30 72q16-2 20-16-18 0-20 16" fill="#5CCB9A"/><g fill="${PETALES[i % 3]}"><circle cx="30" cy="14" r="11"/><circle cx="44" cy="25" r="11"/><circle cx="39" cy="41" r="11"/><circle cx="21" cy="41" r="11"/><circle cx="16" cy="25" r="11"/></g><circle cx="30" cy="29" r="9" fill="#FFD65C"/></svg>` });

/** Petits décors posés au bord du chemin, du côté libre. */
export function bordDuChemin(n, x, y) {
  const style = `left:${x}px;top:${y}px`;
  const sorte = n % 4;
  if (sorte === 0) return nuage('bord', style);
  if (sorte === 1) return h('span', { class: 'grappe', style, 'aria-hidden': 'true' }, h('i', { class: 'savon' }), h('i', { class: 'savon' }), h('i', { class: 'savon' }));
  if (sorte === 2) return h('span', { class: 'bosquet', style, 'aria-hidden': 'true' }, fleur('left:0', n), fleur('left:38px;top:-16px', n + 1), fleur('left:78px;top:4px', n + 2));
  return h('span', { class: 'sucette', style, 'aria-hidden': 'true', html: '<svg viewBox="0 0 80 130" focusable="false"><path d="M40 60v66" stroke="#fff" stroke-width="9" stroke-linecap="round"/><circle cx="40" cy="40" r="36" fill="#FF9CCB"/><path d="M40 40c0-10 16-10 16 2s-18 20-30 10-8-34 12-36 38 14 34 34" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/><ellipse cx="26" cy="18" rx="10" ry="5" fill="#fff" opacity=".75" transform="rotate(-30 26 18)"/></svg>' });
}