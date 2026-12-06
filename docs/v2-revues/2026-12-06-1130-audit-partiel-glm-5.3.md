# Audit partiel avant fusion (2026-12-06)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 573129 signes envoyés, 3066 reçus (et 7684 de réflexion) ; réflexion `low` ; 18 s ; arrêt : stop
- Diff audité : `v2/` de `3a7f87a` à `2dc0579` (9 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot fait coupure et recalc des tableaux plus hauts que la page dans le gabarit Typst, avec un contrat de compilation qui le vérifie, la mise à jour des cinq livres de référence et de deux tests. La logique principale semble correcte et couverte. Trois points interrogent : la duplication du gabarit dans les fichiers de référence (valeurs en dur), un cas limite du bloc de recalage en fin de page, et un `JOUR_SEMAINE` ajouté au test de sauvegarde sans changement visible du script ni assertion associée.

## Constats

**A1** — **[question]**, grille 7, `v2/tests/unitaires/sauvegarde-v2.test.js:183` ; le test fixe désormais `JOUR_SEMAINE: '5'` dans l'environnement du tirage NAS, mais aucun script d'exploitation n'apparaît dans le diff et aucune assertion ne porte sur un tirage hebdomadaire (seule la quotidienne est vérifiée, ligne 190). Si c'est la correction d'un défaut du script (jour de semaine mal déduit), le comportement correspondant n'est pas testé ; sinon la variable est inutile. Proposer d'éclaircir le besoin et, s'il y a un défaut, de le couvrir par une assertion.

**A2** — **[question]**, grille 4 (simplicité), `v2/tests/donnees/livre-de-reference/a4.typ:17`, `a5.typ:17`, `livre-de-poche.typ:17`, `tat-140x220.typ:17`, `tat-poche.typ:17` ; le nouveau code `amend-tableau` est recopié à la main dans les cinq livres de référence, avec des valeurs en dur (`700pt`, `23.2mm`, `476pt`…) qui doivent rester égales à ce que `grilleEnLignes` calcule pour chaque modèle. Si ces fichiers sont des données d'entrée attendues régénérées ou comparées au gabarit par un test, la dérive est impossible et le point est sans objet ; sinon, cinq copies à maintenir à la main sont une source de divergence silencieuse. Vérifier qu'un test compare le gabarit produit à ces fichiers, ou les faire générer.

**A3** — **[mineur]**, grille 6, `v2/domaine/miseEnPageLignes.js:359` ; dans la branche « coupé », le bloc de recalage a une hauteur `n * amend-pas - y` comprise dans `(pas/2, pas]`, calculée depuis la position `y` de fin de tableau. Si le tableau se termine tout en bas de sa dernière page, ce bloc insécable (`breakable: false`) peut ne pas y tenir et passer en haut de la page suivante, avec une hauteur calculée sur la page précédente : le contenu qui suit démarre alors décalé d'autant. Le contrat (`grille-en-lignes.test.js:266`) couvre le cas général mais pas cette limite. Proposer un cas de test où le tableau finit exactement au bas de la zone de texte.

**A4** — **[mineur]**, grille 7, `v2/tests/unitaires/miseEnPageLignes.test.js:178` ; l'expression régulière de vérification du `amend-tableau` est très lâche (`.*` deux fois, jusqu'au premier `breakable: false` venu) : elle confirme la présence du texte mais ne vérifie ni la condition de coupure (`h + amend-pas <= hauteurTexte`) ni le calcul de recalage. Le contrat de compilation couvre le comportement réel, mais ce test unitaire n'annonce pas ce qu'il vérifie. Serrer la regex sur la condition de hauteur au moins.

## Points de grille sans remarque
1, 2, 3, 5, 8, 9, 10

## Citations vérifiées par le script

- A1 : citations valides
- A2 : citations valides
- A3 : citations valides
- A4 : citations valides

## Réponse de Claude

- **A1. Faux.** Le script n'a pas de défaut : il lit le jour réel (`date +%u`, `v2/exploitation/nas/tirer-sauvegarde-v2.sh:116`) et le test le fixait déjà à 7 pour le cas du dimanche (assertion sur `hebdomadaires`, quelques lignes plus bas). C'est le test qui était fragile : lancé un vrai dimanche (le 06/12/2026), son premier tirage, sans jour fixé, créait aussi une hebdomadaire et faussait la liste attendue ensuite. Le jour est maintenant fixé à 5 par défaut ; le commentaire du test le dit.
- **A2. Sans objet.** Ces cinq fichiers ne sont pas recopiés à la main : ils sont produits par `MAJ_REFERENCE=1 node --test contrats/statiques/livre-de-reference.test.js` et comparés au signe près, à chaque passage des tests, à la source que l'export produit (en-tête du contrat). Une dérive fait échouer le contrat.
- **A3. Mesuré, pas de défaut.** Le bloc qui ne tient pas en bas de page passe en haut de la suivante, où sa hauteur est recalculée à sa nouvelle position (le contexte lit la position où il tombe) : une ligne entière, donc sur la grille. Balayage fait le 06/12/2026 avec le gabarit A5 du livre de référence et le compilateur Typst : 136 cas (0 à 33 lignes avant le tableau, quatre hauteurs de cellule, pour faire finir le tableau à toutes les hauteurs de la page), 40 paragraphes repérés après : aucun hors grille, aucun avertissement de convergence. Non ajouté aux tests (136 compilations) ; le contrat garde le cas général.
- **A4. Juste, corrigé.** Le test unitaire vérifie maintenant la condition de coupure (avec la hauteur de texte du modèle) et le calcul du recalage, à la lettre.

## Arbitrage de Sylvain

(À compléter.)
