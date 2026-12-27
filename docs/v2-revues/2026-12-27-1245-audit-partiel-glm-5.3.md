# Audit partiel avant fusion (2026-12-27)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 781075 signes envoyés, 3583 reçus (et 22939 de réflexion) ; réflexion `low` ; 42 s ; arrêt : stop
- Diff audité : `v2/` de `7126bc8` à `804a258` (27 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce diff est un lot de durcissement issu d'un audit : garde-fous du lint resserrés (imports dynamiques calculés, textes en dur, tailles d'écran variables), contrats de version plus stricts, campagne de test qui échoue sur une famille sans relevé, et correctifs d'exploitation (fuites de processus, droits root, secrets). L'ensemble est cohérent avec les règles et bien testé. Je relève surtout des angles morts résiduels dans les nouveaux mécanismes d'échec, et deux points à confirmer.

## Constats
1. **[mineur]**, grille 6 (correction) — `v2/exploitation/campagne/verdicts.mjs:94` : la branche d'échappement `ref.verdicts?.[ou] !== 'panne'` (une panne notée comme voulue dans la référence) ne peut jamais jouer : `referenceDepuis` (`v2/exploitation/campagne/verdicts.mjs:348-368`) n'écrit jamais de champ `verdicts`, et rien d'autre ne le fait. Toute panne d'un script sur un défaut connu fera donc échouer le flux, sans moyen outillé de la déclarer comme attendue. Proposer que `referenceDepuis` enregistre aussi le verdict par combinaison, ou documenter l'écriture à la main.
2. **[mineur]**, grille 6 — `v2/exploitation/campagne/bilan.mjs:91-95` : les options partielles passent en silence : `--en-ligne` sans `--familles`, ou `--navigateurs` sans `--formats`, donnent une liste d'attendus vide, donc aucun contrôle ni échec. Une campagne lancée avec une option mal orthographiée ou incomplète paraît verte. Proposer une erreur quand l'une des trois options est présente sans les autres.
3. **[mineur]**, grille 6 — `v2/exploitation/campagne/commun.mjs:227-233` : si la suppression du document en ligne échoue (autre statut que 200/404), le `throw` de l'appel survient avant l'examen de `fins` : l'échec de fermeture d'une page est alors perdu. Proposer d'examiner les promesses réjetées avant l'appel de suppression, ou d'agréger les deux erreurs.
4. **[question]**, grille 5 — `v2/exploitation/prod/restaurer.sh:61-65` : `noter()` s'exécute en root quand le compte `amend` n'existe pas, contrairement au commentaire (« jamais par root ») ; c'est le cas sur une machine avant installation ou restaurée sans le compte. À confirmer que ce cas ne peut pas se produire (l'installeur crée le compte avant tout essai) ; sinon, refuser d'écrire plutôt que d'écrire en root.
5. **[question]**, grille 8 — `v2/exploitation/prod/exporter-tout.mjs:151` : le compte de signes passe de `texte.length` à `signes` importé de `domaine/margo.js`. Est-ce la même définition que le compteur du document (« signes, espaces compris », règle 27) ? Si la fonction de Margo exclut quoi que ce soit (consignes, balises), l'index de sauvegarde diverge de l'affichage. À vérifier, ou extraire ce comptage dans un module du domaine commun aux deux usages.
6. **[mineur]**, grille 6 — `v2/contrats/statiques/une-seule-copie-prosemirror.test.js:49` : pour une demande `^0.0.y`, npm n'admet que `0.0.y` exactement ; le test accepterait `0.0.(y+1)`. Cas limite improbable (aucune dépendance à trois chiffres nuls), à corriger quand même pour un contrat qui se veut exact.
7. **[question]**, grille 6 — `v2/exploitation/prod/veiller.sh:243-253` : si `depot-lu` n'existe pas encore (premier passage de `maj.sh` jamais survenu, ou `maj.sh` cassé avant de poser le fichier), `controler_depot` se tait indéfiniment (`return 0`). Un dépôt jamais lu depuis l'installation ne serait jamais signalé. À confirmer que `maj.sh` pose la date à chaque passage, y compris quand la lecture échoue ; sinon, signaler aussi l'absence du fichier après un délai.

## Points de grille sans remarque
1, 2, 3, 4, 7, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides
- 7 : citations valides

## Réponse de Claude

1. *Faux* : le champ `verdicts` existe, écrit à la main dans la référence (B10) ; c'est le fonctionnement décrit dans la procédure.
2. *Juste*, corrigé : des options incomplètes arrêtent le bilan avec un message.
3. *Juste*, corrigé : tous les échecs de fermeture sont rendus ensemble.
4. *Hors cas* : le compte `amend` est celui de tous les services ; sans lui, rien ne tourne. Le commentaire dit « quand il existe ».
5. *Vérifié* : `signes` est la fonction du domaine (caractères composés, espaces compris, règle 27).
6. *Juste, laissé* : aucune fondation n'est en `0.0.y`.
7. *Vérifié* : la date est posée à chaque lecture réussie ; l'installeur, qui lance le premier passage, s'arrête lui-même en erreur s'il échoue.

## Arbitrage de Sylvain

(À compléter.)
