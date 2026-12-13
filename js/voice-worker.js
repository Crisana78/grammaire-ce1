// Voix Brindille (Estelle) : la synthèse tourne ici, à côté de la page, pour que
// l'écran ne se fige pas pendant que la phrase est fabriquée.
// Messages reçus :
//   { files }    les fichiers du modèle, lus par la page (donc depuis le cache hors ligne)
//   { id, text } une phrase à dire ; sans texte, sert juste à charger le modèle
// Réponse : { id, pcm, sampleRate } ou { id, error }.

import { Tts } from '../vendor/brindille/tts.js';

const BASE = new URL('../vendor/brindille/', import.meta.url).href;
let gotFiles;
const files = new Promise((resolve) => { gotFiles = resolve; });
let ready = null;
const load = () => (ready ??= files
  .then((f) => Tts.load(BASE, async (url) => {
    const buf = f[url.slice(BASE.length)];
    if (!buf) throw new Error(`fichier manquant : ${url}`);
    return buf;
  }))
  .catch((err) => { ready = null; throw err; }));

self.onmessage = async ({ data }) => {
  if (data.files) {
    gotFiles(data.files);
    return;
  }
  const { id, text, speed = 1 } = data;
  try {
    const tts = await load();
    if (text == null) {
      self.postMessage({ id, sampleRate: tts.sampleRate });
      return;
    }
    const pcm = tts.speak(text, speed);
    self.postMessage({ id, pcm, sampleRate: tts.sampleRate }, [pcm.buffer]);
  } catch (err) {
    self.postMessage({ id, error: String(err?.message || err) });
  }
};
