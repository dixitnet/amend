# Audit partiel avant fusion (2026-11-30)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 625731 signes envoyés, 3886 reçus (et 23897 de réflexion) ; réflexion `low` ; 31 s ; arrêt : stop
- Diff audité : `v2/` de `d1bf469` à `82ec9f6` (46 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce diff corrige les constats de l'audit complet du 29/11/2026 (ancre de commentaire dans un tableau, réactions, 503 contre les refus, échappement du site, double décodage, copie profonde des modèles) et ajoute une lecture rapide du compteur. L'ensemble est bien testé et respecte le graphe des couches. Points à éclaircir : la suppression du harnais `invariants.mjs` sans remplacement visible, la parité du nouveau compteur avec les notes de bas de page, et deux détails (JSDoc orphelin, sélecteur ESLint trop large).

## Constats
1. **[question]** Grille 7 (tests) — `v2/exploitation/campagne/invariants.mjs` (fichier supprimé, 283 lignes). Tout le harnais d'invariants de la campagne (critère de sortie de l'étape 5 : « rien de perdu », « tout accepter = geste sans suivi », console sans erreur) est supprimé, sans que le diff montre ce qui reprend cette couverture ni si un script ou un document (`docs/v2-tests/`, `package.json`) le référence encore. Proposer : vérifier les références restantes et dire explicitement, dans le message de fusion ou le plan, par quoi ces invariants sont désormais garantis (scénarios `suivi` ?).
2. **[question]** Grilles 6 et 7 — `v2/tests/unitaires/compteur-document.test.js:11`. Le test de parité entre `textesDuDocument` et `textesDesBlocs` couvre titre, retour à la ligne, lien, liste, tableau et bloc vide, mais pas la note de bas de page, alors que le commentaire de `textesDuDocument` (`v2/adaptateurs/blocknote/export.js:198`) revendique « une note de bas de page pour rien ». Si l'atome de note porte du contenu dans le document ProseMirror, `descendants` descendrait dedans (`return true` sur un nœud non-textblock) et son texte serait compté. Proposer : ajouter un bloc avec note au cas de test.
3. **[mineur]** Grille 4 — `v2/adaptateurs/blocknote/export.js:31`. Le JSDoc « Les blocs du texte de base, lus dans son fragment Yjs » est orphelin : un second JSDoc (ligne 32) s'intercale entre lui et `blocsDuTexte` (ligne 35), qui perd sa documentation. Proposer : déplacer le premier commentaire sous le second.
4. **[mineur]** Grille 6 — `v2/eslint.config.js:161`. Le sélecteur `CallExpression[callee.object.property.name='style']` interdit aussi les *lectures* du style (`el.style.getPropertyValue(…)`, `getComputedStyle(x).style.…`), contrairement au commentaire « Écrire, pas lire » (ligne 151) ; seul le sélecteur d'affectation (ligne 153) distingue. Proposer : assumer l'interdiction totale dans le message et le commentaire, ou restreindre le sélecteur aux appels qui écrivent (`setProperty`, `removeProperty`, `cssText`).
5. **[mineur]** Grille 6 — `v2/exploitation/prod/adresse.sh:129`. Le mode `--retirer-ancienne` supprime désormais les copies `.avant-adresse` mais laisse `$CADDYFILE.avant-retrait` sur le disque, créé juste avant et jamais retiré. Proposer : le supprimer après le succès du rechargement (ou à l'appel suivant), comme les autres copies.
6. **[question]** Grille 6 — `v2/adaptateurs/postgres/comptes-acces.js:32`. `estUuid(personne)` est utilisé mais le diff ne montre pas son import en tête de fichier ; s'il n'est pas déjà importé, le module ne se chargerait pas (les tests le révéleraient, mais je ne peux le vérifier). Proposer : confirmer l'import existant.
7. **[question]** Grille 9 — `v2/application/client/Edition.jsx:431`. La clé `'margo-occupee'` passée à `messageErreur` n'apparaît pas dans les catalogues du diff ; si elle n'existe pas déjà dans `v2/i18n/fr.json`, le message serait vide (le test de complétude des catalogues devrait l'attraper). Proposer : confirmer la clé existante.

## Points de grille sans remarque
1 (couches : rien à signaler, les imports respectent le graphe), 2, 3, 5 (les correctifs de sécurité — 503, échappement, `estUuid`, double décodage — vont dans le bon sens), 8 (NFB `\u00A0` avant « ½ », cohérent entre code et test), 10 (aucune dépendance nouvelle).

## Citations vérifiées par le script

- 1 : **sans citation** (écarté d'office)
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides
- 7 : citations valides

## Réponse de Claude

1. **Hors sujet : décidé.** Sylvain, 29/11/2026 : « D retire » (le script n'était plus joué ; audit complet, Campagne 3). Aucune référence ne reste dans le code, `package.json` ni le workflow (seulement dans des rapports datés de l'étape 5, qui restent tels quels). Ce que vérifiaient ces invariants (rien de perdu, « tout accepter » sans suivi) est couvert par les familles `suivi` et `correcteurs` de la recette, jouées dans les trois navigateurs, et par les tests de pile de la relecture.
2. **Juste, test complété.** Un appel de note est un atome en ligne, sans contenu : `textesDuDocument` ne parcourt que les enfants directs d'un bloc à texte et l'ignore. Le test d'équivalence porte maintenant un paragraphe avec une note (« Une note ici. », la note ne compte pas).
3. **Juste, corrigé.** Le commentaire de `blocsDuTexte` est revenu au-dessus de sa fonction.
4. **Juste, corrigé.** Le sélecteur ne vise plus que `style.setProperty(…)` et `style.removeProperty(…)` ; lire (`getPropertyValue`) est permis, et le test des frontières le vérifie.
5. **Juste, corrigé.** `--retirer-ancienne` supprime aussi `Caddyfile.avant-retrait` une fois Caddy rechargé.
6. **Faux.** `estUuid` est importé en tête du fichier (`v2/adaptateurs/postgres/comptes-acces.js:5`) et sert déjà à `rolesDe` ; le test de service des refus passe (404).
7. **Faux.** La clé existe : `erreurs.margo-occupee` (`v2/i18n/fr.json:116`), en français et en anglais (test de complétude des catalogues).

## Arbitrage de Sylvain

(À compléter.)
