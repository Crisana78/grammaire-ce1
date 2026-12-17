// Les personnages de « Calcul malin » (vendor/cmpersos/cm-personnages.js, chargé par index.html).
// Ici : ce que l'on vend, à quel prix, et comment dessiner le personnage d'un profil.
// Prix : voir le document « Grammaire CE1 – La Cabane : récapitulatif ».

import { AVATARS } from './store.js';

const C = () => globalThis.CMPersos;

/** Les six animaux de départ : l'enfant en choisit un, offert, à la fin du tutoriel de Cimo ;
 *  les cinq autres s'achètent ensuite à la boutique (PRIX_DEPART billes d'or). */
export const DEPART = ['renard', 'panda', 'hibou', 'grenouille', 'chat', 'lapin'];
export const PRIX_DEPART = 6;

/** Les autres animaux, en billes d'or. */
export const PRIX_ANIMAL = {
  ours: 8, singe: 8, chien: 8, pingouin: 8, tortue: 8, elephant: 8, serpent: 8, girafe: 8,
  tigre: 10, lion: 12, requin: 12, dragon: 15,
};
/** Une autre couleur pour un animal que l'on a (3 en plus de la sienne). */
export const PRIX_COULEUR = 120;

/** Les accessoires : un sur la tête, un sur le visage, un au cou. */
const SIMPLE = ['bonnet', 'casquette', 'noeud', 'papillon', 'lunettes', 'echarpe'];
const GRAND = ['couronne', 'magicien', 'astronaute', 'chevalier', 'viking', 'samourai', 'ninja', 'scaphandrier'];
export const prixAccessoire = (id) => (SIMPLE.includes(id) ? 100 : GRAND.includes(id) ? 350 : 200);
export const ENDROITS = [['tete', 'Sur la tête'], ['visage', 'Sur le visage'], ['cou', 'Au cou']];

/** Les animaux, dans l'ordre de la boutique : [{ id, nom, emoji, prix (billes d'or, 0 = offert) }]. */
export function animaux() {
  const ids = [...DEPART, ...Object.keys(PRIX_ANIMAL).sort((a, b) => PRIX_ANIMAL[a] - PRIX_ANIMAL[b])];
  return ids.map((id) => ({ id, nom: nomAnimal(id), emoji: AVATARS[id]?.emoji || '', prix: PRIX_ANIMAL[id] || 0 }));
}
export const nomAnimal = (id) => AVATARS[id]?.nom || C()?.persos.find((p) => p.id === id)?.nom || id;

/** Les couleurs (skins) d'un animal : [{ id, nom }], la première est la sienne. */
export const couleurs = (id) => C()?.persos.find((p) => p.id === id)?.skins || [{ id: 'classique', nom: 'Classique' }];

/** Les accessoires : [{ id, nom, slot, prix }]. */
export const accessoires = () => (C()?.accessoires || []).map((a) => ({ id: a.id, nom: a.nom, slot: a.slot, prix: prixAccessoire(a.id) }))
  .sort((a, b) => a.prix - b.prix);

/**
 * L'image d'un personnage (une chaîne <svg>), ou son emoji si le module manque.
 * tenue : { skin, acc: { tete, visage, cou } } ; o : { vue: 'tete' | '3q' | '3qg', mood: 'n' | 'g' }.
 */
export function svgPerso(id, tenue = {}, o = {}) {
  const lib = C();
  if (!lib) return `<span class="perso-emoji">${AVATARS[id]?.emoji || '🙂'}</span>`;
  return lib.svg(id, { skin: tenue.skin, acc: tenue.acc || {}, mood: o.mood || 'n', vue: o.vue, cadre: o.vue === '3q' || o.vue === '3qg' ? undefined : 'auto', titre: o.titre });
}

/** Un élément qui montre le personnage (pastille de profil, vestiaire…). */
export function dessinPerso(id, tenue, o = {}) {
  const el = document.createElement('span');
  el.className = `perso ${o.classe || ''}`.trim();
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = svgPerso(id, tenue, o);
  return el;
}

/** Un personnage vivant (respire, cligne des yeux, marche) : le contrôleur de CMPersos, ou null. */
export function persoVivant(el, id, tenue = {}, o = {}) {
  const lib = C();
  if (!lib) { el.innerHTML = svgPerso(id, tenue, o); return null; }
  return lib.mount(el, id, { skin: tenue.skin, acc: tenue.acc || {}, mood: o.mood || 'n', vue: o.vue });
}
