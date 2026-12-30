# Audit partiel avant fusion (2026-12-30)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 727715 signes envoyés, 2569 reçus (et 3211 de réflexion) ; réflexion `low` ; 13 s ; arrêt : stop
- Diff audité : `v2/` de `19fee78` à `69b6378` (3 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff fait servir la politique de confidentialité de la v2 par l'application avant la bascule, avec redirection des autres liens vers le site public, et adapte tests et contrats. L'ensemble est couvert par un test de service et un contrat statique mis à jour. Trois points retiennent l'attention : un `readFile` hors du bloc `try` existant, un couplage de l'application vers `exploitation/`, et une redirection d'« Aide » qui ignore la configuration `V2_AIDE_URL`.

## Constats
1. **[important]** grille 6 (correction, fuite de ressource) — `v2/application/serveur/index.js:532`. Le `await readFile(join(SITE, chemin))` des pages du site est posé avant le `try` qui protège la lecture des fichiers statiques (ligne 544) ; si le fichier manque (site non construit, déploiement incomplet), la promesse rejette sans réponse envoyée à la personne, et selon l'appelant cela peut devenir un rejet non traité. Proposer d'englober cette lecture dans un `try/catch` rendant le même 404 que le reste.
2. **[mineur]** grille 1 (couches) — `v2/application/serveur/index.js:520`. Le serveur (couche 5) lit des fichiers produits par `exploitation/site` (couche 7) : le graphe des dépendances ne donne à l'application que adaptateurs, extensions, domaine, design et i18n. C'est du contenu, pas un import de code, mais l'arête n'est pas décrite ; proposer de la noter (règle ou ADR 0010, qui décrit déjà le site) ou de livrer ces pages dans un dossier que l'application est autorisée à servir.
3. **[mineur]** grille 6 (cas limite) — `v2/application/serveur/index.js:527-529` et `v2/application/serveur/index.js:522`. La redirection de `/aide/` vers `https://www.amend.ink/aide/` est en dur, alors que la configuration prévoit `V2_AIDE_URL` (ligne 67) : une instance qui règle sa propre aide obtient quand même le site public par cette route. Harmoniser (rediriger vers `CONF.aide` quand il est défini) ou documenter que cette route ne sert que par défaut.
4. **[question]** grille 7 (tests) — `v2/tests/services/serveur.test.js:427-441`. Le test couvre le 200, la CSP, la feuille et les deux redirections, mais pas le cas d'un fichier du site absent (constat 1) ; si l'on corrige le constat 1, ajouter l'assertion du 404. Par ailleurs, le test `config` (ligne 424) attend `confidentialite: null` quand les variables sont vides alors que le défaut est désormais `app.amend.ink` — vérifier que ce test passe bien des variables d'environnement vides et non absentes (`??` contre `||`), sinon il contredit la ligne 72.

## Points de grille sans remarque
2, 3, 4, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

- 1 : *faux* : `servirFichier` est appelée dans le bloc protégé de `creerServeur`, qui répond 500 et l'écrit au journal ; les fichiers sont commités, leur absence serait une vraie panne et ne doit pas passer pour un 404.
- 2 : *hors sujet* : du contenu commité, déjà cité par le contrat statique du site ; un dossier de plus pour quelques mois n'apporte rien.
- 3 : *faux* : `/aide/` n'est ici que la cible du lien de la page de confidentialité d'amend.ink ; l'aide de l'application suit bien `V2_AIDE_URL`.
- 4 : *faux* : le test donne lui-même une adresse refusée (`javascript:`), d'où le `null`.

## Arbitrage de Sylvain

(À compléter.)
