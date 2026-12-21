# Audit partiel avant fusion (2026-12-21)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 723073 signes envoyés, 3137 reçus (et 7859 de réflexion) ; réflexion `low` ; 28 s ; arrêt : stop
- Diff audité : `v2/` de `f8e4ff1` à `e1740d1` (17 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitré par Sylvain le 21/12/2026.

## Avis de l'auditeur

## Synthèse
Ce diff corrige une vraie faille de droits (renvoi d'invitation « propriétaire » par un éditeur), ajoute les pages légales au site public avec leurs textes au catalogue, étend la veille à la copie Markdown des documents, et règle un défaut d'accessibilité au format S. L'ensemble est couvert par des tests (partage, veille, axe-core, contrat du site). Peu de défauts : un couplage de catalogue dans le pied du site, une assertion de contrat fragile sur le source du serveur, et deux points à éclaircir (intervalle de `maj.sh`, publication de passages « [À relire] »).

## Constats
1. **[mineur]** Grille 4 (simplicité) / 9 (traductions), `v2/exploitation/site/construire.mjs:64` — `pied(c)` lit `c.accueil.pied` pour toutes les pages, y compris les pages légales : le pied des mentions et de la confidentialité dépend d'une clé du catalogue de l'accueil. Si l'accueil est retraduit ou restructuré, les pages légales changent de pied sans que rien ne l'annonce. Proposer de déplacer `pied` dans `commun` (comme `mentions`, `confidentialite`).

2. **[mineur]** Grille 7 (tests), `v2/contrats/statiques/site.test.js:31-33` — le contrat vérifie que le serveur renvoie aux pages légales en filtrant le source de `application/serveur/index.js` par expression régulière (`assert.match(serveur, /'https:\/\/www\.amend\.ink\/mentions-legales\.html'/)`). C'est un couplage à la mise en forme du code (guillemets, concaténation) : un refactoring anodin du serveur cassera le test sans que le comportement change. Proposer d'exporter les deux adresses comme constantes du serveur et de comparer les valeurs, pas le texte.

3. **[question]** Grille 6 (correction), `v2/exploitation/prod/veiller.sh:3` — le commentaire passe de « toutes les 3 minutes » à « toutes les 5 minutes » pour `deploy/auto/maj.sh`, mais aucun élément du diff ne change la cadence réelle (timer systemd ou script). Vérifier que l'intervalle effectif a bien été modifié, sinon corriger le commentaire.

4. **[question]** Grille 9 (traductions), `v2/i18n/site/fr.json:193` et `:276` — les pages légales partent en production avec des passages visibles « [À relire] » (hébergement de Margo, propriété des contenus, Scaleway/Anthropic, corbeille). Le mécanisme existe déjà pour l'aide et sert précisément à signaler à Sylvain ce qu'il doit relire ; mais contrairement à l'aide, ces pages sont des textes juridiques déjà annoncés comme publiés. Confirmer que la publication avec les marqueurs est voulue.

5. **[mineur]** Grille 6 (correction), `v2/application/serveur/comptes-acces.js:150` — la correction est juste et testée, mais le contrôle de droit du renvoi arrive avant le plafond (`horsPlafond`, ligne 152) : c'est le bon ordre (pas de courrier consommé pour une requête refusée), en revanche le renvoi refusé ne compte pas non plus dans le plafond, ce qui permet à un éditeur de sonder les rôles d'invitations en attente sans limite de débit. Vérifier si ce sondage a une valeur ; sinon, rien à faire.

## Points de grille sans remarque
1 (couches), 2 (API publique), 3 (redondance amont), 5 (sécurité et droits, hors constat 5), 8 (exports/NFC), 10 (licences).

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. **Juste, gravité très faible ; corrigé.** Le pied, commun à toutes les pages, passe de `accueil.pied` à `commun.pied` (`i18n/site/fr.json`, `exploitation/site/construire.mjs:64`) ; les pages produites ne changent pas d'un signe.
2. **Faux (voulu).** Le contrat doit casser si l'adresse par défaut des pages légales change dans le serveur (`application/serveur/index.js:69-70`) sans que le site suive : c'est ce qu'il garde. `CONF` n'est pas exporté, et l'exporter pour un test élargirait l'API du serveur ; un changement de guillemets ferait échouer le test sur une ligne qu'il nomme, sans ambiguïté.
3. **Faux.** La cadence a bien changé, hors de `v2/` : `deploy/auto/amend-maj.timer` (`OnUnitInactiveSec=5min`), fusionné en `db740f5` et posé sur le VPS le 21/12/2026 (`systemctl list-timers` : prochain passage dans 4 min 54 s).
4. **Question pour Sylvain, déjà posée.** Ces pages ne sont pas en ligne : le site de la v2 n'est servi qu'à la bascule (`exploitation/prod/Caddyfile.site`, non branché). Les marques « [À relire] » sont là pour que Sylvain relise ces quatre passages ; elles sont à retirer du catalogue quand il les aura validés, avant le branchement (à noter dans le lot de bascule).
5. **Faux.** Il n'y a rien à sonder : qui peut inviter lit déjà toutes les invitations en attente, rôle compris, par `GET /api/documents/:doc/acces` (`application/serveur/comptes-acces.js:77`). Un refus ne révèle donc rien de plus.

## Arbitrage de Sylvain

21/12/2026 : « on passe » (rien de plus à faire).
