// Les leçons, une par chemin : on les voit en ouvrant un crayon du menu, avant le chemin.
// **gras**, [V:mot] souligné en rouge, [S:mot] en bleu, [C:mot] en jaune, \n retour à la ligne.
// audio : fichier lu par « Écouter » (voir README, « Les voix enregistrées ») ; sans audio, la voix Brindille lit le texte.

export const COURS = {
  verbe: {
    titre: 'Le verbe',
    points: [
      "Le **verbe** dit ce que l'on fait : courir, manger, jouer…",
      "Il **change** selon la personne (je joue, nous jouons) et selon le temps (hier je jouais, aujourd'hui je joue, demain je jouerai).",
      'Son **infinitif** est sa forme de base, celle du dictionnaire : jouer, finir, prendre.',
    ],
    exemples: ['Le chat [V:mange] sa pâtée.'],
    astuce: 'Pour trouver un verbe dans une phrase, utilise « ne… pas ».\nPour trouver son infinitif, dis « il faut… ».',
    audio: 'audio/verbe/lecon.mp3',
  },
  sujet: {
    titre: 'Le sujet',
    points: [
      "Le **sujet**, c'est celui ou celle qui fait l'action (ou de qui on parle).",
      "Pour le trouver : je trouve d'abord le [V:verbe], puis je pose la question **« Qui est-ce qui … ? »** avec le verbe. La réponse, c'est le [S:sujet] !",
      'Le sujet peut être un seul mot (Paul, elle) ou un groupe de mots (les enfants).',
    ],
    exemples: ['[S:Paul] [V:joue] au football.', 'Qui est-ce qui [V:joue] ? → [S:Paul]'],
    astuce: 'Le sujet commande le verbe : Paul **joue**, les enfants **jouent**.',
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