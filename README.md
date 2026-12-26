# Dans ma classe ! (CM2)

Le site de l'enseignante : composer le menu du jour (évaluations, modelage, leçon, entraînements), le projeter au TNI, imprimer les évaluations.
**Aucun contenu n'est copié ici** : chapitres, exercices et modes viennent des applis en ligne, à chaque ouverture. Une appli mise à jour l'est aussitôt ici.

## Comment ça marche
- `public/js/adresses.js` : les adresses des applis. `public/js/catalogue.js` : matières, logos et couleur de chaque domaine (la même que dans son appli).
- `public/js/pont.js` parle à chaque appli dans un cadre invisible (`?pont=1`). L'appli répond grâce à ses fichiers `js/pont-prof.js` (commun) et `js/pont-appli.js` (propre à l'appli).
- Une appli sans ces fichiers propose seulement Leçon et « En classe » : la notion est cochée, il reste à cliquer sur « Commencer » ou « Lancer la séance ».
- Histoire, Géographie, EMC : l'appli envoie l'exercice, ce site l'affiche. Les dix autres : l'appli fait elle-même sa fiche (`fiche.js` l'affiche telle quelle, pour le PDF et le modelage) et sa projection (son cadre passe devant).
- `menu.js` : le menu et le lien · `projection.js` : les écrans · `seyes.js` : le cahier · `stylo.js` : le stylo · `papier.js` : le PDF · `valide.js` : contrôle de tout ce qui arrive des applis.

## Adresse du site
Les applis n'obéissent qu'à `https://dans-ma-classe.vercel.app`. Si le site change d'adresse, corriger `ORIGINES` dans `js/pont-prof.js` de **chaque** appli, puis les redéployer.

## Sécurité
- Chaque mot de passe part seulement vers l'adresse exacte de son appli, puis il est oublié. L'appli reste ouverte dans un cadre invisible jusqu'à la fermeture ou l'actualisation de l'onglet.
- Rien de déchiffré n'est écrit : le navigateur garde uniquement le menu (identifiants), la liste publique des chapitres et, si elle l'a créé, le trousseau chiffré. Le lien ne contient que des identifiants.
- Chaque message est contrôlé : cadre attendu, origine attendue, forme attendue. Le HTML reçu est nettoyé.

## Le trousseau (facultatif)
`trousseau.js` : les mots de passe des applis, chiffrés (AES-256-GCM, clé tirée du mot de passe du trousseau par PBKDF2-SHA256, 600 000 tours) et gardés dans le navigateur. Ouvert, il reste en mémoire jusqu'à la fermeture, l'actualisation ou « Tout verrouiller ». Son mot de passe n'est écrit nulle part et ne se retrouve pas. « Enregistrer une copie » donne un fichier chiffré, à reprendre sur un autre ordinateur ; ne pas le mettre dans ce dépôt public. Safari peut effacer les données d'un site non visité pendant 7 jours : garder une copie.

## Raccourcis pendant la projection
← → écran · S sommaire · F plein écran · Échap menu · Espace question suivante · A toutes · C correction · Z agrandir.
Après un clic dans une appli (Leçon, En classe), c'est elle qui reçoit le clavier : utiliser les boutons ‹ › du bas.

## « En classe » : les réglages
Le bouton « En classe : choisir l'activité, les niveaux… » ouvre l'écran de réglages de l'appli elle-même. Les choix (activité, niveaux, durée, nombre d'écrans…) sont gardés dans le menu et dans le lien, jamais de contenu. ⚙ dans la liste les modifie ; ⚙ Réglages pendant la projection change la séance sans toucher au menu.

## Matin et après-midi
Deux menus indépendants (`jour.matin`, `jour.aprem`), avec les mêmes possibilités. Le lien contient les demi-journées remplies : `#m=…`, `#a=…` ou `#m=…&a=…`. Les anciens liens `#m=…` et l'ancien menu enregistré deviennent ceux du matin.

## Codes des chapitres de Compréhension
Depuis décembre 2026 : 0 à 7, comme le manuel, au lieu de 01 à 08. `codeActuel` (menu.js) convertit les anciens menus, liens et réglages « En classe », pour cette appli seulement.

## PDF des évaluations
Les marges sont dans la page (`.ppage`), avec `@page { margin: 0 }` : le navigateur n'a pas la place d'écrire son titre, son adresse et sa date. Case « espace Seyès » : carreaux de 8 mm. Pas de limite au nombre d'évaluations ni d'entraînements (un seul modelage, une seule leçon) ; au tableau, le cahier passe à un écran de plus toutes les 7 évaluations (`PAR_CAHIER`, menu.js). Les exercices vont à plusieurs par feuille dès que possible : grandes figures et texte des fiches un peu réduits, ordre changé seulement si cela économise une feuille (`repartir`). `lignes.js` propose un nombre de lignes d'après la consigne et les questions ; l'enseignante l'ajuste (− et +) avant d'imprimer, et ses choix sont retenus dans le navigateur. S'il n'y a pas la place, une page de Seyès suit l'exercice. Avec le Seyès, « dans ton cahier » et « sur ton cahier » sont retirés des consignes imprimées (`sansCahier`).
La feuille fait 210 mm de large (Safari agrandit les pages plus étroites) et 283 mm de haut au plus (marge de sécurité contre les feuilles blanches). Safari n'imprime pas les textes en colonnes : `sansColonnes` (fiche.js) en fait des grilles. Les documents côte à côte ont la même hauteur et grandissent quand la page a de la place.

## Tests
`npm test` (règles et sécurité), puis `HISTOIRE=../histoire-cm2 MDP='…' python3 tests/e2e.py` (navigateur, Playwright). `HISTOIRE=… APPLIS=… python3 tests/treize.py` parcourt les 13 applis, `tests/reglages.py` leurs réglages « En classe », `tests/trousseau.py` le trousseau avec quatre applis. Les tests du navigateur attendent les exercices de test, pas ceux du manuel.

## Déploiement
GitHub → Vercel : aucune compilation, dossier de sortie `public` (déjà dans `vercel.json`).

## Lisibilité
Pendant la projection, le texte prend la plus grande taille qui tient à l'écran. Un exercice trop long est partagé en parties (▲ ▼) au lieu d'être rétréci. La leçon est agrandie ; A− et A+ règlent la taille.
