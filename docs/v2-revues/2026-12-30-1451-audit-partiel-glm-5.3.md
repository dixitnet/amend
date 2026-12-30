# Audit partiel avant fusion (2026-12-30)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 762801 signes envoyés, 3755 reçus (et 22278 de réflexion) ; réflexion `low` ; 72 s ; arrêt : stop
- Diff audité : `v2/` de `de75a1e` à `166311f` (12 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce lot ajoute la recherche/remplacement (extension BlockNote), le décompte du suivi Word à l'import, et la proposition de titre d'un document sans nom. L'architecture est respectée (extension n'important que ProseMirror et BlockNote, jszip réservé à l'adaptateur Word, textes tous passés par les catalogues, pluriels ICU corrects). Les faiblesses principales portent sur la couverture de test de la nouvelle extension (seule la fonction pure est testée) et sur la duplication du garde-fou entre la recherche et `extensionGardeSuggestions`, qui peuvent diverger.

## Constats
1. **[important]** Grille 7 (tests), `v2/extensions/recherche/index.js:92` (aussi `:144`, `:222`). Seule la fonction pure `occurrences` est testée (`v2/tests/unitaires/recherche.test.js`) ; le cœur du greffon — `remplacerUne` en mode proposition (barrer puis ajouter), `toutRemplacer` de la fin au début, le groupement d'annulation (`lot`), le refus des occurrences touchant une correction — n'a aucun test, alors que la règle 14 demande des tests d'extension « sur un éditeur BlockNote réel ». Proposer une suite sur éditeur réel couvrant au moins : remplacer en Corriger (une correction par mot), tout remplacer en Éditer avec une occurrence protégée, et Annuler.
2. **[question]** Grille 2 (API publique), `v2/adaptateurs/blocknote/index.jsx:1050`. `editeur.getExtension('recherche')` et l'exposition de méthodes personnalisées (`surEtat`, `chercher`, `remplacer`…) via l'objet retourné par `createExtension` : est-ce l'API publique documentée de BlockNote, ou un détail d'implémentation qui cassera à la montée de version ? À vérifier dans la documentation (et le contrat BlockNote) ; sinon, passer par un point d'extension public.
3. **[important]** Grille 6 (correction), `v2/adaptateurs/blocknote/index.jsx:603` et `:597`. L'option `refuse` de la recherche duplique la condition du garde-fou (`changeUneSuggestion` seul), alors que `extensionGardeSuggestions` peut refuser pour d'autres raisons. Si le garde-fou refuse une transaction que `permis` (`extensions/recherche/index.js:157`) juge permise, un remplacement est compté « fait » et signalé comme tel, mais silencieusement annulé. Unifier (le garde-fou expose sa décision) ou vérifier que les deux conditions coïncident exactement.
4. **[mineur]** Grille 6, `v2/extensions/recherche/index.js:211` et `:222` (contre `:244`). `remplacer` et `toutRemplacer` ne vérifient pas `vue.editable`, alors que `fermer` le fait : en mode Lire, une transaction de modification partirait si l'interface laisse la commande accessible. Ajouter la même garde, ou garantir côté application que la recherche est en lecture seule en Lire.
5. **[mineur]** Grille 6, `v2/adaptateurs/blocknote/plan.js:48`. `premierTitreDe` renvoie `null` dès qu'un bloc non paragraphique apparaît avant le titre (`b.type !== 'paragraph'` → `null`) : un document commençant par une image ou un séparateur puis un titre ne proposera rien, alors qu'une image n'est pas « un bloc écrit » au sens du commentaire. À confirmer avec Sylvain ; si oui, ignorer les blocs sans texte au lieu de s'arrêter.
6. **[mineur]** Grille 6, `v2/extensions/recherche/index.js:45`. Le terme est normalisé en NFC, mais pas le texte du document : un texte décomposé dans le document ne sera pas trouvé (le test `recherche.test.js:40` ne couvre que le terme décomposé contre un document composé). Normaliser chaque signe du document dans `plierTexte`, ou l'assumer et le noter.
7. **[mineur]** Grille 10 (licences), `v2/package.json:30`. Dépendance nouvelle `jszip` 3.10.2 (MIT, compatible AGPL-3.0) ; l'ADR 0006 demande que la vérification de licence figure en revue — s'assurer qu'elle est notée dans la description du lot.

## Points de grille sans remarque
1, 5, 8, 9

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides
- 7 : citations valides

## Réponse de Claude

1. *Faux* : l'auditeur ne voyait que la moitié du lot. `contrats/pile/recherche.test.js` couvre, dans un vrai navigateur, le remplacement en Corriger (une correction par mot), l'occurrence protégée en Éditer et Annuler.
2. *Faux* : `getExtension` et l'objet rendu par `createExtension` sont l'API publique de BlockNote, déjà employée ainsi dans l'adaptateur.
3. *Faux* : `filterTransaction` du garde-fou n'a qu'une condition, `actif() && changeUneSuggestion(tr)`, et `refuse` reprend les deux mêmes.
4. *Juste*, corrigé : `remplacer` et `toutRemplacer` ne font rien si le texte ne se modifie pas (l'interface ne les montrait déjà pas).
5. *Juste*, laissé : un document qui s'ouvre par une image ne propose rien ; la proposition reste ainsi sûre (« simplement »).
6. *Juste*, laissé : le texte des documents est tenu en NFC (frappe, collage, import) ; c'est la règle du projet.
7. *Vu* : jszip est sous double licence MIT ou GPL-3.0, déjà installé par mammoth ; le contrat `licences.test.js` passe.

## Arbitrage de Sylvain

(À compléter.)
