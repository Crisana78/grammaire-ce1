// Les phrases à l'écran : affichage colorié, et coloriage au doigt.
//
// Pour colorier, l'élève touche un mot ou glisse le doigt sur plusieurs mots, comme avec un
// vrai crayon. Toucher un mot déjà colorié l'efface. On compare ensuite mot par mot.

import { h } from './dom.js';
import { parse, textOf } from './text.js';

const NOM = { V: 'verbe', S: 'sujet', C: 'complément' };

/** Construit les mots d'une phrase ; renvoie les éléments des mots et des espaces. */
function construire(tokens, interactif) {
  const lignes = [];
  const mots = [];
  const espaces = []; // espaces[i] : l'espace juste avant le mot i
  let ligne = null;
  let unite = null;
  let sent = -1;
  tokens.forEach((tk, i) => {
    if (tk.sent !== sent) {
      sent = tk.sent;
      ligne = h('div', { class: 'sent' });
      lignes.push(ligne);
      unite = null;
    }
    if (!unite || tk.space) {
      if (unite) {
        espaces[i] = h('span', { class: 'gap', 'aria-hidden': 'true' });
        unite.append(espaces[i]);
      }
      unite = h('span', { class: 'unit' });
      ligne.append(unite);
    }
    const actif = interactif && tk.word;
    mots[i] = h('span', {
      class: `tk ${tk.word ? 'w' : 'p'}`, 'data-i': actif ? i : null, role: actif ? 'button' : null, tabindex: actif ? 0 : null,
    }, (tk.nb ? ' ' : '') + tk.t);
    unite.append(mots[i]);
  });
  return { lignes, mots, espaces };
}

function peindre({ mots, espaces }, cats, groupe) {
  mots.forEach((el, i) => {
    const c = cats[i];
    el.classList.remove('m-V', 'm-S', 'm-C', 'm-J', 'm-X', 'm-O', 'debut', 'fin');
    if (c) el.classList.add(`m-${c}`);
    const avant = c && cats[i - 1] === c && groupe(i - 1, i);
    const apres = c && cats[i + 1] === c && groupe(i, i + 1);
    el.classList.toggle('debut', !!c && !avant);
    el.classList.toggle('fin', !!c && !apres);
    if (espaces[i]) espaces[i].className = 'gap' + (avant ? ` m-${c}` : '');
  });
}

/** Une phrase annotée, affichée avec ses couleurs (non modifiable). */
export function phraseFixe(src, cls = '') {
  const { tokens, spans } = parse(src);
  const vue = construire(tokens, false);
  const de = (i) => spans.find((s) => i >= s.start && i <= s.end);
  peindre(vue, tokens.map((_, i) => de(i)?.cat || null), (a, b) => de(a) === de(b));
  return h('div', { class: `phrase fixe ${cls}` }, vue.lignes);
}

/** Les morceaux d'une phrase pour les cases à remplir (renvoie les « unités » d'une ligne). */
export function morceaux(src) {
  const { tokens, spans } = parse(src);
  const vue = construire(tokens, false);
  const de = (i) => spans.find((s) => i >= s.start && i <= s.end);
  peindre(vue, tokens.map((_, i) => de(i)?.cat || null), (a, b) => de(a) === de(b));
  return vue.lignes.flatMap((l) => [...l.children]);
}

/** Une phrase que l'on colorie. */
export class Coloriage {
  constructor(src, { marques = null, surTouche = null } = {}) {
    const { tokens, spans } = parse(src);
    this.tokens = tokens;
    this.spans = spans; // la correction
    this.role = tokens.map((_, i) => spans.find((s) => i >= s.start && i <= s.end)?.cat || null);
    this.marques = tokens.map((tk, i) => (tk.word && 'VSC'.includes(marques?.[i] || '-') ? marques[i] : null));
    this.fixe = tokens.map(() => false);
    this.crayon = null;
    this.surTouche = surTouche;
    this.vue = construire(tokens, true);
    this.el = h('div', { class: 'phrase coloriable' }, this.vue.lignes);
    this.ecouter();
    this.dessiner();
  }

  ecouter() {
    let geste = null; // { couleur } pendant que le doigt glisse
    const motSous = (e) => {
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-i]');
      return el && this.el.contains(el) ? Number(el.dataset.i) : null;
    };
    this.el.addEventListener('pointerdown', (e) => {
      const i = motSous(e);
      if (i == null) return;
      e.preventDefault();
      if (!this.crayon) return this.surTouche?.('sansCrayon');
      if (this.fixe[i]) return this.surTouche?.('fixe');
      geste = { couleur: this.crayon === 'E' || this.marques[i] === this.crayon ? null : this.crayon };
      this.poser(i, geste.couleur);
    });
    this.el.addEventListener('pointermove', (e) => {
      if (!geste) return;
      const i = motSous(e);
      if (i != null && !this.fixe[i] && this.marques[i] !== geste.couleur) this.poser(i, geste.couleur);
    });
    const finir = () => { geste = null; };
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) this.el.addEventListener(ev, finir);
    this.el.addEventListener('keydown', (e) => {
      const i = e.target.dataset?.i;
      if (i == null || (e.key !== 'Enter' && e.key !== ' ') || !this.crayon || this.fixe[i]) return;
      e.preventDefault();
      this.poser(Number(i), this.crayon === 'E' || this.marques[i] === this.crayon ? null : this.crayon);
    });
  }

  poser(i, couleur) {
    this.marques[i] = couleur;
    this.vue.mots.forEach((el) => el.classList.remove('zone', 'non'));
    this.dessiner();
    this.surTouche?.('change');
  }

  dessiner() {
    const de = (i) => this.spans.find((s) => i >= s.start && i <= s.end);
    peindre(this.vue, this.marques, (a, b) => !(this.fixe[a] && this.fixe[b]) || de(a) === de(b));
    this.vue.mots.forEach((el, i) => {
      if (this.tokens[i].word) el.setAttribute('aria-label', this.tokens[i].t + (this.marques[i] ? `, ${NOM[this.marques[i]]}` : ''));
    });
  }

  nombre(cat) { return this.spans.filter((s) => s.cat === cat).length; }

  texte(span) { return textOf(this.tokens, span.start, span.end); }

  /** Compare une couleur avec la correction. */
  verifier(cat) {
    const indices = this.tokens.map((_, i) => i).filter((i) => this.tokens[i].word);
    const mis = indices.filter((i) => this.marques[i] === cat);
    const faux = mis.filter((i) => this.role[i] !== cat);
    const oublies = indices.filter((i) => this.role[i] === cat && this.marques[i] !== cat);
    const entiers = this.spans.filter((s) => s.cat === cat && !oublies.some((i) => i >= s.start && i <= s.end)).length;
    return { ok: !faux.length && !oublies.length, vide: !mis.length, faux, oublies, entiers, total: this.nombre(cat) };
  }

  /** Montre où chercher : la phrase (ou le groupe) qui contient un oubli. */
  montrerZone(i) {
    const s = this.tokens[i].sent;
    const groupe = this.role[i] === 'V' ? null : this.spans.find((x) => i >= x.start && i <= x.end);
    this.vue.mots.forEach((el, k) => el.classList.toggle('zone', groupe ? k >= groupe.start && k <= groupe.end : this.tokens[k].sent === s && this.tokens[k].word));
  }

  secouer(liste) {
    for (const i of liste) {
      const el = this.vue.mots[i];
      el.classList.remove('non');
      void el.offsetWidth;
      el.classList.add('non');
    }
  }

  /** Colorie la bonne réponse et ne la laisse plus bouger. */
  fixer(cat) {
    this.tokens.forEach((tk, i) => {
      if (!tk.word) return;
      if (this.role[i] === cat) { this.marques[i] = cat; this.fixe[i] = true; } else if (this.marques[i] === cat) this.marques[i] = null;
    });
    this.vue.mots.forEach((el) => el.classList.remove('zone', 'non'));
    this.dessiner();
  }

  effacer() {
    this.marques = this.marques.map((m, i) => (this.fixe[i] ? m : null));
    this.dessiner();
    this.surTouche?.('change');
  }
}
