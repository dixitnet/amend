# Audit partiel avant fusion (2026-12-04)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 554274 signes envoyés, 1800 reçus (et 2131 de réflexion) ; réflexion `low` ; 16 s ; arrêt : stop
- Diff audité : `v2/` de `2effa40` à `8fb80ad` (1 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse

Le diff est minuscule : un test en ligne ajoute la vérification d'en-têtes de sécurité sur les réponses de y/hub via Caddy. Le principe (couvrir aussi les réponses du processus de collaboration) est sain et répond à l'audit du 04/12/2026. Deux réserves : le test ne vérifie pas le code de statut de la réponse (une erreur 404/426 porterait peut-être les mêmes en-têtes, et le test passerait sans prouver quoi que ce soit sur les réponses réelles de collaboration), et la liste des en-têtes vérifiés diffère de celle de la page principale sans raison visible.

## Constats

1. **[question]** Grille 7 (test qui ne vérifie pas ce qu'il annonce) — `v2/tests/en-ligne/en-ligne.test.js:68-70`. Le commentaire dit « Les réponses de y/hub aussi », mais la requête est un `fetch` HTTP simple vers un point d'accès WebSocket, sans en-tête `Upgrade` : y/hub répondra vraisemblablement par un statut d'erreur (400/426), et le test ne vérifie ni le statut ni que la réponse vient bien de y/hub plutôt que d'une erreur de routage Caddy qui porterait aussi les en-têtes. Proposer : vérifier le code de statut attendu (le noter, même s'il est une erreur) et, si possible, une vraie poignée de main WebSocket pour un contrat plus proche de l'usage.
2. **[mineur]** Grille 7 (couverture incomplète) — `v2/tests/en-ligne/en-ligne.test.js:69-70` contre `v2/tests/en-ligne/en-ligne.test.js:65`. La page principale vérifie `x-frame-options` et `x-content-type-options` ; la réponse de collaboration n'en vérifie que `x-content-type-options` et `referrer-policy`, sans `x-frame-options` ni CSP. Si Caddy pose ces en-têtes globalement, autant les vérifier partout ; sinon, dire pourquoi dans le test. À confirmer avec la configuration Caddy (hors diff).

## Points de grille sans remarque

1, 2, 3, 4, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides

## Réponse de Claude

1. **Juste, corrigé.** Vérifié en ligne : la route WebSocket sans poignée de main rend un 404 en HTML du serveur de y/hub, peu parlant. Le test interroge maintenant la route des documents de y/hub (`/collaboration/ydoc/v1/…`) sans identité, et vérifie le refus 401 et le type `application/x-lib0any`, propre à y/hub : la réponse vient bien de lui. Une vraie poignée de main WebSocket n'est pas possible depuis l'environnement de Claude (proxy).
2. **Voulu.** Caddy ne pose que ces deux en-têtes, et seulement sur la collaboration ; `X-Frame-Options` et la politique de contenu sont posés par notre serveur sur ses propres réponses. y/hub ne sert ni page ni contenu déposé : le constat de l'audit complet ne portait que sur ces deux en-têtes.

## Arbitrage de Sylvain

(À compléter.)
