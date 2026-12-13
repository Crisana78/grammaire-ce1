// Outils sur le texte : découpage des phrases, comparaison des réponses,
// reconnaissance des compléments (où ? quand ? comment ? quoi ?).

const L = 'A-Za-zÀ-ÖØ-öø-ÿŒœÆæ0-9';
const WORD = new RegExp(`[${L}]+(?:-[${L}]+)*`, 'y');
const APOS = /['’]/;
// Mots qui s'élident : « l'école » = deux mots (l' + école), mais « aujourd'hui » = un seul.
const ELISIONS = new Set(['l', 'd', 'j', 'm', 't', 's', 'n', 'c', 'qu', 'jusqu', 'lorsqu', 'puisqu', 'quoiqu']);
// Ponctuation française précédée d'une espace insécable : on la colle au mot d'avant.
const GLUE = /^[?!:;»]$/;

/**
 * Découpe une phrase annotée en mots.
 *   [V:mange]          verbe (rouge)
 *   [S:Les enfants]    sujet (bleu)
 *   [C:dans le jardin] complément (jaune)
 *   [X:jupe]           mot barré
 * Plusieurs phrases à la suite sont numérotées (sent).
 * Renvoie { tokens: [{ t, word, space, nb, sent }], spans: [{ cat, start, end }] }.
 */
export function parse(src) {
  const tokens = [];
  const spans = [];
  let open = null;
  let space = false;
  let sent = 0;
  let endOfSentence = false;
  let i = 0;

  while (i < src.length) {
    const ch = src[i];
    if (ch === '[' && /^\[[VSCXO]:/.test(src.slice(i, i + 3))) {
      open = { cat: src[i + 1], start: -1, end: -1 };
      i += 3;
      continue;
    }
    if (ch === ']' && open) {
      if (open.start >= 0) spans.push(open);
      open = null;
      i++;
      continue;
    }
    if (/\s/.test(ch)) { space = true; i++; continue; }

    WORD.lastIndex = i;
    const m = WORD.exec(src);
    let text;
    let word = false;
    if (m) {
      text = m[0];
      i += text.length;
      word = true;
      while (i < src.length && APOS.test(src[i])) {
        if (ELISIONS.has(text.toLowerCase())) { text += src[i]; i++; break; }
        WORD.lastIndex = i + 1;
        const m2 = WORD.exec(src);
        if (!m2) break;
        text += src[i] + m2[0];
        i += 1 + m2[0].length;
      }
    } else {
      text = ch;
      i++;
    }

    if (endOfSentence && word) { sent++; endOfSentence = false; }
    // « Où ? → sur le lit » : la flèche continue la même ligne.
    if (text === '→') endOfSentence = false;
    const idx = tokens.length;
    const tok = { t: text, word, space: space && idx > 0, nb: false, sent };
    if (!word && tok.space && GLUE.test(text)) { tok.space = false; tok.nb = true; }
    tokens.push(tok);
    space = false;
    if (word && open) {
      if (open.start < 0) open.start = idx;
      open.end = idx;
    }
    if (!word && /[.!?…]/.test(text)) endOfSentence = true;
  }
  return { tokens, spans };
}

/** Le texte des mots start..end (bornes incluses). */
export function textOf(tokens, start, end) {
  let out = '';
  for (let i = start; i <= end; i++) out += (i > start && tokens[i].space ? ' ' : '') + tokens[i].t;
  return out;
}

export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * Met une réponse en forme pour la comparer.
 * Par défaut, les accents et les majuscules ne comptent pas.
 */
export function norm(s, { accents = false } = {}) {
  let r = String(s ?? '').toLowerCase()
    .replace(/[’`´]/g, "'")
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae');
  if (!accents) r = r.normalize('NFD').replace(/[̀-ͯ]/g, '');
  return r
    .replace(/[.!?,;:«»"()…]/g, ' ')
    .replace(/'\s+/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export const same = (a, b, opts) => norm(a, opts) === norm(b, opts);

// ---------------------------------------------------------------------------
// Reconnaissance des compléments dans une réponse libre.
// C'est une aide, pas un correcteur parfait : en cas de doute, l'adulte valide.

const set = (s) => new Set(s.trim().split(/\s+/));

const OU = set(`
  dans sur sous devant derriere chez pres loin cote dehors dedans ici partout vers entre contre autour
  dessus dessous jusqu bas haut parc maison ecole jardin cour foret mer plage ville montagne piscine
  cuisine chambre salon campagne zoo cinema magasin classe bibliotheque ferme pre lac riviere village
  garage stade gymnase square boulangerie canape tapis panier nid niche mare etang ocean grenier cave
  escalier fenetre toit balcon soleil hopital musee gare aeroport parking cirque fete`);

const OU_WEAK = set('a au aux en');

const QUAND = set(`
  hier demain aujourd hui maintenant matin matins soir soirs nuit nuits midi minuit journee jour jours
  semaine semaines mois annee annees an ans lundi mardi mercredi jeudi vendredi samedi dimanche week
  weekend janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre
  printemps ete automne hiver noel paques anniversaire vacances recreation recre souvent toujours
  parfois jamais bientot tot tard avant apres pendant depuis quand lorsque chaque heure heures
  autrefois gouter diner dejeuner rentree aube moment instant prochain prochaine dernier derniere
  lundis mardis mercredis jeudis vendredis samedis dimanches fin repas`);

const COMMENT = set(`
  vite lentement doucement fort bien mal avec sans ensemble seul seule seuls seules tranquillement
  calmement rapidement joyeusement prudemment gentiment pied pieds velo trottinette voiture bus train
  avion attention soin sourire bruit silence colere joie peine force courage plaisir
  cheval bateau peur douceur calme`);

const NOT_ADVERB = set(`
  moment moments vetement vetements aliment aliments appartement monument instrument element jument
  ciment sentiment batiment comportement logement medicament serment mouvement equipement evenement`);

export const DETS = set(`
  un une des du de d le la les l mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs
  ce cet cette ces quelques plusieurs beaucoup deux trois quatre cinq six sept huit neuf dix`);

export const wordsOf = (text) => norm(text).split(/[\s'-]+/).filter(Boolean);

const isAdverb = (w) => w.length >= 6 && w.endsWith('ment') && !NOT_ADVERB.has(w);

/**
 * La réponse (un groupe de mots ou la fin d'une phrase) contient-elle
 * un complément qui répond à la question ?  cat : ou | quand | comment | quoi | qui
 */
export function detect(cat, text) {
  const t = wordsOf(text);
  if (!t.length) return false;
  const has = (S) => t.some((w) => S.has(w));
  const quand = has(QUAND) || /\b\d{1,2} ?h(eures?)?\b/.test(norm(text));
  const comment = has(COMMENT) || t.some(isAdverb) || t.some((w, i) => w === 'en' && (t[i + 1] || '').endsWith('ant'));

  switch (cat) {
    case 'ou': {
      if (has(OU)) return true;
      // « à la maison », « au parc », « en classe »… mais pas « à midi » ni « à vélo ».
      return t.some((w, i) => {
        if (!OU_WEAK.has(w) || i === t.length - 1) return false;
        const next = t.slice(i + 1, i + 4);
        return !next.some((n) => QUAND.has(n) || COMMENT.has(n) || isAdverb(n) || n.endsWith('ant'));
      });
    }
    case 'quand':
      return quand;
    case 'comment':
      return comment;
    case 'quoi':
      return DETS.has(t[0]) && !QUAND.has(t[1] || '') && !QUAND.has(t[0]);
    case 'qui':
      return t.length > 0;
    default:
      return false;
  }
}
