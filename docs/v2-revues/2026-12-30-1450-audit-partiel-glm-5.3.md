# Audit partiel avant fusion (2026-12-30)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 757542 signes envoyés, 3451 reçus (et 8272 de réflexion) ; réflexion `low` ; 26 s ; arrêt : stop
- Diff audité : `v2/` de `eb27d72` à `8b6246f` (8 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Lot cohérent, bien placé dans la couche application, avec des tests de pile qui couvrent chacun des nouveaux comportements. Le principal écart est l'assemblage de deux messages de catalogue pour la fenêtre d'avertissement d'import Word, contraire à la règle 26. Quelques points de logique à vérifier (compteur « 0 correction en attente », enregistrement répété de `surEtat`, avertissement silencieux quand `importerFichier` est appelé sans option) restent en question ou en mineur.

## Constats
1. **[important]** Grille 9 (traductions, règle 26), `v2/application/client/voletDocuments.jsx:199-204` : le texte de la fenêtre d'avertissement est assemblé par morceaux — `t('documents.importSuivi', …)` et `t('documents.importCommentaires', …)` filtrés puis joints par `' '`. La règle 26 interdit les phrases assemblées ; chaque combinaison (suivi seul, commentaires seuls, les deux) devrait être une clé propre du catalogue, avec ses pluriels.
2. **[question]** Grille 6, `v2/application/client/Edition.jsx:350` et `v2/application/client/useExport.jsx:14-16` : le commentaire dit « 0 : il y en a, sans qu'on sache combien », mais la valeur passée est `nombreSuggestions + suggestions.horsListe` ; si `enAttente` est vrai avec liste vide et `horsListe` à 0, la fenêtre afficherait « 0 corrections en attente ne sont pas prises en compte », message faux ou déroutant. Vérifier ce cas et, le cas échéant, distinguer l'inconnu du zéro.
3. **[question]** Grille 6, `v2/application/client/useRecherche.jsx:34` : `outil.surEtat(setEtat)` est appelé à chaque ouverture sans retrait visible à la fermeture (`fermer`, ligne 43-47, n'appelle que `outil()?.fermer()`). Si `surEtat` ajoute un observateur plutôt que de le remplacer, les ouvertures successives empilent les observateurs et l'état peut continuer d'être écrit après fermeture. À vérifier dans l'adaptateur ; si c'est un remplacement, fermer la question.
4. **[mineur]** Grille 6, `v2/application/client/importer.js:77` : l'avertissement des pertes n'est calculé que si `accepterLesPertes` est fourni ; tout autre appel d'`importerFichier` (présent ou futur) importera un Word relu sans rien dire, silencieusement. Si le sélecteur du volet est le seul appelant, le préciser dans le JSDoc ou rendre l'option obligatoire pour le format `word`.
5. **[mineur]** Grille 6, `v2/application/client/importer.js:31` et `:73` : le fichier Word est lu et parsé deux fois (`blocsDuFichier` puis `suiviDuWord` sur un second `arrayBuffer()`). Pour un fichier proche de la limite d'import, c'est un double coût ; envisager de passer le buffer déjà lu.
6. **[mineur]** Grille 7, `v2/contrats/pile/recherche.test.js` : le cas « Ctrl + F pendant que l'historique est ouvert » (`possible` faux, fermeture automatique ligne 49-54 de `useRecherche.jsx`) et « Ctrl + F dans une fenêtre de dialogue » (ligne 60) ne sont pas couverts, alors que ce sont des branches du nouveau code. Un test court suffirait.
7. **[mineur]** Grille 6, `v2/application/client/Edition.jsx:152-164` : `traitee.current` n'est vidé que par l'effet sur `empreinteListe` ; si le geste échoue sans changer la liste, la marque reste et un changement de liste indépendant dans les 5 secondes (arrivée d'une suggestion d'un autre auteur) sera pris pour une « suite » et déplacera la carte active. Tolérance assumée dans le commentaire, mais l'écart mérite d'être noté ou borné plus finement.

## Points de grille sans remarque
1, 2, 3, 5, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : **sans citation** (écarté d'office)
- 7 : citations valides

## Réponse de Claude

1. *Faux* : ce ne sont pas des morceaux de phrase, mais deux phrases entières, chacune dans sa clé avec ses pluriels, mises à la suite. La règle 26 vise les phrases assemblées.
2. *Faux* : le cas zéro a son texte (`=0` : « Des corrections en attente ne sont pas prises en compte »).
3. *Faux* : `surEtat` remplace le rappel, il n'en ajoute pas (`extensions/recherche/index.js`).
4. *Faux* en l'état : `voletDocuments.jsx` est le seul appelant ; l'option est décrite dans le JSDoc.
5. *Juste*, laissé : la lecture en double d'un fichier local, une seule fois par import, ne se voit pas ; sobriété.
6. *Juste* en partie, laissé : l'historique et les fenêtres ne font qu'écarter le raccourci ; le parcours principal est couvert.
7. *Juste*, laissé : le délai de 5 secondes borne déjà le cas, et l'effet se limite à montrer une carte voisine.

## Arbitrage de Sylvain

(À compléter.)
