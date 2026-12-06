# Audit partiel avant fusion (2026-12-06)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 603526 signes envoyés, 1997 reçus (et 2039 de réflexion) ; réflexion `low` ; 8 s ; arrêt : stop
- Diff audité : `v2/` de `e2fcf78` à `62776cc` (7 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff ajoute une règle Typst (texte des cellules de tableau à un point de moins que le texte courant) dans le gabarit du domaine, recopie la même ligne dans les cinq fichiers de référence des tests, et couvre le changement par un test unitaire. Le changement est petit, cohérent entre le gabarit et les références, et testé. Le principal point à vérifier est la trace de la décision de Sylvain dans l'ADR 0008, et un cas limite sur les petits corps.

## Constats
1. **[important]** Grille 1/9 (design décidé), `v2/domaine/miseEnPageLignes.js:367` — la taille de police des cellules de tableau (`g.corps - 1`) est une valeur de design fixée dans le code du domaine ; le commentaire cite la décision de Sylvain du 06/12/2026, mais elle ne figure pas dans la table « Réglages décidés » de l'ADR 0008 fournie (contrairement aux autres réglages `livre.*` comme `livre.modeles`, `livre.surlignage`). Le contrat statique `contrats/statiques/design-decide.test.js` est censé vérifier la concordance code / table. Proposer d'inscrire ce réglage (par exemple `livre.tableaux`) dans la table de l'ADR 0008, ou de confirmer qu'il l'a déjà été dans une version non fournie.
2. **[mineur]** Grille 6 (cas limite), `v2/domaine/miseEnPageLignes.js:367` — `g.corps - 1` n'a pas de plancher : avec le corps minimal du catalogue (`livre.reglables` : 5 pt), les cellules passeraient à 4 pt, vraisemblablement illisible. Vérifier si un plancher (ou un arrondi au demi-point) est souhaité, ou noter que 4 pt est accepté.
3. **[question]** Grille 7, `v2/tests/unitaires/miseEnPageLignes.test.js:359` — le test couvre un corps entier (11) et un corps au demi-point (12,5), mais pas un corps à quart de point (par ex. 12,25 → 11,25 pt) : le formatage de `pt()` sur des valeurs fractionnaires arbitraires n'est pas garanti par ce test. Confirmer que `pt()` rend ces valeurs telles quelles, ou ajouter un cas.

## Points de grille sans remarque
1 (arêtes du graphe : le domaine n'importe rien), 2, 3, 5, 8, 10.

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

(Pour chaque constat : *juste* et corrigé, *faux* avec la preuve, *hors sujet*, ou *question pour Sylvain*.)

1. *Faux pour le contrat, question pour Sylvain sur la forme.* La table de l'ADR 0008 et son contrat portent les réglages de `v2/design/reglages.js` ; cette règle est une constante du gabarit, dans le domaine, comme le noir des filets de tableau (30/11/2026), qui n'y figure pas non plus. La décision est citée dans le code et au journal (06/12/2026). Si Sylvain préfère la voir aussi dans l'ADR 0008, c'est une ligne à ajouter.
2. *Question pour Sylvain.* La règle est appliquée à la lettre (« 1 point de moins ») ; au corps minimal permis (5 pt), les cellules seraient à 4 pt. Pas de plancher inventé : à décider si un modèle réel s'en approche.
3. *Juste, corrigé.* Cas à 12,25 pt ajouté au test : `pt()` rend 11,25 pt.


## Arbitrage de Sylvain

(À compléter.)
