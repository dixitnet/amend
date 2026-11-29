# Campagne de test de la v2, 2026-11-29 (d1bf469)

**À traiter : 51 régression(s), 1 scénario(s) instable(s), 83 script(s) en panne.**

Défauts connus toujours là : 18. Défauts connus qui passent maintenant : 15. À qualifier (combinaison jamais passée au bilan) : 4. Scénarios hors référence : 0. Scénarios de la référence non joués : 0.

## Tableau

Scénarios passés sur scénarios joués (hors diagnostics et sans objet), par famille ; entre parenthèses, les scripts en panne.

| Famille | chromium/L | chromium/M | chromium/S | en ligne | firefox/L | firefox/M | firefox/S | webkit/L | webkit/M | webkit/S |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| commentaires | 15/15 | 15/15 | 13/15 (1) | 15/15 | 15/15 | 15/15 | 13/15 (1) | 15/15 | 15/15 | 13/15 (1) |
| complements | 11/11 | 11/11 | 3/9 (5) | 11/11 | 11/11 | 11/11 | 3/9 (5) | 8/11 | 8/11 | 2/10 (6) |
| correcteurs | 14/14 | 14/14 | 0/14 (1) | 13/14 | 14/14 | 14/14 | 0/14 (1) | 14/14 | 14/14 | 0/14 (1) |
| editeur | 15/15 | 15/15 | 14/15 (1) | 15/15 | 15/15 | 15/15 | 14/15 (1) | 15/15 | 15/15 | 14/15 (1) |
| historique | 1/1 | 1/1 | – | 1/1 | 1/1 | 1/1 | – | 1/1 | 1/1 | – |
| robustesse | 6/6 | 6/6 | 3/6 (1) | 5/5 | 6/6 | 6/6 | 3/6 (1) | 6/6 | 6/6 | 3/6 (1) |
| roles | 4/4 | 4/4 | 3/4 (1) | 4/4 | 4/4 | 4/4 | 3/4 (1) | 4/4 | 4/4 | 3/4 (1) |
| suivi | 20/21 | 20/21 | 1/21 (20) | 20/21 | 20/21 | 20/21 | 1/21 (20) | 20/21 | 20/21 | 1/21 (20) |
| **Total** | 86/87 | 86/87 | 37/84 (30) | 84/86 | 86/87 | 86/87 | 37/84 (30) | 83/87 | 83/87 | 36/85 (31) |

## Régressions (51)

Attendus, et ne passent plus : à corriger, dans le code d’abord.

- **33 fois**, echoue : affiché chez Carla : « … »
  - où : chromium/S, firefox/S, webkit/S
  - scénarios : C1, C3
- **3 fois**, echoue : ancres chez Paule pendant la suggestion : nuit
  - où : chromium/S, firefox/S, webkit/S
  - scénarios : D3
- **3 fois**, echoue : panneau de Paule : avant (vide) ; après sa frappe (vide) ; après rechargement Carla ajoute « … »
  - où : chromium/S, firefox/S, webkit/S
  - scénarios : H1
- **3 fois**, echoue : affiché chez Paule : « … »
  - où : chromium/S, firefox/S, webkit/S
  - scénarios : C2
- **3 fois**, echoue : message à cheval : oui
  - où : chromium/S, firefox/S, webkit/S
  - scénarios : C3
- **3 fois**, echoue : panneau de Paule : (vide)
  - où : chromium/S, firefox/S, webkit/S
  - scénarios : F1
- **3 fois**, echoue : frappe de Paule arrivée chez Lucie : oui
  - où : chromium/S, firefox/S, webkit/S
  - scénarios : F3

## Scénarios instables (1)

Attendus, et ne passent qu’une partie des fois.

- **1 fois**, instable : préparation en panne : texte de départ absent chez Lucie (commun.mjs:N)
  - où : en ligne
  - scénarios : C1

## Scripts en panne (83)

Le script n’est pas allé au bout (« préparation » : le cas n’a pas pu être monté) : à réparer dans les gestes.

- **77 fois**, panne : exception : locator.click: Timeout Nms exceeded. (gestes.mjs:N)
  - où : chromium/S, firefox/S, webkit/S
  - scénarios : A3, B1, B2, B3, B4, B5, B6, B7, B8, B9, F1, H11, H12, H2, H3, H5
- **3 fois**, panne : exception : locator.click: Timeout Nms exceeded. (scenarios-correcteurs.mjs:N)
  - où : chromium/S, firefox/S, webkit/S
  - scénarios : C4
- **3 fois**, panne : exception : locator.click: Timeout Nms exceeded. (scenarios-roles.mjs:N)
  - où : chromium/S, firefox/S, webkit/S
  - scénarios : E1

## À qualifier (4)

Première fois sur cette combinaison : à passer au bilan, puis à inscrire dans la référence.

- **3 fois**, echoue : texte : « … »
  - où : webkit/L
  - scénarios : H4, H5, H6
- **1 fois**, echoue : Accepter « … » » : RIEN
  - où : webkit/L
  - scénarios : B10

## Défauts connus toujours là (18)

Suivis dans la référence, avec leur issue.

- **6 fois**, echoue : Accepter « … » » : RIEN
  - où : chromium/L, chromium/M, en ligne, firefox/L, firefox/M, webkit/M
  - scénarios : B10
- **5 fois**, panne : exception : locator.click: Timeout Nms exceeded. (gestes.mjs:N)
  - où : chromium/S, firefox/S, webkit/S
  - scénarios : B10, H5, H6
- **4 fois**, echoue : texte : « … »
  - où : webkit/M, webkit/S
  - scénarios : H4, H5, H6
- **3 fois**, panne : exception : locator.click: Timeout Nms exceeded. (scenarios-commentaires.mjs:N)
  - où : chromium/S, firefox/S, webkit/S
  - scénarios : D2

## Défauts connus qui passent maintenant (15)

À reclasser « attendu » dans la référence.

- **D2 rouvrir un fil résolu** (commentaires, chromium/L) : 3/3 ; passe en ligne, échoue sur la pile locale : écart de la pile locale à comprendre (bilan du 13/11/2026) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - accès aux fils résolus dans l’interface : oui
  - rouvert par l’API : l’ancre revient chez Edith oui
- **D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir** (commentaires, chromium/L) : 3/3 ; échoue sur la pile locale ; en ligne, il passait jusqu'au 14/11/2026 (04dd04e), échouait à 1831c4b, et repasse (2 sur 2) à b6aa77e le 14/11/2026 : l'échec en ligne n'est pas reproduit, cause non établie (le geste d'ouverture de l'onglet de la campagne a changé entre-temps, 11634ca) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - onglet « Commentaires » : ouverts 0, résolus 1
  - actions du fil résolu : ajouteruneréaction | rouvrir | plusd'actions
  - rouvert par l’interface, ancre revenue chez Edith : oui
- **D2 rouvrir un fil résolu** (commentaires, chromium/M) : 3/3 ; passe en ligne, échoue sur la pile locale : écart de la pile locale à comprendre (bilan du 13/11/2026) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - accès aux fils résolus dans l’interface : oui
  - rouvert par l’API : l’ancre revient chez Edith oui
- **D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir** (commentaires, chromium/M) : 3/3 ; échoue sur la pile locale ; en ligne, il passait jusqu'au 14/11/2026 (04dd04e), échouait à 1831c4b, et repasse (2 sur 2) à b6aa77e le 14/11/2026 : l'échec en ligne n'est pas reproduit, cause non établie (le geste d'ouverture de l'onglet de la campagne a changé entre-temps, 11634ca) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - onglet « Commentaires » : ouverts 0, résolus 1
  - actions du fil résolu : ajouteruneréaction | rouvrir | plusd'actions
  - rouvert par l’interface, ancre revenue chez Edith : oui
- **D2 rouvrir un fil résolu** (commentaires, chromium/S) : 3/3 ; passe en ligne, échoue sur la pile locale : écart de la pile locale à comprendre (bilan du 13/11/2026) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - accès aux fils résolus dans l’interface : AUCUN
  - rouvert par l’API : l’ancre revient chez Edith oui
- **D2 rouvrir un fil résolu** (commentaires, en ligne) : 2/2 ; passe en ligne, échoue sur la pile locale : écart de la pile locale à comprendre (bilan du 13/11/2026) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - accès aux fils résolus dans l’interface : oui
  - rouvert par l’API : l’ancre revient chez Edith oui
- **D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir** (commentaires, en ligne) : 2/2 ; échoue sur la pile locale ; en ligne, il passait jusqu'au 14/11/2026 (04dd04e), échouait à 1831c4b, et repasse (2 sur 2) à b6aa77e le 14/11/2026 : l'échec en ligne n'est pas reproduit, cause non établie (le geste d'ouverture de l'onglet de la campagne a changé entre-temps, 11634ca) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - onglet « Commentaires » : ouverts 0, résolus 1
  - actions du fil résolu : ajouteruneréaction | rouvrir | plusd'actions
  - rouvert par l’interface, ancre revenue chez Edith : oui
- **D2 rouvrir un fil résolu** (commentaires, firefox/L) : 3/3 ; passe en ligne, échoue sur la pile locale : écart de la pile locale à comprendre (bilan du 13/11/2026) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - accès aux fils résolus dans l’interface : oui
  - rouvert par l’API : l’ancre revient chez Edith oui
- **D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir** (commentaires, firefox/L) : 3/3 ; échoue sur la pile locale ; en ligne, il passait jusqu'au 14/11/2026 (04dd04e), échouait à 1831c4b, et repasse (2 sur 2) à b6aa77e le 14/11/2026 : l'échec en ligne n'est pas reproduit, cause non établie (le geste d'ouverture de l'onglet de la campagne a changé entre-temps, 11634ca) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - onglet « Commentaires » : ouverts 0, résolus 1
  - actions du fil résolu : ajouteruneréaction | rouvrir | plusd'actions
  - rouvert par l’interface, ancre revenue chez Edith : oui
- **D2 rouvrir un fil résolu** (commentaires, firefox/M) : 3/3 ; passe en ligne, échoue sur la pile locale : écart de la pile locale à comprendre (bilan du 13/11/2026) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - accès aux fils résolus dans l’interface : oui
  - rouvert par l’API : l’ancre revient chez Edith oui
- **D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir** (commentaires, firefox/M) : 3/3 ; échoue sur la pile locale ; en ligne, il passait jusqu'au 14/11/2026 (04dd04e), échouait à 1831c4b, et repasse (2 sur 2) à b6aa77e le 14/11/2026 : l'échec en ligne n'est pas reproduit, cause non établie (le geste d'ouverture de l'onglet de la campagne a changé entre-temps, 11634ca) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - onglet « Commentaires » : ouverts 0, résolus 1
  - actions du fil résolu : ajouteruneréaction | rouvrir | plusd'actions
  - rouvert par l’interface, ancre revenue chez Edith : oui
- **D2 rouvrir un fil résolu** (commentaires, firefox/S) : 3/3 ; passe en ligne, échoue sur la pile locale : écart de la pile locale à comprendre (bilan du 13/11/2026) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - accès aux fils résolus dans l’interface : AUCUN
  - rouvert par l’API : l’ancre revient chez Edith oui
- **D2 rouvrir un fil résolu** (commentaires, webkit/M) : 3/3 ; passe en ligne, échoue sur la pile locale : écart de la pile locale à comprendre (bilan du 13/11/2026) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - accès aux fils résolus dans l’interface : oui
  - rouvert par l’API : l’ancre revient chez Edith oui
- **D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir** (commentaires, webkit/M) : 3/3 ; échoue sur la pile locale ; en ligne, il passait jusqu'au 14/11/2026 (04dd04e), échouait à 1831c4b, et repasse (2 sur 2) à b6aa77e le 14/11/2026 : l'échec en ligne n'est pas reproduit, cause non établie (le geste d'ouverture de l'onglet de la campagne a changé entre-temps, 11634ca) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - onglet « Commentaires » : ouverts 0, résolus 1
  - actions du fil résolu : ajouteruneréaction | rouvrir | plusd'actions
  - rouvert par l’interface, ancre revenue chez Edith : oui
- **D2 rouvrir un fil résolu** (commentaires, webkit/S) : 3/3 ; passe en ligne, échoue sur la pile locale : écart de la pile locale à comprendre (bilan du 13/11/2026) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - accès aux fils résolus dans l’interface : AUCUN
  - rouvert par l’API : l’ancre revient chez Edith oui

## Défauts connus dont le résultat a changé (6)

Le statut ne change pas, mais le résultat n’est plus celui noté dans la référence pour cette combinaison : à regarder.

- **D2 rouvrir un fil résolu** (commentaires, chromium/L) : noté « echoue », maintenant « passe »
- **D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir** (commentaires, chromium/L) : noté « echoue », maintenant « passe »
- **D2 rouvrir un fil résolu** (commentaires, webkit/M) : noté « echoue », maintenant « passe »
- **D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir** (commentaires, webkit/M) : noté « echoue », maintenant « passe »
- **D2 rouvrir un fil résolu** (commentaires, webkit/S) : noté « echoue », maintenant « passe »
- **D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir** (commentaires, webkit/S) : noté « echoue », maintenant « panne »

## Écarts entre local et en ligne (1)

Le même scénario, sous Chromium en format L, ne donne pas le même verdict sur la pile locale et sur app.amend.ink.

- **C1 ajout au milieu (une phrase, défaut d’affichage connu)** (correcteurs) : passe en local, instable en ligne ; préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)

## Matrice

✔ passé, ✖ échoué, ≈ instable, ⚠ script en panne, · diagnostic ou sans objet, vide : non joué.

| Scénario | chromium/L | chromium/M | chromium/S | en ligne | firefox/L | firefox/M | firefox/S | webkit/L | webkit/M | webkit/S |
| --- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| commentaires : D1 Carla (correctrice) crée un commentaire | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D1 Carla modifie son message | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D1 Edith répond par l’interface ; Paule voit la réponse dans le fil | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D1 Edith supprime sa réponse | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D1 Paule (éditrice) crée un commentaire : l’ancre chez Edith et Carla, pas  | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D1 Paule réagit au message de Carla | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D2 Carla supprime son fil (son seul message) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D2 le fil reste à qui l’a ouvert (Q4) : Carla supprime son premier message  | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D2 Paule résout par l’interface : l’ancre disparaît chez tous | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| commentaires : D2 rouvrir un fil résolu | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D3 commenter un mot, puis Carla le remplace en suggestion ; Paule accepte | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| commentaires : D3 commenter un mot, puis Paule le remplace en direct | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D3 commenter un passage, puis Paule le supprime | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| commentaires : D4 commenter une sélection à cheval sur deux paragraphes : le message (Q3) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| complements : H1 (P19) Carla propose ; Paule tape ailleurs en direct : la suggestion reste | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| complements : H10 (P24) « deux:points » ouvre-t-il le sélecteur d’émojis ? | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| complements : H11 (P18) recette : en suivi, supprimer un paragraphe par double-clic et Sup | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| complements : H12 (P18) recette : la même suppression, puis refuser, puis rebasculer | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| complements : H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on atte | · | · | · | · | · | · | · | · | · | · |
| complements : H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith ta | · | · | · | · | · | · | · | · | · | · |
| complements : H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT ell | · | · | · | · | · | · | · | · | · | · |
| complements : H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accept | · | · | · | · | · | · | · | · | · | · |
| complements : H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs a | · | · | · | · | · | · | · | · | · | · |
| complements : H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferm | · | · | · | · | · | · | · | · | · | · |
| complements : H2 (P19) Paule fait une suggestion, l’arrête, puis tape ailleurs : la sugges | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| complements : H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et S | · | · | · | · | · | · | · | · | · | · |
| complements : H3 (P19) Carla propose ; Paule active le suivi puis recharge : la suggestion | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| complements : H4 (P22) clic au bout de la dernière ligne, sans rien avant (témoin) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✖ | ✖ | ✖ |
| complements : H5 (P22) clic au bout de la dernière ligne, après une bascule du suivi | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✖ | ✖ | ⚠ |
| complements : H6 (P22) clic au bout de la dernière ligne, après la fermeture de l’historiq | ✔ | ✔ | · | ✔ | ✔ | ✔ | · | ✖ | ✖ | ⚠ |
| complements : H7 (P21) restaurer une version : confirmation ? l’état d’avant est-il gardé  | ✔ | ✔ | · | ✔ | ✔ | ✔ | · | ✔ | ✔ | · |
| complements : H8 (P23) instantanés : combien après deux minutes de travail, et « Version a | · | · | · | · | · | · | · | · | · | · |
| complements : H9 (P16) la lectrice rattrape-t-elle deux éditeurs qui tapent au même endroi | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| correcteurs : C1 ajout à la fin | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| correcteurs : C1 ajout au début | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| correcteurs : C1 ajout au milieu (un mot) | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| correcteurs : C1 ajout au milieu (une phrase, défaut d’affichage connu) | ✔ | ✔ | ✖ | ≈ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| correcteurs : C1 remplacement à la fin | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| correcteurs : C1 remplacement au début | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| correcteurs : C1 remplacement au milieu | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| correcteurs : C1 suppression à la fin | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| correcteurs : C1 suppression au début | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| correcteurs : C1 suppression au milieu | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| correcteurs : C2 deux correcteurs au même endroit, en même temps | · | · | · | · | · | · | · | · | · | · |
| correcteurs : C2 une suggestion sur une suggestion (Cyril corrige l’ajout de Carla) | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| correcteurs : C3 nouveau paragraphe proposé | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| correcteurs : C3 paragraphe entier supprimé proposé : refusé à cheval, accepté vidé | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| correcteurs : C4 Paule arbitre pendant que Carla continue d’écrire | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| editeur : A1 Annuler et Rétablir : Paule n’annule que ce qu’elle a fait | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A1 frappe, Entrée, puis Retour arrière en début de paragraphe (fusion) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A1 gras et italique (Ctrl+B, Ctrl+I) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A1 titre et liste par les raccourcis « # » et « - » | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A2 collage de 10 000 signes | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A2 collage de 100 000 signes | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A2 collage de texte brut sur plusieurs lignes | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A2 collage HTML d’un traitement de texte | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A3 en Corriger, la typographie à la frappe est coupée : la frappe reste telle qu | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| editeur : A3 typographie à la frappe | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A3 typographie au collage | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A4 deux éditeurs en même temps, au même endroit | · | · | · | · | · | · | · | · | · | · |
| editeur : A4 deux éditeurs en même temps, dans des paragraphes différents | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A4 deux éditeurs en même temps, dans le même paragraphe | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A5 GIF : gardé tel quel (l’animation est conservée), la même chez tout le monde | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| editeur : A5 photo lourde (13 Mo) : réduite à 2 000 px et gardée sous 5 Mo, la même chez t | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| historique : G1 nommer une version, relire, puis revenir à cette version | ✔ | ✔ | · | ✔ | ✔ | ✔ | · | ✔ | ✔ | · |
| robustesse : F1 Carla (correctrice) perd le réseau en proposant, puis le retrouve | ✔ | ✔ | ✖ | ✔ | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| robustesse : F1 Edith perd le réseau en écrivant en direct, puis le retrouve | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| robustesse : F1 Paule perd le réseau en écrivant en suivi, puis le retrouve | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| robustesse : F2 Paule a deux onglets sur le même document et écrit dans les deux | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| robustesse : F2 Paule recharge juste après avoir tapé | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| robustesse : F3 le service de collaboration redémarre pendant que Paule écrit et que Carla | ✔ | ✔ | ✖ |  | ✔ | ✔ | ✖ | ✔ | ✔ | ✖ |
| roles : E1 ce que chacun voit et peut faire | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| roles : E2 Carla passe de correctrice à éditrice, le document ouvert | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| roles : E2 Carla perd son accès, le document ouvert | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| roles : E2 Edith passe d’éditrice à lectrice, le document ouvert | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B1 accepter une à une sa propre suggestion | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B1 refuser une à une sa propre suggestion | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B1 Tout accepter sa propre suggestion | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B10 une autre éditrice accepte une à une la suggestion de Paule | ✖ | ✖ | ⚠ | ✖ | ✖ | ✖ | ⚠ | ✖ | ✖ | ⚠ |
| suivi : B2 activer puis arrêter le suivi, sans rien taper ; puis taper : la frappe est-ell | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B2 après une suggestion, arrêter le suivi et taper AILLEURS | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B2 bascules rapides et répétées, une lettre entre chaque | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B2 bascules répétées, une seconde après chaque bascule | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B2 sans jamais activer le suivi, la frappe est directe (témoin) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| suivi : B3 remplacement d’un mot en suivi | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B3 suppression à cheval sur deux paragraphes : refusée, avec un message (contourne | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B3 suppression d’un mot en suivi, puis acceptée une à une | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B4 couper un paragraphe (Entrée) puis en fusionner deux, en suivi | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B4 insertions au début, au milieu et à la fin, en suivi | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B5 Annuler en suivi, puis après l’arrêt | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B6 mise en forme (gras) en suivi : refusée (contournement) | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B7 basculer juste après la résolution d’un fil | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B7 basculer pendant que Carla écrit | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B8 deux éditeurs au même paragraphe, l’un en suivi, l’autre en direct | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |
| suivi : B9 recharger en Corriger : le mode revient à celui de l’ouverture, les suggestions | ✔ | ✔ | ⚠ | ✔ | ✔ | ✔ | ⚠ | ✔ | ✔ | ⚠ |

## Annexe : le détail des écarts (157)

- **D3 commenter un mot, puis Carla le remplace en suggestion ; Paule accepte** (commentaires, chromium/S) : 0/3
  - ancres chez Paule pendant la suggestion : nuit
  - panneau : 
  - ancres ensuite : nuit ; fils (API) 1
- **D3 commenter un mot, puis Carla le remplace en suggestion ; Paule accepte** (commentaires, firefox/S) : 0/3
  - ancres chez Paule pendant la suggestion : nuit
  - panneau : 
  - ancres ensuite : nuit ; fils (API) 1
- **D3 commenter un mot, puis Carla le remplace en suggestion ; Paule accepte** (commentaires, webkit/S) : 0/3
  - ancres chez Paule pendant la suggestion : nuit
  - panneau : 
  - ancres ensuite : nuit ; fils (API) 1
- **H1 (P19) Carla propose ; Paule tape ailleurs en direct : la suggestion reste-t-elle ?** (complements, chromium/S) : 0/3
  - panneau de Paule : avant (vide) ; après sa frappe (vide) ; après rechargement Carla ajoute « Proposé par Carla. »
  - suggestion affichée chez Paule après sa frappe : oui
  - texte principal (Lucie) § 1 : inchangé
- **H1 (P19) Carla propose ; Paule tape ailleurs en direct : la suggestion reste-t-elle ?** (complements, firefox/S) : 0/3
  - panneau de Paule : avant (vide) ; après sa frappe (vide) ; après rechargement Carla ajoute « Proposé par Carla. »
  - suggestion affichée chez Paule après sa frappe : oui
  - texte principal (Lucie) § 1 : inchangé
- **H1 (P19) Carla propose ; Paule tape ailleurs en direct : la suggestion reste-t-elle ?** (complements, webkit/S) : 0/3
  - panneau de Paule : avant (vide) ; après sa frappe (vide) ; après rechargement Carla ajoute « Proposé par Carla. »
  - suggestion affichée chez Paule après sa frappe : oui
  - texte principal (Lucie) § 1 : inchangé
- **C1 ajout au début** (correcteurs, chromium/S) : 0/3
  - affiché chez Carla : « Ce soir, Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 ajout au milieu (un mot)** (correcteurs, chromium/S) : 0/3
  - affiché chez Carla : « Il faisait nuit noire sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 ajout au milieu (une phrase, défaut d’affichage connu)** (correcteurs, chromium/S) : 0/3
  - affiché chez Carla : « Il faisait Note de Carla. nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 ajout à la fin** (correcteurs, chromium/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. Encore. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 suppression au début** (correcteurs, chromium/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 suppression au milieu** (correcteurs, chromium/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 suppression à la fin** (correcteurs, chromium/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 remplacement au début** (correcteurs, chromium/S) : 0/3
  - affiché chez Carla : « IlElle faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 remplacement au milieu** (correcteurs, chromium/S) : 0/3
  - affiché chez Carla : « Il faisait nuitjour sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 remplacement à la fin** (correcteurs, chromium/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la villecité. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C2 une suggestion sur une suggestion (Cyril corrige l’ajout de Carla)** (correcteurs, chromium/S) : 0/3
  - affiché chez Paule : « Il faisait nuit sur la ville. Une remarque de Carla. »
  - panneau de Paule (0) : 
  - texte final (Lucie) § 1 : « Il faisait nuit sur la ville. »
- **C3 nouveau paragraphe proposé** (correcteurs, chromium/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C3 paragraphe entier supprimé proposé : refusé à cheval, accepté vidé** (correcteurs, chromium/S) : 0/3
  - message à cheval : oui
  - panneau : 
  - texte (Lucie) : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. »
- **C1 ajout au début** (correcteurs, firefox/S) : 0/3
  - affiché chez Carla : « Ce soir, Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 ajout au milieu (un mot)** (correcteurs, firefox/S) : 0/3
  - affiché chez Carla : « Il faisait nuit noire sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 ajout au milieu (une phrase, défaut d’affichage connu)** (correcteurs, firefox/S) : 0/3
  - affiché chez Carla : « Il faisait Note de Carla. nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 ajout à la fin** (correcteurs, firefox/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. Encore. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 suppression au début** (correcteurs, firefox/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 suppression au milieu** (correcteurs, firefox/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 suppression à la fin** (correcteurs, firefox/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 remplacement au début** (correcteurs, firefox/S) : 0/3
  - affiché chez Carla : « IlElle faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 remplacement au milieu** (correcteurs, firefox/S) : 0/3
  - affiché chez Carla : « Il faisait nuitjour sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 remplacement à la fin** (correcteurs, firefox/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la villecité. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C2 une suggestion sur une suggestion (Cyril corrige l’ajout de Carla)** (correcteurs, firefox/S) : 0/3
  - affiché chez Paule : « Il faisait nuit sur la ville. Une remarque de Carla. »
  - panneau de Paule (0) : 
  - texte final (Lucie) § 1 : « Il faisait nuit sur la ville. »
- **C3 nouveau paragraphe proposé** (correcteurs, firefox/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C3 paragraphe entier supprimé proposé : refusé à cheval, accepté vidé** (correcteurs, firefox/S) : 0/3
  - message à cheval : oui
  - panneau : 
  - texte (Lucie) : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. »
- **C1 ajout au début** (correcteurs, webkit/S) : 0/3
  - affiché chez Carla : « Ce soir, Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 ajout au milieu (un mot)** (correcteurs, webkit/S) : 0/3
  - affiché chez Carla : « Il faisait nuit noire sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 ajout au milieu (une phrase, défaut d’affichage connu)** (correcteurs, webkit/S) : 0/3
  - affiché chez Carla : « Il faisait Note de Carla. nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 ajout à la fin** (correcteurs, webkit/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. Encore. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 suppression au début** (correcteurs, webkit/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 suppression au milieu** (correcteurs, webkit/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 suppression à la fin** (correcteurs, webkit/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 remplacement au début** (correcteurs, webkit/S) : 0/3
  - affiché chez Carla : « IlElle faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 remplacement au milieu** (correcteurs, webkit/S) : 0/3
  - affiché chez Carla : « Il faisait nuitjour sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C1 remplacement à la fin** (correcteurs, webkit/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la villecité. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C2 une suggestion sur une suggestion (Cyril corrige l’ajout de Carla)** (correcteurs, webkit/S) : 0/3
  - affiché chez Paule : « Il faisait nuit sur la ville. Une remarque de Carla. »
  - panneau de Paule (0) : 
  - texte final (Lucie) § 1 : « Il faisait nuit sur la ville. »
- **C3 nouveau paragraphe proposé** (correcteurs, webkit/S) : 0/3
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (0) : (vide)
- **C3 paragraphe entier supprimé proposé : refusé à cheval, accepté vidé** (correcteurs, webkit/S) : 0/3
  - message à cheval : oui
  - panneau : 
  - texte (Lucie) : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. »
- **F1 Carla (correctrice) perd le réseau en proposant, puis le retrouve** (robustesse, chromium/S) : 0/3
  - panneau de Paule : (vide)
- **F3 le service de collaboration redémarre pendant que Paule écrit et que Carla propose** (robustesse, chromium/S) : 0/3
  - frappe de Paule arrivée chez Lucie : oui
  - suggestion de Carla dans le panneau de Paule : NON (vide)
- **F1 Carla (correctrice) perd le réseau en proposant, puis le retrouve** (robustesse, firefox/S) : 0/3
  - panneau de Paule : (vide)
- **F3 le service de collaboration redémarre pendant que Paule écrit et que Carla propose** (robustesse, firefox/S) : 0/3
  - frappe de Paule arrivée chez Lucie : oui
  - suggestion de Carla dans le panneau de Paule : NON (vide)
- **F1 Carla (correctrice) perd le réseau en proposant, puis le retrouve** (robustesse, webkit/S) : 0/3
  - panneau de Paule : (vide)
- **F3 le service de collaboration redémarre pendant que Paule écrit et que Carla propose** (robustesse, webkit/S) : 0/3
  - frappe de Paule arrivée chez Lucie : oui
  - suggestion de Carla dans le panneau de Paule : NON (vide)
- **C1 ajout au milieu (une phrase, défaut d’affichage connu)** (correcteurs, en ligne) : 1/2
  - préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
  - affiché chez Carla : « Il faisait Note de Carla. nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
- **H2 (P19) Paule fait une suggestion, l’arrête, puis tape ailleurs : la suggestion reste-t-elle ?** (complements, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H3 (P19) Carla propose ; Paule active le suivi puis recharge : la suggestion devient-elle du texte ?** (complements, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H5 (P22) clic au bout de la dernière ligne, après une bascule du suivi** (complements, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H11 (P18) recette : en suivi, supprimer un paragraphe par double-clic et Suppr, accepter, puis rebasculer** (complements, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H12 (P18) recette : la même suppression, puis refuser, puis rebasculer** (complements, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H2 (P19) Paule fait une suggestion, l’arrête, puis tape ailleurs : la suggestion reste-t-elle ?** (complements, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H3 (P19) Carla propose ; Paule active le suivi puis recharge : la suggestion devient-elle du texte ?** (complements, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H5 (P22) clic au bout de la dernière ligne, après une bascule du suivi** (complements, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H11 (P18) recette : en suivi, supprimer un paragraphe par double-clic et Suppr, accepter, puis rebasculer** (complements, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H12 (P18) recette : la même suppression, puis refuser, puis rebasculer** (complements, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H2 (P19) Paule fait une suggestion, l’arrête, puis tape ailleurs : la suggestion reste-t-elle ?** (complements, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H3 (P19) Carla propose ; Paule active le suivi puis recharge : la suggestion devient-elle du texte ?** (complements, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H11 (P18) recette : en suivi, supprimer un paragraphe par double-clic et Suppr, accepter, puis rebasculer** (complements, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H12 (P18) recette : la même suppression, puis refuser, puis rebasculer** (complements, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **C4 Paule arbitre pendant que Carla continue d’écrire** (correcteurs, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (scenarios-correcteurs.mjs:209)
- **C4 Paule arbitre pendant que Carla continue d’écrire** (correcteurs, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (scenarios-correcteurs.mjs:209)
- **C4 Paule arbitre pendant que Carla continue d’écrire** (correcteurs, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (scenarios-correcteurs.mjs:209)
- **A3 en Corriger, la typographie à la frappe est coupée : la frappe reste telle quelle** (editeur, chromium/S) : 0/3 ; attendu inversé le 13/11/2026 : la typographie est coupée en suivi (décision du 08/11/2026)
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **A3 en Corriger, la typographie à la frappe est coupée : la frappe reste telle quelle** (editeur, firefox/S) : 0/3 ; attendu inversé le 13/11/2026 : la typographie est coupée en suivi (décision du 08/11/2026)
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **A3 en Corriger, la typographie à la frappe est coupée : la frappe reste telle quelle** (editeur, webkit/S) : 0/3 ; attendu inversé le 13/11/2026 : la typographie est coupée en suivi (décision du 08/11/2026)
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **F1 Paule perd le réseau en écrivant en suivi, puis le retrouve** (robustesse, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **F1 Paule perd le réseau en écrivant en suivi, puis le retrouve** (robustesse, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **F1 Paule perd le réseau en écrivant en suivi, puis le retrouve** (robustesse, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **E1 ce que chacun voit et peut faire** (roles, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (scenarios-roles.mjs:31)
- **E1 ce que chacun voit et peut faire** (roles, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (scenarios-roles.mjs:31)
- **E1 ce que chacun voit et peut faire** (roles, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (scenarios-roles.mjs:31)
- **B1 accepter une à une sa propre suggestion** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B1 refuser une à une sa propre suggestion** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B1 Tout accepter sa propre suggestion** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 bascules rapides et répétées, une lettre entre chaque** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 bascules répétées, une seconde après chaque bascule** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 activer puis arrêter le suivi, sans rien taper ; puis taper : la frappe est-elle directe ?** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 après une suggestion, arrêter le suivi et taper AILLEURS** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B3 suppression d’un mot en suivi, puis acceptée une à une** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B3 remplacement d’un mot en suivi** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B3 suppression à cheval sur deux paragraphes : refusée, avec un message (contournement)** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B4 insertions au début, au milieu et à la fin, en suivi** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B4 couper un paragraphe (Entrée) puis en fusionner deux, en suivi** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B5 Annuler en suivi, puis après l’arrêt** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B6 mise en forme (gras) en suivi : refusée (contournement)** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B7 basculer pendant que Carla écrit** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B7 basculer juste après la résolution d’un fil** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B8 deux éditeurs au même paragraphe, l’un en suivi, l’autre en direct** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B9 recharger en Corriger : le mode revient à celui de l’ouverture, les suggestions restent** (suivi, chromium/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B1 accepter une à une sa propre suggestion** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B1 refuser une à une sa propre suggestion** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B1 Tout accepter sa propre suggestion** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 bascules rapides et répétées, une lettre entre chaque** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 bascules répétées, une seconde après chaque bascule** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 activer puis arrêter le suivi, sans rien taper ; puis taper : la frappe est-elle directe ?** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 après une suggestion, arrêter le suivi et taper AILLEURS** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B3 suppression d’un mot en suivi, puis acceptée une à une** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B3 remplacement d’un mot en suivi** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B3 suppression à cheval sur deux paragraphes : refusée, avec un message (contournement)** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B4 insertions au début, au milieu et à la fin, en suivi** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B4 couper un paragraphe (Entrée) puis en fusionner deux, en suivi** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B5 Annuler en suivi, puis après l’arrêt** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B6 mise en forme (gras) en suivi : refusée (contournement)** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B7 basculer pendant que Carla écrit** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B7 basculer juste après la résolution d’un fil** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B8 deux éditeurs au même paragraphe, l’un en suivi, l’autre en direct** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B9 recharger en Corriger : le mode revient à celui de l’ouverture, les suggestions restent** (suivi, firefox/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B1 accepter une à une sa propre suggestion** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B1 refuser une à une sa propre suggestion** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B1 Tout accepter sa propre suggestion** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 bascules rapides et répétées, une lettre entre chaque** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 bascules répétées, une seconde après chaque bascule** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 activer puis arrêter le suivi, sans rien taper ; puis taper : la frappe est-elle directe ?** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 après une suggestion, arrêter le suivi et taper AILLEURS** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B3 suppression d’un mot en suivi, puis acceptée une à une** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B3 remplacement d’un mot en suivi** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B3 suppression à cheval sur deux paragraphes : refusée, avec un message (contournement)** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B4 insertions au début, au milieu et à la fin, en suivi** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B4 couper un paragraphe (Entrée) puis en fusionner deux, en suivi** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B5 Annuler en suivi, puis après l’arrêt** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B6 mise en forme (gras) en suivi : refusée (contournement)** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B7 basculer pendant que Carla écrit** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B7 basculer juste après la résolution d’un fil** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B8 deux éditeurs au même paragraphe, l’un en suivi, l’autre en direct** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B9 recharger en Corriger : le mode revient à celui de l’ouverture, les suggestions restent** (suivi, webkit/S) : 0/3
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H4 (P22) clic au bout de la dernière ligne, sans rien avant (témoin)** (complements, webkit/L) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin.. »
- **H5 (P22) clic au bout de la dernière ligne, après une bascule du suivi** (complements, webkit/L) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin. ⏎ Nouveau.. »
- **H6 (P22) clic au bout de la dernière ligne, après la fermeture de l’historique** (complements, webkit/L) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin.. »
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, webkit/L) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir** (commentaires, chromium/S) : 0/3 ; échoue sur la pile locale ; en ligne, il passait jusqu'au 14/11/2026 (04dd04e), échouait à 1831c4b, et repasse (2 sur 2) à b6aa77e le 14/11/2026 : l'échec en ligne n'est pas reproduit, cause non établie (le geste d'ouverture de l'onglet de la campagne a changé entre-temps, 11634ca) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - exception : locator.click: Timeout 30000ms exceeded. (scenarios-commentaires.mjs:354)
- **D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir** (commentaires, firefox/S) : 0/3 ; échoue sur la pile locale ; en ligne, il passait jusqu'au 14/11/2026 (04dd04e), échouait à 1831c4b, et repasse (2 sur 2) à b6aa77e le 14/11/2026 : l'échec en ligne n'est pas reproduit, cause non établie (le geste d'ouverture de l'onglet de la campagne a changé entre-temps, 11634ca) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - exception : locator.click: Timeout 30000ms exceeded. (scenarios-commentaires.mjs:354)
- **D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir** (commentaires, webkit/S) : 0/3 ; échoue sur la pile locale ; en ligne, il passait jusqu'au 14/11/2026 (04dd04e), échouait à 1831c4b, et repasse (2 sur 2) à b6aa77e le 14/11/2026 : l'échec en ligne n'est pas reproduit, cause non établie (le geste d'ouverture de l'onglet de la campagne a changé entre-temps, 11634ca) ; sous WebKit (M et S), même écart que la pile locale Chromium L (runs 36 et 37 du 15/11/2026, bilan du 15/11/2026) (docs/v2-tests/campagnes/2026-11-13-bilan.md)
  - exception : locator.click: Timeout 30000ms exceeded. (scenarios-commentaires.mjs:354)
- **H4 (P22) clic au bout de la dernière ligne, sans rien avant (témoin)** (complements, webkit/M) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin.. »
- **H5 (P22) clic au bout de la dernière ligne, après une bascule du suivi** (complements, webkit/M) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin. ⏎ Nouveau.. »
- **H6 (P22) clic au bout de la dernière ligne, après la fermeture de l’historique** (complements, webkit/M) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin.. »
- **H4 (P22) clic au bout de la dernière ligne, sans rien avant (témoin)** (complements, webkit/S) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - texte : « Il faisait nuit sur la ville. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare Fin.. »
- **H5 (P22) clic au bout de la dernière ligne, après une bascule du suivi** (complements, webkit/S) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **H6 (P22) clic au bout de la dernière ligne, après la fermeture de l’historique** (complements, webkit/S) : 0/3 ; Safari réel (Mac et iPhone) est correct (Sylvain, 14/11/2026) : écart du geste de clic sous le WebKit de Playwright, pas du produit (docs/v2-tests/campagnes/2026-11-14-2-bilan.md)
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:507)
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, chromium/L) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, chromium/M) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, chromium/S) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, en ligne) : 0/2 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « TEST Claude Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, firefox/L) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, firefox/M) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, firefox/S) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, webkit/M) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - Accepter « Paule ajoute « Ajout. » » : RIEN
- **B10 une autre éditrice accepte une à une la suggestion de Paule** (suivi, webkit/S) : 0/3 ; Accepter par une autre éditrice ne fait rien quand l’éditrice qui propose est l’auteure du texte voisin ; « Tout accepter » fonctionne. Décision de Sylvain (14/11/2026) : pour mémoire, aucune action (docs/v2-tests/campagnes/2026-11-14-bilan.md)
  - exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)

## Annexe : diagnostics (100)

Des relevés, sans verdict.

- ✖ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (chromium/L) : versions (2) : Version actuelle, 29 novembre 2026 à 20:08, Paule | Début du document, 29 novembre 2026 à 20:06, Paule
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (chromium/L) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (chromium/L) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (chromium/L) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (chromium/L) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (chromium/L) : référence (Paule) : « Il faisait nuit sur la ville.  EPdauilteh.. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (chromium/L) : Paule « Il faisait nuit sur la ville.  EPaduilteh.. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (chromium/L) : panneau : Paule supprime « X »
- ✖ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (chromium/M) : versions (2) : Version actuelle, 29 novembre 2026 à 20:09, Paule | Début du document, 29 novembre 2026 à 20:07, Paule
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (chromium/M) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (chromium/M) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (chromium/M) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (chromium/M) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (chromium/M) : référence (Paule) : « Il faisait nuit sur la ville.  EPdith.aule. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (chromium/M) : Paule « Il faisait nuit sur la ville.  EPdaule.ith. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (chromium/M) : panneau : Paule supprime « X »
- ⚠ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (chromium/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:507)
- ⚠ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (chromium/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- ⚠ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (chromium/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- ⚠ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (chromium/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- ⚠ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (chromium/S) : exception : locator.click: Timeout 30000ms exceeded. (scenarios-complements.mjs:365)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (chromium/S) : référence (Paule) : « Il faisait nuit sur la ville.  PEaduilteh.. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (chromium/S) : Paule « Il faisait nuit sur la ville.  EPdith.aule. » ; Edith pareil
- ⚠ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (chromium/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- ✖ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (en ligne) : versions (2) : Version actuelle, 29 novembre 2026 à 21:32, TEST Claude Paule | Début du document, 29 novembre 2026 à 21:30, TEST Claude Paule
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (en ligne) : juste après l’arrêt : Paule TEST Claude Paule ajoute « Ajout. » ; Edith TEST Claude Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (en ligne) : panneau d’Edith (Paule en suivi) : TEST Claude Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (en ligne) : panneau de Paule : TEST Claude Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (en ligne) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (en ligne) : référence (Paule) : « Il faisait nuit sur la ville. P aEudlieth.. »
- ⚠ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (en ligne) : exception : page.waitForSelector: Timeout 30000ms exceeded. (scenarios-complements.mjs:412)
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (en ligne) : panneau : TEST Claude Paule supprime « X »
- ✖ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (firefox/L) : versions (2) : Version actuelle, 29 novembre 2026 à 20:33, Paule | Début du document, 29 novembre 2026 à 20:31, Paule
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (firefox/L) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (firefox/L) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (firefox/L) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (firefox/L) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (firefox/L) : référence (Paule) : « Il faisait nuit sur la ville.  EPdauilteh.. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (firefox/L) : Paule « Il faisait nuit sur la ville.  PEaduilteh.. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (firefox/L) : panneau : Paule supprime « X »
- ✖ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (firefox/M) : versions (2) : Version actuelle, 29 novembre 2026 à 20:28, Paule | Début du document, 29 novembre 2026 à 20:26, Paule
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (firefox/M) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (firefox/M) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (firefox/M) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (firefox/M) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (firefox/M) : référence (Paule) : « Il faisait nuit sur la ville.  PEaduilteh.. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (firefox/M) : Paule « Il faisait nuit sur la ville.  PEaduilteh.. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (firefox/M) : panneau : Paule supprime « X »
- ⚠ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (firefox/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:507)
- ⚠ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (firefox/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- ⚠ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (firefox/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- ⚠ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (firefox/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- ⚠ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (firefox/S) : exception : locator.click: Timeout 30000ms exceeded. (scenarios-complements.mjs:365)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (firefox/S) : référence (Paule) : « Il faisait nuit sur la ville.  PEaudle.ith. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (firefox/S) : Paule « Il faisait nuit sur la ville.  PEaudlei.th. » ; Edith pareil
- ⚠ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (firefox/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- ✖ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (webkit/L) : versions (2) : Version actuelle, 29 novembre 2026 à 20:19, Paule | Début du document, 29 novembre 2026 à 20:17, Paule
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (webkit/L) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (webkit/L) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (webkit/L) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (webkit/L) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (webkit/L) : référence (Paule) : « Il faisait nuit sur la ville.  PaEudlite.h. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (webkit/L) : Paule « Il faisait nuit sur la ville.  EdPitah.ule. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (webkit/L) : panneau : Paule supprime « X »
- ✖ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (webkit/M) : versions (2) : Version actuelle, 29 novembre 2026 à 20:24, Paule | Début du document, 29 novembre 2026 à 20:22, Paule
- ✔ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (webkit/M) : juste après l’arrêt : Paule Paule ajoute « Ajout. » ; Edith Paule ajoute « Ajout. » ; affiché chez Paule oui
- ✔ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (webkit/M) : panneau d’Edith (Paule en suivi) : Paule ajoute « Ajout. »
- ✔ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (webkit/M) : panneau de Paule : Paule ajoute « Ajout. »
- ✔ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (webkit/M) : texte principal (Lucie) : « Il faisait nuit sur la ville. ⏎ Nouveau paragraphe. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. » ; panneau ensuite (vide)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (webkit/M) : référence (Paule) : « Il faisait nuit sur la ville.  EPaule.dith. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (webkit/M) : Paule « Il faisait nuit sur la ville.  PEdith.aule. » ; Edith pareil
- ✖ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (webkit/M) : panneau : Paule supprime « X »
- ⚠ H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ? (webkit/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:507)
- ⚠ H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs (webkit/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- ⚠ H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs (webkit/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- ⚠ H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe (webkit/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- ⚠ H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter » (webkit/S) : exception : locator.click: Timeout 30000ms exceeded. (scenarios-complements.mjs:365)
- ✔ H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard (webkit/S) : référence (Paule) : « Il faisait nuit sur la ville.  PaEuledi.th. »
- ✔ H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ? (webkit/S) : Paule « Il faisait nuit sur la ville.  PaEuldiet.h. » ; Edith pareil
- ⚠ H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter » (webkit/S) : exception : locator.click: Timeout 30000ms exceeded. (gestes.mjs:64)
- ✖ C2 deux correcteurs au même endroit, en même temps (chromium/L) : affiché : Carla « Il faisait nuit sur la ville.  CCarylrai.l. », Cyril « Il faisait nuit sur la ville.  CCarylrai.l. », Paule « Il faisait nuit sur la ville.  CCarylrai.l. »
- ✖ C2 deux correcteurs au même endroit, en même temps (chromium/M) : affiché : Carla « Il faisait nuit sur la ville.  CCayrrlial.. », Cyril « Il faisait nuit sur la ville.  CCayrrlial.. », Paule « Il faisait nuit sur la ville.  CCayrrlial.. »
- ✖ C2 deux correcteurs au même endroit, en même temps (chromium/S) : affiché : Carla « Il faisait nuit sur la ville.  CCayrrlial.. », Cyril « Il faisait nuit sur la ville.  CCayrrlial.. », Paule « Il faisait nuit sur la ville.  CCayrrlial.. »
- ✖ C2 deux correcteurs au même endroit, en même temps (en ligne) : affiché : Carla « Il faisait nuit sur la ville. Cy rCialr.la. », Cyril « Il faisait nuit sur la ville. Cy rCialr.la. », Paule « Il faisait nuit sur la ville. Cy rCialr.la. »
- ✖ C2 deux correcteurs au même endroit, en même temps (firefox/L) : affiché : Carla « Il faisait nuit sur la ville.  CCyarrlial.. », Cyril « Il faisait nuit sur la ville.  CCyarrlial.. », Paule « Il faisait nuit sur la ville.  CCyarrlial.. »
- ✖ C2 deux correcteurs au même endroit, en même temps (firefox/M) : affiché : Carla « Il faisait nuit sur la ville.  CaCrlay.ril. », Cyril « Il faisait nuit sur la ville.  CaCrlay.ril. », Paule « Il faisait nuit sur la ville.  CaCrlay.ril. »
- ✖ C2 deux correcteurs au même endroit, en même temps (firefox/S) : affiché : Carla « Il faisait nuit sur la ville.  CCyarrilla.. », Cyril « Il faisait nuit sur la ville.  CCyarrilla.. », Paule « Il faisait nuit sur la ville.  CCyarrilla.. »
- ✖ C2 deux correcteurs au même endroit, en même temps (webkit/L) : affiché : Carla « Il faisait nuit sur la ville.  CCayrlrai.l. », Cyril « Il faisait nuit sur la ville.  CCayrlrai.l. », Paule « Il faisait nuit sur la ville.  CCayrlrai.l. »
- ✖ C2 deux correcteurs au même endroit, en même temps (webkit/M) : affiché : Carla « Il faisait nuit sur la ville.  CCayrrill.a. », Cyril « Il faisait nuit sur la ville.  CCayrrill.a. », Paule « Il faisait nuit sur la ville.  CCayrrill.a. »
- ✖ C2 deux correcteurs au même endroit, en même temps (webkit/S) : affiché : Carla « Il faisait nuit sur la ville.  CCayrrilla.. », Cyril « Il faisait nuit sur la ville.  CCayrrilla.. », Paule « Il faisait nuit sur la ville.  CCayrrilla.. »
- ≈ A4 deux éditeurs en même temps, au même endroit (chromium/L) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  Edith.Paule. »
- ✖ A4 deux éditeurs en même temps, au même endroit (chromium/M) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  EPaule.dith. »
- ✖ A4 deux éditeurs en même temps, au même endroit (chromium/S) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  PEaduilteh.. »
- ✖ A4 deux éditeurs en même temps, au même endroit (en ligne) : convergence : oui ; § 1 : « Il faisait nuit sur la ville. Pa uElde.ith. »
- ✖ A4 deux éditeurs en même temps, au même endroit (firefox/L) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  EPdauile.th. »
- ✖ A4 deux éditeurs en même temps, au même endroit (firefox/M) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  EPaduilet.h. »
- ✖ A4 deux éditeurs en même temps, au même endroit (firefox/S) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  PEaduliet.h. »
- ✖ A4 deux éditeurs en même temps, au même endroit (webkit/L) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  PEadiulth.e. »
- ≈ A4 deux éditeurs en même temps, au même endroit (webkit/M) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  PaEuldei.th. »
- ✖ A4 deux éditeurs en même temps, au même endroit (webkit/S) : convergence : oui ; § 1 : « Il faisait nuit sur la ville.  EPaduilth.e. »
