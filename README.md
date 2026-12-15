# FRAME Factory — prototype d’interface

[Démonstration publique](https://duperopope.github.io/frame-factory/) · [Code source](https://github.com/Duperopope/frame-factory)

Ce projet explore une interface de catalogue et de préparation de builds. Le catalogue est chargé depuis WarframeStat. Les paramètres et l’apparence peuvent être modifiés, et les paramètres exportés en JSON.

Le parcours principal est une démonstration de trois secondes avec progression simulée et arrêt possible. Il ne calcule aucun DPS, score de qualité ou build optimal. Le moteur expérimental dans `js/optimization-engine.js` n’est pas raccordé à ce parcours et ses calculs ne sont pas validés. Le classement partagé, les workers et le constructeur complet restent inachevés. Aucun résultat n’est soumis par le parcours de démonstration.

## Utiliser le prototype

Choisir un type de contenu, un niveau et une faction. « Lancer la démonstration » permet de voir la progression et de l’arrêter. « Exporter les paramètres » télécharge les choix en JSON, avec `calculatedResults: false`.

Le Codex dépend de l’API externe. L’état affiché distingue chargement, réponse valide, cache et indisponibilité. Une requête de catalogue expire après 15 secondes. La démonstration et l’export des paramètres restent utilisables lorsque cette API échoue.

Les onglets sont accessibles au clavier avec les flèches, Début et Fin. Les contrôles de langue et de thème sont dans l’en-tête et les paramètres. Les nouveaux libellés de démonstration sont disponibles en français et anglais. Les autres langues utilisent l’anglais pour ces libellés, en complément de leurs traductions existantes.

## Lancer localement

Avec Node.js 20 ou plus récent.

```sh
npm ci
npm start
```

L’adresse locale est affichée par le serveur. Le site est statique et ne demande aucune compilation.

## Vérifier la démonstration

```sh
npx playwright install chromium
npm test
```

Les tests démarrent un serveur local sur un port libre et interceptent toutes les requêtes externes. Le catalogue est fictif, les écritures réseau sont bloquées et vérifiées absentes. Le parcours couvre démarrage, arrêt, fin de démonstration, export JSON, panne API, changement de langue, navigation clavier et accessibilité à 375 et 1440 pixels. Les contrastes sont contrôlés avec Axe dans les thèmes clair et sombre. Pour conserver des captures, fournir `SCREENSHOT_DIR` avec un chemin hors du dépôt.

Ces contrôles ne valident ni les performances en jeu, ni les calculs du moteur expérimental, ni la disponibilité de WarframeStat. Les styles et icônes externes sont facultatifs pour le parcours testé.

## Organisation du code

- `index.html` et `css/main.css` portent la page et ses styles.
- `js/main.js`, `js/ui.js` et `js/translations.js` gèrent le démarrage, la navigation et la langue.
- `js/api.js` charge le catalogue et gère son état.
- `js/optimization.js` pilote la démonstration et l’export des paramètres.
- `js/optimization-engine.js` contient le moteur expérimental distinct.
- `locales/` contient les traductions.
- `tests/browser.cjs` contient les contrôles du parcours.

Les modules historiques de classement, de persistance et de construction ne constituent pas une preuve de fonctionnement d’un service partagé. La connexion Supabase n’est pas chargée par la démonstration publique.

## Licence

Le code est distribué sous licence MIT, décrite dans [LICENSE](LICENSE). Ce projet indépendant n’est pas affilié à Digital Extremes.
