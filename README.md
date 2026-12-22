# GuitareCourse

Application de bureau Windows (Electron + Vite + React + TypeScript) pour suivre ses cours de guitare
en vidéo : progression, favoris, repères, notes, tablatures et backing tracks.

## Installer et lancer

Lancer **`GuitareCourse-Setup-<version>.exe`** (produit par `npm.cmd run electron:build`, dans
`release/`). L'installation se fait en un clic, sans droits d'administrateur, dans
`%LOCALAPPDATA%\Programs\GuitareCourse`, avec un raccourci sur le bureau et dans le menu Démarrer.
Rien d'autre n'est à installer (ni Node.js, ni navigateur).

Au premier lancement, l'application demande le dossier du cours et le retient. L'installeur n'est pas
signé : Windows SmartScreen peut afficher un avertissement la première fois (« Informations
complémentaires » → « Exécuter quand même »).

Désinstaller : Paramètres Windows → Applications. Vos données sont conservées.

## Ajouter une méthode de cours

Chaque sous-dossier du dossier du cours est une méthode. Pour en ajouter une, déposer son dossier
dedans (vidéos `.mp4`, backing tracks `.wav`, tablatures `.pdf` / `.gp` / `.gpx`) puis revenir dans l'application :
elle relit le dossier. Un dossier que Windows interdit de lire est ignoré.
Une vidéo dont on renomme ou déplace le dossier (ou le fichier) garde sa progression, ses favoris, ses
repères et ses notes : l'application la reconnaît à sa taille, retenue dans `data\sizes.json`. Au
moindre doute (deux vidéos de même taille), elle ne devine rien.

## Vos données

Elles sont dans `%APPDATA%\GuitareCourse` :

| Fichier | Contenu |
| --- | --- |
| `data\progress.json` | position, état « terminée » et jours de pratique de chaque vidéo |
| `data\favorites.json` | leçons favorites |
| `data\annotations.json` | repères et notes de chaque leçon |
| `data\sizes.json` | taille de chaque vidéo, pour la reconnaître si elle change de place |
| `data\chords.json` | outil Accords : suites d'accords enregistrées |
| `data\trainer.json` | exercice du manche : notes ratées, historique des séances |
| `data\tones.json` | outil Sons : réglages d'ampli et pédales enregistrés |
| `data\routines.json` | outil Routines : routines d'entraînement enregistrées |
| `data\routine-runs.json` | routines menées jusqu'au bout, pour le parcours de l'accueil |
| `data\freezes.json` | pauses de la série de jours de pratique |
| `data\sauvegardes\` | copies des sept derniers jours, faites à l'ouverture (Profil → « Sauvegardes ») |
| `settings.json` | dossiers du cours et des tablatures, thème, port, position et taille de la fenêtre |

Ces copies restent sur le même disque : si vos données comptent pour vous, copiez aussi ce dossier ailleurs. Pour choisir un autre dossier
de cours : Profil, « Changer le dossier du cours ».

En développement (`npm.cmd run dev` et `electron:dev`), les données restent dans le dossier `data/`
du projet (ignoré par Git).

## Charte visuelle

Une interface à plat, noire et blanche, où une seule couleur vive parle à la fois :

- **Couleur** : un noir neutre, des filets fins, du blanc, et une seule couleur vive, Fiesta Red, celle
  du médiator du logo, partout dans l'application : la pastille numérotée de la leçon, la leçon en
  cours dans l'index, le bouton de lecture, les cordes déjà jouées. Seul l'exercice du manche y ajoute
  du vert et de l'ambre, pour juste et faux.
- **Thème clair** : Profil → « Passer au thème clair » passe du noir au papier (choix mémorisé). Les
  couleurs y sont plus profondes pour rester lisibles ; seule l'image garde son fond noir (et le pédalier en plein écran).
- **Fond d'écran** : Profil → « Fond d'écran de l'accueil » pose une image derrière l'application (mémorisée
  dans la fenêtre). Les panneaux deviennent alors du verre dépoli ; les fenêtres et les menus gardent leur fond plein.
- **Fenêtre** : pas de barre de titre ; trois boutons discrets en haut à droite, et la fenêtre se déplace par
  la barre de navigation.
- **Formes** : ni dégradé décoratif, ni ombre. Les commandes (boutons, touches, champs) sont des
  pastilles arrondies, comme la touche « Échap » des fenêtres ; les fenêtres et les cartes ont des coins
  arrondis ; ce que l'on touche pour jouer (lecture, curseurs) est rond. Les listes et le plan restent
  en filets droits.
- **Navigation** : une barre à gauche sur toutes les pages : Accueil, Cours, Routines, Tablatures, puis
  tout en bas la recherche, la roue des outils (métronome, manche, accords, sons, quintes) et le profil (parcours
  et options). Les outils et la recherche sortent de leur bouton en se redressant, sur un voile de verre
  dépoli qui laisse la barre nette et cliquable.
- **Mascotte** : sur l'accueil, un médiator évolue avec les jours de pratique d'affilée (1, 3, 7, 14, 30,
  60 puis 100). Comptent une leçon regardée ou terminée, une séance du manche et une routine menée au
  bout ; un jour manqué et il se rendort. Pour des vacances, « Geler la série » la met en pause : il se fige
  dans un glaçon et les jours sans jouer ne la cassent pas (sans compter non plus). Formes et seuils : `src/streak.ts`, dessin : `src/ui/MascotArt.tsx`,
  animation de chaque forme : `src/styles/mascot-motion.css`. Son cadre est une scène (allumée si l'on a joué
  dans la journée) au-dessus d'un manche où chaque case est un niveau : `src/styles/mascot.css`.
- **Ouverture** : le médiator du logo tombe sur six cordes, rebondit, devient la mascotte à sa forme du
  moment et fait sonner l'accord qui pose la marque ; un clic ou une touche l'abrège. Chronologie en tête de
  `src/styles/intro.css`.
- **Tablature** : la barre de lecture est une portée à six cordes, qui vibrent quand on les pince
  pour se déplacer ; la boucle tient entre deux signes de reprise, les repères sont numérotés dans un
  cadre comme sur une partition, un backing track fourni à plusieurs tempos s'écrit comme une
  indication de tempo.
- **Typographie** : une seule famille, la DIN livrée avec Windows (Bahnschrift), dans toutes ses
  largeurs et graisses, avec des chiffres de largeur fixe pour les temps.
- **Disposition** : dans les cours, l'index à gauche, la vidéo et ses commandes au centre, le pupitre (repères,
  notes, tablatures, backing tracks) à droite dès que la fenêtre est assez large : tout tient à
  l'écran sans faire défiler. Pendant la lecture, ce qui n'est pas la vidéo s'efface.

Pour changer une couleur ou une police : `src/styles/tokens.css`.

Le lecteur vidéo est fait sur mesure (`src/ui/Stage.tsx`, `Pedal.tsx`, `Staff.tsx`) : les commandes
du navigateur ne sont pas utilisées. Les partitions Guitar Pro sont dessinées et jouées par alphaTab
(`src/ui/ScoreView.tsx`) ; son plugin Vite fournit ses polices et sa banque de sons (`/font`, `/soundfont`).

## Commandes de développement

```bash
npm.cmd install      # installer les dépendances
npm.cmd run dev      # serveur de développement (port 5174)
npm.cmd run build    # vérification des types + construction
npm.cmd run lint     # oxlint
npm.cmd test         # tests (Vitest)

npm.cmd run electron:dev     # Vite + fenêtre Electron (rechargement à chaud)
npm.cmd run electron:build   # installeur Windows dans release/ (ne publie rien)
npm.cmd run release         # idem, puis publie dans une Release GitHub (mises à jour)
npm.cmd run electron:icon    # refait electron/icon.ico à partir de public/favicon.svg
```

Variables d'environnement utiles : `COURSES_DIR` (dossier des méthodes ; par défaut `S:\Cours guitare`
en développement, le dossier choisi dans l'application installée), `TABS_DIR` (dossier des tablatures).
En développement seulement : `DATA_DIR` (dossier des données, par défaut `data/` du projet ; les noms
des fichiers sont ceux du tableau « Vos données »).

## Application de bureau

- `electron/main.ts` lance le même service que le serveur de développement (`courseHandler`,
  `server/courseServer.ts`) sur `127.0.0.1`, toujours le même port, jamais exposé au réseau, et y charge
  l'application construite. `electron/preload.ts` n'expose rien de Node à la page.
- `scripts/electron.mjs` compile ces deux fichiers en un seul `main.cjs` (dépendances comprises :
  l'application empaquetée n'a pas de `node_modules`) dans `build/electron/`, y copie `dist/`, puis
  appelle electron-builder. Sa configuration est dans `package.json`, clé `build`.
- Pour essayer l'application installée sans toucher à ses vraies données :
  `GuitareCourse.exe --user-data-dir=<dossier vide>`.

### Mises à jour automatiques

L'application installée cherche une version plus récente à chaque démarrage, dans les *Releases*
GitHub du dépôt indiqué dans `package.json` (`build.publish`, aujourd'hui
`Dinnis-DeMatos/GuitareCourse`). Une petite fenêtre montre le téléchargement, puis
l'application s'installe et se relance. « Plus tard » ouvre l'application sans attendre : la mise à jour se
fera au démarrage suivant. Hors ligne ou sans version publiée, elle démarre normalement.

Le dépôt doit être **public** : un dépôt privé demanderait un jeton d'accès embarqué dans l'application.

Publier une version : augmenter `version` dans `package.json`, committer et pousser, puis

```bash
npm.cmd run release   # construit l'installeur et le publie dans une Release GitHub (jeton : `gh auth token`)
```

### Ce que l'application remplace

Les anciens lanceurs ont été retirés (ils restent dans l'historique Git, branche `refonte-interface`) :

| Retiré | Ce que c'était | Remplacé par |
| --- | --- | --- |
| `Lancer GuitareCourse.cmd` | serveur de développement + onglet du navigateur | l'application installée ; `npm.cmd run dev` pour développer |
| `scripts/build-exe.mjs`, `server/standalone.ts` (`npm run build:exe`) | `GuitareCourse.exe` autonome ouvrant une fenêtre Edge/Chrome | `npm.cmd run electron:build` |

Un ancien `GuitareCourse.exe` à la racine du projet peut être supprimé.

Version de Node : voir `.node-version`.
