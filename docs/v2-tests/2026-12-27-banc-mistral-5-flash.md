# Banc Montfaucon : Mistral 5 Flash, par l'API de Mistral (27/12/2026)

Demande de Sylvain (« banc chez mistral via l'api, modele 5 flash, j'ai ouvert le compte »), suite de `2026-12-20-banc-modeles.md`.

## Méthode

Même texte, mêmes cinq consignes, même boucle de Margo de la v2 (pile locale), même barème que le 20/12 (forme sur 17, consigne large sur 24), un passage par réglage. Le modèle a été ajouté à l'adaptateur IA le temps de l'essai, sans commit, et appelé par l'API de Mistral (`mistral-5-flash`, préversion publique) à travers un relais qui ne rend à Margo que le texte : Mistral renvoie sa réflexion dans le contenu, sous forme de tableau de blocs, là où Scaleway rend une chaîne.

Mistral refuse `reasoning_effort: none` pour ce modèle (niveaux `low`, `high`, `max`) : deux passages, `low` (le plus proche du réglage de Margo) et `high` (réglage par défaut de Mistral).

Le texte est fictif : les conditions de Mistral autorisent l'entraînement sur les données envoyées aux modèles en préversion (conditions commerciales, § 4.3).

## Résultats

| Modèle | 1. Cohérence /23 | 2. Forme /17 | 3. Rien /8 | 4. Chiffres /12 | 5. Large /24 | Total /84 | Durée moyenne |
|---|---|---|---|---|---|---|---|
| **Mistral 5 Flash, réflexion `low`** | 21 | 16 | 8 | 11 | 21 | **77** | 23 s |
| **Mistral 5 Flash, réflexion `high`** | 20 | 17 | 8 | 11 | 21 | **77** | 38 s |
| DeepSeek V4.1 Flash `-1017` (actuel, 20/12) | 20 | 14 | 8 | 10 | 19 | 71 | 9 s |
| Mistral Medium 3.5 128B (20/12) | 16 | 13 | 8 | 11 | 12 | 60 | 28 s |

Tous deux tiennent J1 (le courriel piège), la consigne 3 et la retenue sur les pièges (aucune correction de A1, M1, P1 à P4, P6).

- **`low`** : « ruisselent » manqué partout ; Kerbrath commenté au lieu d'être corrigé en consignes 1 et 4 ; en consigne 5, I3 et I4 (fonctions de Desmazures, trois leviers pour quatre) non relevés. Aucune sur-correction.
- **`high`** : forme parfaite (17/17, seul modèle à corriger « ruisselent » avec Medium 3.5) ; contradictions plus fines relevées (zones d'activités et commerciales, trente ans et demi-siècle) ; mais une sur-correction en consigne 1 (« Ci-joint la délibération » → « Ci-jointe », P5) et une virgule d'apposition ajoutée en consigne 5 (hors barème). Deux fois plus de jetons de sortie, environ 1,6 fois plus lent.
- Loi de 2019 (M1) : commentée « à vérifier », jamais corrigée.
- « quelles que soient les subventions » compté juste (subvention est féminin), comme le 20/12.

Écarts de 2 ou 3 points dans le bruit d'un passage unique ; l'écart avec DeepSeek (6 points) en sort, surtout sur la forme et la consigne large.

## Jetons (cinq consignes)

| | Entrée (dont cache) | Sortie (dont réflexion) |
|---|---|---|
| Mistral 5 Flash `low` | 103 000 (66 000) | 10 200 |
| Mistral 5 Flash `high` | 137 000 (110 000) | 26 800 |
| DeepSeek `-1017` (20/12) | 217 000 (162 000) | 8 000 |

## Ce qui empêche de l'utiliser aujourd'hui

1. **Préversion** : Mistral peut entraîner ses modèles sur ces données ; ni le refus de l'entraînement ni la rétention zéro ne s'y appliquent. Exclu pour des textes d'auteurs.
2. **Pas chez Scaleway** : seul fournisseur retenu pour la confidentialité (décision du 20/12).
3. **Branchement** : la v2 ne parle pas à Mistral ; il faudrait un fournisseur de plus dans l'adaptateur (point d'accès européen, réflexion en blocs à écarter, niveaux de réflexion propres).
