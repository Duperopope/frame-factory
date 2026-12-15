# FRAME Factory — prototype d’interface

[Démonstration publique](https://duperopope.github.io/frame-factory/) · [Code source](https://github.com/Duperopope/frame-factory)

Ce projet explore une interface de catalogue et de préparation de builds. Le catalogue est chargé depuis WarframeStat. Les paramètres et l’apparence peuvent être modifiés, et les paramètres exportés en JSON.

Le parcours principal est une démonstration de trois secondes avec progression simulée et arrêt possible. Il ne calcule aucun DPS, score de qualité ou build optimal. Le moteur expérimental dans `js/optimization-engine.js` n’est pas raccordé à ce parcours et ses calculs ne sont pas validés. Le classement partagé, les workers et le constructeur complet restent inachevés. Aucun résultat n’est soumis par le parcours de démonstration.

## Utiliser le prototype

Choisir un type de contenu, un niveau et une faction. « Lancer la démonstration » permet de voir la progression et de l’arrêter. « Exporter les paramètres » télécharge les choix en JSON, avec `calculatedResults: false`. Le bouton « Importer un fichier JSON » permet de reprendre ces choix. Un fichier invalide ou supérieur à 64 Kio est refusé avant modification des paramètres.

Le Codex dépend de l’API externe. L’état affiché distingue chargement, réponse valide, cache et indisponibilité. Une requête de catalogue expire après 15 secondes. La démonstration et l’export des paramètres restent utilisables lorsque cette API échoue.

Les onglets sont accessibles au clavier avec les flèches, Début et Fin. Les contrôles de langue et de thème sont dans l’en-tête et les paramètres. Les nouveaux libellés de démonstration sont disponibles en français et anglais. Les autres langues utilisent l’anglais pour ces libellés, en complément de leurs traductions existantes.

## Lancer localement

Utiliser Node.js 22 et Python 3.12. La commande Python doit être accessible sous le nom `python`.

```sh
npm ci
npm run build
npm start
```

Ouvrir http://127.0.0.1:8000. La construction récupère les feuilles de style et les polices existantes depuis npm et vérifie leur empreinte SHA-512. Elle génère le dossier `dist/`, réservé aux fichiers de sortie. Les tests et le serveur utilisent ce même dossier. Après modification des sources, relancer la construction.

Pour héberger la démonstration, copier le contenu de `dist/` sur un hébergement HTTP ou HTTPS en conservant les sous-dossiers. Les styles et les polices sont inclus. Seul le catalogue a besoin du service externe. JavaScript est nécessaire. Le site ne contient ni gestion de compte, ni données d’utilisateurs, ni fichiers d’archives du dépôt.

## Vérifier la démonstration

```sh
npx playwright install chromium
npm test
```

Les tests démarrent un serveur local sur un port libre et interceptent toutes les requêtes externes. Le catalogue est fictif, les écritures réseau sont bloquées et vérifiées absentes. Le parcours couvre démarrage, arrêt, fin de démonstration, export et reprise JSON, refus d’un fichier invalide, recherche, panne API, changement de langue, navigation clavier et accessibilité à 320, 375 et 1440 pixels. Les contrastes sont contrôlés avec Axe dans les thèmes clair et sombre. Pour conserver des captures, fournir `SCREENSHOT_DIR` avec un chemin hors du dépôt.

Ces contrôles ne valident ni les performances en jeu, ni les calculs du moteur expérimental, ni la disponibilité de WarframeStat. Les styles et les icônes sont servis en local pendant les tests.

## Organisation du code

- `index.html` et `css/main.css` portent la page et ses styles.
- `js/main.js`, `js/ui.js` et `js/translations.js` gèrent le démarrage, la navigation et la langue.
- `js/api.js` charge le catalogue et gère son état.
- `js/optimization.js` pilote la démonstration et l’export des paramètres.
- `js/optimization-engine.js` contient le moteur expérimental distinct.
- `locales/` contient les traductions.
- `tests/browser.cjs` contient les contrôles du parcours.

La construction exclut les modules historiques de classement, de persistance, de calcul et de construction de builds. Les données et modules de connexion associés restent hors du site.

## Licence

Le code est distribué sous licence MIT, décrite dans [LICENSE](LICENSE). Les licences de Tailwind CSS et Font Awesome Free sont incluses dans `dist/vendor/`. Ce projet indépendant n’est pas affilié à Digital Extremes.

### Essai guidé

[Ouvrir l’essai](https://duperopope.github.io/frame-factory/#demo) ou utiliser **Essai guidé**. Choisir une faction actualise immédiatement l’aperçu d’un fichier d’exemple. Le téléchargement utilise le même export validé que le configurateur. Fermer avec Échap ou le bouton Fermer conserve le scénario en cours. L’essai peut être rejoué sans compte. Les explications sont disponibles en français et anglais, avec repli anglais pour les autres langues.
