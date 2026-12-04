# Audit partiel avant fusion (2026-12-04)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 614685 signes envoyés, 3027 reçus (et 9552 de réflexion) ; réflexion `low` ; 54 s ; arrêt : stop
- Diff audité : `v2/` de `58fe80c` à `fbce43f` (32 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Diff de correction d'audit : plusieurs vrais défauts réparés (journal des liens de connexion, jeton jamais reçu, refus non répété, bornes de lecture des polices, ON_ERROR_STOP), avec des tests qui couvrent chacun. Le point le plus probable manqué est l'absence de toute mise à jour des catalogues de traduction pour la nouvelle clé « Quelqu'un ». Quelques points mineurs : un alias devenu mort, une fonction peut-être orpheline, et une sécurité (le journal) qui dépend d'un réglage indirect (`cookieSecure`).

## Constats
1. **[important]** grille 9 (traductions), `v2/application/client/commun.js:45` — La nouvelle clé `t('suggestions.auteurInconnu')` (le « Quelqu'un » de l'audit) n'est accompagnée d'aucune modification de `v2/i18n/` dans ce diff : ni `fr.json` ni `en.json`. Le test de complétude des catalogues (règle 31) devrait échouer, et le test de pile `v2/contrats/pile/pannes.test.js:186` ne peut passer que si la clé existe déjà — ce que le diff ne montre pas. Proposer d'ajouter la clé aux deux catalogues (ou de montrer le diff des catalogues si oublié).
2. **[mineur]** grille 4 (simplicité), `v2/extensions/limites-du-suivi/index.js:89` — `const nonSansRepeter = non` : l'ancienne distinction entre « dire toujours » et « dire au plus une fois par seconde » a disparu ; l'alias ne sert plus à rien. Proposer de supprimer `nonSansRepeter` et de n'appeler que `non`.
3. **[question]** grille 4 (simplicité), `v2/domaine/miseEnPageLignes.js:116` — `margeBasPourLignesEnBriques` reste exportée par son module mais n'est plus réexportée par `v2/domaine/index.js:78`. Si plus rien ne l'importe (la reprise des modèles du 30/11 ?), c'est du code mort ; sinon, c'est correct. À vérifier avant de trancher.
4. **[question]** grille 5 (sécurité), `v2/application/serveur/index.js:757` — `journalComplet: !CONF.cookieSecure` : la protection « jamais de lien de connexion au journal » dépend d'un réglage (`V2_COOKIE_SECURE`) qui n'est pas celui-là. Une production mal configurée sans cookie sûr recommencerait à écrire les liens au journal. Proposer un réglage explicite (ou `journalComplet: false` par défaut hors `V2_DEV`).
5. **[mineur]** grille 6 (correction), `v2/extensions/limites-du-suivi/index.js:85` — Le délai d'une seconde est par code, pas par geste : deux actions distinctes de la même personne en moins d'une seconde (deux clics sur « gras » en mode Corriger) n'affichent qu'un message. C'est probablement acceptable, mais c'est un changement de comportement au-delà de la touche maintenue ; à confirmer à l'usage.
6. **[mineur]** grille 6 (correction), `v2/adaptateurs/postgres/comptes-jetons.js:22` — `retirerJeton` ne valide pas son entrée (type, longueur) comme le fait `consommerJeton` juste en dessous ; un appel interne avec une valeur inattendue partirait en empreinte sans garde. Faible risque (appel interne), mais la symétrie coûterait une ligne.

## Points de grille sans remarque
1 (couches), 2 (API publique), 3 (redondance), 7 (tests, hors constat 1), 8 (exports), 10 (licences).

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides

## Réponse de Claude

1. **Faux.** La clé existe depuis le volet des corrections : `v2/i18n/fr.json:159` (« Quelqu'un ») et `v2/i18n/en.json:159` (« Someone ») ; le diff ne la montre pas parce qu'il ne la crée pas. Le contrat des catalogues et le test de pile passent.
2. **Juste, corrigé.** L'alias `nonSansRepeter` est retiré, `filterTransaction` appelle `non`.
3. **Faux.** La fonction sert dans `v2/domaine/miseEnPage.js:199` et `v2/domaine/migrationModeles.js:404` ; seul son réexport n'avait pas de lecteur (constat de knip), d'où son retrait.
4. **Juste, corrigé.** Le journal complet suit maintenant `V2_DEV` (`journalComplet: CONF.dev`), le réglage qui ouvre déjà les routes de développement, et le message de démarrage « aucun courrier ne partira » est dit hors développement. Une production sans cookie sûr n'écrit donc plus de lien.
5. **Voulu.** Le message dit une raison, pas un geste : le même refus répété dans la seconde n'apprend rien de plus, et le geste reste refusé à chaque fois (test unitaire : une autre raison se dit aussitôt). À revoir si l'usage montre un manque.
6. **Juste, corrigé.** Même garde que `consommerJeton` (chaîne non vide, 100 signes au plus).

## Arbitrage de Sylvain

(À compléter.)
