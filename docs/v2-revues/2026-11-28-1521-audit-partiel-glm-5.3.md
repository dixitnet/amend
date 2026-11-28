# Audit partiel avant fusion (2026-11-28)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 564181 signes envoyés, 2153 reçus (et 5683 de réflexion) ; réflexion `low` ; 27 s ; arrêt : stop
- Diff audité : `v2/` de `854a0a6` à `425c524` (9 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Diff cohérent avec l'architecture : la page d'essai du clavier gagne trois positions comparables, avec réglages décidés dans l'ADR 0008, textes dans les deux catalogues, feuille de style annotée de sa clé de réglage, et un test de pile qui couvre la nouvelle position « dans le bandeau ». Les imports de l'adaptateur (`UIModeContext`, `createPortal`) restent dans son périmètre. Je relève deux points mineurs : une position non testée et un remontage de la barre contredisant le commentaire du code.

## Constats
1. **[mineur]** Grille 7 (tests) — `v2/contrats/pile/essai-clavier.test.js:71`. Le test vérifie la position par défaut (« continue », radio cochée, pas d'attribut `data-amend-defile`) et la position « bandeau », mais pas la position « cachée » (l'attribut `data-amend-defile` doit apparaître et la barre se cacher au défilement). Proposer d'ajouter un clic sur « Cachée pendant le défilement » avec vérification de l'attribut.
2. **[mineur]** Grille 6 (correction, cas limite) — `v2/adaptateurs/blocknote/essaiClavier.jsx:147` et `v2/design/composants/PageEssaiClavier.jsx:67`. Le commentaire (147-149) dit que la barre ne doit pas être remontée d'un rendu à l'autre (sinon son panneau se referme) ; or au passage à « dans le bandeau », `emplacement` est `null` au premier rendu (le `div` du bandeau n'est pas encore monté), donc `FormattingToolbarController` est monté puis remplacé par le portail : la barre est remontée une fois et son panneau refermé. Effet transitoire sans gravité sur une page d'essai, mais contraire au commentaire ; proposer soit de ne rendre l'éditeur qu'une fois l'emplacement connu, soit de noter l'exception dans le commentaire.
3. **[question]** Grille 2 (API publique) — `v2/adaptateurs/blocknote/essaiClavier.jsx:156`. `UIModeContext` est importé de `@blocknote/react` pour forcer le mode « mobile » des boutons de la barre posée dans le bandeau. S'il est bien exporté nommément par le paquet (donc API publique), rien à changer ; sinon ce serait un membre interne. À vérifier dans les exports du paquet et, si besoin, noter dans la veille.

## Points de grille sans remarque
1, 3, 4, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

1. **Juste, test ajouté.** La position « cachée » est vérifiée : l'attribut `data-amend-defile` apparaît pendant le défilement puis disparaît.
2. **Juste, commentaire précisé.** Changer de position remonte la barre une fois et referme son panneau : c'est attendu sur un changement de mode, le commentaire le dit.
3. **Vérifié.** `UIModeContext` est exporté par le paquet (`@blocknote/react`, `src/index.ts` : `export * from "./editor/UIModeContext.js"`) : API publique.

## Arbitrage de Sylvain

(À compléter.)
