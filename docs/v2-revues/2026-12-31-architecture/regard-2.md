# Regard 2 : depuis l'amont et le marché (31/12/2026)

**Vérifié** : lu dans le code ou exécuté. **Déduit** : raisonnement sur du code lu. **Supposé** : à confirmer. Les pages GitHub ont été lues par un outil qui les résume.

**Ce que j'ai exécuté** : nos tests `correctifs-yjs`, `correctif-forme` et `corrections-en-attente`, copiés hors du dépôt, sur `@y/y` rc.29, rc.30 et rc.31 **sans** nos correctifs. **Ce que je n'ai pas pu exécuter** : nos correctifs reposés sur rc.31, les demandes de fusion amont, et les cas amont #842 et #843 rejoués sur notre version corrigée. Le contrôle automatique a refusé ces deux essais ; ces points reposent sur la lecture.

## A. Architecture et couches

**À garder** : fondations, adaptateurs, domaine pur, i18n. La façade par fondation rapporte : `@y/y` n'est importé que dans quatre fichiers d'adaptateurs (vérifié), donc une montée se relit vite.

**À alléger**
1. **La règle des correctifs n'est plus tenue** : elle exige un ticket amont ouvert (§ 4.5). Quatre des cinq correctifs sont de notre main, et leurs tickets n° 9, 11 et 12 sont marqués « à ouvrir ». L'ADR 0012 prévoyait de requestionner la fondation au troisième correctif ; elle constate le 14/12 que ce seuil est atteint, puis continue. Le remplacer par les déclencheurs du § E.
2. **La veille est un journal, pas un outil.** `docs/v2-veille.md` fait 103 000 signes et mêle l'état, l'historique et les essais. Elle ne cite pas les tickets amont #841 à #844, ouverts le 19/11, qui décrivent nos défauts les plus graves. Un tableau d'une ligne par défaut (ticket amont, test, version corrigée) suffirait, le reste en archive.
3. **`v2/adr/0008-design.md` fait 800 000 signes** : un registre, plus une décision. Mettre la table des réglages à côté de `reglages.js`.
4. **« Un lot = une couche »** : bon pour les fondations, coûteux pour une petite fonction. Garder les frontières de code (lint), assouplir le découpage des lots (déduit).

## B. Exceptions et développements greffés

| Greffe | État amont au 31/12 | Verdict |
|---|---|---|
| `BlockSet.exclude` | **corrigé en rc.31** (test vert sans correctif) | retirer à la montée |
| `cleanupTransactions` | non corrigé en rc.31 ; #799 ouvert depuis le 21/08, demandes #802 et #803 sans relecture visible | garder ; pas de nouveau ticket, un commentaire sur #799 suffit |
| `collectDependencies` (environ 80 lignes) | non corrigé en rc.31 (deux tests rouges) ; #841 et la demande #868 sont voisins, pas identiques | garder, **risque le plus élevé** |
| Condition B10 | non corrigé en rc.31 | garder ; la zone est modifiée par #866 et #868 |
| BlockNote `userIds` | toujours sans garde sur la branche principale (`YAttributionMarks.ts`, `change.userIds`) | garder, deux mots de code : la contribution la plus facile |
| `correctif-forme.js` | défaut présent en rc.31 | garder jusqu'à correction |
| `garde-suggestions` | #245 ouvert, jalon M2 sans date ; réponse du mainteneur (08/09) : ce qui touche une suggestion est toujours une suggestion | garder durablement : c'est le modèle de Yjs, pas un oubli |
| `limites-du-suivi` | aucun ticket : le défaut ne se reproduit pas sur la démo amont | garder, mais **chercher la cause dans notre montage** |
| Fil résolu (`commentaires.js`) | **corrigé** : `Comments.tsx` affiche « loading » (0.58) | retirer à la montée |
| Annulation typographique | règles de saisie refaites en 0.58 (#3310), mais le module `inputrules` reste en 0.1.4 | réévaluer à la montée |
| `poserAuteurs`, `suivreAuteurs` | aucun envoi en direct trouvé dans le journal de y/hub (recherche rapide) | garder |
| Corrections réunies, décision visible | ce sont des choix de produit | garder |
| Notes, export, connecteur | propres au livre, non examinés en détail | garder |

## C. Bugs connus et contournements

**C1. Accepter une correction peut en accepter une autre : probablement encore vrai chez nous. Priorité 1.**
Le ticket yjs#842 décrit ceci : quand le parcours qui suit la correction décidée rencontre l'ouverture d'une mise en forme déjà dans le texte, il continue jusqu'à sa fermeture et ramasse toutes les corrections du passage. `rejectChanges` fait de même : refuser l'une efface l'autre.
- Vérifié : le code en cause est intact dans notre version installée. Dans `collectSuggestedChanges` (`v2/node_modules/@y/y/src/utils/Renderer.js`), toute ouverture entre dans `openedCollectedFormats`, y compris celles du texte de base, et l'arrêt exige que cet ensemble soit vide.
- Déduit : le cas courant est une correction **juste avant** un titre en italique, un gras, un lien ou un passage commenté (un commentaire est aussi une mise en forme), avec une autre correction dans ce passage.
- Notre correctif du 31/12 (« Je valide une modif et deux sont passées ») règle un voisin de ce cas, pas celui-ci. Aucun des six tests de `correctifs-yjs.test.js` n'a de mise en forme du texte de base. `reunir` ne prévient pas non plus : elle ne regarde que les corrections qui se touchent.
- Risque : mauvaise décision **silencieuse** sur le texte d'un auteur.
- À faire : écrire le test, puis évaluer #866 et #868. Elles sont en conflit entre elles et sans relecture.

**C2. Refuser une suppression réécrit le texte de base.** yjs#843, ouvert, sans correction proposée. Vérifié dans notre code : `rejectChanges` annule côté suggestions, puis appelle `acceptChanges`. Yjs ne sait pas « dé-supprimer » : il insère une copie. Selon le ticket, une suppression faite entre-temps par une collègue est défaite, et l'ancre d'un commentaire peut se déplacer. À tester, puis à inscrire comme limite connue.

**C3. Suppression à cheval sur deux paragraphes.** Bloquée par un refus : sain pour le texte, gênant pour un correcteur. La démo amont enregistre bien ces suppressions : la cause est peut-être chez nous ou dans BlockNote.

**C4. Document muet.** Correctif local et alerte « en panne » : bon niveau, testé.

**À la montée** : `patch-package --error-on-fail` arrête l'installation, ce qui est sain. La veille dit que `Renderer.js` est « réécrit » en rc.31 ; c'est exagéré. À blanc, trois de nos quatre blocs s'y posent avec 13 lignes de décalage, seul celui des imports échoue, et `Transaction.js` passe (vérifié). La reprise est petite, mais sa justesse n'est pas testée.

## D. Alternatives

| Option | Résout | Casse ou coûte | Verdict |
|---|---|---|---|
| **Rester** (BlockNote, Yjs 14, y/hub) | corrections hors du texte de base, donc droits réels du correcteur ; auteurs ; historique | défauts C1 à C3, dépendance à un mainteneur | **retenir, avec déclencheurs** |
| **BlockNote + Yjs 13 + suivi par marques** (`@handlewithcare/prosemirror-suggest-changes` 0.1.8, MIT) | base stable ; la bibliothèque traite coupures et fusions de paragraphes (commits du 04/08), ce que nous interdisons | corrections **dans** le texte : le correcteur doit pouvoir écrire dans la base, exports à nettoyer ; association avec y-prosemirror 1.3.7 non vérifiée ; reprise de la relecture ; coût grand | **le vrai plan B**, à essayer en petit |
| Tiptap + Hocuspocus | éditeur mûr, plusieurs contributeurs, MIT | suivi payant, registre privé, noté « Experimental » : incompatible avec notre licence (déduit) ; Hocuspocus 4.11 demande `yjs ^13.6.8` | non |
| ProseMirror ou Tiptap direct + Yjs 14 | enlève BlockNote ; l'amont fournit une démo Tiptap + y/hub avec suggestions | mêmes défauts C1 et C2 (ils sont dans Yjs), interface à refaire | non |
| Serveur plus simple que y/hub | enlève Valkey | attribution, historique, droits par branche à réécrire | pas maintenant |
| Loro 1.21, Automerge 3.6, Lexical 0.54 | actifs, MIT | aucun suivi libre trouvé ; tout à refaire | non |
| CKEditor 49 | suivi mûr | les fonctions premium exigent une licence commerciale | non |
| **SuperDoc** (absent de votre liste) | AGPL-3.0, ProseMirror + Yjs, mode suggestion, collaboration, Word natif | modèle calqué sur le `.docx` ; téléphone, notes et Markdown non vérifiés ; double licence d'un éditeur unique | à surveiller ; utile comme référence pour l'export Word |

Je n'ai trouvé aucune alternative libre qui réunisse suivi, temps réel, notes et téléphone. Docs n'en est pas une : pas de suivi, et son chantier « Suggestion mode » (#2491) est en attente depuis le 11/09. Sa demande #3038 (historique, Yjs 14 dans le navigateur) est ouverte. **Sur la partie la plus fragile, nous sommes en avance sur Docs** : le regarder n'y protège pas.

## E. Stratégie d'attente

**État de l'amont (vérifié)**
- Yjs 14 : quinze versions publiées de rc.16 (12/05) à rc.31 (14/12), pas de date de version stable trouvée.
- `@y/prosemirror` : dernière version le 11/10, dernier commit le 04/11 ; jalons M1 à M3 ouverts, sans date.
- Commits depuis fin juin, clones partiels : 55 sur 63 par une seule personne pour Yjs, 46 sur 51 pour y-prosemirror, **97 sur 97 pour y/hub**, dont le README dit encore « beta software ».
- BlockNote : quatre versions depuis le 30/10, dix personnes remerciées en 0.59. Mais son dépôt fixe `@y/y` à **rc.26** : l'amont n'essaie pas notre assemblage.

**Attendre seul ne suffit pas.** Deux rythmes observés : #825, signalé le 26/10, est corrigé le 16/11 et publié le 14/12, soit sept semaines. À l'inverse, #799 est ouvert depuis quatre mois avec deux corrections proposées. Et nos tickets ne sont pas partis : je n'ai pas trouvé en amont nos cas n° 10, 11 et 12.

**Le « blocage lib0 » est surmontable.** Entre rc.36 et rc.37, le code source ne diffère que dans trois fichiers : une fonction ajoutée, un type en commentaire, une borne de boucle dans un test de polynôme (vérifié). Un `overrides` npm vers rc.37 devrait suffire, avec une ligne de notre contrat « une seule copie » à revoir (déduit, à essayer). Côté serveur, Docs livre y/hub 0.11.0 dans un paquet à part, avec deux copies de lib0 dans son verrou : le navigateur et la collaboration n'ont pas à partager la même.

**Un rc en production est-il acceptable ?** Oui, à cette échelle, si le texte de base est protégé. Aujourd'hui, la relecture n'offre pas cette garantie (C1, C2).

**Déclencheurs pour monter**
1. `@y/y` : une version contenant #866 ou #868, ou un correctif équivalent. rc.31 seule n'apporte que `exclude`, que nous avons déjà : **pas urgente**.
2. BlockNote 0.58 ou suivante : quand son retrait de contournements vaut la relecture des variables CSS et de la rupture sur les dates de commentaires.
3. BlockNote 0.57.1 : fait utile à la décision du jour, le paquet publié ne diffère que par `y.js`, `yjs.js` et `package.json`, et la première différence de `y.js` (ligne 253) est loin de notre correctif (lignes 23 à 38). Le coût est donc très faible, pour un correctif de sécurité (couleur de curseur). Il faut un participant malveillant : pas d'urgence dans un service fermé.
4. y/hub 0.12 : seulement avec Node 26, et une sauvegarde de Valkey avant la migration, que l'amont dit risquée pour les mises à jour non encore enregistrées.

**Déclencheurs pour sortir (un seul suffit pour lancer le plan B)**
- une perte ou une décision fausse en production que nous ne savons pas corriger en moins de 100 lignes ;
- un sixième correctif de `@y/y`, ou une réécriture amont de `collectSuggestedChanges` incompatible avec le nôtre ;
- aucune publication de `@y/y` **et** de `@y/prosemirror` pendant six mois ;

**Repli si l'amont s'arrête** : rien ne casse le jour même. Tout est libre (MIT, MPL-2.0, AGPL-3.0), les versions sont figées. Garder une copie des paquets, puis convertir vers Yjs 13 ; la sauvegarde nocturne en Markdown préserve le texte. Trou à combler : prouver une fois que l'on sait extraire **les corrections en attente et les commentaires**.

## F. Simplifications, de la plus à la moins rentable

1. **Tester C1 et C2, puis corriger C1.** Gain : décisions fiables. Coût petit pour les tests, moyen pour le correctif. Risque moyen (fonction délicate).
2. **Signaler en amont**, sur décision humaine : commentaire sur #799, notre cas `collectDependencies` près de #841, la garde `userIds`. Gain : jusqu'à trois correctifs à retirer. Coût petit.
3. **Chercher la cause de C3** sur l'exemple 12 de BlockNote. Gain : alléger `limites-du-suivi` et rendre un geste courant. Coût moyen, résultat incertain.
4. **Isoler le processus de collaboration** dans son propre paquet, comme Docs. Gain : y/hub et l'éditeur montent séparément. Coût moyen. On perd le contrat « une seule copie » entre les deux.
5. **Réduire la veille à un tableau**, sortir les réglages de l'ADR 0008. Coût petit, sans risque.
6. **Montée groupée** (rc.31 ou suivante, BlockNote 0.59, lib0 rc.37) après le point 1. Gain : retire `exclude` et le contournement du fil résolu. Coût moyen, risque moyen.
7. **Essai borné du plan B** : un document, deux personnes, Yjs 13 et suivi par marques. Gain : savoir si la sortie existe. Coût moyen, code jetable.

## Mes 5 constats les plus importants

1. Le défaut amont yjs#842 (une décision en emporte une autre) est très probablement présent chez nous, sans test ; #843 touche aussi nos refus.
2. rc.31 ne corrige qu'un seul de nos quatre correctifs de `@y/y` : quatre tests sur six y échouent sans eux, et le défaut de `correctif-forme` y est toujours. Monter n'est pas la solution.
3. L'attente est passive : tickets non envoyés, veille qui ne cite pas #841 à #844, corrections amont sans relecture.
4. Le blocage par lib0 est surtout une contrainte que nous nous imposons ; il paraît contournable.
5. Aucune alternative libre meilleure n'a été trouvée. Le plan B crédible est BlockNote + Yjs 13 + suivi par marques, jamais essayé.

## Ce dont je ne suis pas sûr

- C1 et C2 : lus dans le code et décrits par l'amont, **pas reproduits** sur notre version corrigée, ni dans l'éditeur.
- #866 et #868 : non essayées ; leurs résultats de tests sont ceux de leurs auteurs.
- `overrides` de lib0 : différence lue, aucune exécution avec BlockNote.
- Compatibilité de `prosemirror-suggest-changes` avec y-prosemirror et les blocs de BlockNote : supposée.
- SuperDoc : lu en surface. Répartition des commits : ordres de grandeur (clones partiels).
