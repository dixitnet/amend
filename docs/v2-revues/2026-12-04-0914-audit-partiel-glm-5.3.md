# Audit partiel avant fusion (2026-12-04)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 659169 signes envoyés, 3481 reçus (et 12541 de réflexion) ; réflexion `low` ; 76 s ; arrêt : stop
- Diff audité : `v2/` de `de08bde` à `eaead04` (24 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Lot d'exploitation (sauvegarde autonome de la v2 : manifeste, essai de restauration, Proton, NAS) plus un adaptateur Markdown côté serveur. L'ensemble est soigné, bien testé (T1/T3 couvrant tirage, envoi, relecture distante, veille), les licences de jsdom sont traitées, et l'écart avec `@blocknote/server-util` est justifié dans le code. Les constats restants sont des cas limites et deux points à vérifier.

## Constats
1. **[question]** Grille 6 — `v2/exploitation/prod/sauvegarde-vers-proton-v2.sh:182` : la rotation des hebdomadaires dépend de `date -d "$date_nom" +%u` où `date_nom` est de la forme `20261204` (YYYYMMDD sans séparateur). Si GNU date ne parse pas ce format sur le VPS, la substitution `|| echo 0` fait silencieusement classer tous les dimanches en « à supprimer » : aucune hebdomadaire ne serait gardée sur Proton. À vérifier sur la machine (`date -d 20261204 +%u`) et, si besoin, insérer des tirets avant de passer à `date`.
2. **[question]** Grille 6 — `v2/exploitation/prod/exporter-tout.mjs:83` : `ADRESSE_IMAGE` n'accepte que `[0-9a-f]{32}` et `png|jpg|gif`. Si `nomImageValide` (ou un futur format) admet d'autres extensions ou des noms en majuscules, l'image citée ne sera ni recopiée ni réécrite en chemin relatif, sans que ce soit signalé autrement que par `imagesManquantes`. Confirmer que ces trois extensions et la casse sont bien les seules possibles, ou dériver la regex du même domaine.
3. **[mineur]** Grille 6 — `v2/exploitation/nas/tirer-sauvegarde-v2.sh:94` et `v2/exploitation/prod/sauvegarde-vers-proton-v2.sh:123` : les archives `.suspecte` ne correspondent pas au motif `*.tar.gz` de `plus_recentes`/`noms_de`, donc aucune rotation ne les supprime jamais : elles s'accumulent indéfiniment sur le NAS et dans `sauvegardes-v2/proton/`. Proposer de les compter et d'alerter (ou de ne garder que la dernière).
4. **[mineur]** Grille 6 — `v2/exploitation/prod/veiller.sh:215` : si `copie-distante.txt` existe mais est illisible/mal formé, `age_de` rend vide et le contrôle NAS passe silencieusement (`[[ -n "$age" ]]`), sans ouvrir d'incident — alors que le même cas pour l'essai de restauration (`veiller.sh:175`) est signalé. Harmoniser : un fichier présent mais illisible devrait alerter.
5. **[mineur]** Grille 6 — `v2/exploitation/prod/restaurer.sh:70` : `URL_ESSAI="${V2_POSTGRES/\/$BASE/\/$ESSAI_BASE}"` remplace la première occurrence de `/$BASE` dans l'URL complète ; si le nom de la base apparaît aussi dans le mot de passe ou l'hôte, la substitution détourne l'adresse. Peu probable, mais un ancrage en fin d'URL (`${V2_POSTGRES%\/*}` …) serait sûr.
6. **[mineur]** Grille 6 — `v2/exploitation/prod/exporter-tout.mjs:76-81` : `dossierDe` peut produire le même nom pour deux documents (même titre et mêmes 8 premiers caractères d'identifiant après nettoyage) ; le second écraserait le dossier du premier sans erreur. Un contrôle d'unicité (suffixe incrémenté) éviterait une perte silencieuse dans la copie de sûreté.
7. **[mineur]** Grille 7 — `v2/tests/unitaires/sauvegarde-v2.test.js:164-190` : le tirage du NAS est testé, mais ni le mode `age` (`tirer-sauvegarde-v2.sh:51`), ni le seuil d'archive suspecte (`:93`), ni les rotations (quotidiennes, hebdomadaires du dimanche, secrets) ne sont couverts — ce sont précisément les mécanismes qui protègent contre une sauvegarde silencieusement tronquée. Un test avec `SSH_CMD` factice supplémentaire les couvrirait.

## Points de grille sans remarque
1, 2, 3, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides
- 7 : citations valides

## Réponse de Claude

1. **Faux.** GNU `date` lit `AAAAMMJJ` sans séparateur : `date -d 20261206 +%u` rend `7` (essayé dans l'environnement de Claude ; Debian 13 a le même `date`). C'est le code de la v1, en service depuis le 10/10/2026.
2. **Juste, corrigé.** Le motif de l'adresse n'impose plus la forme du nom : il prend le dernier segment, et `nomImageValide` (domaine) décide seul. Une image citée que le domaine n'admet pas reste comptée dans `imagesManquantes`.
3. **Juste, laissé tel quel.** Même comportement que la v1 ; une archive suspecte est un incident qui donne un échec et, sur le VPS, un courriel de la veille (envoi sur Proton trop vieux) : elle se regarde et se retire à la main. Pas de rotation automatique de ce qu'on a mis de côté pour examen.
4. **Juste, corrigé.** Un `copie-distante.txt` présent mais illisible ouvre l'incident (« date illisible ») ; test ajouté (`veille.test.js`).
5. **Juste, corrigé.** Le nom de la base est remplacé en fin d'adresse, avant d'éventuels paramètres ; essai de restauration rejoué.
6. **Juste, corrigé.** Un nom de dossier déjà pris reçoit l'identifiant entier ; les identifiants sont uniques, donc plus d'écrasement possible.
7. **Juste, corrigé.** Le test du tirage couvre maintenant `age`, l'hebdomadaire du dimanche, la rotation des quotidiennes et l'archive suspecte mise de côté.

## Arbitrage de Sylvain

(À compléter.)
