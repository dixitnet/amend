# Audit partiel avant fusion (2026-12-02)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 590817 signes envoyés, 3324 reçus (et 7412 de réflexion) ; réflexion `low` ; 20 s ; arrêt : stop
- Diff audité : `v2/` de `6b560d3` à `53a4309` (17 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot ajoute le document de bienvenue (copie d'un document modèle à la création d'un compte, comme Docs) et les pages légales sur l'écran de connexion. Le découpage en couches est respecté (domaine pur, design de présentation, routes serveur), les traductions sont complètes dans les deux catalogues et les tests couvrent l'essentiel, y compris les refus. Trois points à regarder : une fuite de titre entre administrateurs, une possible double copie en cas de connexions simultanées, et le traitement de la chaîne vide pour les adresses légales.

## Constats
1. **[mineur]** — Grille 5 (fuite entre documents) — `v2/application/serveur/index.js:360`. `GET /api/admin/bienvenue` renvoie l'identifiant et le titre du document réglé sans vérifier que l'administrateur qui interroge peut le lire (le `PUT` le vérifie, ligne 375). Un administrateur peut ainsi voir le titre d'un document privé d'un autre administrateur. Proposer d'appliquer la même vérification `roleSur`/`capacites` au `GET`, ou de ne renvoyer que ce que l'admin courant peut lire.
2. **[mineur]** — Grille 6 (condition de course) — `v2/application/serveur/comptes-connexion.js:70-73`. La nouveauté du compte est testée par `personneParCourriel` puis `personneOuNouvelle` en deux lectures : deux liens consommés en parallèle pour la même adresse peuvent tous deux voir `nouvelle === true` et donner deux documents de bienvenue. Proposer de faire rendre par `personneOuNouvelle` l'information « créé ou existant » (une seule écriture atomique), ou d'accepter le risque par écrit.
3. **[question]** — Grille 6 — `v2/application/serveur/index.js:70-71`. Le commentaire dit « une variable vide retire le lien », mais `??` laisse passer la chaîne vide (`'' ?? défaut` vaut `''`) ; tout dépend alors d'`adresseAide('')`. Si `adresseAide` refuse la chaîne vide (comme le test de `javascript:` le suggère), c'est bon ; sinon le lien disparaît mais le commentaire est trompeur. À vérifier et, si besoin, remplacer par `||` ou un test explicite de la chaîne vide.
4. **[question]** — Grille 6 — `v2/design/composants/PageAdministration.jsx:49`. `ChampTexte` utilise `useRef` sans que le diff ajoute son import ; il est probablement déjà importé pour `ChampNombre`, mais je ne peux le vérifier dans le diff fourni. À confirmer (sinon erreur à l'exécution).
5. **[mineur]** — Grille 7 — `v2/tests/services/serveur.test.js:657-658`. Le test couvre le document introuvable et le document non lisible, mais pas le document à la corbeille (`doc.supprimeLe`), qui suit pourtant la même branche de refus (`index.js:375`). Proposer un cas avec un document mis à la corbeille.
6. **[mineur]** — Grille 6 — `v2/application/serveur/comptes.js:219-222`. Si le document modèle est mis à la corbeille après le réglage, chaque nouveau compte déclenche une erreur au journal (`bienvenue-introuvable`) sans que le réglage soit nettoyé ni signalé au back-office (le `GET` affiche « aucun »). Acceptable si assumé ; sinon, nettoyer le réglage ou l'indiquer dans la fiche d'administration.

## Points de grille sans remarque
1 (couches : respectées), 2 (API publique), 3 (redondance avec l'amont : reprise du montage de Docs, écart justifié), 4 (simplicité), 8 (exports), 9 (traductions : clés complètes, pluriels, paramètres nommés), 10 (licences : aucune dépendance nouvelle).

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : **citation invalide** (index.js:375)
- 6 : citations valides

## Réponse de Claude

1. *Juste*, corrigé. \`GET /api/admin/bienvenue\` ne rend le titre qu'à un administrateur qui peut lire le document ; les autres voient qu'un document est choisi (son identifiant), sans titre. Test ajouté (deuxième administrateur).
2. *Juste*, corrigé. \`personneOuNouvelle\` rend \`nouvelle\`, connue par la même écriture (\`returning …, (xmax = 0)\`, vrai pour une ligne insérée, faux pour une ligne reprise par le conflit) ; la lecture préalable par \`personneParCourriel\` est retirée. Deux liens consommés ensemble ne donnent plus qu'un document de bienvenue. Test du dépôt : \`[true, false]\` pour deux appels successifs.
3. *Faux*. \`adresseAide('')\` rend \`null\` (\`domaine/administration.js\`, \`if (!texte) return null\`) : une variable vide retire bien le lien, et c'est voulu que \`??\` laisse passer la chaîne vide (avec \`||\`, une variable vide rendrait l'adresse par défaut, et on ne pourrait plus retirer le lien). Le commentaire est juste.
4. *Faux*. \`useRef\` est importé en tête de \`PageAdministration.jsx\` (\`import { useRef, useState } from 'react'\`).
5. *Juste*, corrigé. Cas ajouté : document mis à la corbeille, refusé au \`PUT\` (404) et plus montré au \`GET\`.
6. *Assumé*. Un modèle mis à la corbeille après le réglage : le back-office affiche « aucun » (le \`GET\` ne le montre plus), chaque nouveau compte laisse \`bienvenue-introuvable\` au journal, visible dans la rubrique « Le service ». Restaurer le document rétablit le réglage sans rien refaire ; l'effacer pour de bon ne laisse qu'un réglage inerte. Pas de nettoyage automatique (il empêcherait la restauration).

## Arbitrage de Sylvain

(À compléter.)
