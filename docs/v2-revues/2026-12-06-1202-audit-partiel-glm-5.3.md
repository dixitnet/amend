# Audit partiel avant fusion (2026-12-06)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 589254 signes envoyés, 3423 reçus (et 13307 de réflexion) ; réflexion `low` ; 30 s ; arrêt : stop
- Diff audité : `v2/` de `31a5061` à `6f24a2e` (15 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce lot ouvre les quatre alignements à chaque style du modèle de livre, détache la citation de la justification du texte, et reprend une fois les modèles enregistrés pour que les PDF ne changent pas. L'ensemble est cohérent, testé (unitaires, services, pile) et traduit dans les deux catalogues. Les points relevés sont surtout des vérifications de portée et de complétude : la fonction `option` dans le résumé, la place de l'alignement du texte courant dans la fiche, la règle CSS du « justifié » par bloc, et la mise à jour de la table de l'ADR 0008.

## Constats
1. **[question]** Grille 6 (correction), `v2/application/client/ficheModele.js:160` — le résumé appelle `option(…)` et lit `nom`, sans que le diff montre leur définition ou leur import dans `lectureDeLaFiche` (qui reçoit `optionsDe`, pas `option`). Si `option` n'existe pas déjà dans ce fichier, c'est une erreur à l'exécution. À vérifier dans le fichier complet.
2. **[question]** Grille 6 (correction), `v2/application/client/ficheModele.js:64` et `v2/application/client/ficheModele.js:99` — l'alignement est ajouté au gabarit de chaque style (ligne 64) et, pour le texte courant, une seconde fois dans la rubrique « Paragraphes » (ligne 99). Si la boucle des styles de `rubriquesDeLaFiche` inclut « texte », le réglage paraît deux fois dans la fiche. À vérifier ; sinon rien à faire.
3. **[question]** Grille 7 (tests), `v2/design/feuilles/apercu-modele.css:98` — le diff ajoute les règles CSS de `[data-centre]` et `[data-droite]` par bloc, mais `planDePage` pose désormais aussi `data-justifie` sur n'importe quel style (`v2/application/client/ficheModele.js:312`), alors qu'avant seul le bloc citation pouvait l'être. Si `.amend-apercu [data-justifie]` n'existe pas déjà dans la feuille, l'aperçu d'un style justifié est faux, et aucun test ne le couvre (le test de pile ne vérifie que `data-droite`, `v2/contrats/pile/exports.test.js:165`). À vérifier et, le cas échéant, ajouter la règle et un test.
4. **[mineur]** Grille 1 (couches / design décidé), `v2/design/reglagesLivre.js:90` — les options d'alignement de `livre.reglables` passent de deux à quatre pour tous les styles, texte courant compris. Le commentaire cite Sylvain (06/12/2026), mais la table « Réglages décidés » de l'ADR 0008, qui décrit `livre.reglables`, n'est pas mise à jour dans ce diff ; la règle 18 veut que chaque réglage décidé y soit noté. Proposer la mise à jour de la ligne `livre.reglables` (et le cas échéant du registre) dans le même lot.
5. **[mineur]** Grille 6 (correction), `v2/domaine/migrationModeles.js:488` — si `styles.citation` est absent d'un modèle en lignes (objet `citation` indéfini), la fonction rend `{ ...undefined, alignement: 'justifie' }`, c'est-à-dire une citation réduite à son alignement, sans corps ni blancs. Si `estEnLignes` garantit la présence de tous les styles, rien à faire ; sinon, compléter via `completerModele` avant la reprise.
6. **[mineur]** Grille 7 (tests), `v2/tests/services/modeles.test.js:396` — le test remet `modeles.citationsReprises` à `null` pour rejouer la reprise ; en cas d'échec avant la fin, le réglage reste `null` et le test suivant qui appelle `reprendreModeles` reprendrait des modèles déjà repris (sans effet grâce à `citationSelonLeTexte`, mais le journal du serveur de test s'en trouve faussé). Un `finally` qui relance la reprise suffirait.

## Points de grille sans remarque
2, 3, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides

## Réponse de Claude

(Pour chaque constat : *juste* et corrigé, *faux* avec la preuve, *hors sujet*, ou *question pour Sylvain*.)

1. *Faux.* `option` est définie dans `lectureDeLaFiche` juste avant `resumeDuStyle` (`const option = (cle, v) => optionsDe(cle)?.[v]?.() ?? String(v)`), et `nom` est le premier paramètre de `resumeDuStyle`. Le test de pile lit ce résumé (« Inter, 13 pt, italique, à droite »).
2. *Faux.* `STYLES`, que parcourt la rubrique des styles, ne contient pas « texte » (titre, sous-titre, titres 1 à 5, citation, bibliographie, légende) : l'alignement du texte courant n'est qu'à la ligne « Paragraphes ».
3. *Faux pour la règle, juste pour le test.* La règle existe déjà : `.amend-apercu-bloc[data-justifie] { text-align: justify }` (réglage `css.apercu.blocs`), elle servait à la citation et vaut pour tout bloc. Pas de test de pile ajouté pour le justifié d'un bloc : même mécanisme que `data-droite`, qui est vérifié.
4. *Juste, corrigé.* La ligne `livre.reglables` de l'ADR 0008 porte la décision du 06/12/2026 et sa citation.
5. *Juste, corrigé.* `citationSelonLeTexte` ne reprend rien quand le modèle n'a pas de style de citation enregistré (il vient alors du modèle du code, déjà justifié) ; cas ajouté au test unitaire.
6. *Juste, corrigé.* Le `finally` du test remet le réglage `modeles.citationsReprises` à vrai.


## Arbitrage de Sylvain

(À compléter.)
