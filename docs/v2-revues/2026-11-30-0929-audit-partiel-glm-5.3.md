# Audit partiel avant fusion (2026-11-30)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 526502 signes envoyés, 2749 reçus (et 3189 de réflexion) ; réflexion `low` ; 22 s ; arrêt : stop
- Diff audité : `v2/` de `df5ac28` à `91f7243` (8 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot sort les notes de bas de page de la grille stricte (décision Sylvain du 30/11/2026, « option 1 ») : interligne propre à 0,65 em, calage par défaut de Typst, et un contrat qui mesure l'écart réel dans le PDF via `pdftotext`. Le changement est cohérent avec le plan, petit, au bon niveau (domaine + gabarit), et les cinq livres de référence sont mis à jour en conséquence. Les remarques portent sur la robustesse du nouveau test et sur la duplication des réglages de note entre le gabarit et les fichiers de référence.

## Constats
1. **[mineur]** Grille 6 (correction, cas limite) — `v2/contrats/statiques/grille-en-lignes.test.js:100`
Si `pdftotext` (poppler-utils) n'est pas installé, `execFileSync` lève une erreur brute avant d'atteindre l'assertion ligne 103, dont le message est le seul à mentionner la dépendance. Proposer : vérifier la présence de l'outil (ou `try/catch` autour de l'appel) avec un message explicite, pour que l'échec soit lisible.

2. **[mineur]** Grille 6 (correction) — `v2/contrats/statiques/grille-en-lignes.test.js:101`
L'extraction par expression régulière (`yMin="…"…>${mot}…</word>`) suppose le format exact de la sortie `pdftotext -bbox` (numéro de page, ordre des attributs, `\d*` avant le mot) ; une variation de poppler cassera le test sans que la cause soit visible. Proposer : un message d'assertion sur l'échec d'extraction, ou un découpage plus tolérant.

3. **[question]** Grille 4 (simplicité, redondance) — `v2/domaine/miseEnPageLignes.js:308-310` et `v2/tests/donnees/livre-de-reference/a4.typ:9-11` (idem `a5.typ`, `livre-de-poche.typ`, `tat-140x220.typ`, `tat-poche.typ`)
Les trois mêmes réglages de note sont répétés à la main dans cinq fichiers de référence. Si ces fichiers sont des copies figées du gabarit généré, rien ne garantit ici qu'ils restent identiques à ce que produit `gabaritEnLignes` ; un test de concordance (ou une régénération vérifiée) protégerait la montée de version de Typst. À confirmer : existe-t-il déjà un tel contrôle hors diff ?

4. **[question]** Grille 1/9 (valeur en dur) — `v2/domaine/miseEnPageLignes.js:38`
`INTERLIGNE_TYPST = 0.65` est une constante du domaine, présentée comme la valeur par défaut de Typst (`par.leading`). L'en-tête de `ecritureTypst.js` (lignes 8-10) admet les longueurs « de la mécanique de Typst », ce qui couvre ce choix ; mais si Typst changeait son défaut, la constante divergerait silencieusement. Proposer : une note dans la veille (`docs/v2-veille.md`) ou un commentaire rappelant de la vérifier à chaque montée de Typst.

## Points de grille sans remarque
2, 3, 5, 7 (le nouveau comportement est couvert par le test ajouté), 8, 10 (aucune dépendance npm nouvelle ; poppler-utils est un outil système, voir constat 1).

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

1. **Juste, corrigé.** L'appel à `pdftotext` échoue maintenant avec un message qui nomme l'outil manquant (poppler-utils, installé par le workflow « v2 »).
2. **Juste en partie.** Un changement du format de `pdftotext -bbox` ferait échouer l'assertion « les trois lignes de la note, dans le PDF (pdftotext : poppler-utils) », qui dit déjà où chercher ; le même format est lu par `contrats/statiques/typst.test.js` depuis le 14/11/2026.
3. **Faux.** Ces fichiers sont produits, pas écrits à la main : le contrat `livre-de-reference.test.js` compare au signe près la source produite par le gabarit à ces fichiers, et `MAJ_REFERENCE=1` les régénère après relecture de la différence (fait ici : trois lignes par modèle, nombre de pages inchangé). C'est ce contrôle de concordance.
4. **Juste, noté.** Une ligne dans la veille (`docs/v2-veille.md`) : vérifier l'interligne par défaut de Typst à chaque montée ; le contrat mesure de toute façon l'interligne des notes dans le PDF.

## Arbitrage de Sylvain

(À compléter.)
