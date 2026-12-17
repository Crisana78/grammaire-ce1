// Réglages, pour l'adulte : appui de 2 secondes sur l'engrenage, puis un petit calcul.

import { h } from './dom.js';
import { store, NB_PROFILS, LIMITES } from './store.js';
import { openOverlay, boutonIcone } from './ui.js';
import { canVoice } from './voice.js';
import { elementsReglages } from './suivi.js';
import { dessinPerso } from './persos.js';
import { tenue, cabaneDe, relire } from './tresor.js';

const DUREE = 2000;
const fenetre = (titre, ...contenu) => h('div', { class: 'fenetre', role: 'dialog', 'aria-modal': 'true', 'aria-label': titre }, h('h2', null, titre), contenu);

function calcul(onBon) {
  const a = 3 + Math.floor(Math.random() * 7);
  const b = 4 + Math.floor(Math.random() * 6);
  openOverlay((fermer) => {
    const message = h('p', { class: 'conseil', role: 'status' }, '');
    const input = h('input', { type: 'text', inputmode: 'numeric', class: 'champ court', maxlength: 3, autocomplete: 'off', 'aria-label': `${a} fois ${b}`, 'data-autofocus': true, onkeydown: (e) => { if (e.key === 'Enter') verifier(); } });
    const verifier = () => {
      if (Number(input.value) === a * b) { fermer(); onBon(); return; }
      message.textContent = 'Ce n’est pas le bon résultat.';
      input.value = '';
    };
    return fenetre('Pour l’adulte',
      h('p', { class: 'calcul' }, `${a} × ${b} = `, input), message,
      h('div', { class: 'rangee' }, h('button', { class: 'bouton clair', type: 'button', onclick: fermer }, 'Annuler'), h('button', { class: 'bouton', type: 'button', onclick: verifier }, 'Entrer')));
  });
}

function panneau(apres) {
  openOverlay((fermer) => fenetre('Réglages',
    h('p', null, `La progression de chacun des ${NB_PROFILS} élèves est enregistrée seulement sur cet iPad. Rien n’est envoyé sur Internet.`),
    h('p', null, canVoice ? 'La voix fonctionne sans Internet.' : 'La voix n’est pas disponible sur cet appareil.'),
    h('div', { class: 'rangee' },
      h('button', { class: 'bouton clair', type: 'button', onclick: () => { fermer(); prenoms(apres); } }, 'Prénoms des élèves'),
      h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: fermer }, 'Fermer')),
    limiteDuJour(),
    elementsReglages(fermer),
    h('div', { class: 'reglages-bas' },
      h('button', { class: 'lien', type: 'button', onclick: () => { fermer(); credits(); } }, 'Crédits'),
      h('button', { class: 'lien', type: 'button', onclick: () => { fermer(); effacer1(apres); } }, `Effacer la progression de ${store.profil.nom}…`))));
}

/** Nouveaux niveaux par jour et par chemin : pour s'entraîner un peu chaque jour, sur toutes les notions. */
function limiteDuJour() {
  const choix = h('div', { class: 'rangee limite-choix', role: 'radiogroup', 'aria-label': 'Nouveaux niveaux par jour et par chemin' });
  const dessiner = () => choix.replaceChildren(...LIMITES.map((n) => h('button', {
    class: 'choix', type: 'button', role: 'radio', 'aria-checked': String(store.limite === n),
    onclick: () => { store.limite = n; dessiner(); },
  }, n ? String(n) : 'Sans limite')));
  dessiner();
  return h('div', { class: 'limite' }, h('p', null, 'Nouveaux niveaux par jour, dans chaque chemin (refaire un niveau reste toujours possible) :'), choix);
}

/** Le prénom de chaque élève, à côté de son animal. */
function prenoms(apres) {
  openOverlay((fermer) => {
    const liste = store.listeProfils();
    const champs = liste.map((p) => h('input', { type: 'text', class: 'champ', maxlength: 20, autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', value: p.nom, 'aria-label': `Prénom de l’élève ${p.numero} (${p.emoji})` }));
    const enregistrer = () => { champs.forEach((c, i) => store.renommer(i + 1, c.value)); fermer(); apres(); };
    return fenetre('Prénoms des élèves',
      h('div', { class: 'prenoms' }, liste.map((p, i) => h('label', { class: `prenom theme-${p.theme}` }, h('span', { class: 'profil-animal', 'aria-hidden': 'true' }, dessinPerso(p.avatar, tenue(p.avatar, cabaneDe(p.numero)), { vue: 'tete' })), champs[i]))),
      h('div', { class: 'rangee' },
        h('button', { class: 'bouton clair', type: 'button', onclick: fermer }, 'Annuler'),
        h('button', { class: 'bouton', type: 'button', onclick: enregistrer }, 'Enregistrer')));
  });
}

function effacer1(apres) {
  const n = store.totalTout();
  openOverlay((fermer) => fenetre('Effacer la progression ?',
    h('p', null, `${store.profil.nom} va perdre : ${n} étoile${n > 1 ? 's' : ''}, les niveaux ouverts des 4 chemins, les questions à revoir, et sa cabane avec ses billes et ses objets. Les autres élèves gardent tout.`),
    h('div', { class: 'rangee' },
      h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: fermer }, 'Garder'),
      h('button', { class: 'bouton clair', type: 'button', onclick: () => { fermer(); effacer2(apres); } }, 'Continuer'))));
}
function effacer2(apres) {
  openOverlay((fermer) => fenetre('C’est définitif',
    h('p', null, `On ne pourra pas retrouver les étoiles de ${store.profil.nom}. Effacer maintenant ?`),
    h('div', { class: 'rangee' },
      h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: fermer }, 'Garder'),
      h('button', { class: 'bouton clair', type: 'button', onclick: () => { store.effacerTout(); relire(); fermer(); apres(); } }, 'Tout effacer'))));
}

function credits() {
  openOverlay((fermer) => h('div', { class: 'fenetre credits', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Crédits' },
    h('h2', null, 'Crédits'),
    h('p', null, 'Voix enregistrées des chemins Verbe et Sujet : voix « Hugo » et « Ophélie », créées avec ElevenLabs (elevenlabs.io).'),
    h('p', null, 'Autres leçons, voix de synthèse : Brindille (Estelle), d’Eddy Bordi, huggingface.co/edbrdi/brindille, version 7661de7. Code et modèle sous licence Apache-2.0.'),
    h('p', null, 'Dictionnaire de prononciation dérivé du Montreal Forced Aligner (CC BY 4.0) ; genres des noms issus du Wiktionnaire (CC BY-SA 4.0).'),
    h('p', null, 'Voix Estelle issue de Pocket TTS de Kyutai (CC BY 4.0), enregistrement sous CC0. Réseau : AuroraTTS-100K d’AuroraAI-Research (Apache-2.0). Prononciations : Lex 1 (Apache-2.0).'),
    h('p', null, 'Texte complet des licences : fichier NOTICE.'),
    h('button', { class: 'bouton', type: 'button', 'data-autofocus': true, onclick: fermer }, 'Fermer')));
}

export const ouvrirReglages = {
  /** L'engrenage : un simple toucher dit seulement quoi faire. */
  bouton(apres) {
    let minuteur = 0;
    const commencer = () => {
      if (minuteur) return;
      b.classList.add('appui');
      minuteur = setTimeout(() => { arreter(); calcul(() => panneau(apres)); }, DUREE);
    };
    const arreter = () => { clearTimeout(minuteur); minuteur = 0; b.classList.remove('appui'); };
    const b = boutonIcone('reglages', 'Réglages pour l’adulte : appuyer 2 secondes', null, {
      onpointerdown: commencer, onpointerup: arreter, onpointerleave: arreter, onpointercancel: arreter, oncontextmenu: (e) => e.preventDefault(),
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); commencer(); } }, onkeyup: arreter, onblur: arreter,
    });
    b.classList.add('engrenage');
    return b;
  },
};
