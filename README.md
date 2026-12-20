# SkilLife

Mini-jeu RPG de la vraie vie pour deux joueurs (Pell et Sayce).

## Étape 0 : test technique

`etape-0/index.html` est la mini-page de test, publiée comme artefact Claude
(« Test page partagée »). Elle vérifie, sans le jeu :

| Besoin | Capacité de l'artefact | Ce que montre la page |
|---|---|---|
| Données communes | `db` (collection `tests`, une entrée par appui) | Compteur Pell / Sayce et dernières entrées, en direct |
| Savoir qui joue | `user` (scope `profile`) + doc `comptes/<id>` | Nom du compte connecté, lien compte → joueur, sélecteur Pell / Sayce |
| Questions de quiz | `sample` avec `webSearch` | Une question à 4 choix et ses sources |
| Export JSON | `downloads` (+ bouton Copier en secours) | Fichier `skillz-test-AAAA-MM-JJ.json` |
| Garder les données | doc témoin `meta/persistance` écrit en v1 | « donnée écrite en v1, toujours lue en v2 » |

Capacités déclarées : `{"db":{}, "user":{"scopes":["profile"]}, "sample":{"webSearch":true}, "downloads":true}`.
Règles de la base : celles par défaut (Contributeur et Éditeur écrivent, Lecteur et Commentateur lisent seulement).

Constante `VERSION` en haut du script : à incrémenter à chaque nouvelle version publiée.

## Étape 2 : squelette du jeu

`jeu/index.html` est la page du jeu, artefact Claude « SkilLife »
(slug `0d421ec4-3b6a-4d58-b4c3-7b7c2e218efc`). Un seul fichier, en quatre blocs :

1. **Règles** (`<script id="regles">`) : barèmes, courbe `10 × n × (n − 1)`, niveau 200 max, bonus livre terminé,
   bilan par joueur, semaine de Paris. Fonctions pures, testées par `node tests/regles.test.js`.
2. **Données** : collection `activites` (une entrée par activité), doc `comptes/<id>` = joueur lié au compte.
   L'XP n'est jamais stockée : tout est recalculé depuis les activités.
3. **Affichage** : onglets Noter, Fiches, Historique (modifier / supprimer, export JSON).
4. **Thème** (`<script id="theme">`) : noms, couleurs, icônes, personnage cartoon (corps, tête, 20 pièces, accessoires par skill), plaques de nom (10 ornements, 8 polices, 6 couleurs). Changer d'univers ne touche que ce bloc.

Équipement : 11 cases (`REGLES.CASES`), 23 pièces (`REGLES.EQUIPEMENTS`) : 3 au niveau 1 puis une tous les 10 niveaux. Choix dans `profils/<Joueur>.equipement` (case → id, `null` = case vidée exprès ; case absente = meilleure pièce débloquée). Dessins dans `THEME.objets`, perso de trois quarts par calques (`THEME.calques`).

Cosmétiques : niveaux requis dans `REGLES.DEBLOCAGES`, choix de chaque joueur dans `profils/<Joueur>` ({ornement, police, plaque} = index du thème).

Capacités : `{"db":{}, "user":{}, "downloads":true, "assets":{}}`, règles de base par défaut.
Pas de contestation (décision de Pell) : chacun ne modifie ou supprime que ses activités
(joueur lié au compte, ou saisies faites depuis ce compte). Le champ `etat` reste à `"active"`.

Constante `VERSION` dans le bloc Données : à incrémenter à chaque version publiée.

Images importées (jeu-v7) : bouton « Mes images » sur la fiche. Collection `visuels/<clé>` = `{asset}`,
clés `perso_<Joueur>` (remplace le dessin), `icone_<objet>` (case et liste), `calque_<objet>` (posé sur le perso quand la pièce est portée).
Placement des icônes sur le perso (jeu-v9) : `visuels/place_<case>_<objet>` = {x, y, t, r, m} (centre en %, taille en % de la largeur, rotation, miroir). Position de départ par case dans `POSE_DEFAUT`.

## Étape 3 : duel éclair (jeu-v10)

Onglet **Duel** de `jeu/index.html`. Règles pures dans le bloc `regles` (`REGLES.DUEL`, `DEFIS`, `choisirQuestions`, `jokers`,
`recordAvant`, `scorePhysique`, `vetos`, `questionValide`…), testées par `node tests/duel.test.js`. Textes (enjeux, défis, mots
du dessin deviné, sujets envoyés au générateur) dans `THEME.duel`.

Déroulé : enjeu → skill tiré parmi ceux pratiqués par les deux → chacun joue à son tour (score caché « ? ») → révélation.
- Savoir : 5 QCM de 30 s ; 3 sur ses activités récentes (30 j) + 2 générales si le skill a été noté cette semaine, sinon 5 générales ;
  difficulté selon son niveau ; jamais les questions personnelles de l'autre ; questions déjà vues en dernier. Joker 50/50 :
  1 par tranche de 25 % d'avance de niveau sur le skill, plafond 5. « Question foireuse » : retirée (`retiree:true`) et remplacée ;
  sans rechange, elle est annulée et le score ramené sur 5. Égalité : question d'estimation, le plus proche gagne, sinon pile ou face.
- Physique (Sportif, Marcheur, Artiste) : défi tiré dans `DEFIS`, avec variante (record séparé `id~variante`). Score = résultat ÷ record
  (meilleur des 30 jours précédents ; premier essai = record), plafonné à 1,2, + 0,02 par joker d'avance (le favori reste vers 72 %).
- 3 défaites de suite : un veto (collection `vetos`).

Collections : `questions` (une par question : type qcm/estimation, question, choix, bonne, reponse, skill, difficulte, origine
{joueur, activite, note, date} ou null, source {titre, url}, retiree), `duels` (un par duel, scores, questions posées, résultat et
record des défis), `vetos`. Banque de départ : `jeu/banque-depart.json` (73 questions sourcées, écrites dans `questions/depart_NN`).
Bouton « Nouvelles questions » : capacité `sample` avec `webSearch`, consomme les limites de la personne qui clique ;
seules les questions avec une source https et complètes sont gardées, titres ambigus signalés. Aucun nom de joueur n'est envoyé.

Capacités : `{"db":{}, "user":{}, "downloads":true, "assets":{}, "sample":{"webSearch":true}}`.
