# Campagne de test de la v2, 2026-12-04 (1954dd7)

**À traiter : 0 régression(s), 4 scénario(s) instable(s), 0 script(s) en panne.**

Défauts connus toujours là : 0. Défauts connus qui passent maintenant : 0. À qualifier (combinaison jamais passée au bilan) : 0. Scénarios hors référence : 0. Scénarios de la référence non joués : 67.

## Tableau

Scénarios passés sur scénarios joués (hors diagnostics et sans objet), par famille ; entre parenthèses, les scripts en panne.

| Famille | chromium/L | en ligne |
| --- | --- | --- |
| commentaires | 15/15 | 14/15 |
| correcteurs | 14/14 | 11/14 |
| **Total** | 29/29 | 25/29 |

## Scénarios instables (4)

Attendus, et ne passent qu’une partie des fois.

- **2 fois**, instable : préparation en panne : texte de départ absent chez Lucie (commun.mjs:N)
  - où : en ligne
  - scénarios : C1, C4
- **1 fois**, instable : ancres chez Edith : (aucune)
  - où : en ligne
  - scénarios : D3
- **1 fois**, instable : affiché chez Carla : « … »
  - où : en ligne
  - scénarios : C1

## Écarts entre local et en ligne (4)

Le même scénario, sous Chromium en format L, ne donne pas le même verdict sur la pile locale et sur app.amend.ink.

- **D3 commenter un passage, puis Paule le supprime** (commentaires) : passe en local, instable en ligne ; ancres chez Edith : (aucune)
- **C1 ajout au début** (correcteurs) : passe en local, instable en ligne ; affiché chez Carla : « Ce soir, Il faisait nuit sur la ville. »
- **C1 suppression au début** (correcteurs) : passe en local, instable en ligne ; préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
- **C4 Paule arbitre pendant que Carla continue d’écrire** (correcteurs) : passe en local, instable en ligne ; préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)

## Matrice

✔ passé, ✖ échoué, ≈ instable, ⚠ script en panne, · diagnostic ou sans objet, vide : non joué.

| Scénario | chromium/L | en ligne |
| --- | :-: | :-: |
| commentaires : D1 Carla (correctrice) crée un commentaire | ✔ | ✔ |
| commentaires : D1 Carla modifie son message | ✔ | ✔ |
| commentaires : D1 Edith répond par l’interface ; Paule voit la réponse dans le fil | ✔ | ✔ |
| commentaires : D1 Edith supprime sa réponse | ✔ | ✔ |
| commentaires : D1 Paule (éditrice) crée un commentaire : l’ancre chez Edith et Carla, pas  | ✔ | ✔ |
| commentaires : D1 Paule réagit au message de Carla | ✔ | ✔ |
| commentaires : D2 Carla supprime son fil (son seul message) | ✔ | ✔ |
| commentaires : D2 le fil reste à qui l’a ouvert (Q4) : Carla supprime son premier message  | ✔ | ✔ |
| commentaires : D2 Paule résout par l’interface : l’ancre disparaît chez tous | ✔ | ✔ |
| commentaires : D2 retrouver un fil résolu dans l’onglet « Commentaires » et le rouvrir | ✔ | ✔ |
| commentaires : D2 rouvrir un fil résolu | ✔ | ✔ |
| commentaires : D3 commenter un mot, puis Carla le remplace en suggestion ; Paule accepte | ✔ | ✔ |
| commentaires : D3 commenter un mot, puis Paule le remplace en direct | ✔ | ✔ |
| commentaires : D3 commenter un passage, puis Paule le supprime | ✔ | ≈ |
| commentaires : D4 commenter une sélection à cheval sur deux paragraphes : le message (Q3) | ✔ | ✔ |
| correcteurs : C1 ajout à la fin | ✔ | ✔ |
| correcteurs : C1 ajout au début | ✔ | ≈ |
| correcteurs : C1 ajout au milieu (un mot) | ✔ | ✔ |
| correcteurs : C1 ajout au milieu (une phrase, défaut d’affichage connu) | ✔ | ✔ |
| correcteurs : C1 remplacement à la fin | ✔ | ✔ |
| correcteurs : C1 remplacement au début | ✔ | ✔ |
| correcteurs : C1 remplacement au milieu | ✔ | ✔ |
| correcteurs : C1 suppression à la fin | ✔ | ✔ |
| correcteurs : C1 suppression au début | ✔ | ≈ |
| correcteurs : C1 suppression au milieu | ✔ | ✔ |
| correcteurs : C2 deux correcteurs au même endroit, en même temps | · | · |
| correcteurs : C2 une suggestion sur une suggestion (Cyril corrige l’ajout de Carla) | ✔ | ✔ |
| correcteurs : C3 nouveau paragraphe proposé | ✔ | ✔ |
| correcteurs : C3 paragraphe entier supprimé proposé : refusé à cheval, accepté vidé | ✔ | ✔ |
| correcteurs : C4 Paule arbitre pendant que Carla continue d’écrire | ✔ | ≈ |

## Non joués (67)

- complements :: H1 (P19) Carla propose ; Paule tape ailleurs en direct : la suggestion reste-t-elle ?
- complements :: H10 (P24) « deux:points » ouvre-t-il le sélecteur d’émojis ?
- complements :: H11 (P18) recette : en suivi, supprimer un paragraphe par double-clic et Suppr, accepter, puis rebasculer
- complements :: H12 (P18) recette : la même suppression, puis refuser, puis rebasculer
- complements :: H13 (diagnostic de 4) Paule fait une suggestion et arrête le suivi ; on attend, Edith tape ailleurs, puis Paule tape ailleurs
- complements :: H14 (diagnostic de 4) Paule fait une suggestion et garde le suivi ; Edith tape ailleurs
- complements :: H15 (diagnostic de 4) Paule fait une suggestion, arrête, puis tape AVANT elle dans le même paragraphe
- complements :: H16 (diagnostic de 6) Carla propose un paragraphe ; Paule fait « Tout accepter »
- complements :: H18 (diagnostic de 8) lectrice et éditrice spectatrice après deux éditeurs au même endroit ; rechargement si en retard
- complements :: H19 (diagnostic de 8) deux éditeurs au même endroit, puis tout le monde ferme : le texte est-il complet à la réouverture ?
- complements :: H2 (P19) Paule fait une suggestion, l’arrête, puis tape ailleurs : la suggestion reste-t-elle ?
- complements :: H20 (diagnostic de 1) en suivi, supprimer un paragraphe par double-clic et Suppr, puis « Tout accepter »
- complements :: H3 (P19) Carla propose ; Paule active le suivi puis recharge : la suggestion devient-elle du texte ?
- complements :: H4 (P22) clic au bout de la dernière ligne, sans rien avant (témoin)
- complements :: H5 (P22) clic au bout de la dernière ligne, après une bascule du suivi
- complements :: H6 (P22) clic au bout de la dernière ligne, après la fermeture de l’historique
- complements :: H7 (P21) restaurer une version : confirmation ? l’état d’avant est-il gardé ?
- complements :: H8 (P23) instantanés : combien après deux minutes de travail, et « Version actuelle » est-elle à jour ?
- complements :: H9 (P16) la lectrice rattrape-t-elle deux éditeurs qui tapent au même endroit ? (30 s)
- editeur :: A1 Annuler et Rétablir : Paule n’annule que ce qu’elle a fait
- editeur :: A1 frappe, Entrée, puis Retour arrière en début de paragraphe (fusion)
- editeur :: A1 gras et italique (Ctrl+B, Ctrl+I)
- editeur :: A1 titre et liste par les raccourcis « # » et « - »
- editeur :: A2 collage HTML d’un traitement de texte
- editeur :: A2 collage de 10 000 signes
- editeur :: A2 collage de 100 000 signes
- editeur :: A2 collage de texte brut sur plusieurs lignes
- editeur :: A3 en Corriger, la typographie à la frappe est coupée : la frappe reste telle quelle
- editeur :: A3 typographie au collage
- editeur :: A3 typographie à la frappe
- editeur :: A4 deux éditeurs en même temps, au même endroit
- editeur :: A4 deux éditeurs en même temps, dans des paragraphes différents
- editeur :: A4 deux éditeurs en même temps, dans le même paragraphe
- historique :: G1 nommer une version, relire, puis revenir à cette version
- robustesse :: F1 Carla (correctrice) perd le réseau en proposant, puis le retrouve
- robustesse :: F1 Edith perd le réseau en écrivant en direct, puis le retrouve
- robustesse :: F1 Paule perd le réseau en écrivant en suivi, puis le retrouve
- robustesse :: F2 Paule a deux onglets sur le même document et écrit dans les deux
- robustesse :: F2 Paule recharge juste après avoir tapé
- robustesse :: F3 le service de collaboration redémarre pendant que Paule écrit et que Carla propose
- roles :: E1 ce que chacun voit et peut faire
- roles :: E2 Carla passe de correctrice à éditrice, le document ouvert
- roles :: E2 Carla perd son accès, le document ouvert
- roles :: E2 Edith passe d’éditrice à lectrice, le document ouvert
- suivi :: B1 Tout accepter sa propre suggestion
- suivi :: B1 accepter une à une sa propre suggestion
- suivi :: B1 refuser une à une sa propre suggestion
- suivi :: B10 une autre éditrice accepte une à une la suggestion de Paule
- suivi :: B2 activer puis arrêter le suivi, sans rien taper ; puis taper : la frappe est-elle directe ?
- suivi :: B2 après une suggestion, arrêter le suivi et taper AILLEURS
- suivi :: B2 après une suggestion, arrêter le suivi et taper JUSTE APRÈS elle
- suivi :: B2 bascules rapides et répétées, une lettre entre chaque
- suivi :: B2 bascules répétées, une seconde après chaque bascule
- suivi :: B2 sans jamais activer le suivi, la frappe est directe (témoin)
- suivi :: B3 remplacement d’un mot en suivi
- suivi :: B3 suppression d’un mot en suivi, puis acceptée une à une
- suivi :: B3 suppression à cheval sur deux paragraphes : refusée, avec un message (contournement)
- suivi :: B4 couper un paragraphe (Entrée), accepté ; en fusionner deux, refusé (contournement)
- suivi :: B4 insertions au début, au milieu et à la fin, en suivi
- suivi :: B5 Annuler en suivi, puis après l’arrêt
- suivi :: B6 mise en forme (gras) en suivi : refusée (contournement)
- suivi :: B7 basculer juste après la résolution d’un fil
- suivi :: B7 basculer pendant que Carla écrit
- suivi :: B8 deux éditeurs au même paragraphe, l’un en suivi, l’autre en direct
- suivi :: B9 recharger en Corriger : le mode revient à celui de l’ouverture, les suggestions restent
- editeur :: A5 photo lourde (13 Mo) : réduite à 2 000 px et gardée sous 5 Mo, la même chez tout le monde
- editeur :: A5 GIF : gardé tel quel (l’animation est conservée), la même chez tout le monde

## Annexe : le détail des écarts (4)

- **D3 commenter un passage, puis Paule le supprime** (commentaires, en ligne) : 1/2
  - ancres chez Edith : (aucune)
  - fils (API) : 1 (un fil sans ancre reste-t-il quelque part ?)
  - préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
- **C1 ajout au début** (correcteurs, en ligne) : 1/2
  - affiché chez Carla : « Ce soir, Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
  - panneau de Paule (1) : Quelqu’un ajoute « Ce soir, »
- **C1 suppression au début** (correcteurs, en ligne) : 1/2
  - préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
  - affiché chez Carla : « Il faisait nuit sur la ville. »
  - texte principal avant arbitrage : inchangé
- **C4 Paule arbitre pendant que Carla continue d’écrire** (correcteurs, en ligne) : 1/2
  - préparation en panne : texte de départ absent chez Lucie (commun.mjs:186)
  - Paule accepte « TEST Claude Carla ajoute « Un. » » pendant la frappe de Carla
  - texte principal (Lucie) : « Il faisait nuit sur la ville. Un. ⏎ Les quais étaient déserts et le vent soufflait. ⏎ Paule marchait vers la gare. »

## Annexe : diagnostics (2)

Des relevés, sans verdict.

- ✖ C2 deux correcteurs au même endroit, en même temps (chromium/L) : affiché : Carla « Il faisait nuit sur la ville.  CCayrrlial.. », Cyril « Il faisait nuit sur la ville.  CCayrrlial.. », Paule « Il faisait nuit sur la ville.  CCayrrlial.. »
- ✖ C2 deux correcteurs au même endroit, en même temps (en ligne) : affiché : Carla « Il faisait nuit sur la ville. C yCrairll.a. », Cyril « Il faisait nuit sur la ville. C yCrairll.a. », Paule « Il faisait nuit sur la ville. C yCrairll.a. »
