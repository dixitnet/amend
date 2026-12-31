# amend.ink v2 : veille de l'amont

Règle 4.3 de `docs/v2-regles-developpement.md`. L'état du jour : **une ligne par défaut** ; le détail et les relevés datés sont dans `docs/v2-veille-journal.md`. Relue à chaque montée de version (une fois par mois au moins). Versions de référence : celles du fichier de verrouillage de `v2/`.

## Fondations suivies

| Fondation | Dépôt | Où regarder |
| --- | --- | --- |
| Yjs 14 (`@y/y`) | https://github.com/yjs/yjs | version stable de la 14 ; tickets v14 |
| `@y/prosemirror` | https://github.com/yjs/y-prosemirror | `CHANGELOG.md` (section non publiée), `CAVEATS.md` |
| BlockNote | https://github.com/TypeCellOS/BlockNote | `CHANGELOG.md` (ruptures signalées ⚠️), exemples `07-collaboration` |
| y/hub (`@y/hub`) | https://github.com/yjs/yhub | versions npm, `API.md` |
| ProseMirror | https://github.com/ProseMirror/prosemirror-view | journal des changements (saisie, composition) |
| Docs | https://github.com/suitenumerique/docs | `CHANGELOG.md`, adaptateur `src/yhub-server/` |
| `prosemirror-suggest-changes` (pas chez nous) | https://github.com/handlewithcarecollective/prosemirror-suggest-changes | versions npm après 0.1.8, marque `blockBoundarySuggestion` |
| Typst | https://github.com/typst/typst | versions |
| mammoth | https://github.com/mwilliamson/mammoth.js | versions npm, `NEWS` (import d'un Word, 18/12/2026) |

À chaque montée de Yjs ou de y/hub : le contrat « donner à l'afficheur les auteurs reçus après coup » (`v2/contrats/statiques/fondations-suivi.test.js`) épingle l'usage que fait `poserAuteurs` de l'afficheur de Yjs (option `attributions`, tables `inserts` et `deletes`, événement `change`) pour colorer chaque correction à la couleur de son auteur (19/11/2026) : des membres exportés et typés, mais un usage non documenté. Si y/hub vient à envoyer les auteurs en direct, ce code se retire.

À chaque montée de BlockNote : le contrat « un passage commenté et la carte du fil choisi portent ces classes » épingle `.bn-thread-mark` et `.bn-thread.selected`, dont dépendent le clic sur un passage commenté (ouverture du volet, défilement jusqu'au fil) et sa surbrillance (20/11/2026) ; BlockNote n'offre pas d'événement public pour ce clic.

À chaque montée de BlockNote : vérifier que les suggestions s'affichent toujours avec notre réglage `css.editeur.suggestions` (`v2/design/feuilles/editeur.css`). Il s'appuie sur des détails de sa feuille de style, sans contrat public : les éléments `ins` et `del`, les classes `bn-suggestion-mark` et `bn-suggestion-mark--delete`, les variables `--user-color-light` et `--user-color-dark` (12/11/2026). Docs, lui, ne vise que `ins` et `[data-type='modification']`. De même pour `css.commentaires.largeur` (`v2/design/feuilles/coquille.css`) : les classes `bn-threads-sidebar` et `bn-thread`.

## Où en sont les versions (31/12/2026)

| Fondation | Nous | Dernière | Ce qui bloque |
| --- | --- | --- | --- |
| BlockNote | 0.57.1 (comme Docs) | 0.59.0 | elle impose `lib0` rc.36 en version exacte, quand `@y/y` rc.31 et y/hub 0.11 veulent rc.37 ; la 0.58 ou la 0.59 seules restent possibles |
| `@y/y` | rc.29 | rc.31 | `lib0` (ci-dessus) ; un seul correctif de moins à la clé (`BlockSet`), quatre essais échouent sans les autres |
| `@y/prosemirror` | 2.0.0-15 | la même | rien |
| `@y/hub` | 0.10.1 | 0.12.1 | `lib0`, et Node 26 à partir de la 0.12 ; **en attente** (Sylvain, 31/12/2026) |

**y/hub, ce qui rouvre le sujet** : 1. une faille qui touche ce que nous utilisons ; 2. quelqu'un se plaint de ne pas tout recevoir en lecture seule (H18) ; 3. une version de y/hub devient nécessaire alors que BlockNote bloque encore `lib0`. La voie est connue : lui donner son propre paquet, comme Docs, puis la 0.11.

**Plan de sortie du suivi de Yjs** : essayé deux fois le 31/12/2026 (`docs/v2-tests/2026-12-31-essai-plan-b-2.md`), possible sans quitter Yjs 14, au prix des droits garantis par le serveur ; pas mûr. **Rien pour l'instant : on suit l'amont et Docs, puis on avise (Sylvain, 31/12/2026).** Rouvrirait aussi le sujet : Docs ou BlockNote adopte un autre montage du suivi. À rouvrir si `prosemirror-suggest-changes` publie ses marques de blocs (après 0.1.8) et que Yjs garde la marque d'un bloc modifié dans la même transaction ; ou si un défaut de Yjs perd du texte sans correctif possible, ou si une montée casse nos correctifs.

**Tickets** : prêts dans `docs/v2-tickets-amont.md`, aucun envoyé (Sylvain, 04/12 et 31/12/2026). « n° » renvoie à ce fichier.

**Avant toute montée de `@y/y`, de `@y/prosemirror` ou de BlockNote**, et avant de retirer un correctif : `npm test`, la pile, et la relecture au hasard sur beaucoup de tirages (`TIRAGES=1500 node --test tests/unitaires/decisions-au-hasard.test.js`).

## Correctifs posés dans une fondation (`v2/correctifs/`)

Posés à l'installation par `patch-package` (ADR 0012). À une montée, un correctif qui ne s'applique plus fait échouer l'installation. Tous sont réexaminés à chaque montée du paquet.

| Où | Ce qui se passe sans lui | Test qui échoue sans lui | Amont | À retirer |
| --- | --- | --- | --- | --- |
| `@y/y`, `BlockSet.exclude` | le document n'émet plus rien, le texte tapé est perdu | `correctifs-yjs`, 1 | `ee37f0a` | avec rc.31 |
| `@y/y`, `Transaction.js` | une exception au nettoyage rend le document muet | `correctifs-yjs`, 2 | n° 9 ; yjs#799, #802, #803 | quand l'amont vide sa file en cas d'erreur |
| `@y/y`, `acceptChanges` | une correction acceptée seule reste en attente et bloque les suivantes | `correctifs-yjs`, 3 et 4 | n° 11 ; voisin : yjs#841 | quand l'amont envoie les attaches |
| `@y/y`, `collectSuggestedChanges`, arrêt | une correction à côté du texte de son auteur ne s'accepte pas | `correctifs-yjs`, 5 et 6 ; pile B10 | n° 11 | avec le précédent |
| `@y/y`, `collectSuggestedChanges`, formes (code de yjs#866) | décider une correction placée avant un gras ou un commentaire emporte celles du passage | `correctifs-yjs`, dernier ; hasard, 224 | yjs#842 ; #866 et #868, non relues | quand #866 ou #868 est publiée |
| `@y/y`, `rejectChanges` | refuser une suppression qui contient une fin de gras perd la suite du texte | hasard, 342 | pas signalé ; encore en rc.31 | quand l'amont reprend chaque morceau |
| `@blocknote/core`, `y.js` | « reading 'userIds' » : l'éditeur plante | `correctifs-blocknote` | n° 12 ; encore en 0.58 | quand l'amont ignore l'entrée vide |

## Défauts contournés chez nous

| Défaut | Chez nous | Amont | À retirer |
| --- | --- | --- | --- |
| Yjs n'a pas de coupure de paragraphe : proposée, c'est une suppression et un ajout | une seule carte, décidée d'un bloc (`suggestions.js`, `decider`) ; le texte déjà barré n'est pas recopié (`limites-du-suivi`, `barreRecopie`) | aucun ticket | si l'amont enregistre une coupure |
| Écrire au contact d'une correction la prolonge ou l'abîme | `extensions/garde-suggestions` refuse le geste, en Éditer | y-prosemirror#245, n° 8 | le premier test de `corrections-en-attente` échoue |
| Une suppression qui franchit la fin d'un paragraphe perd le texte supprimé (H11, H20) | `extensions/limites-du-suivi` refuse le geste, en Corriger | y-prosemirror#263 | scénarios H20, B3, C3 |
| Une mise en forme proposée n'est pas marquée | refusée en Corriger (même extension, `palette.js`) ; le lien automatique aussi | n° 5 | décision de produit |
| Retirer une mise en forme en Éditer efface une lettre à l'écran | `correctif-forme.js` | n° 10 | le dernier test de `correctif-forme` échoue ; réexamen au plus tard le 31/01/2027 |
| Refuser la suppression d'un bloc entier l'applique | pas de carte pour elle, pas de poignée en Corriger ; « Tout refuser » marche | à signaler | essai du 30/11/2026 |
| Une suppression de paragraphe disparaît de la liste après rechargement (H22) | un message le dit ; « Tout accepter » et « Tout refuser » la traitent | aucun ticket | quand elle est retrouvée d'un état neuf |
| Une proposition d'attribut (texte d'une note) ne se décide pas seule | en Corriger, le texte d'une note est en lecture seule | aucun ticket ; voisin : yjs#844 | quand une plage couvre les attributs |
| Les corrections reçues avant le texte figent l'éditeur | le texte se connecte d'abord (`adaptateurs/yjs`) | à signaler | avec le correctif de BlockNote |
| Un document peut ne plus s'afficher en suggestion (page blanche) | retour en Lire avec un message (`FiletDeLEditeur`) | aucun ticket | document témoin « Test Claude - verif v2 » |
| `undoInputRule` réinsère le caractère tapé | `extensions/typographie` défait seulement la règle | n° 1 ; réécrit en BlockNote 0.58 | à la montée vers 0.58 |
| Un fil résolu lève une erreur | `commentaires.js` ne transmet pas `resolvedBy` | n° 4 ; corrigé en BlockNote 0.58 (#3443) | à la montée vers 0.58 |

## Défauts connus, rien de fait chez nous

| Défaut | Pourquoi | Amont |
| --- | --- | --- |
| Lecture seule de y/hub 0.10.1 : des morceaux tapés en même temps n'arrivent pas (H18, H19) | y/hub en attente, ci-dessus | refait dans la version suivante |
| Ctrl+Z sur une suppression proposée laisse le mot barré et le réinsère à côté | « Refuser » rend bien le texte | à signaler |
| Une correction de son propre texte faite en Éditer ne se décidait pas seule | rare ; en partie réglé le 14/12/2026 | n° 11 |
| Les règles de saisie (« # », typographie) ne s'appliquent pas en Corriger | attendre l'amont | n° 2 ; réécrites en BlockNote 0.58 |
| Une touche morte sur une sélection laisse le « ^ » en Corriger | attendre l'amont | n° 6 |
| Les lettres communes restent hors d'un remplacement (« beau » → « blanc ») | gardé (Sylvain, 09/11/2026) | n° 7 |
| `getSuggestionAtSelection` ne trouve jamais rien | nous cherchons par `getMarkAtPos` | n° 3 |
| Refuser une suppression réinsère une copie du texte | essayé le 31/12/2026 : le texte rendu est juste | yjs#843 |
| Alertes de `npm audit` par `minio`, dans y/hub | code jamais chargé chez nous (vérifié le 29/11 et le 04/12/2026) | y/hub |

## Sujets suivis dans Docs et BlockNote

| Sujet | Où |
| --- | --- |
| Mode suggestion et demande de modification de Docs | suitenumerique/docs#2491, #2156 |
| Yjs 14, historique et PDF Typst dans Docs | suitenumerique/docs#2895 |
| Modèle d'export PDF ; MCP | suitenumerique/docs#680, #1183 |
| Préambule des paquets Typst de BlockNote, non réglable | TypeCellOS/BlockNote |
