# Audit partiel avant fusion (2026-11-28)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 537981 signes envoyés, 3151 reçus (et 5147 de réflexion) ; réflexion `low` ; 12 s ; arrêt : stop
- Diff audité : `v2/` de `b6ac86d` à `b99b53a` (6 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le diff adapte la page d'essai du clavier au nouveau comportement demandé par Sylvain (barre dans le bandeau seulement pendant l'écriture) : la mécanique de focus est retravaillée, les catalogues fr et en sont mis à jour ensemble, et le test suit le nouveau parcours. L'ensemble est cohérent avec les décisions du 28/11/2026. Les constats portent surtout sur la gestion du focus (minuteries non nettoyées, double écoute) et une attente à durée fixe dans le test.

## Constats
1. **[important]** Grille 6 (fuite de ressource / cas limite), `v2/adaptateurs/blocknote/essaiClavier.jsx:141` — Le gestionnaire `perdu` planifie un `setTimeout(…, 0)` qui n'est jamais annulé : au démontage du composant (changement de page, fin d'essai), la minuterie peut encore tirer et appeler `surEcriture(false)` sur un composant démonté. Proposer de garder l'identifiant des minuteries et de les effacer dans la fonction de nettoyage du `useEffect` (ligne 150-154).
2. **[mineur]** Grille 6 (redondance d'exécution), `v2/adaptateurs/blocknote/essaiClavier.jsx:147` et `v2/adaptateurs/blocknote/essaiClavier.jsx:149` — `perdu` est branché à la fois sur le `blur` de l'éditeur et sur le `focusout` du document : quand l'éditeur perd le focus, les deux se déclenchent et deux minuteries vérifient la même chose. Sans effet visible (le second appel est un no-op ou redit `false`), mais c'est un double appel inutile qui compliquera le débogage. Proposer de ne garder que l'écouteur `focusout` sur `document` (il couvre le cas de l'éditeur par bouillonnement), ou d'annuler la minuterie précédente.
3. **[mineur]** Grille 7 (test fragile), `v2/contrats/pile/essai-clavier.test.js:104` — `await page.waitForTimeout(100)` followed by an assertion d'absence de l'attribut `data-amend-defile` : une attente à durée fixe rend le test aléatoire sur une machine lente (l'attribut pourrait ne pas être encore retiré, ou l'inverse). Proposer d'attendre un état déterministe (par exemple `waitFor` sur l'absence, avec le retrait du défilement déjà déclenché par le retour de molette à la ligne 103).
4. **[question]** Grille 6 (comportement voulu ?), `v2/application/client/EssaiClavier.jsx:59` et `v2/application/client/EssaiClavier.jsx:75` — Avec `position === 'bandeau'`, l'`EditeurDEssaiClavier` reçoit `dansLeBandeau` vrai même hors écriture : ni la barre flottante ni la barre du bandeau n'existent alors, y compris sur une sélection de texte à la souris (la mise en forme serait inaccessible hors clavier). Est-ce le comportement voulu (« seulement pendant qu'on écrit ») ou un oubli du cas « sélection sans écriture » ? À poser à Sylvain ou à vérifier sur l'iPhone.
5. **[mineur]** Grille 4 (lisibilité), `v2/adaptateurs/blocknote/essaiClavier.jsx:92` — L'opérateur virgule dans le `onClick` (`(editeur.domElement?.blur(), document.activeElement?.blur?.())`) est compact mais peu lisible, et le second `blur` vise « l'élément actif » quel qu'il soit. Un petit corps de fonction avec deux instructions commenterait l'intention (fermer le clavier, puis rendre le focus du bouton). Sans changement de comportement.

## Points de grille sans remarque
2, 3, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. **Juste, corrigé.** La minuterie est gardée, remplacée à chaque appel et effacée au démontage.
2. **Juste, corrigé.** Un seul écouteur de perte de focus, sur la page (`focusout`) : il couvre le texte et les boutons de la barre.
3. **Juste, corrigé.** Plus d'attente à durée fixe : le test attend la disparition de l'attribut, puis la fin du défilement de retour.
4. **Voulu.** C'est la demande de Sylvain (« uniquement quand le clavier est ouvert »). Sélectionner du texte lui donne le focus : la page passe en écriture et la barre vient dans le bandeau, à la souris comme au doigt (le test de pile le vérifie par un double clic). Il n'y a donc pas de sélection sans barre.
5. **Juste, corrigé.** Deux instructions commentées à la place de l'opérateur virgule.

## Arbitrage de Sylvain

(À compléter.)
