# Audit partiel avant fusion (2026-12-04)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 568328 signes envoyés, 2221 reçus (et 14406 de réflexion) ; réflexion `low` ; 24 s ; arrêt : stop
- Diff audité : `v2/` de `8b487bd` à `68f7fe8` (3 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff resserre le garde-fou des suggestions : la frappe est désormais libre au signe qui suit un ajout et aux deux bords d'une suppression, refusée à l'intérieur. La logique est cohérente, les tests unitaires et de pile suivent le changement, et le respect des couches est bon (l'extension n'importe que `prosemirror-state`, déjà autorisé). Restent deux points non mesurés aux frontières (effacement du signe voisin, ajout en fin de bloc) et la fragilité habituelle des attentes fixes du test de pile.

## Constats
1. **[question]** Grille 6/7 — `v2/extensions/garde-suggestions/index.js:100`, `v2/contrats/pile/relecture.test.js:1069-1081`. La liberté aux bords d'une suppression n'est vérifiée en pile que pour la **frappe** (insertion) ; l'effacement du signe voisin (Retour arrière à pos 16, qui supprimerait le dernier signe de « nuit », ou Delete du signe d'après) passe `recouvreUneCorrection` sans être couvert par un test de pile, alors que l'essai du 04/12 ne portait que sur la frappe. Proposer un complément au test de pile (Retour arrière et Delete aux deux bords) ou un renvoi dans l'essai si c'est déjà mesuré.
2. **[question]** Grille 6/7 — `v2/extensions/garde-suggestions/index.js:99`, `v2/tests/unitaires/garde-suggestions.test.js:74-75`. Pour un ajout, `pos <= y` refuse aussi la position **après le dernier signe d'un ajout qui finit un bloc** (fin de paragraphe) : ce cas n'est couvert ni en unitaire (l'ajout du test 3 est suivi d'autre texte) ni en pile (l'ajout testé est en tête). Le comportement y-prosemirror à la frontière fin de bloc n'est pas établi par l'essai cité. Ajouter un cas unitaire/pile ou le noter dans l'essai.
3. **[mineur]** Grille 7 — `v2/contrats/pile/relecture.test.js:1031`, `1050`, `1080`. Le nouveau test de pile repose sur des attentes fixes (`attendre(500)`, `800`) autour d'une pose de curseur par le DOM et d'un `selectionchange` synthétique : fragile sur machine chargée, et l'échec se lirait comme un défaut du garde-fou. Si la suite en comporte déjà ailleurs, le noter ; sinon préférer une attente sur un état observable après la pose.

## Points de grille sans remarque
1, 2, 3, 4 (hors constat 3 sur la double traversée, négligeable), 5, 8, 9, 10.

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

1. **Faux.** Retour arrière au bord droit d'une suppression proposée efface un signe du passage barré : c'est le cas 1 du garde-fou (`recouvreUneCorrection` compte les ajouts et les suppressions), refusé, et ce diff n'y touche pas. Preuve : `tests/unitaires/garde-suggestions.test.js`, test 3, « effacer un signe du passage barré » (refusé). Effacer le signe voisin, hors du passage, est libre depuis le 24/11/2026 et mesuré alors (`docs/v2-tests/essai-garde-fou-2026-11-24.md`) ; inchangé ici.
2. **Juste pour le test, faux pour la mesure.** L'essai couvre ce cas (tableau 1, « ajout en fin de paragraphe » : la lettre est absorbée jusqu'à la fin de l'ajout), donc le refus à `pos = y` y est voulu. Il manquait le cas unitaire : ajouté (fin de l'ajout en fin de paragraphe : refusé ; début du paragraphe suivant : libre). Le titre d'un test, resté sur l'ancienne zone, est corrigé au passage.
3. **Juste, laissé tel quel.** La suite de pile compte déjà de nombreuses attentes fixes de ce genre ; celle-ci tient à ProseMirror, qui lit la sélection de la page de façon asynchrone (piège noté dans `CLAUDE.md`), sans état observable à attendre. Le test est passé seul et dans la pile complète (140 tests, aucun échec).

## Arbitrage de Sylvain

(À compléter.)
