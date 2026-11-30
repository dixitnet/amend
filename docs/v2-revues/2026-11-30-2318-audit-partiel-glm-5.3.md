# Audit partiel avant fusion (2026-11-30)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 597007 signes envoyés, 4548 reçus (et 24989 de réflexion) ; réflexion `low` ; 43 s ; arrêt : stop
- Diff audité : `v2/` de `b183cff` à `d6174c6` (19 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff ajoute l'outil « ajouter » (blocs entiers en suggestions, pour Margo et le connecteur Claude) et les numéros de page à premier numéro nul ou négatif. L'ensemble respecte le graphe des couches (les imports de `serveur.js` sont couverts par les exceptions accordées à l'adaptateur BlockNote), les traductions sont complétées dans les deux langues et les tests couvrent le nouveau comportement, y compris un test de pile. Les constats portent surtout sur une position d'insertion douteuse (« au tout début »), l'absence de bornes sur la taille des ajouts, et quelques redondances ou imprécisions de texte.

## Constats

**A1 — [question]** Grille 6 (correction), `v2/adaptateurs/blocknote/serveur.js:336` — Pour « au tout début du document » (`apres == null`), l'insertion se fait à la position 1 ; or, dans le schéma BlockNote, le premier `blockContainer` occupe les positions 0 à `nodeSize`, et la position 1 est *à l'intérieur* de ce premier bloc, où un `blockContainer` n'est pas un enfant valide (le contenu attendu est `blockGroup block*`). La position attendue serait 0. Le test unitaire (`v2/tests/services/margo.test.js:386`, « En exergue » attendu en tête) semble passer, ce qui suggère que je me trompe sur la structure — mais je n'en suis pas sûr : à vérifier sur un document réel (et sur un document dont le premier bloc est imbriqué), sinon corriger en `pos = 0`.

**A2 — [question]** Grille 5/6, `v2/application/serveur/margo.js:118` — Le schéma `ajouter` n'a ni `maxItems` sur `ajouts` ni `maxLength` sur `texte`, contrairement aux limites de lecture (`LECTURE_MAX_SIGNES`, `COMPTAGE_MAX`). Un appel peut poser une suggestion d'une taille arbitraire (coût IA déjà payé, mais taille de la mise à jour Yjs et du fil). Si `proposer` est borné pareillement, c'est un choix cohérent à documenter ; sinon, proposer des bornes.

**A3 — [mineur]** Grille 4, `v2/adaptateurs/blocknote/serveur.js:322` — Le paramètre `racine = 'doc'` de `suggererBlocs` n'est jamais varié par aucun appel ni test : option « au cas où ». Proposer de le retirer (fragment 'doc' en dur), comme le font visiblement les fonctions voisines.

**A4 — [question]** Grille 1/2, `v2/application/serveur/margo.js:57` et `v2/application/serveur/margo.js:721` — La couche application connaît les types de blocs de BlockNote (`paragraph`, `heading`, `props.level`, format JSON `content`/`styles`) et construit elle-même les blocs à poser. C'est une donnée et non un import, donc le lint passe, mais la connaissance du schéma de la fondation me semble relever de l'adaptateur (qui recevrait un format neutre). Si `ajouter_note` et `proposer` font déjà de même, c'est un choix établi à noter ; sinon, proposer de déplacer la table `TYPES_AJOUTABLES` et la construction des blocs dans l'adaptateur.

**A5 — [mineur]** Grille 4, `v2/domaine/miseEnPageLignes.js:296` et `v2/tests/donnees/livre-de-reference/a4.typ:3` — La fonction `numbering` est émise même quand le décalage est nul (`if n + 0 > 0 { str(n + 0) }`), ce qui ajoute du bruit dans tous les gabarits et fichiers de référence (le cas par défaut, `depart: 1`). Proposer de ne l'émettre que lorsque `decalage !== 0` (les fichiers de référence suivraient).

**A6 — [mineur]** Grille 9, `v2/i18n/fr.json:688` et `v2/i18n/en.json:688` — « Margo propose des paragraphes… » / « Margo is proposing new paragraphs… » : l'outil pose aussi des titres, des citations, des listes. Le texte est inexact ; proposer « Margo propose des ajouts… » / « Margo is adding to the text… ».

**A7 — [mineur]** Grille 7, `v2/contrats/pile/margo.test.js:214` — Le docstring de `suggererBlocs` (`v2/adaptateurs/blocknote/serveur.js:314` : « juste après un bloc de premier niveau ou imbriqué ») et le commentaire « Après une cellule de tableau : après le tableau » (`v2/application/serveur/margo.js:697`) annoncent le cas des blocs imbriqués, mais aucun test ne couvre un ajout après un bloc de liste ou de cellule. Ajouter un cas (unitaire suffirait).

**A8 — [mineur]** Grille 9/4, `v2/i18n/consignes/fr.json:10` et `v2/i18n/consignes/fr.json:68` — La liste des types (« paragraphe, titre1 à titre5, citation, liste, listeNumerotee, titre, sousTitre, legende, bibliographie ») est écrite deux fois en dur dans les consignes, en plus des clés de `TYPES_AJOUTABLES` : trois endroits à tenir synchrones. Au minimum le noter dans `margo.js` près de la table ; l'idéal serait de composer la consigne à partir des clés (en restant une phrase entière, pas un assemblage par morceaux).

## Points de grille sans remarque
2, 3, 5, 8, 10

## Citations vérifiées par le script

- A1 : citations valides
- A2 : citations valides
- A3 : citations valides
- A4 : citations valides
- A5 : citations valides
- A6 : citations valides
- A7 : citations valides
- A8 : citations valides

## Réponse de Claude

- **A1. Faux.** Dans le schéma de BlockNote, le document contient un `blockGroup`, qui contient les `blockContainer` : la position 1 est le début du `blockGroup`, juste avant le premier bloc, et la position 0 serait hors de lui. Le test de service le vérifie (« En exergue » arrive en tête, au premier niveau).
- **A2. Hors sujet, cohérent.** `proposer` et `ajouter_note` ne bornent pas non plus le nombre ni la longueur de leurs éléments : la limite est celle des garde-fous (écritures par heure, refus en série, sortie du modèle bornée), communs à tous les outils d'écriture.
- **A3. Faux.** Toutes les fonctions voisines de l'adaptateur (`suggererRemplacements`, `suggererNotes`, `blocsATexteDe`, `lireBlocs`) ont ce paramètre : la nouvelle suit la convention en place.
- **A4. Hors sujet, choix établi.** L'application construit déjà des blocs de BlockNote en JSON pour les outils (`commenter` pose `{ type: 'paragraph', content }`) ; c'est une donnée, sans import de la fondation. À reprendre ensemble si l'on veut un format neutre.
- **A5. Juste, corrigé.** La numérotation n'est écrite que si le premier numéro n'est pas 1 ; le livre de référence revient à l'identique, et un test le vérifie.
- **A6. Juste, corrigé.** « Margo propose des ajouts… » / « Margo is proposing additions… ».
- **A7. Juste, corrigé.** Le test de service ajoute aussi un élément de liste après un élément de liste, à sa suite et au même niveau.
- **A8. Juste, noté.** Une note près de la table rappelle de tenir les consignes à jour ensemble ; composer la consigne à partir des clés couperait une phrase entière en morceaux (règle des traductions).

## Arbitrage de Sylvain

(À compléter.)
