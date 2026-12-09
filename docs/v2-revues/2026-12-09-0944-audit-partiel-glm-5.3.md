# Audit partiel avant fusion (2026-12-09)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 615324 signes envoyés, 2429 reçus (et 6168 de réflexion) ; réflexion `low` ; 35 s ; arrêt : stop
- Diff audité : `v2/` de `5ff8b94` à `31eaeef` (5 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le déplacement de l'historique dans le volet droit est cohérent avec les couches (l'adaptateur BlockNote rend la liste de BlockNote, le design ne fait que fournir l'élément hôte) et l'essentiel est couvert par un test de pile étendu. Les constats portent sur le format S (le menu « Historique » y produit un effet invisible mais ouvre le volet en coulisse), la fragilité de deux sélecteurs du test, et un léger risque d'état résiduel. Rien de bloquant pour la fusion.

## Constats
1. **[important]** Grille 6 (correction, cas limite) — `v2/application/client/Edition.jsx:374`, `v2/application/client/Edition.jsx:392`. Au format S, l'entrée « Historique » du menu appelle `ouvrirHistorique`, qui appelle `volets.ouvrirDroite()` et met `historique` à vrai, mais `historiqueAffiche` est faux (`!formatS`) et `avecVoletDroit` peut ne rien montrer : le clic ne produit rien de visible tout en changeant l'état (volet « ouvert », historique « ouvert »). Proposer de désactiver ou masquer l'entrée au format S, ou d'y renoncer explicitement.
2. **[mineur]** Grille 6 (condition de course / état résiduel) — `v2/application/client/Edition.jsx:180-190`. Si le volet droit se referme par un autre chemin pendant l'historique (changement de format, règle « un seul volet », navigation), `voletPourHistorique.current` reste vrai et `fermerHistorique` rappellera `fermerDroite` sur un volet déjà fermé ; sans effet de bord visible a priori, mais l'état `historique` peut aussi rester vrai sans cible. Proposer de réinitialiser le drapeau quand `volets.droite` passe à faux.
3. **[mineur]** Grille 7 (test fragile) — `v2/contrats/pile/relecture.test.js:262-266`. `document.querySelector('aside')` prend le premier `aside` du document (le volet gauche peut l'être selon la mise en page) et l'ouverture du volet est déduite de l'absence d'attribut `inert`, détail interne de Mantine. Proposer un sélecteur plus précis (le volet droit) et une détection moins dépendante de l'implémentation.
4. **[question]** Grille 6 — `v2/application/client/Edition.jsx:964`. Quand le volet était déjà ouvert avant l'historique, le bouton du volet ferme l'historique mais laisse le volet ouvert (retour aux onglets) : c'est écrit dans le commentaire comme voulu, mais l'utilisateur qui voulait fermer le volet doit cliquer deux fois. À confirmer avec Sylvain que ce comportement est le bon.

## Points de grille sans remarque
1, 2, 3, 4, 5, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

1. *Faux*. Au format S, la page du téléphone a son propre menu : la liste `actions` où figure « Historique » n'est donnée qu'aux formats L et M (`Edition.jsx`, `actions={{ … elements: actions }}`), et le contrat `telephone.test.js` vérifie qu'il n'y a pas d'historique sur téléphone.
2. *Juste*, corrigé. À l'étroit (format M en portrait), ouvrir le volet gauche ferme le volet droit : l'historique restait ouvert sans se voir. Il se ferme maintenant avec le volet droit, par quelque chemin que ce soit, et le drapeau est remis à zéro.
3. *Faux*. Le volet gauche est un `nav` (`AppShell.Navbar`), le seul `aside` est le volet droit ; `inert` est posé par notre `Coquille` (`inert={!droiteOuvert}`), pas par Mantine. Gardé.
4. *Juste*, tranché sans attendre : le bouton du volet ferme le volet, en un clic, et l'historique avec lui (c'est ce qu'il fait hors historique). Test ajouté.

## Arbitrage de Sylvain

(À compléter.)
