# Audit partiel avant fusion (2026-11-28)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 573694 signes envoyés, 3112 reçus (et 9099 de réflexion) ; réflexion `low` ; 15 s ; arrêt : stop
- Diff audité : `v2/` de `5da18b7` à `9e505b3` (13 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce diff ajoute une page d'essai isolée (`#/essai/clavier`) pour tester sur iPhone une barre de mise en forme courte, avec son composant d'adaptateur BlockNote, sa page de présentation, sa feuille de style, ses réglages et ses traductions. L'ensemble respecte en général le graphe des couches et les réglages décidés sont bien inscrits dans l'ADR 0008. Les remarques portent surtout sur le placement du composant dans l'adaptateur, des mémoïsations qui figent les traductions, et le comportement de `toggleStyles` sur nos styles à nous.

## Constats
1. **[question]** Grille 1 (couches), `v2/adaptateurs/blocknote/essaiClavier.jsx:129` — L'adaptateur BlockNote est défini comme « une façade en très peu de code » ; ici il porte un composant de page complet (151 lignes, barre, panneau, boutons). L'application ne pouvant pas importer BlockNote directement, l'adaptateur est peut-être le seul emplacement conforme, mais une extension BlockNote (`v2/extensions/`) semblerait plus proche du rôle de la couche 3. À trancher avec Sylvain ou à documenter.
2. **[mineur]** Grille 6 et 9, `v2/application/client/EssaiClavier.jsx:19-47` — `contenu` et `textes` sont mémoïsés avec un tableau de dépendances vide alors qu'ils appellent `t` : si la langue d'interface change sans rechargement, la page garde les textes de départ. Proposer de mettre `t` (ou la langue) dans les dépendances, ou de documenter que la page est figée à sa langue d'ouverture.
3. **[question]** Grille 6, `v2/adaptateurs/blocknote/essaiClavier.jsx:50` — `editeur.toggleStyles({ [nom]: true })` : vérifier que passer la valeur `true` bascule bien le style (le retire s'il est déjà actif) et non qu'il l'active seulement ; le test (`contrats/pile/essai-clavier.test.js`) ne couvre pas le retrait du surlignage ou de l'exposant. Si le comportement est correct, ajouter un test qui le prouve.
4. **[question]** Grille 5, `v2/application/client/App.jsx:141` — La page d'essai est routée avant les contrôles visibles dans le diff : est-elle accessible sans compte connecté, et sera-t-elle livrée en production ? Le test se connecte (`contrats/pile/essai-clavier.test.js:23`), ce qui suggère qu'un compte est requis, mais rien dans le diff ne le garantit. À confirmer ; si la page doit partir après l'essai, noter sa date de retrait (comme un correctif temporaire, § 4).
5. **[mineur]** Grille 6, `v2/adaptateurs/blocknote/essaiClavier.jsx:69` — `updateBlock(b, { type: s.type, props: s.level ? { level: s.level } : {} })` : lors du passage d'un titre vers « Texte » ou « Citation », vérifier que les propriétés héritées (niveau, retrait de liste) sont bien écrasées par BlockNote ; le test ne couvre que le passage vers « Titre 1 » (`contrats/pile/essai-clavier.test.js:56`). Un test de retour vers « Texte » leverait le doute.

## Points de grille sans remarque
3 (redondance amont : la barre réutilise les boutons de BlockNote), 4 en partie (code mort : rien vu), 7 (tests présents et vérifiant ce qu'ils annoncent, hors lacunes citées), 8 (typographie et échappements Unicode corrects dans les catalogues), 10 (aucune dépendance nouvelle).

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. **Réponse, documenté.** L'adaptateur est le seul endroit qui peut importer BlockNote et monter un éditeur (règle 2 ; une extension passe par les points d'extension d'un éditeur déjà monté, elle n'en crée pas). C'est du code d'essai, provisoire : l'étude dit maintenant qu'il est à retirer une fois l'essai jugé, la barre courte passant alors dans l'éditeur des documents ou étant abandonnée.
2. **Voulu.** La langue de l'interface est fixée au chargement de la page (`t.langue`, `commun.js`) : en changer recharge l'application. Les textes mémoïsés ne peuvent pas devenir faux en cours de route.
3. **Faux.** `toggleStyles` bascule : c'est l'appel même du bouton « Surligner » de l'éditeur des documents (`BoutonDeStyle`, `adaptateurs/blocknote/index.jsx`), dont le test de pile `editeur.test.js` (« surligner ») pose puis retire le style.
4. **Réponse.** Il faut être connecté : `App.jsx` ne rend une page visée qu'après avoir obtenu la personne (l'écran de connexion vient avant), et la page n'appelle aucune route du serveur. Elle part en production à la demande de Sylvain (« en prod sur le VPS mais sur une page isolée de test »), sans lien vers elle. Son retrait est noté dans l'étude (voir 1).
5. **Juste, test ajouté.** Le retour de « Titre 1 » à « Texte » est vérifié : le bloc redevient un paragraphe.

## Arbitrage de Sylvain

(À compléter.)
