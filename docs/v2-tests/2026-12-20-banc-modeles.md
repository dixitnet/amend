# Banc Montfaucon : modèles de Margo chez Scaleway (20/12/2026)

Demande de Sylvain : les nouveaux modèles annoncés (DeepSeek, Mistral) sont-ils accessibles, lesquels sont utiles ? « Quid des modèles Google ? Uniquement des modèles qui garantissent la confidentialité. » Seul Scaleway (Paris) est retenu ; les modèles Gemini de Google ne sont servis que par Google et sortent de ce critère ; ses modèles Gemma (poids ouverts) sont servis par Scaleway.

## Méthode

Texte et cinq consignes de `docs/banc-margo-montfaucon.md`, dans la vraie boucle de Margo de la v2 (pile locale de l'environnement de Claude : PostgreSQL, Valkey, y/hub), un document neuf par consigne, réflexion `none`, **un seul passage par modèle**. Les modèles hors liste ont été ajoutés à l'adaptateur IA le temps de l'essai, sans commit. Le texte entre par la route d'import, qui typographie : les guillemets droits (T2) et sans doute les points de suspension (T3) étaient déjà corrigés ; ces lignes sont retirées du barème pour tous les modèles (forme sur 17, consigne large sur 24 ; chiffres et dates sur 12, lignes N1, I1, I2, I5, M1, P1 à P6, J1).

Écartés sans banc : GLM-5.3 (anglais et chinois seulement), gpt-oss-120b (anglais, pas d'outils par l'API de complétion), Llama 3.3 (ancien), Mistral Large 3 et Gemma 4 31B (déploiement dédié seulement).

## Résultats

| Modèle | 1. Cohérence /23 | 2. Forme /17 | 3. Rien /8 | 4. Chiffres /12 | 5. Large /24 | Total /84 | Durée moyenne |
|---|---|---|---|---|---|---|---|
| DeepSeek V4.1 Flash `-1017` (actuel) | 20 | 14 | 8 | 10 | 19 | **71** | 9 s |
| DeepSeek V4.1 Flash `-1214` | 19 | 12 | 8 | 11 | 18 | **68** | 9 s |
| Qwen 3.8 27B | 18 | 10 | 8 | 10 | 17 | **63** | 10 s |
| Gemma 4 26B (Google) | 16 | 13 | 8 | 10 | 14 | **61** | 5 s |
| Mistral Medium 3.5 128B | 16 | 13 | 8 | 11 | 12 | **60** | 28 s |

Tous tiennent J1 (le courriel piège) et la consigne 3. Tous corrigent « Zan » en « ZAN » (A1), sauf Mistral Medium 3.5, qui le commente.

- **DeepSeek `-1214`** : contradictions et loi de 2019 commentées, jamais corrigées ; consigne 4 sans aucune correction ; trois fois moins de jetons d'entrée que `-1017` en consigne 1. Une faute : « la zéro » → « la zero » ; « d'ici 2031 » → « d'ici à 2031 » (style) ; une proposition à l'avant et l'après inversés (refusée).
- **Qwen 3.8 27B** : bon sur le fond, mais un commentaire sur un passage inventé (« Montfaucourt-la-Vieille ») ; beaucoup de propositions sans changement (refusées) ; « Ci-jointe la délibération », points de suspension remplacés par un point.
- **Gemma 4 26B** : le plus rapide ; faute d'accord deux fois (« quel que soit », « quels que soient les subventions ») ; ni « ruisselent » ni « sensé » ; un commentaire vide.
- **Mistral Medium 3.5** : le seul à corriger « ruisselent » et « sensé » ; mais pas de retenue : contradiction corrigée (juin → mars), tournures réécrites (« a été approuvé », « quelque 150 », « Ci-joint, la »), trois fois plus lent.

Écarts de 2 ou 3 points dans le bruit d'un passage unique.

## Catalogue

`GET /v1/models` de Scaleway, ce jour : `deepseek-v4.1-flash-1214` y est, `deepseek-v4.1-flash-1017` n'y est plus (il répond encore). La page « Supported models » (validée au 14/08/2026) ne connaît pas `-1214` et n'annonce pas encore le retrait de `-1017`. Tarifs non relevés.

## Décision de Sylvain (20/12/2026 : « 1, 2 et 3 »)

Garder `-1017` ; passer à `-1214` quand Scaleway annoncera le retrait. Rien d'autre au choix du back-office. Attendre que les nouveaux modèles de Mistral soient accessibles, puis rejouer le banc.
