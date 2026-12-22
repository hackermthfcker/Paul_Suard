#!/bin/zsh -il
# Double-clic : installe les outils, connecte Cloudflare si besoin, puis met SkilLife en ligne.
cd "${0:A:h}" || exit 1
fin() { echo; echo "$1"; echo; read -k 1 "?Appuie sur une touche pour fermer."; exit; }
command -v npm >/dev/null || fin "Node.js est introuvable. Installe-le depuis https://nodejs.org puis relance."
echo "1/3  Installation des outils..."
npm install --no-fund --no-audit || fin "L'installation a échoué. Copie le texte ci-dessus dans Claude."
echo; echo "2/3  Connexion à Cloudflare..."
if npx wrangler whoami 2>&1 | grep -qi "not authenticated"; then
  echo "Ton navigateur va s'ouvrir : clique sur Autoriser (Allow), puis reviens ici."
  npx wrangler login || fin "La connexion a échoué. Copie le texte ci-dessus dans Claude."
fi
echo; echo "3/3  Mise en ligne..."
npx wrangler deploy || fin "La mise en ligne a échoué. Copie le texte ci-dessus dans Claude."
fin "C'est en ligne ! L'adresse du jeu est la ligne https://skillife... juste au-dessus. Ouvre-la tout de suite pour créer la partie."
