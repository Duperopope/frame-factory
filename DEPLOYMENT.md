# Déployer FRAME Factory 0.1.7

## À partir de l’archive statique

Téléchargez le ZIP de la [dernière version](https://github.com/Duperopope/frame-factory/releases/latest) et le fichier SHA256SUMS dans un même dossier. Vérifiez le ZIP avec `sha256sum --check SHA256SUMS`. Extrayez son contenu et servez le dossier contenant `index.html`. Les chemins sont relatifs. Conservez les fichiers de licence, les polices et les traductions.

Pour essayer localement, exécutez la commande suivante dans le dossier extrait.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Ouvrez http://127.0.0.1:8000. Sélectionnez une langue, exportez vos réglages puis réimportez le fichier. Le catalogue peut être indisponible si le navigateur ne peut pas joindre WarframeStat. La configuration et la démonstration restent utilisables. Aucune connexion à un compte n’est nécessaire.

## À partir des sources

Utilisez Python 3.12 et Node.js 22. L’installation et la construction nécessitent une connexion à npm.

```sh
npm ci
npm audit
npm run build
npx playwright install chromium
npm test
npm start
```

La commande de construction régénère `dist/`. Réservez ce dossier aux fichiers produits. Seul son contenu doit être mis en ligne. Les archives, outils, données locales, tests et modules expérimentaux sont exclus de la publication.

## GitHub Pages

Le workflow de la branche principale construit et teste la démo avant de publier le contenu de `dist/`. Les demandes de fusion ne peuvent que vérifier la construction. Après publication, vérifiez que le scénario, le Codex et les paramètres sont accessibles au clavier, que le téléchargement et la reprise fonctionnent et que les styles sont servis depuis le site.
