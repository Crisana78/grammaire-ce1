# Grammaire CE1 — le verbe, le sujet, les compléments, la conjugaison

Application d'entraînement en grammaire pour le CE1, pensée pour l'iPad en classe.
Elle fonctionne **hors ligne** après la première ouverture, **sans serveur ni compte**.
La progression reste sur l'iPad (stockage local du navigateur) : aucune donnée d'élève
n'est envoyée ni enregistrée dans le dépôt.

## Ce qu'il y a dedans

« Qui joue ? » → accueil → leçon → bouton Jouer → route des niveaux → mini-leçon → jeu → fin de niveau. Rien ne défile, sauf le chemin
dans son cadre.

| Chemin | Niveaux écrits à la main | Ensuite, sans fin |
|---|---|---|
| **Verbe** (rouge) | 17 : trouver le verbe, tous les verbes, barrer, entourer, infinitif (trouver le verbe, puis l'écrire), deux verbes, passé / présent / futur | phrases fabriquées, de plus en plus longues |
| **Sujet** (bleu) | 8 : pas à pas, pronoms, verbe puis sujet, écrire le sujet | les mêmes, et « deux verbes, deux sujets » |
| **Compléments** (jaune) | 10 : colorier, déplacer, quelle question ?, écrire un complément | les mêmes |
| **Conjugaison** (vert) | 20 : présent, imparfait, futur, passé simple (reconnaître, un seul mot change, conjuguer, transposer) | les quatre temps mélangés |
| **La Cabane** (rose) | — | coffres, billes, cabane à décorer, personnage à habiller, phrase du jour, galerie (voir « La Cabane » plus bas) |

- **Niveaux** : 6 questions. Un **Mélange** environ tous les 5 niveaux
  (il reprend d'abord les questions ratées), une **grande épreuve** de 10 questions tous les 10
  (dans Verbe, la première est au niveau 20).
- **Étoiles** : 3 avec 0 ou 1 erreur sur 6, 2 avec 2 ou 3 erreurs, 1 si le niveau est fini. Une
  étoile ouvre le niveau suivant. Tous les 10 niveaux, une porte demande 23 étoiles sur 30.
- **Indices** : doux, puis plus fort avec la zone montrée, puis la réponse. La question passe
  alors dans « à revoir ». **Refaire mes erreurs** la repropose tout de suite.
- **Coloriage** : toucher un mot, ou glisser le doigt sur plusieurs mots.
- **Écouter** lit la leçon, la mini-leçon et l'aide « ? » : avec une voix enregistrée (MP3 dans `audio/`) quand elle existe, sinon avec la voix **Brindille (Estelle)**. Les deux marchent sans Internet.
- **Quatre élèves** : à chaque ouverture, l'écran « Qui joue ? » montre quatre bulles avec le
  personnage de l'élève (au départ renard, panda, hibou, grenouille ; les personnages viennent du
  jeu « Calcul malin »), son prénom et ses étoiles. Chaque élève a ses étoiles, ses niveaux, ses
  questions à revoir, ses mini-leçons vues, son son et sa cabane. Sur l'accueil, le rond du
  personnage ramène à « Qui joue ? ».
- **Réglages** (pour l'adulte) : appuyer 2 secondes sur la roue, puis répondre au calcul. On y
  trouve les prénoms des élèves, l'effacement de la progression de l'élève en cours (en deux
  étapes) et les crédits de la voix.
- **Suivi enseignant** (dans les Réglages) : sur l'iPad élève, « Montrer à l'enseignant » affiche
  un QR code avec la progression de l'iPad. Sur l'iPad enseignant, cocher « Cet iPad est celui de
  l'enseignant », puis **Tableau de bord** → **Scanner un iPad** : la caméra s'ouvre dans
  l'application. Rien ne passe par Internet. Voir « Suivi enseignant » plus bas.
## Installer sur les iPad

1. Publier le dossier sur GitHub Pages (voir plus bas).
2. Sur chaque iPad, ouvrir l'adresse dans **Safari**, attendre que la page s'affiche.
3. Bouton **Partager** → **Sur l'écran d'accueil**. L'icône « Grammaire » apparaît.
4. L'application marche ensuite sans Internet.

## Publier sur GitHub Pages

1. Créer un dépôt sur GitHub et y déposer tout le contenu de ce dossier
   (`index.html` doit être à la racine).
2. Dans le dépôt : **Settings → Pages → Build and deployment → Deploy from a branch**,
   branche `main`, dossier `/ (root)`.
3. L'adresse est du type `https://<compte>.github.io/<depot>/`.

Tous les chemins sont relatifs : l'application marche dans un sous-dossier.
Le fichier `.nojekyll` évite tout traitement par Jekyll.

## Mettre à jour

Après une modification publiée, l'iPad affiche encore l'ancienne version une fois, puis la
nouvelle au lancement suivant. Si vous **ajoutez ou renommez un fichier**, ajoutez-le à la
liste `ASSETS` de `sw.js` et changez `VERSION` (par exemple `grammaire-ce1-v6`).

## Les voix enregistrées (`audio/`)

Une leçon ou une mini-leçon qui a un fichier enregistré le joue ; les autres gardent Brindille.
Les chemins **Verbe** (voix « Hugo ») et **Sujet** (voix « Ophélie », avec « Hugo » pour le verbe dans
« Le verbe, puis le sujet ») sont entièrement enregistrés, avec ElevenLabs.

| Fichier | Lu par |
|---|---|
| `audio/verbe/lecon.mp3` | leçon du Verbe |
| `audio/verbe/trouver-tous.mp3` | mini-leçons « Trouve le verbe » et « Trouve tous les verbes » |
| `audio/verbe/barrer-entourer.mp3` | « Barre les intrus » et « Entoure les verbes » |
| `audio/verbe/infinitif.mp3` | « L'infinitif » |
| `audio/verbe/deux.mp3` | « Deux verbes » |
| `audio/verbe/passe-present-futur.mp3` | « Passé, présent, futur » |
| `audio/sujet/lecon.mp3` | leçon du Sujet |
| `audio/sujet/pas.mp3` | « Pas à pas » |
| `audio/sujet/pronom.mp3` | « Choisis le pronom » et « Écris le pronom » |
| `audio/sujet/verbe-sujet.mp3` | « Le verbe, puis le sujet » (« ne … pas » en lunettes) |
| `audio/sujet/ecrire-sujet.mp3` | « Écris le sujet » |
| `audio/sujet/deux-sujets.mp3` | « Deux verbes, deux sujets » |

**Ajouter une voix enregistrée** (par exemple pour les Compléments) :

1. Copier le MP3 dans `audio/<chemin>/`, nom en minuscules, sans accent ni espace
   (`audio/complements/lecon.mp3`). Un même fichier peut servir à plusieurs mini-leçons.
2. Indiquer le fichier dans le texte qu'il lit : `audio: 'audio/complements/lecon.mp3'` dans la leçon
   (`js/cours.js`) ou dans le type d'exercice (`TYPES` de `js/parcours.js`).
3. Ajouter le chemin à la liste `SONS` de `sw.js`, puis changer `VERSION`.
4. Ajouter la voix dans les crédits (`js/reglages.js`) si elle est nouvelle.
5. Lancer les tests : `test-contenu` vérifie que chaque fichier cité existe et figure dans `SONS`.

Le texte à l'écran et le son sont indépendants : si on change le texte, il faut réenregistrer.

**Lecture suivie** (`js/lecture.js`) : pendant l'écoute, un trait lumineux avance sous les mots
lus, le reste de l'écran est atténué, et « ne … pas » peut venir entourer le verbe d'un exemple
(lunettes, qui restent à la fin). Il suffit d'ajouter un champ `lecture:` à côté de `audio:` :
une liste de groupes `[début, fin, bloc, premier mot, dernier mot]` (secondes dans le MP3, mots
comptés à partir de 0, `-1` = jusqu'au bout). Blocs : `p1`, `p2`… `ex1`, `ex2`… `astuce` dans une
leçon ; `regle` et `exemple` dans une mini-leçon. Deux formes spéciales :
`[début, fin, 'np', bloc, [verbes], premier, dernier]` (« ne … pas » autour des verbes) et
`[début, fin, 'dit', bloc, mot…]` (le mot bat doucement : « le verbe est… »). Le détail est en tête
de `js/lecture.js` ; les minutages du Verbe et du Sujet sont dans `cours.js` et en haut de `TYPES`
(`LU_TROUVER`, `LU_PAS`…). Pour trouver les temps : écouter le MP3 dans Audacity (ou un lecteur qui affiche
les secondes) et noter le début et la fin de chaque morceau de phrase. Sans `lecture:`, rien ne
change. Si on change le texte d'une règle, revoir les numéros de mots.

Fonctionnement (`js/voice.js`, `playFile`) : le fichier est téléchargé en entier, décodé une fois,
puis joué par le même lecteur que Brindille (son autorisé en mode silencieux). On n'utilise pas
la balise `<audio>` : Safari y demande le son par morceaux, et le cache hors ligne les sert mal.
Le service worker met chaque fichier de `SONS` en cache à part : un fichier manquant ne bloque pas
l'installation. Une leçon avec `audio` n'utilise jamais Brindille ; si le fichier ne se charge
pas, le bouton affiche « Pas de voix ».

## La voix (Brindille)

Modèle français de synthèse vocale d'Eddy Bordi, voix Estelle, en WebAssembly :
<https://huggingface.co/edbrdi/brindille>. Les fichiers sont copiés dans `vendor/brindille/`
(2,2 Mo) et **ne sont jamais chargés depuis Hugging Face** pendant l'utilisation. Le service
worker les met en cache à la première ouverture : la lecture marche ensuite hors ligne.

- Version utilisée : commit `7661de757beb44e9884d7180d396576b45293654` (v1.1.1, 3 décembre 2026).
  Les sommes SHA-256 des fichiers correspondent à celles publiées par Hugging Face.
- La voix est fabriquée dans un Web Worker (`js/voice-worker.js`) pour que la page ne se fige
  pas ; si le navigateur ne peut pas démarrer le worker, elle est fabriquée dans la page.
- Une leçon est lue paragraphe par paragraphe : le premier sonne dès qu'il est prêt.
- Vitesse de lecture : 0,8 (un peu plus lente que la normale), réglable par `SPEED` dans
  `js/voice.js`.
- Sur l'iPad, le son est autorisé même en mode silencieux (iPadOS 16.4 et plus).
- **Licences** : code et modèle sous Apache-2.0 ; `model/fr.dict.bin` est dérivé du
  dictionnaire du Montreal Forced Aligner, sous CC BY 4.0 (avec des genres de noms issus du
  Wiktionnaire, CC BY-SA 4.0). Le fichier [`NOTICE`](NOTICE) du modèle est recopié à la racine
  du dépôt et dans `vendor/brindille/`, avec la licence Apache (`vendor/brindille/LICENSE`).
  L'écran **Réglages → Crédits** reprend ces informations.

Pour changer de version : remplacer les fichiers de `vendor/brindille/`, mettre à jour
`NOTICE`, le commit ci-dessus et les crédits (dans `js/reglages.js`), puis changer
`VERSION` dans `sw.js`.

## Suivi enseignant (`js/suivi.js`)

- **iPad élève** : Réglages → **Montrer à l'enseignant**. Le QR code contient, pour chaque profil
  de l'iPad : prénom, étoiles niveau par niveau, nombre de questions à revoir, date de la dernière
  activité. Rien d'autre.
- **iPad enseignant** : Réglages → cocher **Cet iPad est celui de l'enseignant** → **Tableau de
  bord** → **Scanner un iPad**. Le dernier scan d'un iPad remplace le précédent. Les iPad sont
  numérotés dans l'ordre du premier scan (« iPad 1 », « iPad 2 »…).
- **Tableau** : une ligne par élève, avec le niveau atteint, les étoiles et les questions à revoir
  de chaque chemin. Toucher une ligne montre le détail : chaque niveau avec ses étoiles, les
  niveaux à 3 étoiles, les portes franchies.
- Il faut scanner **depuis l'application installée**, pas avec l'appareil photo : sur iPad,
  l'application et Safari ne partagent pas leurs données. La première fois, l'iPad demande
  l'accès à la caméra.
- Les résultats reçus sont rangés à part (`grammaire-ce1:suivi`) : « Effacer la progression » ne
  les touche pas, et « Effacer tout le suivi » ne touche pas la progression.
- Bibliothèques copiées dans `vendor/qr/` (voir `vendor/qr/LISEZMOI.md`) : qrcode-generator
  (MIT) pour fabriquer le QR code, jsQR (Apache-2.0) pour le lire. Safari ne sait pas lire un QR
  code tout seul.

## Générateur de phrases

`js/generateur.js` fabrique les phrases avec les mots de `js/lexique.js` : accord du verbe,
compléments qui vont avec le verbe et avec le temps, animaux qui ne font que ce qui leur va.
Le hasard part du **numéro du niveau** : le niveau 37 est le même sur tous les iPad. En le
rejouant, l'enfant retrouve les mêmes phrases ; seuls les Mélanges changent avec ses erreurs.

- « Hier » et « demain » sont toujours en tête, jamais avec le mauvais temps (`TEMPS_INTERDITS`).
- Le **passé simple** n'est utilisé que dans Conjugaison, avec il, elle, ils, elles.
- **Adjectifs** : de temps en temps, un adjectif est ajouté au sujet ou au complément « quoi »,
  accordé et placé tout seul (`ADJ` et `NOMS_ADJ` dans `js/lexique.js`). Jamais sur un animal ou une
  personne complément.
- **Verbes irréguliers** : leur conjugaison est dans `IRREGULIERS` (`js/lexique.js`). Ils sont dans
  les phrases, mais pas dans le chemin Conjugaison.
- Dans Barrer et Entourer, aucun mot n'est à la fois un nom et un verbe (`INFINITIFS_AMBIGUS`).
- Dans Compléments, les cinq questions de la leçon (où, quand, qui, quoi, comment) reviennent aussi
  souvent. Un animal n'est jamais la réponse à « qui ? » ou « quoi ? » : on hésite (`QUI_OU_QUOI`).
  Seuls « où » et « quand » se déplacent.

**Vocabulaire** : la référence est la liste Eduscol, rangée dans
[`data/liste-1500/`](data/liste-1500/LISEZMOI.md). Les mots hors liste sont justifiés dans
[`data/mots-hors-liste.md`](data/mots-hors-liste.md), le détail est dans
[`data/mots-sources.md`](data/mots-sources.md). Pour ajouter un mot : l'écrire dans
`js/lexique.js`, puis relancer les tests.

## Modifier les leçons et les niveaux

Tout est dans [`js/parcours.js`](js/parcours.js) : `TYPES` (titre, règle et exemple de chaque
exercice), `PLANS` (niveaux écrits à la main), `SUITE` (ordre des exercices ensuite), `PALIER`
et `SEUIL` (portes). La leçon de chaque chemin est dans [`js/cours.js`](js/cours.js). Les indices sont dans `js/jeux.js` et `js/juger.js`. Notation des phrases :
| Écrire | Effet |
|---|---|
| `[V:mange]` | verbe, souligné en rouge |
| `[S:Les enfants]` | sujet, souligné en bleu |
| `[C:dans le jardin]` | complément, souligné en jaune |
| `[X:jupe]` | mot barré (dans un exemple) |
| `[O:manger]` | mot entouré (dans un exemple) |
| `{jouer}` | case où l'élève écrit ; `{ils\|elles}` accepte plusieurs réponses |
| `{!été}` | case où les accents comptent |
| `{?ou:dans la cour}` | réponse libre qui doit dire « où ? » (`quand`, `qui`, `quoi`, `comment` aussi) |

Pour l'exercice de déplacement : `'^Tom|va|à l’école|*le matin'` (`*` = le complément qu'on peut
déplacer, `^` = nom propre qui garde sa majuscule).

## Tester sur l'ordinateur

```powershell
powershell -ExecutionPolicy Bypass -File outils\serveur-local.ps1
```

puis ouvrir `http://localhost:8765/`. En local, le mode hors ligne n'est activé qu'avec
`http://localhost:8765/?sw=1` (pour que les modifications apparaissent tout de suite).

### Tests automatiques

```powershell
powershell -ExecutionPolicy Bypass -File outils\tester.ps1
```

Avec Edge ou Chrome, sans rien installer (compter quelques minutes). Le script lance :

- `outils/test-contenu.html` : toutes les questions des 150 premiers niveaux de chaque chemin
  (accords, temps, vocabulaire, réponses acceptées, étoiles) ;
- `outils/test-ecrans.html` : chaque écran en 1024×768, 768×1024 et 834×1194, et avec le clavier
  ouvert (rien ne défile, rien n'est coupé, boutons d'au moins 48 px), des niveaux joués en
  entier, les indices, les portes, la sauvegarde et les réglages ;
- les captures d'écran, rangées dans `outils/captures/`.

Les tests utilisent une sauvegarde à part (`?essai=1`) : la vraie progression n'est pas touchée.

## Limites connues

- Écrire un complément : les réponses sont reconnues par des listes de mots. Dans le doute,
  l'application affiche « Montre à l'adulte » et un bouton valide sans pénalité.
- Quatre élèves au plus par iPad.
- L'application et la voix n'ont **pas encore été essayées sur un vrai iPad**.
- Le son de la voix est un peu « métallique » (limite du modèle).
- L'ancienne progression (avant les chemins de niveaux) n'est pas convertie : les étoiles
  repartent à zéro, avec un message au premier lancement.

## La Cabane (`js/cabane.js`, `js/tresor.js`)

Le cinquième crayon de l'accueil. Les règles et les prix sont dans le document « Grammaire CE1 –
La Cabane : récapitulatif ». En bref :

- **Coffres** : seules les étoiles gagnées aujourd'hui comptent (`store.etoilesDuJour()`, un niveau
  refait ne compte que pour les étoiles en plus) : 10 étoiles = 1 coffre, 3 coffres au plus par
  jour, pas de réserve pour le lendemain. Un coffre débloqué s'ouvre quand on veut (25 billes ;
  chaque 5e coffre est doré, +1 bille d'or).
- **Souhait du personnage** : chaque jour, le chemin joué il y a le plus longtemps (puis celui qui a
  le moins d'étoiles) ; le premier niveau réussi sur ce chemin rapporte 10 billes.
- **Autres gains** : phrase du jour (10 billes, 1 bille d'or pour 5 dans la semaine), porte franchie
  (1 bille d'or, au plus 1 par jour), 5 jours joués dans la semaine (1 bille d'or).
- **La pièce** (vue de 3/4) : se promener (toucher le sol), Décorer (poser, déplacer, Tourner,
  Ranger), 3 tailles. Catalogue dans `js/cabane-data.js`, dessins dans `img/cabane/` (fabriqués
  par un générateur : les objets et la pièce ont le même repère, voir l'en-tête du fichier).
- **Boutique** : Cabane (agrandir, murs, type et couleur du sol : `SOLS`, `TEINTES`, sol dessiné par
  `svgSol()`), Objets, Habits (accessoires, couleurs), Animaux (les 5 animaux de départ non choisis :
  `PRIX_DEPART`). Prix des personnages dans `js/persos.js`. L'enfant n'achète jamais avec de l'argent réel.
- **Personnages** : module `vendor/cmpersos/cm-personnages.js` (« Calcul malin », chargé par
  `index.html` avant l'application). Cimo présente le jeu la première fois, sur l'accueil ; à la fin,
  l'enfant choisit son personnage parmi 6 (renard, panda, hibou, grenouille, chat, lapin) et reçoit
  un coffre avec un tapis rond (la cabane est vide au départ).
- **Limite du jour** : réglage de l'adulte (nouveaux niveaux par jour et par chemin : 3, 4, 5 ou sans
  limite, « sans limite » par défaut), rangé dans `grammaire-ce1:profils` (`limite`).
- **Galerie** : les cabanes des autres profils du même iPad ; on peut y laisser un cœur ou une étoile.

## La sauvegarde

Tout est dans le stockage local de Safari (`localStorage`), sur l'iPad :

| Clé | Contenu |
|---|---|
| `grammaire-ce1` | progression de l'élève 1 (la sauvegarde d'avant les profils devient la sienne) |
| `grammaire-ce1:p2` … `:p4` | progression des élèves 2 à 4 (même format, `VERSION` 2 dans `js/store.js`) |
| `grammaire-ce1:profils` | `{ version: 1, appareil, actif, profils: [{ id, nom, avatar }] }` (`avatar` : le personnage, `renard`, `hibou`… ; l'ancien `poussin` devient `hibou`) |
| `grammaire-ce1:cabane`, `grammaire-ce1:p2:cabane`… | la cabane de chaque élève : billes, billes d'or, coffres débloqués et ouverts, souhait du jour, sol, objets posés et rangés, tenue, animaux, phrase du jour, gains de la semaine (format `v: 1`, voir `normaliser()` dans `js/tresor.js`) |

La cabane est rangée à part : une ancienne version de l'application n'y touche pas, et « Effacer
la progression » l'efface avec le reste. `appareil` et chaque `id` sont tirés au hasard une seule fois. Chaque progression garde
`derniere`, la date du dernier niveau fini. Pour le suivi de l'enseignant, `store.exporter()`
rend tout en lecture seule : `{ version, appareil, profils: [{ id, numero, nom, avatar,
derniere, etoiles: { verbe: [3, 2, …] }, revoir: { verbe: 2 } }] }` (`store.profils()` rend la
liste seule).

## Fichiers

```
index.html              page unique
manifest.webmanifest    nom, icônes, mode plein écran
sw.js                   mise en cache hors ligne
css/style.css           style « bulle de savon »
js/app.js               navigation et écrans
js/cours.js             leçon de chaque chemin (à modifier ici)
js/decor.js             décor : ciel, nuages, collines, bulles
js/parcours.js          chemins, niveaux, mini-leçons (à modifier ici)
js/jeux.js              les jeux et leurs trois indices
js/juger.js             correction des réponses écrites
js/phrase.js            phrase à colorier
js/atelier.js           construire une phrase (phrase du jour de la Cabane) ; ancien Atelier
js/cabane.js            les écrans de la Cabane : pièce, coffres, boutique, habits, galerie
js/cabane-data.js       catalogue de la Cabane : tailles, objets, prix, murs
js/tresor.js            billes, coffres, gains, cabane de chaque élève
js/persos.js            personnages : prix, dessin, personnage vivant
js/reglages.js          réglages protégés, crédits
js/store.js             profils et progression enregistrés sur l'iPad
js/suivi.js             suivi enseignant : QR code, caméra, tableau de bord
js/generateur.js        générateur de phrases
js/lexique.js           banques de mots
js/text.js              découpage des phrases, comparaison des réponses
js/ui.js                mascotte, sons, icônes, fenêtres
js/dom.js               création des éléments de la page
js/voice.js             bouton « Écouter » (fichier enregistré, sinon Brindille)
js/lecture.js           lecture suivie (trait sous les mots, « ne … pas » en lunettes)
js/voice-worker.js      fabrication de la voix, à côté de la page
data/                   liste Eduscol, origine des mots, mots hors liste
audio/                  voix enregistrées (MP3), un dossier par chemin
vendor/brindille/       la voix Brindille (moteur, modèle, LICENSE, NOTICE)
vendor/qr/              fabriquer et lire les QR codes (licences dans le dossier)
vendor/cmpersos/        les personnages de « Calcul malin » (même auteur que l'application)
img/cabane/             dessins de la Cabane (pièces et objets, SVG)
NOTICE                  licences de la voix (copie du NOTICE du modèle)
icons/                  icônes de l'application
outils/                 serveur local et tests
```

## Droits

Tous droits réservés : voir [`LICENSE`](LICENSE). Aucune copie ni réutilisation sans autorisation écrite.
Les éléments de `vendor/` gardent leur propre licence.
