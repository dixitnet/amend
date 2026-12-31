# Regard 1 : à partir de notre code

Conventions : **[V]** vérifié (lu, mesuré ou exécuté le 31/12/2026), **[D]** déduit, **[S]** supposé. Essais dans `regards/essais-1/`, hors du dépôt. Chemins relatifs à `v2/`, sauf `docs/`.

## A. Architecture et couches

**Mesures [V]** (lignes, commentaires compris) : adaptateurs et extensions 7 553 ; domaine 2 995 ; serveur 4 402 ; client 5 797 ; design 7 364 ; exploitation 8 384 ; tests et contrats 25 658. `docs/` : 6,6 Mo, dont 231 fichiers de revues.

**À garder tel quel**
- Le domaine pur, les adaptateurs, le graphe vérifié par le lint. Exemple : `adaptateurs/yhub/index.js` n'a qu'un appelant, `application/collab/index.js:4` ; remplacer ou monter y/hub reste local.
- Les contrats, surtout les tests « sentinelles » qui échouent quand l'amont est corrigé (`tests/unitaires/correctif-forme.test.js`, `corrections-en-attente.test.js`).

**Disproportionné**
1. **La règle 1 et ses exceptions.** Le texte a trois exceptions, plus une révision ce jour pour `prosemirror-view`. BlockNote, `@y/prosemirror`, ProseMirror et l'afficheur de Yjs forment **une seule fondation, l'éditeur** : le dire supprime les exceptions et garde la frontière utile.
2. **« Extensions » comptées comme une couche** : `adaptateurs/blocknote/index.jsx:86-92` les importe. Garder les dossiers, pas la couche.
3. **L'ADR 0008** : 799 122 signes, dont environ 680 000 d'espaces d'alignement de tableau (118 994 une fois réduits). Un contrat le relit (`contrats/statiques/design-decide.test.js:33`). Il double `reglages.js`.
4. **La veille** (103 676 signes, 53 267 sans alignement) mêle journal et état. Deux correctifs y ont un réexamen « au plus tard le 13/12/2026 », dépassé, ligne non mise à jour.
5. **Deux gros fichiers** : `adaptateurs/blocknote/index.jsx` (1 396 lignes) et `application/client/Edition.jsx` (1 251). La complexité est là, pas dans le nombre de couches.

## B. Greffes

| Greffe | Encore nécessaire ? | Avis |
|---|---|---|
| Correctif `BlockSet.exclude` | oui en rc.29 ; **corrigé en rc.31 [V]** | part à la montée |
| Correctif `Transaction.js` | oui, encore en rc.31 [V] | garder : filet contre une perte silencieuse ; ticket |
| Correctifs `Renderer.js` (attaches, B10), environ 90 lignes | oui, encore en rc.31 [V] | **greffe la plus risquée** : elle décide de ce qui entre dans le texte ; ticket prioritaire |
| Correctif BlockNote `userIds` | oui : la source 0.59 garde `change.userIds` sans garde (`YAttributionMarks.ts:97`) [V] | garder, 2 endroits ; ticket |
| `correctif-forme.js`, 88 lignes | oui, encore en rc.31 [V] | garder ; affichage seulement ; enveloppe `emit` et `destroy`, donc fragile |
| `garde-suggestions`, 279 lignes | oui, y-prosemirror#245 toujours là en rc.31 [V] | garder ; ne plus l'affiner |
| `limites-du-suivi`, 181 lignes | oui | garder ; le rendre permanent (voir E) |
| `decision-visible`, 87 lignes | choix de produit, pas un contournement | acceptable ; premier candidat au retrait |
| Liste et réunion des corrections (`suggestions.js`, 491) | oui, BlockNote ne fournit pas de liste | garder ; **règle de réunion incomplète** (voir C1) |
| Annulation typographique | corrigée en 0.58 (#3310, journal de BlockNote) | retirer à la montée, test T5 à l'appui |
| Fil résolu sans `resolvedBy` | corrigé en 0.58 (#3443) | retirer à la montée |
| Notes, table des matières, export Typst, connecteur | métier | garder |

**Poids du suivi [V]** : environ 1 130 lignes chez nous, plus 250 lignes de correctifs, et 27 commits. Le suivi maison de la v1 en faisait 1 906. L'économie est réelle, mais modeste.

**Un écart de besoin** : le contexte dit l'export Word central. La v2 **n'en a pas** : elle importe le Word (`adaptateurs/word/`), et l'export est au registre des renoncements, n° 28. À trancher avant d'arrêter la v1.

## C. Bugs et contournements

**C1. Couper un paragraphe en Corriger : une décision partielle perd ou double du texte. Reproduit [V].**
Essai `essais-1/coupure/coupure.mjs`, avec les versions installées et notre code, sous jsdom. On coupe « Il pleuvait et le vent soufflait. » après « pleuvait ». La liste donne **deux cartes** : suppression de « et le vent soufflait. », ajout du même texte.
- Accepter la première, refuser la seconde : il reste « Il pleuvait ». **La fin est perdue.**
- Refuser puis accepter : la fin est **en double**.
- Tout accepter ou tout refuser : juste.

Cause : Yjs représente une coupure par « effacer la fin, insérer un bloc neuf » (`CAVEATS.md` de y-prosemirror, « Node splitting »). `rienDeSur` (`suggestions.js`) ne réunit pas un passage de texte et le bloc qui le suit, puisque le bloc en place les sépare. Le bilan du 10/11 (`docs/v2-tests/bilan-scenarios-B-2026-11-10.md`, D6) avait vu les deux cartes, classées « gênant » ; le cas mixte n'y est pas décrit. Remède : réunir en une carte une suppression en fin de paragraphe et le bloc ajouté juste après qui commence par le même texte ; à défaut, refuser la coupure en Corriger. À rejouer dans la pile avec la touche Entrée.

| Bug | Contournement | Risque pour le texte | À la montée |
|---|---|---|---|
| Onglet muet | correctif, plus alerte « en panne » | était une perte ; bien couvert | `BlockSet` disparaît, filet à reposer |
| Attaches manquantes, B10 | correctif | mauvaise décision ; première version trop large, corrigée le 31/12 | à reporter (voir E) |
| Frappe contre un ajout (#245) | refus, 5 cas | faible ; gêne d'usage | sentinelle |
| Suppression à cheval | refus | faible | aucun changement attendu |
| Refuser la suppression d'un bloc l'applique | pas de carte, pas de poignée | **perte si une autre voie la crée** ; contournement par absence | essai à refaire |
| Lecteurs qui ne reçoivent pas tout (H18) | **aucun** | affichage incomplet ; le serveur a tout | 0.11 refait la synchronisation initiale ; effet non vérifié |

Tests : 842 déclarés, solides pour Yjs seul et la relecture. Le manque : je n'ai trouvé aucun test d'**invariant**. Je recommande un test aléatoire : pour toute suite de décisions, aucun mot présent avant n'est perdu sans une suppression affichée, et rien ne reste en attente dans le texte de base.

**C2. Sécurité.** En 0.57.0, la couleur du curseur d'autrui est collée dans un attribut `style`. Une personne qui publie sa présence (correcteur, éditeur ; pas un lecteur) peut injecter du CSS chez les autres avec un client modifié. La page de l'application n'a pas de politique de contenu : elle n'est posée que pour `/api/` et le site (`application/serveur/index.js:143` et `536`). Gravité modérée : il faut être invité [D]. **Fait nouveau sur la 0.57.1 [V]** : dans `dist/y.js`, l'écart avec 0.57.0 se limite à ces deux fonctions, ses dépendances sont identiques, et notre correctif s'y applique sans rejet. Le risque de montée est donc faible.

## D. Alternatives

| Voie | Résout | Casse ou coûte | Verdict |
|---|---|---|---|
| Rester ainsi | rien à refaire ; suggestions sur une branche à part, droits tenus par le serveur | dépend de préversions | **oui**, avec les réglages de E |
| BlockNote + Yjs 13, suivi maison | base stable, celle de Docs côté client | propositions dans le texte partagé, donc droits du correcteur à refaire ; conversion des documents (l'ancienne liaison ne lit pas ce qu'écrit la nouvelle, `CAVEATS.md`) ; coût grand | **plan de repli**, pas un choix |
| Tiptap + Hocuspocus | serveur simple, stable, MIT | suivi vendu à part, sur devis ; éditeur à refaire | non |
| ProseMirror direct + Yjs 14 | une couche de moins | garde l'essentiel des défauts du suivi (dans Yjs et sa liaison) ; perd l'interface de BlockNote | non : paie sans rien résoudre |
| ProseMirror + `@handlewithcare/prosemirror-suggest-changes` | marques simples, MIT | 0.1.8 du 18/11/2025 ; rien trouvé sur son emploi avec Yjs ni sur les auteurs | brique du repli, à essayer |
| Remplacer y/hub | moins de pièces (Redis, tâches) | branches, attributions, historique, droits fins à réécrire | non aujourd'hui |
| Loro, Automerge | autre CRDT ; Automerge représente mieux les coupures | aucun suivi trouvé ; éditeur et serveur à refaire | non |
| Lexical | rien de décisif | tout à refaire, suivi compris [S] | non |
| CKEditor | suivi complet | suivi et direct sous licence commerciale | non |

Sources : [suivi de Tiptap](https://tiptap.dev/docs/editor/extensions/functionality/tracked-changes), [prosemirror-suggest-changes](https://cdn.jsdelivr.net/npm/@handlewithcare/prosemirror-suggest-changes@0.1.8/README.md), [suivi de CKEditor](https://unpkg.com/@ckeditor/ckeditor5-track-changes@48.3.1/README.md), [licences de CKEditor](https://ckeditor.com/docs/ckeditor5/latest/support/license-and-legal.html).

**Docs ne valide pas notre choix le plus risqué** : son client est en Yjs 13 sans suivi ; seul son serveur emploie Yjs 14 (`src/yhub-server/package.json` : `@y/hub` 0.11.0, `@y/y` rc.29).

## E. Stratégie d'attente

**1. Nous attendons sans demander.** Douze tickets sont numérotés, « gardés prêts, pas d'envoi » depuis le 04/12 (veille). La règle 4.5 exige un ticket ouvert pour tout correctif local : les n° 9, 11 et 12 manquent. Ordre : n° 11, n° 9, refus d'une suppression de bloc (à rédiger), n° 10, n° 12.

**2. Certaines attentes n'aboutiront pas bientôt.** Pour les coupures et fusions, l'auteur écrit qu'il faut un autre modèle de document et que d'ici là la structure reste en arbre. Traiter la suppression à cheval et C1 comme des **limites durables du produit**.

**3. rc.31 est presque prête [V].** Avec lib0 rc.37 et sans nos correctifs, 4 tests sur 15 échouent : la file et les trois d'acceptation. Notre correctif reporté passe les 15 : `BlockSet` est à retirer, un seul conflit subsiste, sur des lignes d'import. Essai dans Node seul, sans éditeur.

**4. Le blocage par lib0 est moins dur qu'écrit [V].**
- Entre rc.36 et rc.37, le code source change en trois points : une borne de boucle dans `rabin-gf2-polynomial.js`, un ajout (`race`), un commentaire de type. Un `overrides` npm est plausible [D] ; il s'écarte de la version exacte voulue par BlockNote, donc pile complète d'abord.
- y/hub tourne dans son **propre processus**. Avec son propre `package.json`, comme dans Docs, il n'aurait plus à partager lib0 avec BlockNote. **La 0.11.0 accepte Node 22 et 24.** Seule la 0.12 exige Node 26 et une migration de Redis ; c'est elle qui retire `minio` et ses alertes.

**Préversions en production : acceptable**, à trois conditions : sauvegarde restaurable (en place), tickets envoyés, invariant testé. Le vrai risque est la dépendance à un auteur principal pour Yjs, sa liaison et y/hub.

**Déclencheurs**
- *Monter* : correctif de sécurité (0.57.1) ; version qui rend un correctif inutile ; sentinelle qui échoue sur un essai de la nouvelle version ; BlockNote qui accepte rc.37.
- *Rouvrir la question du repli* : une perte de texte confirmée malgré les filets ; un nouveau défaut exigeant un correctif de Yjs ; un ticket de perte sans réponse après 90 jours ; aucune version de `@y/y` ou `@y/prosemirror` pendant 6 mois (la liaison n'a rien publié depuis le 11/10). L'ADR 0012 fixait déjà un seuil, le troisième correctif : atteint le 14/12, il a été **franchi avec une justification**.

**Repli** : 1) figer les versions, tout fonctionne ; 2) maintenir nos copies corrigées ; 3) passer en Yjs 13 avec suivi à marques. Pour rendre le 3 possible, essayer une fois par trimestre un export neutre du texte, des notes, des corrections et des commentaires ; je n'ai pas vérifié que l'export Markdown nocturne garde les corrections en attente.

## F. Simplifications

Risque faible sauf mention.

1. **Réunir les deux cartes d'une coupure**, ou refuser la coupure. Gain : supprime une perte de texte. Coût petit. Perte : accepter une moitié.
2. **Envoyer les tickets.** Gain : seule voie pour retirer environ 250 lignes de correctifs. Coût petit. Perte : discrétion.
3. **Passer en 0.57.1.** Gain : faille fermée. Coût petit, pile à relancer. Perte : rien d'identifié.
4. **Donner à y/hub son propre paquet**, puis monter en 0.11. Gain : fin du verrou commun. Coût moyen (authentification réécrite, installation, droits à retester). Perte : la copie unique de Yjs entre processus.
5. **Test d'invariant des décisions.** Gain : remplace la chasse cas par cas. Coût moyen. Perte : aucune.
6. **Geler le suivi** : ni nouveau cas de garde-fou ni nouvel affichage avant une montée. Gain : arrête la croissance. Coût nul. Perte : confort.
7. **Règle 1 : une fondation « éditeur ».** Gain : exceptions supprimées. Coût petit.
8. **ADR 0008** : décisions dans `reglages.js`, texte sans alignement. Gain : environ 680 000 signes. Coût petit. Perte : lecture en tableau.
9. **Veille en deux fichiers** : état présent et journal. Coût petit.
10. **Monter ensuite en BlockNote 0.59 et `@y/y` rc.31.** Gain : trois greffes retirées (`BlockSet`, fil résolu, annulation). Coût moyen. Risque moyen : CSS des suggestions.
11. **Audit par une autre IA** réservé aux lots touchant suivi, droits et données. Coût petit. Perte : un regard sur les petits lots.

## Mes 5 constats les plus importants

1. **Une coupure de paragraphe en Corriger donne deux cartes ; les décider en sens contraire perd ou double du texte.** Reproduit.
2. **Le socle est à garder** : je n'ai trouvé aucune alternative libre qui offre le suivi à plusieurs ; la plus crédible oblige à réécrire suivi et droits.
3. **La stratégie d'attente n'en est pas une tant que les tickets restent chez nous**, et l'auteur annonce lui-même que les coupures ne seront pas réglées bientôt.
4. **Les montées sont plus proches que la veille ne le dit** : 0.57.1 minime et compatible ; rc.31 passe nos 15 tests une fois le correctif reporté ; y/hub peut se détacher.
5. **Le poids superflu est dans les documents, les exceptions et deux gros fichiers**, pas dans les couches.

## Ce dont je ne suis pas sûr

- C1 : reproduit sous jsdom par une commande ProseMirror, pas avec la touche Entrée dans un navigateur ni avec y/hub.
- rc.31 : non essayée avec BlockNote, l'éditeur ou la pile complète ; `overrides` de lib0 non essayé.
- y/hub 0.11 : rien ne prouve qu'il corrige H18.
- État public des tickets #245 et #288 : accès refusé, je m'appuie sur la veille et le code.
- Loro, Automerge et Lexical : recherche courte ; absence de preuve, pas preuve d'absence.
- Injection de CSS : lue dans le code, pas exploitée.
