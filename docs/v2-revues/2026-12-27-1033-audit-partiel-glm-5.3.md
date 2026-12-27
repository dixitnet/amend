# Audit partiel avant fusion (2026-12-27)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 716910 signes envoyés, 2100 reçus (et 4961 de réflexion) ; réflexion `low` ; 11 s ; arrêt : stop
- Diff audité : `v2/` de `621d5d4` à `2becf7f` (8 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot ajoute Mistral 5 Flash comme troisième fournisseur de Margo, en factorisant proprement Scaleway et Mistral dans une seule fonction « API compatible OpenAI ». Le respect des couches, des traductions et la couverture de tests sont bons ; aucune dépendance nouvelle. Deux points à éclaircir : la robustesse de l'écriture de la clé dans `v2.env` (caractères non filtrés selon la façon dont le fichier est lu) et la configuration du test de serveur pour Mistral.

## Constats
1. **[question]** Sécurité et droits — `v2/exploitation/prod/cle-mistral.sh:15` : la clé est écrite sans guillemets et le filtre `simple` (défini dans `lire-env.sh`, non fourni dans le diff) rejette espace, `#`, guillemet et `\`, mais apparemment pas `$`, un accent grave ou `;`. Si `v2.env` est seulement lu par systemd (`EnvironmentFile`), c'est sans risque ; s'il est `source`-é par un script shell, une clé contenant `$` ou un accent grave serait développée, voire exécutée. Vérifier ce que fait `simple` et comment `v2.env` est consommé ; au besoin étendre le filtre ou quoter systématiquement.
2. **[question]** Tests — `v2/tests/services/serveur.test.js:706` : le test du back-office affirme `['mistral-5-flash', true]`, ce qui suppose que la configuration de test fournit `cleMistral` (ou un service `ia` factice qui le dit). Le diff ne montre pas cette mise en place ; si elle manque, le test échouera, si elle existe ailleurs, tout va bien. À vérifier à l'exécution.
3. **[mineur]** Correction — `v2/adaptateurs/ia/index.js:247` : `texteDu` garde les blocs `text` et écarte les blocs `thinking`, mais le message assistant renvoyé à Mistral au tour suivant ne contient que le texte (`v2/tests/unitaires/ia.test.js:269` le vérifie). C'est le comportement voulu par le banc du 27/12/2026 ; si Mistral exigeait le renvoi de ses blocs de réflexion en multi-tours (comme Anthropic), cela se verrait en conversation longue. Rien à changer tant que le banc l'a validé sur plusieurs tours.

## Points de grille sans remarque
1, 2, 3, 4, 5 (hors question 1), 6 (hors question 3), 7 (hors question 2), 8, 9, 10.

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides

## Réponse de Claude

1. *Faux* : `v2.env` n'est jamais exécuté par bash. systemd le lit (`EnvironmentFile`), et les scripts n'en lisent que des valeurs par `valeur_de` (`grep` et `cut`, `lire-env.sh`, audit du 21/12/2026). Un `$` ou un accent grave y reste donc du texte. Le filtre est celui de `margo.sh` et `courrier.sh` pour les autres clés.
2. *Faux* : le test donne au serveur une IA factice dont `disponible` rend vrai pour tout modèle sauf Fable (`ia = { disponible: (m) => m !== 'claude-fable-5-2', … }`, juste au-dessus) ; la suite passe (709 réussis).
3. Vérifié : l'essai réel du 27/12 (vraie boucle de Margo, adaptateur sans relais, consigne « Cohérence ») a duré plusieurs tours d'outils, avec 9 corrections et 10 commentaires, sans erreur ; le banc complet aussi. Mistral n'exige pas qu'on lui renvoie sa réflexion.

## Arbitrage de Sylvain

(À compléter.)
