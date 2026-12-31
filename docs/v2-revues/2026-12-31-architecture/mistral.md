Je me limite aux pièces fournies : je n’ai rien exécuté ni consulté le web. **V** = vérifié dans ces pièces, **D** = déduit, **S** = supposé. Ce que je sais d’autres projets vient de ma mémoire et est signalé comme tel.

## A. Architecture et couches

**V — Les frontières de dépendances sont utiles, mais la « façade » BlockNote a fortement grossi.** Le domaine pur, les adaptateurs et les contrats protègent réellement les montées de version. En revanche, `adaptateurs/blocknote/index.jsx` fait 65 556 signes et 1 397 lignes, avec création de l’éditeur, composants React, palettes, gestes tactiles, exports et callbacks (`index.jsx:529-653`, `1030-1395`). `suggestions.js` fait 23 205 signes (`suggestions.js:247-491`) et `serveur.js` 24 553 (`serveur.js:315-542`). Ce n’est plus le « très peu de code » annoncé par `docs/v2-regles-developpement.md`, §2.

**V — Les exceptions ont rongé la règle simple.** Yjs est autorisé dans trois fichiers BlockNote, ProseMirror dans les extensions, `prosemirror-view` pour les décorations, `lib0` et `prosemirror-transform` côté serveur (`eslint.config.js:186-233` ; règles, §3.1, révisions des 09/11, 13/11, 16/11 et 31/12/2026). Le tableau de `v2/LISEZMOI.md` (« sa fondation seulement », « BlockNote seulement ») ne décrit donc plus le graphe réel.

**D — Il faut conserver les frontières techniques, pas tout le cérémonial.** Je garderais : domaine pur, imports de fondations circonscrits, lint, contrats et tests de pile. J’allégerais : « un lot = une couche », qui produit des découpages artificiels, et le contrôle cosmétique poussé jusqu’à faire de chaque valeur visuelle une décision individuelle. `ADR 0008-design.md` pèse **796 358 signes** : même s’il est généré — je ne le sais pas —, il doit devenir un registre généré, pas une ADR à lire et maintenir. Une ADR courte + `reglages.js` + l’historique Git suffiraient.

**V — Un écart produit est plus grave que ces problèmes de forme : l’export Word est renoncé** (`docs/v2-renoncements.md`, n° 28, 19/11/2026), alors qu’il est non négociable dans le brief. `adaptateurs/word/` concerne l’import, pas l’export. **La v1 ne doit pas être arrêtée sans Word**, ni sans preuve que la pile tient sur le VPS de 1 Go : les mesures de mémoire de production ne sont pas fournies.

## B. Exceptions et développements greffés

| Greffon | Verdict |
|---|---|
| **Cinq correctifs `patch-package`** : quatre Yjs, un BlockNote (`v2/correctifs/` ; ADR 0012, ajout du 14/12/2026) | **Encore nécessaires maintenant** : les tests nommés échouent sans eux. `--error-on-fail` (`package.json`, `postinstall`) est une bonne sécurité. Mais environ 80 lignes dans `Renderer.js`, plus les autres retouches (`@y+y+14.0.0-rc.29.patch:79-194`), ne sont plus des correctifs marginaux : dette critique, pas architecture durable. |
| **`correctif-forme.js`** | **À retirer dès que possible.** Le document reste juste, mais le correctif enveloppe `emit`/`destroy` et utilise des champs non documentés (`correctif-forme.js:16-23`, `49-87`). Son test qui détecte la disparition du défaut est bien conçu. Si l’amont ne corrige pas, préférer un refus ciblé ou une limite d’affichage à l’approfondissement de ce monkey-patch. |
| **`garde-suggestions` et `limites-du-suivi`** | **À garder tant que leurs reproductions échouent en amont** : ils empêchent des pertes, attributions fausses et textes acceptés faux (`garde-suggestions/index.js:1-40` ; `limites-du-suivi/index.js:1-32`). En revanche, distinguer dans le code les **parades temporaires** des **choix produit** — notamment l’interdiction des formats en Corriger — pour ne pas les supprimer ensemble. |
| **Décorations / décision visible** | Fonction produit, pas correctif (`decision-visible/index.js:1-7`, décision du 31/12/2026). **Supprimable si le confort mobile ne la justifie pas** : cela retirerait aussi l’exception `prosemirror-view`. Risque technique faible, perte purement ergonomique. |
| **Réunion des corrections** (`suggestions.js:191-230`, `417-423`) | **À garder** : Yjs arbitra parfois plusieurs corrections contiguës ensemble ; une carte unique qui montre tout évite une mauvaise décision. Ce n’est pas une divergence technique. |
| **Notes, commentaires, auteurs** | **À garder** : ce sont des besoins propres ou des droits que BlockNote ne résout pas. Le texte des notes en attribut explique cependant leur arbitrage difficile ; le remplacement par suppression + ajout côté serveur (`serveur.js:480-542`) doit rester explicité comme parade. Le magasin de fils serveur est justifié par les droits (`commentaires.js:1-10`). L омission de `resolvedBy` est, elle, retirable après essai de BlockNote 0.58, qui est annoncé comme corrigeant le plantage (#3443, veille du 22/12/2026). |
| **Export Typst/Markdown personnalisé** | **À garder pour le livre** : le blanc et le préambule imposés par l’exportateur casseraient la grille (`export.js:1-14`, `279-464`). À replacer dans une responsabilité « export du livre », plutôt que dans une prétendue façade mince. **Word reste à rétablir.** |
| **Connecteur** | `application/serveur/connecteur.js` existe (11 520 signes), alors que le renoncement n° 19 abandonne « Inviter Claude ». **Clarifier** : s’il est utilisé, lever officiellement le renoncement et revoir les droits d’agent (`adaptateurs/yhub/index.js:101-106`, `150-155`) ; sinon, le retirer. |
| **Recherche/remplacement, palette, « texte d’abord », filet de sécurité** | Pertinents mais hétérogènes. La recherche contient une vraie parade au découpage Yjs et à l’annulation (`recherche/index.js:85-91`, `221-234`). « Texte d’abord » reste nécessaire (`adaptateurs/yjs/index.js:75-100`). Le filet contre la page blanche doit journaliser et préserver une copie, pas seulement masquer l’erreur. |

## C. Bugs connus et contournements

Je les regroupe par cause et par risque.

1. **Perte silencieuse et onglet muet — critique, vérifiée en production.** `BlockSet.exclude`, puis `cleanupTransactions`, sont la cause au niveau Yjs, pas dans l’interface. Un document était cassé sur 2 761 au relevé du 03/12/2026 ; 83 documents portaient les trous laissés par l’ancien `correctif-245` (veille, 03-04/12). Les correctifs locaux et `contrats/statiques/correctifs-yjs.test.js`, tests 1-2, sont sains comme containment. **rc.31 contient `ee37f0a`, laisse `Transaction.js` inchangé et réécrit `Renderer.js`** (veille du 22/12) : retirer seulement le premier correctif après essai, garder le second, et tout re-tester. Les anciens trous ne disparaîtront pas ; leur reconstruction est déconseillée car elle perdrait corrections, ancres et historique (veille du 04/12).

2. **Acceptation/refus faux ou bloqué — critique.** Les attaches manquantes et B10 sont traités dans `Renderer.js`, tests 3-6 et pile B10. C’est bien placé, mais fragile à la réécriture de rc.31. **Le refus d’une suppression de bloc entier l’applique au lieu de l’annuler** (veille des 30/11 et 04/12/2026) : parade seulement partielle — poignée retirée en Corriger et carte exclue (`index.jsx:1354-1357` ; `suggestions.js:388-391`). Je ne vois pas de contrat automatisé couvrant tous les chemins existants ; ticket amont toujours à envoyer.

3. **Frappe au contact des suggestions, suppressions à cheval, composition** : les deux garde-fous jugent désormais les transactions, y compris la saisie composée (`garde-suggestions/index.js:216-278` ; `limites-du-suivi/index.js:162-177`). C’est un contournement défensif raisonnable, mais il refuse des gestes légitimes. Tests unitaires dédiés et scénarios H11/H20/B3/C3 cités ; retrait seulement lorsque ces mêmes scénarios passent sans eux. L’ancien correctif de frappe ne doit pas être ressuscité : il créait les trous.

4. **Lecture seule y/hub 0.10.1** : des morceaux ne arrivent pas chez certains clients alors que le serveur les a (veille du 10/11, H18/H19). **Aucun contournement local sain n’est documenté**, et la montée est bloquée par `lib0`/Node. C’est un motif prioritaire de débloquer la chaîne, pas de se contenter d’attendre.

5. **Affichage sans corruption établie** : correctif de forme, attribution fantôme, couleur d’auteur inconnu, page blanche `reading 'copy'`, enveloppe de lignes vides après reconnexion. Le renoncement n° 29 est acceptable pour le fantôme invisible ; la page blanche et la reconnexion méritent des reproductions automatisées. Le retour réseau de « texte d’abord » n’est pas mesuré (veille du 04/12).

6. **Saisie et annulation** : l’annulation personnalisée de typographie reste nécessaire tant que T5 échoue ; BlockNote 0.58 annonce des règles réécrites (#3310), à vérifier. Le Ctrl+Z d’une suppression proposée reste faux visuellement ; le fonctionnement mot par mot de « Tout remplacer » est une parade, mais je ne vois pas son contrat de pile dans les pièces.

7. **Sécurité BlockNote 0.57.1** : la veille du 22/12/2026 signale une injection CSS par la couleur du curseur d’autrui ; Docs est en 0.57.1. L’exploitabilité chez nous n’est pas établie : `personne.couleur` est transmis à BlockNote (`index.jsx:641-647`), mais je n’ai ni le correctif ni une reproduction. **Ne pas conclure à une XSS**, mais ne pas exiger non plus un « fait nouveau » pour traiter une vulnerabilité de sécurité déjà connue.

8. **Couverture téléphone** : deux essais sont sautés hors Chromium, avec contrôle manuel iPhone demandé (veille du 18/11/2026). Pour une fonction non négociable, c’est une preuve insuffisante, notamment pour WebKit.

## D. Alternatives crédibles

- **Rester ainsi** : résout la continuité et évite une conversion ; conserve dette.core, risques de données et Word manquant. **Verdict : transition uniquement, avec gates de sortie.**
- **BlockNote + Yjs 13 comme Docs, suivi maison** : versions Docs 0.57.1 / 13.6.33 / y-prosemirror 1.3.7, sans suivi des modifications. Il faudrait réécrire précisément le cœur non négociable et convertir les documents v2. **Rejeté**, déjà écarté le 03/12/2026.
- **Tiptap + Hocuspocus** : de mémoire, serveur plus simple et écosystème mature ; suivi payant ou maison. Licence AGPL, attribution et migration non vérifiées. **Plan B à chiffrer par un prototype seulement si la chaîne actuelle échoue**, pas un raccourci.
- **ProseMirror direct + Yjs 14** : supprime des défauts BlockNote, conserve les défauts Yjs et impose de reconstruire commentaires, historique, interface et exports. **Rejeté.**
- **ProseMirror + suivi libre du marché** (`prosemirror-suggest-changes`, etc.) : maintenance, licence, attribution et compatibilité Yjs 14 non établies dans les pièces ; de mémoire, cela ne fournirait pas toute la chaîne serveur. **Non crédible sans essai écrit.**
- **Garder y/hub / serveur plus simple** : **garder pour l’instant** : branches, attribution, historique et droits sont déjà intégrés. Un serveur WebSocket plus simple ne corrigerait ni `DiffRenderer` ni les garde-fous et ferait perdre ces fonctions.
- **Loro** : CRDT intéressant de mémoire, mais intégration éditeur/suivi/exports à reconstruire. **Non.**
- **Automerge** : même objection, malgré des bindings ProseMirror connus de mémoire. **Non.**
- **Lexical** : framework d’éditeur, pas une chaîne de suivi collaboratif prête à reprendre. **Non.**
- **CKEditor** : de mémoire, très fort sur Word ; collaboration et suivi dépendent d’offres/licences et d’un mode auto-hébergé à prouver compatibles AGPL. **Alternative seulement sur preuve écrite des fonctions exactes**, pas sur sa réputation.

## E. Stratégie d’attente

**D — La stratégie actuelle est « attendre + patcher », mais pas réellement « contribuer ».** Douze tickets sont préparés ; beaucoup restent non envoyés depuis le 04/12/2026 (`docs/v2-tickets-amont.md` ; veille). ADR 0012 assumait déjà un écart à la condition « ticket ouvert », puis a ajouté des correctifs tout en constatant que leur somme dépassait « quelques lignes ». Il faut un responsable nommé pour envoyer d’abord les reproductions de perte de données, d’acceptation et de refus de bloc.

**D — Les préversions ne sont pas une base stable acceptable pour du texte d’auteurs.** Leur usage actuel ressemble à une bêta maintenue localement. C’est tolérable temporairement seulement avec risque explicitement accepté, v1 disponible, sauvegardes et restauration éprouvées ; pas comme état cible.

**Déclencheurs vérifiables proposés :**

- **BlockNote 0.57.1** : rejouer l’injection avec deux personnes. Si elle est possible, ou si l’assainissement des couleurs ne peut pas être prouvé, monter après pile verte. Sinon, consigner la preuve et rester.
- **0.58/0.59** : monter seulement avec contrats verts sur suggestions, notes, exports, CSS et téléphone ; vérifier séparément #3443, #3310, #3370, `userIds` et composition #3568. Retirer chaque parade individuellement.
- **Yjs rc.31** : installation et essais sans le correctif `BlockSet` ; conservation de celui de `Transaction` tant que son test échoue sans lui ; adaptation ou retrait du correctif `Renderer` selon les tests 3-6, B10 et `correctif-forme`. Ne pas improviser deux copies de `lib0` sans preuve de support.
- **y/hub ≥ 0.11/0.12** : Node 26 disponible, conflit `lib0` résolu, adaptateur d’authentification réécrit, migration Redis répétée, H18/H19 verts et restauration réelle.
- **Sortie de fondation** : toute nouvelle perte silencieuse reproductible sur la version verrouillée, refus amont d’un défaut critique, ou nouveau correctif profond du cœur → passage en lecture seule et revue d’architecture, pas un patch supplémentaire automatique.

**Repli** : conserver v1 ; snapshots PostgreSQL et exports nocturnes existent, avec restauration réelle essayée le 04/12/2026. Mesurer encore mémoire et durée sur le VPS de 1 Go. Une sortie vers Yjs 13 ou un autre éditeur imply export/réimport : les suggestions, ancres et historiques ne sont pas préservés par Markdown.

## F. Simplifications, par rente décroissante

1. **Envoyer les tickets et tenir un registre unique des risques.** Gain : très grand ; coût : petit ; risque : faible ; perte : contrôle centralisé de toute parole publique et récit dispersé dans plusieurs documents.
2. **Traiter 0.57.1 puis évaluer rc.31/0.58 avec les contrats existants.** Gain : grand ; coût : moyen ; risque : moyen ; perte : stabilité temporaire, aucune parade retirée avant preuve.
3. **Réduire ADR 0008 à une décision courte et générer son registre ; corriger LISEZMOI.** Gain : grand ; coût : petit ; risque : faible ; perte : table exhaustive lisible dans l’ADR, conservée ailleurs.
4. **Retirer décision visible et le connecteur s’ils ne sont pas indispensables.** Gain : moyen ; coût : petit ; risque : faible ; perte : aperçu mobile des décisions et éventuel connecteur ; suppression possible de l’exception `prosemirror-view`.
5. **Alléger « un lot = une couche » et scinder les responsabilités de l’adaptateur BlockNote.** Gain : moyen ; coût : moyen ; risque : moyen ; perte : pureté documentaire des couches, pas les frontières de dépendances.
6. **Remplacer `correctif-forme` par une limite ciblée si rc.31 ne corrige pas.** Gain : grand en risque ; coût : petit à moyen ; risque : moyen ; perte : retrait de format tout en voyant les suggestions, ou retour d’un défaut d’affichage.
7. **Réexaminer ensuite seulement les interdictions de formats et la gestion complexe des fils orphelins.** Gain : moyen ; coût : moyen ; risque : élevé tant que les parcours ne sont pas verts ; perte : confort ou comportement produit actuel.

## Mes 5 constats les plus importants

1. **Le suivi repose sur des préversions et des correctifs du cœur Yjs ; des pertes réelles sont déjà documentées.**
2. **L’attente amont est mal organisée : les reproductions sont prêtes, mais pas envoyées, tandis que la dette locale augmente.**
3. **Trois sujets ne peuvent pas attendre une montée mensuelle banale : injection CSS, refus de suppression de bloc, synchronisation des lecteurs y/hub.**
4. **Les contrats et frontières sont à garder ; ADR, règles de lots et adaptateur BlockNote sont disproportionnés ou ont dérivé.**
5. **La v2 ne satisfait pas encore le brief : Word est abandonné, et téléphone/1 Go ne sont pas suffisamment démontrés pour arrêter v1.**

## Ce dont je ne suis pas sûr

- De l’exploitabilité réelle de l’injection CSS et du contenu exact des versions 0.57.1, 0.58, 0.59 et rc.31, non inspectées ici.
- De la sécurité de deux copies de `lib0`, et des licences/fonctions actuelles de Tiptap, CKEditor et des extensions de suivi libres.
- De l’usage réel du connecteur, du caractère manuel ou généré d’ADR 0008, de la mémoire effective du VPS et de tous les tests existants au-delà de ceux cités.