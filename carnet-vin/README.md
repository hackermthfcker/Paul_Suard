# Carnet de sommelier

Code du carnet de vin (projet « Vins - Sommellerie - Ma Cave »). Distinct du jeu Skillz Vie à la racine du dépôt.

## Étape 0 : test technique

`etape-0/index.html` : mini-page de test, artefact « Carnet de vin – test technique »
(https://claude.ai/artifact/1He8VbZCfAjerFpT9Q1u2U). Aucune donnée du carnet.

Capacités déclarées : `{"db":{}, "assets":{}, "downloads":true}`. Règles de base par défaut.

| Test | Comment | Documents |
|---|---|---|
| 1. Saisie | textarea → `test/saisie` (texte, date, versionPage) | `test/saisie` |
| 2. Photo | input file → canvas 1200 px + 300 px JPEG → `assets.upload` → ids | `test/photo` |
| 3. Depuis le projet | Claude écrit avec `db_write` | `test/depuis-projet` |
| 4. YouTube | cloud bloqué (« Sign in to confirm you're not a bot ») ; transcription lue via le navigateur intégré de l'ordinateur de Paul (panneau « Transcription ») | statique dans la page |
| 5. Open Food Facts | appel depuis la tâche (`/api/v2/product/<code>.json`), image intégrée en data: | statique dans la page |
| 6. Export | `downloads.save` + bouton Copier en secours | — |

Constante `VERSION` en haut du script : à incrémenter à chaque nouvelle version, pour prouver que la saisie survit.
