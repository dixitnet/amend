# amend.ink v2

Reconstruction d'amend.ink sur BlockNote (éditeur), y/hub (collaboration) et un serveur Node (comptes, droits, IA, exports, publication). Licence AGPL-3.0 (`LICENSE`).

**À lire avant tout travail** : `../docs/v2-regles-developpement.md` (règles), `adr/` (décisions), `../docs/v2-veille.md` (défauts de l'amont, une ligne chacun ; le détail dans `v2-veille-journal.md`), `../docs/v2-renoncements.md`.

## Couches

| Dossier | Couche | Peut importer |
| --- | --- | --- |
| `domaine/` | 4, règles d'amend.ink en JS pur | rien d'autre que `domaine/` |
| `adaptateurs/<fondation>/` | 2, une façade par fondation | sa fondation et le domaine |
| `extensions/` | 3, points d'extension de BlockNote | les points d'extension de l'éditeur, le domaine |
| `application/client/`, `application/serveur/`, `application/collab/` | 5, logique (aucun style, aucun texte) | adaptateurs, extensions, design, i18n, domaine |
| `design/` | 6, apparence (Mantine, réglages décidés, composants de présentation) | Mantine seulement |
| `i18n/` | textes, format ICU | `intl-messageformat` seulement |
| `exploitation/` | 7, lancement, mesures | tout (outillage) |
| `contrats/`, `tests/` | tests | tout |

Ces frontières sont vérifiées par `npm run lint` (`eslint.config.js`) ; `tests/unitaires/frontieres.test.js` vérifie que le lint refuse bien ce qu'il doit refuser.

## Commandes (dans `v2/`, Node 24)

- `npm run dev` : PostgreSQL et Redis locaux, schéma de y/hub, client construit, serveur (http://127.0.0.1:4300) et y/hub (port 4400).
- `npm run lint`, `npm run format:check`, `npm test` (unitaires et contrats statiques, rapides) : avant tout commit. Les contrats statiques des exports PDF lisent le texte des PDF avec `pdftotext` (paquet `poppler-utils`) : à installer sur le poste ou l'image d'essai.
- `npm run test:pile` : contrats et parcours sur la pile complète, dans Chromium ; longs (plusieurs minutes), ils tournent aussi sous Firefox et WebKit dans la CI. Un seul fichier : `node --test --test-timeout=300000 contrats/pile/<nom>.test.js`.
- `npm run mesurer` : mémoire de chaque processus (PSS) au repos, avec 2 et 10 documents, avec un livre ; temps d'ouverture.

## Processus

1. **Serveur** (`application/serveur/`) : comptes et connexion par lien, droits (décidés par `domaine/droits.js`), commentaires, images, Margo, connecteur, back-office, fichiers du client. Répond par des codes, jamais par des phrases.
2. **Collaboration** (`application/collab/` + `adaptateurs/yhub/`) : y/hub, qui tient le contenu ; il demande au serveur qui est la personne et ce qu'elle peut faire.
3. **PostgreSQL** et **Redis** (ou Valkey) : stockage de y/hub.
