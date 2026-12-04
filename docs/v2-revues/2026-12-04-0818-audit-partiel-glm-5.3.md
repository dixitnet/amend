# Audit partiel avant fusion (2026-12-04)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 570680 signes envoyés, 3123 reçus (et 5373 de réflexion) ; réflexion `low` ; 37 s ; arrêt : stop
- Diff audité : `v2/` de `4a3e2f8` à `342c442` (7 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff traite la suppression d'un bloc entier en mode suggestion : elle sort de la liste des cartes (la refuser à l'unité l'appliquait, défaut amont), la poignée de bloc disparaît en Corriger, et l'information remonte à l'application par un champ `horsListe`. L'ensemble est cohérent avec les règles et le registre de veille, testé en unitaire et en pile. Deux points fragiles : le comptage porté par une propriété non énumérable sur un tableau, et l'indexation des suggestions cliquées dans le texte après filtrage.

## Constats
1. **[question]** Grille 6 (correction), `v2/adaptateurs/blocknote/index.jsx:419` — `surSuggestionChoisie` donne « son rang dans la liste donnée à `surSuggestions` » ; la liste est désormais **filtrée** (`v2/adaptateurs/blocknote/suggestions.js:273`), alors que le clic dans le texte porte sur toutes les suggestions, y compris celles écartées. Si l'index vient de l'éditeur (non filtré), un bloc supprimé avant une carte cliquée décale les rangs et l'application ouvrira la mauvaise carte. À vérifier : comment le rang est calculé et si un clic sur une suggestion `horsListe` est possible.
2. **[mineur]** Grille 4 (simplicité), `v2/adaptateurs/blocknote/suggestions.js:276` — porter le compte dans une propriété non énumérable d'un tableau est un tour fragile : toute copie (`[...liste]`, JSON, `slice`) le perd silencieusement, et `liste.horsListe` ressemble à un champ absent pour qui lit le code sans le commentaire. Renvoyer `{ liste, horsListe }` (ou un second retour) serait plus explicite ; si le tour est retenu pour ne pas changer l'API, un test vérifiant sa survie au passage dans `surSuggestions` suffirait.
3. **[mineur]** Grille 7 (tests), `v2/contrats/pile/relecture.test.js:972` — l'ancien test supprimé vérifiait aussi qu'« ailleurs, la frappe passe » (la saisie dans le paragraphe voisin d'une ligne proposée à la suppression) ; le nouveau test de `margo.test.js` (refus dans le bloc, « Tout refuser ») ne reprend pas cette moitié. Le test générique de la ligne 986 couvre les bords d'une suppression *en ligne*, pas le cas « bloc entier supprimé + frappe ailleurs ». Proposer d'ajouter la vérification « la frappe passe ailleurs » au test de `v2/contrats/pile/margo.test.js:635`.
4. **[mineur]** Grille 6, `v2/application/client/Edition.jsx:368` — `invisibles` devient vrai dès que `horsListe > 0`, même quand la liste affiche des cartes ; l'invitation existante ( « ne s'affichent pas dans la liste ») a été écrite pour le cas « liste vide ». Vérifier que sa formulation reste juste quand des cartes sont visibles en même temps (et qu'elle gère le pluriel, règle 26).
5. **[question]** Grille 6, `v2/adaptateurs/blocknote/index.jsx:663` — en Corriger, `nombre` vaut `liste.length`, qui exclut désormais les suppressions de bloc ; le compte du bandeau/pastille peut donc être inférieur au nombre réel de corrections en attente (`enAttente` restant vrai tant que `horsListe` existe). Si c'est voulu (le volet l'explique), le noter dans le JSDoc de la ligne 416, qui dit encore « la longueur de la liste ».

## Points de grille sans remarque
1, 2, 3, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. **Faux.** Le rang est cherché dans `donnee`, la liste même qui est donnée à l'application (`index.jsx`, `surClic` : `donnee.findIndex(...)`), donc déjà filtrée : les rangs concordent. Un clic sur un paragraphe écarté ne trouve rien et n'ouvre rien.
2. **Juste, laissé tel quel.** Le champ ne voyage pas : l'adaptateur le recopie aussitôt dans `surSuggestions({ ..., horsListe })`, et le test unitaire l'épingle. Changer le retour de `listeDesSuggestions` toucherait tous ses appels pour un champ lu une fois.
3. **Juste, corrigé.** Le test de `margo.test.js` vérifie de nouveau que la frappe passe dans un autre paragraphe, et que le serveur l'a.
4. **Vérifié, rien à changer.** La phrase (« Des corrections ne s'affichent pas dans la liste (une suppression de paragraphe, par exemple) : … ») reste juste à côté de cartes ; elle ne porte pas de nombre.
5. **Juste, corrigé.** C'est voulu (le volet le dit) ; le JSDoc de `nombre` le précise.

## Arbitrage de Sylvain

(À compléter.)
