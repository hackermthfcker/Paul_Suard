# Jeu Skillz Vie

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
