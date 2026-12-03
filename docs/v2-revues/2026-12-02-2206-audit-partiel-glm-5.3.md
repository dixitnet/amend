# Audit partiel avant fusion (2026-12-02)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 565987 signes envoyés, 3117 reçus (et 7759 de réflexion) ; réflexion `low` ; 18 s ; arrêt : stop
- Diff audité : `v2/` de `774f59a` à `53454d9` (12 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff ouvre l'inscription (entrée libre, décision de Sylvain du 02/12/2026) : la fonction de domaine `peutRecevoirLienDeConnexion` est remplacée par un comptage d'inscriptions par origine, en mémoire côté serveur, avec seuils repris de la v1. Le placement est bon (seuils et décision dans le domaine, comptage dans l'application), les catalogues fr/en et le site sont mis à jour de façon cohérente, et les tests unitaires et de service couvrent le nouveau comportement. Trois points retiennent l'attention : une fuite d'information sur l'existence d'un compte via le code 429, la confiance en `X-Forwarded-For` qui repose sur des affirmations hors diff, et la fragilité du test de services vis-à-vis du quota global.

## Constats
1. **[important]** Grille 5 (sécurité), `v2/application/serveur/comptes-connexion.js:80` — L'ancien code garantissait explicitement « on ne révèle pas qui a un compte » (ligne retirée) ; le nouveau le révèle partiellement : depuis une origine ayant épuisé son quota, une adresse connue obtient 200 (`comptes-connexion.js:82` court-circuite le compteur) alors qu'une adresse inconnue obtient 429 `trop-d-inscriptions` (`comptes-connexion.js:85`). Un sondeur peut donc tester l'existence de comptes une fois son origine saturée. Proposer de compter toutes les demandes (connues ou non) dans le quota, ou de rendre la même réponse 429 dans les deux cas.
2. **[question]** Grille 5 (sécurité), `v2/application/serveur/comptes-connexion.js:29` — `origineDe` fait confiance au premier maillon de `X-Forwarded-For`, ce qui n'est sûr que si Caddy écrase bien cet en-tête et si le serveur n'écoute que sur 127.0.0.1 : deux affirmations du commentaire (`comptes-connexion.js:22-23`) qui ne se vérifient pas dans ce diff. Si l'une est fausse, un client peut usurper n'importe quelle origine et contourner la limite par origine (le total de 100 resterait). À vérifier dans la configuration Caddy et l'écoute du serveur ; si c'est confirmé, le constat tombe.
3. **[mineur]** Grille 7 (tests), `v2/tests/services/partage.test.js:114` — Le test du quota par origine dépend du quota **total** (100/heure) partagé par toute la suite dans le même processus : le test précédent (`partage.test.js:105-112`) et tout test futur qui demande des liens à des adresses nouvelles consomment le même total, sans réinitialisation possible du compteur (il vit dans `creerConnexion`). À 100 demandes cumulées, ce test échouera pour une raison qui n'est pas la sienne. Proposer de rendre le compteur injectable/réinitialisable pour les essais, ou de documenter la dépendance.
4. **[mineur]** Grille 6 (correction), `v2/application/serveur/comptes-connexion.js:51` — La demande est comptée (`essayer` renvoie `true` et enregistre) avant l'appel à `envoyerLien` (`comptes-connexion.js:87`) : un échec d'envoi du courrier consomme quand même le quota d'inscription de l'origine. Impact faible (l'adresse peut réessayer, le quota est par heure), mais l'ordre inverse (compter après envoi réussi) serait plus juste. À trancher ou à laisser avec une note.

## Points de grille sans remarque
1, 2, 3, 4, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : **citation invalide** (partage.test.js:105)
- 4 : citations valides

## Réponse de Claude

1. *Juste*, corrigé. Une origine qui a atteint sa limite est désormais refusée (429 \`trop-de-demandes\`) pour toute adresse, connue ou non : la réponse ne dit plus qui a un compte. Une adresse connue n'entame toujours pas la limite (on ne bloque pas une personne qui a un compte derrière une adresse partagée), et la limite totale ne retient que les adresses nouvelles : quelqu'un qui l'atteindrait n'empêcherait pas les personnes qui ont un compte d'entrer. Ce seul cas (limite totale atteinte) laisse voir une différence ; c'est voulu, la disponibilité passe avant. Test : même 429 pour une adresse connue depuis une origine saturée.
2. *Faux*, vérifié. Le serveur n'écoute que 127.0.0.1 (\`application/serveur/index.js\`, \`serveur.listen(CONF.port, '127.0.0.1', …)\`) ; \`exploitation/prod/Caddyfile.v2\` fait \`reverse_proxy localhost:4300\` sans \`trusted_proxies\` : Caddy (2.5 et après) ignore alors le X-Forwarded-For reçu d'un client et le remplace par l'adresse réelle. Même lecture que la v1 (\`server/http.js\`, \`origineDe\`), en production depuis octobre.
3. *Faux*. Les requêtes des essais sans X-Forwarded-For ne sont pas comptées (\`origineDe\` rend \`null\` pour une requête locale sans l'en-tête) : seules les demandes du test de la limite, avec un en-tête, entrent dans le total (douze au plus). La citation était d'ailleurs invalide.
4. *Assumé*. Un échec d'envoi rend une erreur 500 et compte une demande : l'effet est d'une demande sur cinq dans l'heure, pour une panne du service de courrier ; compter après l'envoi laisserait passer des demandes simultanées au-delà de la limite.

## Arbitrage de Sylvain

(À compléter.)
