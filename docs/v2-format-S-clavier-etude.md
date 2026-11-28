# amend.ink v2 : écrire sur téléphone, étude d'après Craft

Statut : **étude, maquette, puis page d'essai en ligne (`#/essai/clavier`, 28/11/2026) ; l'éditeur des documents n'est pas touché** (Sylvain, 28/11/2026 : « étudie et fais des maquettes, pas de dev »). Point de départ : deux captures de Craft sur iPhone envoyées par Sylvain, et la documentation de Craft. Maquette : https://claude.ai/artifact/ChctoMjjZZ6rmwvutwX4Qc (dans la session de Claude, hors du dépôt).

## Ce que fait Craft

- **En lecture** : rien de fixe, des pastilles translucides flottent sur le texte ; un crayon fait entrer en écriture.
- **En écriture** : le haut se réduit au retour et à une coche bleue ; une barre de six pictos est posée sur le clavier (insérer, « Aa », « ⋮ », indenter, coller, fermer le clavier). « Aa » ouvre un panneau de mise en forme.
- La taille du texte suit le réglage du système.

Craft est une application native : elle n'a pas la barre de Safari entre elle et le clavier.

## Ce que nous avons déjà

- **La barre fixe existe.** C'est celle de BlockNote pour téléphone (`.bn-mobile-formatting-toolbar`), affichée tant que le clavier est ouvert. BlockNote la pose **sur le clavier** ; nous l'avons remontée **sous le bandeau** le 12/11/2026 (`css.telephone.palette`), parce que Safari (iOS 26) empile sa pastille d'adresse et sa barre de saisie au-dessus du clavier. Elle est cachée pendant le défilement (13/11) ; son glissement latéral a été corrigé le 22/11.
- Elle porte **tous les boutons** sur une ligne et **défile de côté** : style du bloc, gras, italique, souligné, barré, exposant, surligner, retraits, lien, commenter, note.
- Docs emploie la même barre de BlockNote (même version, 0.57.0), avec ses boutons par défaut ; il ne la déplace pas et n'a ni panneau « Aa » ni bouton pour fermer le clavier.

## Ce que BlockNote permet

- La barre du téléphone prend n'importe quel composant de barre (`formattingToolbar`, API publique) : en choisir les boutons est de la **configuration**, comme nous le faisons déjà (`palette.js`).
- Un bouton qui ouvre un panneau : BlockNote le fait pour le style du bloc ; en mode téléphone (`UIModeContext`), les panneaux sortent de la barre sans retirer le focus au texte, donc sans fermer le clavier. Un panneau « Aa » à nous serait une **extension** par ce point, à vérifier sur un vrai iPhone.
- Fermer le clavier : retirer le focus à l'éditeur. Simple ; à vérifier sur un vrai iPhone aussi.

## Les variantes de la maquette

1. **La barre** : celle d'aujourd'hui ; une barre courte en haut (« Aa », gras, italique, note, commenter, puis fermer le clavier), sans défilement ; la même posée sur le clavier, avec ou sans la barre de Safari.
2. **Sortir de l'écriture** : le mot « Terminer », ou une coche.
3. **Le bandeau pendant qu'on écrit** : complet, ou réduit à la sortie.
4. **La taille du texte** : un curseur, pour juger ce que donnerait le réglage du système.

## Avis de Claude

- **Barre courte, en haut** : le meilleur rapport entre gain et risque. Elle supprime le défilement de côté, cause des défauts du 13 et du 22/11. Les boutons retenus dans la maquette sont une proposition : à choisir par Sylvain.
- **Sur le clavier** : seulement si amend.ink est un jour installée sur l'écran d'accueil ; dans Safari, elle s'empile sur la barre du navigateur, raison de la décision du 12/11.
- **La coche** : sans risque.
- **Le bandeau allégé** : à peser ; il cache les volets (plan, corrections, Margo) pendant qu'on écrit.
- **La taille du système** : à étudier à part (nos tailles sont en pixels, et le zoom à paliers existe).

## Non vérifié

Rien n'a été essayé sur un vrai téléphone : le clavier et la barre de Safari de la maquette sont dessinés. Les pictos de Craft sans libellé sont interprétés d'après les captures.

## La page d'essai (28/11/2026)

Sylvain : « lance une maquette en ligne selon tes préconisations pour que je la teste sur l'iPhone », « en prod sur le VPS mais sur une page isolée de test ».

- Adresse : `https://app.amend.ink/#/essai/clavier` (il faut être connecté). Aucun lien n'y mène ; rien n'est enregistré.
- Un éditeur BlockNote seul, sans document ni collaboration (`v2/adaptateurs/blocknote/essaiClavier.jsx`), avec la barre du téléphone de BlockNote, placée sous le bandeau comme dans un document.
- La barre : « Aa », gras, italique, surligner, lien, et à droite le bouton qui ferme le clavier. « Aa » déplie deux rangs : les styles de paragraphe (texte, titres 1 à 3, citation, liste, liste numérotée), puis souligné, barré, exposant et les retraits.
- « Terminer » est une coche, visible tant que le texte a le focus.
- Absents de l'essai, parce qu'ils demandent un document : la note de bas de page et le commentaire.

**Vérifié** dans Chromium (test de pile `contrats/pile/essai-clavier.test.js`) : la page, la coche, les six boutons, le panneau, le changement de style. **Non vérifié** : tout ce qui tient au vrai clavier d'un iPhone (la barre fixe, la tenue du clavier quand on touche un bouton ou le panneau, sa fermeture), que seul l'essai de Sylvain peut dire.

**Premier retour de Sylvain sur l'iPhone (28/11/2026)** : « il faudrait que la barre s'affiche en continu » ; précisé : elle disparaît pendant le défilement (le masquage du 13/11, repris sur la page). La page propose donc trois positions à comparer, par un choix sous le texte d'explication :

1. **Cachée pendant le défilement**, comme dans un document aujourd'hui.
2. **Toujours affichée, clavier ouvert** (par défaut) : la barre de BlockNote, sans masquage ; BlockNote la replace d'après la zone visible, ce qui donnait des à-coups dans Safari le 13/11.
3. **Dans le bandeau, en permanence** : la barre est une seconde ligne du bandeau, sans aucun replacement ; elle est là même clavier fermé. À voir sur l'iPhone : le bandeau lui-même peut sortir de l'écran quand Safari fait remonter la page à l'ouverture du clavier.

**Second retour de Sylvain (28/11/2026)**, après essai des trois positions : « possible de mettre simplement la barre dans le bandeau (option 3) uniquement quand le clavier est ouvert ? ». La troisième position devient donc : **dans le bandeau, clavier ouvert**, et c'est le choix par défaut de la page. La barre est une seconde ligne du bandeau tant que le texte a le focus ; elle disparaît avec la coche quand on termine. Elle n'est jamais replacée par un calcul, donc sans à-coup au défilement. Les deux autres positions restent pour comparer.

**Provisoire, retiré le 28/11/2026.** La page d'essai et son code ont été retirés quand la barre courte est passée dans l'éditeur des documents (voir plus bas).

### Essais du 28/11/2026 sur l'iPhone, suite

- La barre dans le bandeau, seulement pendant qu'on écrit : retenue par Sylvain (« la 3e option marche bien ») ; les deux autres positions sont retirées de la page d'essai.
- Le bandeau doit rester à l'écran, clavier ouvert, sans à-coups : la page tient dans la zone visible et le texte défile sous le bandeau (montage de Docs, `MainLayout`) ; « ça fonctionne » (Sylvain).
- « Bandeau titre clavier fermé / bandeau style clavier ouvert et se rapprochant plus de la vraie interface » : clavier fermé, le bandeau est celui d'un document (volet gauche, état, titre, « … », volet droit ; sans effet sur la page d'essai) ; pendant qu'on écrit, la barre de mise en forme prend sa place, avec « Terminer » en coche.
- À revoir si ce montage passe dans la page d'édition : le panneau « Aa » se referme quand le texte perd le focus ; le bouton du lien n'apparaît que sur une sélection (BlockNote).

### Portage dans les documents (28/11/2026, « Ok dev sur la prod »)

- **Format S, page d'un document** (`PageEditionS`) : la page tient dans la zone visible et le texte défile sous le bandeau (`css.telephone.cadre`). Clavier fermé, le bandeau est inchangé. Pendant qu'on écrit, la barre de mise en forme prend la place du titre, « Terminer » en coche à droite (`css.telephone.ecriture`, `terminerTelephone`).
- **La barre** (`Palette`, variante courte, `adaptateurs/blocknote`) : « Aa », gras, italique, surligner, lien (sur une sélection), commentaire, note de bas de page, « Corriger » (Margo). « Aa » déplie dessous les styles de paragraphe en boutons (les mêmes entrées que le choix déroulant de la palette) et le reste : souligné, barré, exposant, retraits. En Corriger, où la mise en forme n'est pas offerte, les boutons restants sont tous dans la barre, sans « Aa ».
- **Retiré** : la barre flottante du téléphone de BlockNote au format S, son calage sous le bandeau (`css.telephone.palette`), son masquage pendant le défilement (`useDefilementEnCours`, `paletteMobile.reapparitionMs`) et le contrat sur ses noms non documentés (`contrats/statiques/blocknote-mobile.test.js`). La page d'essai (`#/essai/clavier`) et son code.
- **Conséquence à juger sur l'iPhone** : pendant qu'on écrit, le menu « … », le plan et le bouton de la relecture (avec sa pastille, animée quand Margo travaille) ne sont plus à l'écran ; « Terminer » les ramène.
- **Non vérifié ici** (pas d'iPhone) : l'ouverture du clavier dans un vrai document, l'inertie du défilement du texte dans sa zone, le champ d'adresse d'un lien, la saisie d'un commentaire.
- **À juger aussi** : une image seule sélectionnée n'a pas de barre (décision du 16/11/2026) ; le bandeau montre alors la coche « Terminer » seule.
