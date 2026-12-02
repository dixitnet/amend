# Audit partiel avant fusion (2026-12-02)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 599037 signes envoyés, 3383 reçus (et 8726 de réflexion) ; réflexion `low` ; 133 s ; arrêt : stop
- Diff audité : `v2/` de `91e472d` à `adf6aa4` (21 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse

Le lot « activité des personnes » (back-office, 02/12/2026) est bien découpé : dépôt Postgres en adaptateur, durées et calculs purs au domaine, composant de présentation sans logique, textes ICU dans les deux catalogues, tests aux trois niveaux. Les droits sont vérifiés côté serveur (`/api/admin/personnes` réservé aux administrateurs) et la route interne reste protégée par jeton. Je relève surtout des points de bord : frontière de jour entre Node et PostgreSQL, journalisation des échecs seulement en console, et quelques détails de traduction et de test.

## Constats

1. **[question]**, grille 6, `v2/application/serveur/activite.js:11` et `v2/adaptateurs/postgres/comptes-activite.js:17` — la déduplication du jour est calculée en heure locale du processus Node (`aujourdhui()`), tandis que la base décide avec `current_date` et `date_trunc('day', now())` (fuseau du serveur PostgreSQL). Si les fuseaux diffèrent, ou autour de minuit, le cache `vues` et la base peuvent diverger ; l'`on conflict do nothing` limite les conséquences à des écritures en double impossibles… sauf que la clé de conflit porte `jour` au sens PostgreSQL : deux « jours » Node peuvent tomber dans le même jour base (sans effet) ou, pire, la mise à jour de `derniere_activite` (ligne 17) peut être sautée alors que le jour base a changé. À vérifier : les deux processus sont-ils garantis dans le même fuseau ? Sinon, calculer le jour côté base (une seule source).
2. **[mineur]**, grille 6, `v2/application/serveur/activite.js:13` — les échecs d'écriture ne vont que dans `console.error`, alors que le serveur tient un journal d'erreurs consultable au back-office (`comptes.journal`, utilisé ailleurs pour les refus inhabituels). Une panne silencieuse de la table `activite` serait invisible à l'exploitation. Proposer d'alimenter le journal existant.
3. **[mineur]**, grille 9, `v2/i18n/en.json:434` — dans le résumé, `actifs30` n'a pas de pluriel (« {actifs30} in 30 ») alors que `actifs7` et `nouveaux7` en ont un ; « 1 in 30 » se lit mal. Même remarque légère pour la version française (`v2/i18n/fr.json:434`, « 1 sur 30 » passe mieux). Ajouter un pluriel ou reformuler.
4. **[mineur]**, grille 7, `v2/tests/services/serveur.test.js:570` — le test appelle `purgerActivite(Date.now() + 2 jours)`, qui efface **toute** l'activité de la base partagée, y compris celle du test Margo (`v2/tests/services/margo.test.js:170`) s'ils s'exécutent en parallèle. Si les suites sont séquentielles, rien à faire ; sinon, purger seulement les personnes du test.
5. **[mineur]**, grille 4, `v2/application/serveur/activite.js:17` et `v2/application/serveur/activite.js:33` — les gardes `typeof comptes.noterActivite !== 'function'` protègent contre un dépôt incomplet : une option « au cas où » qui masque une erreur de câblage plutôt qu'elle ne la révèle. Si c'est pour des tests, un faux dépôt explicite suffirait ; sinon les retirer.
6. **[question]**, grille 6, `v2/application/serveur/margo.js:381` — `surDemande` est appelé dès que la demande se termine, y compris quand `arret` est vrai (demande interrompue) : les signes d'une demande avortée comptent dans l'activité. Est-ce voulu (« une demande finie ») ou faut-il ne compter que les demandes abouties ?

## Points de grille sans remarque

1 (couches), 2 (API publique), 3 (redondance amont), 5 (sécurité et droits), 8 (exports), 10 (licences).

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides

## Réponse de Claude

1. **Juste, corrigé.** Le jour avait deux sources (heure du serveur pour la mémoire des visites, `current_date` pour la base) : autour de minuit, une ouverture pouvait ne pas être notée. Le jour est maintenant calculé par le serveur seul et passé tel quel à la base (`noterActivite(jour, …)`, `noterMargo(jour, …)`) ; la dernière activité se met à jour à chaque écriture (qui n'a lieu qu'une fois par jour et par document).
2. **Juste, corrigé.** Un échec d'écriture va aussi au journal du back-office (`erreur`, `activite-non-notee`), sans retarder la réponse.
3. **Juste, corrigé.** Le résumé se lit sans pluriel à accorder : « 12 comptes · actifs sur 7 jours : 3, sur 30 jours : 7 · nouveaux cette semaine : 0 » (anglais de même).
4. **Faux dans les faits** (les suites tournent l'une après l'autre, `--test-concurrency=1`), **mais le test est amélioré** : il insère un jour vieux de 40 jours et purge avec la vraie durée, comme en production ; il vérifie que l'ancien jour est hors de la période lue, puis effacé, et que l'activité du jour et la dernière activité restent.
5. **Juste, corrigé.** Les gardes « au cas où » sont retirées : un dépôt sans ces méthodes se voit.
6. **Voulu.** Une demande interrompue a déjà consommé le modèle : ses signes comptent, comme dans le journal de Margo (`arret` y est noté).

## Arbitrage de Sylvain

(À compléter.)
