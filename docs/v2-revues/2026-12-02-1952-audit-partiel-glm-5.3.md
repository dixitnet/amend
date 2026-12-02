# Audit partiel avant fusion (2026-12-02)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 579614 signes envoyés, 2783 reçus (et 8137 de réflexion) ; réflexion `low` ; 28 s ; arrêt : stop
- Diff audité : `v2/` de `5f73731` à `72f88ed` (15 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse

Le diff ajoute un plafond quotidien de signes lus par Margo, réglable au back-office : domaine (bornes, fonctions pures), serveur (réglage, contrôle avant demande), client/design (champ de saisie), i18n et tests aux trois niveaux. L'ensemble respecte le graphe des couches et les règles de traduction. Le point principal à vérifier est l'emploi de `nombre` dans `Administration.jsx` sans import visible dans le diff ; sinon, quelques cas limites mineurs (échec silencieux du plafond, champ non rafraîchi, borne codée en dur dans les messages).

## Constats

1. **[question]** Grille 6 — `v2/application/client/Administration.jsx:170`, `v2/application/client/Administration.jsx:250`, `v2/application/client/Administration.jsx:277` : le composant utilise `nombre.format` et `nombre.formatToParts`, mais l'import visible (lignes 1 à 10) ne comprend pas `nombre`. S'il n'est pas importé ailleurs dans le fichier (hors du diff), la ligne 250 s'exécute au rendu de la rubrique IA et fait tomber toute la page d'administration. À vérifier ; sinon, ajouter l'import (probablement depuis `./commun.js` ou `i18n`).
2. **[mineur]** Grille 5 — `v2/application/serveur/index.js:584` : en cas de base illisible, le plafond échoue « ouvert » (la demande passe). C'est un choix commenté et cohérent avec « ne pas bloquer Margo », mais un contrôle anti-abus qui se désactive en cas de panne de la base mérite au moins l'avis de Sylvain, car une panne prolongée supprimerait la protection. Proposer de le noter dans l'ADR ou le journal des décisions.
3. **[mineur]** Grille 6 — `v2/design/composants/PageAdministration.jsx:33` : `ChampNombre` utilise `defaultValue`, non synchronisé : si le plafond change après le montage (autre administrateur, autre onglet, retour d'erreur), le champ garde l'ancienne valeur ; de même après validation, un `setMessage` d'échec laisse le champ désynchronisé de l'état réel. Proposer une valeur pilotée (`value`) ou une réinitialisation à la fermeture de la ligne.
4. **[mineur]** Grille 9 — `v2/i18n/fr.json:117`, `v2/i18n/en.json:117` : le message « plafond-invalide » écrit la borne en dur (« 1 000 » / « 1,000 ») alors qu'elle vit dans `PLAFOND_MARGO_MIN` (`v2/domaine/margo.js:39`) ; si la borne change, les deux catalogues diront faux. Proposer un paramètre nommé `{min, number}` alimenté par le domaine.
5. **[question]** Grille 7 — `v2/tests/services/margo.test.js:210` : après la hausse du plafond, le test vérifie seulement `statut: 200` sans vérifier que la demande aboutit réellement ni que les signes lus sont comptés (ce qui ferait retomber le plafond au coup suivant). Acceptable si `demander` attend la fin, mais un assert sur le corps ou sur l'activité rendrait le test fidèle à son titre.

## Points de grille sans remarque

1, 2, 3, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. **Faux.** `nombre` est défini dans le composant (`const nombre = new Intl.NumberFormat(t.langue)`, avant `choisirPlafond` et le rendu) ; le test de pile ouvre la rubrique IA et lit le champ du plafond (« 5 000 000 »).
2. **Question pour Sylvain, déjà notée** au journal des décisions (02/12/2026) : un plafond illisible ne bloque pas Margo. Une panne de la base arrête de toute façon la lecture des documents par Margo ; bloquer sur une panne ajouterait un refus sans protection réelle. Chaque cas est noté au journal du back-office (`plafond-illisible`).
3. **Juste, corrigé.** Le champ est remonté quand la valeur enregistrée change ou qu'un enregistrement est refusé (`version`) : il revient alors à la valeur enregistrée.
4. **Juste, corrigé.** Le message de refus prend la borne en paramètre (`{min}`), fournie depuis `PLAFOND_MARGO_MIN` du domaine.
5. **Juste, corrigé.** Le test vérifie que la demande va jusqu'à sa fin (`fin`) ; le décompte des signes est vérifié par le test de l'activité.

## Arbitrage de Sylvain

(À compléter.)
