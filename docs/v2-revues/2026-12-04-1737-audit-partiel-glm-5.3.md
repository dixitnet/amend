# Audit partiel avant fusion (2026-12-04)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 563096 signes envoyés, 2484 reçus (et 2575 de réflexion) ; réflexion `low` ; 12 s ; arrêt : stop
- Diff audité : `v2/` de `1954dd7` à `77210db` (2 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce diff touche deux fichiers d'exploitation : les scénarios de campagne de suivi des modifications (adaptés à la décision du 04/12/2026 : refus de la frappe contre une suggestion en attente) et la documentation de sauvegarde (le NAS ne tire plus la sauvegarde). Aucun problème de couches, d'API publique, de sécurité ou de licence. Les constats portent sur la robustesse des scénarios : lecture du message de refus sans attente (condition de course possible) et couplage à la formulation exacte du catalogue.

## Constats
1. **[question]** Grille 6 (condition de course), `v2/exploitation/campagne/scenarios-suivi.mjs:194` (et `:83`, `:117`) : le comptage du message de refus (`P.getByText(...).count()`) est fait immédiatement après `P.keyboard.type(...)`, sans `attendre` avant la lecture (l'`attendre(2000)` vient après, ligne 195). Si le message apparaît de façon asynchrone (notification, rendu React), `refus` peut valoir 0 et faire échouer le scénario alors que le comportement est correct. Proposer un court `attendre` (ou une attente de présence) avant le comptage, aux trois emplacements.
2. **[mineur]** Grille 7 (test fragile), `v2/exploitation/campagne/scenarios-suivi.mjs:23` : la constante `REFUS_CONTRE_SUGGESTION` duplique en dur une partie de la phrase du catalogue (`suggestions.contreSuggestion`). L'exception d'ADR 0010 couvre le français en dur dans les scripts d'exploitation, mais si la phrase du catalogue est reformulée, le scénario échouera sans que le comportement ait changé. Proposer de référencer la clé (ou d'extraire la chaîne du catalogue) plutôt que de copier la formulation.
3. **[mineur]** Grille 7, `v2/exploitation/campagne/scenarios-suivi.mjs:199` : le critère `ok` exige `lignes[0].includes('Proposé.')`, une autre chaîne d'interface copiée en dur dans le scénario ; même fragilité que le constat 2 si le libellé du panneau change. À signaler, sans bloquer.
4. **[question]** Grille 6, `v2/exploitation/campagne/scenarios-suivi.mjs:96` et `:130` : dans les deux scénarios B2, `refus` n'est compté que pour `i % 2 === 1` (lettres b et d, tapées sans suivi). C'est cohérent avec le commentaire, mais si l'ordre des bascules change un jour, le comptage silencieux ne suivra pas ; un commentaire liant explicitement `i % 2 === 1` aux lettres sans suivi éviterait une dérive. Rien d'incorrect aujourd'hui.

## Points de grille sans remarque
1, 2, 3, 4, 5, 8, 9 (l'exception d'ADR 0010 couvre le français des scripts d'exploitation), 10.

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

1. **Juste, corrigé.** Le message est maintenant attendu (1,5 s au plus) avant d'être compté, aux trois endroits (`refusDit`). Rejoué : les six scénarios B2 passent 3 fois sur 3.
2. **Voulu.** Même usage que le scénario C3 (`scenarios-correcteurs.mjs`, « ne peut pas franchir la fin d'un paragraphe ») : la recette lit ce qu'une personne lit à l'écran. Une reformulation du catalogue ferait échouer le scénario, ce qui se corrige en une ligne et se voit au premier passage.
3. **Faux.** « Proposé. » n'est pas un libellé de l'interface : c'est le texte que le scénario tape lui-même, deux lignes plus haut.
4. **Juste, corrigé.** Un commentaire relie les tours impairs aux lettres tapées sans suivi.

## Arbitrage de Sylvain

(À compléter.)
