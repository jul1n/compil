# compil

Webapp personnelle pour rechercher une enseigne et comparer les avantages de The Corner (BoursoBank), Fortuneo, MAAF Privilèges et Avantages IEG.

## Utilisation locale

Site statique, sans dépendance de compilation. Depuis la racine du dépôt :

```sh
python -m http.server 4178 --directory dist
```

Ouvrir http://localhost:4178. Node.js est nécessaire pour les vérifications :

```sh
npm test
```

## Fonctions

- Recherche par enseigne, regroupement des plateformes et taux distincts.
- Filtres de catégories en icônes, détails des offres et liens vers les sources.
- Favoris et offres personnelles conservés dans le navigateur, import/export JSON.
- Chargement par lots de 60 enseignes et logos conservés localement.

## Données

Relevés ponctuels des 7 et 8 décembre 2026 ; pas de synchronisation automatique. Les dates, restrictions et types de remise doivent être confirmés auprès du programme. Certaines références ne disposent pas de taux confirmé. Une remise en pourcentage, un prix de billet et une offre conditionnelle ne sont pas directement équivalents.

Aucun identifiant bancaire ni contenu de portefeuille personnel n’est inclus. Les logos et marques restent la propriété de leurs titulaires. Les pages brutes de collecte et fichiers temporaires ne sont pas versionnés ici.

## Organisation

- `dist/` : application, données et ressources statiques.
- `scripts/verify-catalogue.mjs` : contrôles de cohérence et de comportement.
- Autres scripts : outils de préparation des imports ; certains nécessitent des fichiers de collecte locaux non inclus.

## Versions hébergées

- GitHub Pages (public) : https://jul1n.github.io/compil/
- Version Sites existante : https://compil-bons-plans-julien.syrupygear65.chatgpt.site

Chaque push sur `main` déclenche les contrôles du catalogue puis la publication du contenu de `dist/` sur GitHub Pages. Le déploiement Sites est géré séparément.
