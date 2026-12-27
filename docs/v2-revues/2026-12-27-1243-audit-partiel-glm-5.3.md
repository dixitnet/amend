# Audit partiel avant fusion (2026-12-27)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 802625 signes envoyés, 2604 reçus (et 17975 de réflexion) ; réflexion `low` ; 30 s ; arrêt : stop
- Diff audité : `v2/` de `main` à `f4cc7f4` (41 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Diff de correctifs post-audit du 27/12/2026 : courses entre réponses, effacement différé, accès retiré en cours de réponse, durcissement des entrées. L'ensemble est bien couvert par des tests et respecte le graphe des couches. Je relève un commentaire de documentation déplacé, deux points à vérifier (contrainte en base, comptage de la sélection) et une disparité de traitement des erreurs de notre code.

## Constats
1. **[mineur]** grille 8 (typographie du code), `v2/adaptateurs/blocknote/export.js:153-155` : le commentaire « Un contenu en ligne, liens compris, avec un style de plus » documente `avecStyle`, mais l'insertion du commentaire de `niveauDeTitre` entre les deux le détache de sa fonction. Proposer de déplacer le nouveau commentaire (et sa constante) au-dessus du commentaire existant.
2. **[question]** grille 6, `v2/adaptateurs/postgres/comptes-equipes.js:40-44` : `supprimerEquipe` ne garde plus le garde `not exists` et repose entièrement sur une clé étrangère `documents → equipes` qui refuserait la suppression. Le diff ne montre pas que cette contrainte existe (et avec quel comportement : `restrict` ?). Vérifier qu'elle est bien en base ; sinon une équipe pourrait être supprimée avec ses documents orphelins.
3. **[question]** grille 6, `v2/application/serveur/margo.js:308-309` : `signesLus` passe de `signesSelection` à `0` avec le commentaire « sélection comprise, comptée là seulement », mais le diff ne montre pas où la sélection est désormais ajoutée au compte. Si elle ne l'est nulle part, la consommation réelle est sous-comptée. À vérifier dans le code non montré (outil `lire` ou premier message).
4. **[mineur]** grille 6, `v2/adaptateurs/yhub/client.js:36-39` : le `catch` convertit toute erreur du `fetch` — y compris une `TypeError` due à un défaut de notre code (mauvais arguments, par exemple) — en `collaboration-indisponible`. C'était précisément ce que `v2/application/serveur/commentaires.js:154` distinguait avant (trace pour une `TypeError`). Proposer de ne convertir que les erreurs réseau/délai (`TypeError` de fetch, `TimeoutError`, `AbortError`) et de laisser remonter les autres.
5. **[mineur]** grille 7, `v2/adaptateurs/blocknote/index.jsx:1194-1196` : le garde du geste d'entrée en modification (appel de note, lien, bouton, champ) n'a pas de test dans le diff, pas plus que l'effet qui émet `EVENEMENT_REGLAGE` (`index.jsx:949-955`) — l'extension est testée, pas le branchement de l'adaptateur. Proposer au minimum un test de l'effet (le mode change, l'événement part aux tables).

## Points de grille sans remarque
1, 2, 3, 5, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. *Juste*, corrigé : le commentaire est revenu au-dessus de `avecStyle`.
2. *Vérifié* : la clé étrangère existe, `on delete restrict` (`adaptateurs/postgres/schema-comptes.js:89`). C'est elle qui annule maintenant la transaction ; la garde retirée laissait passer une équipe sans membre.
3. *Faux* : la sélection est dans le premier message, dont les signes sont comptés (`signesDemande: signes(premier)`). Elle était comptée deux fois ; elle l'est une fois.
4. *Voulu* : le `try` n'entoure que l'appel réseau, et `fetch` rend une `TypeError` pour toute panne de réseau ; on ne peut pas les distinguer par le type. Le message d'origine reste dans l'erreur.
5. *Juste en partie* : l'effet sur les tables est éprouvé dans la pile (`editeur.test.js`) ; le geste au téléphone aussi (`telephone.test.js`), joués dans leur version finale.

## Arbitrage de Sylvain

(À compléter.)
