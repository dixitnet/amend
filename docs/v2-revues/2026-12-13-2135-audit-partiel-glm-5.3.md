# Audit partiel avant fusion (2026-12-13)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 684424 signes envoyés, 2146 reçus (et 6312 de réflexion) ; réflexion `low` ; 14 s ; arrêt : stop
- Diff audité : `v2/` de `1119880` à `f4a8c60` (14 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce diff retire proprement la rubrique « Apparence » du back-office et fixe le vermillon : serveur, client, design, catalogues et tests sont mis à jour de façon cohérente, et le choix de ne plus lire l'ancien réglage `apparence` resté en base est documenté dans l'ADR 0008. Les suppressions sont complètes côté routes, props et clés i18n, et les tests de pile et de service vérifient le retrait. Je ne relève qu'un point de forme sur la table des réglages décidés et une petite question de nettoyage.

## Constats
1. **[question]** Grille 1/ADR 0008 (contrat design-decide), `v2/adr/0008-design.md:183` et `v2/adr/0008-design.md:184` : les lignes `couleur.palette` et `couleur.nuance` ont une colonne « Décision » vide, alors que la règle 18 et l'ADR 0008 exigent que chaque réglage porte sa décision dans la table (le contrat statique `contrats/statiques/design-decide.test.js` est censé vérifier la concordance). Si ce contrat exige une décision non vide, il échouera ; s'il ne vérifie que la présence de la clé, la règle 18 n'est respectée qu'à moitié. Proposer de recopier la décision du 11/11/2026 (maquette des esthétiques) dans ces deux cellules, comme le fait `couleur.nom` (`v2/adr/0008-design.md:182`).
2. **[mineur]** Grille 4 (simplicité), `v2/i18n/exceptions.json:20` : la clé exemptée `admin.couleurs.violet` est bien retirée, mais je ne peux pas vérifier depuis le diff si d'autres clés `admin.couleurs.*` ou `erreurs.apparence-inconnue` figuraient dans ce fichier d'exceptions ; si oui, elles seraient mortes. Vérifier qu'aucune clé liée à l'apparence n'y survit (une recherche `apparence|couleurs` dans `exceptions.json` suffit).
3. **[mineur]** Grille 7 (tests), `v2/tests/services/serveur.test.js:820-827` : le nouveau test ne vérifie plus le refus 403 d'un non-administrateur, ce qui est cohérent puisque la route n'existe plus (404 pour tous) ; en revanche, contrairement à l'ancien, il ne nettoie rien — acceptable puisqu'il n'écrit plus en base. Rien à faire, sauf s'assurer que `demarrer({ dev: false })` est bien arrêté par l'outillage commun du fichier.

## Points de grille sans remarque
2, 3, 5, 6, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

1. **En partie juste, corrigé.** La table n'a que deux colonnes (réglage, valeur) : la décision s'écrit dans la valeur. `couleur.palette` la portait déjà (« retenue par Sylvain le 11/11/2026 ») ; `couleur.nuance` non : elle porte maintenant « Sylvain, 11/11/2026, maquette des esthétiques ; fixe depuis le 13/12/2026 ».
2. **Vérifié, rien ne survit** : aucune occurrence de `apparence` ni de `couleurs` dans `v2/i18n/exceptions.json` ; `erreurs.apparence-inconnue` et `admin.couleurs.*` sont retirées des deux catalogues.
3. **Rien à faire** : `demarrer` range chaque serveur dans `serveurs` (`tests/services/serveur.test.js:29`), fermés par l'outillage commun du fichier ; le test n'écrit pas en base.

## Arbitrage de Sylvain

(À compléter.)
