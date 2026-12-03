# Audit partiel avant fusion (2026-12-03)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 603239 signes envoyés, 2457 reçus (et 8027 de réflexion) ; réflexion `low` ; 18 s ; arrêt : stop
- Diff audité : `v2/` de `6e9913f` à `9c96019` (10 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse

Le diff retire proprement le correctif temporaire `correctif-245.js` (défaut y-prosemirror#245) : le garde-fou refuse désormais toute frappe au contact d'une correction, le lint, le test des frontières et les tests unitaires sont mis en cohérence, et `correctionsEnAttente` migre dans `suggestions.js` avec sa logique de traces mortes. L'ensemble est cohérent et bien documenté (commentaires datés, raisons du retrait). Deux points retiennent l'attention : un test dont le titre annonce plus que ce qu'il vérifie, et un doute sur le comportement du garde-fou quand son message est throttlé.

## Constats

1. **[important]** Grille 7 — `v2/tests/unitaires/corrections-en-attente.test.js:35` : le test « une trace morte ne laisse rien à arbitrer » n'isole pas la trace morte : la correction « Ajout » existe toujours, donc `enAttente()` renvoie `true` (ligne 42) à cause d'elle, pas de la trace. Rien ne distingue les deux causes ; le cas « seulement une trace morte, rien à arbitrer » (celui que le titre annonce, et celui des documents écrits avec l'ancien correctif, mentionné ligne 318-319 de `suggestions.js`) n'est pas couvert. Proposer un montage où seule une trace morte existe (ajout puis suppression du côté suggestions, sans correction en attente) et vérifier `correctionsEnAttente === false`.
2. **[question]** Grille 6 — `v2/extensions/garde-suggestions/index.js:194` : `filterTransaction: (tr) => !(actif() && changeUneSuggestion(tr) && non())` : si `non()` ne renvoie rien quand le message est throttlé (1000 ms, lignes 178-179), l'expression devient `!(… && undefined)` = `true` et la transaction abîmante **passe**. Ce comportement préexistait, mais depuis le retrait du correctif, le garde-fou est la seule protection contre #245 : une frappe rapide (deux lettres à moins d'une seconde d'intervalle, comme le « QR » du test de pile) pourrait passer la deuxième. Vérifier ce que `non()` renvoie réellement ; si c'est fail-open, inverser le jugement et la notification.
3. **[mineur]** Grille 7 — `v2/contrats/pile/relecture.test.js:223` : le déplacement du curseur « loin des corrections » se fait par 25 appuis sur `ArrowLeft` et une attente fixe de 300 ms : la valeur dépend de la longueur exacte du texte du test et casse silencieusement à la moindre retouche. Proposer un ancrage explicite (sélection par position ou clic sur un repère) plutôt qu'un compte de touches.

## Points de grille sans remarque

1, 2, 3, 4, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

(Pour chaque constat : _juste_ et corrigé, _faux_ avec la preuve, _hors sujet_, ou _question pour Sylvain_.)

1. _Juste_, corrigé : vérification faite, la trace que fabriquait le test (ajout puis suppression ordinaires) n'était pas comptée par l'afficheur, donc le test ne prouvait rien sur les traces mortes. Il reproduit maintenant la trace de l'ancien correctif (ajout et suppression du côté des suggestions, recopie de l'afficheur retenue), vérifie que l'afficheur la compte encore (`attributed` non vide) alors que `correctionsEnAttente` rend faux, et le revérifie sur des documents et un afficheur neufs, comme à la réouverture d'un document existant.
2. _Faux_ : `non()` rend toujours `true` (`extensions/garde-suggestions/index.js`, la fonction se termine par `return true`) ; seul l'appel de `refuser(code)`, donc le message, est limité à un par seconde. La seconde lettre de « QR » est refusée : le test de pile vérifie que le texte de base n'a pas changé et que la correction n'est pas prolongée.
3. _Mineur, laissé_ : si le texte du test change, le compte attendu (« 34 signes, 7 mots ») échoue bruyamment, pas en silence ; un commentaire dit pourquoi le curseur s'éloigne des corrections.

## Arbitrage de Sylvain

(À compléter.)
