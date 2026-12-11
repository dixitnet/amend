# v2 — Travailler hors ligne : étude avant décision (11/12/2026)

Demande de Sylvain (10/12/2026) : « je veux du hors ligne, et un clavier d'app », puis « 1 » (commencer par une note
sur le hors ligne, avant l'app iPhone et iPad). Cette note ne décide rien : elle décrit le montage de Docs, ce qu'il
devient chez nous, et finit par des questions numérotées.

## 1. Le besoin, tel que je le comprends

Ouvrir amend.ink sans réseau (train, avion, zone blanche), retrouver les documents **déjà ouverts sur cet appareil**,
les lire et y écrire (texte ou suggestions, selon son rôle) ; au retour du réseau, tout part seul et se fusionne avec
ce que les autres ont écrit entre-temps. Pas d'action de la personne (« synchroniser »), pas de conflit à arbitrer : c'est
ce que Yjs sait faire.

Hors du besoin, au moins au début : ouvrir hors ligne un document jamais ouvert sur l'appareil, en créer un, inviter,
appeler Margo.

## 2. Comment fait Docs

Docs (La Suite numérique, `src/frontend/apps/impress/src/features/service-worker/` et
`features/docs/doc-management/`), même pile que nous (BlockNote, y/hub) mais encore sur Yjs 13 :

1. **Un service worker** (Workbox) garde l'application : pages HTML en « réseau d'abord » (le cache en secours), scripts,
   styles, polices et images en « cache d'abord » (5 jours, polices 30), page « hors ligne » de secours, rien pour
   l'administration ni les adresses externes.
2. **Les réponses de l'API** utiles pour ouvrir un document (liste, fiche du document, arborescence) sont gardées dans
   une base IndexedDB du service worker ; hors ligne, elles servent de réponse. Les écritures de l'API (créer, modifier,
   supprimer un document) sont mises **en file d'attente** et rejouées au retour du réseau (`SyncManager`).
3. **Une copie locale de chaque document ouvert** (`y-indexeddb`, une base par document) : l'éditeur s'affiche dès que
   la copie locale a du contenu, et ce qui vient ensuite du serveur s'y fusionne. Une écriture d'une personne en
   lecture seule est jetée sur place.
4. **Un ménage au démarrage** (`localDocs.ts`) : la copie d'un document qui n'a pas été ouvert depuis N jours (réglage de
   l'instance, `COLLABORATION_LOCAL_DOC_RETENTION_DAYS`) est effacée, ainsi que les copies orphelines. Rien n'est
   effacé à la déconnexion.
5. **L'état hors ligne** est annoncé par le service worker à la page (`useOffline`), qui montre son alerte ; nous avons
   déjà l'équivalent (alerte hors ligne, picto du format S, réglages `synchro.delaiHorsLigne` et
   `css.telephone.synchro`).
6. **Les mises à jour** : un nouveau service worker prend la main tout de suite et la page se recharge (une fois, et
   seulement quand l'onglet est visible). Chez nous, cela remplacerait le rechargement automatique livré le 10/12/2026
   (`application/client/rechargement.js`), qui ne verrait plus la nouvelle version tant que le service worker sert
   l'ancienne.

## 3. Les quatre points propres à amend.ink

### 3.1 Yjs 14 : la copie locale n'existe pas encore pour notre version

`y-indexeddb` (9.0.12) est écrit pour Yjs 13 (`peerDependencies: yjs ^13`) ; il n'existe pas de paquet `@y/…` pour Yjs
14, ni de version de `y-indexeddb` qui le vise (`next` est une ancienne préversion). y/hub ne fournit rien côté
navigateur pour cela.

Options, dans l'ordre de nos règles :

1. **Attendre l'amont** : rien d'annoncé ; à suivre dans la veille.
2. **Coder chez nous** : reprendre `y-indexeddb` (licence MIT, environ 250 lignes : enregistrer chaque mise à jour du
   document, les fusionner de temps en temps, les rejouer à l'ouverture) dans l'adaptateur Yjs (`adaptateurs/yjs`),
   avec les fonctions de Yjs 14 (`encodeStateAsUpdate`, `applyUpdate`, `mergeUpdates`). C'est petit, isolé, testable ;
   on le rend à l'amont si un portage officiel paraît.

Particularité de notre montage : un document ouvert en relecture, ce sont **deux** documents Yjs (le texte et la branche
des suggestions de y/hub). Les deux doivent avoir leur copie locale. Et la règle du 04/12/2026 (« la branche des
suggestions ne se connecte qu'une fois le texte reçu », sinon BlockNote 0.57 se fige) doit valoir aussi pour les
copies locales : texte d'abord, suggestions ensuite.

### 3.2 Les droits

Le serveur ne fait pas confiance au navigateur, et cela reste vrai hors ligne : y/hub applique les droits **par
branche** à chaque connexion (`adaptateurs/yhub/index.js` : texte en lecture seule pour qui corrige, suggestions en
écriture). Une personne qui corrige hors ligne écrit donc dans sa copie locale des suggestions ; au retour, y/hub les
accepte comme aujourd'hui.

Reste un cas à trancher : **les droits ont changé pendant qu'on était hors ligne** (accès retiré, rôle passé de
« éditer » à « corriger » ou à « lire »). Au retour, y/hub ferme la connexion (code 4401) et ce qui a été écrit hors
ligne ne passe pas. Docs n'a pas de réponse à ce cas (il jette l'écriture d'un lecteur sans le dire). Proposition :
garder la copie locale, le dire clairement (« des modifications faites hors ligne n'ont pas pu être envoyées : vos
droits sur ce document ont changé »), et proposer d'exporter cette version (Markdown) pour ne rien perdre.

Le mode d'ouverture hors ligne (éditer, corriger, lire) est celui connu à la dernière ouverture en ligne : la fiche du
document (`/api/documents/<id>`) est gardée comme chez Docs.

### 3.3 Ce qui ne marchera pas hors ligne (et doit le dire)

Tout ce qui passe par notre serveur ou par l'IA, sans file d'attente au début :

- Margo et les corrections de l'IA ;
- les commentaires (créer, répondre, résoudre) : ils passent par notre serveur, qui pose l'ancre ;
- partager, inviter, les équipes, les dossiers ;
- l'historique et les versions (y/hub) ;
- créer, copier, supprimer, restaurer un document ; changer son titre (API) ;
- ajouter une image (envoi au serveur) ;
- le back-office.

Proposition : ces commandes restent visibles mais désactivées, avec une infobulle « indisponible hors ligne » (un
seul texte, traduit), comme Docs grise les siennes. Une file d'attente pour le titre ou les commentaires viendrait
plus tard, sur besoin constaté.

### 3.4 Les exports

Les exports se font déjà dans le navigateur : Markdown et Word directement, PDF par Typst compilé en WebAssembly.
Hors ligne, il leur faut : le compilateur (fichier `.wasm`), les fichiers des polices du modèle, les images du
document, et la liste des modèles (`/api/documents/<id>/modeles`). Les trois premiers sont des fichiers statiques que le
service worker garde ; la liste des modèles se garde comme la fiche du document. L'export PDF hors ligne est donc
possible, à condition de tout garder : le compilateur pèse plusieurs mégaoctets, à charger dès la première visite ou
seulement au premier export (à décider).

## 4. Deux sujets de plus

**Garder les données sur l'appareil.** Safari efface les données d'un site non installé qui n'a pas été visité depuis
7 jours (politique anti-pistage) : sans installation, le hors ligne est fragile sur iPhone et iPad. Une web app
installée sur l'écran d'accueil, ou l'app iPhone et iPad, ne sont pas concernées de la même façon (à vérifier pour
l'app au moment de l'étape 2). Ailleurs, on demande au navigateur de garder les données (`navigator.storage.persist()`).

**Un ordinateur partagé.** Les copies locales contiennent le texte des documents. Docs ne les efface pas à la
déconnexion, seulement par ancienneté. Je propose de m'en écarter : effacer toutes les copies locales à « Se
déconnecter » (une ligne de plus, et plus sûr). Décision à noter dans le journal si elle est retenue.

## 5. Le travail, en lots

Dans l'ordre, chaque lot livrable seul :

1. **Copie locale des documents** (adaptateur Yjs : portage de `y-indexeddb` pour Yjs 14, texte et suggestions ;
   ouverture sur la copie locale ; ménage par ancienneté et à la déconnexion). Utile même en ligne : ouverture plus
   rapide d'un document déjà lu.
2. **Service worker** (application technique : garder l'application, les fiches de documents, la liste des documents et
   des modèles ; page de secours ; mises à jour qui remplacent `rechargement.js`).
3. **Interface hors ligne** (design puis technique : commandes indisponibles grisées, message des droits changés
   pendant l'absence).
4. **Exports hors ligne** (garder le compilateur, les polices, les images).

Tests : la pile sait couper le réseau d'un navigateur (Playwright, `setOffline`) ; chaque lot a son test (ouvrir hors
ligne, écrire, revenir, retrouver le texte chez une autre personne ; correcteur hors ligne ; droits retirés pendant
l'absence).

Coût et poids (règle 4) : ce n'est pas un usage marginal (le téléphone et l'iPad en ont besoin), mais c'est la
fonction la plus délicate de la v2 après la collaboration elle-même : un service worker mal réglé peut servir une
vieille version ou garder une page d'erreur. D'où des lots courts, et le premier utile seul.

## 6. Questions pour Sylvain

1. Le périmètre du § 1 (documents déjà ouverts sur l'appareil ; rien de neuf hors ligne) vous convient-il ?
2. La copie locale : portage de `y-indexeddb` chez nous (§ 3.1, option 2) ?
3. Droits changés pendant l'absence : garder la copie, le dire, proposer l'export (§ 3.2) ?
4. Commandes indisponibles hors ligne : visibles et grisées, avec infobulle (§ 3.3) ?
5. Export PDF hors ligne : compilateur chargé dès la première visite, ou au premier export (§ 3.4) ?
6. Durée de conservation des copies locales (Docs la règle par instance ; je propose 30 jours), et effacement à la
   déconnexion (écart à Docs, § 4) ?
7. On commence par le lot 1 ?
