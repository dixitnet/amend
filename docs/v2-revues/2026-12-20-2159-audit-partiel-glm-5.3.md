# Audit partiel avant fusion (2026-12-20)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 661691 signes envoyés, 1595 reçus (et 1567 de réflexion) ; réflexion `low` ; 7 s ; arrêt : stop
- Diff audité : `v2/` de `6059d81` à `5dbb2d0` (1 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Diff très court : suppression du bloc de renvoi de l'ancienne adresse `v2.amend.ink` dans le Caddyfile de production, avec mise à jour du commentaire d'en-tête. Rien d'inquiétant sur les couches, l'API, la sécurité ou les traductions. Deux points de vigilance : la cohérence avec la date de retrait prévue et l'exécution effective du script d'exploitation cité.

## Constats
1. **[question]** Grille 6 (correction) / 11 (documentation), `v2/exploitation/prod/Caddyfile.v2:8` — L'ancien bloc prévoyait le renvoi « jusqu'au 31/12/2026 » ; il est retiré au 20/12/2026, plus tôt, sur décision de Sylvain notée dans le commentaire. Les courriers déjà envoyés (liens magiques, invitations) pointant vers `v2.amend.ink` cesseront de fonctionner immédiatement. Si les liens magiques ont une durée de vie courte, l'impact est nul ; sinon, des liens encore valides cassent. À confirmer avec Claude/Sylvain que c'est accepté.
2. **[question]** Grille 6, `v2/exploitation/prod/Caddyfile.v2:3` — Le commentaire d'exploitation (ligne 3) décrit toujours la procédure manuelle (`sudo caddy validate && systemctl reload`), mais l'ancien bloc renvoyait vers `adresse.sh --retirer-ancienne` pour effectuer le retrait. Le diff ne modifie que le fichier de référence du dépôt ; rien n'indique que le retrait a bien été appliqué sur la machine (exécution de `adresse.sh` ou édition manuelle du `/etc/caddy/Caddyfile` en place). Vérifier que le dépôt et la production concordent, et que `adresse.sh` ne garde pas une option devenue sans objet.

## Points de grille sans remarque
1, 2, 3, 4, 5, 7, 8, 9, 10.

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides

## Réponse de Claude

1. *Juste, accepté par Sylvain* (« Retirer dès maintenant », choix proposé avec cet effet écrit : « les anciens liens et favoris cessent de marcher »). Les liens de connexion valent quinze minutes : aucun n'est touché. Les liens d'invitation et de partage envoyés avant le 21/11, à l'ancienne adresse, ne mènent plus nulle part ; la personne entre par app.amend.ink avec la même adresse, et retrouve ses accès.
2. *Juste en partie* : le dépôt seul change dans ce lot ; le VPS change par `sudo bash /opt/amend/app/v2/exploitation/prod/adresse.sh --retirer-ancienne`, commande donnée à Sylvain (le déploiement automatique tourne sous `amend`, sans droit sur Caddy), puis vérifiée par Claude depuis son environnement (`v2.amend.ink` ne renvoie plus). La ligne 3 décrit la façon générale d'appliquer ces blocs, toujours valable. L'option `--retirer-ancienne` reste : elle est idempotente (« déjà plus dans Caddy ») et supprime aussi les copies `.avant-adresse`, qui gardent d'anciens réglages.

## Arbitrage de Sylvain

(À compléter.)
