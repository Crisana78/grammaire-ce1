// Les leçons, une par chemin : on les voit en ouvrant un crayon du menu, avant le chemin.
// **gras**, [V:mot] souligné en rouge, [S:mot] en bleu, [C:mot] en jaune, \n retour à la ligne.
// lecture : minutage de l'audio pour le trait sous les mots (voir js/lecture.js).
// audio : fichier lu par « Écouter » (voir README, « Les voix enregistrées ») ; sans audio, la voix Brindille lit le texte.

// Lecture suivie de la leçon du Sujet (voix Ophélie).
const LU_LECON_SUJET = [
  [0.00, 2.78, 'p1', 0, 8], [3.07, 4.18, 'p1', 9, -1],
  [5.63, 6.38, 'p2', 0, 2], [6.94, 8.20, 'p2', 3, 7], [8.63, 11.97, 'p2', 8, 18], [12.64, 14.19, 'p2', 19, -1],
  [15.00, 16.65, 'p3', 0, 6], [17.09, 17.51, 'p3', 7, 7], [17.94, 18.30, 'p3', 8, 8], [18.78, 19.88, 'p3', 9, 13], [20.27, 20.90, 'p3', 14, -1],
  [23.43, 24.77, 'ex1', 0, -1], [25.17, 26.52, 'dit', 'ex1', 1],
  [28.52, 29.35, 'ex2', 0, 3], [29.90, 30.51, 'ex2', 4, 4], [30.94, 32.48, 'dit', 'ex2', 4],
];

export const COURS = {
  verbe: {
    titre: 'Le verbe',
    points: [
      "Le **verbe** dit ce que l'on fait : courir, manger, jouer…",
      "Il **change** selon la personne (je joue, nous jouons) et il change selon le temps (hier je jouais, aujourd'hui je joue, demain je jouerai).",
      'Son **infinitif** est sa forme de base, celle du dictionnaire : jouer, finir, prendre.',
    ],
    exemples: ['Le chat [V:mange] sa pâtée.', '[V:mange] → il faut [V:manger].'],
    astuce: 'Pour trouver un verbe dans une phrase, utilise « ne… pas ».\nPour trouver son infinitif, dis « il faut… ».',
    audio: 'audio/verbe/lecon.mp3',
    // lecture suivie : voir js/lecture.js (blocs p1, p2, p3, ex1, ex2, astuce)
    lecture: [
      [0.00, 1.64, 'p1', 0, 6], [2.08, 4.23, 'p1', 7, -1],
      [5.24, 6.98, 'p2', 0, 4], [7.52, 8.13, 'p2', 5, 6], [8.53, 9.14, 'p2', 7, 8], [10.12, 11.49, 'p2', 9, 14],
      [12.04, 13.13, 'p2', 15, 17], [13.63, 14.78, 'p2', 18, 20], [15.27, 16.54, 'p2', 21, -1],
      [17.14, 20.39, 'p3', 0, 9], [20.82, 22.79, 'p3', 10, -1],
      [23.22, 26.51, 'astuce', 0, 8],
      [28.26, 29.80, 'ex1', 0, -1],
      [31.24, 32.62, 'np', 'ex1', [2], 0, 2],
      [33.22, 34.96, 'dit', 'ex1', 2],
      [35.50, 37.25, 'astuce', 9, 13], [37.56, 38.04, 'astuce', 14, 14],
      [38.62, 40.00, 'ex2', 1, -1],
    ],
  },
  sujet: {
    titre: 'Le sujet',
    points: [
      "Le **sujet**, c'est celui ou celle qui fait l'action (ou de qui on parle).",
      "Pour le trouver : je trouve d'abord le [V:verbe], puis je pose la question **« Qui est-ce qui … ? »** avec le verbe. La réponse est le [S:sujet] !",
      'Le sujet peut être un seul mot (Paul, elle) ou un groupe de mots (les enfants).',
    ],
    exemples: ['[S:Paul] [V:joue] au football.', 'Qui est-ce qui [V:joue] ? → [S:Paul]'],
    astuce: 'Qui est-ce qui [V:joue] ?',
    audio: 'audio/sujet/lecon.mp3',
    lecture: LU_LECON_SUJET,
  },
  complements: {
    titre: 'Les compléments',
    points: [
      "Les **compléments** donnent des précisions sur l'action.",
      'On les trouve avec les questions : **où ? quand ? qui ? quoi ? comment ?**',
      'On peut souvent les **déplacer** ou les **supprimer** : la phrase reste juste.',
      "Dans l'ordre : le [V:verbe], puis le [S:sujet], puis les [C:compléments].",
    ],
    exemples: ['[S:Le boulanger] [V:vend] [C:du pain] [C:tous les matins].', '[C:Tous les matins], [S:le boulanger] [V:vend] [C:du pain].'],
    astuce: 'Il vend quoi ? → du pain. Quand ? → tous les matins.',
  },
  conjugaison: {
    titre: 'La conjugaison',
    points: [
      'Le **verbe** change avec le temps et avec la personne.',
      "**Hier**, c'est le passé. **Aujourd'hui**, c'est le présent. **Demain**, c'est le futur.",
      'Dans les histoires, on lit aussi le **passé simple** : il [V:joua], elles [V:jouèrent].',
    ],
    exemples: ['Hier, il [V:jouait].', "Aujourd'hui, il [V:joue].", 'Demain, il [V:jouera].'],
    astuce: "Cherche qui fait l'action : il **joue**, nous **jouons**.",
  },
};