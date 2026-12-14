// Lecture à voix haute des leçons et de la bulle d'aide.
// Si la leçon a un fichier enregistré (champ audio de cours.js ou parcours.js), on le joue ;
// sinon, la voix Brindille (Estelle) fabrique le son à partir du texte.
// Tout se passe sur l'iPad : le modèle (2,2 Mo) est dans vendor/brindille, le service
// worker le garde en cache, et aucun texte n'est envoyé sur Internet.
// Un texte est lu paragraphe par paragraphe : le premier sonne dès qu'il est prêt,
// les suivants sont fabriqués pendant qu'on écoute.

import { h } from './dom.js';

const BASE = new URL('../vendor/brindille/', import.meta.url).href;
const GAP = 0.35; // silence entre deux paragraphes, en secondes
const SPEED = 0.8; // vitesse de la voix (1 = normale) : un peu plus lente pour des CE1
const AC = window.AudioContext || window.webkitAudioContext;

export const canVoice = typeof WebAssembly === 'object' && !!AC;

// --- Fabrication du son : dans un Web Worker, ou dans la page si le navigateur ne sait pas
// La page lit elle-même les fichiers du modèle (le service worker les sert depuis le
// cache, même hors ligne) puis les confie au worker : on ne dépend pas de la façon dont
// l'iPad traite les téléchargements faits depuis un worker.
const MODEL = ['tts.wasm', 'model/tts.alk', 'model/lex.alk', 'model/fr.dict.bin', 'model/tts.params.bin', 'model/tts.json'];
let worker = null; // null : pas encore créé ; false : indisponible
let workerInit = null;
let seq = 0;
const pending = new Map();
let pageTts = null;

async function modelFiles() {
  const entries = await Promise.all(MODEL.map(async (f) => {
    const r = await fetch(new URL(f, BASE));
    if (!r.ok) throw new Error(`${f} : HTTP ${r.status}`);
    return [f, await r.arrayBuffer()];
  }));
  return Object.fromEntries(entries);
}

function getWorker() {
  if (worker !== null) return worker;
  try {
    worker = new Worker(new URL('./voice-worker.js', import.meta.url), { type: 'module' });
    const w = worker;
    workerInit = modelFiles().then((files) => w.postMessage({ files }, Object.values(files)))
      .catch((err) => { if (worker === w) { w.terminate(); worker = null; } throw err; });
    worker.onmessage = ({ data }) => {
      const p = pending.get(data.id);
      if (!p) return;
      pending.delete(data.id);
      if (data.error) p.reject(new Error(data.error));
      else p.resolve(data);
    };
    worker.onerror = (e) => {
      e.preventDefault?.();
      worker.terminate();
      worker = false;
      for (const p of pending.values()) p.reject(new Error('worker'));
      pending.clear();
    };
  } catch {
    worker = false;
  }
  return worker;
}

async function synth(text) {
  const w = getWorker();
  if (w) await workerInit; // fichiers introuvables : l'erreur remonte, on réessaiera au prochain toucher
  if (w && worker === w) {
    try {
      return await new Promise((resolve, reject) => {
        const id = ++seq;
        pending.set(id, { resolve, reject });
        w.postMessage({ id, text, speed: SPEED });
      });
    } catch (err) {
      if (worker !== false) throw err; // le worker marche : c'est une vraie erreur
    }
  }
  pageTts ??= import('../vendor/brindille/tts.js')
    .then(({ Tts }) => Tts.load(BASE))
    .catch((err) => { pageTts = null; throw err; });
  const tts = await pageTts;
  return text == null ? { sampleRate: tts.sampleRate } : { pcm: tts.speak(text, SPEED), sampleRate: tts.sampleRate };
}

/** Charge le modèle à l'avance, pour que le premier « Écouter » réponde vite. */
export function warmVoice() {
  if (canVoice) synth(null).catch(() => {});
}

// --- Lecture
let ctx = null;
let current = null;

function audio() {
  if (!ctx) {
    // iPadOS 16.4+ : jouer même si l'iPad est en mode silencieux.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* ancien iPadOS */ }
    ctx = new AC();
  }
  if (ctx.state !== 'running') ctx.resume();
  return ctx;
}

export function stopVoice() {
  const c = current;
  if (!c) return;
  current = null;
  for (const s of c.sources) {
    try { s.onended = null; s.stop(); } catch { /* déjà fini */ }
  }
  c.onState('idle');
}

/** Lit une liste de paragraphes. onState reçoit 'loading', 'playing', 'idle' ou 'error'. */
export async function readAloud(parts, onState = () => {}) {
  stopVoice();
  const c = { sources: [], onState };
  current = c;
  const ac = audio(); // à faire tout de suite : l'iPad n'accepte le son qu'après un toucher
  onState('loading');
  let at = 0;
  try {
    for (const text of parts) {
      const { pcm, sampleRate } = await synth(text);
      if (current !== c) return;
      if (!pcm?.length) continue;
      const buf = ac.createBuffer(1, pcm.length, sampleRate);
      buf.getChannelData(0).set(pcm);
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.connect(ac.destination);
      at = Math.max(at, ac.currentTime + 0.05);
      src.start(at);
      at += buf.duration + GAP;
      c.sources.push(src);
      if (c.sources.length === 1) onState('playing');
    }
    const last = c.sources[c.sources.length - 1];
    const done = () => { if (current === c) { current = null; onState('idle'); } };
    if (last) last.onended = done;
    else done();
  } catch {
    if (current === c) {
      current = null;
      onState('error');
    }
  }
}

// --- Fichier enregistré (MP3 dans audio/)
// Le fichier est lu en entier puis décodé, et joué par le même AudioContext que Brindille :
// le son marche en mode silencieux, et hors ligne le service worker le sert depuis le cache
// (le lecteur <audio> de Safari demande le son par morceaux, ce que le cache sert mal).
const decodes = new Map(); // chemin → Promise<AudioBuffer>, pour ne décoder qu'une fois

function decoder(ac, src) {
  if (!decodes.has(src)) {
    const p = fetch(new URL(`../${src}`, import.meta.url))
      .then((r) => { if (!r.ok) throw new Error(`${src} : HTTP ${r.status}`); return r.arrayBuffer(); })
      // ancien Safari : decodeAudioData ne rend pas de promesse
      .then((data) => new Promise((ok, ko) => { const q = ac.decodeAudioData(data, ok, ko); if (q?.then) q.then(ok, ko); }));
    p.catch(() => decodes.delete(src)); // on réessaiera au prochain toucher
    decodes.set(src, p);
  }
  return decodes.get(src);
}

/** Temps écoulé dans le fichier audio en cours, en secondes (pour la lecture suivie). */
export const positionAudio = () => (current?.debut != null && ctx ? Math.max(0, ctx.currentTime - current.debut) : 0);

/** Joue un fichier audio. onState reçoit 'loading', 'playing', 'idle' ou 'error'. */
export async function playFile(src, onState = () => {}) {
  stopVoice();
  const c = { sources: [], onState };
  current = c;
  const ac = audio(); // tout de suite : l'iPad n'accepte le son qu'après un toucher
  onState('loading');
  try {
    const buf = await decoder(ac, src);
    if (current !== c) return;
    const node = ac.createBufferSource();
    node.buffer = buf;
    node.connect(ac.destination);
    node.onended = () => { if (current === c) { current = null; onState('idle'); } };
    c.debut = ac.currentTime + 0.05;
    node.start(c.debut);
    c.sources.push(node);
    onState('playing');
  } catch {
    if (current === c) {
      current = null;
      onState('error');
    }
  }
}

// --- Texte à lire : on enlève la mise en forme et on dit les symboles avec des mots
export function speechText(s) {
  const t = String(s)
    .replace(/\*\*/g, '')
    .replace(/\[X:([^\]]*)\]/g, 'on barre $1').replace(/\[O:([^\]]*)\]/g, 'on entoure $1').replace(/ - /g, ', ')
    .replace(/\[[VSCJ]:([^\]]*)\]/g, '$1')
    .replace(/’/g, "'")
    .replace(/\s*✔/g, ', oui').replace(/\s*✘/g, ', non')
    .replace(/([?!.])\s*→\s*/g, '$1 ')
    .replace(/\s*→\s*/g, ', ')
    .replace(/…\s*»/g, '»') //            « il faut… » → il faut
    .replace(/…(?=\s+\p{Lu})/gu, '.') //  hier… Le mot → hier. Le mot
    .replace(/…/g, ',') //                 Qui est-ce qui … ? → Qui est-ce qui ?
    .replace(/[«»"]/g, '')
    .replace(/\p{Extended_Pictographic}|️/gu, '')
    .replace(/,(\s*)([,.:;?!])/g, '$1$2')
    .replace(/([?!])\s*[.,]/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return /[.?!]$/.test(t) ? t : `${t.replace(/[\s,;:]+$/, '')}.`;
}

/** Un titre dit tout seul sort trop vite : on le colle au paragraphe suivant. */
export const withTitle = (title, parts) => [`${title}. ${parts[0] || ''}`, ...parts.slice(1)];

/**
 * Bouton « Écouter » : pendant la lecture, il devient « Arrêter ».
 * fichier : chemin d'un MP3 enregistré (audio/…) ; s'il est donné, Brindille n'est pas utilisée.
 * suivre : () => lecture suivie de l'écran (lecture.js), pour le trait sous les mots.
 */
export function voiceButton(getParts, label = 'Écouter', fichier = null, suivre = null) {
  let suivi = null;
  if (!AC || (!fichier && !canVoice)) return null;
  const ico = h('span', { class: 'voice-ico', 'aria-hidden': 'true' });
  const txt = h('span', { class: 'voice-txt' });
  let timer = 0;
  const set = (state) => {
    clearTimeout(timer);
    btn.dataset.state = state;
    btn.setAttribute('aria-pressed', String(state === 'loading' || state === 'playing'));
    const [i, t] = {
      loading: ['⏳', 'Un instant…'],
      playing: ['⏹', 'Arrêter'],
      error: ['🔇', 'Pas de voix'],
    }[state] || ['🔊', label];
    ico.textContent = i;
    txt.textContent = t;
    if (state === 'error') timer = setTimeout(() => set('idle'), 2500);
    if (state === 'playing' && fichier && suivre) { suivi ??= suivre(); suivi?.debut(positionAudio); }
    if ((state === 'idle' || state === 'error') && suivi) suivi.fin();
  };
  const btn = h('button', {
    class: 'bouton clair ecouter',
    type: 'button',
    onclick: () => {
      if (btn.dataset.state === 'loading' || btn.dataset.state === 'playing') stopVoice();
      else if (fichier) playFile(fichier, set);
      else readAloud(getParts().filter(Boolean).map(speechText), set);
    },
  }, ico, txt);
  set('idle');
  return btn;
}
