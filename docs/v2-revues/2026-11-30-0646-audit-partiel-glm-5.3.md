# Audit partiel avant fusion (2026-11-30)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 535304 signes envoyés, 2544 reçus (et 3539 de réflexion) ; réflexion `low` ; 9 s ; arrêt : stop
- Diff audité : `v2/` de `75fdc2a` à `5ccf79e` (3 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff est petit et cohérent : un réglage de design documenté (ADR 0008), un composant de présentation qui affiche l'état de connexion hors ligne au format S, et un test de pile qui le vérifie. Le respect des couches est bon (le composant design ne fait que rendre, le test ne vérifie pas de logique métier). Les constats portent sur la robustesse du test (délais cumulés vs timeout, vérification d'existence plutôt que de placement) et sur la mise à jour incomplète de la colonne « Décision » de l'ADR.

## Constats
1. **[important]** Grille 6/7 (correction, tests) — `v2/contrats/pile/telephone.test.js:306` `v2/contrats/pile/telephone.test.js:310` : le test cumule l'attente de la détection hors ligne (10 000 ms selon `synchro.delaiHorsLigne`) et celle du détachement après reconnexion avec un `timeout: 30000` explicite ; le délai implicite de détection plus ces 30 s, plus les clics restants, risquent de dépasser le timeout par défaut d'un test Playwright (30 s). Proposer d'augmenter le timeout du test (`test.setTimeout`) ou de réduire l'attente de reconnexion.
2. **[mineur]** Grille 7 — `v2/contrats/pile/telephone.test.js:304` `v2/contrats/pile/telephone.test.js:307` : le commentaire annonce « l'état revient dans le bandeau d'écriture, à côté de la coche », mais le test ne vérifie que l'existence d'un `status` nommé « Hors ligne » dans le bandeau, pas son placement à côté de la coche (ni l'ordre barre / état / coche posé par `PageEditionS.jsx:113-119`). Proposer une assertion de position (par exemple `:right-of` ou comparaison de rectangles) ou ajuster le commentaire.
3. **[mineur]** Grille 11 (documentation) — `v2/adr/0008-design.md:101` : la valeur du réglage `css.telephone.ecriture` mentionne la décision du 30/11/2026 (« lance 3 »), mais la colonne « Décision » ne cite que le 28/11/2026 ; la source de la décision du 30/11 n'est pas inscrite dans la table, contrairement à l'usage des autres lignes. Proposer d'ajouter la référence du 30/11/2026 dans la colonne « Décision ».
4. **[question]** Grille 6 — `v2/design/composants/PageEditionS.jsx:116` : la condition exclut `'connecte'` et `'connexion'` ; sans la liste exhaustive des états possibles de `connexion` dans le diff, je ne peux pas vérifier qu'aucun état intermédiaire (par exemple une reconnexion après coupure) n'est oublié ou mal affiché. Claude peut-il confirmer la liste des valeurs et qu'un test couvre la transition « hors ligne → reconnecté → reconnecté » pendant l'écriture ?

## Points de grille sans remarque
1, 2, 3, 4, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

1. **Faux.** Les tests de pile ne tournent pas sous le lanceur de Playwright mais sous `node --test`, avec un délai de 300 s par test (`npm run test:pile`, `--test-timeout=300000`). La perte du réseau se détecte tout de suite (événement `offline` du navigateur, `useEnLigne`) ; le délai de 10 s ne vaut que pour un serveur muet. Le test passe en local en quelques secondes.
2. **Juste, corrigé.** Le test compare les rectangles : l'état est juste avant la coche.
3. **Juste, corrigé.** La colonne « Décision » cite aussi le 30/11/2026.
4. **Vérifié.** `connexion` ne prend que trois valeurs : `connecte`, `connexion` (en cours) et l'état hors ligne (message à choix `document.etat`, `other`) ; une connexion qui reste « en cours » plus de 10 s est annoncée hors ligne (`useEtatAffiche`). Le test couvre hors ligne puis reconnecté pendant l'écriture (le picto disparaît).

## Arbitrage de Sylvain

(À compléter.)
