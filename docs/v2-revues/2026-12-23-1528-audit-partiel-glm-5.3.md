# Audit partiel avant fusion (2026-12-23)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 759918 signes envoyés, 1963 reçus (et 8064 de réflexion) ; réflexion `low` ; 54 s ; arrêt : stop
- Diff audité : `v2/` de `7e8114f` à `d002acf` (12 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff porte deux changements : le raccourcissement du nom d'auteur dans les cartes de suggestion (réglages Mantine `miw: 0`, documentés dans l'ADR 0008 avec la décision de Sylvain du 23/12/2026) et l'unification du traitement des images et des tableaux dans le gabarit Typst en lignes (`amend-recale`). Les deux sont couverts par des tests mis à jour et les valeurs de design sont toutes des décisions notées. Je ne trouve pas de défaut de logique dans le recalage ; restent deux remarques de simplicité et de robustesse des tests.

## Constats
1. **[mineur]** Grille 4 (redondance / simplicité) — `v2/tests/donnees/livre-de-reference/a4.typ:16`, `a5.typ:16`, `livre-de-poche.typ:16`, `tat-140x220.typ:16`, `tat-poche.typ:16` : le gabarit Typst produit par le domaine (`v2/domaine/miseEnPageLignes.js:394-406`) est recopié à la main dans cinq fichiers de référence, que ce diff a dû modifier cinq fois de façon identique. Si ces fichiers sont des copies figées voulues (critère de sortie de l'étape 7), le risque de dérive existe à chaque changement du gabarit. Proposition : les générer depuis `gabaritTypst` (ou le noter comme écart assumé dans le test), pour qu'un changement du domaine se voie immédiatement dans la référence.
2. **[question]** Grille 7 (tests) — `v2/contrats/pile/margo.test.js:399-401` : le nouveau contrôle s'appuie sur des noms de classes internes de Mantine (`.mantine-UnstyledButton-root`, `.mantine-Text-root`) pour viser le bouton du nom ; une montée de version de Mantine peut renommer ces classes et faire échouer le test pour une raison qui n'est pas le défaut surveillé. Le sélecteur large `.amend-suggestions-liste > li button` suivi d'un filtre sur le premier bouton (celui du nom) serait-il plus stable ? À juger selon la pratique déjà en place dans ce fichier (ligne 391, qui utilise déjà ces classes).

## Points de grille sans remarque
1, 2, 3 (hors constat 1, qui touche notre propre gabarit), 5, 6, 8, 9, 10.

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides

## Réponse de Claude

1. *Faux* : les cinq fichiers ne sont pas recopiés à la main, ils sont produits par `gabaritTypst` avec `MAJ_REFERENCE=1 node --test contrats/statiques/livre-de-reference.test.js` (en tête du test). Ils sont figés exprès : un changement du gabarit fait échouer le test, se relit dans la différence, puis se régénère. C'est ce qui s'est passé ici, et la différence ne porte que sur `amend-recale`, `amend-entier` et `amend-tableau`.
2. Gardé tel quel : les classes `mantine-*-root` sont les classes statiques de l'API de style de Mantine, publiques et stables d'une version mineure à l'autre. Le même test s'en sert déjà (ligne 391, `mantine-ColorSwatch-root`). Un renommage ferait échouer le contrôle de façon visible, pas en silence.

## Arbitrage de Sylvain

(À compléter.)
