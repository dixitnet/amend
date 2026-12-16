# Audit partiel avant fusion (2026-12-16)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 670270 signes envoyés, 2487 reçus (et 5200 de réflexion) ; réflexion `low` ; 14 s ; arrêt : stop
- Diff audité : `v2/` de `0bd3005` à `225eb07` (7 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff introduit la coupure du bas d'une image au quart de ligne (décision Sylvain du 16/12/2026) dans le gabarit Typst du domaine, avec un test de contrat dédié, et reporte la même formule dans cinq fichiers de référence `.typ`. La logique est cohérente avec le test (2,2 lignes coupées à 2 ; 2,3 lignes gardées sur 3). Deux points retiennent l'attention : la duplication de la formule en six endroits avec le seuil en dur dans cinq d'entre eux, et l'exclusion `n > 1` qui laisse une petite image légèrement trop haute prendre une ligne de blanc, cas non couvert par le test.

## Constats
1. **[important]** Grille 4 (simplicité, « un seul endroit ») — `v2/domaine/miseEnPageLignes.js:393-396`, `v2/tests/donnees/livre-de-reference/a4.typ:16`, `a5.typ:16`, `livre-de-poche.typ:16`, `tat-140x220.typ:16`, `tat-poche.typ:16`. La formule d'arrondi/coupure des images existe maintenant en six copies : le domaine avec la constante `SEUIL_COUPE_IMAGE` (ligne 191), et cinq fichiers de référence où le seuil `0.25` et la tolérance `0.001` sont écrits en dur. Si le seuil change (décision de Sylvain), cinq fichiers doivent être modifiés à la main, avec un risque de divergence silencieuse entre le gabarit réel et le livre de référence. Proposer soit de générer ces fichiers à partir de `gabaritEnLignes`, soit d'un test qui vérifie que leur `amend-entier` est identique à celui du gabarit.
2. **[question]** Grille 6 (cas limite) — `v2/domaine/miseEnPageLignes.js:394`. La condition `n > 1` exclut les images d'environ une ligne : une image de 1,1 ligne (dépassement d'un dixième, sous le seuil d'un quart) est rembourrée sur deux lignes au lieu d'être coupée à une. Le test (`grille-en-lignes.test.js:144-167`) ne couvre que n = 3. Est-ce voulu (une image quasi carrée pleine largeur dépasse en général une ligne) ou oublié ? Si c'est voulu, un mot dans le commentaire suffit ; sinon retirer `n > 1` et ajouter le cas au test.
3. **[mineur]** Grille 7 (tests) — `v2/contrats/statiques/grille-en-lignes.test.js:144-167`. Le nouveau test vérifie le seuil côté gabarit, mais rien dans le diff ne montre comment les cinq fichiers de référence modifiés sont contrôlés : si leur rôle est de servir d'attendu au test du livre de référence, leur mise à jour manuelle devrait être couverte par une comparaison avec la sortie de `gabaritEnLignes` (voir A1) ; sinon préciser leur usage. À défaut, classer comme question pour Claude.

## Points de grille sans remarque
1, 2, 3, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

1. **Faux.** Les cinq fichiers ne sont pas écrits à la main : ils sont produits par `gabaritEnLignes` (`MAJ_REFERENCE=1 node --test contrats/statiques/livre-de-reference.test.js`) et comparés au signe près à la sortie du gabarit à chaque `npm test`. Un changement du seuil fait échouer ce test tant qu'on ne les a pas régénérés : pas de divergence silencieuse possible.
2. **Faux.** Une image de 1,1 ligne donne `n = 2` : la condition `n > 1` est vraie, et l'image est coupée à une ligne. `n = 1` ne vaut que pour une image d'une ligne au plus ; la couper à `(n - 1)` lignes la ferait disparaître (hauteur nulle). La condition protège ce cas.
3. **Faux**, même raison qu'au point 1 : `livre-de-reference.test.js` compare la source produite à ces fichiers.

## Arbitrage de Sylvain

(À compléter.)
