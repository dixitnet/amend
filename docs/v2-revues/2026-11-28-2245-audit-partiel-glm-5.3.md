# Audit partiel avant fusion (2026-11-28)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 680508 signes envoyés, 3762 reçus (et 15140 de réflexion) ; réflexion `low` ; 23 s ; arrêt : stop
- Diff audité : `v2/` de `b75ed57` à `a5ab9a4` (20 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce diff retire la page d'essai du clavier (`#/essai/clavier`) et met son montage en production au format S : barre de mise en forme courte posée dans le bandeau, panneau « Aa », cadre fixe suivant la zone visible. Le suivi des décisions (ADR 0008, `reglages.js`, catalogues) est cohérent et les textes d'essai sont proprement retirés des deux langues. Les constats portent surtout sur le mode Corriger au format S (contenu de la barre non vérifié, choix de style laissé dans une barre sans défilement), une dépendance à un nom de classe de BlockNote sans contrat, et le fait que ce lot touche plusieurs couches.

## Constats
1. **[important]** grille 6, `v2/adaptateurs/blocknote/index.jsx:300`-`311`, `v2/adaptateurs/blocknote/palette.js:44`-`50` — En mode Corriger au format S (`suggerer`), tous les boutons gardés vont dans la barre courte « sans panneau », y compris `blockTypeSelect` (le choix de style n'est retiré que par `partagerLaBarre`, non appelée dans cette branche) : sur 390 px, la barre risque de déborder (l'ancienne barre mobile de BlockNote défilait en largeur), et le sélecteur déroulant dans un bandeau contredit le choix fait en mode Éditer. Proposer de filtrer aussi `blockTypeSelect` en Corriger, ou d'appliquer `partagerLaBarre` dans les deux modes, et de le vérifier.
2. **[important]** grille 2 et 7, `v2/design/feuilles/telephone.css:71`, `v2/design/feuilles/telephone.css:79` — La barre courte en production est mise en forme par la classe `.bn-toolbar` de BlockNote, nom non documenté, alors que le contrat statique qui surveillait ce genre de dépendance (`contrats/statiques/blocknote-mobile.test.js`, supprimé) n'est pas remplacé : une montée de version qui renomme `.bn-toolbar` cassera silencieusement la barre du téléphone. Proposer un contrat vérifiant que la feuille de style livrée contient `.bn-toolbar`.
3. **[question]** grille 1 (règle 5), `v2/adaptateurs/blocknote/index.jsx:275`, `v2/application/client/Edition.jsx:585`, `v2/design/composants/PageEditionS.jsx:110` — Ce lot touche l'adaptateur, l'application, le design et l'i18n, ce que la règle 5 (« un lot ne touche qu'une couche ») interdit en principe. S'agit-il de plusieurs lots fusionnés dans un même diff, ou d'un lot unique ? Si c'est un lot unique, le redécouper à l'avenir.
4. **[mineur]** grille 4, `v2/adaptateurs/blocknote/index.jsx:283`, `v2/adaptateurs/blocknote/index.jsx:296` — `typesDeBloc(editeur, titres)` est calculé deux fois par rendu de `Palette` (une fois pour `boutons`, une fois pour `StylesDeParagraphe`). Calculer une fois et passer le résultat.
5. **[mineur]** grille 6, `v2/adaptateurs/blocknote/index.jsx:282` — Si les blocs sélectionnés sont tous des images, `Palette` rend `null` même en barre courte : au format S pendant qu'on écrit, le bandeau reste en mode écriture (titre caché, coche seule) mais sans barre. Vérifier le rendu dans ce cas et soit garder une barre vide, soit rendre le bandeau du document.
6. **[question]** grille 6, `v2/adaptateurs/blocknote/index.jsx:257` — `editeur.updateBlock(b, { type: x.type, props: x.props ?? {} })` : passer `props: {}` remplace-t-il les props existantes du bloc (alignement, niveau…) ou les fusionne-t-il ? Si c'est un remplacement, changer un paragraphe aligné à droite en « Titre 1 » puis revenir perd l'alignement. À vérifier contre le comportement du sélecteur déroulant de BlockNote, qui sert de référence.
7. **[mineur]** grille 7, `v2/contrats/pile/telephone.test.js:240`-`299` — Le nouveau test couvre bien la barre en mode Éditer, mais aucun test ne vérifie le contenu de la barre courte en mode Corriger (quels boutons, pas de « Aa », pas de débordement), alors que c'est une branche distincte du code (constat 1).

## Points de grille sans remarque
5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides
- 7 : citations valides

## Réponse de Claude

1. **Faux, mais test ajouté.** En Corriger, les boutons viennent de `boutonsGardesEnSuggestion`, qui retire déjà toute la mise en forme, `blockTypeSelect` compris (`palette.js`, `BOUTONS_DE_FORME`) : la barre n'a ni choix du style, ni gras, ni lien. Le test du correcteur au format S le vérifie maintenant (ni « Aa », ni « Gras », pas de panneau, pas de défilement de côté).
2. **Juste, corrigé.** Nouveau contrat `contrats/statiques/blocknote-barre.test.js` : la feuille livrée par BlockNote contient `.bn-toolbar`, et la feuille du téléphone s'y appuie toujours.
3. **Lot unique, sur demande de Sylvain (« Ok dev sur la prod »), commité par couche.** Le portage demande, ensemble, la place dans le bandeau (design), la barre courte (adaptateur) et leur branchement (application) : aucune des trois parties ne vaut seule, et la fusion partielle laisserait le format S sans barre. Les trois commits suivent les couches (design, adaptateur, application et tests). La règle 5 admet l'adaptateur concerné avec une couche ; l'écart ici est le design, signalé à Sylvain dans le compte rendu.
4. **Juste, corrigé.** Les types de bloc sont calculés une fois par rendu.
5. **Juste, comportement gardé et noté.** Une image seule sélectionnée n'a pas de menu (décision du 16/11/2026) : le bandeau montre alors la coche « Terminer » seule, ce qui laisse la sortie de l'écriture à portée ; la barre revient dès que le curseur retourne dans le texte. Noté dans l'étude comme point à juger sur l'iPhone.
6. **Vérifié, aligné.** Le choix déroulant de BlockNote appelle `updateBlock(bloc, { type, props })` avec les propriétés de l'entrée, dans une transaction (`blocknote-react.js`, `BlockTypeSelect`) : `updateBlock` fusionne les propriétés données. Notre bouton fait maintenant exactement le même appel, transaction comprise.
7. **Juste, corrigé.** Voir le point 1 : la branche Corriger de la barre courte a son test.

## Arbitrage de Sylvain

(À compléter.)
