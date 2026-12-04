# Campagne de test de la v2, 2026-12-04 (de08bde)

**À traiter : 30 régression(s), 10 scénario(s) instable(s), 0 script(s) en panne.**

Défauts connus toujours là : 19. Défauts connus qui passent maintenant : 0. À qualifier (combinaison jamais passée au bilan) : 0. Scénarios hors référence : 0. Scénarios de la référence non joués : 0.

## Tableau

Scénarios passés sur scénarios joués (hors diagnostics et sans objet), par famille ; entre parenthèses, les scripts en panne.

| Famille | chromium/L | chromium/M | chromium/S | en ligne | firefox/L | firefox/M | firefox/S | webkit/L | webkit/M | webkit/S |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| commentaires | 15/15 | 15/15 | 15/15 | 13/15 | 15/15 | 15/15 | 15/15 | 15/15 | 15/15 | 15/15 |
| complements | 11/11 | 11/11 | 9/9 | 10/11 | 11/11 | 11/11 | 9/9 | 8/11 | 8/11 | 7/10 (1) |
| correcteurs | 14/14 | 14/14 | 14/14 | 8/14 | 14/14 | 14/14 | 14/14 | 14/14 | 14/14 | 14/14 |
| editeur | 15/15 | 15/15 | 15/15 | 15/15 | 15/15 | 15/15 | 15/15 | 15/15 | 15/15 | 15/15 |
| historique | 1/1 | 1/1 | – | 1/1 | 1/1 | 1/1 | – | 1/1 | 1/1 | – |
| robustesse | 6/6 | 6/6 | 6/6 | 5/5 | 6/6 | 6/6 | 6/6 | 6/6 | 6/6 | 6/6 |
| roles | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 | 4/4 |
| suivi | 17/21 | 17/21 | 17/21 | 16/21 | 17/21 | 17/21 | 17/21 | 17/21 | 17/21 | 17/21 |
| **Total** | 83/87 | 83/87 | 80/84 | 72/86 | 83/87 | 83/87 | 80/84 | 80/87 | 80/87 | 78/85 (1) |

## Régressions (30)

Attendus, et ne passent plus : à corriger, dans le code d’abord.

- **20 fois**, echoue : Paule toujours là
  - où : chromium/L, chromium/M, chromium/S, en ligne, firefox/L, firefox/M, firefox/S, webkit/L, webkit/M, webkit/S
  - scénarios : B2
- **10 fois**, echoue : texte principal (Lucie), § N : « … » (attendu : « … »)
  - où : chromium/L, chromium/M, chromium/S, en ligne, firefox/L, firefox/M, firefox/S, webkit/L, webkit/M, webkit/S
  - scénarios : B2

## Scénarios instables (10)

Attendus, et ne passent qu’une partie des fois.

- **6 fois**, instable : préparation en panne : texte de départ absent chez Lucie (commun.mjs:N)
  - où : en ligne
  - scénarios : C1, C3, D1, D3, H7
- **3 fois**, instable : affiché chez Carla : « … »
  - où : en ligne
  - scénarios : C1
- **1 fois**, instable : texte principal (Lucie) : § N « … », § N « … »
  - où : en ligne
  - scénarios : B2

## Défauts connus toujours là (19)

Suivis dans la référence, avec leur issue.

- **10 fois**, echoue : Accepter « … » » : RIEN
  - où : chromium/L, chromium/M, chromium/S, en ligne, firefox/L, firefox/M, firefox/S, webkit/L, webkit/M, webkit/S
  - scénarios : B10
- **8 fois**, echoue : texte : « … »
  - où : webkit/L, webkit/M, webkit/S
  - scénarios : H4, H5, H6
- **1 fois**, panne : exception : locator.click: Timeout Nms exceeded. (gestes.mjs:N)
  - où : webkit/S
  - scénarios : H6

## Écarts entre local et en ligne (10)

Le même scénario, sous Chromium en format L, ne donne pas le même verdict sur la pile locale et sur app.amend.ink.

- **D1 Edith répond par l’interface ; Paule voit la réponse dans le fil** (commentaires) : passe en local, instable en ligne ; préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
- **D3 commenter un passage, puis Paule le supprime** (commentaires) : passe en local, instable en ligne ; préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
- **H7 (P21) restaurer une version : confirmation ? l’état d’avant est-il gardé ?** (complements) : passe en local, instable en ligne ; préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
- **C1 ajout au milieu (une phrase, défaut d’affichage connu)** (correcteurs) : passe en local, instable en ligne ; affiché chez Carla : « Il faisait Note de Carla. nuit sur la ville. »
- **C1 suppression au milieu** (correcteurs) : passe en local, instable en ligne ; affiché chez Carla : « Il faisait nuit sur la ville. »
- **C1 suppression à la fin** (correcteurs) : passe en local, instable en ligne ; préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
- **C1 remplacement au début** (correcteurs) : passe en local, instable en ligne ; affiché chez Carla : « IlElle faisait nuit sur la ville. »
- **C1 remplacement au milieu** (correcteurs) : passe en local, instable en ligne ; préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
- **C3 paragraphe entier supprimé proposé : refusé à cheval, accepté vidé** (correcteurs) : passe en local, instable en ligne ; préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
- **B2 après une suggestion, arrêter le suivi et taper AILLEURS** (suivi) : passe en local, instable en ligne ; texte principal (Lucie) : § 1 « Il faisait nuit sur la ville. », § 3 « Paule marchait vers la gare. Direct. »

## Matrice

✔ passé, ✖ échoué, ≈ instable, ⚠ script en panne, · diagnostic ou sans objet, vide : non joué.

| Scénario | chromium/L | chromium/M | chromium/S | en ligne | firefox/L | firefox/M | firefox/S | webkit/L | webkit/M | webkit/S |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| commentaires : D1 Carla (correctrice) crée un commentaire | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D1 Carla modifie son message | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D1 Edith répond par l’interface ; Paule voit la réponse dans le fil | ✔ | ✔ | ✔ | ≈ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D1 Edith supprime sa réponse | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D1 Paule (éditrice) crée un commentaire : l’ancre chez Edith et Carla, pas  | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D1 Paule réagit au message de Carla | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D2 Carla supprime son fil (son seul message) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D2 le fil reste à qui l’a ouvert (Q4) : Carla supprime son premier message  | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D2 Paule résout par l’interface : l’ancre disparaît chez tous | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D2 rouvrir un fil résolu | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D3 commenter un mot, puis Carla le remplace en suggestion ; Paule accepte | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D3 commenter un mot, puis Paule le remplace en direct | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D3 commenter un passage, puis Paule le supprime | ✔ | ✔ | ✔ | ≈ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D4 commenter une sélection à cheval sur deux paragraphes : le message (Q3) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| complements : H1 (P19) Carla propose ; Paule tape ailleurs en direct : la suggestion reste | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| complements : H10 (P24) « deux:points » ouvre-t-il le sélecteur d’émojis ? | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| complements : H11 (P18) recette : en suivi, supprimer un paragraphe par double-clic et Sup | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| complements : H12 (P18) recette : la même suppression, puis refuser, puis rebasculer | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| complements : H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on atte | · | · | · | · | · | · | · | · | · | · |
| complements : H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith ta | · | · | · | · | · | · | · | · | · | · |
| complements : H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT ell | · | · | · | · | · | · | · | · | · | · |
| complements : H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accept | · | · | · | · | · | · | · | · | · | · |
| complements : H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs a | · | · | · | · | · | · | · | · | · | · |
| complements : H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferm | · | · | · | · | · | · | · | · | · | · |
| complements : H2 (P19) Paule fait une suggestion, l’arrête, puis tape ailleurs : la sugges | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| complements : H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et S | · | · | · | · | · | · | · | · | · | · |
| complements : H3 (P19) Carla propose ; Paule active le suivi puis recharge : la suggestion | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| complements : H4 (P22) clic au bout de la dernière ligne, sans rien avant (témoin) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✖ | ✖ | ✖ |
| complements : H5 (P22) clic au bout de la dernière ligne, après une bascule du suivi | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✖ | ✖ | ✖ |
| complements : H6 (P22) clic au bout de la dernière ligne, après la fermeture de l’historiq | ✔ | ✔ | · | ✔ | ✔ | ✔ | · | ✖ | ✖ | ⚠ |
| complements : H7 (P21) restaurer une version : confirmation ? l’état d’avant est-il gardé  | ✔ | ✔ | · | ≈ | ✔ | ✔ | · | ✔ | ✔ | · |
| complements : H8 (P23) instantanés : combien après deux minutes de travail, et « Version a | · | · | · | · | · | · | · | · | · | · |
| complements : H9 (P16) la lectrice rattrape-t-elle deux éditeurs qui tapent au même endroi | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C1 ajout à la fin | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C1 ajout au début | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C1 ajout au milieu (un mot) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C1 ajout au milieu (une phrase, défaut d’affichage connu) | ✔ | ✔ | ✔ | ≈ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C1 remplacement à la fin | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C1 remplacement au début | ✔ | ✔ | ✔ | ≈ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C1 remplacement au milieu | ✔ | ✔ | ✔ | ≈ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C1 suppression à la fin | ✔ | ✔ | ✔ | ≈ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C1 suppression au début | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C1 suppression au milieu | ✔ | ✔ | ✔ | ≈ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C2 deux correcteurs au même endroit, en même temps | · | · | · | · | · | · | · | · | · | · |
| correcteurs : C2 une suggestion sur une suggestion (Cyril corrige l’ajout de Carla) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C3 nouveau paragraphe proposé | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C3 paragraphe entier supprimé proposé : refusé à cheval, accepté vidé | ✔ | ✔ | ✔ | ≈ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C4 Paule arbitre pendant que Carla continue d’écrire | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A1 Annuler et Rétablir : Paule n’annule que ce qu’elle a fait | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A1 frappe, Entrée, puis Retour arrière en début de paragraphe (fusion) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A1 gras et italique (Ctrl+B, Ctrl+I) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A1 titre et liste par les raccourcis « # » et « - » | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A2 collage de 10 000 signes | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A2 collage de 100 000 signes | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A2 collage de texte brut sur plusieurs lignes | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A2 collage HTML d’un traitement de texte | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A3 en Corriger, la typographie à la frappe est coupée : la frappe reste telle qu | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A3 typographie à la frappe | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A3 typographie au collage | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A4 deux éditeurs en même temps, au même endroit | · | · | · | · | · | · | · | · | · | · |
| editeur : A4 deux éditeurs en même temps, dans des paragraphes différents | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A4 deux éditeurs en même temps, dans le même paragraphe | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A5 GIF : gardé tel quel (l’animation est conservée), la même chez tout le monde | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A5 photo lourde (13 Mo) : réduite à 2 000 px et gardée sous 5 Mo, la même chez t | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| historique : G1 nommer une version, relire, puis revenir à cette version | ✔ | ✔ | · | ✔ | ✔ | ✔ | · | ✔ | ✔ | · |
| robustesse : F1 Carla (correctrice) perd le réseau en proposant, puis le retrouve | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| robustesse : F1 Edith perd le réseau en écrivant en direct, puis le retrouve | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| robustesse : F1 Paule perd le réseau en écrivant en suivi, puis le retrouve | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| robustesse : F2 Paule a deux onglets sur le même document et écrit dans les deux | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| robustesse : F2 Paule recharge juste après avoir tapé | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| robustesse : F3 le service de collaboration redémarre pendant que Paule écrit et que Carla | ✔ | ✔ | ✔ |  | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| roles : E1 ce que chacun voit et peut faire | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| roles : E2 Carla passe de correctrice à éditrice, le document ouvert | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| roles : E2 Carla perd son accès, le document ouvert | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| roles : E2 Edith passe d’éditrice à lectrice, le document ouvert | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B1 accepter une à une sa propre suggestion | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B1 refuser une à une sa propre suggestion | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B1 Tout accepter sa propre suggestion | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B10 une autre éditrice accepte une à une la suggestion de Paule | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ |
| suivi : B2 activer puis arrêter le suivi, sans rien taper ; puis taper : la frappe est-ell | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B2 après une suggestion, arrêter le suivi et taper AILLEURS | ✔ | ✔ | ✔ | ≈ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ |
| suivi : B2 bascules rapides et répétées, une lettre entre chaque | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ |
| suivi : B2 bascules répétées, une seconde après chaque bascule | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ | ✖ |
| suivi : B2 sans jamais activer le suivi, la frappe est directe (témoin) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B3 remplacement d’un mot en suivi | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B3 suppression à cheval sur deux paragraphes : refusée, avec un message (contourne | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B3 suppression d’un mot en suivi, puis acceptée une à une | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B4 couper un paragraphe (Entrée), accepté ; en fusionner deux, refusé (contourneme | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B4 insertions au début, au milieu et à la fin, en suivi | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B5 Annuler en suivi, puis après l’arrêt | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B6 mise en forme (gras) en suivi : refusée (contournement) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B7 basculer juste après la résolution d’un fil | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B7 basculer pendant que Carla écrit | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B8 deux éditeurs au même paragraphe, l’un en suivi, l’autre en direct | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B9 recharger en Corriger : le mode revient à celui de l’ouverture, les suggestions | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |

## Annexe : le détail des écarts (59)

- **B2 bascules rapides et répétées, une lettre entre chaque** (suivi, chromium/L) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 bascules répétées, une seconde après chaque bascule** (suivi, chromium/L) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle** (suivi, chromium/L) : 0/3
  - texte principal (Lucie), § 1 : « Il faisait nuit sur la ville. » (attendu : « …ville. Direct. »)
  - panneau : Paule ajoute « Proposé. »
- **B2 bascules rapides et répétées, une lettre entre chaque** (suivi, chromium/M) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 bascules répétées, une seconde après chaque bascule** (suivi, chromium/M) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle** (suivi, chromium/M) : 0/3
  - texte principal (Lucie), § 1 : « Il faisait nuit sur la ville. » (attendu : « …ville. Direct. »)
  - panneau : Paule ajoute « Proposé. »
- **B2 bascules rapides et répétées, une lettre entre chaque** (suivi, chromium/S) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 bascules répétées, une seconde après chaque bascule** (suivi, chromium/S) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle** (suivi, chromium/S) : 0/3
  - texte principal (Lucie), § 1 : « Il faisait nuit sur la ville. » (attendu : « …ville. Direct. »)
  - panneau : Paule ajoute « Proposé. »
- **B2 bascules rapides et répétées, une lettre entre chaque** (suivi, en ligne) : 0/2
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 bascules répétées, une seconde après chaque bascule** (suivi, en ligne) : 0/2
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle** (suivi, en ligne) : 0/2
  - texte principal (Lucie), § 1 : « Il faisait nuit sur la ville. » (attendu : « …ville. Direct. »)
  - panneau : TEST Claude Paule ajoute « Proposé. »
- **B2 bascules rapides et répétées, une lettre entre chaque** (suivi, firefox/L) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 bascules répétées, une seconde après chaque bascule** (suivi, firefox/L) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle** (suivi, firefox/L) : 0/3
  - texte principal (Lucie), § 1 : « Il faisait nuit sur la ville. » (attendu : « …ville. Direct. »)
  - panneau : Paule ajoute « Proposé. »
- **B2 bascules rapides et répétées, une lettre entre chaque** (suivi, firefox/M) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 bascules répétées, une seconde après chaque bascule** (suivi, firefox/M) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle** (suivi, firefox/M) : 0/3
  - texte principal (Lucie), § 1 : « Il faisait nuit sur la ville. » (attendu : « …ville. Direct. »)
  - panneau : Paule ajoute « Proposé. »
- **B2 bascules rapides et répétées, une lettre entre chaque** (suivi, firefox/S) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 bascules répétées, une seconde après chaque bascule** (suivi, firefox/S) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle** (suivi, firefox/S) : 0/3
  - texte principal (Lucie), § 1 : « Il faisait nuit sur la ville. » (attendu : « …ville. Direct. »)
  - panneau : Paule ajoute « Proposé. »
- **B2 bascules rapides et répétées, une lettre entre chaque** (suivi, webkit/L) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 bascules répétées, une seconde après chaque bascule** (suivi, webkit/L) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle** (suivi, webkit/L) : 0/3
  - texte principal (Lucie), § 1 : « Il faisait nuit sur la ville. » (attendu : « …ville. Direct. »)
  - panneau : Paule ajoute « Proposé. »
- **B2 bascules rapides et répétées, une lettre entre chaque** (suivi, webkit/M) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 bascules répétées, une seconde après chaque bascule** (suivi, webkit/M) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle** (suivi, webkit/M) : 0/3
  - texte principal (Lucie), § 1 : « Il faisait nuit sur la ville. » (attendu : « …ville. Direct. »)
  - panneau : Paule ajoute « Proposé. »
- **B2 bascules rapides et répétées, une lettre entre chaque** (suivi, webkit/S) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 bascules répétées, une seconde après chaque bascule** (suivi, webkit/S) : 0/3
  - Paule toujours là
  - texte principal (Lucie), § 2 : « Les quais étaient déserts et le vent soufflait. » (attendu : « …soufflait.bd »)
  - affiché chez Edith, § 2 : « Les quais étaient déserts et le vent soufflait.ace »
- **B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle** (suivi, webkit/S) : 0/3
  - texte principal (Lucie), § 1 : « Il faisait nuit sur la ville. » (attendu : « …ville. Direct. »)
  - panneau : Paule ajoute « Proposé. »
- **D1 Edith répond par l’interface ; Paule voit la réponse dans le fil** (commentaires, en ligne) : 1/2
  - préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
  - messages (API) : Pourquoi la nuit ? / Parce que.
  - fil affiché chez Paule : TEST Claude Carla4 déc. / Pourquoi la nuit ? | TEST Claude Edith4 déc. / Parce que.
- **D3 commenter un passage, puis Paule le supprime** (commentaires, en ligne) : 1/2
  - préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
  - ancres chez Edith : (aucune)
  - fils (API) : 1 (un fil sans ancre reste-t-il quelque part ?)
- **H7 (P21) restaurer une version : confirmation ? l’état d’avant est-il gardé ?** (complements, en ligne) : 1/2
  - préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
  - confirmation avant de restaurer : oui
  - versions avant (3) : Version actuelle, 4 décembre 2026 à 9:51, TEST Claude Paule | Avant, 4 décembre 2026 à 9:51, TEST Claude Paule | Début du document, 4 décembre 2026 à 9:51, TEST Claude Paule
- **C1 ajout au milieu (une phrase, défaut d’affichage connu)** (correcteurs, en ligne) : 1/2
  - affiché chez Carla : « Il faisait Note de Carla. nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (1) : Quelqu’un ajoute « Note de Carla. »
- **C1 suppression au milieu** (correcteurs, en ligne) : 1/2
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (1) : Quelqu’un supprime « nuit »
- **C1 suppression à la fin** (correcteurs, en ligne) : 1/2
  - préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
- **C1 remplacement au début** (correcteurs, en ligne) : 1/2
  - affiché chez Carla : « IlElle faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (1) : Quelqu’un remplace « Il » par « Elle »
- **C1 remplacement au milieu** (correcteurs, en ligne) : 1/2
  - préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
  - affiché chez Carla : « Il faisait nuitjour sur la ville. »
  - texte principal avant arbitrage : inchangé
- **C3 paragraphe entier supprimé proposé : refusé à cheval, accepté vidé** (correcteurs, en ligne) : 1/2
  - préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
  - message à cheval : oui
  - panneau : TEST Claude Carla supprime « Les quais étaient déserts et le vent soufflait. »
- **B2 après une suggestion, arrêter le suivi et taper AILLEURS** (suivi, en ligne) : 1/2
  - texte principal (Lucie) : § 1 « Il faisait nuit sur la ville. », § 3 « Paule marchait vers la gare. Direct. »
  - panneau de Paule : TEST Claude Paule ajoute « Proposé. »
  - affiché chez Edith, § 1 : « Il faisait nuit sur la ville. Proposé. »
- **H4 (P22) clic au bout de la dernière ligne, sans rien avant (témoin)** (complements, webkit/L) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin.. »
- **H5 (P22) clic au bout de la dernière ligne, après une bascule du suivi** (complements, webkit/L) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin. ⏎ Nouveau.. »
- **H6 (P22) clic au bout de la dernière ligne, après la fermeture de l’historique** (complements, webkit/L) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin.. »
- **H4 (P22) clic au bout de la dernière ligne, sans rien avant (témoin)** (complements, webkit/M) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin.. »
- **H5 (P22) clic au bout de la dernière ligne, après une bascule du suivi** (complements, webkit/M) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin. ⏎ Nouveau.. »
- **H6 (P22) clic au bout de la dernière ligne, après la fermeture de l’historique** (complements, webkit/M) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin.. »
- **H4 (P22) clic au bout de la dernière ligne, sans rien avant (témoin)** (complements, webkit/S) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin.. »
- **H5 (P22) clic au bout de la dernière ligne, après une bascule du suivi** (complements, webkit/S) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin. ⏎ Nouveau.. »
- **H6 (P22) clic au bout de la dernière ligne, après la fermeture de l’historique** (complements, webkit/S) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:525)
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, chromium/L) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, chromium/M) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, chromium/S) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, en ligne) : 0/2 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « TEST Claude Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, firefox/L) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, firefox/M) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, firefox/S) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, webkit/L) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, webkit/M) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, webkit/S) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN

## Annexe : diagnostics (100)

Des relevés, sans verdict.

- ✖ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (chromium/L) : versions (2) : Version actuelle, 4 décembre 2026 à 8:41, Paule | Début du document, 4 décembre 2026 à 8:40, Paule
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (chromium/L) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (chromium/L) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (chromium/L) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (chromium/L) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (chromium/L) : référence (Paule) : « Il faisait nuit sur la ville.  EPdaiule.. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (chromium/L) : Paule « Il faisait nuit sur la ville.  PEudiet.h. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (chromium/L) : panneau : Paule supprime « X »
- ✖ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (chromium/M) : versions (2) : Version actuelle, 4 décembre 2026 à 8:36, Paule | Début du document, 4 décembre 2026 à 8:34, Paule
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (chromium/M) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (chromium/M) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (chromium/M) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (chromium/M) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (chromium/M) : référence (Paule) : « Il faisait nuit sur la ville.  EPdaiutlhe.. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (chromium/M) : Paule « Il faisait nuit sur la ville.  PEaduilteh.. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (chromium/M) : panneau : Paule supprime « X »
- ⚠ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (chromium/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:525)
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (chromium/S) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (chromium/S) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (chromium/S) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (chromium/S) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (chromium/S) : référence (Paule) : « Il faisait nuit sur la ville.  PEdulteh.. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (chromium/S) : Paule « Il faisait nuit sur la ville.  PEaduiteh.. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (chromium/S) : panneau : Paule supprime « X »
- ✖ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (en ligne) : versions (2) : Version actuelle, 4 décembre 2026 à 9:54, TEST Claude Paule | Début du document, 4 décembre 2026 à 9:52, TEST Claude Paule
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (en ligne) : juste après l’arrêt : Paule TEST Claude Paule ajoute « Ajout. » ; Edith TEST Claude Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (en ligne) : panneau d’Edith (Paule en suivi) : TEST Claude Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (en ligne) : panneau de Paule : TEST Claude Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (en ligne) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (en ligne) : référence (Paule) : « Il faisait nuit sur la ville. Ed iPtahu.le. »
- ⚠ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (en ligne) : exception : page.waitForSelector: Timeout 30000ms exceeded. (scenarios-complements.mjs:412)
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (en ligne) : panneau : TEST Claude Paule supprime « X »
- ✖ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (firefox/L) : versions (2) : Version actuelle, 4 décembre 2026 à 08:55, Paule | Début du document, 4 décembre 2026 à 08:53, Paule
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (firefox/L) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (firefox/L) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (firefox/L) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (firefox/L) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (firefox/L) : référence (Paule) : « Il faisait nuit sur la ville.  EPdaiulte.h. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (firefox/L) : Paule « Il faisait nuit sur la ville.  PEadulie.th. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (firefox/L) : panneau : Paule supprime « X »
- ✖ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (firefox/M) : versions (2) : Version actuelle, 4 décembre 2026 à 09:00, Paule | Début du document, 4 décembre 2026 à 08:58, Paule
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (firefox/M) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (firefox/M) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (firefox/M) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (firefox/M) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (firefox/M) : référence (Paule) : « Il faisait nuit sur la ville.  PEaduliet.h. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (firefox/M) : Paule « Il faisait nuit sur la ville.  PaEudlie.h. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (firefox/M) : panneau : Paule supprime « X »
- ⚠ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (firefox/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:525)
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (firefox/S) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (firefox/S) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (firefox/S) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (firefox/S) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (firefox/S) : référence (Paule) : « Il faisait nuit sur la ville.  EPaduliteh.. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (firefox/S) : Paule « Il faisait nuit sur la ville.  PaEudliet.h. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (firefox/S) : panneau : Paule supprime « X »
- ✖ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (webkit/L) : versions (2) : Version actuelle, 4 décembre 2026 à 8:52, Paule | Début du document, 4 décembre 2026 à 8:50, Paule
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (webkit/L) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (webkit/L) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (webkit/L) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (webkit/L) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (webkit/L) : référence (Paule) : « Il faisait nuit sur la ville.  Padulie.th. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (webkit/L) : Paule « Il faisait nuit sur la ville.  PEdaiutle.. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (webkit/L) : panneau : Paule supprime « X »
- ✖ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (webkit/M) : versions (2) : Version actuelle, 4 décembre 2026 à 8:50, Paule | Début du document, 4 décembre 2026 à 8:48, Paule
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (webkit/M) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (webkit/M) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (webkit/M) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (webkit/M) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (webkit/M) : référence (Paule) : « Il faisait nuit sur la ville.  PEaduilte.h. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (webkit/M) : Paule « Il faisait nuit sur la ville.  EPdauilteh.. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (webkit/M) : panneau : Paule supprime « X »
- ⚠ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (webkit/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:525)
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (webkit/S) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (webkit/S) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (webkit/S) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (webkit/S) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (webkit/S) : référence (Paule) : « Il faisait nuit sur la ville.  Padulie.h. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (webkit/S) : Paule « Il faisait nuit sur la ville.  Pauileh.. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (webkit/S) : panneau : Paule supprime « X »
- ✖ C2 deux correcteurs au même endroit, en même temps (chromium/L) : affiché : Carla « Il faisait nuit sur la ville.  CCyarrilal.. », Cyril « Il faisait nuit sur la ville.  CCyarrilal.. », Paule « Il faisait nuit sur la ville.  CCyarrilal.. »
- ✖ C2 deux correcteurs au même endroit, en même temps (chromium/M) : affiché : Carla « Il faisait nuit sur la ville.  CCyarrilla.. », Cyril « Il faisait nuit sur la ville.  CCyarrilla.. », Paule « Il faisait nuit sur la ville.  CCyarrilla.. »
- ✖ C2 deux correcteurs au même endroit, en même temps (chromium/S) : affiché : Carla « Il faisait nuit sur la ville.  CCyarrilla.. », Cyril « Il faisait nuit sur la ville.  CCyarrilla.. », Paule « Il faisait nuit sur la ville.  CCyarrilla.. »
- ✖ C2 deux correcteurs au même endroit, en même temps (en ligne) : affiché : Carla « Il faisait nuit sur la ville. C aCrylra.il. », Cyril « Il faisait nuit sur la ville. C aCrylra.il. », Paule « Il faisait nuit sur la ville. C aCrylra.il. »
- ✖ C2 deux correcteurs au même endroit, en même temps (firefox/L) : affiché : Carla « Il faisait nuit sur la ville.  CyrCila.rla. », Cyril « Il faisait nuit sur la ville.  CyrCila.rla. », Paule « Il faisait nuit sur la ville.  CyrCila.rla. »
- ✖ C2 deux correcteurs au même endroit, en même temps (firefox/M) : affiché : Carla « Il faisait nuit sur la ville.  CCyrial.rla. », Cyril « Il faisait nuit sur la ville.  CCyrial.rla. », Paule « Il faisait nuit sur la ville.  CCyrial.rla. »
- ✖ C2 deux correcteurs au même endroit, en même temps (firefox/S) : affiché : Carla « Il faisait nuit sur la ville.  CCyarrilla.. », Cyril « Il faisait nuit sur la ville.  CCyarrilla.. », Paule « Il faisait nuit sur la ville.  CCyarrilla.. »
- ✖ C2 deux correcteurs au même endroit, en même temps (webkit/L) : affiché : Carla « Il faisait nuit sur la ville.  CCyarirll.a. », Cyril « Il faisait nuit sur la ville.  CCyarirll.a. », Paule « Il faisait nuit sur la ville.  CCyarirll.a. »
- ✖ C2 deux correcteurs au même endroit, en même temps (webkit/M) : affiché : Carla « Il faisait nuit sur la ville.  CCaryrlila.. », Cyril « Il faisait nuit sur la ville.  CCaryrlila.. », Paule « Il faisait nuit sur la ville.  CCaryrlila.. »
- ✖ C2 deux correcteurs au même endroit, en même temps (webkit/S) : affiché : Carla « Il faisait nuit sur la ville.  CCyarlrail.. », Cyril « Il faisait nuit sur la ville.  CCyarlrail.. », Paule « Il faisait nuit sur la ville.  CCyarlrail.. »
- ✖ A4 deux éditeurs en même temps, au même endroit (chromium/L) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  EPaiulhe.. »
- ✖ A4 deux éditeurs en même temps, au même endroit (chromium/M) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  EPdaiutlhe.. »
- ✖ A4 deux éditeurs en même temps, au même endroit (chromium/S) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  Pauilteh.. »
- ✖ A4 deux éditeurs en même temps, au même endroit (en ligne) : convergence : oui ; § 1 : « Il faisait nuit sur la ville. Ed iPtahu.le. »
- ✖ A4 deux éditeurs en même temps, au même endroit (firefox/L) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  EPdaiutlhe.. »
- ✖ A4 deux éditeurs en même temps, au même endroit (firefox/M) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  EPdaiutlhe.. »
- ✖ A4 deux éditeurs en même temps, au même endroit (firefox/S) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  PEaudliet.h. »
- ✖ A4 deux éditeurs en même temps, au même endroit (webkit/L) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  EPauilet.h. »
- ✖ A4 deux éditeurs en même temps, au même endroit (webkit/M) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  PaEuldith.. »
- ✖ A4 deux éditeurs en même temps, au même endroit (webkit/S) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  PEadulet.. »
