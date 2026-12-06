# Audit partiel avant fusion (2026-12-06)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 634856 signes envoyés, 2906 reçus (et 10342 de réflexion) ; réflexion `low` ; 29 s ; arrêt : stop
- Diff audité : `v2/` de `b52c6b6` à `11529c8` (12 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Le lot ajoute l'onglet « Notes » (volet droit) : lecture du DOM par l'adaptateur, écriture vérifiée contre le texte lu, composant de présentation, traductions et tests de pile mis à jour. L'ensemble respecte les couches et les règles de design. Les constats portent sur des cas limites de concurrence (rang hors bornes, correspondance DOM/document en mode suggestion), une saisie perdue sans avertissement et une branche non testée.

## Constats
1. **[question]** grille 6 — `v2/adaptateurs/blocknote/notes.js:14`, `v2/adaptateurs/blocknote/notes.js:40` : `notesDe` compte les appels dans le DOM, y compris ceux enveloppés d'un `ins` ou `del` (suggestions en attente), tandis que `positionDeLaNote` compte les nœuds `TYPE_NOTE` du document ProseMirror. Si le document contient à la fois la version de base et la version proposée d'une note (ou si l'ordre diffère), le rang lu au DOM peut ne pas désigner le même nœud au document. Le test de relecture passe, mais je ne suis pas sûr de la structure exacte du doc en mode suggestion ; à vérifier sur un cas avec ajout et suppression de notes simultanés.
2. **[mineur]** grille 6 — `v2/application/client/Edition.jsx:477` : `surEnregistrer` lit `notes.liste[i].texte` sans garde ; si la liste a raccourci entre le rendu et l'enregistrement (note retirée par un autre), `notes.liste[i]` est `undefined` et lève une TypeError. Proposer `notes.liste[i]?.texte` avec le même message que la note changée.
3. **[mineur]** grille 7 — `v2/adaptateurs/blocknote/notes.js:56`, `v2/contrats/pile/relecture.test.js:454` : la branche « la note a changé entre-temps » (`ecrireLaNote` retourne faux, message `notes.changee`) n'est couverte par aucun test, alors que c'est le garde-fou central du lot. Proposer un test de pile où une seconde personne modifie la note avant l'enregistrement.
4. **[mineur]** grille 6 — `v2/design/composants/PanneauNotes.jsx:65` : `key={n.texte}` fait remonter le champ quand une autre personne modifie la note, perdant la saisie en cours sans avertissement (le commentaire le dit, mais la perte est silencieuse pour la personne). À signaler à Sylvain ou à garder si c'est le comportement voulu.
5. **[question]** grille 4 — `v2/application/client/Edition.jsx:816`, `v2/application/client/Edition.jsx:944` : en Lire, `nombre: relecture ? … : 0` passe un compte nul plutôt que rien ; je ne peux pas vérifier ici si le composant du bandeau distingue `0` de l'absence (pastille « 0 » affichée ?). À vérifier à l'écran.
6. **[question]** grille 1 — `v2/design/composants/PanneauNotes.jsx:37` : le composant de présentation porte une logique de défilement avec réessais minutés (`useEffect`, `setTimeout`, 20 essais). Si `PanneauSuggestions` fait de même c'est un motif établi ; sinon, ce comportement d'attente relève plutôt de la technique. À comparer avec le panneau des corrections.

## Points de grille sans remarque
2, 3, 5, 8, 10

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides
- 6 : citations valides

## Réponse de Claude

(Pour chaque constat : *juste* et corrigé, *faux* avec la preuve, *hors sujet*, ou *question pour Sylvain*.)

1. *Faux, avec un filet.* Les appels à l'écran sont la vue, nœud pour nœud, du document de l'éditeur : une note proposée à l'ajout ou à la suppression y est un nœud de plus, rendu dans un `ins` ou un `del` ; une note « remplacée » par Margo est une suppression et un ajout, deux nœuds des deux côtés. Les deux comptes suivent donc le même ordre. Et si un rang ne désignait plus la même note, `ecrireLaNote` n'écrit rien : il vérifie que la note de ce rang porte le texte lu.
2. *Juste, corrigé.* `surEnregistrer` ne lit plus `notes.liste[i].texte` sans garde : une note qui n'est plus dans la liste donne le message « cette note a changé ».
3. *Juste, corrigé autrement.* Le garde-fou a son test unitaire (`tests/unitaires/notes-volet.test.js` : rang décalé par une note ajoutée avant, rang disparu, note vidée, note inchangée). Pas de test de pile à deux personnes : à l'écran, le champ est refait dès que le texte change chez l'autre (constat 4), si bien que la branche ne se produit que dans une course de quelques millisecondes.
4. *Question pour Sylvain.* Quand une autre personne modifie la note qu'on est en train de taper, le champ reprend son texte et la saisie en cours est perdue, sans message. Gardé tel quel pour ce lot (cas rare, texte court) ; à revoir si l'usage le montre.
5. *Faux.* `PictoCompte` n'affiche pas de zéro (`label={nombre || undefined}`, `disabled={!nombre && !occupe}`), et le bouton du volet recevait déjà 0 quand il n'y avait ni correction ni commentaire.
6. *Faux.* C'est le motif de `PanneauSuggestions` (même attente de la carte choisie, mêmes 20 essais), repris tel quel.


## Arbitrage de Sylvain

(À compléter.)
