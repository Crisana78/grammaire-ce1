// Éléments d'interface partagés : mascotte, sons, voix, bulle d'aide, confettis.

import { h } from './dom.js';
import { store } from './store.js';
import { stopVoice } from './voice.js';

// --- Mascotte « Bulle » -------------------------------------------------------
let mascotId = 0;

export function mascot(mood = 'happy', cls = '') {
  const id = `mg${++mascotId}`;
  return h('span', {
    class: `mascot ${cls}`,
    'data-mood': mood,
    'aria-hidden': 'true',
    html: `<svg viewBox="0 0 120 120" focusable="false">
  <defs><radialGradient id="${id}" cx="36%" cy="30%" r="78%">
    <stop offset="0" stop-color="#FFD6EA"/><stop offset=".5" stop-color="#FF86BC"/><stop offset="1" stop-color="#EA5A9C"/>
  </radialGradient></defs>
  <ellipse cx="60" cy="114" rx="32" ry="4.5" fill="#3B2350" opacity=".10"/>
  <circle cx="60" cy="60" r="50" fill="url(#${id})"/>
  <ellipse cx="40" cy="31" rx="15" ry="8" fill="#fff" opacity=".8" transform="rotate(-28 40 31)"/>
  <circle cx="69" cy="22" r="4" fill="#fff" opacity=".65"/>
  <g class="eyes"><ellipse cx="45" cy="58" rx="6.5" ry="8.5" fill="#3B2350"/><ellipse cx="75" cy="58" rx="6.5" ry="8.5" fill="#3B2350"/>
    <circle cx="47.5" cy="54.5" r="2.6" fill="#fff"/><circle cx="77.5" cy="54.5" r="2.6" fill="#fff"/></g>
  <g class="eyes-joy" fill="none" stroke="#3B2350" stroke-width="4.5" stroke-linecap="round"><path d="M38 60 Q45 50 52 60"/><path d="M68 60 Q75 50 82 60"/></g>
  <ellipse cx="33" cy="74" rx="7.5" ry="4.5" fill="#FF3F86" opacity=".42"/><ellipse cx="87" cy="74" rx="7.5" ry="4.5" fill="#FF3F86" opacity=".42"/>
  <path class="mouth-happy" d="M49 75 Q60 86 71 75" stroke="#3B2350" stroke-width="4.5" fill="none" stroke-linecap="round"/>
  <path class="mouth-joy" d="M46 72 Q60 96 74 72 Z" fill="#3B2350"/>
  <ellipse class="mouth-think" cx="62" cy="80" rx="5" ry="4.2" fill="#3B2350"/>
</svg>`,
  });
}

export function setMood(el, mood) {
  if (!el || el.dataset.mood === mood) return;
  el.dataset.mood = mood;
  el.classList.remove('boing');
  void el.offsetWidth;
  el.classList.add('boing');
}

const BRAVOS = ['Bravo !', 'Super !', 'Génial !', 'Bien joué !', 'Parfait !', 'Magnifique !'];
export const bravo = () => BRAVOS[Math.floor(Math.random() * BRAVOS.length)];

export const rangEtoiles = (n, cls = '') => h('span', { class: `etoiles ${cls}`, role: 'img', 'aria-label': `${n} étoile${n > 1 ? 's' : ''} sur 3` },
  [0, 1, 2].map((i) => h('span', { class: i < n ? 'etoile oui' : 'etoile', style: `--i:${i}` }, '★')));

// --- Icônes dessinées (toujours dans un bouton qui porte un aria-label) ------------------
const ICONES = {
  son: '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12"/>',
  muet: '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>',
  reglages: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
  retour: '<path d="M15 5l-7 7 7 7"/>',
  fermer: '<path d="M6 6l12 12M18 6L6 18"/>',
  cadenas: '<rect x="5" y="11" width="14" height="9" rx="2.5" fill="currentColor"/><path d="M8 11V8a4 4 0 018 0v3"/>',
};
export const icone = (nom) => h('span', { class: 'icone', 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" focusable="false">${ICONES[nom]}</svg>` });
export const boutonIcone = (nom, label, onclick, attrs = {}) => h('button', { class: 'rond', type: 'button', 'aria-label': label, onclick, ...attrs }, icone(nom));
// --- Sons (petits carillons, désactivables) -----------------------------------------
let audio = null;
const NOTES = {
  ok: [659, 880],
  etape: [587, 784],
  indice: [494, 494],
  win: [523, 659, 784, 1047],
};

export function sonner(kind) {
  if (!store.reglages.son || !NOTES[kind]) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    let t = audio.currentTime + 0.01;
    for (const f of NOTES[kind]) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(kind === 'indice' ? 0.08 : 0.14, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.3);
      t += 0.11;
    }
  } catch {
    /* pas de son : tant pis */
  }
}

// --- Fenêtres (bulle d'aide, réglages) -----------------------------------------
export function openOverlay(content, { onClose } = {}) {
  const prevFocus = document.activeElement;
  const close = () => {
    ov.remove();
    document.removeEventListener('keydown', onKey);
    stopVoice();
    onClose?.();
    prevFocus?.focus?.({ preventScroll: true });
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const ov = h('div', { class: 'overlay', onclick: (e) => { if (e.target === ov) close(); } }, content(close));
  document.addEventListener('keydown', onKey);
  document.body.append(ov);
  ov.querySelector('[data-autofocus]')?.focus({ preventScroll: true });
  return close;
}

// --- Confettis ---------------------------------------------------------------
export function confetti(nb = 50) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#FFC93C', '#F78FB9', '#9C86F0', '#7CCBF5', '#8FDDB4'];
  const box = h('div', { class: 'confetti', 'aria-hidden': 'true' });
  for (let i = 0; i < nb; i++) {
    const s = h('i');
    s.style.left = `${Math.random() * 100}%`;
    s.style.background = colors[i % colors.length];
    s.style.animationDelay = `${Math.random() * 0.7}s`;
    s.style.animationDuration = `${1.8 + Math.random() * 1.5}s`;
    s.style.setProperty('--dx', `${Math.random() * 200 - 100}px`);
    s.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
    if (i % 3 === 0) s.style.borderRadius = '3px';
    box.append(s);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 4000);
}
