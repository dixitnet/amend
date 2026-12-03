# Audit partiel avant fusion (2026-12-03)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 593802 signes envoyés, 3828 reçus (et 22060 de réflexion) ; réflexion `low` ; 35 s ; arrêt : stop
- Diff audité : `v2/` de `0d554ae` à `8c7beee` (16 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse

Le diff répond aux pertes de texte du 03/12/2026 par trois voies complémentaires : deux correctifs locaux de Yjs (ADR 0012, conditions de la règle 4.5 respectées), une surveillance de l'enregistrement dans l'adaptateur, et un durcissement des extensions de garde. L'ensemble est bien testé (contrats statiques, unitaires, pile avec simulation IME) et les traductions sont complètes d'emblée. Les constats portent sur des points de bord : un dossier hors arborescence, la sémantique d'un état lu sur `@y/websocket`, le périmètre du `filterTransaction`, et une redondance d'annonce.

## Constats

1. **[mineur]** Grille 1 (couches / arborescence) — `v2/correctifs/@y+y+14.0.0-rc.29.patch:1`. Le nouveau dossier `v2/correctifs/` ne figure pas dans l'arborescence de référence du § 2 des règles (domaine, adaptateurs, extensions, application, design, i18n, exploitation, contrats, adr) ; un lecteur des règles ne saurait pas ce qu'il contient ni comment le lint le traite. Proposer d'ajouter une ligne « correctifs/ » au § 2, avec le renvoi à la règle 4.5 et à l'ADR 0012.

2. **[question]** Grille 6 (correction) — `v2/extensions/limites-du-suivi/index.js:114`. Le `filterTransaction` bloque toute transaction locale qui supprime à cheval, pas seulement la saisie composée : l'annulation (undo) d'une action antérieure, ou une commande programmatique, serait silencieux refusée en mode Corriger (avec un message au plus une fois par seconde). Le test de pile couvre la dictée et la suite de la frappe, mais pas l'annulation. Vérifier le comportement d'undo en mode Corriger ; si c'est voulu, le noter dans l'en-tête de l'extension.

3. **[mineur]** Grille 7 (tests) — `v2/tests/unitaires/yjs-enregistrement.test.js:26`. Le contrat vérifie que `syncStatus` expose les champs `connected`, `localUpdatesSynced`, `status`, mais pas la sémantique de `status === 'red'` (le délai de `@y/websocket` dépassé) : à une montée de version, le champ pourrait exister sans dire la même chose, et l'état « en-retard » serait faux sans faire échouer le contrat. Ajouter au contrat une assertion sur la signification (ou au moins un commentaire de réexamen dans le test).

4. **[question]** Grille 6 (correction) — `v2/adaptateurs/yjs/index.js:49-51`. La détection de panne suppose que l'écouteur `apres` ne s'exécute pas quand le nettoyage lève : c'est le cas de la panne réelle (l'exception précède l'émission de `afterTransactionCleanup`) et du test (l'écouteur cassé est inscrit avant `apres`), mais une exception levée par un écouteur inscrit _après_ `apres` ne serait pas détectée — heureusement le correctif 5b rend alors le document fonctionnel. Confirmer que ce cas résiduel est acceptable (ou l'inscrire dans le commentaire de `surveillerLesTransactions`).

5. **[mineur]** Grille 4 (simplicité) — `v2/application/client/Edition.jsx:216` et `v2/application/client/Edition.jsx:802-803`. La panne est annoncée deux fois : un message éphémère (3 s, réglage `messages.duree`) et l'alerte persistante du bandeau, avec le même texte `interface.enPanne`. Si la redondance est voulue (attirer l'œil puis rappeler), le dire en commentaire ; sinon retirer le message éphémère, l'alerte suffisant.

6. **[question]** Grille 11 (documentation, hors diff) — `v2/adr/0012-correctifs-de-fondation.md:17-18`. L'ADR exige une date de réexamen dans `docs/v2-veille.md` et un ticket prêt (n° 9 de `docs/v2-tickets-amont.md`) ; aucun des deux fichiers n'apparaît dans le diff, je ne peux pas vérifier qu'ils sont à jour. À confirmer avant la fusion.

## Points de grille sans remarque

8 (exports), 9 (traductions : clés ajoutées au français et à l'anglais dès le lot, pas de texte en dur), 10 (licences : `patch-package` MIT et `jsonify` « Public Domain » documentés dans le contrat et l'ADR 0012), 5 (sécurité et droits : rien de nouveau exposé).

## Citations vérifiées par le script

- 1 : **citation invalide** (14.0.0-rc.29.patch:1)
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides

## Réponse de Claude

(Pour chaque constat : _juste_ et corrigé, _faux_ avec la preuve, _hors sujet_, ou _question pour Sylvain_.)

1. _Juste_, corrigé : ligne « correctifs/ » ajoutée à l'arborescence du § 2 des règles, avec le renvoi au § 4.5 et à l'ADR 0012. (La citation est jugée invalide par le script à cause du nom du fichier, qui commence par « @ » ; le fichier existe.)
2. _Juste_, corrigé : vérifié en navigateur, l'annulation était bien refusée. En Corriger, BlockNote annule par l'historique de ProseMirror (clé `history$`), pas par Yjs : défaire sa propre coupure de paragraphe (une fusion) était refusé avec le message. Le garde-fou laisse maintenant passer annuler et rétablir (on ne défait que ce qui a été accepté) ; test unitaire et test de pile ajoutés. Une autre commande locale qui supprimerait à cheval reste refusée : c'est le but. Dit dans l'en-tête de l'extension.
3. _Juste_ (mineur), traité par un commentaire de réexamen dans le test : le sens de `status === 'red'` ne se vérifie pas sans serveur ; il est décrit là où la montée de version sera relue, et la veille le rappelle (03/12/2026).
4. _Juste_, cas résiduel accepté et écrit dans le commentaire de `surveillerLesTransactions` : une exception levée après l'écouteur de l'adaptateur n'est pas vue. Le correctif 5b garde alors le document vivant ; la mise à jour de cette transaction-là peut ne pas partir avant la resynchronisation suivante. Pas de moyen de le voir par les événements publics de Yjs.
5. _Voulu_, dit en commentaire : au format S le bandeau n'a pas d'alerte, le message est alors la seule annonce ; aux formats L et M, il attire l'œil et l'alerte reste.
6. _Faux_ (hors du diff audité, qui ne porte que sur `v2/`) : les deux fichiers sont dans le commit `8c7beee` du même lot. `docs/v2-veille.md` porte le tableau « Correctifs temporaires de fondations en place » avec les dates de réexamen ; `docs/v2-tickets-amont.md` porte le ticket n° 9, prêt.

Dossier envoyé avec `--plafond=650000` : les pièces communes (règles, veille) dépassent maintenant à elles seules le plafond par défaut de 400 000 signes ; à alléger dans un lot d'outillage.

## Arbitrage de Sylvain

(À compléter.)
