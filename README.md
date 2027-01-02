# Dans ma classe !

Le site de l'enseignante : composer le menu du jour (évaluations, test de positionnement, modelage, leçons, entraînements), le projeter au TNI, imprimer les évaluations.
**Aucun contenu n'est copié ici** : chapitres, exercices et modes viennent des applis en ligne, à chaque ouverture. Une appli mise à jour l'est aussitôt ici.

## Comment ça marche
- `public/js/sites.js` : l'adresse de chaque site de l'écosystème, une ligne par site. Chaque site publie `catalogue.json` (niveaux, matières, applis, logos) : une nouvelle appli apparaît sans rien changer ici. Les applis « Bientôt » sont cachées.
- `public/js/catalogue.js` lit et contrôle ce catalogue, garde l'ordre du site, et donne à chaque domaine sa couleur (une appli inconnue prend celle de sa matière). Le dernier catalogue reçu est gardé dans le navigateur pour les jours de mauvaise connexion.
- `public/js/pont.js` parle à chaque appli dans un cadre invisible (`?pont=1`). L'appli répond grâce à ses fichiers `js/pont-prof.js` (commun) et `js/pont-appli.js` (propre à l'appli).
- Une appli sans ces fichiers propose seulement Leçon et « En classe » : la notion est cochée, il reste à cliquer sur « Commencer » ou « Lancer la séance ».
- Histoire, Géographie, EMC : l'appli envoie l'exercice, ce site l'affiche. Les dix autres : l'appli fait elle-même sa fiche (`fiche.js` l'affiche telle quelle, pour le PDF et le modelage) et sa projection (son cadre passe devant).
- `menu.js` : le menu et le lien · `projection.js` : les écrans · `seyes.js` : le cahier · `stylo.js` : le stylo · `papier.js` : le PDF · `valide.js` : contrôle de tout ce qui arrive des applis.

## Les niveaux
- `public/js/niveaux.js`. Dans un menu ou un lien, une appli s'écrit avec son niveau : `numeration@cm1.04.12`. **Sans niveau, c'est le CM2** : les anciens menus et les anciens liens continuent de marcher.
- « Ma classe » montre les cinq niveaux. Ceux qui n'ont encore aucune appli ouverte sont grisés (« Bientôt ») : un niveau ne prend jamais rien dans un autre. On y active un, deux, trois niveaux ou plus ; le choix est retenu dans le navigateur (`classe`). Un seul niveau : l'écran reste le même qu'avant.
- À plusieurs niveaux, chaque partie a une colonne par niveau, et un rythme : « Ensemble » ou « Chacun son rythme » (`k:l1,m0` dans le lien). Sans choix : ensemble dans un même cycle, chacun son rythme sinon.
- « Ensemble » : pour les évaluations et les entraînements, la matière et le chapitre sont choisis une seule fois, puis chaque niveau reçoit ses propres exercices, pris dans son appli (`choisirEnsemble`). Pour le modelage et les leçons, un même contenu peut servir à toute la classe (`emc@cm2-tous.02`), ou chaque niveau a le sien. Dans `app.js`, ces deux idées sont séparées : `plusieursDe` (en mettre plusieurs) et `chacunLeSien` (même chapitre, contenu de chaque niveau).
- Leçons : autant qu'on veut par niveau et pour toute la classe, à ranger avec ↑ ↓. Un clic ajoute, un deuxième retire ; la même leçon n'est jamais deux fois au même endroit, mais elle peut être à la fois pour toute la classe et pour un niveau. En projection : un écran par leçon, qui garde sa place.
- Un élément d'un niveau retiré de la classe n'est pas effacé : il est signalé dans sa partie.
- Numération CM1 et Numération CM2 sont deux applis séparées : chapitres, exercices, cadres, lignes de Seyès retenues. Seules celles des niveaux utiles (la classe et le menu) sont interrogées.
- **Un PDF par niveau** : un bouton par niveau qui a des évaluations. Le niveau est écrit sur chaque feuille et dans le nom du fichier. Le nombre de lignes de Seyès proposé dépend du niveau (`LETTRES`, lignes.js : lettres par ligne, repères à ajuster).
- **Classe à cheval sur deux sites** (CE2 et CM1, par exemple) : ajouter une ligne dans `sites.js`. Chaque site a son mot de passe, envoyé à lui seul ; si l'un ne répond pas, l'autre marche. Si deux sites publient le même niveau, c'est le premier de la liste qui compte.

## Mettre en ligne : l'adresse du site unique
`public/js/sites.js` contient l'adresse exacte du site unique : `https://ecosysteme-adaptatif-c3.vercel.app/`. ⚠ Le mot de passe part vers cette adresse : n'y mettre qu'un site à vous. Si elle change, la corriger ici (avec le `/` final), puis lancer `npm test`.

## Adresse du portail
Les applis n'obéissent qu'à `https://dans-ma-classe.vercel.app`. Si le site change d'adresse, corriger `ORIGINES` dans `js/pont-prof.js` de **chaque** appli, puis les redéployer.

## Sécurité
- Un seul mot de passe par site (`coffreCommun` dans son catalogue). Il part seulement vers l'adresse exacte de ce site ; il reste en mémoire pour ouvrir les autres applis du même site, jusqu'à la fermeture, l'actualisation ou « Tout verrouiller ». L'appli reste ouverte dans un cadre invisible jusqu'à la fermeture ou l'actualisation de l'onglet.
- Rien de déchiffré n'est écrit : le navigateur garde uniquement le menu (identifiants et tâches écrites), le catalogue public, la liste publique des chapitres et, si elle l'a créé, le trousseau chiffré. Le lien ne contient que des identifiants et les tâches écrites par l'enseignante.
- Le catalogue reçu est contrôlé : adresses relatives et simples seulement, elles ne peuvent pas mener vers un autre site.
- Chaque message est contrôlé : cadre attendu, origine attendue, forme attendue. Le HTML reçu est nettoyé.

## Le trousseau (facultatif)
`trousseau.js` : les mots de passe des sites, chiffrés (AES-256-GCM, clé tirée du mot de passe du trousseau par PBKDF2-SHA256, 600 000 tours) et gardés dans le navigateur. Ouvert, il reste en mémoire jusqu'à la fermeture, l'actualisation ou « Tout verrouiller ». Son mot de passe n'est écrit nulle part et ne se retrouve pas. Un trousseau d'avant le site unique se reprend tel quel : il demande une fois le nouveau mot de passe, et propose de retirer les anciens. « Enregistrer une copie » donne un fichier chiffré, à reprendre sur un autre ordinateur ; ne pas le mettre dans ce dépôt public. Safari peut effacer les données d'un site non visité pendant 7 jours : garder une copie.

## Rester déverrouillé sur un ordinateur (facultatif)
Case « Rester déverrouillé sur cet ordinateur », décochée au départ (`memoire.js`). Les mots de passe connus sont chiffrés (AES-256-GCM) avec une clé tirée au hasard, gardée dans IndexedDB et non extractible ; le bloc est dans `memoire` (localStorage). À l'ouverture de la page, les applis du menu s'ouvrent seules. Ce n'est pas un coffre-fort : toute personne qui utilise la session de cet ordinateur ouvre l'espace enseignant. « Tout verrouiller et oublier » efface la clé et le bloc. Safari peut effacer ces données après 7 jours sans visite : le mot de passe est alors redemandé.

## Test de positionnement
Partie `p` du menu et du lien, juste au-dessus du modelage, projetée avant lui. Mêmes éléments que les entraînements : le QCM est « En classe » ouvert sur l'activité QCM du chapitre (`reglagesQcm`, menu.js : chaque appli ne prend que les réglages qu'elle connaît), puis les exercices du manuel. Rien à changer dans les applis.

## Le cahier du modelage
Quatre papiers (`PAPIERS`, seyes.js) : Seyès, blanc, pointé (5 mm), petits carreaux (5 mm). « + Page » tourne la page ; chaque page garde son papier et ses tracés tant que la projection est ouverte. Une dernière page restée vide disparaît en revenant en arrière.

## Écrire sur le cahier des évaluations
- **Tâches au clavier** (« Dictée bilan ») : dans la partie Évaluations du menu, ou avec ✏️ Écrire pendant la projection. Couleur (au tableau, celle du stylo), « Souligner » (en rouge, comme la date) et « ↵ Sauter une ligne » (une ligne vide avant la tâche, pour la prochaine seulement) ; toucher une tâche, ou ✎ au menu, pour la modifier (`taches.js`, lettres `rsl` après le texte dans le lien). Elles suivent les évaluations dans le cahier, et sont gardées dans le menu et dans le lien (`n:cm2.…`, 12 par niveau, 120 lettres). C'est le seul texte libre du lien : toute personne qui a le lien peut le lire, donc jamais de nom d'élève.
- **Stylo** : bouton ✏️ Écrire (touche E) sur l'écran du cahier. Cinq lignes au moins restent libres. Matin et après-midi ont chacun leur cahier. Les tracés restent en mémoire jusqu'à la fermeture ou l'actualisation de la page : ils ne vont ni dans le navigateur, ni dans le lien.

## Les missions (tâches complexes, en équipe)
- Une sixième partie, facultative, le matin et l'après-midi. Elle n'apparaît que si `catalogue.json` donne l'adresse du module (`missions: "cm2/missions/"`) pour un niveau de la classe ; adresse absente ou douteuse : pas de missions, le reste marche.
- Le module n'est pas une appli : il n'est ni dans `APPLIS` ni dans `MATIERES` (`moduleDe`, catalogue.js). Il s'ouvre avec le mot de passe du site, et répond par `pont-missions.js`.
- Menu : `t: [{ v: 'cm2', i: 'edl-04', n: [1, 2, 3], s: 1 }]`. `v` est le niveau de classe, `n` les niveaux de la mission, `s` la séance. Lien : `t:cm2.edl-04.1-2-3.1`. Facultatif : `g` (toute la classe), `c` (chapitre au choix), `d` (document), `k` (chapitre, affiché avant le mot de passe). Jamais de titre ni de phrase : ils restent en mémoire.
- Écran de choix et carte : `missions.js`. Contrôle de forme : `missionsOk`, valide.js.
- Projection : après les entraînements, un écran par mission. Le cadre du module, déjà déverrouillé, passe devant (`montrerMission`, pont.js ; `mission`, projection.js). Il ajuste lui-même ses textes : pas de A− / A+. Séance et niveaux changés au tableau (message `seance`) sont retrouvés si l'on revient sur l'écran.
- « Missions en cours » : les trois dernières projetées par niveau de classe, dans `missions-cours` (identifiants, séance, document et dates ; `noterCours`, `suiteCours`, `reprendre`, menu.js). Le même jour, on reprend la même séance ; un autre jour, la suivante. La liste est propre à cet ordinateur, et séparée de celle du module Missions.
- Une séance ou des niveaux changés au tableau sont aussi changés dans le menu.
- Plusieurs niveaux de classe : une colonne chacun, et en dessous « Pour toute la classe » (`g: 1`), à piocher dans l'un des niveaux qui ont des missions. Un niveau sans module n'en a pas : rien n'est pris ailleurs à sa place. En projection, trois niveaux de mission dans une colonne de moins de 700 px : le bouton ⤢ devient « Agrandir », en jaune.
- Si la mission de toute la classe et celle d'un niveau viennent du même module, son cadre passe de l'une à l'autre (`onPris`).
- « Feuilles de mission » : une page A4 par niveau de la mission, avec le niveau de classe et « Équipe ». Le module donne la fiche (`feuille`, pont ; `feuilles`, pont.js), nettoyée comme celle d'un exercice ; le portail ajoute l'en-tête et la fait tenir sur une page (`preparerMissions`, papier.js).

## Projeter à plusieurs niveaux
- Un seul niveau : la projection d'avant, inchangée. À plusieurs : un écran par niveau, côte à côte, et une barre où **chaque niveau a ses propres boutons ‹ ›**, même en « Ensemble » (`pistes`, menu.js ; `creerPiste`, projection.js).
- Le niveau encadré en jaune est celui qui reçoit le clavier et les boutons A−, A+, ✏️. Un clic sur le nom d'un niveau l'ouvre en plein écran ; ▥ remet tout côte à côte.
- « Tous » : le modelage ou les leçons communs à toute la classe, toujours en plein écran.
- À trois niveaux ou plus, les cahiers des évaluations sont côte à côte ; le reste s'ouvre en plein écran, niveau par niveau. Aucune limite à deux niveaux.
- Écrire sur un cahier l'ouvre en plein écran ; remis côte à côte, il est réduit en entier pour que les tracés restent à leur place.

## Raccourcis pendant la projection
← → écran · S sommaire · F plein écran · Échap menu · Espace question suivante · A toutes · C correction · Z agrandir · E écrire sur le cahier.
Après un clic dans une appli (Leçon, En classe), c'est elle qui reçoit le clavier : utiliser les boutons ‹ › du bas.

## « En classe » : les réglages
Le bouton « En classe : choisir l'activité, les niveaux… » ouvre l'écran de réglages de l'appli elle-même. Les choix (activité, niveaux, durée, nombre d'écrans…) sont gardés dans le menu et dans le lien, jamais de contenu. ⚙ dans la liste les modifie ; ⚙ Réglages pendant la projection change la séance sans toucher au menu.

## Matin et après-midi
Deux menus indépendants (`jour.matin`, `jour.aprem`), avec les mêmes possibilités. Le lien contient les demi-journées remplies : `#m=…`, `#a=…` ou `#m=…&a=…`. Les anciens liens `#m=…` et l'ancien menu enregistré deviennent ceux du matin.

## Codes des chapitres de Compréhension
Depuis décembre 2026 : 0 à 7, comme le manuel, au lieu de 01 à 08. `codeActuel` (menu.js) convertit les anciens menus, liens et réglages « En classe », pour cette appli seulement.

## PDF des évaluations
Les marges sont dans la page (`.ppage`), avec `@page { margin: 0 }` : le navigateur n'a pas la place d'écrire son titre, son adresse et sa date. Case « espace Seyès » : carreaux de 8 mm. Pas de limite au nombre d'évaluations, de leçons ni d'entraînements (un seul modelage par niveau et par demi-journée) ; au tableau, le cahier passe à un écran de plus toutes les 7 évaluations (`PAR_CAHIER`, menu.js). Les exercices vont à plusieurs par feuille dès que possible : grandes figures et texte des fiches un peu réduits, ordre changé seulement si cela économise une feuille (`repartir`). `lignes.js` propose un nombre de lignes d'après la consigne et les questions ; l'enseignante l'ajuste (− et +) avant d'imprimer, et ses choix sont retenus dans le navigateur. S'il n'y a pas la place, une page de Seyès suit l'exercice. Avec le Seyès, « dans ton cahier » et « sur ton cahier » sont retirés des consignes imprimées (`sansCahier`).
La feuille fait 210 mm de large (Safari agrandit les pages plus étroites) et 283 mm de haut au plus (marge de sécurité contre les feuilles blanches). Safari n'imprime pas les textes en colonnes : `sansColonnes` (fiche.js) en fait des grilles. Les documents côte à côte ont la même hauteur et grandissent quand la page a de la place.

## Tests
`npm test` : règles et sécurité, sans navigateur.
Dans un navigateur (Python et Playwright), avec un site d'essai fabriqué dans une **copie** de l'atelier (`npm run essai`), jamais le vrai :
1. `node tests/exercices-essai.mjs <copie>/essai/cycle3` : met des exercices inventés en Histoire CM2.
2. `MDP='mot de passe de test' node <copie>/essai/cycle3/outils/chiffrer.mjs`
3. `ESSAI=<copie>/essai/cycle3 python3 tests/e2e.py` : le parcours complet. De même : `treize.py` (les 13 applis), `reglages.py` (« En classe »), `trousseau.py` (mot de passe unique, ancien trousseau), `catalogue.py` (nouvelle appli, site hors ligne, catalogue douteux), `niveaux.py` (faux CM1 : `npm run nouveau -- numeration cm1`, puis geometrie, edl et histoire, avant `npm run essai`), `composition.py` (menu à deux et trois niveaux, mêmes faux CM1), `ecriture.py` (écrire sur le cahier), `projection.py` (projeter à deux et trois niveaux), `niveaux_pdf.py` (un PDF par niveau, classe à cheval sur deux sites), `missions.py`, `missions_projection.py`, `missions_reprise.py`, `missions_niveaux.py` et `missions_papier.py` (il faut un site d'essai avec le module Missions).

Sans l'atelier : `python3 tests/faux-site.py <dossier>` fabrique un faux site, qui suffit à `projection.py`, `ecriture.py`, `composition.py`, `niveaux.py`, `trousseau.py`, `catalogue.py`, `positionnement.py` `lecons.py` et `niveaux_pdf.py` (`ESSAI=<dossier>`). Il ne remplace pas un passage avec les vraies applis.

En petit écran (1280 × 720), « En classe » déborde parfois de quelques pixels en Histoire et en Calcul mental : cela vient des applis, selon la question tirée.

## Déploiement
GitHub → Vercel : aucune compilation, dossier de sortie `public` (déjà dans `vercel.json`).

## Lisibilité
Pendant la projection, le texte prend la plus grande taille qui tient à l'écran. Un exercice trop long est partagé en parties (▲ ▼) au lieu d'être rétréci. La leçon est agrandie ; A− et A+ règlent la taille.
