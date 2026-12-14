# Audit partiel avant fusion (2026-12-14)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 700895 signes envoyés, 2965 reçus (et 13664 de réflexion) ; réflexion `low` ; 62 s ; arrêt : stop
- Diff audité : `v2/` de `f5b794a` à `12fc862` (19 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot « ligne des alertes et annonce du rechargement » est globalement bien placé : registre dans l'application, rendu dans le design, réglages dans `reglages.js` et l'ADR 0008, textes ICU avec pluriel dans les deux catalogues, tests unitaires et de pile. Les constats portent sur des cas limites du mécanisme de rechargement (versions successives, bouton qui disparaît en attente, dépendances d'effet) et sur une question de contrat sur `syncStatus`. Rien de bloquant.
## Constats
1. **[mineur]** Grille 6 — `v2/application/client/rechargement.js:42` (et `:69-95`). Si une version B est annoncée mais son rechargement retenu par une garde, puis qu'une version C apparaît, `prevenuPour` laisse la boucle de B tourner : ses relances `annoncer` (même clé « mise-a-jour ») écrasent l'annonce de C, et c'est B (plus ancienne) qui finit par recharger. Proposer de remplacer la boucle en cours quand `prevenir` est rappelé (annuler la précédente, ou ignorer les rechargements d'une version dépassée).
2. **[question]** Grille 6 — `v2/application/client/rechargement.js:86` et `v2/application/client/main.jsx:21`. Une fois la page retenue, l'alerte « info » avec son bouton « Recharger maintenant » est remplacée par l'alerte « en attente » **sans action** : la personne ne peut plus forcer le rechargement (par exemple pour récupérer un correctif important), elle ne peut plus que copier son texte et recharger à la main. Est-ce voulu par Sylvain, ou faut-il garder le bouton dans l'alerte d'attente ?
3. **[mineur]** Grille 6 — `v2/application/client/Edition.jsx:758`. L'effet qui annonce l'état du document dépend de `[etatDocument]` mais lit `t` : si la langue d'interface peut changer sans recharger l'écran, l'alerte garde le texte de l'ancienne langue jusqu'au prochain changement d'état. Ajouter `t` aux dépendances (l'effet est idempotent) ou noter que la langue ne change qu'au rechargement.
4. **[question]** Grille 2 / 7 — `v2/adaptateurs/yjs/index.js:159`. `toutEstEnregistre` lit `x.syncStatus.status === 'green'` : ce membre est-il l'API publique documentée de `@y/websocket`, et « green » garantit-il que les mises à jour locales **envoyées** ont été **acquittées** par le serveur (et pas seulement qu'une synchronisation a eu lieu) ? Le test de pile couvre le parcours, mais un contrat sur ce point protégerait la montée de version de `@y/websocket`. À vérifier dans sa documentation et, si besoin, à ajouter aux contrats.
5. **[mineur]** Grille 6 — `v2/application/client/rechargement.js:34`. `prevenuPour` n'est jamais remis à zéro : si le déploiement est annulé (la page servie revient au client actuel) après une annonce bloquée en attente, l'alerte « une nouvelle version est en ligne » reste affichée indéfiniment alors que la version servie est redevenue l'actuelle. Cas rare (retour arrière de déploiement) ; le noter ou comparer aussi `servi` au client actuel au moment de la relance.
## Points de grille sans remarque
1, 3, 5, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. **Juste, corrigé.** `annoncerRechargement` rend une fonction d'abandon ; `main.jsx` abandonne l'annonce en cours quand une version plus récente est détectée (plus de relance, plus de rechargement pour la version dépassée). Test unitaire ajouté (« annonce abandonnée »).
2. **Voulu (décision du lot).** Proposition 4 validée par Sylvain : pas de rechargement tant que des modifications ne sont pas enregistrées. Un bouton qui forcerait le rechargement à ce moment ferait perdre ce qui n'est pas encore parti ; l'alerte d'attente n'en a donc pas. Le rechargement à la main reste possible, et la panne d'enregistrement a sa propre alerte en urgence.
3. **Faux.** `t` est créé une fois, au chargement du module (`application/client/commun.js`, `export const t = creerTraducteur(…)`) : la langue de l'interface ne change pas sans recharger la page. Ce n'est pas une dépendance qui varie.
4. **Juste en partie, contrat ajouté.** `syncStatus` est déjà lu par `surEnregistrement`, et épinglé par `tests/unitaires/yjs-enregistrement.test.js`. Dans le code de `@y/websocket` (4.0.0-rc.5), `status` vaut `green` seulement si la connexion est établie, la première synchronisation reçue et `unconfirmedUpdates` vide : les mises à jour locales ont été acquittées. Le test épingle maintenant aussi `toutEstEnregistre` (« seulement quand le texte et les suggestions sont verts »), avec la note à relire à chaque montée de version.
5. **Noté, sans conséquence.** Après un retour arrière du déploiement, l'annonce reste jusqu'au rechargement, qui charge alors la version servie, c'est-à-dire l'actuelle : rien n'est perdu, la page se recharge une fois de trop. Cas rare ; pas de code en plus.

## Arbitrage de Sylvain

(À compléter.)
