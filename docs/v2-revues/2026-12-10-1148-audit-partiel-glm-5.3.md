# Audit partiel avant fusion (2026-12-10)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 611370 signes envoyés, 2985 reçus (et 6709 de réflexion) ; réflexion `low` ; 47 s ; arrêt : stop
- Diff audité : `v2/` de `8e97955` à `e07bcdf` (3 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot ajoute un dispositif de rechargement automatique des onglets après une mise à jour du client, isolé dans `application/client/rechargement.js`, avec des tests unitaires qui couvrent les principaux chemins. Le code est sobre, paramétré pour les tests, sans texte destiné à une personne ni élément de design. Deux points méritent attention : une hypothèse non vérifiée sur ce que sert `/` (page d'accueil de l'application ou page statique du site, ADR 0010), et la fragilité silencieuse de la regex qui identifie le fichier du client.

## Constats
1. **[question]** Grille 6 (correction), `v2/application/client/rechargement.js:34` — la surveillance relit toujours `/` en supposant que cette adresse sert l'index de l'application (celui qui nomme `/assets/index-<empreinte>.js`). Or l'ADR 0010 (§ 7) décrit des « pages publiques du site » (accueil, aide) produites par `exploitation/site/construire.mjs`, distinctes de l'application : si `/` sert la page statique du site plutôt que l'index du client, `clientDeLaPage` rendra toujours `null` et aucun rechargement n'aura jamais lieu, sans erreur visible. Proposer de vérifier ce que Caddy sert sur `/` (et l'écrire dans le commentaire du fichier) ; si c'est la page du site, viser l'index de l'application.
2. **[mineur]** Grille 6, `v2/application/client/rechargement.js:8` — la regex `/src="([^"]*\/assets\/index-[^"]+\.js)"/` identifie « le » client par son seul nom de fichier : tout autre script dont le chemin finit par `/assets/index-….js` (autre point d'entrée, polyfill) serait pris pour le client, et un changement de format de la sortie de construction (guillemets simples, ordre des attributs) casserait la détection en silence (plus aucun rechargement). Un test de contrat léger sur le `index.html` construit, ou une ancre plus explicite (id de script, par exemple), rendrait la rupture visible.
3. **[mineur]** Grille 7 (tests), `v2/tests/unitaires/rechargement.test.js:42` — les tests couvrent le rechargement, l'absence de boucle, la limite d'une lecture par minute et l'onglet caché, mais pas les chemins d'échec de la lecture : réponse `r.ok` faux et exception de `lire` (hors ligne). Ce sont justement les cas où le code doit ne rien faire et réessayer plus tard ; deux lignes dans le banc les fixeraient.
4. **[mineur]** Grille 6, `v2/application/client/rechargement.js:37` — la garde `stockage().getItem(CLE) === servi` empêche la boucle, mais `sessionStorage` est vidée si l'onglet est restauré (crash du navigateur, restauration de session) : si la page servie diverge encore du client de l'onglet à ce moment, l'onglet rechargera une fois de plus. C'est sans doute acceptable (une seule fois), mais le commentaire « une seule fois pour ce client » mérite cette nuance, ou un `localStorage` si l'on veut la garantie exacte.

## Points de grille sans remarque
1 (couches), 2 (API publique), 3 (redondance amont), 4 (simplicité), 5 (sécurité et droits), 8 (exports), 9 (traductions), 10 (licences).

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

1. *Faux, vérifié.* `https://app.amend.ink/` sert l'index de l'application (les pages publiques du site sont sur `www.amend.ink` et sous leurs propres chemins) : `clientDeLaPage` appliqué à la page servie en ligne rend `/assets/index-BllBUloT.js`.
2. *Juste en principe, assumé.* La v2 n'a qu'un point d'entrée, et le format est celui de Vite, vérifié sur une vraie construction : client construit servi dans Chromium, nom du fichier changé dans la page d'accueil, l'onglet se recharge au retour du focus, une seule fois. Une rupture du format ne ferait que supprimer le rechargement (la situation d'avant), sans autre dommage ; pas de test de construction de plus.
3. *Juste et corrigé.* Un test couvre la réponse en erreur et l'exception (hors ligne) : rien, puis une nouvelle lecture au retour suivant.
4. *Juste, assumé.* Au pire un rechargement de plus après une restauration de session (les navigateurs restaurent d'ailleurs le plus souvent `sessionStorage` avec l'onglet) ; `sessionStorage` suit Docs.

## Arbitrage de Sylvain

(À compléter.)
