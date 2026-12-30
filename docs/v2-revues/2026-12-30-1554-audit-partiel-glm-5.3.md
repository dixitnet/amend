# Audit partiel avant fusion (2026-12-30)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 816404 signes envoyés, 3476 reçus (et 22452 de réflexion) ; réflexion `low` ; 84 s ; arrêt : stop
- Diff audité : `v2/` de `a75e931` à `9c227d7` (27 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot « résumé du matin » est bien placé dans les couches (domaine pur, adaptateur Postgres, application, design, i18n) et les règles y sont vérifiées par des tests aux trois niveaux. La mécanique d'envoi unique (verrou optimiste en base) et le jeton d'arrêt signé sont corrects. Les constats portent surtout sur des points de bord : langue du courrier codée en dur, requêtes en nombre, absence de test du comportement client des visites, et une option de paramètre inutilisée. Rien de bloquant, deux questions à trancher.

## Constats
1. **[question]** grille 9 (traductions), `v2/application/serveur/resume.js:53` — le traducteur est créé avec `'fr'` en dur, alors que les catalogues anglais du résumé sont écrits (`v2/i18n/en.json:215-224`). L'ADR 0010 (point 5) prévoyait le français « jusqu'à ce que la langue de la personne soit enregistrée (étape 6b) » ; si cette étape est close et la préférence enregistrée, une personne anglophone recevra un résumé en français. À vérifier : la langue de la personne est-elle disponible côté serveur ? Si oui, la lire ; sinon, le constat se ferme par l'ADR.
2. **[mineur]** grille 4 (simplicité), `v2/adaptateurs/blocknote/serveur.js:326` — le paramètre `racine = 'doc'` de `nombreDeCorrections` n'est utilisé par aucun appelant (`resume.js:62` l'appelle sans lui) : une option « au cas où ». Proposer de le retirer et de fixer `'doc'` dans la fonction.
3. **[mineur]** grille 6 (correction), `v2/application/serveur/resume.js:116` — `comptes.rolesDe(id, p.id)` est appelé dans la boucle pour chaque personne et chaque document (N+1 requêtes), et `lecteursDuResume` (`v2/adaptateurs/postgres/comptes-resume.js:27`) ramène déjà tous les lecteurs possibles. À l'échelle d'une instance active, cela fait beaucoup d'allers-retours ; proposer de faire remonter le rôle par la requête ou de regrouper.
4. **[mineur]** grille 6 (correction), `v2/adaptateurs/postgres/index.js:126` — `nouveaux` exclut les fils résolus au moment de la requête : un commentaire reçu puis un fil résolu avant 8 h n'est jamais annoncé, même à qui ne l'a pas lu. Si c'est voulu (un fil résolu est traité), le dire dans le domaine ou le test ; sinon annoncer les commentaires créés dans la fenêtre, résolution ou non.
5. **[mineur]** grille 7 (tests), `v2/application/client/Document.jsx:42-52` — le comportement client du relevé de visite (appel à l'ouverture, à `visibilitychange`, au démontage, `keepalive`) n'est couvert par aucun test de pile ; `tests/services/resume.test.js:112` ne teste que l'appel direct à l'API. Un parcours Playwright qui ouvre un document, le quitte et vérifie l'effet sur le résumé ferait la chaîne complète.
6. **[mineur]** grille 6 (correction), `v2/application/client/Document.jsx:47` — `noter` est appelé à chaque `visibilitychange`, y compris au retour sur l'onglet (visible), et l'API `/visite` n'a aucune limitation de débit : chaque changement d'onglet écrit en base (`comptes-resume.js:12`). Idempotent et sans fuite, mais proposer de ne noter qu'à l'ouverture, au masquage et au démontage, ou d'espacer les appels.
7. **[question]** grille 1/ADR 0008, `v2/design/composants/EcranSimple.jsx:83` — « Supprimer mon compte » est un bouton `boutonDanger` (rouge, ADR : « l'action d'une confirmation qui détruit ») alors qu'il ne fait que naviguer vers l'écran de confirmation, sans détruire. Est-ce un emploi du réglage voulu, ou le bouton secondaire conviendrait-il ?

## Points de grille sans remarque
2, 3, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : **citation invalide** (resume.js:62)
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides
- 7 : citations valides

## Réponse de Claude

- 1 : *faux* : la langue de la personne n'est pas enregistrée ; tous les courriers sont en français (`comptes.js`), l'ADR 0010 le prévoit.
- 2 : *juste*, corrigé : le paramètre est retiré.
- 3 : *hors sujet* à cette échelle : une lecture par personne et par document commenté, une fois par jour ; le rôle effectif reste calculé à un seul endroit.
- 4 : *voulu* : un fil résolu est traité (choix 4 de Sylvain, « commentaires encore ouverts ») ; le test de service le vérifie.
- 5 : *juste*, corrigé : le parcours de `contrats/pile/comptes.test.js` vérifie que la page note la visite.
- 6 : *faux* : la note au retour sur l'onglet compte aussi (la personne voit le document) ; une écriture d'une ligne par changement d'onglet.
- 7 : *juste*, corrigé : bouton secondaire ; le rouge reste au bouton qui supprime.

## Arbitrage de Sylvain

(À compléter.)
