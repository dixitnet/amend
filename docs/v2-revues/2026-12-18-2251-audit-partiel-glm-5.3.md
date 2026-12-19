# Audit partiel avant fusion (2026-12-18)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 720869 signes envoyés, 5273 reçus (et 14973 de réflexion) ; réflexion `low` ; 26 s ; arrêt : stop
- Diff audité : `v2/` de `b00d675` à `6bf7e27` (21 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Lot d'import de fichiers (Word, Markdown, texte) bien découpé : domaine pur, adaptateurs word et blocknote déclarés au lint, nettoyage côté serveur, licences traitées, tests nombreux aux trois niveaux. Les constats portent surtout sur du code mort ou trompeur (ternaire sans effet, branche `tableCell` douteuse), des valeurs dupliquées entre constante et message traduit, et deux conditions de course aux conséquences limitées mais réelles (contrôle « document non vide » non atomique, effacement du document en cas d'échec). Rien de bloquant, plusieurs points à trancher avec Sylvain ou à éclaircir.
## Constats

**A1 — [mineur], Grille 4 (simplicité), `v2/application/client/importer.js:65`**
`throw erreur(e.code === 'import-illisible' ? e.code : 'import-illisible')` : les deux branches rendent `'import-illisible'`, le ternaire ne sert à rien et masque l'intention (conserver un code d'erreur venu de la conversion ?). Simplifier en `throw erreur('import-illisible')`, ou propager réellement `e.code` s'il est connu.

**A2 — [mineur], Grille 6 (correction), `v2/application/serveur/comptes-documents.js:178-191`**
Le contrôle `texteVide` puis `ecrireTexte` n'est pas atomique : deux POST `contenu` simultanés passent tous deux le contrôle et leurs mises Yjs se fusionnent (paragraphes entrelacés), ce qui contredit légèrement « jamais par-dessus un texte ». Usage réel improbable (document fraîchement créé), mais à noter ; un verrou par document côté collaboration, ou une comparaison de l'état lu/écrit, l'éliminerait.

**A3 — [important], Grille 6 (correction), `v2/application/client/importer.js:91-96`**
En cas d'échec après création, le document est effacé définitivement (corbeille puis purge). Si l'échec est un 409 `document-non-vide` — donc si un autre acteur a écrit entre-temps — on détruit le texte de quelqu'un d'autre. Par ailleurs, si le premier `DELETE` échoue, l'erreur est avalée et un document vide reste. Proposer : ne pas effacer quand l'erreur est `document-non-vide`, et enchaîner les deux effacements sans avaler silencieusement le premier.

**A4 — [mineur], Grille 4 (simplicité), `v2/adaptateurs/blocknote/serveur.js:150`**
La branche `{ type: 'tableCell', props: c?.props ?? {}, content: enLigne(c?.content) }` du `tableau` ne correspond à aucune forme du JSON de BlockNote que je connaisse (les cellules y sont des tableaux de contenu en ligne) ; si c'est une forme « au cas où », elle contredit la sobriété, et si elle existe, un test la justifierait. À vérifier et sinon retirer.

**A5 — [mineur], Grille 9 (traductions) et Grille 4, `v2/domaine/importation.js:16`, `v2/i18n/fr.json:140`, `v2/i18n/en.json:140`**
`IMPORT_FICHIER_MAX_OCTETS = 25 * 1024 * 1024` est écrit en dur alors que le commentaire dit « celui d'une image (`IMAGE_ENTENU_MAX_OCTETS`) » sans le lier, et les messages « 25 Mo au plus » / « 25 MB at most » répètent la valeur en dur — contrairement à `police-trop-lourd` qui utilise `{max, number}`. Si la borne change, constante et deux catalogues divergent. Proposer : paramètre nommé `{max, number}` dans les messages, et dériver la constante de celle de l'image si c'est bien la même.

**A6 — [question], Grille 2 (API publique), `v2/adaptateurs/blocknote/serveur.js:157-159`**
`nettoyerImport` ne filtre les props que sur `textColor`/`backgroundColor` : une requête forgée peut envoyer des props arbitraires (par exemple `url` sur un bloc non image, ou des props inconnues), qui passent jusqu'à `ecrireBlocs`. Si `ecrireBlocs` valide tout et rend `blocs-invalides`, c'est bon ; sinon des props parasites entrent dans le document. À confirmer (le test n'envoie que des props connues).

**A7 — [question], Grille 6 (correction), `v2/adaptateurs/word/index.js:43-44`**
`lien.parentElement.replaceWith(appel)` remplace tout le `<sup>` de mammoth : s'il contenait autre chose que le lien (numéro de note dans un `<a>` seul, en pratique), rien ne se perd ; mais un Word où l'appel porte du texte autour du lien perdrait ce texte. Cas limite improbable — à garder en tête, pas à corriger sans reproduction.

**A8 — [mineur], Grille 9 (traductions), `v2/adaptateurs/word/index.js:28`**
`new Error('fichier Word illisible', …)` met une phrase française en dur dans le code. Elle n'est pas montrée aux personnes (l'interface utilise `code`), mais la règle 25 veut des codes, pas des phrases ; un message vide ou anglais de développeur éviterait toute ambiguïté.

**A9 — [question], Grille 6 (correction), `v2/domaine/importation.js:48-55`**
`texteDuFichier` retombe sur Windows-1252 quand l'UTF-8 échoue ; un `.txt` en UTF-16 (Bloc-notes « Unicode ») décodera en caractères parasites avec un caractère nul tous les deux octets, sans erreur. Faut-il détecter la marque d'UTF-16 ou l'annoncer comme renoncement ?

**A10 — [mineur], Grille 7 (tests), `v2/contrats/pile/importation.test.js:97-112`**
Le test « jamais par-dessus un texte » vérifie le 409 après un import réussi, mais pas la course de A2 (deux contenus simultanés) ni le comportement du client quand la route répond 409 (effacement du document, A3). Un test de pile simulant l'échec d'envoi du contenu couvrirait le nettoyage de `importer.js:91-96`, aujourd'hui non testé.

## Points de grille sans remarque
1, 2 (hors A4/A6), 3, 5 (hors A2/A3), 8, 10.

## Citations vérifiées par le script

- A1 : citations valides
- A2 : citations valides
- A3 : citations valides
- A4 : citations valides
- A5 : citations valides
- A6 : citations valides
- A7 : citations valides
- A8 : citations valides
- A9 : citations valides
- A10 : citations valides

## Réponse de Claude

- **A1 — juste**, corrigé : `throw erreur('import-illisible')`.
- **A2 — juste**, corrigé : un envoi de contenu en cours pour un document fait refuser un second envoi simultané (409 `document-non-vide`) ; le serveur de l'application est un seul processus, un ensemble en mémoire suffit.
- **A3 — juste en partie**, corrigé : un échec `document-non-vide` n'efface plus le document (on n'efface jamais ce qu'on n'a pas écrit). Le document est neuf et à la seule personne qui importe, le cas reste théorique. Un premier effacement en échec laisse un document vide, visible et supprimable : gardé tel quel, sans message de plus.
- **A4 — faux** sur la forme : `tableCell` est bien la forme des cellules de BlockNote 0.57 (vérifié : un tableau HTML lu par `tryParseHTMLToBlocks` rend `{ type: 'tableCell', content, props: { colspan, rowspan, backgroundColor, textColor, textAlignment } }`). Le constat a montré que les cellules gardaient leurs couleurs : retirées, et un test unitaire couvre le tableau.
- **A5 — juste**, corrigé : la constante est celle de l'image avant réduction (`IMAGE_ENTREE_MAX_OCTETS`), et les messages prennent `{max, number}`.
- **A6 — faux** : `ecrireBlocs` (`blocksToYDoc`) ne garde que les props du schéma du bloc ; vérifié avec un paragraphe envoyé avec `url` et `inconnu` : relu, il n'a que `backgroundColor`, `textColor`, `textAlignment`.
- **A7 — sans suite** : mammoth écrit l'appel comme `<sup><a …>[n]</a></sup>`, sans autre texte ; pas de changement sans cas reproduit, comme le dit l'auditeur.
- **A8 — hors sujet** : les messages d'`Error` internes sont en français dans tout le code (`document illisible` de `serveur.js`, par exemple) ; la règle vise les textes montrés aux personnes, qui passent par les codes.
- **A9 — juste**, corrigé : un fichier UTF-16 avec sa marque (petit ou grand boutiste) est lu comme tel ; test unitaire.
- **A10 — juste en partie** : le refus est testé dans la pile ; le nettoyage côté client après un échec ne l'est pas (il faudrait provoquer une panne du serveur au milieu de l'import). Laissé pour la campagne si Sylvain le souhaite.

## Arbitrage de Sylvain

(À compléter.)
