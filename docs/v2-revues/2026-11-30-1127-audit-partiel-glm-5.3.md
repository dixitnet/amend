# Audit partiel avant fusion (2026-11-30)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 573630 signes envoyés, 2867 reçus (et 19082 de réflexion) ; réflexion `low` ; 55 s ; arrêt : stop
- Diff audité : `v2/` de `26151d6` à `608bbb2` (23 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff inverse le réglage « lignes par page » en « marge de pied » (décision du 30/11/2026) et aligne les images sur la grille sans ligne de blanc. Le cœur du changement (déduction du nombre de lignes, conversion des modèles existants, gabarit Typst) est cohérent et bien testé, y compris un nouveau contrat de compilation qui mesure les positions réelles. Je ne relève aucun défaut grave : deux points de logique en cas limite, une question sur la boucle de conversion du serveur, et une documentation (ADR) non mise à jour avec le renversement.

## Constats
1. **[mineur]**, grille 6 (cas limite), `v2/domaine/miseEnPage.js:198-200` et `v2/domaine/miseEnPageLignes.js:150-152` — quand un modèle porte à la fois `marges.bas` et `grille.lignes`, `completerModele` supprime `lignes` sans signal et `grilleEnLignes` ignore `g.lignes` dès que `bas` est fini : le `lignes` enregistré est silencieusement écarté, sans qu'on sache si c'était voulu (incohérence de données). Proposer : soit documenter ce comportement dans un test (aucun ne couvre le cas « les deux présents »), soit faire gagner `lignes` tant qu'il est présent.
2. **[question]**, grille 6, `v2/application/serveur/comptes-modeles.js:288-289` — la boucle de conversion appelle `valeursEnLignes(m.valeurs, …)` pour un modèle déjà compté en lignes (`estEnLignes` vrai) : je ne peux pas vérifier dans le diff que cette fonction est un passage direct pour un modèle en lignes (et non une conversion depuis les points). Si elle transforme, la marge de pied posée ensuite par `completerModele` pourrait être calculée sur de mauvaises mesures. À vérifier (le test `modeles.test.js:362-375` ne couvre que le cas « en points »).
3. **[mineur]**, grille 6, `v2/domaine/miseEnPageLignes.js:124-125` — `margeBasPourLignesEnBriques` arrondit la marge de pied vers le bas à 0,1 mm : le pied réellement composé d'un modèle converti diffère donc de jusqu'à 0,1 mm de celui d'avant le 30/11 (le test `miseEnPage.test.js:200` compare la marge recalculée depuis `lignes`, pas la valeur posée). Écart infime, mais l'arrondi « au plus proche » préserverait exactement l'ancienne page ; à confirmer que « vers le bas » est un choix.
4. **[mineur]**, grille 1 (documentation des décisions), `v2/design/reglagesLivre.js:100-101` — le renversement du 30/11/2026 (« la marge de pied : le nombre de lignes s'en déduit ») contredit la table de l'ADR 0008 (`livre.reglables` : « lignes par page à la place de la marge basse », 27/11/2026) et l'ADR 0011, non mises à jour dans ce diff. Les valeurs `bas` posées (26,8, 27,7…) sont des conversions mécaniques de décisions existantes, mais la décision du 30/11 de Sylvain devrait être inscrite dans la table des réglages décidés.

## Points de grille sans remarque
2, 3, 5, 7 (couverture bonne, y compris un nouveau contrat de pile et un test de compilation mesuré), 8, 9, 10.

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

1. **Juste, documenté par un test.** Voulu : la marge de pied est le réglage depuis le 30/11/2026 ; un modèle qui porterait les deux (donnée incohérente) est lu par sa marge de pied, et `completerModele` retire le nombre de lignes. Le test le dit (`miseEnPage.test.js`).
2. **Faux.** `valeursEnLignes` rend les valeurs telles quelles pour un modèle déjà en lignes (`domaine/migrationModeles.js`, première ligne : `if (estEnLignes(valeurs)) return valeurs`) ; la marge de pied est calculée par `completerModele` sur les mesures du modèle lui-même.
3. **Faux.** L'arrondi vers le bas est voulu : il laisse au plus 0,1 mm (0,28 pt) de plus à la zone de texte, moins qu'un pas, donc le même nombre de lignes ; et la marge réellement composée se calcule à partir des lignes (`grilleEnLignes`), si bien qu'elle est exactement celle d'avant. Le test vérifie la marge réelle (écart inférieur à 10⁻⁹ mm), et le livre de référence est inchangé, au signe près.
4. **Juste, corrigé.** La ligne `livre.reglables` de l'ADR 0008 inscrit la décision du 30/11/2026 (texte et colonne « Décision »). L'ADR 0011 ne parle que d'un ancien correctif du gabarit en points, retiré : rien à changer.

## Arbitrage de Sylvain

(À compléter.)
