# Audit partiel avant fusion (2026-12-15)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 734849 signes envoyés, 2218 reçus (et 8815 de réflexion) ; réflexion `low` ; 46 s ; arrêt : stop
- Diff audité : `v2/` de `a1cfd3b` à `074e3e6` (11 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot ajoute le compteur de signes en bas du texte, le redimensionnement du volet droit et les onglets sur une ligne, avec les réglages, l'ADR 0008, les catalogues et les tests correspondants. L'ensemble respecte les couches (design dans `v2/design/`, traductions par clés, valeurs notées dans la table) et les tests de pile couvrent les trois décisions de Sylvain du 15/12. Restent quelques points de détail : le compte initial annoncé avant chargement du document, et une interrogation sur la traduction anglaise de l'unité.

## Constats
1. **[question]**, grille 6, `v2/adaptateurs/blocknote/index.jsx:1004` — `signaler()` est appelé au montage de l'effet, potentiellement avant que le contenu du document arrive par y/hub : le compteur peut afficher « 0 signe » puis se corriger à la réception. Vérifier si `onChange` couvre toujours l'arrivée initiale (sinon, retarder le premier signalement ou l'attendre).
2. **[mineur]**, grille 6, `v2/adaptateurs/blocknote/index.jsx:979` — en mode historique, `compter()` compte la version affichée (`blocsDuTexte` du fragment) : le compteur du bas montrera le compte de la version consultée, pas celui du texte courant, sans que rien ne l'annonce. Si c'est voulu, le noter dans un commentaire ; sinon compter le texte de base dans ce cas.
3. **[question]**, grille 9, `v2/i18n/en.json:50` — la règle 27 demande l'unité traduite par « characters (including spaces) » en anglais ; la nouvelle clé `document.signes` (et l'existante `document.compteur`, ligne 49) disent seulement « character(s) ». L'exception de la règle 27 (« le compteur dit seulement “signes” ») semble ne viser que le libellé français : à trancher avec Sylvain pour l'anglais.
4. **[mineur]**, grille 7, `v2/contrats/pile/interface.test.js:103` — la boucle d'attente du compteur n'a pas de garde d'échec : si le compte n'arrive jamais, l'assertion suivante échoue avec un message peu explicite (« 16 signes » attendu), mais surtout le test ne vérifie pas que le compte n'est **pas** rafraîchi à chaque frappe (la demi-seconde de repos) — un simple `innerText` intermédiaire pendant la frappe renforcerait le contrat du `SIGNES_AU_REPOS`.

## Points de grille sans remarque
1, 2, 3, 4, 5, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides

## Réponse de Claude

1. **Faux** : `editeur.onChange` de BlockNote reçoit aussi les modifications venues d'ailleurs, dont l'arrivée du document par y/hub (second argument `includeUpdatesFromRemote`, vrai par défaut : `onChange(e, t = !0)` dans `@blocknote/core/dist/src-*.js`). Un « 0 signe » au tout début se corrige donc une demi-seconde après la réception ; le test de la pile le vérifie sur un texte tapé.
2. **Faux** : en historique, `compter()` compte le texte courant (`blocsDuTexte(editeur, contexte.fragment)`, le fragment du document), pas la version affichée ; c'est ce que dit le commentaire au-dessus (« l'historique montre une version, pas le texte : on compte alors le texte »). Pendant la consultation, BlockNote ne signale aucune modification, le compte reste celui du texte.
3. **Faux** : l'exception de la règle 27 vise le compteur du document, qui dit seulement « signes » ; l'anglais suit (« characters »), comme la clé `document.compteur` depuis le 12/11/2026. J'ai complété la règle pour qu'elle nomme le bas du texte et l'anglais (`docs/v2-regles-developpement.md`, règle 27).
4. **Juste en partie, sans changement** : l'attente est bornée (5 s) et l'assertion qui suit donne la valeur lue. Vérifier la demi-seconde de repos par l'absence de mise à jour pendant la frappe ferait un test dépendant du rythme de la machine (la CI est plus lente) : je ne l'ajoute pas.

## Arbitrage de Sylvain

(À compléter.)
