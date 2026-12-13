# Audit partiel avant fusion (2026-12-13)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 722375 signes envoyés, 1895 reçus (et 15843 de réflexion) ; réflexion `low` ; 21 s ; arrêt : stop
- Diff audité : `v2/` de `4c72aab` à `122d30b` (18 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce diff retire les modèles d'interface « Atelier » et « Origine » au profit d'« Épure » seul (renommée en feuille `texte.css`), et répercute le changement sur le serveur, le back-office, les catalogues et les tests. Le balayage est complet : attribut `data-amend-interface`, clés i18n, exceptions, contrats et tests de pile sont tous mis à jour de façon cohérente. Deux points à éclaircir : la destinée du réglage `css.epure.bandeau` (contradiction entre l'ADR fourni et le code du diff), et deux fautes d'accord mineures.

## Constats
1. **[question]**, grilles 1 et 9 (réglage décidé vs ADR 0008), `v2/design/feuilles/texte.css:81-86` — Le diff garde la règle `css.epure.bandeau` (compteur de signes en couleur atténuée `--mantine-color-dimmed`) et sa ligne dans la table de l'ADR, alors que la prose de l'ADR 0008 fournie pour cet audit dit ce réglage « retiré » (gris sur blanc, contraste 4,5:1 non atteint, test axe-core). Le test `v2/contrats/pile/interface.test.js:267` vérifie d'ailleurs toujours `compteur atténué`. Proposer à Claude de confirmer si le retrait annoncé par l'ADR est déjà livré (auquel cas ce diff le contredit) ou s'il vient après ; le contrat `design-decide.test.js`tranchera.
2. **[mineur]**, grille 7 (test qui annonce mal), `v2/tests/unitaires/coherence.test.js:61` — Le titre du test devient « chaque couleur de l'apparence ont leurs valeurs et leur nom dans le catalogue » : accord fautif (« chaque couleur … a sa valeur et son nom »). Corriger le titre, sans effet sur la vérification.
3. **[mineur]**, grille 9 (typographie des documents), `v2/adr/0008-design.md:269` — « la couleur (et, jusqu'au 13/12/2026, le modèle d'interface) est lue par l'application … et passés à `CadreDesign` » : « passés » devrait s'accorder avec « la couleur … est lue » (« passée »). Corriger l'accord dans l'ADR.

## Points de grille sans remarque
2, 3, 4, 5, 6, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

1. **Faux, déjà réglé dans la tranche suivante.** L'audit a été découpé en deux tranches (dossier trop gros) ; l'ADR fournie est celle de la fin du lot. Le retrait de `css.epure.bandeau` (règle de `texte.css`, ligne de l'ADR, assertion « compteur atténué » de `interface.test.js`) est livré par `a4a7ea4` et `bbcfce4`, audités dans `2026-12-13-1840-audit-partiel-glm-5.3.md`. Le contrat `design-decide.test.js` passe sur la fin du lot.
2. **Juste, corrigé** : « chaque couleur de l'apparence a ses valeurs et son nom dans le catalogue ».
3. **Juste, corrigé** : « est lue … et passée à `CadreDesign` ».

## Arbitrage de Sylvain

(À compléter.)
