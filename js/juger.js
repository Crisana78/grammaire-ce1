// Juger une réponse écrite et choisir l'indice qui va avec l'erreur.
// Chaque fonction renvoie { ok: true }, { doute: true } (on montre à l'adulte) ou
// { indice, fort } : l'indice doux du premier essai, et celui, plus fort, du deuxième.

import { norm, same, detect, wordsOf, DETS } from './text.js';
import { conjuguer } from './generateur.js';
import { AU_TEMPS, NOM_TEMPS } from './parcours.js';

// ---------------------------------------------------------------------------
// Compléments écrits librement

const NOMBRE = '(?:un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|quelques|\\d+)';
const DUREE = '(?:minutes?|heures?|jours?|semaines?|mois|ans?|annees?)';
const DANS_DUREE = new RegExp(`\\bdans ${NOMBRE} ${DUREE}\\b`);
const PASSE = /\b(hier|autrefois|jadis|dernier|derniere|derniers|dernieres|il y a)\b/;
const FUTUR = /\b(demain|bientot|prochain|prochaine|prochains|prochaines|plus tard)\b/;

/** De quel temps parle ce complément ? (liste des temps permis, ou null si tous vont) */
export function momentDe(texte) {
  const t = norm(texte);
  if (PASSE.test(t)) return ['passe'];
  if (FUTUR.test(t) || DANS_DUREE.test(t)) return ['futur'];
  if (/\b(maintenant|en ce moment)\b/.test(t)) return ['present'];
  if (/\bce matin\b/.test(t)) return ['passe', 'present'];
  if (/\b(ce soir|aujourd'hui|cette nuit)\b/.test(t)) return ['present', 'futur'];
  return null;
}
const MOMENT = { present: 'present', imparfait: 'passe', passeSimple: 'passe', futur: 'futur' };
const DIT = { passe: 'passé', present: 'présent', futur: 'futur' };
const PREPOSITION = /\b(dans|sur|sous|devant|derriere|chez|pres|loin|a|au|aux|en|vers|entre|contre|autour|dehors|dedans|ici|la-bas|partout|jusqu'|dessus|dessous|haut|bas)\b/;

// Les mots qui répondent à « qui ? ». Un prénom inconnu : on montre à l'adulte.
const liste = (s) => new Set(s.trim().split(/\s+/));
const SANS_DET = liste('maman papa mamie mamy mami papi papy tonton tata leo paul tom lina lea ines');
const GENS = liste(`
  ami amie copain copine camarade frere soeur mere pere parent cousin cousine oncle tante voisin voisine maitre maitresse
  professeur directeur directrice docteur medecin infirmier infirmiere facteur factrice dame monsieur madame homme femme fille garcon
  enfant bebe eleve famille gens policier policiere pompier boulanger boulangere roi reine prince princesse sorciere equipe client joueur joueuse
  marchand marchande fermier fermiere jardinier jardiniere cuisinier cuisiniere coiffeur coiffeuse vendeur vendeuse musicien musicienne
  chanteur chanteuse peintre veterinaire
  chien chienne chat chatte cheval lapin`);
const ANIMAUX = liste('chien chienne chat chatte cheval lapin');
const unSeul = (m) => (GENS.has(m) ? m : m.replace(/[sx]$/, ''));
const personne = (m) => SANS_DET.has(m) || GENS.has(unSeul(m));
// « le goûter », « son anniversaire » : un moment, mais aussi une chose que l'on prépare
const AUSSI_CHOSE = liste('gouter diner dejeuner anniversaire noel vacances');

/** « Léo invite qui ? », « Léo mange quoi ? » */
function jugerQuiQuoi(q, forme, reponse) {
  const t = wordsOf(reponse);
  const det = DETS.has(t[0]) && t.length > 1;
  const tete = det ? t.slice(1, 3) : t.slice(0, 1);
  const quelquun = tete.some(personne);
  const chose = det && (detect('quoi', reponse) || AUSSI_CHOSE.has(t[1])) && !(quelquun && !tete.some((m) => ANIMAUX.has(unSeul(m))));
  const fort = EXEMPLES[q];
  const manqueDet = { indice: `Il manque un petit mot devant : ${q === 'qui' ? 'le, la, un, une, ses…' : 'un, une, du, des, le, la…'}`, fort };
  if (q === 'qui' && quelquun) return det || SANS_DET.has(t[0]) ? { ok: true } : manqueDet;
  if (q === 'quoi' && chose) return { ok: true };
  if (q === 'qui' && ['a', 'au', 'aux'].includes(t[0]) && t.slice(1, 4).some(personne)) return { indice: `Il y a un mot en trop : « ${t[0] === 'a' ? 'à' : t[0]} ». Relis la phrase.`, fort };
  const dit = quelquun ? 'qui' : chose ? 'quoi' : ['quand', 'comment', 'ou'].find((x) => detect(x, reponse));
  if (dit && !(dit === 'quand' && /\baim/.test(norm(forme)))) return { indice: `« ${reponse.trim()} » dit ${MOT[dit]}. On cherche ${MOT[q]}.`, fort }; // « Léo aime l'été » est juste
  return q === 'quoi' && t.length === 1 ? manqueDet : { doute: true };
}

const EXEMPLES = {
  qui: 'Pense à une personne : « le voisin », « un ami »…',
  quoi: 'Pense à une chose, avec « un », « une », « du » ou « des » devant.',
  ou: 'Commence par « dans », « sur » ou « à ».',
  quand: { passe: 'Essaie « hier » ou « la semaine dernière ».', present: 'Essaie « aujourd’hui » ou « tous les jours ».', futur: 'Essaie « demain » ou « bientôt ».' },
  comment: 'Essaie « vite », « doucement » ou « avec… ».',
};
const MOT = { ou: 'où', quand: 'quand', qui: 'qui', quoi: 'quoi', comment: 'comment' };

/** q : ou, quand, qui, quoi, comment ; temps : celui de la phrase ; forme : « il rentrera ». */
export function jugerComplement({ q, temps, forme }, reponse) {
  if (q === 'qui' || q === 'quoi') return jugerQuiQuoi(q, forme, reponse);
  const t = norm(reponse);
  const moment = MOMENT[temps];
  const fort = q === 'quand' ? EXEMPLES.quand[moment] : EXEMPLES[q];
  const duree = DANS_DUREE.test(t);
  const est = {
    ou: detect('ou', reponse) && !duree && PREPOSITION.test(t),
    quand: detect('quand', reponse) || duree || PASSE.test(t),
    comment: detect('comment', reponse),
  };
  if (est[q]) {
    if (q === 'quand') {
      const permis = momentDe(reponse);
      if (permis && !permis.includes(moment)) {
        const parle = permis.length === 1 ? `parle du ${DIT[permis[0]]}` : 'ne va pas avec ce temps';
        return { indice: `Ta phrase est au ${DIT[moment]} (${forme}) : ton complément ${parle}.`, fort };
      }
    }
    return { ok: true };
  }
  if (q === 'ou' && detect('ou', reponse) && !duree) return { indice: 'Il manque un petit mot devant : dans, sur, à, au…', fort };
  const autre = ['quand', 'comment', 'ou'].find((x) => est[x]);
  if (autre) return { indice: `« ${reponse.trim()} » dit ${MOT[autre]}. On cherche ${MOT[q]}.`, fort };
  return { doute: true };
}

// ---------------------------------------------------------------------------
// Conjugaison

const PRONOMS = ['je', 'tu', 'il ou elle', 'nous', 'vous', 'ils ou elles'];

export function jugerConjugaison({ inf, temps, pers, bon }, reponse) {
  let t = norm(reponse);
  if (same(bon, t)) return { ok: true };
  // « il jouera » au lieu de « jouera » : le pronom en trop ne compte pas
  const sansPronom = t.replace(/^(je |j'|tu |il |elle |on |nous |vous |ils |elles )/, '');
  if (same(bon, sansPronom)) return { ok: true };
  t = sansPronom;
  const modele = conjuguer(inf, temps, pers);
  const fin = modele.slice(-Math.min(3, modele.length - 1));
  const fort = `Avec « ${PRONOMS[pers]} », ${AU_TEMPS[temps]}, le verbe finit par « ${fin} ».`;
  if (t === norm(inf)) return { indice: `« ${inf} » est l'infinitif. Conjugue-le ${AU_TEMPS[temps]}.`, fort };
  const tempsConnus = Object.keys(NOM_TEMPS);
  const personnes = (tp) => [0, 1, 2, 3, 4, 5].filter((i) => norm(conjuguer(inf, tp, i)) === t);
  const ici = personnes(temps);
  if (ici.length) return { indice: `Tu as écrit la forme de « ${PRONOMS[ici[0]]} ». Regarde bien le sujet.`, fort };
  const autre = tempsConnus.find((tp) => tp !== temps && personnes(tp).includes(pers)) || tempsConnus.find((tp) => tp !== temps && personnes(tp).length);
  if (autre) return { indice: `C'est la terminaison ${autre === 'imparfait' ? "de l'" : 'du '}${NOM_TEMPS[autre]}, pas ${temps === 'imparfait' ? "de l'" : 'du '}${NOM_TEMPS[temps]}.`, fort };
  const rad = norm(inf).slice(0, -2);
  if (rad.length > 2 && t.startsWith(rad)) return { indice: 'Le début est juste. Regarde bien la fin du verbe.', fort };
  return { indice: `On cherche le verbe « ${inf} » ${AU_TEMPS[temps]}.`, fort };
}

// ---------------------------------------------------------------------------
// Infinitif, pronom, sujet

export function jugerInfinitif(inf, forme, reponse) {
  const t = norm(reponse).replace(/^(il faut |de )/, '');
  if (t === norm(inf)) return { ok: true };
  const fort = `Dis « il faut… ». Le mot commence par « ${inf.slice(0, 3)} » et finit par « ${inf.slice(-2)} ».`;
  if (t === norm(forme)) return { indice: `« ${forme} » est déjà dans la phrase. Dis « il faut… » pour trouver l'infinitif.`, fort };
  if (t.slice(0, 3) === norm(inf).slice(0, 3)) return { indice: 'C’est le bon verbe ! Regarde bien la fin du mot.', fort };
  return { indice: "Regarde le verbe rouge, puis dis « il faut… ».", fort };
}

const PLURIEL = { il: false, elle: false, ils: true, elles: true };
/** L'erreur entre deux pronoms : fille ou garçon, un seul ou plusieurs. */
export function jugerPronom(bon, sujet, reponse) {
  const t = norm(reponse);
  if (t === bon) return { ok: true };
  const pl = PLURIEL[bon];
  const fort = { il: 'Un seul, masculin, comme « un garçon ».', elle: 'Une seule, féminin, comme « une fille ».', ils: 'Plusieurs, avec au moins un garçon ou un mot masculin.', elles: 'Plusieurs, et seulement des filles ou des mots féminins.' }[bon];
  if (!(t in PLURIEL)) return { indice: 'Choisis parmi : il, elle, ils, elles.', fort };
  if (PLURIEL[t] !== pl) return { indice: `« ${sujet} » : il y en a un seul ou plusieurs ?`, fort };
  return { indice: `« ${sujet} » : est-ce masculin ou féminin ?`, fort };
}

export function jugerSujet({ t: type, reponses, noms = [], bon }, reponse) {
  if (reponses.some((r) => same(r, reponse))) return { ok: true };
  const r = norm(reponse);
  const fort = `Le sujet commence par « ${bon.split(' ')[0]} ».`;
  const sansDet = (x) => norm(x).split(' ').slice(1).join(' ');
  if ([...noms.map(norm), sansDet(bon)].includes(r)) return { indice: 'C’est le bon mot ! Ajoute le petit mot devant : le, la, les…', fort };
  if (type === 'image') {
    const singulier = (x) => norm(x).replace(/(s|x)$/, '').replace(/(chev)au$/, '$1al').replace(/^(\w+) /, '');
    if (noms.some((n) => singulier(n) === singulier(r) || singulier(`x ${n}`) === singulier(r))) return { indice: 'Regarde bien l’image : il y en a un seul ou plusieurs ?', fort };
    return { indice: 'Qui vois-tu sur l’image ? Écris son nom.', fort };
  }
  if (norm(bon).includes(r) && r.length > 1) return { indice: 'Il manque un mot. Recopie tout le groupe.', fort };
  return { indice: 'Relis la phrase, puis réponds à la question.', fort };
}
