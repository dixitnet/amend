# Audit partiel avant fusion (2026-12-14)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 683228 signes envoyés, 3042 reçus (et 7328 de réflexion) ; réflexion `low` ; 62 s ; arrêt : stop
- Diff audité : `v2/` de `640b41b` à `34e92b3` (8 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot déplace la ligne des alertes au-dessus de la coquille (AppShell en mode `static`), l'étend au format S et aligne l'alerte hors ligne sur la règle du picto (plus de condition « déjà connecté »). Les réglages nouveaux sont inscrits dans `reglages.js`, les feuilles portent leurs clés et l'ADR 0008 est mise à jour : la forme est conforme. Deux points de documentation de l'ADR sont incohérents, et le changement de comportement « jamais connecté » contredit le point ouvert n° 3 tel qu'écrit ; une question sur la hauteur mesurée au format S et sur un éventuel code mort.
## Constats
1. **[important]** Grille 1/6 (décision enregistrée) — `v2/application/client/Edition.jsx:743`, `v2/adr/0008-design.md:208`. Le code supprime la condition « seulement après avoir été connecté une fois » (l'ancien commentaire la présentait comme un choix, et le point ouvert n° 3 de l'ADR 0008 dit encore « dès que la connexion est perdue **après avoir été établie** ») : l'alerte paraît maintenant dès l'ouverture sans connexion. Le test cite Sylvain pour la disposition du 14/12/2026, mais pas explicitement pour ce changement de sémantique. Proposer de faire confirmer le comportement « jamais connecté → alerte » par Sylvain et de réécrire le point ouvert n° 3 en conséquence.
2. **[mineur]** Grille 11 (documentation) — `v2/adr/0008-design.md:208`. La colonne « Décision » du réglage `css.coquille.alertes` cite « l'ascenseur de l'éditeur doit être le long de celui-ci » (12/11/2026), recopiée de `css.coquille.defilement` : ce n'est pas la décision qui fonde la ligne des alertes (14/12/2026, indiquée dans la colonne valeur). Corriger la référence.
3. **[mineur]** Grille 11 (documentation) — `v2/adr/0008-design.md:168`. Le réglage `alerteHorsLigne.radius` (décision du 14/12/2026 selon la colonne valeur) porte « Idem » comme décision, renvoyant au 09/11/2026 (variante et couleur). Remplacer par la référence du 14/12/2026.
4. **[question]** Grille 6 (cas limite) — `v2/design/composants/PageEditionS.jsx:120`, `v2/design/composants/PageEditionS.jsx:92`. Au format S, la hauteur du cadre est mesurée à l'exécution et ne change qu'à l'ouverture/fermeture du clavier (commentaire lignes 92-95) ; la ligne d'alerte, qui apparaît et disparaît dynamiquement à l'intérieur du cadre, n'est pas comptée dans cette mesure. Vérifier que son apparition en cours d'édition ne fait pas sortir le bandeau ou le bas de la zone hors de l'écran (le test `telephone.test.js:245` la vérifie au chargement, pas pendant l'écriture).
5. **[question]** Grille 4 (code mort) — `v2/application/client/Edition.jsx:249`. Le message `montrerMessage(t('interface.enPanne'))` au format S est retiré (remplacé par la ligne d'alertes, cohérent). Vérifier que `montrerMessage` est encore utilisé ailleurs dans ce composant, sinon le retirer, ainsi que la clé `interface.enPanne` si elle ne sert plus que là (elle sert encore à la ligne 742, donc la clé reste ; seul l'appel éventuellement mort est à vérifier).
## Points de grille sans remarque
2, 3, 5, 7, 8, 9, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. **Juste pour l'ADR, corrigé ; la décision existe.** Sylvain l'a demandée le 14/12/2026 (« on a parfois le picto hors ligne, mais pas le bandeau. Vérifier les critères »), et a validé « une seule règle pour le picto et le bandeau » (point 1 de la proposition, « Développer 1 et 2 ») ; notée au journal des décisions. Le point ouvert n° 3 de l'ADR est réécrit en conséquence.
2. **Juste, corrigé** : la décision de `css.coquille.alertes` est celle du 14/12/2026.
3. **Juste, corrigé** : `alerteHorsLigne.radius` porte la décision du 14/12/2026.
4. **Faux.** Au format S, le cadre a la hauteur de la zone visible et range ses enfants en colonne (`telephone.css`, `css.telephone.cadre`) : la ligne des alertes prend sa place au-dessus du bandeau et c'est la zone du texte (`main`, `flex: 1; min-height: 0`) qui rétrécit ; ni le bandeau ni le bas du cadre ne sortent de l'écran. Le test `telephone.test.js` la fait paraître et disparaître sur une page déjà ouverte (serveur muet après rechargement), pas seulement au chargement.
5. **Faux.** `montrerMessage` sert encore dans `Edition.jsx` (lignes 115 et 218, entre autres) ; `interface.enPanne` sert à la ligne des alertes.

## Arbitrage de Sylvain

(À compléter.)
