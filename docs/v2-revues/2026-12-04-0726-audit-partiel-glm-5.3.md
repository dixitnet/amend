# Audit partiel avant fusion (2026-12-04)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 569812 signes envoyés, 3231 reçus (et 11895 de réflexion) ; réflexion `low` ; 21 s ; arrêt : stop
- Diff audité : `v2/` de `c892db1` à `1697ce9` (5 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff corrige deux défauts réels (ordre de connexion des branches Yjs, création de bloc contre un ajout proposé) avec des tests unitaires et de pile. L'architecture est respectée : l'adaptateur touche à sa fondation, l'extension n'importe rien de nouveau, les tests couvrent les deux comportements. Les constats portent sur la robustesse du nouveau parcours de détection (coût, cas de faux positif), un doute sur l'efficacité réelle du bouchon WebSocket du test de pile, et des points mineurs de couplage.

## Constats
**A1** — **[mineur]**, grille 4 (simplicité), `v2/extensions/garde-suggestions/index.js:179` et `v2/extensions/garde-suggestions/index.js:197` : `creeUnBlocContreUnAjout` parcourt tout `tr.before` (via `identifiants`) puis tout `tr.doc` à chaque transaction structurelle, sans sortie anticipée quand le document ne contient aucune marque `y-attributed-insert` ; sur un livre long, chaque Entrée paie deux traversées complètes. Proposer un contrôle rapide (présence d'une marque d'ajout dans le document) avant le parcours, ou ne parcourir que la zone touchée.

**A2** — **[question]**, grille 6 (correction), `v2/extensions/garde-suggestions/index.js:184` : `cree` considère comme créé tout bloc dont l'identifiant n'existait pas avant. Si BlockNote régénère l'identifiant d'un bloc existant (par exemple lors d'une conversion de type de bloc), sans création réelle, la transaction serait refusée à tort. À vérifier sur un cas réel de conversion ; si confirmé, comparer aussi le contenu ou la position.

**A3** — **[question]**, grille 7 (tests), `v2/contrats/pile/relecture.test.js:1109` : le bouchon retarde les messages en interceptant `onmessage` par `defineProperty` ; si le fournisseur `@y/websocket` attache son écouteur par `addEventListener` (et non `onmessage`), le retard ne s'applique pas et le test passe sans tester ce qu'il annonce. À vérifier dans le code du fournisseur (ou ajouter une assertion que le retard est effectif, par exemple en constatant que le texte met plus de 1 500 ms à paraître).

**A4** — **[mineur]**, grille 7 (tests), `v2/contrats/pile/relecture.test.js:1152` : le test cherche le texte français « acceptez-la ou refusez-la » en dur ; il se couple à la rédaction du catalogue et cassera à la moindre retouche de la phrase. Proposer de chercher par une clé de test ou un rôle ARIA stable.

**A5** — **[question]**, grille 6 (fuite de ressource), `v2/adaptateurs/yjs/index.js:88-94` : l'écouteur `suivre` n'est retiré que sur un `sync` vrai ; si la session se ferme avant la première synchronisation, l'écouteur reste posé sur `fournisseur`. Sans doute sans effet si `fermer()` détruit le fournisseur — à confirmer dans le code de fermeture de l'adaptateur.

**A6** — **[mineur]**, grille 6 (correction), `v2/adaptateurs/yjs/index.js:93` : si le texte principal n'arrive jamais (hors ligne durable), la branche des suggestions ne se connecte jamais ; c'est cohérent (pas de texte, pas de corrections), mais le cas « reconnexion après une première synchronisation perdue » n'est couvert ni par le test unitaire ni par le test de pile. Un test de pile d'une coupure réseau pendant l'ouverture le garantirait.

## Points de grille sans remarque
1, 2, 3, 5, 8, 9, 10

## Citations vérifiées par le script

- A1 : citations valides
- A2 : citations valides
- A3 : citations valides
- A4 : citations valides
- A5 : citations valides
- A6 : citations valides

## Réponse de Claude

- **A1. Juste, corrigé.** Un premier parcours, arrêté au premier bloc proposé à l'ajout, sort tout de suite quand le document n'en a pas ; les deux autres ne sont faits qu'ensuite.
- **A2. Faux tel que posé, mais la vérification a trouvé un vrai défaut.** Mesuré dans la pile : un changement de type garde l'identifiant du bloc, donc aucun refus à tort (le paragraphe d'après devient une liste sans dommage). En revanche, changer en titre le paragraphe qui **précède** un paragraphe proposé le recrée dans Yjs contre l'ajout : il sortait du texte principal et devenait une correction (texte du serveur : « Troisième. » seul). Défaut antérieur à ce lot, de même cause ; le cas 5 le refuse maintenant (test unitaire et test de pile).
- **A3. Juste, corrigé.** Le retard était effectif (la même technique reproduit le défaut sur la copie voilée), mais le test ne le prouvait pas. Il vérifie maintenant que le texte ne paraît pas avant 1 500 ms : comme la branche des suggestions porte aussi le texte, cela prouve à la fois le retard et l'ordre (avant le correctif, le texte paraissait à 547 ms, par les suggestions).
- **A4. Juste, laissé tel quel.** Toute la suite de pile cherche les messages par leur texte français (c'est aussi ce qu'elle garantit : le message est dit) ; un changement de la phrase doit faire échouer le test.
- **A5. Faux.** `fermer()` détruit le fournisseur (`fournisseur.destroy()`), qui retire tous ses écouteurs.
- **A6. Juste, noté comme limite** dans `docs/v2-veille.md` (04/12/2026) : après une coupure, les deux connexions se rétablissent chacune de son côté ; non mesuré, pas de test.

## Arbitrage de Sylvain

(À compléter.)
