# Campagne de test de la v2, 2026-11-30 (629a71b)

**Aucune régression.**

Défauts connus toujours là : 6. Défauts connus qui passent maintenant : 0. À qualifier (combinaison jamais passée au bilan) : 0. Scénarios hors référence : 0. Scénarios de la référence non joués : 0.

## Tableau

Scénarios passés sur scénarios joués (hors diagnostics et sans objet), par famille ; entre parenthèses, les scripts en panne.

| Famille | chromium/S | firefox/S | webkit/S |
| --- | --- | --- | --- |
| commentaires | 15/15 | 15/15 | 15/15 |
| complements | 9/9 | 9/9 | 7/10 (1) |
| correcteurs | 14/14 | 14/14 | 14/14 |
| editeur | 15/15 | 15/15 | 15/15 |
| historique | – | – | – |
| robustesse | 6/6 | 6/6 | 6/6 |
| roles | 4/4 | 4/4 | 4/4 |
| suivi | 20/21 | 20/21 | 20/21 |
| **Total** | 83/84 | 83/84 | 81/85 (1) |

## Défauts connus toujours là (6)

Suivis dans la référence, avec leur issue.

- **3 fois**, echoue : Accepter « … » » : RIEN
  - où : chromium/S, firefox/S, webkit/S
  - scénarios : B10
- **2 fois**, echoue : texte : « … »
  - où : webkit/S
  - scénarios : H4, H5
- **1 fois**, panne : exception : locator.click: Timeout Nms exceeded. (gestes.mjs:N)
  - où : webkit/S
  - scénarios : H6

## Matrice

✔ passé, ✖ échoué, ≈ instable, ⚠ script en panne, · diagnostic ou sans objet, vide : non joué.

| Scénario | chromium/S | firefox/S | webkit/S |
| --- | :-: | :-: | :-: |
| commentaires : D1 Carla (correctrice) crée un commentaire | ✔ | ✔ | ✔ |
| commentaires : D1 Carla modifie son message | ✔ | ✔ | ✔ |
| commentaires : D1 Edith répond par l’interface ; Paule voit la réponse dans le fil | ✔ | ✔ | ✔ |
| commentaires : D1 Edith supprime sa réponse | ✔ | ✔ | ✔ |
| commentaires : D1 Paule (éditrice) crée un commentaire : l’ancre chez Edith et Carla, pas  | ✔ | ✔ | ✔ |
| commentaires : D1 Paule réagit au message de Carla | ✔ | ✔ | ✔ |
| commentaires : D2 Carla supprime son fil (son seul message) | ✔ | ✔ | ✔ |
| commentaires : D2 le fil reste à qui l’a ouvert (Q4) : Carla supprime son premier message  | ✔ | ✔ | ✔ |
| commentaires : D2 Paule résout par l’interface : l’ancre disparaît chez tous | ✔ | ✔ | ✔ |
| commentaires : D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir | ✔ | ✔ | ✔ |
| commentaires : D2 rouvrir un fil résolu | ✔ | ✔ | ✔ |
| commentaires : D3 commenter un mot, puis Carla le remplace en suggestion ; Paule accepte | ✔ | ✔ | ✔ |
| commentaires : D3 commenter un mot, puis Paule le remplace en direct | ✔ | ✔ | ✔ |
| commentaires : D3 commenter un passage, puis Paule le supprime | ✔ | ✔ | ✔ |
| commentaires : D4 commenter une sélection à cheval sur deux paragraphes : le message (Q3) | ✔ | ✔ | ✔ |
| complements : H1 (P19) Carla propose ; Paule tape ailleurs en direct : la suggestion reste | ✔ | ✔ | ✔ |
| complements : H10 (P24) « deux:points » ouvre-t-il le sélecteur d’émojis ? | ✔ | ✔ | ✔ |
| complements : H11 (P18) recette : en suivi, supprimer un paragraphe par double-clic et Sup | ✔ | ✔ | ✔ |
| complements : H12 (P18) recette : la même suppression, puis refuser, puis rebasculer | ✔ | ✔ | ✔ |
| complements : H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on atte | · | · | · |
| complements : H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith ta | · | · | · |
| complements : H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT ell | · | · | · |
| complements : H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accept | · | · | · |
| complements : H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs a | · | · | · |
| complements : H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferm | · | · | · |
| complements : H2 (P19) Paule fait une suggestion, l’arrête, puis tape ailleurs : la sugges | ✔ | ✔ | ✔ |
| complements : H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et S | · | · | · |
| complements : H3 (P19) Carla propose ; Paule active le suivi puis recharge : la suggestion | ✔ | ✔ | ✔ |
| complements : H4 (P22) clic au bout de la dernière ligne, sans rien avant (témoin) | ✔ | ✔ | ✖ |
| complements : H5 (P22) clic au bout de la dernière ligne, après une bascule du suivi | ✔ | ✔ | ✖ |
| complements : H6 (P22) clic au bout de la dernière ligne, après la fermeture de l’historiq | · | · | ⚠ |
| complements : H7 (P21) restaurer une version : confirmation ? l’état d’avant est-il gardé  | · | · | · |
| complements : H8 (P23) instantanés : combien après deux minutes de travail, et « Version a | · | · | · |
| complements : H9 (P16) la lectrice rattrape-t-elle deux éditeurs qui tapent au même endroi | ✔ | ✔ | ✔ |
| correcteurs : C1 ajout à la fin | ✔ | ✔ | ✔ |
| correcteurs : C1 ajout au début | ✔ | ✔ | ✔ |
| correcteurs : C1 ajout au milieu (un mot) | ✔ | ✔ | ✔ |
| correcteurs : C1 ajout au milieu (une phrase, défaut d’affichage connu) | ✔ | ✔ | ✔ |
| correcteurs : C1 remplacement à la fin | ✔ | ✔ | ✔ |
| correcteurs : C1 remplacement au début | ✔ | ✔ | ✔ |
| correcteurs : C1 remplacement au milieu | ✔ | ✔ | ✔ |
| correcteurs : C1 suppression à la fin | ✔ | ✔ | ✔ |
| correcteurs : C1 suppression au début | ✔ | ✔ | ✔ |
| correcteurs : C1 suppression au milieu | ✔ | ✔ | ✔ |
| correcteurs : C2 deux correcteurs au même endroit, en même temps | · | · | · |
| correcteurs : C2 une suggestion sur une suggestion (Cyril corrige l’ajout de Carla) | ✔ | ✔ | ✔ |
| correcteurs : C3 nouveau paragraphe proposé | ✔ | ✔ | ✔ |
| correcteurs : C3 paragraphe entier supprimé proposé : refusé à cheval, accepté vidé | ✔ | ✔ | ✔ |
| correcteurs : C4 Paule arbitre pendant que Carla continue d’écrire | ✔ | ✔ | ✔ |
| editeur : A1 Annuler et Rétablir : Paule n’annule que ce qu’elle a fait | ✔ | ✔ | ✔ |
| editeur : A1 frappe, Entrée, puis Retour arrière en début de paragraphe (fusion) | ✔ | ✔ | ✔ |
| editeur : A1 gras et italique (Ctrl+B, Ctrl+I) | ✔ | ✔ | ✔ |
| editeur : A1 titre et liste par les raccourcis « # » et « - » | ✔ | ✔ | ✔ |
| editeur : A2 collage de 10 000 signes | ✔ | ✔ | ✔ |
| editeur : A2 collage de 100 000 signes | ✔ | ✔ | ✔ |
| editeur : A2 collage de texte brut sur plusieurs lignes | ✔ | ✔ | ✔ |
| editeur : A2 collage HTML d’un traitement de texte | ✔ | ✔ | ✔ |
| editeur : A3 en Corriger, la typographie à la frappe est coupée : la frappe reste telle qu | ✔ | ✔ | ✔ |
| editeur : A3 typographie à la frappe | ✔ | ✔ | ✔ |
| editeur : A3 typographie au collage | ✔ | ✔ | ✔ |
| editeur : A4 deux éditeurs en même temps, au même endroit | · | · | · |
| editeur : A4 deux éditeurs en même temps, dans des paragraphes différents | ✔ | ✔ | ✔ |
| editeur : A4 deux éditeurs en même temps, dans le même paragraphe | ✔ | ✔ | ✔ |
| editeur : A5 GIF : gardé tel quel (l’animation est conservée), la même chez tout le monde | ✔ | ✔ | ✔ |
| editeur : A5 photo lourde (13 Mo) : réduite à 2 000 px et gardée sous 5 Mo, la même chez t | ✔ | ✔ | ✔ |
| historique : G1 nommer une version, relire, puis revenir à cette version | · | · | · |
| robustesse : F1 Carla (correctrice) perd le réseau en proposant, puis le retrouve | ✔ | ✔ | ✔ |
| robustesse : F1 Edith perd le réseau en écrivant en direct, puis le retrouve | ✔ | ✔ | ✔ |
| robustesse : F1 Paule perd le réseau en écrivant en suivi, puis le retrouve | ✔ | ✔ | ✔ |
| robustesse : F2 Paule a deux onglets sur le même document et écrit dans les deux | ✔ | ✔ | ✔ |
| robustesse : F2 Paule recharge juste après avoir tapé | ✔ | ✔ | ✔ |
| robustesse : F3 le service de collaboration redémarre pendant que Paule écrit et que Carla | ✔ | ✔ | ✔ |
| roles : E1 ce que chacun voit et peut faire | ✔ | ✔ | ✔ |
| roles : E2 Carla passe de correctrice à éditrice, le document ouvert | ✔ | ✔ | ✔ |
| roles : E2 Carla perd son accès, le document ouvert | ✔ | ✔ | ✔ |
| roles : E2 Edith passe d’éditrice à lectrice, le document ouvert | ✔ | ✔ | ✔ |
| suivi : B1 accepter une à une sa propre suggestion | ✔ | ✔ | ✔ |
| suivi : B1 refuser une à une sa propre suggestion | ✔ | ✔ | ✔ |
| suivi : B1 Tout accepter sa propre suggestion | ✔ | ✔ | ✔ |
| suivi : B10 une autre éditrice accepte une à une la suggestion de Paule | ✖ | ✖ | ✖ |
| suivi : B2 activer puis arrêter le suivi, sans rien taper ; puis taper : la frappe est-ell | ✔ | ✔ | ✔ |
| suivi : B2 après une suggestion, arrêter le suivi et taper AILLEURS | ✔ | ✔ | ✔ |
| suivi : B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle | ✔ | ✔ | ✔ |
| suivi : B2 bascules rapides et répétées, une lettre entre chaque | ✔ | ✔ | ✔ |
| suivi : B2 bascules répétées, une seconde après chaque bascule | ✔ | ✔ | ✔ |
| suivi : B2 sans jamais activer le suivi, la frappe est directe (témoin) | ✔ | ✔ | ✔ |
| suivi : B3 remplacement d’un mot en suivi | ✔ | ✔ | ✔ |
| suivi : B3 suppression à cheval sur deux paragraphes : refusée, avec un message (contourne | ✔ | ✔ | ✔ |
| suivi : B3 suppression d’un mot en suivi, puis acceptée une à une | ✔ | ✔ | ✔ |
| suivi : B4 couper un paragraphe (Entrée), accepté ; en fusionner deux, refusé (contourneme | ✔ | ✔ | ✔ |
| suivi : B4 insertions au début, au milieu et à la fin, en suivi | ✔ | ✔ | ✔ |
| suivi : B5 Annuler en suivi, puis après l’arrêt | ✔ | ✔ | ✔ |
| suivi : B6 mise en forme (gras) en suivi : refusée (contournement) | ✔ | ✔ | ✔ |
| suivi : B7 basculer juste après la résolution d’un fil | ✔ | ✔ | ✔ |
| suivi : B7 basculer pendant que Carla écrit | ✔ | ✔ | ✔ |
| suivi : B8 deux éditeurs au même paragraphe, l’un en suivi, l’autre en direct | ✔ | ✔ | ✔ |
| suivi : B9 recharger en Corriger : le mode revient à celui de l’ouverture, les suggestions | ✔ | ✔ | ✔ |

## Annexe : le détail des écarts (6)

- **H4 (P22) clic au bout de la dernière ligne, sans rien avant (témoin)** (complements, webkit/S) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin.. »
- **H5 (P22) clic au bout de la dernière ligne, après une bascule du suivi** (complements, webkit/S) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin. ⏎ Nouveau.. »
- **H6 (P22) clic au bout de la dernière ligne, après la fermeture de l’historique** (complements, webkit/S) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:525)
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, chromium/S) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, firefox/S) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, webkit/S) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN

## Annexe : diagnostics (30)

Des relevés, sans verdict.

- ⚠ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (chromium/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:525)
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (chromium/S) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (chromium/S) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (chromium/S) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (chromium/S) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (chromium/S) : référence (Paule) : « Il faisait nuit sur la ville.  PEaduilteh.. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (chromium/S) : Paule « Il faisait nuit sur la ville.  PEaduilte.h. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (chromium/S) : panneau : Paule supprime « X »
- ⚠ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (firefox/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:525)
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (firefox/S) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (firefox/S) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (firefox/S) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (firefox/S) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (firefox/S) : référence (Paule) : « Il faisait nuit sur la ville.  PEaudlite.h. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (firefox/S) : Paule « Il faisait nuit sur la ville.  PEaudlie.th. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (firefox/S) : panneau : Paule supprime « X »
- ⚠ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (webkit/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:525)
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (webkit/S) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (webkit/S) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (webkit/S) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (webkit/S) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (webkit/S) : référence (Paule) : « Il faisait nuit sur la ville. E dith.Paule. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (webkit/S) : Paule « Il faisait nuit sur la ville.  PEaudle.ith. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (webkit/S) : panneau : Paule supprime « X »
- ✖ C2 deux correcteurs au même endroit, en même temps (chromium/S) : affiché : Carla « Il faisait nuit sur la ville.  CCayrrlial.. », Cyril « Il faisait nuit sur la ville.  CCayrrlial.. », Paule « Il faisait nuit sur la ville.  CCayrrlial.. »
- ✖ C2 deux correcteurs au même endroit, en même temps (firefox/S) : affiché : Carla « Il faisait nuit sur la ville.  CCayrrlai.l. », Cyril « Il faisait nuit sur la ville.  CCayrrlai.l. », Paule « Il faisait nuit sur la ville.  CCayrrlai.l. »
- ✖ C2 deux correcteurs au même endroit, en même temps (webkit/S) : affiché : Carla « Il faisait nuit sur la ville.  CCarylar.il. », Cyril « Il faisait nuit sur la ville.  CCarylar.il. », Paule « Il faisait nuit sur la ville.  CCarylar.il. »
- ✖ A4 deux éditeurs en même temps, au même endroit (chromium/S) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  PEaduilteh.. »
- ✖ A4 deux éditeurs en même temps, au même endroit (firefox/S) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  PEaduilteh.. »
- ≈ A4 deux éditeurs en même temps, au même endroit (webkit/S) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  Edith.Paule. »
