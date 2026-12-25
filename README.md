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
- Favoris conservés dans le navigateur, import/export JSON.
- Chargement par lots de 60 enseignes et logos conservés localement.

## Données

Relevés ponctuels des 7 et 8 décembre 2026 ; pas de synchronisation automatique. Les dates, restrictions et types de remise doivent être confirmés auprès du programme. Certaines références ne disposent pas de taux confirmé. Une remise en pourcentage, un prix de billet et une offre conditionnelle ne sont pas directement équivalents.

Aucun identifiant bancaire ni contenu de portefeuille personnel n’est inclus. Les logos et marques restent la propriété de leurs titulaires. Les pages brutes de collecte et fichiers temporaires ne sont pas versionnés ici.

Les offres dont la fin de validité est passée sont signalées « Offre expirée » ; celles dont toutes les dates citées sont passées, « Dates passées ». Au-delà de 30 jours, chaque offre indique l’ancienneté de son relevé (`dist/offer-dates.js`).

## Organisation

- `dist/` : application, données et ressources statiques.
- `scripts/verify-catalogue.mjs` : contrôles de cohérence et de comportement.
- `scripts/compress-logos.py` : convertit les logos en WebP, à relancer après un import de logos.
- Autres scripts : outils de préparation des imports ; certains nécessitent des fichiers de collecte locaux non inclus.

## Versions hébergées

- GitHub Pages (public) : https://jul1n.github.io/compil/
- Page de présentation : https://jul1n.github.io/compil/decouvrir/ (`dist/decouvrir/`, seulement les offres lues sur des pages publiques le 7 décembre 2026 ; `node scripts/extraire-decouvrir.mjs` refait l’extrait)
- Version Sites existante : https://compil-bons-plans-julien.syrupygear65.chatgpt.site

Chaque push sur `main` déclenche les contrôles du catalogue puis la publication du contenu de `dist/` sur GitHub Pages. Le déploiement Sites est géré séparément.

## Application installable (PWA)

Le bouton « Installer compil » lance l’installation si le navigateur la propose, sinon affiche les étapes adaptées. Sur iPhone/iPad : Safari, Partager, Sur l’écran d’accueil.

Après un premier chargement en ligne, le catalogue, les filtres et les favoris fonctionnent hors connexion. Les logos consultés sont mis en cache à la demande (200 maximum). Les liens vers les programmes nécessitent Internet. Les données restent des relevés ponctuels ; le mode hors connexion ne les actualise pas.

Une nouvelle version prépare son cache puis affiche « Mettre à jour » ; la version utilisée n’est pas remplacée en pleine consultation. Les favoris restent dans le stockage local du même navigateur et de la même origine.

`npm run build` régénère `dist/sw.js` avec une empreinte des ressources. Le workflow Pages l’exécute avant les tests et la publication. Le cache est limité au chemin de cette application et ne capture aucun site partenaire.

## Licence

Le code est sous [licence MIT](LICENSE). En sont exclus les offres relevées, les noms, les logos et les images des enseignes et des programmes, qui appartiennent à leurs propriétaires.
