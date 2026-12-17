# v2 — L'appli iPhone et iPad (client web emballé, Capacitor) : étude avant décision (17/12/2026)

Demande de Sylvain (17/12/2026) : « On visera ensuite l'option 2 : le client web emballé dans une appli », puis « lance
l'étude Capacitor ». Cette note ne décide rien : elle dit ce que fait Docs, ce que Capacitor permet aujourd'hui, ce que
cela change chez nous, et finit par des questions numérotées. Sources : documentation de Capacitor 9, règles de l'App
Store (version du 16/10/2026), tickets et exemples cités ; ce qui est déduit, et non lu, est signalé.

## 1. Comment fait Docs

Docs (La Suite numérique, dépôt lu au 10/12/2026) **n'a pas d'appli** : ni Capacitor, ni React Native, ni manifeste
d'application web. Sur téléphone, c'est le site, avec un service worker pour le hors ligne
(`features/service-worker`). Faire une appli est donc un **écart à Docs**, à noter au journal si on le décide.

## 2. Ce qu'est Capacitor aujourd'hui

- Version 9 (9.2.0 du 11/12/2026). iOS 16 au minimum, Xcode 27, Node 24.
- Un projet iOS (Xcode) qui affiche notre client dans une vue web (WKWebView, le moteur de Safari), avec des greffons
  pour le natif : clavier, partage, liens, notifications.
- **Il faut un Mac avec Xcode pour construire et signer l'appli.** Le Mac de Sylvain ne sert plus au développement :
  la voie prévue est une machine macOS de GitHub Actions, qui construit, signe et envoie vers TestFlight. Je n'ai pas
  essayé ; c'est le premier point à vérifier.
- Projets proches qui le font : **AFFiNE** (éditeur collaboratif sur Yjs, le plus proche de nous) et **Logseq**, tous
  deux en Capacitor avec le client embarqué dans l'appli ; Standard Notes fait de même avec React Native.

## 3. La question centrale : client embarqué ou site distant

Deux façons de charger le client.

**A. Le site distant (`server.url` = app.amend.ink).** L'appli affiche app.amend.ink. Tout marche comme dans Safari :
même origine, cookie de session, WebSocket de la collaboration, rechargement automatique après une mise à jour. Aucun
changement du serveur. Mais la documentation de Capacitor dit en toutes lettres : « not intended for use in
production ». Et c'est exactement ce qu'Apple refuse au titre de la règle 4.2 (« repackaged website ») : pas de hors
ligne, une page d'erreur sans réseau.

**B. Le client embarqué dans l'appli** (montage recommandé, celui d'AFFiNE et de Logseq). La page a pour origine
`capacitor://localhost` ; l'API et la collaboration d'app.amend.ink deviennent une **autre origine**. Conséquences chez
nous :

1. Notre cookie de session (`HttpOnly; SameSite=Lax`) devient un cookie tiers : WKWebView le bloque (protection
   anti-pistage, active par défaut depuis iOS 14 ; ticket Capacitor #6302 fermé sans correctif en février 2026). Le
   WebSocket ne l'enverrait pas non plus (témoignage, non vérifié).
2. Notre protection contre les requêtes forgées refuse un POST d'une autre origine (`origineAdmise`).
3. Il faut donc une **autre façon de s'identifier pour l'appli** : un jeton remis à l'appli à la connexion, gardé
   dans le trousseau d'iOS, envoyé en en-tête aux requêtes et à l'ouverture du WebSocket ; le serveur l'accepte en plus
   du cookie, et répond aux requêtes de l'origine de l'appli (CORS). C'est un lot de serveur (sessions, révocation,
   « déconnecter partout »), à faire avec soin.
4. Les mises à jour du client passent par une nouvelle version de l'appli (revue d'Apple, un à quelques jours), ou par
   un service de mise à jour à distance du seul code web (Capgo, Appflow) : toléré par le contrat d'Apple tant que
   l'appli ne change pas de but, mais c'est une appréciation, pas une règle écrite. Pendant ce temps, l'appli et le
   serveur doivent rester compatibles entre versions (aujourd'hui, client et serveur changent ensemble).

Une astuce non officielle (`server.hostname` réglé sur app.amend.ink) rendrait le cookie « maison » ; elle n'est
pas recommandée et je ne la propose pas (renoncer plutôt que contourner).

**Ma recommandation : deux temps.**

- **Temps 1, prototype en A**, distribué par TestFlight à quelques personnes, jamais soumis à l'App Store. Il sert à
  vérifier sur l'iPhone et l'iPad ce que le site ne peut pas montrer : clavier de l'appli (plus de barre de Safari),
  zones réservées, connexion par le lien du courriel, construction sur GitHub Actions. Aucun changement du serveur.
- **Temps 2, l'appli publiée en B**, avec l'identification par jeton et le hors ligne (l'étude du 11/12/2026,
  `docs/v2-hors-ligne-etude.md`, lots 1 à 4 : sans hors ligne, Apple refusera une appli qui n'est qu'un site).

## 4. La connexion par le lien du courriel

- Le lien du courriel est déjà `https://app.amend.ink/api/connexion/<jeton>`, et il ne consomme rien tant que la
  page n'envoie pas le jeton : c'est le bon montage pour une appli.
- **Liens universels** : un fichier `/.well-known/apple-app-site-association` servi par app.amend.ink (Caddy) dit à
  iOS que les liens `/api/connexion/*` s'ouvrent dans l'appli ; l'appli lit le jeton et le présente elle-même au
  serveur (en B, elle reçoit son jeton d'appli en retour).
- Pièges : un lien réécrit par le suivi des clics de la messagerie n'ouvre pas l'appli (vérifier que Mailgun ne
  suit pas les clics de nos courriels) ; iOS retient le choix de « rester dans Safari ».
- Secours sans rien de natif : un **code à 6 chiffres** dans le même courriel, à taper dans l'appli. Utile aussi quand
  le courriel est lu sur l'ordinateur et l'appli ouverte sur le téléphone.

## 5. Les règles de l'App Store qui nous concernent

1. **4.2** (fonctionnalité minimale) : il faut plus qu'un site ; ce qui fait passer, selon les retours publiés (pas
   Apple) : un vrai hors ligne, le partage natif, et une note aux examinateurs qui liste ce qui est natif.
2. **5.1.1(v)** : une appli qui crée des comptes doit permettre de les supprimer dans l'appli. **Déjà fait**
   (« Supprimer mon compte », `DELETE /api/moi`).
3. **4.8** : pas d'obligation de « Se connecter avec Apple », puisqu'on n'a que nos propres comptes.
4. **3.1** (paiements) : si amend.ink devient payant, débloquer un abonnement dans l'appli impose l'achat intégré
   d'Apple (environ 15 à 30 % de commission), sauf à rester gratuite dans l'appli pour qui a payé ailleurs, sans lien
   ni mention vers le paiement hors États-Unis. La règle des « reader apps » ne vise pas un éditeur de texte.
5. **Programme développeur** : 99 USD par an, au nom de dixit.net SAS, avec un numéro **D-U-N-S** (gratuit, quelques
   jours à obtenir), une adresse sur le domaine de l'entreprise et le site public. TestFlight : jusqu'à 100 testeurs
   internes sans revue ; 10 000 externes, après une première revue.

## 6. L'iPad, le clavier, les zones réservées

- Le format M reste le site tel quel ; l'appli ne change rien au design (règle : Mantine et BlockNote tels quels).
- Clavier : greffon `@capacitor/keyboard`. AFFiNE et Logseq ne laissent pas la vue se redimensionner (mode `none`)
  et placent leur barre eux-mêmes ; chez nous, `PageEditionS` suit déjà la zone visible. À essayer au temps 1.
- Zones réservées : déjà faites à l'étape 1 (`viewport-fit=cover`, `env(safe-area-inset-*)`) ; ne pas y ajouter le
  réglage `contentInset` de Capacitor (double marge).
- iPadOS 26 : les nouveaux boutons de fenêtre peuvent masquer le haut de l'appli ; Capacitor donne un correctif
  provisoire (`UIDesignRequiresCompatibility`). À vérifier au temps 1.

## 7. Où le code vivrait, et ce que ça coûte

- Un dossier `v2/appli/` (projet Capacitor et iOS), une couche « plateforme » de plus au sens des règles de la v2 ;
  le client reste le même, sans branche « appli » dans l'application : ce qui diffère (jeton, liens, partage natif)
  passe par un adaptateur.
- Coût récurrent : la mise à jour annuelle d'Xcode et d'iOS, celle de Capacitor, la revue d'Apple à chaque version
  native, le certificat de signature, et une campagne de tests de plus (l'appli sur iPhone et iPad).
- Règle 4 (ne pas alourdir) : ce n'est pas un usage marginal (Sylvain écrit sur iPhone et iPad), mais c'est le plus
  gros ajout depuis la collaboration. D'où les deux temps : le temps 1 coûte peu et dit si le temps 2 vaut la peine.

## 8. Questions pour Sylvain

1. On procède en deux temps (prototype TestFlight sur le site distant, puis appli publiée avec client embarqué) ?
2. Compte développeur Apple au nom de dixit.net SAS : vous lancez la demande de numéro D-U-N-S et l'inscription
   (99 USD par an) ? Rien ne peut être construit avant.
3. Construction sur GitHub Actions (macOS) plutôt que sur votre Mac : d'accord ? (minutes macOS facturées au-delà du
   quota du compte GitHub.)
4. Connexion dans l'appli : lien universel, avec le code à 6 chiffres en secours dans le même courriel ?
5. Le hors ligne (étude du 11/12/2026, questions 1 à 7 restées ouvertes) devient un préalable du temps 2 : on le
   reprend après le prototype ?
6. Paiement : amend.ink sera-t-il payant, et si oui, l'appli peut-elle rester sans achat (accès pour qui a payé sur
   le site) ? Cela décide de la règle 3.1 avant toute soumission.
7. iPad dès le premier prototype, ou iPhone seul d'abord ?
