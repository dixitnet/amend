# Audit partiel avant fusion (2026-12-09)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 634322 signes envoyés, 3159 reçus (et 5591 de réflexion) ; réflexion `low` ; 78 s ; arrêt : stop
- Diff audité : `v2/` de `992bb7f` à `f280324` (4 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce diff ajoute le clic dans le blanc autour de l'éditeur (curseur à la ligne la plus proche), rend le titre du bandeau cliquable sur toute sa zone, et factorise `curseurAuPoint`. L'ADR 0008 et la feuille `coquille.css` sont correctement mis à jour avec la clé de réglage. Les points à revoir portent surtout sur le couplage de l'adaptateur BlockNote à la structure DOM de l'application (`closest('main')`), la robustesse du sélecteur d'exclusion (`[role]` très large), et un test qui ne vérifie qu'imparfaitement ce qu'il annonce.

## Constats
1. **[important]** Grille 1 (couches) — `v2/adaptateurs/blocknote/index.jsx:1165` : l'adaptateur BlockNote interroge la mise en page de l'application (`racine?.closest('main')`) et installe un écouteur sur un élément qui n'appartient pas à l'éditeur. L'adaptateur connaît ainsi la structure des écrans de l'application, ce que le graphe des dépendances (adaptateur → fondation + domaine, jamais l'application) ne décrit pas, et qui cassera si l'éditeur n'est plus dans un `main`. Proposer que l'application passe la zone (élément ou fonction de rappel) à l'adaptateur, ou que la logique du clic dans le blanc vive dans `application/client/`.
2. **[mineur]** Grille 2 (API publique) — `v2/adaptateurs/blocknote/index.jsx:1172` : le sélecteur s'appuie sur la classe CSS `.bn-container` de BlockNote, qui n'est pas une API publique documentée ; une montée de version peut la renommer silencieusement. Vérifier si BlockNote expose un moyen public de reconnaître son conteneur, sinon noter la dépendance dans le contrat de l'adaptateur.
3. **[mineur]** Grille 6 (correction) — `v2/adaptateurs/blocknote/index.jsx:1172` : `[role]` dans le sélecteur d'exclusion est très large : tout conteneur portant un rôle ARIA (région, bannière, `role="presentation"`) au-dessus de la zone blanche neutralise la fonction entière sans erreur visible. Restreindre aux rôles réellement interactifs (`button`, `link`, `textbox`, `menu`, etc.) ou vérifier l'absence de tel conteneur dans la coquille.
4. **[mineur]** Grille 6 (correction) — `v2/adaptateurs/blocknote/index.jsx:1163-1184` : si `editeur.domElement` est encore `null` au premier passage, l'effet se termine sans écouteur et ne se relancera jamais (la propriété n'est pas réactive). Confirmer que `domElement` est toujours posé avant le rendu, sinon brancher l'effet sur l'élément rendu.
5. **[mineur]** Grille 7 (tests) — `v2/contrats/pile/editeur.test.js:792-802` : le test annonce « le curseur va à la ligne la plus proche », mais sur un document vide il n'y a qu'une ligne : la première partie ne distingue pas « curseur placé au clic » de « curseur resté où il était ». Ajouter un document à plusieurs paragraphes et cliquer sous le milieu pour vérifier que la frappe arrive dans le paragraphe le plus proche.
6. **[question]** Grille 6 — `v2/adaptateurs/blocknote/index.jsx:1178` : `e.preventDefault()` sur tout `mousedown` dans le blanc empêche aussi la sélection de texte à la souris dans les marges et sous le texte ; est-ce voulu (comportement d'un traitement de texte) ou un effet de bord à documenter ?

## Points de grille sans remarque
3, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides

## Réponse de Claude

1. *Juste*, corrigé. L'adaptateur ne cherche plus `main` : la coquille (design) rend la zone centrale par un rappel de référence (`zoneTexte`), l'application la passe à l'éditeur (`zoneDeClic`), comme l'élément de la liste des fils. Au format S, aucune zone n'est passée.
2. *Juste*, corrigé. Plus de classe de BlockNote : ce qui appartient à l'éditeur est son élément et le parent où BlockNote place ses menus (`editeur.domElement.parentElement`, c'est par défaut l'élément de ses portails, voir `usePortalElement`).
3. *Juste*, corrigé : seuls les rôles interactifs (bouton, lien, menu, élément de menu, fenêtre, onglet, champ, case, bascule) gardent leur clic.
4. *Juste en partie*. `domElement` se lit au rendu, et l'effet en dépend ; la zone, état de l'application, fait rendre l'éditeur quand elle arrive : l'effet se relance alors. Le test de la pile le vérifie (clic dans un document qui vient de s'ouvrir).
5. *Juste*, corrigé : le test a deux paragraphes ; un clic à côté de la feuille à hauteur du premier y met la frappe, un clic tout en bas la met dans le dernier.
6. *Voulu*, écrit dans le commentaire : comme dans un traitement de texte, un clic dans ce blanc place le curseur et ne commence pas de sélection.

## Arbitrage de Sylvain

(À compléter.)
