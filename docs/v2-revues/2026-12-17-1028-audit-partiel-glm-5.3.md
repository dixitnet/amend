# Audit partiel avant fusion (2026-12-17)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 672064 signes envoyés, 2490 reçus (et 7804 de réflexion) ; réflexion `low` ; 84 s ; arrêt : stop
- Diff audité : `v2/` de `d87a245` à `fd64f95` (7 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot ajoute la prise en compte des mises en forme proposées (`y-attributed-format`) dans la liste des suggestions, avec carte, acceptation/refus, traductions et tests (unitaires et de pile). L'architecture est respectée (adaptateur BlockNote, exception `@y/y` autorisée, i18n par catalogues, `Intl` pour la liste). Les constats portent sur des cas limites de couverture et une incohérence de repli dans les traductions de noms de formats.

## Constats
1. **[mineur]** Traductions — `v2/i18n/en.json:171`, `v2/i18n/fr.json:171` : le cas `other` de `nomFormat` affiche en anglais le nom interne brut (`other {other}` : « code », « textColor »…), tandis que le français affiche « autre ». Un nom de style du schéma non prévu fuiterait donc en anglais. Proposer un libellé générique identique dans les deux langues (ou lister les styles réellement possibles du schéma retenu).
2. **[question]** Tests — `v2/tests/unitaires/blocknote-suggestions.test.js:219` : le commentaire de `v2/adaptateurs/blocknote/suggestions.js:229-230` affirme que, sur un texte ajouté, la mise en forme « suit l'ajout » ; le test vérifie seulement qu'une seule ligne « ajout » est produite, pas qu'accepter cet ajout applique bien la mise en forme. Un test de pile (accepter un ajout portant un format) confirmerait la claim.
3. **[question]** Correction — `v2/adaptateurs/blocknote/suggestions.js:233` : la marque de format est ignorée si le texte porte aussi une marque d'insertion ou de suppression (`!m`). Pour une suppression, la mise en forme disparaît de la liste : refuser la suppression restaure-t-il le texte avec son format d'origine ? Aucun test ne couvre ce cas ; à vérifier ou documenter.
4. **[mineur]** Correction — `v2/adaptateurs/blocknote/suggestions.js:238` : l'auteur de repli est pris dans la table `format` du premier nom trié (`noms.flatMap(...)[0]`), qui peut être un autre auteur que celui de la marque si plusieurs formats d'auteurs différents coexistent sur le même passage. Cas rare ; le prendre dans `userIds` d'abord (c'est fait) suffit sans doute, mais le repli pourrait désigner un auteur qui n'a pas proposé ce format.
5. **[mineur]** Simplicité — `v2/adaptateurs/blocknote/suggestions.js:342` : `delete g.bloc` après construction est un artifice pour faire disparaître un champ interne de l'objet rendu ; construire directement les lignes sans `bloc` (ou le garder, non énumérable comme `horsListe`) serait plus net.

## Points de grille sans remarque
1, 2, 3, 5, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. **Faux.** `other {other}` affiche le mot « other », pas le nom interne : ICU ne recopie jamais la valeur de la variable dans le cas `other`. Français « autre », anglais « other » : même sens dans les deux langues. Et la liste n'admet que les formats du schéma et le lien, tous nommés.
2. **Hors sujet.** Le lot ne change rien à l'ajout : il en avait déjà une ligne, il évite seulement qu'une seconde ligne « mise en forme » la double. Accepter un ajout l'applique avec tout son contenu, comme avant (tests de relecture inchangés et au vert).
3. **Hors sujet**, même raison : la suppression proposée et son refus sont inchangés par le lot.
4. **Juste, accepté tel quel.** Le repli ne sert que si la marque n'a pas d'auteur (`userIds` vide) ; la table des formats est alors la seule source. Plusieurs auteurs sur un même passage restent un cas théorique ; au pire, le nom affiché est celui d'un autre correcteur du passage.
5. **Juste, corrigé** : les lignes sont rendues sans le champ interne (`map` qui l'écarte), plus de `delete`.

## Arbitrage de Sylvain

(À compléter.)
