# Audit partiel avant fusion (2026-12-23)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 709849 signes envoyés, 2602 reçus (et 6669 de réflexion) ; réflexion `low` ; 20 s ; arrêt : stop
- Diff audité : `v2/` de `621d5d4` à `ec4c9f41` (7 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce diff règle deux défauts réels (le collage d'un fragment sans bloc devenait un « Titre » ; le champ d'invitation ne se vidait pas), avec des tests de pile qui couvrent les deux comportements. Le montage du schéma (le paragraphe refuse les `data-amend-bloc`) est cohérent avec le retrait de `runsBefore`. Les réserves portent sur la logique d'invitation qui remonte dans le composant de présentation, sur un cas limite du nouveau `parse` (valeur `data-amend-bloc` inconnue), et sur une attente arbitraire dans un test.

## Constats
1. **[mineur]** Grille 1 (design/technique), `v2/design/composants/PanneauPartage.jsx:81-88` — le composant de présentation attend maintenant le résultat de `surInviter` et décide, selon ce booléen, de vider le champ : c'est une règle de comportement (« l'invitation partie, le champ se vide ») qui vit dans la couche design, alors que la règle 16 veut des composants de présentation qui ne connaissent pas les règles. La garde `champ.value.trim() === courriel` est de la logique d'état. Proposition : que le composant technique (Membres/Partage) vide le champ après un appel réussi (par une clé de réinitialisation ou un rappel `surInvitationPartie`), ou demander à Sylvain d'accepter cet écart en une ligne de l'ADR 0008.
2. **[question]** Grille 6 (cas limite), `v2/adaptateurs/blocknote/schema.js:31` — le nouveau `parse` du paragraphe renvoie `undefined` dès que l'attribut `data-amend-bloc` est présent, sans vérifier sa valeur. Un HTML portant `data-amend-bloc="inconnu"` (ou une valeur d'un bloc non enregistré) serait refusé à la fois par le paragraphe et par les extensions Titre/Sous-titre/Légende/Bibliographie : le contenu du bloc risque d'être perdu au collage plutôt que de tomber en paragraphe. Par ailleurs, `el.hasAttribute` suppose un `Element` ; vérifier ce que BlockNote passe ici (nœud texte possible ?). Proposition : ne refuser que les valeurs connues (ou replier sur `paragraph.implementation.parse` pour une valeur inconnue), et un test du cas.
3. **[mineur]** Grille 7 (tests), `v2/contrats/pile/comptes.test.js:69` — `attendre(300)` est une attente arbitraire : elle rend le test lent et ne garantit pas qu'un vidage tardif du champ (plus de 300 ms après la réponse) serait détecté. Le test ne vérifie pas non plus qu'un message d'erreur s'affiche pour l'invitation refusée (seule la conservation de l'adresse est testée). Proposition : attendre un état observable (le message d'erreur, ou l'absence de vidage après le `recharger`), et supprimer la temporisation.

## Points de grille sans remarque
2, 3, 4 (hors A1), 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

1. *Laissé tel quel*, à l'arbitrage de Sylvain : le champ n'est pas piloté par l'application, le composant est seul à le tenir ; il ne connaît ni la règle d'invitation ni l'erreur, seulement « abouti ou non », que l'application décide et lui rend. Le vider depuis l'application demanderait de lui faire connaître le champ, ou une clé de réinitialisation qui remettrait aussi le rôle à sa valeur de départ.
2. *Juste*, corrigé : le paragraphe ne laisse plus que les quatre marques connues (`titre`, `sousTitre`, `legende`, `bibliographie`) ; une marque inconnue donne un paragraphe, comme avant. Test ajouté (`tests/unitaires/importation.test.js`), avec le fragment sans paragraphe et le titre marqué. `parse` ne reçoit que des éléments (règle `tag` de ProseMirror).
3. *Juste*, corrigé : le test attend le message d'erreur affiché, sans temporisation.

## Arbitrage de Sylvain

(À compléter.)
