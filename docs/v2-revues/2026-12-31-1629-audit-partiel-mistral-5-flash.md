# Audit partiel avant fusion (2026-12-31)

- Auditeur : Mistral, modèle `mistral-5-flash` ; consommation : 470757 signes envoyés, 3402 reçus (et 88848 de réflexion) ; réflexion `low` ; 177 s ; arrêt : stop
- Diff audité : `v2/` de `0ccc3a1` à `1f97ea1` (17 fichiers)
- Statut : avis reçu ; réponse de Claude à écrire ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Les nouveaux tests couvrent utilement les coupures et les décisions Yjs, mais l’aperçu n’a pas suivi le passage aux plages multiples.  
Le compteur conserve un cas de divergence et le lint élargit trop Yjs dans l’adaptateur BlockNote.  
Le banc aléatoire doit resserrer son oracle final ; la détection de coupure et le lockfile restent à confirmer.

## Constats
A1. **[important] Couches (1)** — `v2/eslint.config.js:184`, `v2/eslint.config.js:186`, `v2/tests/unitaires/frontieres.test.js:258`  
Le commentaire réserve le document et la connexion Yjs à `adaptateurs/yjs`, mais `permises` autorise désormais toute la famille `y` dans tout l’adaptateur BlockNote ; le test ne refuse plus `@y/y` dans un fichier quelconque de ce dossier. Rétablir une autorisation limitée à l’afficheur et aux fichiers qui l’utilisent, avec des refus explicites pour le document et la connexion.

A2. **[important] Correction (6), tests (7)** — `v2/adaptateurs/blocknote/index.jsx:724`, `v2/adaptateurs/blocknote/index.jsx:726`, `v2/adaptateurs/blocknote/suggestions.js:270`  
L’aperçu de décision utilise toujours l’unique `plage` globale, alors que la décision utilise désormais plusieurs `plages` pour un paragraphe coupé ; pendant les cinq secondes d’« Annuler », l’extension ne peut donc pas montrer le même résultat que celui qui sera appliqué. Lui transmettre `f.plages ?? [f.plage]` et vérifier le rendu pendant le délai, pas seulement le texte final.

A3. **[mineur] Correction (6)** — `v2/adaptateurs/blocknote/suggestions.js:492`, `v2/adaptateurs/blocknote/suggestions.js:518`  
La recherche arrière continue après un segment d’insertion et retourne `true` sur une suppression plus ancienne : un remplacement en fin de bloc (suppression puis insertion) est donc pris pour une fin supprimée, et le compteur réunit à tort les blocs neufs suivants. S’arrêter au dernier segment attribué et couvrir ce cas dans les tests du compteur.

A4. **[mineur] Tests (7)** — `v2/tests/unitaires/decisions-au-hasard.test.js:185`, `v2/tests/unitaires/decisions-au-hasard.test.js:204`, `v2/tests/unitaires/decisions-au-hasard.test.js:206`  
`supprimes` contient tout mot effacé ou remplacé pendant la frappe, puis le contrôle final excuse sa disparition même si la correction a été refusée ; il ne vérifie donc pas entièrement « rien ne se perd ». N’exonérer que les suppressions effectivement acceptées, ou déduire le texte final attendu des décisions journalisées.

A5. **[question] Correction (6)** — `v2/extensions/limites-du-suivi/index.js:119`, `v2/extensions/limites-du-suivi/index.js:127`, `v2/extensions/limites-du-suivi/index.js:129`  
La condition `openStart === openEnd` ne prouve pas qu’il s’agit d’Entrée : si un collage ou un dépôt produit une slice aussi ouverte, toutes les suppressions proposées du paragraphe résultat seront effacées. Faire un test de collage/dépôt et, s’il confirme le cas, identifier explicitement la coupure et limiter le nettoyage au texte recopié.

A6. **[question] Correction (6), règle 4.1** — `v2/package.json:12`, `v2/package.json:16`  
Les cinq paquets BlockNote passent à 0.57.1 sans fichier de verrouillage modifié dans le diff ; si le lock commité requis est bien sous `v2/`, l’installation reproductible est désynchronisée. Joindre le lock à jour et rejouer `npm ci` ainsi que les contrats avec le patch 0.57.1.

## Points de grille sans remarque
2, 3, 4, 5, 8, 9, 10

## Citations vérifiées par le script

- A1 : citations valides
- A2 : citations valides
- A3 : citations valides
- A4 : citations valides
- A5 : citations valides
- A6 : citations valides

## Réponse de Claude

- **A1, en partie juste, corrigé.** L'élargissement est voulu (Sylvain, « Non 6 ok » : l'éditeur, une seule fondation), mais rien ne réservait plus la connexion : `@y/websocket` est maintenant refusé partout hors de l'adaptateur Yjs, avec son essai.
- **A2, faux.** L'aperçu montre la plage globale, qui va de la fin supprimée au dernier bloc neuf ; `coupure` n'accepte entre les deux que des blocs proposés, et un texte non proposé n'est jamais décoré. Le résultat montré est celui de la décision.
- **A3, faux.** La liste réunit aussi un remplacement en fin de paragraphe avec les blocs neufs qui suivent (`coupure` : la ligne supprime du texte et finit le paragraphe) ; c'est le cas d'une coupure suivie d'une frappe au-dessus. Le compteur donne donc le même nombre que la liste.
- **A4, juste, corrigé.** Un mot n'est plus excusé que si une décision **acceptée** le retirait ; il doit alors avoir disparu. 1 300 tirages passent avec cette règle.
- **A5, garde ajoutée.** Rien n'est retiré si la transaction n'a pas créé de paragraphe (essai avec un collage ouvert des deux côtés). Un collage de plusieurs paragraphes déplace bien la fin du texte : le retrait y est voulu.
- **A6, faux.** `v2/package-lock.json` est dans le commit `1632c63` ; le script de l'audit l'écarte du dossier. La CI installe par `npm ci`.

## Arbitrage de Sylvain

(À compléter.)
