# Audit partiel avant fusion (2026-12-14)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 746492 signes envoyés, 2065 reçus (et 9754 de réflexion) ; réflexion `low` ; 34 s ; arrêt : stop
- Diff audité : `v2/` de `c35181e` à `67ff1aa` (16 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce lot allège le bandeau (compteur et « Partager » vers le menu « … », mis en avant), ajoute un filet aux volets et fonce leur teinte, avec ADR, catalogues et tests mis à jour de façon cohérente. Le respect des couches et des réglages décidés est bon : chaque valeur nouvelle (`filetVolets`, `boutonActions`, `gray.2`) a sa décision de Sylvain dans la table de l'ADR 0008. Je relève surtout deux commentaires devenus faux dans `reglages.js`, et une possible variable morte côté application.

## Constats
1. **[mineur]** Grille 4 (simplicité, commentaires justes) — `v2/design/reglages.js:68`. Le commentaire de `appShell` dit encore « Ni filet sous le bandeau **ni filet des volets** », alors que `filetVolets: { withBorder: true }` (ligne 73) en pose un depuis le 14/12/2026. Corriger le commentaire pour qu'il ne contredise pas le réglage voisin.
2. **[mineur]** Grille 4 — `v2/design/reglages.js:78`. Le commentaire de `boutonSecondaire` cite encore « Partager » comme bouton secondaire, alors qu'il est passé au menu « … » (ADR 0008, ligne 72 du diff). Mettre à jour le commentaire, comme l'a été la table de l'ADR.
3. **[question]** Grille 4 (code mort) — `v2/application/client/Edition.jsx:688` et `v2/application/client/Edition.jsx:964`. Les deux seuls emplois visibles de `etroit` (`surCompte={formatS || etroit ? …}` et `compteur={etroit ? null : …}`) sont retirés par ce diff ; si `etroit` n'a pas d'autre usage dans le fichier, sa définition est maintenant morte. Vérifier et retirer le cas échéant (ou confirmer son autre emploi).
4. **[question]** Grille 7 (tests) — `v2/contrats/pile/editeur.test.js:467`. Le nouveau test du menu « … » ne vérifie plus le comptage de la sélection, autrefois couvert (`Sélection : … signes, 1 mot`) ; la fonction elle-même a été retirée avec `surCompte`, donc ce n'est un manque que si la sélection doit rester comptée quelque part (par exemple pour Margo). Si c'est un choix de produit du 14/12/2026, ne rien changer ; sinon ajouter la couverture.

## Points de grille sans remarque
1, 2, 3, 5, 6, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

1. **Juste, corrigé** : le commentaire de `coquille.appShell` renvoie au filet des volets (`filetVolets`).
2. **Juste, corrigé** : « Terminer, Annuler ».
3. **Faux** : `etroit` sert encore (`useVolets(etroit)`, les modes en picto du menu, le sélecteur de modes du bandeau ; `Edition.jsx`, lignes 119, 352 et 932).
4. **Choix de produit** : point 1 accepté par Sylvain le 14/12/2026 (« 1 ok »), avec la conséquence annoncée : le compte de la sélection disparaît. Margo ne s'en servait pas (elle compte ce qu'elle lit côté serveur, en signes). Rien à couvrir.

## Arbitrage de Sylvain

(À compléter.)
