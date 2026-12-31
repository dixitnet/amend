# ADR 0012 — Premiers correctifs locaux d'une fondation (Yjs), par `patch-package`

- Statut : acceptée (03/12/2026, Sylvain : « Ensuite : 5a, 5b, 2, 6 et 7 »), après le diagnostic des pertes de texte du 03/12/2026.
- Applique la règle 4.5 de `docs/v2-regles-developpement.md` (correctif temporaire d'une fondation, en dernier recours), jamais utilisée jusque-là.

## Contexte

Un document de production (« PUCA Atelier 2 ») perdait en silence ce qu'on y tapait : à l'ouverture, Yjs levait une exception en fin de transaction et le document de l'onglet n'émettait plus rien. Cause établie et reproduite hors de l'éditeur : `BlockSet.exclude` de `@y/y` 14.0.0-rc.29 (et rc.30). L'auteur de Yjs l'a corrigée sur sa branche principale (commit `ee37f0a`, 16/11/2026), sans version publiée. Aucun réglage, aucune extension ni aucun code chez nous n'atteint ce défaut : il est dans la réception des mises à jour.

Docs (La Suite numérique) n'a aucun correctif de fondation (pas de `patch-package`, pas de `overrides` sur Yjs) : son client est sur Yjs 13, sans suggestions, et n'est pas exposé à ce défaut. **Écart avec Docs**, justifié par notre usage de Yjs 14 et de la branche des suggestions.

## Décision

1. **Deux correctifs de `@y/y`**, dans `v2/correctifs/`, posés à chaque installation par `patch-package` (`postinstall`, avec `--error-on-fail` : un correctif qui ne s'applique plus fait échouer l'installation, donc le déploiement, au lieu de livrer sans lui) :
   - `BlockSet.exclude` : **le code de l'auteur**, tel quel (5a) ;
   - `cleanupTransactions` : la file des transactions est toujours remise à zéro, même si le nettoyage lève une exception (5b, de notre main).
2. **Les quatre conditions de la règle 4.5** : défaut bloquant (perte de texte) ; ticket amont : la correction de l'auteur pour 5a, et pour 5b un ticket prêt que Sylvain dépose (`docs/v2-tickets-amont.md`, n° 9) : **écart assumé** à la condition « un ticket amont est ouvert », le temps de ce dépôt ; un test qui échoue sans chaque correctif (`contrats/statiques/correctifs-yjs.test.js`) ; une date de réexamen (`docs/v2-veille.md`).
3. **Le correctif vaut pour tout ce qui s'installe** : le client construit (GitHub Actions, ou le VPS en secours) et les processus du serveur (y/hub utilise le même `@y/y`). `v2/exploitation/prod/deployer.sh` compte les correctifs dans l'empreinte des dépendances : un correctif changé ou retiré refait l'installation.
4. `patch-package` est une dépendance d'exécution (le VPS installe sans les outils de développement) : MIT, une cinquantaine de paquets transitifs, aucun chargé par l'application.
5. **Retrait** : 5a dès la version de `@y/y` qui contient `ee37f0a`, sans redemander ; 5b quand l'amont l'intègre, ou sur décision de Sylvain. Quand il n'y a plus de correctif, on retire aussi `patch-package` et le script `postinstall`.

## Ce qui ferait revenir dessus

Une version de `@y/y` qui corrige l'un ou l'autre ; un refus argumenté de l'amont pour 5b ; un troisième correctif envisagé (alors revoir si la somme reste « quelques lignes », ou si c'est la fondation qu'il faut requestionner).

## Ajout du 14/12/2026

Deux correctifs de plus (Sylvain, « 1, 3 et 4 ok »), avec un test qui échoue sans chacun et un ticket prêt pour l'amont (`docs/v2-tickets-amont.md`, n° 11 et 12) :

- `@y/y`, `Renderer.js` : une correction acceptée seule emporte ce dont elle dépend (`collectDependencies`, environ 80 lignes), et la collecte ne s'arrête plus avant la partie proposée d'un élément fusionné (B10, une condition) ;
- `@blocknote/core`, `dist/y.js` : le relevé des auteurs ignore une entrée vide (deux endroits).

La condition de la section précédente (« Ce qui ferait revenir dessus ») est donc atteinte : la somme des correctifs de `@y/y` n'est plus « quelques lignes ». On la garde parce que le défaut touche le cœur du produit (accepter une correction) sans autre parade que « Tout accepter », et que Yjs 13 a été écarté (`docs/v2-veille.md`) ; on la réexamine à chaque version de `@y/y`, et on la retire dès que l'amont corrige.

## Ajout du 31/12/2026

Deux correctifs de plus dans `Renderer.js` (Sylvain, « 1, 2, 3, 4 », après la revue croisée `docs/v2-revues/2026-12-31-architecture/`) : le code de yjs#866, et la reprise complète d'un passage refusé. Les deux défauts faussent ou perdent du texte sans rien dire. Un test tire désormais au sort des textes, des corrections et des décisions (`tests/unitaires/decisions-au-hasard.test.js`) : c'est lui qui dit si une montée de `@y/y`, ou le retrait d'un correctif, est sûr.
