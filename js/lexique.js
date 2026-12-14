// Banques de mots du générateur de phrases (liste validée par l'enseignant le 10/12/2026).
//
// Référence : la liste Eduscol des mots fréquents (data/liste-1500). Les mots de la liste
// sont privilégiés ; ceux qui n'y sont pas sont justifiés dans data/mots-hors-liste.md.
// La provenance de chaque mot est dans data/mots-sources.md : pensez à la compléter si
// vous ajoutez un mot, puis lancez outils/test-contenu.html.

// --- Sujets -------------------------------------------------------------------
// p : personne (1, 2, 3) ; pl : pluriel ; type : 'humain' ou l'animal (voir ANIMAUX).
const pron = (t, p, pl) => ({ t, p, pl, type: 'humain', nature: 'pronom' });
const gn = (t, pl, type = 'humain') => ({ t, p: 3, pl, type, nature: 'gn' });
// pasOu : lieux où ce sujet ne va pas (le voisin ne compte pas « dans la classe ») ;
// pasVerbes : ce qu'il ne fait pas (« La maîtresse saute »).
// pasQuand : moments qui ne vont pas avec ce sujet (un adulte n'a pas de récréation).
const adulte = (t, pl = false, pasOu = ['classe', 'cour', 'lit', 'arbre', 'bain', 'cabane']) => ({ ...gn(t, pl), adulte: true, pasOu, pasVerbes: ['sauter', 'pleurer', 'grimper'], pasQuand: ['recreation'] });
const prenom = (t) => ({ t, p: 3, pl: false, type: 'humain', nature: 'prenom' });
// Le bébé ne fait que quelques actions (la liste pasVerbes est remplie après VERBES).
const BEBE = { ...gn('le bébé', false), pasOu: ['ecole', 'classe', 'cour', 'arbre', 'piscine', 'marche', 'bureau', 'boulangerie', 'magasin', 'bibliotheque', 'gare', 'port', 'rocher', 'escalier'], pasQuand: ['recreation', 'apresEcole'] };

export const SUJETS = [
  pron('je', 1, false), pron('tu', 2, false), pron('il', 3, false), pron('elle', 3, false),
  pron('nous', 1, true), pron('vous', 2, true), pron('ils', 3, true), pron('elles', 3, true),
  // groupes nominaux, enfants
  gn('mon frère', false), gn('ma sœur', false), gn('mon ami', false),
  gn('le petit garçon', false), gn('la petite fille', false),
  gn('les enfants', true), gn('mes amis', true), gn('les élèves', true), gn('mes cousins', true),
  gn('les filles', true), gn('les garçons', true), gn('mes camarades', true),
  gn('mon camarade', false), gn('ma cousine', false),
  // groupes nominaux, adultes
  adulte('la maîtresse', false, ['chambre', 'lit', 'arbre']), adulte('le facteur'), adulte('mon père'), adulte('ma mère'),
  adulte('mon oncle'), adulte('le voisin'), adulte('la voisine'), adulte('le docteur'), adulte('la dame'),
  adulte('mes parents', true),
  // ajouts du 13/12/2026 : famille, métiers, contes
  adulte('le maître', false, ['chambre', 'lit', 'arbre', 'bain', 'cabane']), adulte('ma grand-mère'), adulte('mon grand-père'), adulte('mes grands-parents', true),
  adulte('ma tante'), adulte('le médecin'), adulte('le marchand'), adulte('le fermier'), adulte('la fermière'), adulte('le boulanger'),
  adulte('le pompier'), adulte('le jardinier'), adulte('le cuisinier'), adulte('la coiffeuse'), adulte('le coiffeur'), adulte('le policier'),
  adulte('la policière'), adulte('le vétérinaire'), adulte('la vendeuse'), adulte('le musicien'), adulte('la chanteuse'), adulte('le peintre'),
  adulte('le roi'), adulte('la reine'), adulte('le prince'), adulte('la princesse'),
  BEBE,
  // groupes nominaux, animaux
  gn('le chien', false, 'chien'), gn('les chiens', true, 'chien'),
  gn('le chat', false, 'chat'), gn('les chats', true, 'chat'),
  gn('la vache', false, 'vache'), gn('les vaches', true, 'vache'),
  gn('les oiseaux', true, 'oiseau'),
  gn('le cheval', false, 'cheval'), gn('les chevaux', true, 'cheval'),
  gn('le loup', false, 'loup'), gn('les loups', true, 'loup'), gn('le renard', false, 'loup'),
  gn('le lapin', false, 'lapin'), gn('les lapins', true, 'lapin'), gn('la souris', false, 'souris'), gn('le hamster', false, 'hamster'),
  gn('le mouton', false, 'mouton'), gn('les moutons', true, 'mouton'), gn('la chèvre', false, 'mouton'), gn("l'âne", false, 'mouton'),
  gn('le cochon', false, 'cochon'), gn('la poule', false, 'poule'), gn('les poules', true, 'poule'),
  gn('le canard', false, 'canard'), gn('les canards', true, 'canard'),
  gn("l'ours", false, 'ours'), gn("l'écureuil", false, 'ecureuil'), gn('le hérisson', false, 'herisson'),
  gn('le lion', false, 'lion'), gn('les lions', true, 'lion'), gn('le tigre', false, 'tigre'), gn('les tigres', true, 'tigre'), gn('la panthère', false, 'tigre'),
  gn('la girafe', false, 'girafe'), gn('les girafes', true, 'girafe'), gn("l'éléphant", false, 'girafe'), gn('les éléphants', true, 'girafe'),
  gn('le singe', false, 'singe'), gn('les singes', true, 'singe'),
  gn('le serpent', false, 'serpent'), gn('le lézard', false, 'lezard'), gn('la tortue', false, 'tortue'), gn('le crocodile', false, 'crocodile'),
  gn('la grenouille', false, 'grenouille'), gn('le dauphin', false, 'dauphin'), gn('les dauphins', true, 'dauphin'), gn('la baleine', false, 'dauphin'),
  // prénoms
  prenom('Léo'), prenom('Paul'), prenom('Tom'), prenom('Lina'), prenom('Léa'), prenom('Inès'),
  prenom('Hugo'), prenom('Jade'), prenom('Adam'), prenom('Emma'), prenom('Noé'), prenom('Chloé'), prenom('Sami'), prenom('Zoé'),
];

// Groupes nominaux plus longs, pour les niveaux avancés : « le petit chat noir ».
export const SUJETS_LONGS = [
  gn('le petit chat noir', false, 'chat'), gn('le chat de la voisine', false, 'chat'), gn('les petits chats', true, 'chat'),
  gn('le gros chien noir', false, 'chien'), gn('le petit chien de Léo', false, 'chien'), gn('les gros chiens', true, 'chien'),
  gn('le grand cheval blanc', false, 'cheval'), gn('les grands chevaux', true, 'cheval'),
  gn('le grand loup gris', false, 'loup'), gn('les petits oiseaux', true, 'oiseau'),
  gn('mon petit frère', false), gn('ma grande sœur', false), gn('la sœur de Tom', false), gn('le frère de Lina', false),
  gn('les amis de Paul', true), gn('les petites filles', true), gn('les grands élèves', true),
  gn('mon grand chien', false, 'chien'), gn('mon gros chat gris', false, 'chat'), gn('la grosse vache noire', false, 'vache'),
  gn('la petite souris grise', false, 'souris'), gn('le petit lapin blanc', false, 'lapin'), gn('les petits lapins gris', true, 'lapin'),
  gn('le grand lion', false, 'lion'), gn('le petit singe', false, 'singe'), gn('la grande girafe', false, 'girafe'), gn('la petite tortue', false, 'tortue'),
  gn('mon grand frère', false), gn('la petite sœur de Léo', false), adulte('mon jeune voisin'), adulte('la grande dame blonde'),
];

// Deux verbes qui vont bien ensemble : « Léo mange et boit », « Il rit puis il court ».
export const PAIRES = [['manger', 'boire'], ['boire', 'manger'], ['rire', 'courir'], ['rire', 'sauter'], ['chanter', 'danser'],
  ['danser', 'chanter'], ['courir', 'sauter'], ['sauter', 'courir'], ['jouer', 'rire'], ['jouer', 'courir'], ['jouer', 'chanter'],
  ['crier', 'courir'], ['parler', 'rire'], ['dessiner', 'chanter'], ['marcher', 'parler'], ['marcher', 'courir'],
  ['manger', 'dormir'], ['boire', 'dormir'], ['travailler', 'jouer'], ['jouer', 'manger'], ['courir', 'boire'], ['jouer', 'dormir']];

// Deux verbes qui ont chacun leur complément : « Mon grand chien mange un os et boit de l'eau. »
export const PAIRES_COMPLETES = [
  ['manger', 'boire'], ['boire', 'manger'], ['chanter', 'danser'], ['regarder', 'écouter'], ['écouter', 'dessiner'], ['dessiner', 'chanter'],
  ['préparer', 'manger'], ['couper', 'manger'], ['éplucher', 'couper'], ['laver', 'ranger'], ['ramasser', 'porter'], ['terminer', 'jouer'],
  ['terminer', 'ranger'], ['ranger', 'jouer'], ['raconter', 'chanter'], ['manger', 'regarder'], ['retrouver', 'jouer'], ['inviter', 'préparer'],
  ['planter', 'arroser'], ['arroser', 'récolter'], ['lancer', 'courir'], ['marcher', 'regarder'], ['marcher', 'écouter'], ['travailler', 'jouer'],
  ['fermer', 'allumer'], ['décorer', 'inviter'], ['découper', 'coller'], ['coller', 'dessiner'], ['caresser', 'brosser'], ['aider', 'préparer'],
  ['jouer', 'manger'], ['rire', 'courir'],
];
// Les mêmes, pour les animaux (« Elles creusent un trou et dorment » ne va pas pour des personnes).
export const PAIRES_ANIMAUX = [
  ['manger', 'boire'], ['courir', 'sauter'], ['manger', 'dormir'], ['boire', 'dormir'], ['marcher', 'dormir'], ['creuser', 'dormir'],
  ['sauter', 'manger'], ['courir', 'boire'], ['nager', 'manger'], ['ramper', 'dormir'], ['grimper', 'manger'], ['galoper', 'boire'], ['voler', 'chanter'],
];

// Sujets que l'on remplace par « elle » ou « elles » (les autres : « il » ou « ils »).
export const FEMININS = new Set(['ma cousine', 'ma grand-mère', 'ma tante', 'la fermière', 'la coiffeuse', 'la policière', 'la vendeuse',
  'la chanteuse', 'la reine', 'la princesse', 'Jade', 'Emma', 'Chloé', 'Zoé', 'ma sœur', 'la petite fille', 'les filles', 'la maîtresse', 'ma mère', 'la voisine',
  'la dame', 'la vache', 'les vaches', 'Lina', 'Léa', 'Inès', 'ma grande sœur', 'la sœur de Tom', 'les petites filles',
  'la souris', 'la chèvre', 'la poule', 'les poules', 'la panthère', 'la girafe', 'les girafes', 'la tortue', 'la grenouille', 'la baleine',
  'la grosse vache noire', 'la petite souris grise', 'la grande girafe', 'la petite tortue', 'la petite sœur de Léo', 'la grande dame blonde']);

// Sujets que l'on peut dessiner (exercice « Écris le sujet ») : l'image et les noms acceptés
// (« le chien », « un chien », « mon chien »… ; g : m, f ou p pour le pluriel).
export const IMAGES = {
  'le chien': { e: '🐶', noms: ['chien'], g: 'm' }, 'les chiens': { e: '🐶🐶', noms: ['chiens'], g: 'p' },
  'le chat': { e: '🐱', noms: ['chat'], g: 'm' }, 'les chats': { e: '🐱🐱', noms: ['chats'], g: 'p' },
  'la vache': { e: '🐮', noms: ['vache'], g: 'f' }, 'les vaches': { e: '🐮🐮', noms: ['vaches'], g: 'p' },
  'les oiseaux': { e: '🐦🐦', noms: ['oiseaux'], g: 'p' },
  'le cheval': { e: '🐴', noms: ['cheval'], g: 'm' }, 'les chevaux': { e: '🐴🐴', noms: ['chevaux'], g: 'p' },
  'le loup': { e: '🐺', noms: ['loup'], g: 'm' }, 'les loups': { e: '🐺🐺', noms: ['loups'], g: 'p' },
  'le lion': { e: '🦁', noms: ['lion'], g: 'm' }, 'les lions': { e: '🦁🦁', noms: ['lions'], g: 'p' },
  'le tigre': { e: '🐯', noms: ['tigre'], g: 'm' }, 'la girafe': { e: '🦒', noms: ['girafe'], g: 'f' },
  'le singe': { e: '🐵', noms: ['singe'], g: 'm' }, 'les singes': { e: '🐵🐵', noms: ['singes'], g: 'p' },
  'le lapin': { e: '🐰', noms: ['lapin'], g: 'm' }, 'les lapins': { e: '🐰🐰', noms: ['lapins'], g: 'p' },
  'le mouton': { e: '🐑', noms: ['mouton'], g: 'm' }, 'les moutons': { e: '🐑🐑', noms: ['moutons'], g: 'p' },
  'la poule': { e: '🐔', noms: ['poule'], g: 'f' }, 'les poules': { e: '🐔🐔', noms: ['poules'], g: 'p' },
  'le canard': { e: '🦆', noms: ['canard'], g: 'm' }, 'le cochon': { e: '🐷', noms: ['cochon'], g: 'm' },
  'le renard': { e: '🦊', noms: ['renard'], g: 'm' }, 'le hérisson': { e: '🦔', noms: ['hérisson'], g: 'm' },
  'le serpent': { e: '🐍', noms: ['serpent'], g: 'm' }, 'la tortue': { e: '🐢', noms: ['tortue'], g: 'f' },
  'le crocodile': { e: '🐊', noms: ['crocodile'], g: 'm' }, 'le lézard': { e: '🦎', noms: ['lézard'], g: 'm' },
  'la grenouille': { e: '🐸', noms: ['grenouille'], g: 'f' }, 'le dauphin': { e: '🐬', noms: ['dauphin'], g: 'm' },
  'la baleine': { e: '🐳', noms: ['baleine'], g: 'f' },
  'le petit garçon': { e: '👦', noms: ['petit garçon', 'garçon'], g: 'm' },
  'la petite fille': { e: '👧', noms: ['petite fille', 'fille'], g: 'f' },
  'les enfants': { e: '👧👦', noms: ['enfants'], g: 'p' },
  'les filles': { e: '👧👧', noms: ['filles', 'petites filles'], g: 'p' },
  'les garçons': { e: '👦👦', noms: ['garçons', 'petits garçons'], g: 'p' },
  'la maîtresse': { e: '👩‍🏫', noms: ['maîtresse'], g: 'f' },
  'le docteur': { e: '🧑‍⚕️', noms: ['docteur'], g: 'm' },
};

// --- Compléments --------------------------------------------------------------
export const OU = {
  jardin: 'dans le jardin', ecole: "à l'école", table: 'sur la table', parc: 'au parc',
  cuisine: 'dans la cuisine', lit: 'sous le lit', piscine: 'à la piscine', cour: 'dans la cour',
  classe: 'dans la classe', maison: 'à la maison', rue: 'dans la rue', champ: 'dans le champ',
  arbre: "dans l'arbre", foret: 'dans la forêt', bois: 'dans le bois', ferme: 'à la ferme',
  chambre: 'dans la chambre', toit: 'sur le toit', branche: 'sur la branche', chaise: 'sur la chaise',
  campagne: 'à la campagne', montagne: 'à la montagne', village: 'au village', ville: 'en ville',
  marche: 'au marché', aLaMer: 'à la mer', dansLaMer: 'dans la mer', sable: 'dans le sable',
  chemin: 'sur le chemin',
  // pour les animaux sauvages
  ciel: 'dans le ciel', riviere: 'dans la rivière', savane: 'dans la savane', jungle: 'dans la jungle', zoo: 'au zoo',
};

// hier et demain changent le temps du verbe et se placent en tête : « Hier, le chat mangeait… »
export const QUAND = {
  ceMatin: 'ce matin', leMatin: 'le matin', midi: 'à midi', soir: 'le soir', ceSoir: 'ce soir',
  nuit: 'la nuit', jours: 'tous les jours', apresEcole: "après l'école", dimanche: 'dimanche',
  aujourdhui: "aujourd'hui", maintenant: 'maintenant',
  hiver: 'en hiver', ete: 'en été', printemps: 'au printemps',
  hier: 'hier', demain: 'demain',
};
export const TEMPS_DE = { hier: 'imparfait', demain: 'futur' };
// Exercice « Passé, présent, futur » : le début de la phrase aide à trouver le temps.
// « semaine » ne va qu'avec ce que l'on fait un jour ou plus (pas « ferme la porte »).
export const MOMENTS = {
  imparfait: ['hier', 'hier matin', 'la semaine dernière'],
  present: ["aujourd'hui", 'maintenant', 'en ce moment'],
  futur: ['demain', 'demain matin', 'bientôt', 'la semaine prochaine'],
};
export const AVEC_SEMAINE = ['jouer', 'nager', 'travailler', 'danser', 'chanter', 'être', 'aller', 'arriver', 'voyager', 'préparer', 'inviter',
  'retrouver', 'rester', 'marcher', 'planter', 'visiter', 'cuisiner', 'décorer', 'aider', 'récolter'];
// Compléments de temps qui ne vont pas avec un temps du verbe :
// pas de « Demain, il jouait », ni de « Maintenant, il jouera », ni de « Ce soir, il jouait ».
export const TEMPS_INTERDITS = {
  present: ['hier', 'demain'],
  imparfait: ['demain', 'ceSoir', 'aujourdhui', 'maintenant'],
  futur: ['hier', 'ceMatin', 'maintenant'],
  passeSimple: ['demain', 'ceSoir', 'aujourdhui', 'maintenant', 'leMatin', 'midi', 'soir', 'nuit', 'jours', 'dimanche', 'hiver', 'ete', 'printemps', 'apresEcole'],
};
// Actions faites en un instant : à l'imparfait, seulement avec une habitude
// (« Tous les jours, il entrait dans la classe », pas « Hier, elles rencontraient le voisin »).
export const PONCTUELS = ['arriver', 'commencer', 'trouver', 'retrouver', 'oublier', 'cacher', 'poser', 'apporter',
  'terminer', 'fermer', 'allumer', 'inviter', 'rencontrer', 'entrer', 'rentrer', 'monter',
  'gagner', 'accrocher', 'saluer', 'attraper', 'réveiller', 'plonger'];
export const HABITUDES = ['leMatin', 'midi', 'soir', 'nuit', 'jours', 'apresEcole', 'dimanche', 'hiver', 'ete', 'printemps'];
// Ces compléments de temps ne vont qu'avec certains verbes : « Les oiseaux chantent au
// printemps », « Je rêve la nuit », mais pas « Il range sa chambre en été ».
const AVEC_SAISON = ['jouer', 'nager', 'marcher', 'être', 'aller', 'manger', 'chanter', 'ramasser', 'arriver', 'voyager', 'rester', 'travailler', 'courir'];
const AVEC_NUIT = ['dormir', 'rêver', 'être', 'rester', 'arriver', 'rentrer', 'travailler', 'regarder', 'écouter', 'fermer', 'allumer', 'manger', 'marcher'];
export const QUAND_LIMITE = { hiver: AVEC_SAISON, ete: [...AVEC_SAISON, 'arroser', 'récolter'], printemps: [...AVEC_SAISON, 'planter'], nuit: AVEC_NUIT };
// Pas pour un animal : « Le loup marche après l'école ».
export const QUAND_HUMAINS = ['apresEcole'];

// Compléments que l'on peut mettre en tête de phrase (niveaux 2 et 3) : tous les compléments
// de temps, et le lieu quand il dit où se passe l'action (« Dans le jardin, les enfants
// jouent. »). Pas quand le lieu est là où l'on va ou là où l'on est : « À l'école, il va »,
// « Dans la cuisine, le chat est » ne se disent pas.
export const OU_EN_TETE = ['jouer', 'chanter', 'manger', 'goûter', 'sauter', 'danser', 'dessiner', 'regarder',
  'écouter', 'marcher', 'nager', 'préparer', 'montrer', 'commencer', 'chercher', 'travailler', 'parler', 'crier',
  'compter', 'trouver', 'retrouver', 'oublier', 'raconter', 'inventer', 'terminer', 'fermer', 'allumer', 'ramasser',
  'couper', 'creuser', 'caresser', 'rencontrer', 'faire', 'courir', 'boire', 'rire', 'dormir',
  'pleurer', 'aider', 'saluer', 'planter', 'arroser', 'récolter', 'cuisiner', 'mélanger', 'éplucher', 'croquer', 'dévorer', 'coller', 'découper',
  'attraper', 'lancer', 'bavarder', 'brosser', 'soigner', 'respirer', 'fabriquer', 'galoper', 'voler'];

export const COMMENT = {
  vite: 'vite', doucement: 'doucement', lentement: 'lentement', tranquillement: 'tranquillement',
  bien: 'bien', fort: 'fort', ensemble: 'ensemble',
  plaisir: 'avec plaisir', joie: 'avec joie', soin: 'avec soin', attention: 'avec attention',
  silence: 'en silence', bruit: 'sans bruit', train: 'en train', voiture: 'en voiture',
};
// Ces adverbes d'un seul mot se placent juste après le verbe : « Léo range vite son livre. »
export const ADVERBES = new Set(['vite', 'doucement', 'lentement', 'tranquillement', 'bien', 'fort', 'ensemble']);
// « ensemble » demande un sujet au pluriel ; un animal ne voyage pas en train.
export const PLURIEL_SEULEMENT = ['ensemble'];
export const HUMAINS_SEULEMENT = ['train', 'voiture', 'soin', 'attention'];

// Ce qu'un adulte ne fait pas (« Le facteur commence ses devoirs »).
export const ENFANTS_SEULEMENT = ['ses devoirs', 'ses jeux', 'ses camarades', 'la maîtresse', 'le maître', 'son cahier', 'sa trousse', 'son cartable',
  'sa règle', 'sa poupée', 'une poupée', 'ses chaussures'];

// « Léo caresse le chat » : qui ou quoi ? On hésite, donc un animal n'est jamais la réponse
// d'un exercice « qui ? » ou « quoi ? » (il peut être ailleurs dans la phrase).
export const QUI_OU_QUOI = /(^| )(chats?|chiens?|cheval|oiseaux?|animaux|lapins?|tortues?|hamsters?|lions?|girafes?|éléphants?|serpents?|crocodiles?|canards?|écureuils?|chèvres?|lézards?|grenouilles?|souris)$/;

// Le possessif suit le sujet : je range mon livre, nous rangeons notre chambre…
export const POSSESSIFS = {
  son: ['mon', 'ton', 'son', 'notre', 'votre', 'leur'],
  sa: ['ma', 'ta', 'sa', 'notre', 'votre', 'leur'],
  ses: ['mes', 'tes', 'ses', 'nos', 'vos', 'leurs'],
};

// Deux compléments qui ne vont pas ensemble dans la même phrase.
export const INCOMPATIBLES = [
  ['ecole', 'apresEcole'], ['classe', 'apresEcole'], ['cour', 'apresEcole'],
  ...['ecole', 'classe', 'cour', 'marche', 'piscine', 'parc'].map((k) => [k, 'nuit']),
  ['dansLaMer', 'hiver'], ['le cheval', 'maison'], ['la chèvre', 'maison'],
  // « Nous restons sous le lit en hiver »
  ...['hiver', 'ete', 'printemps'].map((k) => ['lit', k]),
  // la maîtresse n'est pas à la maison, les parents ne sont pas en classe, personne n'est sous le lit
  ...['maison', 'cuisine', 'chambre', 'soir', 'ceSoir', 'nuit', 'dimanche'].map((k) => ['la maîtresse', k]),
  ['ses parents', 'classe'],
  ...['ses amis', 'ses parents', 'ses camarades'].flatMap((t) => [[t, 'lit'], [t, 'nuit']]),
  // on ne va pas dans la cuisine en voiture
  ...['jardin', 'cuisine', 'classe', 'chambre', 'champ', 'foret', 'cour'].flatMap((k) => [[k, 'train'], [k, 'voiture']]),
];

// --- Verbes -------------------------------------------------------------------
// seul   : la phrase « Sujet + verbe. » a du sens (« Léo joue. »)
// besoin : complément obligatoire ('quoi', c'est-à-dire quoi ou qui, ou bien 'ou')
// quoi, qui, ou, comment : compléments possibles ; quand : liste réduite (sinon tous)
export const VERBES = [
  // banque de départ
  { inf: 'jouer', seul: true, ou: ['jardin', 'parc', 'ecole', 'cour', 'maison', 'chambre', 'sable'], comment: ['plaisir', 'joie', 'tranquillement', 'silence', 'bien', 'ensemble'] },
  { inf: 'chanter', seul: true, quoi: ['une chanson'], ou: ['jardin', 'ecole', 'cuisine', 'classe', 'maison', 'chambre'], comment: ['doucement', 'plaisir', 'joie', 'bien', 'ensemble'] },
  { inf: 'manger', seul: true, quoi: ['du pain', 'un gâteau', 'un fruit', 'du poisson', 'une pomme', 'une poire', 'une banane', 'une orange', 'des fraises', 'des cerises', 'du raisin', 'un abricot', 'une tomate', 'des carottes', 'de la salade', 'des haricots', 'des légumes'], ou: ['cuisine', 'jardin', 'maison', 'ecole'], comment: ['vite', 'doucement', 'lentement', 'tranquillement', 'plaisir', 'silence'] },
  { inf: 'goûter', seul: true, quoi: ['du pain', 'un gâteau', 'un fruit', 'une banane', 'des fraises', 'un kiwi'], ou: ['cuisine', 'jardin', 'maison'], comment: ['doucement', 'tranquillement', 'plaisir'], quand: ['apresEcole', 'dimanche', 'jours', 'aujourdhui', 'hier', 'demain'] },
  { inf: 'ranger', seul: true, quoi: ['son livre', 'ses jeux', 'son sac', 'sa chambre'], comment: ['vite', 'tranquillement', 'silence', 'bien', 'soin', 'ensemble'] },
  { inf: 'laver', besoin: 'quoi', quoi: ['la voiture', 'des vêtements', 'la maison', 'la table', 'sa robe', 'sa chemise', 'le chien', 'une pomme', 'la salade', 'des légumes'], comment: ['vite', 'doucement', 'bien', 'soin'] },
  { inf: 'sauter', seul: true, ou: ['jardin', 'parc', 'cour', 'sable', 'champ'], comment: ['plaisir', 'joie', 'bien'] },
  { inf: 'danser', seul: true, ou: ['jardin', 'parc', 'ecole', 'cuisine', 'classe', 'maison', 'chambre'], comment: ['doucement', 'tranquillement', 'plaisir', 'joie', 'bien', 'ensemble'] },
  { inf: 'dessiner', seul: true, quoi: ['des fleurs', 'un chat', 'un arbre', 'une étoile', 'un oiseau', 'un cheval', 'un lion', 'une girafe', 'un éléphant', 'une tortue', 'un serpent', 'un crocodile', 'une pomme', 'une citrouille'], ou: ['ecole', 'classe', 'cuisine', 'maison', 'chambre'], comment: ['vite', 'tranquillement', 'plaisir', 'silence', 'bien', 'soin'] },
  { inf: 'regarder', besoin: 'quoi', qui: ['ses amis', 'ses camarades'], quoi: ['des fleurs', 'son livre', 'les oiseaux', 'les canards', 'les écureuils', 'le ciel', 'une image', 'le train'], ou: ['jardin', 'parc'], comment: ['tranquillement', 'plaisir', 'silence', 'attention'] },
  { inf: 'écouter', besoin: 'quoi', qui: ['la maîtresse', 'ses parents', 'ses amis'], quoi: ['une chanson', 'de la musique', 'une histoire', 'les oiseaux', 'la pluie'], ou: ['classe', 'maison', 'cuisine', 'chambre'], comment: ['tranquillement', 'plaisir', 'silence', 'attention'] },
  { inf: 'marcher', seul: true, ou: ['jardin', 'parc', 'rue', 'cour', 'champ', 'foret', 'bois', 'chemin', 'sable', 'campagne', 'montagne'], comment: ['vite', 'doucement', 'lentement', 'tranquillement', 'silence', 'bruit', 'ensemble'] },
  { inf: 'nager', seul: true, ou: ['piscine', 'dansLaMer'], comment: ['vite', 'doucement', 'lentement', 'plaisir', 'tranquillement', 'bien'] },
  { inf: 'rêver', seul: true, comment: ['tranquillement'], quand: ['soir', 'ceSoir', 'nuit', 'hier'] },
  { inf: 'préparer', besoin: 'quoi', quoi: ['un gâteau', 'le repas', 'son sac', 'une salade', 'des légumes'], ou: ['cuisine', 'maison'], comment: ['vite', 'tranquillement', 'plaisir', 'soin', 'ensemble'] },
  { inf: 'montrer', besoin: 'quoi', quoi: ['son livre', 'des fleurs', 'ses devoirs', 'une image', 'une lettre'], ou: ['ecole', 'classe'], comment: ['plaisir', 'joie'] },
  { inf: 'arriver', seul: true, ou: ['ecole', 'parc', 'jardin', 'cuisine', 'maison', 'piscine', 'classe', 'ferme', 'village', 'campagne', 'montagne', 'aLaMer', 'marche', 'foret'], comment: ['vite', 'doucement', 'tranquillement', 'silence', 'bruit'] },
  { inf: 'aimer', besoin: 'quoi', qui: ['ses parents', 'ses amis', 'ses cousins'], quoi: ['les fleurs', 'une chanson', 'son livre', 'les gâteaux', 'la musique', 'les fruits', 'les histoires', 'les animaux', 'la mer', 'les étoiles', 'les fraises', 'les cerises', 'les carottes', 'les tomates', 'les légumes', 'les lapins', 'les tortues'], quand: [] },
  // ajouts (liste Eduscol)
  { inf: 'commencer', besoin: 'quoi', quoi: ['ses devoirs', 'une histoire', 'un jeu', 'une chanson'], ou: ['classe', 'maison'], comment: ['vite', 'tranquillement', 'silence'] },
  { inf: 'chercher', besoin: 'quoi', qui: ['ses amis', 'ses parents', 'ses camarades'], quoi: ['son livre', 'ses jeux', 'son sac', 'le chat'], ou: ['jardin', 'maison', 'cuisine', 'lit', 'chambre'], comment: ['vite'] },
  { inf: 'porter', besoin: 'quoi', quoi: ['son sac', 'des fleurs', 'un gâteau', 'une lettre', 'du bois', 'un melon', 'une citrouille'], ou: ['ecole', 'maison', 'cuisine'], comment: ['doucement', 'vite', 'soin'] },
  { inf: 'travailler', seul: true, ou: ['ecole', 'classe', 'maison', 'jardin', 'ferme', 'champ'], comment: ['bien', 'silence', 'tranquillement', 'vite', 'ensemble'] },
  { inf: 'parler', seul: true, ou: ['classe', 'cuisine', 'maison', 'cour', 'jardin'], comment: ['doucement', 'fort', 'lentement', 'bien'] },
  { inf: 'crier', seul: true, ou: ['cour', 'jardin', 'parc', 'rue'], comment: ['fort'] },
  { inf: 'compter', seul: true, ou: ['classe', 'ecole'], comment: ['vite', 'lentement', 'bien', 'silence'] },
  { inf: 'trouver', besoin: 'quoi', quoi: ['son livre', 'son sac', 'une lettre', 'ses jeux'], ou: ['jardin', 'chambre', 'classe', 'lit'] },
  { inf: 'retrouver', besoin: 'quoi', qui: ['ses amis', 'ses parents', 'ses cousins', 'ses camarades'], quoi: ['son livre', 'son sac', 'ses jeux'], ou: ['jardin', 'chambre', 'classe', 'parc', 'ecole'] },
  { inf: 'oublier', besoin: 'quoi', quoi: ['son sac', 'son livre', 'ses devoirs'], ou: ['ecole', 'classe', 'maison'] },
  { inf: 'cacher', besoin: 'quoi', quoi: ['son livre', 'ses jeux', 'une lettre', 'son sac'], ou: ['jardin', 'lit', 'chambre'], comment: ['vite'] },
  { inf: 'poser', besoin: 'quoi', quoi: ['son livre', 'son sac', 'des fleurs', 'une lettre'], ou: ['table', 'chaise'], comment: ['doucement', 'soin'] },
  { inf: 'apporter', besoin: 'quoi', quoi: ['un gâteau', 'des fleurs', 'son livre', 'une lettre', 'des fruits', 'du pain', 'des cerises', 'un melon', 'des légumes'], ou: ['ecole', 'classe', 'maison', 'cuisine'], comment: ['vite', 'soin'] },
  { inf: 'raconter', besoin: 'quoi', quoi: ['une histoire'], ou: ['classe', 'chambre', 'maison'], comment: ['doucement', 'lentement', 'bien', 'joie'] },
  { inf: 'inventer', besoin: 'quoi', quoi: ['une histoire', 'un jeu', 'une chanson'], ou: ['classe', 'chambre', 'maison'], comment: ['vite', 'plaisir', 'ensemble'] },
  { inf: 'terminer', besoin: 'quoi', quoi: ['ses devoirs', 'son livre', 'une histoire'], ou: ['classe', 'maison', 'chambre'], comment: ['vite', 'tranquillement', 'silence'] },
  { inf: 'fermer', besoin: 'quoi', quoi: ['la porte', 'la fenêtre', 'son livre', 'son sac'], ou: ['classe', 'cuisine', 'chambre', 'maison'], comment: ['doucement', 'vite', 'bruit'] },
  { inf: 'allumer', besoin: 'quoi', quoi: ['la lumière'], ou: ['chambre', 'cuisine', 'classe', 'maison'], comment: ['vite'] },
  { inf: 'ramasser', besoin: 'quoi', quoi: ['des fleurs', 'des fruits', 'ses jeux', 'du bois', 'des pommes', 'des poires'], ou: ['jardin', 'parc', 'cour', 'foret', 'bois', 'champ'], comment: ['vite', 'soin', 'ensemble'] },
  { inf: 'couper', besoin: 'quoi', quoi: ['du pain', 'des fleurs', 'une pomme', 'un melon', 'un citron', 'des carottes', 'des poireaux', 'un concombre'], ou: ['cuisine', 'jardin'], comment: ['vite', 'soin'] },
  { inf: 'creuser', besoin: 'quoi', quoi: ['un trou'], ou: ['jardin', 'sable', 'champ'], comment: ['vite', 'ensemble'] },
  { inf: 'caresser', besoin: 'quoi', quoi: ['le chat', 'le chien', 'le cheval', 'le lapin', 'la chèvre'], ou: ['jardin', 'maison', 'ferme'], comment: ['doucement'] },
  { inf: 'inviter', besoin: 'quoi', qui: ['ses amis', 'ses camarades', 'ses cousins', 'la voisine'], ou: ['maison'], comment: ['plaisir', 'joie'] },
  { inf: 'rencontrer', besoin: 'quoi', qui: ['ses amis', 'ses camarades', 'le voisin', 'la voisine', 'le facteur', 'la maîtresse'], ou: ['parc', 'rue', 'ecole', 'marche', 'village'] },
  { inf: 'rester', besoin: 'ou', ou: ['maison', 'classe', 'jardin', 'chambre', 'cuisine', 'lit', 'ferme', 'champ'], comment: ['tranquillement', 'silence'] },
  { inf: 'entrer', besoin: 'ou', ou: ['classe', 'cuisine', 'chambre', 'jardin', 'cour', 'foret'], comment: ['doucement', 'vite', 'silence', 'bruit'] },
  { inf: 'rentrer', seul: true, ou: ['maison', 'ecole', 'classe', 'ferme'], comment: ['vite', 'tranquillement', 'bruit'] },
  { inf: 'monter', besoin: 'ou', ou: ['arbre', 'chambre'], comment: ['vite', 'doucement', 'lentement', 'bruit'] },
  { inf: 'habiter', besoin: 'ou', ou: ['village', 'campagne', 'montagne', 'ferme', 'ville'], quand: [] },
  { inf: 'voyager', seul: true, comment: ['train', 'voiture'] },
  // ajouts du 12/12/2026 (demande de l'enseignant : plus de verbes en -er)
  { inf: 'planter', besoin: 'quoi', quoi: ['un arbre', 'des fleurs', 'des tomates', 'des carottes', 'des salades', 'des radis', 'des courgettes'], ou: ['jardin', 'champ', 'ferme'], comment: ['soin', 'vite', 'ensemble'] },
  { inf: 'arroser', besoin: 'quoi', quoi: ['les fleurs', 'les tomates', 'les salades', 'les fraises', 'les courgettes'], ou: ['jardin'], comment: ['soin', 'doucement'] },
  { inf: 'récolter', besoin: 'quoi', quoi: ['des tomates', 'des carottes', 'des poireaux', 'des haricots', 'des courgettes', 'des citrouilles', 'des fraises'], ou: ['jardin', 'champ', 'ferme'], comment: ['soin', 'ensemble', 'vite'] },
  { inf: 'cuisiner', seul: true, quoi: ['des légumes', 'du poisson', 'des haricots', 'des courgettes', 'une aubergine', 'une citrouille'], ou: ['maison'], comment: ['plaisir', 'bien', 'vite', 'ensemble'] },
  { inf: 'mélanger', besoin: 'quoi', quoi: ['la salade', 'les légumes', 'les fruits'], ou: ['cuisine'], comment: ['doucement', 'vite'] },
  { inf: 'éplucher', besoin: 'quoi', quoi: ['une pomme', 'une poire', 'une banane', 'une orange', 'des carottes', 'un oignon'], ou: ['cuisine'], comment: ['vite', 'soin'] },
  { inf: 'croquer', besoin: 'quoi', quoi: ['une pomme', 'une poire', 'une carotte', 'un radis', 'une prune'], ou: ['jardin', 'cuisine', 'cour'], comment: ['plaisir'] },
  { inf: 'dévorer', besoin: 'quoi', quoi: ['un gâteau', 'des cerises', 'des fraises', 'une banane', 'des framboises'], ou: ['cuisine', 'jardin'], comment: ['plaisir'] },
  { inf: 'découper', besoin: 'quoi', quoi: ['une image', 'du pain', 'un melon', 'une tomate', 'un ananas'], ou: ['cuisine', 'maison'], comment: ['vite', 'soin'] },
  { inf: 'coller', besoin: 'quoi', quoi: ['une image', 'des images', 'une étoile'], ou: ['classe', 'chambre'], comment: ['vite', 'soin', 'bien'] },
  { inf: 'décorer', besoin: 'quoi', quoi: ['la classe', 'la maison', 'un gâteau', 'sa chambre'], comment: ['soin', 'plaisir', 'joie', 'ensemble'] },
  { inf: 'fabriquer', besoin: 'quoi', quoi: ['un jeu', 'une table', 'une chaise'], ou: ['maison', 'jardin'], comment: ['vite', 'soin', 'ensemble'] },
  { inf: 'réparer', besoin: 'quoi', quoi: ['la table', 'la chaise', 'la porte'], ou: ['maison'], comment: ['vite', 'soin', 'bien'] },
  { inf: 'pousser', besoin: 'quoi', quoi: ['la porte', 'la table', 'la chaise'], ou: ['cuisine', 'chambre', 'classe'], comment: ['doucement', 'vite', 'fort'] },
  { inf: 'accrocher', besoin: 'quoi', quoi: ['son sac', 'une image', 'sa chemise'], ou: ['classe', 'chambre'], comment: ['vite', 'soin'] },
  { inf: 'lancer', besoin: 'quoi', quoi: ['le ballon'], ou: ['jardin', 'cour', 'parc'], comment: ['vite', 'fort', 'bien'] },
  { inf: 'attraper', besoin: 'quoi', quoi: ['le ballon', 'un lézard', 'une grenouille'], ou: ['jardin', 'cour', 'parc'], comment: ['vite'] },
  { inf: 'gagner', seul: true, quoi: ['un jeu', 'un livre', 'la course'], ou: ['ecole', 'parc'] },
  { inf: 'traverser', besoin: 'quoi', quoi: ['la rue', 'la cour', 'le village', 'le pont', 'le parc'], comment: ['vite', 'lentement', 'attention', 'ensemble'] },
  { inf: 'visiter', besoin: 'quoi', quoi: ['la ferme', 'le village', 'la ville'], comment: ['plaisir', 'ensemble', 'tranquillement'] },
  { inf: 'plonger', seul: true, ou: ['piscine', 'dansLaMer'], comment: ['vite', 'bien', 'joie'] },
  { inf: 'grimper', besoin: 'ou', ou: ['arbre'], comment: ['vite', 'doucement', 'lentement'] },
  { inf: 'pleurer', seul: true, ou: ['chambre', 'cour', 'maison', 'classe'], comment: ['doucement', 'fort', 'silence'] },
  { inf: 'respirer', seul: true, ou: ['jardin', 'foret', 'campagne', 'montagne'], comment: ['doucement', 'lentement', 'fort', 'tranquillement', 'bien'] },
  { inf: 'bavarder', seul: true, ou: ['cour', 'classe', 'jardin', 'parc', 'rue'], comment: ['doucement', 'joie', 'ensemble'] },
  { inf: 'aider', besoin: 'quoi', qui: ['ses parents', 'ses amis', 'ses camarades', 'le voisin', 'la voisine'], ou: ['cuisine', 'jardin', 'maison', 'classe'], comment: ['plaisir', 'joie', 'bien'] },
  { inf: 'saluer', besoin: 'quoi', qui: ['le voisin', 'la voisine', 'le facteur', 'la maîtresse', 'ses camarades'], ou: ['rue', 'village', 'marche', 'ecole'], comment: ['joie'] },
  { inf: 'embrasser', besoin: 'quoi', qui: ['ses parents', 'ses cousins'], comment: ['doucement', 'joie'], quand: ['leMatin', 'soir', 'ceSoir', 'dimanche', 'hier', 'demain'] },
  { inf: 'réveiller', besoin: 'quoi', qui: ['ses parents', 'ses cousins'], quoi: ['le chat', 'le chien'], comment: ['doucement', 'bruit'], quand: ['leMatin', 'ceMatin', 'dimanche', 'demain'] },
  { inf: 'garder', besoin: 'quoi', quoi: ['le chien', 'le chat', 'les animaux'], ou: ['maison', 'ferme'], comment: ['plaisir', 'attention'] },
  { inf: 'brosser', besoin: 'quoi', quoi: ['le chien', 'le chat', 'le cheval'], ou: ['ferme', 'jardin'], comment: ['doucement', 'soin'] },
  { inf: 'soigner', besoin: 'quoi', quoi: ['les animaux', 'le cheval', 'le chien', 'le chat', 'le lapin'], ou: ['ferme'], comment: ['doucement', 'bien'] },
  // seulement pour les animaux
  { inf: 'ronronner', seul: true, ou: ['lit', 'maison', 'chambre'], comment: ['doucement', 'fort', 'tranquillement'] },
  { inf: 'galoper', seul: true, ou: ['champ', 'chemin', 'foret'], comment: ['vite', 'joie'] },
  { inf: 'ramper', seul: true, ou: ['sable', 'foret', 'jardin'], comment: ['vite', 'lentement', 'silence'] },
  { inf: 'voler', seul: true, ou: ['ciel'], comment: ['vite', 'silence', 'bruit'] },
  // irréguliers
  { inf: 'courir', seul: true, ou: ['jardin', 'parc', 'cour', 'rue', 'champ', 'foret', 'chemin', 'sable'], comment: ['vite', 'joie', 'ensemble'] },
  { inf: 'boire', seul: true, quoi: ["de l'eau"], ou: ['cuisine', 'maison', 'jardin'], comment: ['vite', 'lentement', 'doucement'] },
  { inf: 'rire', seul: true, ou: ['classe', 'cour', 'cuisine', 'jardin', 'maison'], comment: ['fort', 'ensemble'] },
  { inf: 'dormir', seul: true, ou: ['chambre', 'maison'], comment: ['bien', 'tranquillement'], quand: ['nuit', 'apresEcole', 'hier', 'demain'] },
  { inf: 'être', besoin: 'ou', ou: ['jardin', 'ecole', 'parc', 'cuisine', 'classe', 'maison', 'piscine', 'cour', 'lit', 'champ', 'arbre', 'foret', 'bois', 'ferme', 'chambre', 'campagne', 'montagne', 'aLaMer', 'marche', 'village', 'ville'] },
  { inf: 'avoir', besoin: 'quoi', quoi: ['un gâteau', 'des fleurs', 'son livre', 'un chat', 'un chien', 'un cheval', 'un jeu', 'un lapin', 'une tortue', 'un hamster'], quand: [] },
  { inf: 'aller', besoin: 'ou', ou: ['ecole', 'parc', 'piscine', 'maison', 'jardin', 'cuisine', 'classe', 'champ', 'foret', 'ferme', 'campagne', 'montagne', 'aLaMer', 'marche', 'village', 'ville'], comment: ['vite', 'doucement', 'tranquillement', 'train', 'voiture'] },
  { inf: 'faire', besoin: 'quoi', quoi: ['un gâteau', 'ses devoirs'], ou: ['cuisine', 'maison'], comment: ['vite', 'tranquillement', 'bien', 'silence', 'ensemble'] },
];

// Une personne ne ronronne pas.
export const ANIMAUX_SEULEMENT = ['ronronner', 'galoper', 'ramper', 'voler'];

// --- Animaux ------------------------------------------------------------------
// Un animal ne fait que les actions de sa liste, aux endroits de sa liste (et permis par
// le verbe, ou ajoutés pour lui dans « plus »). Il ne mange que ce qui lui va :
// « La vache mange de l'herbe », « Le chat aime le poisson ». Tous boivent de l'eau.
// « libre » : les actions qu'il peut faire dans tous les endroits de sa liste.
const VIVRE = ['boire', 'dormir', 'manger', 'arriver', 'aimer', 'être', 'rester'];
const SAUVAGE = ['boire', 'dormir', 'manger', 'être', 'rester', 'habiter', 'marcher', 'courir'];
export const ANIMAUX = {
  lion: {
    verbes: [...VIVRE, 'habiter', 'courir', 'marcher', 'dévorer'], ou: ['savane', 'zoo'], libre: [...SAUVAGE, 'dévorer'],
    quoi: { manger: ['de la viande'], dévorer: ['de la viande'], aimer: ['la viande'] },
  },
  tigre: {
    verbes: [...VIVRE, 'habiter', 'courir', 'marcher', 'dévorer'], ou: ['jungle', 'zoo'], libre: [...SAUVAGE, 'dévorer'],
    quoi: { manger: ['de la viande'], dévorer: ['de la viande'], aimer: ['la viande'] },
  },
  girafe: {
    verbes: [...VIVRE, 'habiter', 'courir', 'marcher'], ou: ['savane', 'zoo'], libre: SAUVAGE,
    quoi: { manger: ["de l'herbe", 'des feuilles'], aimer: ["l'herbe", 'les feuilles'] },
  },
  singe: {
    verbes: [...VIVRE, 'habiter', 'sauter', 'jouer', 'crier', 'grimper'], ou: ['jungle', 'zoo', 'arbre'], libre: ['manger', 'dormir', 'être', 'rester', 'jouer', 'sauter', 'crier'],
    plus: { habiter: ['jungle'] },
    quoi: { manger: ['une banane', 'des bananes', 'des fruits'], aimer: ['les bananes', 'les fruits'] },
  },
  serpent: {
    verbes: [...VIVRE, 'ramper', 'habiter'], ou: ['foret', 'sable', 'jungle', 'zoo'], libre: ['dormir', 'être', 'rester', 'ramper'], plus: { habiter: ['foret', 'jungle'] },
    quoi: { manger: ['une souris'], aimer: ['les souris'] },
  },
  lezard: {
    verbes: [...VIVRE, 'courir', 'ramper'], ou: ['jardin', 'sable', 'chemin'], libre: ['dormir', 'être', 'rester', 'manger'],
    quoi: { manger: ['des insectes', 'un insecte'], aimer: ['les insectes', 'le soleil'] },
  },
  tortue: {
    verbes: [...VIVRE, 'marcher'], ou: ['jardin', 'sable'], libre: ['dormir', 'être', 'rester', 'manger', 'marcher'],
    quoi: { manger: ['de la salade', "de l'herbe", 'une tomate'], aimer: ['la salade', 'les tomates'] },
  },
  crocodile: {
    verbes: [...VIVRE, 'habiter', 'nager', 'dévorer'], ou: ['riviere', 'zoo'], libre: ['dormir', 'être', 'rester', 'manger', 'nager', 'habiter'],
    quoi: { manger: ['de la viande', 'du poisson'], dévorer: ['de la viande', 'du poisson'], aimer: ['la viande', 'le poisson'] },
  },
  grenouille: {
    verbes: [...VIVRE, 'sauter', 'nager'], ou: ['riviere', 'jardin'], libre: ['dormir', 'être', 'rester', 'manger', 'sauter'], plus: { nager: ['riviere'] },
    quoi: { manger: ['des insectes', 'un insecte'], aimer: ['les insectes', 'la pluie'] },
  },
  dauphin: {
    verbes: ['nager', 'plonger', 'sauter', 'jouer', 'manger', 'être', 'rester', 'habiter', 'aimer'], ou: ['dansLaMer'], libre: ['nager', 'plonger', 'sauter', 'jouer', 'manger', 'être', 'rester', 'habiter'],
    quoi: { manger: ['du poisson'], aimer: ['le poisson', 'la mer'] },
  },
  ours: {
    verbes: [...VIVRE, 'habiter', 'courir', 'marcher'], ou: ['foret', 'montagne', 'zoo'], libre: ['dormir', 'manger', 'être', 'rester', 'habiter', 'marcher', 'courir'],
    quoi: { manger: ['du poisson', 'des fruits'], aimer: ['le poisson', 'les fruits'] },
  },
  ecureuil: {
    verbes: [...VIVRE, 'habiter', 'courir', 'sauter', 'grimper'], ou: ['arbre', 'foret', 'parc', 'branche', 'jardin'], plus: { courir: ['branche'], sauter: ['branche'], dormir: ['arbre'], manger: ['branche', 'arbre', 'parc'], être: ['branche'], rester: ['arbre', 'branche'], habiter: ['arbre', 'foret'] },
    quoi: { manger: ['une noisette', 'des noisettes'], aimer: ['les noisettes'] },
  },
  herisson: {
    verbes: [...VIVRE, 'marcher', 'habiter'], ou: ['jardin', 'foret', 'bois'], libre: ['dormir', 'manger', 'être', 'rester', 'marcher', 'habiter'],
    quoi: { manger: ['des insectes', 'un insecte'], aimer: ['les insectes'] },
  },
  lapin: {
    verbes: [...VIVRE, 'courir', 'sauter', 'jouer', 'croquer', 'dévorer', 'creuser'], ou: ['jardin', 'champ', 'foret', 'ferme'], libre: ['dormir', 'manger', 'être', 'rester', 'sauter', 'courir'],
    quoi: { manger: ['une carotte', 'des carottes', 'de la salade', "de l'herbe"], croquer: ['une carotte'], dévorer: ['une carotte', 'une salade'], creuser: ['un trou'], aimer: ['les carottes', "l'herbe", 'la salade'] },
  },
  souris: {
    verbes: [...VIVRE, 'courir', 'entrer', 'dévorer'], ou: ['maison', 'cuisine', 'champ', 'ferme'], plus: { courir: ['cuisine'], manger: ['champ'], dormir: ['ferme', 'champ'] },
    quoi: { manger: ['du fromage', 'du grain'], dévorer: ['du fromage'], aimer: ['le fromage', 'le grain'] },
  },
  hamster: {
    verbes: [...VIVRE, 'courir', 'jouer', 'croquer'], ou: ['maison', 'chambre'], plus: { courir: ['chambre'] },
    quoi: { manger: ['du grain', 'de la salade', 'une carotte'], croquer: ['une carotte'], aimer: ['le grain', 'les carottes'] },
  },
  mouton: {
    verbes: [...VIVRE, 'marcher', 'courir', 'rentrer', 'habiter'], ou: ['champ', 'ferme', 'montagne'], plus: { manger: ['champ', 'ferme', 'montagne'], dormir: ['champ', 'ferme'], boire: ['champ', 'ferme'] },
    quoi: { manger: ["de l'herbe", 'de la paille'], aimer: ["l'herbe", 'la paille'] },
  },
  cochon: {
    verbes: [...VIVRE, 'marcher', 'courir', 'rentrer', 'dévorer', 'habiter'], ou: ['ferme'], libre: ['manger', 'dormir', 'boire', 'dévorer'],
    quoi: { manger: ['des légumes', 'du grain'], dévorer: ['des légumes', 'des pommes'], aimer: ['les légumes', 'les pommes'] },
  },
  poule: {
    verbes: [...VIVRE, 'marcher', 'courir', 'rentrer', 'habiter'], ou: ['ferme', 'cour', 'champ'], plus: { manger: ['ferme', 'cour'], dormir: ['ferme'], boire: ['ferme', 'cour'] },
    quoi: { manger: ['du grain', "de l'herbe"], aimer: ['le grain', "l'herbe"] },
  },
  canard: {
    verbes: [...VIVRE, 'nager', 'marcher', 'voler'], ou: ['riviere', 'ferme', 'parc', 'ciel'], plus: { nager: ['riviere'], manger: ['ferme', 'parc'], dormir: ['ferme', 'parc'], être: ['riviere'], rester: ['riviere'] },
    quoi: { manger: ['du grain', "de l'herbe", 'du pain'], aimer: ['le grain', "l'herbe", 'la pluie'] },
  },
  chien: {
    verbes: ['courir', 'boire', 'dormir', 'jouer', 'manger', 'sauter', 'marcher', 'nager', 'arriver', 'rêver', 'aimer', 'être', 'aller', 'creuser', 'rester', 'entrer', 'rentrer', 'habiter'],
    ou: ['jardin', 'maison', 'cuisine', 'parc', 'rue', 'cour', 'ferme', 'chemin', 'foret', 'sable', 'dansLaMer'],
    quoi: { manger: ['de la viande', 'un os'], aimer: ['la viande', 'les os'], creuser: ['un trou'] },
  },
  chat: {
    verbes: ['courir', 'boire', 'dormir', 'jouer', 'manger', 'sauter', 'marcher', 'arriver', 'rêver', 'aimer', 'être', 'aller', 'monter', 'rester', 'entrer', 'rentrer', 'habiter', 'grimper', 'ronronner'],
    ou: ['jardin', 'maison', 'cuisine', 'lit', 'toit', 'chambre', 'ferme', 'arbre'],
    plus: { sauter: ['toit'], monter: ['toit'], être: ['toit'], dormir: ['lit', 'toit', 'jardin'] },
    quoi: { manger: ['du poisson', 'de la viande'], aimer: ['le poisson', 'la viande'] },
  },
  vache: {
    verbes: ['boire', 'dormir', 'manger', 'marcher', 'arriver', 'aimer', 'être', 'aller', 'rester', 'rentrer', 'habiter'],
    ou: ['champ', 'ferme'],
    plus: { manger: ['champ', 'ferme'], dormir: ['champ', 'ferme'], boire: ['champ', 'ferme'] },
    quoi: { manger: ["de l'herbe", 'de la paille'], aimer: ["l'herbe", 'la paille'] },
  },
  oiseau: {
    verbes: ['boire', 'dormir', 'chanter', 'manger', 'jouer', 'arriver', 'aimer', 'être', 'rester', 'habiter', 'voler'],
    ou: ['jardin', 'arbre', 'parc', 'toit', 'branche', 'foret', 'champ', 'ciel'],
    plus: { dormir: ['arbre'], boire: ['parc'], chanter: ['arbre', 'branche', 'toit'], manger: ['arbre', 'branche', 'champ'], jouer: ['arbre'], être: ['toit', 'branche'], rester: ['arbre', 'branche'], habiter: ['arbre', 'foret'] },
    quoi: { manger: ['du grain', 'des fruits'], aimer: ['le grain', 'les fruits'] },
  },
  cheval: {
    verbes: ['courir', 'boire', 'dormir', 'manger', 'sauter', 'marcher', 'jouer', 'arriver', 'aimer', 'être', 'aller', 'rester', 'rentrer', 'habiter', 'galoper'],
    ou: ['champ', 'ferme', 'foret', 'chemin'],
    plus: { manger: ['champ', 'ferme'], jouer: ['champ'], dormir: ['champ', 'ferme'], boire: ['champ', 'ferme'] },
    quoi: { manger: ["de l'herbe", 'de la paille', 'du grain'], aimer: ["l'herbe", 'la paille', 'le grain'] },
  },
  loup: {
    verbes: ['courir', 'boire', 'dormir', 'manger', 'marcher', 'arriver', 'aimer', 'être', 'aller', 'rester', 'habiter'],
    ou: ['foret', 'bois', 'montagne'],
    plus: { courir: ['bois', 'montagne'], dormir: ['foret', 'bois'], boire: ['foret', 'montagne'], manger: ['foret', 'bois'], rester: ['foret', 'bois'], habiter: ['foret', 'bois'] },
    quoi: { manger: ['de la viande'], aimer: ['la viande'] },
  },
};

// --- Mots montrés seuls (barrer, entourer) ------------------------------------------
// Règle : aucun mot qui peut être à la fois un nom et un verbe. Pas de « livre » (il livre),
// « lit » (il lit), « cuisine », « calme » (il calme), « content » (ils content)…
// Ni « pêche » (il pêche), « souris » (je souris), « singe », « mouche » : ils sont dans les phrases seulement.
export const NOMS = ['chien', 'chat', 'cheval', 'oiseau', 'loup', 'vache', 'poisson', 'frère', 'garçon', 'fille', 'enfant', 'ami',
  'jardin', 'école', 'pain', 'fruit', 'gâteau', 'fleur', 'maison', 'fenêtre', 'histoire', 'soleil', 'lune', 'arbre', 'forêt', 'nuage',
  // fruits
  'pomme', 'poire', 'banane', 'orange', 'fraise', 'cerise', 'raisin', 'abricot', 'prune', 'kiwi', 'melon', 'citron', 'ananas', 'framboise', 'mangue', 'pastèque',
  // légumes
  'légume', 'tomate', 'carotte', 'salade', 'haricot', 'poireau', 'courgette', 'radis', 'navet', 'chou', 'concombre', 'aubergine', 'citrouille', 'oignon', 'poivron', 'artichaut',
  // animaux : félins, autres mammifères, reptiles, oiseaux…
  'lion', 'tigre', 'panthère', 'léopard', 'guépard', 'lapin', 'hamster', 'mouton', 'chèvre', 'âne', 'cochon', 'renard', 'ours', 'cerf', 'écureuil', 'hérisson',
  'girafe', 'éléphant', 'zèbre', 'kangourou', 'dauphin', 'baleine', 'serpent', 'lézard', 'tortue', 'crocodile', 'grenouille', 'poule', 'canard', 'pigeon', 'hibou',
  // ajouts du 13/12/2026 : école, jeux, habits, nourriture, nature, personnes et métiers
  'cahier', 'crayon', 'vélo', 'poupée', 'cadeau', 'bateau', 'avion', 'manteau', 'chapeau', 'bonnet', 'pantalon', 'lait', 'chocolat', 'biscuit', 'bonbon',
  'œuf', 'tarte', 'plage', 'cabane', 'panier', 'coquillage', 'champignon', 'page', 'papier', 'carte', 'verre', 'paquet',
  'roi', 'reine', 'prince', 'princesse', 'bébé', 'fermier', 'boulanger', 'pompier', 'jardinier', 'cuisinier', 'coiffeur', 'policier', 'vétérinaire', 'musicien', 'peintre'];
// Noms proches d'un verbe (travail / travailler), pour les niveaux avancés.
export const NOMS_PROCHES = ['chanson', 'travail', 'jeu', 'parole'];
export const ADJECTIFS = ['petit', 'grand', 'joli', 'beau', 'triste', 'chaud', 'froid', 'rapide', 'gros', 'gris',
  'bleu', 'vert', 'jaune', 'rouge', 'blanc', 'noir', 'rond', 'doux', 'lourd', 'léger', 'long', 'vieux', 'propre', 'énorme', 'heureux', 'drôle',
  'sauvage', 'curieux', 'malade', 'gentil', 'mignon', 'minuscule', 'gigantesque', 'monstrueux', 'immense', 'magnifique', 'délicieux', 'merveilleux',
  'moelleux', 'croustillant', 'lisse', 'rugueux', 'italien', 'espagnol', 'allemand', 'chinois', 'japonais', 'américain', 'français', 'anglais'];
// Verbes en -er montrés seuls : leur conjugaison est trop difficile ici (il soulève, il jette),
// ou bien ils demandent une phrase plus longue (donner quelque chose à quelqu'un).
export const INFINITIFS_EN_PLUS = ['soulever', 'acheter', 'appeler', 'jeter', 'essayer', 'envoyer', 'enlever', 'promener', 'emmener', 'nettoyer', 'essuyer',
  'répéter', 'espérer', 'balayer', 'donner', 'tomber', 'glisser', 'rouler', 'tirer', 'tourner', 'souffler', 'deviner', 'partager', 'demander', 'expliquer',
  'recommencer', 'avancer', 'reculer', 'siffler', 'chuchoter', 'étudier'];
// Infinitifs jamais montrés seuls, car ce sont aussi des noms : le goûter, un être, le rire…
// Aussi : le toucher, le savoir, les vivres, le dire.
export const INFINITIFS_AMBIGUS = ['goûter', 'être', 'avoir', 'rire', 'boire', 'manger', 'aller', 'parler', 'toucher', 'savoir', 'vivre', 'dire'];

// =============================================================================================
// --- Ajouts du 13/12/2026 (liste validée par l'enseignant) ------------------------------------
// Les banques ci-dessus sont complétées ici, pour que les ajouts restent faciles à relire.
// Origine des mots : data/mots-sources.md, section 12 ; mots hors liste : data/mots-hors-liste.md.

// Où ?
Object.assign(OU, {
  pont: 'sur le pont', route: 'sur la route', sentier: 'sur le sentier', place: 'sur la place', quartier: 'dans le quartier',
  colline: 'sur la colline', plaine: 'dans la plaine', sommet: 'au sommet de la montagne',
  banc: 'sur le banc', tapis: 'sur le tapis', fauteuil: 'dans le fauteuil', salle: 'dans la salle', escalier: "dans l'escalier", bureau: 'au bureau',
  herbe: "sur l'herbe", ombre: "à l'ombre", soleil: 'au soleil', bordMer: 'au bord de la mer', ile: "sur l'île", port: 'au port', rocher: 'sur le rocher',
  plage: 'à la plage', lac: 'au lac', boulangerie: 'à la boulangerie', magasin: 'au magasin', bibliotheque: 'à la bibliothèque', gare: 'à la gare',
  cabane: 'dans la cabane', salon: 'dans le salon', bain: 'dans le bain', garage: 'dans le garage', porte: 'à la porte',
});

// Quand ?
Object.assign(QUAND, {
  chaqueMatin: 'chaque matin', chaqueSoir: 'chaque soir', tousLesSoirs: 'tous les soirs', dimancheMatin: 'le dimanche matin',
  tousLesDimanches: 'tous les dimanches', journee: 'pendant la journée', pendantNuit: 'pendant la nuit', finJournee: 'en fin de journée',
  avantRepas: 'avant le repas', apresRepas: 'après le repas', fete: 'le jour de la fête', semaine: 'cette semaine',
  recreation: 'à la récréation', vacances: 'pendant les vacances', automne: 'en automne',
  anniversaire: 'le jour de son anniversaire', // « son » suit le sujet : mon, ton, son, notre…
});
const HABITUELS = ['chaqueMatin', 'chaqueSoir', 'tousLesSoirs', 'dimancheMatin', 'tousLesDimanches'];
TEMPS_INTERDITS.imparfait.push('semaine');
TEMPS_INTERDITS.passeSimple.push(...HABITUELS, 'semaine', 'automne');
HABITUDES.push(...HABITUELS);
const AUTOUR_DU_REPAS = ['jouer', 'dormir', 'laver', 'ranger', 'travailler', 'marcher', 'préparer', 'parler', 'bavarder', 'boire', 'rester', 'dessiner',
  'regarder', 'écouter', 'lire', 'écrire', 'aider', 'mettre', 'rentrer', 'arriver'];
const FETE = ['chanter', 'danser', 'jouer', 'manger', 'décorer', 'préparer', 'rire', 'inviter', 'être', 'arriver', 'fêter', 'apporter', 'dévorer', 'embrasser'];
Object.assign(QUAND_LIMITE, {
  automne: [...AVEC_SAISON, 'ramasser'], pendantNuit: AVEC_NUIT, avantRepas: AUTOUR_DU_REPAS, apresRepas: AUTOUR_DU_REPAS,
  recreation: ['jouer', 'courir', 'sauter', 'crier', 'bavarder', 'rire', 'manger', 'goûter', 'lancer', 'attraper', 'parler', 'chanter', 'danser', 'pleurer', 'être', 'rester', 'retrouver', 'rencontrer'],
  vacances: ['jouer', 'nager', 'voyager', 'aller', 'être', 'rester', 'visiter', 'plonger', 'dormir', 'lire', 'marcher', 'courir', 'arriver', 'habiter', 'vivre', 'pédaler', 'jardiner', 'bricoler', 'ramasser'],
  fete: FETE, anniversaire: FETE,
});
QUAND_HUMAINS.push('recreation', 'vacances', 'anniversaire', 'fete', 'avantRepas', 'apresRepas');

// Comment ?
Object.assign(COMMENT, {
  rapidement: 'rapidement', tresVite: 'très vite', tresFort: 'très fort', toutDoucement: 'tout doucement',
  courage: 'avec courage', douceur: 'avec douceur', force: 'avec force', calme: 'avec calme', peur: 'sans peur',
  calmement: 'calmement', tristement: 'tristement', gentiment: 'gentiment', sagement: 'sagement', joyeusement: 'joyeusement',
  pied: 'à pied', cheval: 'à cheval', velo: 'à vélo', bus: 'en bus', bateau: 'en bateau',
});
for (const a of ['rapidement', 'tresVite', 'tresFort', 'toutDoucement', 'calmement', 'tristement', 'gentiment', 'sagement', 'joyeusement']) ADVERBES.add(a);
HUMAINS_SEULEMENT.push('pied', 'cheval', 'velo', 'bus', 'bateau');

// Deux compléments qui ne vont pas ensemble.
const DEHORS_LA_NUIT = ['pendantNuit', 'nuit', 'soir', 'ceSoir', 'chaqueSoir', 'tousLesSoirs'];
// Les moyens de transport ne vont qu'avec certains lieux (pas « à la cuisine en bateau »).
const TRANSPORTS = {
  bateau: ['ile', 'port', 'aLaMer', 'bordMer', 'plage', 'lac'],
  cheval: ['ferme', 'campagne', 'montagne', 'village', 'foret', 'champ', 'chemin', 'plage', 'plaine', 'colline', 'sentier'],
  velo: ['ecole', 'parc', 'village', 'ville', 'campagne', 'plage', 'lac', 'boulangerie', 'magasin', 'bibliotheque', 'gare', 'route', 'chemin', 'maison', 'marche', 'piscine', 'quartier', 'port'],
  bus: ['ecole', 'parc', 'piscine', 'village', 'ville', 'campagne', 'montagne', 'aLaMer', 'plage', 'lac', 'magasin', 'bibliotheque', 'gare', 'marche', 'maison', 'zoo', 'port'],
};
INCOMPATIBLES.push(
  ...Object.keys(OU).filter((k) => !['cour', 'ecole'].includes(k)).map((k) => [k, 'recreation']),
  ...['ecole', 'classe', 'cour', 'bibliotheque'].map((k) => [k, 'vacances']),
  ...['ecole', 'classe', 'cour', 'marche', 'piscine', 'parc', 'boulangerie', 'magasin', 'bibliotheque', 'bureau', 'plage', 'lac', 'soleil', 'ombre', 'port', 'gare'].flatMap((k) => [[k, 'pendantNuit'], [k, 'nuit']]),
  ...DEHORS_LA_NUIT.map((k) => ['soleil', k]),
  ...['plage', 'lac', 'bordMer', 'herbe', 'soleil', 'ombre', 'ile'].flatMap((k) => [[k, 'hiver'], [k, 'automne']]),
  ...['tapis', 'fauteuil', 'salon', 'bain', 'escalier', 'salle', 'cabane', 'garage', 'porte', 'banc', 'rocher', 'sommet'].flatMap((k) => [[k, 'train'], [k, 'voiture']]),
  ...Object.entries(TRANSPORTS).flatMap(([t, lieux]) => Object.keys(OU).filter((k) => !lieux.includes(k)).map((k) => [k, t])),
  ['bain', 'journee'], ['bain', 'leMatin'], ['bain', 'midi'], ['bain', 'ceMatin'],
);

// Nouveaux verbes. seul, besoin, quoi, qui, ou, comment, quand : comme plus haut.
VERBES.push(
  // 1er groupe
  { inf: 'observer', besoin: 'quoi', quoi: ['les oiseaux', 'les feuilles', 'les étoiles', 'la lune', 'les insectes', 'le ciel', 'les bateaux'], ou: ['jardin', 'parc', 'cour', 'bordMer', 'plage', 'colline'], comment: ['attention', 'silence', 'calme'] },
  { inf: 'toucher', besoin: 'quoi', quoi: ['le tapis', 'les feuilles', "l'herbe", 'le sable', 'les pierres'], ou: ['jardin', 'parc', 'salon'], comment: ['doucement', 'toutDoucement', 'douceur'] },
  { inf: 'attacher', besoin: 'quoi', quoi: ['ses chaussures', 'son vélo', 'le chien', 'le cheval', 'son bonnet'], ou: ['maison', 'cour', 'ferme'], comment: ['vite', 'bien', 'soin'] },
  { inf: 'habiller', besoin: 'quoi', qui: ['le bébé'], quoi: ['sa poupée'], ou: ['chambre', 'maison', 'salon'], comment: ['doucement', 'vite', 'soin', 'douceur'] },
  { inf: 'casser', besoin: 'quoi', quoi: ['un verre', 'un œuf', 'une branche'], ou: ['cuisine', 'jardin', 'foret'], comment: ['doucement', 'vite'] },
  { inf: 'verser', besoin: 'quoi', quoi: ['du lait', "de l'eau", 'du chocolat', 'de la soupe'], ou: ['cuisine'], comment: ['doucement', 'lentement', 'soin', 'attention'] },
  { inf: 'surveiller', besoin: 'quoi', qui: ['le bébé', 'ses camarades', 'les enfants'], quoi: ['la cour', 'le repas', 'la maison'], comment: ['attention', 'calme'] },
  { inf: 'chasser', besoin: 'quoi', quoi: [], ou: ['jardin', 'champ', 'foret', 'ferme'], comment: ['vite', 'silence', 'bruit'] },
  { inf: 'sonner', seul: true, ou: ['porte'], comment: ['doucement', 'fort', 'tresFort'] },
  { inf: 'frapper', besoin: 'ou', ou: ['porte'], comment: ['doucement', 'fort', 'tresFort', 'toutDoucement'] },
  { inf: 'remercier', besoin: 'quoi', qui: ['la maîtresse', 'le maître', 'ses parents', 'sa grand-mère', 'son grand-père', 'le médecin', 'le boulanger', 'ses amis', 'la voisine'], comment: ['gentiment', 'joie', 'plaisir'] },
  { inf: 'tracer', besoin: 'quoi', quoi: ['un trait', 'une ligne', 'un rond'], ou: ['classe'], comment: ['soin', 'attention', 'lentement'] },
  { inf: 'effacer', besoin: 'quoi', quoi: ['le tableau', 'un mot', 'une phrase', 'un trait'], ou: ['classe'], comment: ['vite', 'soin', 'rapidement'] },
  { inf: 'déposer', besoin: 'quoi', quoi: ['son sac', 'un paquet', 'un panier', 'une lettre'], ou: ['table', 'ecole', 'maison', 'cuisine'], comment: ['doucement', 'soin'] },
  { inf: 'emporter', besoin: 'quoi', quoi: ['un panier', 'son sac', 'son livre', 'le ballon', 'une bouteille'], ou: ['plage', 'parc', 'ecole', 'lac'], comment: ['vite'] },
  { inf: 'jardiner', seul: true, ou: ['jardin'], comment: ['plaisir', 'soin', 'tranquillement', 'ensemble'], quand: ['printemps', 'ete', 'automne', 'dimanche', 'tousLesDimanches', 'aujourdhui', 'hier', 'demain', 'vacances'] },
  { inf: 'bricoler', seul: true, ou: ['garage', 'maison', 'jardin'], comment: ['plaisir', 'soin', 'tranquillement', 'ensemble'] },
  { inf: 'fêter', besoin: 'quoi', quoi: ['son anniversaire'], ou: ['maison', 'jardin', 'ecole', 'classe'], comment: ['joie', 'ensemble'], quand: ['dimanche', 'aujourdhui', 'hier', 'demain', 'semaine'] },
  { inf: 'pédaler', seul: true, ou: ['route', 'chemin', 'parc', 'rue', 'sentier', 'quartier'], comment: ['vite', 'tresVite', 'lentement', 'fort'] },
  { inf: 'colorier', besoin: 'quoi', quoi: ['une image', 'une étoile', 'une fleur', 'une maison', 'un bateau'], ou: ['classe', 'chambre', 'maison'], comment: ['soin', 'sagement', 'plaisir', 'silence'] },
  // irréguliers (conjugaison plus bas)
  { inf: 'prendre', besoin: 'quoi', quoi: ['son cahier', 'son crayon', 'sa règle', 'son sac', 'son manteau', 'un fruit', 'une pomme', 'du pain', 'le train', 'le bus', 'son vélo'], ou: ['cuisine', 'ecole', 'maison', 'classe'], comment: ['vite', 'doucement', 'soin', 'rapidement'] },
  { inf: 'rendre', besoin: 'quoi', quoi: ['son livre', 'son cahier', 'le ballon', 'un crayon', 'ses devoirs'], ou: ['ecole', 'classe', 'bibliotheque'], comment: ['vite', 'gentiment'] },
  { inf: 'dire', besoin: 'quoi', quoi: ['un mot', 'une phrase', 'un secret', 'la vérité', 'son nom'], ou: ['classe', 'maison', 'cour'], comment: ['doucement', 'toutDoucement', 'fort', 'gentiment', 'calmement'] },
  { inf: 'mettre', besoin: 'quoi', quoi: ['son manteau', 'son chapeau', 'son bonnet', 'ses chaussures', 'son pantalon', 'sa veste', 'sa robe', 'la table'], ou: ['chambre', 'maison', 'salon'], comment: ['vite', 'rapidement'] },
  { inf: 'vouloir', besoin: 'quoi', quoi: ['un gâteau', 'un fruit', 'une pomme', 'des bonbons', 'un vélo', 'une poupée', 'un cadeau', 'du chocolat', 'une tarte'] },
  { inf: 'voir', besoin: 'quoi', qui: ['ses amis', 'ses grands-parents', 'le médecin', 'sa tante'], quoi: ['les oiseaux', 'la mer', 'le ciel', 'les étoiles', 'la lune', 'un bateau', 'un avion', 'le soleil'], ou: ['jardin', 'parc', 'rue', 'village'] },
  { inf: 'vivre', besoin: 'ou', ou: ['village', 'campagne', 'montagne', 'ferme', 'ville', 'quartier', 'ile'], quand: [] },
  { inf: 'lire', seul: true, quoi: ['son livre', 'une histoire', 'une lettre', 'le journal', 'une page', 'une phrase', 'une carte'], ou: ['classe', 'chambre', 'maison', 'jardin', 'tapis', 'fauteuil', 'banc', 'salon', 'bibliotheque', 'ombre', 'cabane'], comment: ['silence', 'attention', 'lentement', 'bien', 'sagement', 'tranquillement'] },
  { inf: 'écrire', seul: true, quoi: ['une lettre', 'une histoire', 'une phrase', 'un mot', 'son nom', 'une carte', 'une page'], ou: ['classe', 'ecole', 'chambre', 'maison', 'bureau'], comment: ['bien', 'vite', 'lentement', 'soin', 'attention', 'silence', 'sagement'] },
  { inf: 'tenir', besoin: 'quoi', qui: ['le bébé'], quoi: ['son sac', 'la porte', 'le ballon', 'son crayon', 'un panier', 'la lampe'], comment: ['doucement', 'fort', 'soin', 'douceur'] },
  { inf: 'savoir', besoin: 'quoi', quoi: ['la réponse', 'une chanson', 'une histoire', 'une poésie'], quand: [] },
  { inf: 'croire', besoin: 'quoi', qui: ['ses amis', 'ses parents', 'la maîtresse', 'le maître'], quoi: ['une histoire'], quand: [] },
  { inf: 'sentir', besoin: 'quoi', quoi: ['les fleurs', 'le pain', 'un gâteau', 'la soupe', 'une rose'], ou: ['cuisine', 'jardin', 'boulangerie'], comment: ['doucement', 'plaisir'] },
  { inf: 'battre', besoin: 'quoi', quoi: ['des œufs'], ou: ['cuisine'], comment: ['vite', 'force', 'fort'] },
  { inf: 'couvrir', besoin: 'quoi', qui: ['le bébé'], quoi: ['son livre', 'son cahier'], ou: ['classe', 'maison', 'chambre'], comment: ['soin', 'doucement'] },
  { inf: 'connaître', besoin: 'quoi', qui: ['le voisin', 'la voisine', 'le boulanger', 'le marchand', 'la maîtresse'], quoi: ['une chanson', 'une histoire', 'le chemin', 'la ville', 'le village', 'le quartier'], quand: [] },
  { inf: 'cuire', besoin: 'quoi', quoi: ['un gâteau', 'une tarte', 'des biscuits', 'du pain', 'des légumes', 'un œuf', 'de la soupe'], ou: ['cuisine', 'maison', 'boulangerie'], comment: ['doucement', 'lentement', 'soin'] },
);

/** Complète un verbe déjà présent : etendre('jouer', { ou: ['place'] }). */
function etendre(inf, ajouts) {
  const v = VERBES.find((x) => x.inf === inf);
  for (const [cle, liste] of Object.entries(ajouts)) v[cle] = [...(v[cle] || []), ...liste.filter((x) => !(v[cle] || []).includes(x))];
}
// Nouveaux lieux
etendre('jouer', { ou: ['place', 'herbe', 'plage', 'cabane', 'tapis', 'salon', 'bain', 'quartier'], comment: ['joyeusement', 'sagement', 'calmement'] });
etendre('marcher', { ou: ['pont', 'route', 'sentier', 'colline', 'plaine', 'plage', 'herbe', 'quartier', 'bordMer'], comment: ['rapidement', 'tresVite', 'calmement', 'tristement'] });
etendre('courir', { ou: ['sentier', 'colline', 'plaine', 'plage', 'herbe', 'place'], comment: ['tresVite', 'rapidement', 'joyeusement'] });
etendre('sauter', { ou: ['herbe', 'tapis', 'plage'], comment: ['joyeusement'] });
etendre('danser', { ou: ['place', 'salon', 'salle'], comment: ['joyeusement'] });
etendre('chanter', { ou: ['salle', 'salon', 'place'], comment: ['joyeusement', 'toutDoucement', 'tresFort', 'tristement'] });
etendre('dormir', { ou: ['fauteuil', 'salon', 'ombre'], comment: ['calmement'] });
etendre('rester', { ou: ['salon', 'fauteuil', 'banc', 'ombre', 'soleil', 'cabane', 'bureau'], comment: ['sagement', 'calmement'] });
etendre('travailler', { ou: ['bureau', 'magasin', 'boulangerie', 'port', 'garage'], comment: ['sagement', 'calmement', 'rapidement', 'courage'] });
etendre('arriver', { ou: ['gare', 'port', 'plage', 'ile', 'place', 'boulangerie', 'magasin', 'bibliotheque', 'sommet'], comment: ['pied', 'velo', 'bus', 'cheval', 'bateau', 'rapidement'] });
etendre('aller', { ou: ['plage', 'lac', 'boulangerie', 'magasin', 'bibliotheque', 'gare', 'port', 'ile', 'zoo'], comment: ['pied', 'velo', 'bus', 'cheval', 'bateau', 'rapidement'] });
etendre('rentrer', { comment: ['pied', 'velo', 'bus', 'tristement', 'joyeusement'] });
etendre('voyager', { comment: ['bus', 'bateau', 'cheval', 'velo'] });
etendre('entrer', { ou: ['salle', 'salon', 'boulangerie', 'magasin', 'bibliotheque', 'cabane', 'bureau'], comment: ['toutDoucement', 'calmement', 'sagement', 'courage', 'peur'] });
etendre('monter', { ou: ['escalier', 'colline', 'sommet'], comment: ['courage', 'peur', 'rapidement'] });
etendre('être', { ou: ['plage', 'salon', 'bureau', 'magasin', 'bibliotheque', 'gare', 'port', 'ile', 'cabane', 'place', 'pont', 'banc'] });
etendre('nager', { ou: ['lac'], comment: ['courage', 'peur'] });
etendre('plonger', { ou: ['lac'], comment: ['courage', 'peur'] });
etendre('habiter', { ou: ['quartier', 'ile'] });
etendre('parler', { ou: ['place', 'banc', 'salon', 'quartier'], comment: ['gentiment', 'calmement', 'toutDoucement', 'tresFort', 'douceur', 'calme', 'tristement'] });
etendre('bavarder', { ou: ['place', 'banc', 'salon', 'quartier'], comment: ['joyeusement', 'toutDoucement'] });
etendre('respirer', { ou: ['colline', 'sommet', 'plage', 'bordMer'], comment: ['calmement', 'calme'] });
etendre('crier', { ou: ['place', 'plage'], comment: ['tresFort', 'joyeusement'] });
etendre('rire', { comment: ['joyeusement', 'tresFort'] });
etendre('pleurer', { comment: ['tristement', 'toutDoucement'] });
etendre('regarder', { ou: ['plage', 'bordMer', 'pont', 'banc'], qui: ['le bébé'], quoi: ['le journal', 'une photo', 'les bateaux'], comment: ['calme', 'tristement'] });
etendre('rencontrer', { ou: ['place', 'quartier', 'boulangerie', 'magasin', 'gare', 'plage'], qui: ['le boulanger', 'le marchand', 'le médecin', 'sa tante', 'le pompier'] });
etendre('ramasser', { ou: ['plage', 'herbe'], quoi: ['des feuilles', 'des pierres', 'des coquillages', 'des champignons'] });
// Nouvelles choses et personnes après le verbe
etendre('ranger', { quoi: ['son cahier', 'sa trousse', 'son cartable', 'ses chaussures', 'son manteau', 'son vélo'], comment: ['rapidement', 'sagement'] });
etendre('porter', { quoi: ['son manteau', 'son chapeau', 'un panier', 'une boîte', 'son cartable', 'une bouteille'], comment: ['force'] });
etendre('laver', { qui: ['le bébé'], quoi: ['ses chaussures', 'son pantalon', 'un verre'], comment: ['douceur'] });
etendre('boire', { quoi: ['du lait', 'du chocolat', "un verre d'eau"], comment: ['rapidement'] });
etendre('manger', { quoi: ['du chocolat', 'de la soupe', 'de la confiture', 'des bonbons', 'un œuf', 'une tarte', 'des biscuits', 'un morceau de pain', 'du fromage'], comment: ['rapidement', 'sagement', 'tresVite'] });
etendre('goûter', { quoi: ['une tarte', 'des biscuits', 'du chocolat', 'de la confiture'] });
etendre('préparer', { quoi: ['de la soupe', 'une tarte', 'des biscuits', 'un cadeau'] });
etendre('apporter', { quoi: ['un cadeau', 'des bonbons', 'un panier'] });
etendre('cacher', { quoi: ['un cadeau', 'des bonbons', 'sa poupée', 'la clef'] });
etendre('chercher', { quoi: ['la clef', 'son cahier', 'son crayon', 'sa trousse', 'ses chaussures'], qui: ['sa grand-mère', 'son grand-père'] });
etendre('trouver', { quoi: ['la clef', 'un crayon', 'des coquillages', 'des champignons', 'des pierres'] });
etendre('dessiner', { quoi: ['un bateau', 'un avion', 'une maison'] });
etendre('montrer', { quoi: ['son cahier', 'une photo', 'sa poupée', 'son vélo', 'un coquillage'] });
etendre('aimer', { quoi: ['le chocolat', 'les bonbons', 'la soupe', 'son vélo', 'sa poupée'], qui: ['ses grands-parents', 'sa grand-mère', 'son grand-père', 'sa tante'] });
etendre('garder', { qui: ['le bébé'] });
etendre('fabriquer', { quoi: ['un bateau', 'un avion', 'une cabane', 'une boîte'] });
etendre('réparer', { quoi: ['son vélo', 'la lampe', 'sa poupée'] });
etendre('aider', { qui: ['sa grand-mère', 'son grand-père', 'le fermier', 'le boulanger'], comment: ['gentiment'] });
etendre('embrasser', { qui: ['sa grand-mère', 'son grand-père', 'sa tante', 'le bébé'], comment: ['douceur'] });
etendre('inviter', { qui: ['sa tante', 'ses grands-parents'] });
etendre('saluer', { qui: ['le maître', 'le boulanger', 'le marchand', 'le pompier'], comment: ['gentiment'] });
etendre('écouter', { qui: ['le maître', 'sa grand-mère'], comment: ['sagement', 'calme'] });
etendre('réveiller', { qui: ['le bébé'] });
etendre('caresser', { comment: ['douceur', 'toutDoucement'] });
etendre('brosser', { comment: ['douceur'] });
etendre('soigner', { comment: ['douceur'] });
etendre('lancer', { comment: ['force', 'tresFort'] });
etendre('pousser', { comment: ['force'] });
etendre('grimper', { comment: ['courage', 'peur'] });
etendre('traverser', { comment: ['courage', 'peur', 'calmement'] });

// Les animaux : chasser, vivre, et quelques nouveaux lieux.
ANIMAUX_SEULEMENT.push('chasser');
const animal = (nom, { verbes = [], ou = [], plus = {}, quoi = {} }) => {
  const a = ANIMAUX[nom];
  a.verbes.push(...verbes); a.ou.push(...ou); a.quoi = { ...a.quoi, ...quoi };
  a.plus ||= {};
  for (const [v, l] of Object.entries(plus)) a.plus[v] = [...(a.plus[v] || []), ...l];
};
animal('chat', { verbes: ['chasser'], ou: ['tapis', 'fauteuil', 'soleil'], plus: { dormir: ['tapis', 'fauteuil', 'soleil'], ronronner: ['tapis', 'fauteuil'], rester: ['tapis', 'fauteuil', 'soleil'], chasser: ['jardin', 'ferme'] }, quoi: { chasser: ['les souris', 'une souris'] } });
animal('loup', { verbes: ['chasser'], plus: { chasser: ['foret', 'bois'] }, quoi: { chasser: ['les lapins'] } });
animal('lezard', { ou: ['rocher', 'soleil'] });
animal('tortue', { ou: ['soleil'] });
animal('canard', { ou: ['lac'], plus: { nager: ['lac'], être: ['lac'], rester: ['lac'] } });
animal('grenouille', { ou: ['lac'], plus: { nager: ['lac'], sauter: ['lac'] } });
// « vivre » va partout où l'animal habite : « Le lion vit dans la savane. »
for (const a of Object.values(ANIMAUX)) {
  if (!a.verbes.includes('habiter')) continue;
  a.verbes.push('vivre');
  if (a.libre?.includes('habiter')) a.libre = [...a.libre, 'vivre'];
  if (a.plus?.habiter) a.plus.vivre = a.plus.habiter;
}

// Le bébé, pleure, rit, boit, mange, joue.
BEBE.pasVerbes = VERBES.map((v) => v.inf).filter((inf) => !['dormir', 'pleurer', 'rire', 'boire', 'manger', 'jouer'].includes(inf));

// --- Les métiers (14/12/2026) ------------------------------------------------------------
// Une personne qui a un métier fait les actions de tous les jours (ACTIONS_DE_TOUS), plus celles
// de son métier : « Le jardinier arrose les courgettes », mais pas « Le coiffeur arrose les
// courgettes ». Pour une action de son métier, on peut donner ce qu'il fait (null : comme le verbe).
export const ACTIONS_DE_TOUS = ['manger', 'boire', 'dormir', 'marcher', 'arriver', 'rentrer', 'aller', 'être', 'rester', 'parler',
  'bavarder', 'saluer', 'rencontrer', 'aider', 'regarder', 'écouter', 'lire', 'écrire', 'prendre', 'mettre', 'porter', 'voir', 'dire',
  'connaître', 'remercier', 'travailler', 'entrer', 'voyager', 'respirer', 'rire', 'habiter', 'vivre', 'chercher', 'trouver', 'oublier',
  'fermer', 'allumer', 'aimer', 'avoir', 'embrasser', 'inviter', 'croire', 'savoir', 'sonner', 'frapper', 'tenir', 'rendre', 'emporter',
  'déposer', 'traverser', 'visiter', 'monter', 'rêver', 'nager', 'courir', 'pédaler', 'vouloir', 'attacher', 'fêter'];
const PAIN = ['du pain', 'un gâteau', 'une tarte', 'des biscuits'];
const JARDIN = { planter: null, arroser: null, récolter: null, jardiner: null, ramasser: null, creuser: null, couper: ['des fleurs'], observer: null };
const CONTE = { visiter: null, danser: null, chanter: null, décorer: null, raconter: null };
export const METIERS = {
  'le jardinier': JARDIN,
  'le fermier': { ...JARDIN, soigner: null, brosser: null, garder: null, caresser: null, cuire: ['du pain'] },
  'la fermière': { ...JARDIN, soigner: null, brosser: null, garder: null, caresser: null, cuire: ['du pain'] },
  'le boulanger': { cuire: PAIN, préparer: PAIN, découper: ['du pain'], couper: ['du pain'], mélanger: null, sentir: ['le pain', 'un gâteau'], apporter: PAIN },
  'le cuisinier': { cuisiner: null, cuire: null, préparer: null, éplucher: null, couper: null, découper: null, mélanger: null, verser: null, goûter: null, battre: null, laver: ['des légumes', 'la salade', 'une pomme'] },
  'le pompier': { surveiller: null, observer: null, grimper: null },
  'le policier': { surveiller: null, observer: null, compter: null },
  'la policière': { surveiller: null, observer: null, compter: null },
  'le médecin': { observer: null },
  'le docteur': { observer: null },
  'le vétérinaire': { soigner: null, brosser: null, caresser: null, garder: null, observer: null },
  'le coiffeur': { ranger: null, compter: null },
  'la coiffeuse': { ranger: null, compter: null },
  'le marchand': { ranger: null, compter: null, apporter: null, poser: null, découper: null, couper: null },
  'la vendeuse': { ranger: null, compter: null, apporter: null, poser: null },
  'le musicien': { chanter: null, inventer: ['une chanson'], écouter: null },
  'la chanteuse': { chanter: null, danser: null, inventer: ['une chanson'] },
  'le peintre': { dessiner: null, colorier: null, tracer: null, décorer: null },
  'le facteur': { apporter: ['une lettre', 'un paquet'], déposer: ['une lettre', 'un paquet'] },
  'le roi': CONTE, 'la reine': CONTE, 'le prince': CONTE, 'la princesse': CONTE,
};
for (const s of [...SUJETS, ...SUJETS_LONGS]) if (METIERS[s.t]) s.metier = METIERS[s.t];

// --- Adjectifs pour allonger les groupes nominaux (13/12/2026) -------------------------------
// « le chat curieux », « un gâteau gigantesque », « ma voisine italienne ».
// a(masculin, féminin, options) : avant = placé devant le nom (« un gros gâteau ») ;
// mv = forme devant une voyelle (« un bel avion ») ; pour = les sortes de noms qu'il décrit.
// Les pluriels sont faits tout seuls (s, ou rien après s et x) sauf s'ils sont donnés (mp, fp).
const a = (m, f, o = {}) => ({ m, f: f ?? (m.endsWith('e') ? m : `${m}e`), mp: o.mp ?? (/[sx]$/.test(m) ? m : `${m}s`), fp: o.fp ?? `${f ?? (m.endsWith('e') ? m : `${m}e`)}s`, avant: !!o.avant, mv: o.mv, pour: o.pour ?? [], sorte: o.sorte });
const BETES = ['domestique', 'sauvage'];
const CHOSES = ['objet', 'habit'];
export const ADJ = [
  // taille
  a('petit', null, { avant: true, mv: 'petit', sorte: 'taille', pour: [...BETES, 'nourriture', 'objet'] }),
  a('grand', null, { avant: true, mv: 'grand', sorte: 'taille', pour: [...BETES, 'objet'] }),
  a('gros', 'grosse', { avant: true, mv: 'gros', sorte: 'taille', pour: [...BETES, 'nourriture', 'objet'] }),
  a('minuscule', null, { sorte: 'taille', pour: ['nourriture', 'objet'] }),
  a('énorme', null, { sorte: 'taille', pour: ['nourriture', 'objet'] }),
  a('immense', null, { sorte: 'taille', pour: ['objet'] }),
  a('géant', null, { sorte: 'taille', pour: ['nourriture', 'objet'] }),
  a('gigantesque', null, { sorte: 'taille', pour: ['nourriture', 'objet'] }),
  a('monstrueux', 'monstrueuse', { sorte: 'taille', pour: ['nourriture', 'objet'] }),
  a('colossal', null, { mp: 'colossaux', sorte: 'taille', pour: ['nourriture'] }),
  // beauté
  a('beau', 'belle', { avant: true, mv: 'bel', mp: 'beaux', sorte: 'beauté', pour: [...BETES, ...CHOSES, 'oeuvre'] }),
  a('joli', null, { avant: true, mv: 'joli', sorte: 'beauté', pour: ['domestique', ...CHOSES, 'oeuvre'] }),
  a('magnifique', null, { sorte: 'beauté', pour: [...BETES, ...CHOSES, 'oeuvre'] }),
  a('superbe', null, { sorte: 'beauté', pour: [...BETES, ...CHOSES] }),
  a('splendide', null, { sorte: 'beauté', pour: ['sauvage', ...CHOSES] }),
  a('élégant', null, { sorte: 'beauté', pour: ['habit'] }),
  a('mignon', 'mignonne', { sorte: 'beauté', pour: ['domestique'] }),
  // appréciation
  a('bon', 'bonne', { avant: true, mv: 'bon', sorte: 'appréciation', pour: ['nourriture'] }),
  a('délicieux', 'délicieuse', { sorte: 'appréciation', pour: ['nourriture'] }),
  a('excellent', null, { sorte: 'appréciation', pour: ['nourriture'] }),
  a('merveilleux', 'merveilleuse', { sorte: 'appréciation', pour: ['objet', 'oeuvre'] }),
  a('extraordinaire', null, { sorte: 'appréciation', pour: ['objet', 'oeuvre', 'sauvage'] }),
  a('formidable', null, { sorte: 'appréciation', pour: ['objet', 'oeuvre', 'personne'] }),
  a('génial', null, { mp: 'géniaux', sorte: 'appréciation', pour: ['objet', 'oeuvre'] }),
  a('gentil', 'gentille', { sorte: 'appréciation', pour: ['personne', 'domestique'] }),
  a('drôle', null, { sorte: 'appréciation', pour: ['personne', 'domestique', 'oeuvre'] }),
  a('curieux', 'curieuse', { sorte: 'appréciation', pour: ['personne', ...BETES] }),
  a('courageux', 'courageuse', { sorte: 'appréciation', pour: ['personne'] }),
  a('joyeux', 'joyeuse', { sorte: 'appréciation', pour: ['personne'] }),
  a('content', null, { sorte: 'appréciation', pour: ['personne', 'domestique'] }),
  a('calme', null, { sorte: 'appréciation', pour: ['personne', 'domestique'] }),
  a('triste', null, { sorte: 'appréciation', pour: ['oeuvre'] }),
  a('rapide', null, { sorte: 'appréciation', pour: ['sauvage'] }),
  // texture (pour certains noms seulement : voir plus bas)
  a('doux', 'douce', { sorte: 'texture', pour: ['domestique', 'habit'] }),
  a('soyeux', 'soyeuse', { sorte: 'texture', pour: ['habit'] }),
  a('lisse', null, { sorte: 'texture' }), a('rugueux', 'rugueuse', { sorte: 'texture' }), a('dur', null, { sorte: 'texture' }),
  a('moelleux', 'moelleuse', { sorte: 'texture' }), a('croustillant', null, { sorte: 'texture' }), a('croquant', null, { sorte: 'texture' }),
  a('fondant', null, { sorte: 'texture' }), a('juteux', 'juteuse', { sorte: 'texture' }), a('chaud', null, { sorte: 'texture' }),
  a('rond', null, { sorte: 'forme' }), a('long', 'longue', { avant: true, sorte: 'forme' }),
  a('lourd', null, { sorte: 'poids' }), a('léger', 'légère', { sorte: 'poids' }),
  // nationalité
  ...[['français', 'française'], ['anglais', 'anglaise'], ['italien', 'italienne'], ['espagnol', 'espagnole'], ['allemand', 'allemande'],
    ['chinois', 'chinoise'], ['japonais', 'japonaise'], ['américain', 'américaine']].map(([m, f]) => a(m, f, { sorte: 'nationalité', pour: ['personne'] })),
  // couleurs
  ...['rouge', 'bleu', 'vert', 'jaune', 'rose'].map((m) => a(m, null, { sorte: 'couleur', pour: CHOSES })),
  a('blanc', 'blanche', { sorte: 'couleur', pour: ['domestique', ...CHOSES] }), a('noir', null, { sorte: 'couleur', pour: ['domestique', ...CHOSES] }),
  a('gris', 'grise', { sorte: 'couleur', pour: ['domestique', ...CHOSES] }),
  a('marron', 'marron', { mp: 'marron', fp: 'marron', sorte: 'couleur', pour: ['domestique', ...CHOSES] }),
  // âge
  a('jeune', null, { sorte: 'âge', pour: ['domestique'] }),
  a('vieux', 'vieille', { avant: true, mv: 'vieil', sorte: 'âge', pour: ['domestique', 'objet'] }),
  a('nouveau', 'nouvelle', { avant: true, mv: 'nouvel', mp: 'nouveaux', sorte: 'âge', pour: [...CHOSES, 'oeuvre'] }),
];

// Les noms qui peuvent recevoir un adjectif : genre (m ou f), sorte, et des adjectifs en plus
// pour ce nom seulement (« une pomme croquante », mais pas « une soupe croquante »).
// Pluriel fait tout seul (s ; eau → eaux ; al → aux), sauf s'il est donné après « / ».
const GEANT = ['énorme', 'gigantesque', 'immense', 'géant', 'colossal', 'monstrueux'];
const n = (sorte, g, mots, plus = []) => mots.split(' ').map((m) => {
  const [sg, pl] = m.split('/');
  return { sg, pl: pl ?? (/[sxz]$/.test(sg) ? sg : /eau$/.test(sg) ? `${sg}x` : /al$/.test(sg) ? `${sg.slice(0, -2)}aux` : `${sg}s`), g, sorte, plus };
});
export const NOMS_ADJ = [
  ...n('domestique', 'm', 'chien chat mouton cochon canard'), ...n('domestique', 'm', 'lapin hamster oiseau', ['minuscule']),
  ...n('domestique', 'f', 'vache chèvre poule'), ...n('domestique', 'f', 'souris', ['minuscule']),
  // les très grands animaux peuvent être énormes ou gigantesques, les tout petits minuscules
  ...n('sauvage', 'm', 'loup renard singe dauphin'), ...n('sauvage', 'f', 'panthère tortue'),
  ...n('sauvage', 'm', 'lion tigre crocodile éléphant', GEANT), ...n('sauvage', 'f', 'girafe baleine', GEANT), ...n('domestique', 'm', 'cheval', GEANT),
  ...n('sauvage', 'm', 'serpent', ['long', ...GEANT]), ...n('sauvage', 'm', 'lézard', ['minuscule']), ...n('sauvage', 'f', 'grenouille', ['minuscule']),
  ...n('personne', 'm', 'garçon frère ami cousin voisin facteur docteur médecin marchand fermier boulanger pompier jardinier cuisinier coiffeur policier musicien peintre'),
  ...n('personne', 'f', 'fille sœur cousine voisine dame fermière coiffeuse policière vendeuse chanteuse'),
  ...n('nourriture', 'm', 'gâteau', ['moelleux', 'fondant', 'magnifique', 'superbe']), ...n('nourriture', 'm', 'pain', ['croustillant', 'chaud']),
  ...n('nourriture', 'm', 'biscuit', ['croquant', 'croustillant']), ...n('nourriture', 'm', 'chocolat', ['fondant', 'chaud']),
  ...n('nourriture', 'f', 'pomme poire prune', ['croquant', 'juteux']), ...n('nourriture', 'f', 'orange', ['juteux']),
  ...n('nourriture', 'f', 'tarte', ['croustillant', 'magnifique', 'superbe']), ...n('nourriture', 'f', 'soupe', ['chaud']), ...n('nourriture', 'm', 'lait', ['chaud']),
  ...n('nourriture', 'f', 'banane fraise cerise tomate carotte citrouille framboise'), ...n('nourriture', 'm', 'melon citron fruit légume bonbon fromage œuf abricot'),
  ...n('objet', 'm', 'livre cahier crayon sac cartable ballon/ballons vélo cadeau bateau avion panier verre paquet'),
  ...n('plante', 'm', 'coquillage champignon', ['petit', 'gros', 'joli', 'beau', 'magnifique', 'blanc', 'gris']),
  ...n('objet', 'f', 'trousse poupée boîte lampe bouteille chaise table porte maison voiture'),
  ...n('plante', 'f', 'fleur', ['rouge', 'bleu', 'jaune', 'rose', 'blanc', 'joli', 'beau', 'magnifique', 'superbe', 'petit', 'grand']),
  ...n('objet', 'f', 'pierre', ['lisse', 'rugueux', 'dur']), ...n('objet', 'm', 'tapis', ['doux']),
  ...n('habit', 'm', 'manteau chapeau bonnet pantalon', ['chaud']), ...n('habit', 'f', 'veste robe chemise chaussure'),
  ...n('oeuvre', 'f', 'histoire chanson image photo lettre', ['long']), ...n('oeuvre', 'm', 'jeu/jeux'),
];
NOMS_ADJ.find((x) => x.sg === 'ballon').plus = ['rond'];
NOMS_ADJ.find((x) => x.sg === 'sac').plus = ['lourd', 'léger'];
NOMS_ADJ.find((x) => x.sg === 'cartable').plus = ['lourd', 'léger'];
NOMS_ADJ.find((x) => x.sg === 'panier').plus = ['lourd', 'léger'];
// h aspiré : pas de « bel hérisson »
export const H_ASPIRE = ['hérisson'];

// --- Conjugaison des verbes irréguliers ----------------------------------------
// Pour chaque temps : je, tu, il/elle, nous, vous, ils/elles.
// L'imparfait et le futur se forment toujours de la même façon : on donne seulement le début
// (« pren » → je prenais… ; « prendr » → je prendrai…). Le passé simple est donné en entier.
const imp = (r) => ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'].map((f) => r + f);
const fut = (r) => ['ai', 'as', 'a', 'ons', 'ez', 'ont'].map((f) => r + f);
const v = (present, imparfait, futur, passeSimple) => ({ present: present.split(' '), imparfait: imp(imparfait), futur: fut(futur), passeSimple: passeSimple.split(' ') });
export const IRREGULIERS = {
  être: {
    present: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'],
    imparfait: ['étais', 'étais', 'était', 'étions', 'étiez', 'étaient'],
    futur: ['serai', 'seras', 'sera', 'serons', 'serez', 'seront'],
    passeSimple: ['fus', 'fus', 'fut', 'fûmes', 'fûtes', 'furent'],
  },
  avoir: {
    present: ['ai', 'as', 'a', 'avons', 'avez', 'ont'],
    imparfait: ['avais', 'avais', 'avait', 'avions', 'aviez', 'avaient'],
    futur: ['aurai', 'auras', 'aura', 'aurons', 'aurez', 'auront'],
    passeSimple: ['eus', 'eus', 'eut', 'eûmes', 'eûtes', 'eurent'],
  },
  aller: v('vais vas va allons allez vont', 'all', 'ir', 'allai allas alla allâmes allâtes allèrent'),
  faire: v('fais fais fait faisons faites font', 'fais', 'fer', 'fis fis fit fîmes fîtes firent'),
  prendre: v('prends prends prend prenons prenez prennent', 'pren', 'prendr', 'pris pris prit prîmes prîtes prirent'),
  rendre: v('rends rends rend rendons rendez rendent', 'rend', 'rendr', 'rendis rendis rendit rendîmes rendîtes rendirent'),
  dire: v('dis dis dit disons dites disent', 'dis', 'dir', 'dis dis dit dîmes dîtes dirent'),
  mettre: v('mets mets met mettons mettez mettent', 'mett', 'mettr', 'mis mis mit mîmes mîtes mirent'),
  pouvoir: v('peux peux peut pouvons pouvez peuvent', 'pouv', 'pourr', 'pus pus put pûmes pûtes purent'),
  vouloir: v('veux veux veut voulons voulez veulent', 'voul', 'voudr', 'voulus voulus voulut voulûmes voulûtes voulurent'),
  voir: v('vois vois voit voyons voyez voient', 'voy', 'verr', 'vis vis vit vîmes vîtes virent'),
  devoir: v('dois dois doit devons devez doivent', 'dev', 'devr', 'dus dus dut dûmes dûtes durent'),
  vivre: v('vis vis vit vivons vivez vivent', 'viv', 'vivr', 'vécus vécus vécut vécûmes vécûtes vécurent'),
  rire: v('ris ris rit rions riez rient', 'ri', 'rir', 'ris ris rit rîmes rîtes rirent'),
  lire: v('lis lis lit lisons lisez lisent', 'lis', 'lir', 'lus lus lut lûmes lûtes lurent'),
  écrire: v('écris écris écrit écrivons écrivez écrivent', 'écriv', 'écrir', 'écrivis écrivis écrivit écrivîmes écrivîtes écrivirent'),
  tenir: v('tiens tiens tient tenons tenez tiennent', 'ten', 'tiendr', 'tins tins tint tînmes tîntes tinrent'),
  dormir: v('dors dors dort dormons dormez dorment', 'dorm', 'dormir', 'dormis dormis dormit dormîmes dormîtes dormirent'),
  courir: v('cours cours court courons courez courent', 'cour', 'courr', 'courus courus courut courûmes courûtes coururent'),
  savoir: v('sais sais sait savons savez savent', 'sav', 'saur', 'sus sus sut sûmes sûtes surent'),
  croire: v('crois crois croit croyons croyez croient', 'croy', 'croir', 'crus crus crut crûmes crûtes crurent'),
  boire: v('bois bois boit buvons buvez boivent', 'buv', 'boir', 'bus bus but bûmes bûtes burent'),
  sentir: v('sens sens sent sentons sentez sentent', 'sent', 'sentir', 'sentis sentis sentit sentîmes sentîtes sentirent'),
  battre: v('bats bats bat battons battez battent', 'batt', 'battr', 'battis battis battit battîmes battîtes battirent'),
  couvrir: v('couvre couvres couvre couvrons couvrez couvrent', 'couvr', 'couvrir', 'couvris couvris couvrit couvrîmes couvrîtes couvrirent'),
  connaître: v('connais connais connaît connaissons connaissez connaissent', 'connaiss', 'connaîtr', 'connus connus connut connûmes connûtes connurent'),
  mourir: v('meurs meurs meurt mourons mourez meurent', 'mour', 'mourr', 'mourus mourus mourut mourûmes mourûtes moururent'),
  cuire: v('cuis cuis cuit cuisons cuisez cuisent', 'cuis', 'cuir', 'cuisis cuisis cuisit cuisîmes cuisîtes cuisirent'),
};
