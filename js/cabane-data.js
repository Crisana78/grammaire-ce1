// Le catalogue de la cabane : tailles de la pièce et objets (images dans img/cabane/).
// Produit par le générateur des dessins (vue 3/4) : vw/vh = taille du dessin, ax/ay = point posé
// sur le coin du fond de sa case ; w × d = cases occupées (largeur × profondeur).
// sol : se pose sous les meubles (tapis) ; mur : s'accroche au mur.
// Tailles : S = côté d'une case (px), CX/OY = coin du fond, W × D = cases ; la pièce se dessine sur 944 × 510.

export const TAILLES = {"petite": {"S": 51, "CX": 450, "OY": 201, "W": 6, "D": 5, "tableau": {"x": 564.8, "y": 147.5, "largeur": 142.8}}, "moyenne": {"S": 44, "CX": 434, "OY": 176, "W": 8, "D": 6, "tableau": {"x": 609.3, "y": 173.8, "largeur": 123.2}}, "grande": {"S": 37, "CX": 440, "OY": 151, "W": 10, "D": 8, "tableau": {"x": 651.5, "y": 186.2, "largeur": 103.6}}};

export const OBJETS = {"lit": {"nom": "Lit", "w": 2, "d": 3, "prix": 250, "sol": false, "mur": false, "vw": 198, "vh": 182, "ax": 118, "ay": 67}, "superpose": {"nom": "Lit superposé", "w": 2, "d": 3, "prix": 600, "sol": false, "mur": false, "vw": 204, "vh": 247, "ax": 122, "ay": 129}, "armoire": {"nom": "Armoire", "w": 2, "d": 1, "prix": 450, "sol": false, "mur": false, "vw": 127, "vh": 199, "ax": 44, "ay": 129}, "commode": {"nom": "Commode", "w": 2, "d": 1, "prix": 300, "sol": false, "mur": false, "vw": 118, "vh": 120, "ax": 40, "ay": 50}, "tele": {"nom": "Télévision", "w": 2, "d": 1, "prix": 500, "sol": false, "mur": false, "vw": 114, "vh": 136, "ax": 38, "ay": 67}, "tablebasse": {"nom": "Table basse", "w": 2, "d": 1, "prix": 220, "sol": false, "mur": false, "vw": 114, "vh": 89, "ax": 38, "ay": 24}, "poubelle": {"nom": "Poubelle", "w": 1, "d": 1, "prix": 60, "sol": false, "mur": false, "vw": 49, "vh": 63, "ax": 25, "ay": 26}, "pouf": {"nom": "Pouf", "w": 1, "d": 1, "prix": 120, "sol": false, "mur": false, "vw": 54, "vh": 53, "ax": 27, "ay": 13}, "tabouret": {"nom": "Tabouret", "w": 1, "d": 1, "prix": 80, "sol": false, "mur": false, "vw": 46, "vh": 60, "ax": 23, "ay": 23}, "cactus": {"nom": "Cactus", "w": 1, "d": 1, "prix": 90, "sol": false, "mur": false, "vw": 41, "vh": 73, "ax": 21, "ay": 38}, "chevet": {"nom": "Table de nuit", "w": 1, "d": 1, "prix": 180, "sol": false, "mur": false, "vw": 72, "vh": 85, "ax": 36, "ay": 40}, "balle": {"nom": "Ballon de foot", "w": 1, "d": 1, "prix": 50, "sol": false, "mur": false, "vw": 37, "vh": 42, "ax": 19, "ay": 7}, "coussins": {"nom": "Pile de coussins", "w": 1, "d": 1, "prix": 140, "sol": false, "mur": false, "vw": 76, "vh": 79, "ax": 35, "ay": 31}, "tipi": {"nom": "Tipi", "w": 2, "d": 2, "prix": 550, "sol": false, "mur": false, "vw": 161, "vh": 185, "ax": 81, "ay": 91}, "toboggan": {"nom": "Toboggan", "w": 1, "d": 3, "prix": 700, "sol": false, "mur": false, "vw": 155, "vh": 161, "ax": 116, "ay": 69}, "etagere": {"nom": "Bibliothèque", "w": 2, "d": 1, "prix": 300, "sol": false, "mur": false, "vw": 114, "vh": 183, "ax": 32, "ay": 118}, "bureau": {"nom": "Bureau", "w": 2, "d": 1, "prix": 250, "sol": false, "mur": false, "vw": 122, "vh": 124, "ax": 42, "ay": 55}, "chaise": {"nom": "Chaise", "w": 1, "d": 1, "prix": 80, "sol": false, "mur": false, "vw": 67, "vh": 89, "ax": 34, "ay": 46}, "plante": {"nom": "Plante", "w": 1, "d": 1, "prix": 70, "sol": false, "mur": false, "vw": 96, "vh": 114, "ax": 48, "ay": 76}, "coffre": {"nom": "Coffre", "w": 1, "d": 1, "prix": 120, "sol": false, "mur": false, "vw": 76, "vh": 75, "ax": 37, "ay": 31}, "lampe": {"nom": "Lampe", "w": 1, "d": 1, "prix": 200, "sol": false, "mur": false, "vw": 152, "vh": 187, "ax": 76, "ay": 148}, "fauteuil": {"nom": "Fauteuil", "w": 1, "d": 1, "prix": 300, "sol": false, "mur": false, "vw": 84, "vh": 101, "ax": 42, "ay": 53}, "aquarium": {"nom": "Aquarium", "w": 2, "d": 1, "prix": 600, "sol": false, "mur": false, "vw": 110, "vh": 143, "ax": 36, "ay": 75}, "ourson": {"nom": "Ourson en peluche", "w": 1, "d": 1, "prix": 160, "sol": false, "mur": false, "vw": 80, "vh": 84, "ax": 40, "ay": 46}, "tapis": {"nom": "Tapis rond", "w": 3, "d": 3, "prix": 100, "sol": true, "mur": false, "vw": 172, "vh": 105, "ax": 86, "ay": -15}, "tapiscarre": {"nom": "Tapis rayé", "w": 2, "d": 2, "prix": 150, "sol": true, "mur": false, "vw": 153, "vh": 93, "ax": 77, "ay": 2}, "cadre": {"nom": "Tableau décoratif", "w": 2, "d": 0, "prix": 180, "sol": false, "mur": true, "vw": 79, "vh": 100, "ax": 1, "ay": 120}, "horloge": {"nom": "Horloge", "w": 1, "d": 0, "prix": 120, "sol": false, "mur": true, "vw": 39, "vh": 47, "ax": 0, "ay": 116}, "etagmur": {"nom": "Étagère murale", "w": 2, "d": 0, "prix": 150, "sol": false, "mur": true, "vw": 92, "vh": 76, "ax": 14, "ay": 92}, "panier": {"nom": "Panier de basket", "w": 1, "d": 0, "prix": 250, "sol": false, "mur": true, "vw": 55, "vh": 86, "ax": 11, "ay": 127}};

/** Agrandir la cabane, en billes d'or. */
export const PRIX_TAILLE = { moyenne: 20, grande: 40 };
export const NOM_TAILLE = { petite: 'Petite cabane', moyenne: 'Cabane moyenne', grande: 'Grande cabane' };
export const ORDRE_TAILLES = ['petite', 'moyenne', 'grande'];

/** Les murs : lilas offert, couleur unie 40 billes, motif 150 billes. */
export const MURS = [
  { id: 'lilas', nom: 'Mur lilas', prix: 0 },
  { id: 'menthe', nom: 'Mur menthe', prix: 40 },
  { id: 'etoiles', nom: 'Mur étoilé', prix: 150 },
  { id: 'pois', nom: 'Mur à pois', prix: 150 },
  { id: 'nuages', nom: 'Mur nuages', prix: 150 },
];

/** Le sol : un type (parquet offert, 150 billes les autres) et une couleur (miel offerte, 40 billes les autres).
 *  c : [dessus, lignes, côté gauche, côté droit, clair (carreaux)]. */
export const SOLS = [
  { id: 'parquet', nom: 'Parquet', prix: 0 },
  { id: 'carrelage', nom: 'Carrelage', prix: 150 },
  { id: 'moquette', nom: 'Moquette', prix: 150 },
];
export const TEINTES = [
  { id: 'miel', nom: 'miel', prix: 0, c: ['#EDBB78', '#C98A50', '#C98A50', '#B07A44', '#FBE3BE'] },
  { id: 'chocolat', nom: 'chocolat', prix: 40, c: ['#B9845A', '#8E5E3A', '#8E5E3A', '#7A4F30', '#DDBB9C'] },
  { id: 'perle', nom: 'gris perle', prix: 40, c: ['#DCD8E6', '#AFA8C2', '#B5AFC6', '#9F98B2', '#F2F0F7'] },
  { id: 'rose', nom: 'rose', prix: 40, c: ['#F7C6D9', '#E096B3', '#E39AB6', '#C9809C', '#FDE6EF'] },
  { id: 'ciel', nom: 'bleu ciel', prix: 40, c: ['#BFE1F7', '#86BCE2', '#8EC3E6', '#74A9CC', '#E6F4FD'] },
  { id: 'menthe', nom: 'menthe', prix: 40, c: ['#C2EBD3', '#86CBA3', '#8FCFAA', '#74B48F', '#E7F8EE'] },
];

/** La cabane du début est vide : l'enfant la décore avec ce qu'il achète.
 *  Le cadeau de Cimo, à la fin du tutoriel : un premier objet. */
export const CADEAU = 'tapis';
