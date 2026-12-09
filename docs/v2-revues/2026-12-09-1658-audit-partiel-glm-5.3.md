# Audit partiel avant fusion (2026-12-09)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 631113 signes envoyés, 2317 reçus (et 2859 de réflexion) ; réflexion `low` ; 25 s ; arrêt : stop
- Diff audité : `v2/` de `77691c1` à `faa3dc9` (3 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Lot de design conforme dans son principe : une seule couche touchée (`v2/design/` plus l'ADR 0008), le réglage est décidé par Sylvain et noté dans la table, la feuille porte la clé du réglage comme l'exige la révision du 08/11/2026. Le montage (variable CSS lue sur le conteneur, transmise au rendu de BlockNote) reprend celui, déjà accepté, du fil de commentaires choisi. Deux points à éclaircir : le choix de la nuance pleine `filled` pour un fond, et l'exactitude des noms de classes BlockNote visés.

## Constats
1. **[question]**, grille 9 (design/ADR), `v2/design/feuilles/coquille.css:182` — Le fond de la version choisie utilise `--mantine-primary-color-filled` (nuance pleine), alors que le réglage analogue du fil de commentaires choisi (`css.commentaires.filChoisi`, ADR 0008) utilise la teinte claire (`--mantine-primary-color-light`) précisément pour garder le texte lisible. La décision de Sylvain (« couleur de l'interface ») ne précise pas la nuance ; un fond plein derrière le texte de la version peut poser un problème de contraste (règle 22). Proposer à Sylvain la teinte claire, ou vérifier le contraste du texte sur `filled`.
2. **[question]**, grille 2 (API publique), `v2/design/feuilles/coquille.css:184` — Les sélecteurs visent les classes internes de BlockNote `.bn-snapshot.selected`, `.bn-snapshot-comparison-source`, `.bn-snapshot.comparing`. C'est le même procédé que les règles existantes de la feuille (`.bn-threads-sidebar .bn-thread`, ligne 172), donc cohérent avec la pratique acceptée ; mais ces noms ne sont pas une API documentée et peuvent changer à la montée de version suivante. Vérifier qu'un test de contrat (rendu de l'historique) couvre ces classes, ou les noter dans la veille.
3. **[mineur]**, grille 7 (tests), `v2/design/feuilles/coquille.css:177` — Le contrat statique (`contrats/statiques/design-decide.test.js`) vérifie la concordance entre la table de l'ADR 0008 et les règles des feuilles ; la nouvelle entrée `css.historique.versionChoisie` est bien posée des deux côtés, mais rien ne teste visuellement que la version choisie et la version comparée reçoivent bien la couleur (le fil de commentaires choisi a été validé sur capture). Un parcours Playwright ou une capture de contrôle suffirait.

## Points de grille sans remarque
1, 3, 4, 5, 6, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

1. *Faux*. Seule la teinte change : BlockNote met déjà la version choisie en nuance pleine, texte blanc (`.bn-snapshot.selected`, `--mantine-primary-color-filled`, `color: white`), comme un bouton plein de Mantine, dont le contraste est celui de la couleur de l'interface. Le fil choisi des commentaires est en teinte claire parce que BlockNote l'y met déjà ; chaque fois, on garde la nuance de BlockNote et on change la couleur. Capture vérifiée (texte blanc lisible sur le rouge de l'interface).
2. *Juste*, couvert : le test de la pile de l'historique vérifie maintenant que la version choisie a la couleur de l'interface (il échoue avec le bleu de BlockNote : essayé). Une montée de version qui renommerait ces classes le ferait échouer.
3. *Juste*, même correction que le 2.

## Arbitrage de Sylvain

(À compléter.)
