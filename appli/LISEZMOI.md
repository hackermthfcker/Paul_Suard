# SkilLife

Appli à deux pour iPhone : elle s'installe depuis Safari, s'ouvre en plein écran, marche hors ligne et se synchronise entre les deux téléphones.

## Mettre en ligne (une seule fois, sur ordinateur)

1. Installe Node.js (version 22 ou plus) : https://nodejs.org
2. Crée un compte gratuit : https://dash.cloudflare.com/sign-up
3. Décompresse le dossier, ouvre un terminal dedans et lance :

   ```
   npm install
   npx wrangler login
   npm run deploy
   ```

   Au premier déploiement, Cloudflare demande de choisir un nom de sous-domaine. À la fin, il affiche l'adresse du jeu : `https://skillife.<ton-nom>.workers.dev`.

4. **Ouvre l'adresse tout de suite et crée la partie.** Le premier visiteur choisit le code, donc n'attends pas.

Sur Mac, un double-clic sur `Mettre en ligne.command` fait toute l’étape 3.

## Installer sur chaque iPhone

1. Ouvre l'adresse dans Safari, touche Partager, puis « Sur l'écran d'accueil ».
2. Ouvre l'appli **depuis son icône**, entre le code, puis dis à qui est le téléphone.

Safari et l'appli installée ne partagent pas leur mémoire : le code entré dans Safari est à refaire dans l'appli.

## Essayer sur l'ordinateur

`npm install`, puis `npm run dev`, puis http://localhost:8787. Cette partie d'essai reste sur l'ordinateur.

## Modifier le jeu

| Fichier | Contenu |
|---|---|
| `public/regles.js` | XP, niveaux, duels, provocations, boss (fonctions pures) |
| `public/theme.js` | Noms, couleurs, textes, dessins, boss |
| `public/app.js` | Écrans |
| `public/donnees.js` | Copie locale, hors ligne, synchro |
| `src/worker.js` | Serveur et base |
| `src/depart.json` | Questions de départ et historique repris de la première version |

`npm test` vérifie les règles. `npm run deploy` publie : les données en ligne sont conservées, et chaque téléphone prend la nouvelle version à l'ouverture suivante, parfois à la deuxième.

## Règles ajoutées dans cette version

- **Provocation** : 48 h, 300 XP pour chaque joueur qui a noté au moins une activité, trophée au gagnant. Une seule ouverte à la fois, un même skill une fois par semaine, 48 h pour répondre.
- **Boss** : PV = moyenne de vos XP communes sur les 4 semaines précédentes, 3 000 au minimum, 5 000 la première semaine. Les semaines en pause ne comptent pas, et l'XP des provocations ne lui fait pas de dégâts.

## Bon à savoir

- Code oublié : impossible à relire. Un téléphone déjà connecté le reste ; sauvegarde les données depuis le Journal.
- Dix mauvais codes bloquent l'entrée 15 minutes.
- Les images importées ont une adresse impossible à deviner, mais lisible par qui la possède.
- Pas de notifications.
