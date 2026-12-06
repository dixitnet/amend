# Audit partiel avant fusion (2026-12-06)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 621973 signes envoyés, 1833 reçus (et 5704 de réflexion) ; réflexion `low` ; 13 s ; arrêt : stop
- Diff audité : `v2/` de `8d82c9a` à `472cd02` (8 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff ajoute la suppression du folio sur la page portant le bloc « Titre » (décision Sylvain, 06/12/2026), via une étiquette Typst `<amend-page-de-titre>` posée dans `amend-titre`, avec test de contrat PDF, test unitaire et régénération des cinq livres de référence. La mécanique est cohérente et les fichiers de référence suivent bien le gabarit. Deux points à éclaircir : le titre courant (en-tête) n'est pas supprimé sur la page de titre, et une petite portion du Typst généré est calculée sans servir.

## Constats
1. **[question]** Grille 6 (correction / cas limite) — `v2/domaine/miseEnPageLignes.js:315` : dans l'en-tête, le titre courant n'est supprimé que par `pageOuverte`, pas par `page-de-titre` ; une page portant le style « Titre » en cours de livre (après un premier chapitre) afficherait donc un titre courant, tout en n'affichant pas son numéro. La décision citée (« pas de numéro de page sur une page avec le style "titre" », `miseEnPageLignes.js:260-261`) ne parle que du folio, et le test de contrat neutralise l'en-tête (`grille-en-lignes.test.js:176`), donc le cas n'est pas tranché. Proposer à Sylvain de préciser si l'en-tête doit aussi disparaître sur cette page, et le cas échéant ajouter `not page-de-titre` à la condition d'en-tête avec un test.
2. **[mineur]** Grille 4 (simplicité) — `v2/domaine/miseEnPageLignes.js:309` : `pageDeTitre` est inséré dans le contexte de l'en-tête même quand il n'y sert à rien (folio en bas, en-tête sans folio en haut) ; la requête `query(<amend-page-de-titre>)` est alors exécutée à chaque page sans effet. L'insérer seulement dans la branche `haut-exterieur` (comme le folio) suffirait ; c'est peu de chose, mais le gabarit est déjà long.

## Points de grille sans remarque
1, 2, 3, 5, 7 (hors constat 1 qui touche la couverture du cas en-tête), 8, 9, 10.

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides

## Réponse de Claude

(Pour chaque constat : *juste* et corrigé, *faux* avec la preuve, *hors sujet*, ou *question pour Sylvain*.)

1. *Question pour Sylvain.* La décision ne parle que du numéro : le titre courant reste affiché sur la page du titre quand le modèle a des en-têtes. À trancher : le retirer aussi sur cette page ?
2. *Juste, corrigé.* La requête n'est posée dans l'en-tête que si le numéro est en haut.


## Arbitrage de Sylvain

(À compléter.)
