# amend.ink v2 : le format S repensé pour une appli (Claude et Mistral, 30/12/2026)

Demande de Sylvain (30/12/2026) : « Fais ensuite des propositions uniquement sur le format S, avec Mistral à nouveau. Des propositions plus radicales sont acceptées. On se place dans le cadre d'une future appli sur l'App Store. »

Statut : **propositions, rien n'est développé ni décidé.** Maquette : `docs/v2-maquettes/telephone-appli/maquette.png` (dessinée, rien n'est branché). Méthode : captures des écrans actuels (texte inventé), propositions écrites séparément par Claude et par Mistral 5 Flash, puis débat. Rien n'a été essayé sur un iPhone, et les usages (relire dans le train, arbitrer, noter une idée) sont supposés, pas mesurés.

## Docs

Docs garde sur téléphone le site de l'ordinateur : un tiroir gauche de 300 px avec un voile, un volet droit posé sur le texte, aucune appli, pas de barre basse (`LeftPanel.tsx`, `RightPanel.tsx`, `HeaderFloatingBar.tsx`). Notre format S actuel suit ce montage. Les points 1 à 5 ci-dessous sont donc des **écarts à Docs**, à décider en connaissance de cause.

## Diagnostic commun

1. On accepte une correction sans voir la phrase où elle tombe : le volet cache les trois quarts du texte.
2. Pas d'accueil : on arrive dans un document, et la liste est au fond d'un tiroir.
3. Jusqu'à six commandes en haut de l'écran, loin du pouce ; quatorze lignes dans le menu « … ».
4. « Aa » montre quatorze styles et prend la moitié de la place laissée par le clavier.
5. Défaut constaté : l'écran de connexion touche les bords de l'écran.

## Liste commune

Sur le site, dès maintenant (et repris tel quel par l'appli) :

1. **Deux écrans au lieu de deux tiroirs** : « Documents » (l'accueil), puis le document, avec un retour en haut à gauche.
2. **L'accueil** : recherche, « Reprendre » (le dernier document, à l'endroit de la dernière lecture), récents, dossiers ; « Nouvelle note » et « + » sous le pouce. La note existe déjà (dossier « Notes », 12/11/2026).
3. **Une barre basse en lecture** : Plan, Corrections, Commentaires, Margo. Elle s'efface quand on descend dans le texte et pendant l'écriture. Des nombres sur les corrections et les commentaires seulement.
4. **Une feuille qui monte du bas**, à hauteur réglable, au lieu du volet droit : le texte reste visible au-dessus, défilé au bon passage.
5. **Les corrections une par une** : Refuser et Accepter en grand, puis la suivante vient seule ; « Annuler » quelques secondes. « Tout accepter » passe dans un menu.
6. **Le mode visible en haut** (Éditer, Corriger, Lire), au lieu de deux lignes du menu. Toucher le texte continue d'ouvrir l'écriture.
7. **« … » en feuille courte** : quatre actions en grand, puis le reste ; et **« Aa » à cinq styles**, les autres derrière « Plus ».

Dans l'appli seulement :

8. **La barre d'écriture sur le clavier**, « Aa » prenant la place du clavier. Dans Safari, l'essai du 28/11/2026 a montré qu'elle s'empile sur la barre du navigateur : elle y reste en haut.
9. **Le partage et les fichiers d'iOS** : envoyer un PDF, un Word ou le lien ; ouvrir dans amend.ink un Word reçu par Mail ; le lien de connexion ouvre l'appli.
10. **La taille du texte de l'iPhone**, à la place des paliers, et la mention des documents disponibles hors ligne (étude du 11/12/2026).

## Désaccords et arbitrages entre les deux

- Relecture : Mistral voulait un écran plein avec un extrait recopié ; il s'est rallié à la feuille, le vrai texte étant le meilleur contexte.
- Accès aux outils : Mistral voulait une seule pastille « Revue » ; il s'est rallié à la barre basse.
- Mode : Claude voulait le mettre en tête du menu ; Mistral a tenu bon, avec raison : Éditer et Corriger n'ont pas le même effet, l'état doit se voir.
- Note rapide : Mistral la retirait faute de destination ; elle existe déjà, elle reste.
- Code à 6 chiffres en secours du lien de connexion : Claude pour, Mistral contre tant qu'aucun échec du lien n'est constaté. Laissé à l'étude Capacitor (question 4).

## Écarté

Notifications, widgets, montre, Siri ; accepter d'un simple glissement ; un éditeur natif ; un onglet Margo permanent en conversation ; le verrouillage par Face ID ; cinq onglets fixes à la racine de l'appli.

## Points à vérifier avant de développer

- « Annuler » après « Accepter » : l’annulation d'une décision déjà partie chez les autres reste à étudier (BlockNote, Yjs).
- La feuille du bas : Mantine a un tiroir posé en bas (`Drawer`, `position="bottom"`), sans hauteur réglable au doigt ; à défaut, deux hauteurs fixes.
- La présence des autres (les ronds) n'a plus de place dans le bandeau de la maquette : elle passerait dans le menu, ou en petit près du titre.

## Avis bruts

### Claude, avant lecture de Mistral

> **Ce que je vois.** Le téléphone reprend les volets de l'ordinateur : deux tiroirs de 300 px qui cachent le texte. On accepte une correction sans voir la phrase où elle tombe. Six commandes en haut, hors de portée du pouce, et le titre écrasé. Le menu « … » compte quatorze lignes. Aucun écran d'accueil : on ouvre sur un document, et la liste est au fond d'un tiroir. Le panneau « Aa » prend la moitié de la place au-dessus du clavier (quatorze styles en texte, dont « Titre » et « Titre 1 »). L'écran de connexion colle aux bords.
> 
> 1. **Deux écrans au lieu de deux tiroirs.** Un écran « Documents » (l'accueil : recherche, reprendre, favoris, dossiers), puis l'écran du document, avec un retour « ‹ » en haut à gauche et le glissement depuis le bord.
> 2. **Une barre basse dans le document, en lecture** : Plan, Corrections, Commentaires, Margo, avec leurs nombres. En haut ne restent que le retour, le titre et « … ».
> 3. **Des feuilles qui montent du bas**, à mi-hauteur, au lieu du volet droit : le texte reste visible au-dessus.
> 4. **Arbitrer les corrections une par une** : la correction encadrée dans le texte, une carte en bas (qui, avant, après), Refuser et Accepter sous le pouce, passage automatique à la suivante, Annuler.
> 5. **La barre d'écriture sur le clavier**, dans l'appli seulement (dans Safari elle s'empile sur celle du navigateur).
> 6. **« Aa » réduit aux styles utiles** : cinq d'abord, le reste derrière « Plus ».
> 7. **Le menu « … » en feuille groupée** : les modes en haut, puis partager et exporter, puis le reste.
> 8. **Le partage natif d'iOS** pour envoyer un PDF, un Word ou le lien ; et recevoir un Word depuis Mail ou Fichiers.
> 9. **Une idée vite notée** : « + » sur l'accueil ouvre une note, clavier levé, sans choix préalable.
> 10. **Reprendre où l'on s'était arrêté**, position de lecture comprise ; hors ligne, dire ce qui est disponible.
> 11. **La taille du texte suit le réglage de l'iPhone**, à la place des paliers.
> 12. **Connexion par code à 6 chiffres** en plus du lien.
> 
> Écarté : notifications, widgets, geste « glisser pour accepter » seul (accident irréversible sans annulation), Face ID, éditeur natif.

### Mistral, premier tour

> Je n’ai pas de données d’usage : les scénarios qui suivent sont donc des **hypothèses à tester**, pas des.constats mesurés. Je suppose que l’iPhone sert surtout à relire par sessions courtes, arbitrer des corrections, retoucher une phrase et reprendre un document hors connexion ; que l’écriture longue y reste occasionnelle ; et qu’un éditeur peut, lui, enchaîner davantage de corrections. Pour « noter une idée », je ne suppose pas qu’il faut un nouveau module de notes : je commencerais par un paragraphe ou un commentaire dans le document ouvert.
> 
> ## 1. Diagnostic — du plus grave au moins grave
> 
> 1. **La relecture est coupée du texte — `05-corrections.png`, `06-commentaires.png`, `07-margo.png`.**  
>    Le volet droit occupe environ les trois quarts de la largeur et laisse une bande de texte grisâtre et tronquée. Or arbitrer une correction ou comprendre un commentaire demande précisément de voir le passage concerné. C’est le défaut le plus grave : l’interface mobile reproduit la géométrie du bureau au moment où elle devrait la abandonner.
> 
> 2. **Une correction ne peut pas être arbitrée sérieusement avec les informations visibles — `05-corrections.png`.**  
>    La carte montre « Personne ne s’en plaignait. », soulignée, mais **ni le texte actuel, ni le chapitre ou le paragraphe, ni une position du type « 1 sur 2 »**. Les boutons « Tout accepter » et « Tout refuser », très visibles, sont plus dangereux que utiles dans cet état. Je ne dis pas qu’ils appliquent sans confirmation — la capture ne le montre pas — mais leur prominence est injustifiée.
> 
> 3. **Le mode courant et le passage à l’écriture sont trop implicites — `01-lecture.png`, `08-menu-actions.png`, `11-ecriture-clavier-ouvert.png`.**  
>    En lecture, on voit cinq contrôles dans la barre haute, une surbrillance rose et un trait vertical rouge dans « La lettre », sans légende permettant de les interpréter. Surtout, « un appui sur le texte passe en écriture » est une règle invisible : elle risque d’ouvrir le clavier lorsqu’on voulait simplement lire ou sélectionner. Dans le menu, « Corriger » et « Lire » partagent en outre la même icône.
> 
> 4. **L’écriture avec clavier semble pensée depuis le haut de l’écran, pas depuis le pouce — `11-ecriture-clavier-ouvert.png`.**  
>    « Aa », « B », « I », « Corriger » et la coche sont en haut ; la coche n’a pas de libellé. La capture étant recadrée sur la zone au-dessus du clavier, **je ne peux pas juger le chevauchement du curseur ou du texte** : il faut un essai sur appareil. En revanche, l’éloignement des commandes est visible.
> 
> 5. **Le panneau de styles réduit fortement la zone de travail — `12-panneau-Aa.png`.**  
>    Il repousse le texte vers le bas et affiche quatorze styles textuels, plus plusieurs icônes. « Titre » coexiste avec « Titre 1 » à « Titre 5 » sans distinction visible. Avec le clavier ouvert, cela risque de laisser trop peu de texte pour écrire ou vérifier le résultat.
> 
> 6. **Les volets de gauche n’offrent pas une navigation mobile claire — `02-plan.png`, `03-documents.png`.**  
>    Aucun bouton « Fermer » n’est visible, et le grand bouton rouge « Nouveau » domine à la place du document ou de la liste. Je ne vois pas d’accueil « Documents » dans les captures — à confirmer ailleurs dans le produit — ni d’information permettant de distinguer un document disponible hors ligne d’un document nécessitant une connexion.
> 
> 7. **Commentaires et Margo manquent de contexte à ce niveau d’écran — `06-commentaires.png`, `07-margo.png`.**  
>    Le commentaire de Paule Martin n’est accompagné d’aucune citation du passage, et aucune action « Répondre » ou « Résoudre » n’est visible. Chez Margo, « SUR TOUT LE TEXTE » est très peu explicite : portée exacte, nombre de signes concernés et conséquence de l’envoi devraient être lisibles avant l’action. Le principe du consentement existe, mais cet écran ne le rend pas assez concret.
> 
> 8. **La barre haute et le menu concentrent trop de fonctions — `01-lecture.png`, `08-menu-actions.png`.**  
>    Les avatars CP et PM, les corrections, les modes, le partage et les actions(document se concurrencent. Le menu mélange favoris, modes, recherche, export, duplication, taille du texte et suppression. « Copier le lien » et « Partager » font doublon. Les compteurs passent de 2 à 1 entre captures : cela peut être normal si l’état a changé, mais leur périmètre n’est pas expliqué.
> 
> 9. **Partage et connexion demandent un nettoyage — `09-partager.png`, `14-connexion.png`.**  
>    Dans le partage, « Personne (lien fermé) » est obscur, « Inviter » et « OK » sont deux boutons rouges primaires, et les rôles ne sont pas expliqués. Les longs courriels de test révèlent aussi un défaut réel de gestion des contenus longs. Dans la connexion, les formulaires de développement et de production apparaissent ensemble ; c’est acceptable en développement, pas en production. Les contenus semblent par ailleurs collés aux bords. Les mentions « 555 signes » et la mesure typographique de `01-lecture.png` sont, elles, à conserver.
> 
> ## 2. Ma vision en cinq phrases
> 
> Sur iPhone, je ferais de l’application un carnet de relecture et de retouche, pas une réduction de l’atelier de bureau : on ouvre un document, on lit, on arbitre, on corrige une phrase, puis on referme.  
> Les documents, le plan et la revue occupent des écrans pleins, tandis que le texte reste l’écran central et garde sa typographie, ses couleurs et son identité.  
> Les modes Lire, Éditer et Corriger sont explicites, et aucune suggestion humaine ou de Margo ne modifie le texte sans décision visible.  
> L’écriture courte dispose d’une barre placée au-dessus du clavier et de peu de styles, les fonctions avancées restant accessibles derrière « Plus ».  
> L’appli se justifie par le hors ligne fiable, les feuilles natives de partage et de fichiers et le retour des liens de connexion, sans notifications push, sans pagination et sans course aux fonctions.
> 
> ## 3. Douze propositions, de la plus structurante à la plus fine
> 
> ### 1. Remplacer les volets par des écrans pleins avec retour
> - **À l’écran :** sur iPhone seulement, « Plan », « Documents » et « Revue » occupent tout l’écran. Leur en-tête porte `‹ La traversée` puis le nom de l’écran ; le chevron et un balayage depuis le bord gauche reviennent au document, à la même position de lecture. « Revue » contient les onglets `Corrections` et `Commentaires`, avec « Demander à Margo » comme action.
> - **Problème réglé :** la bande de texte inutilisable et la superposition de couches propres aux captures 02, 03, 05, 06 et 07.
> - **Coût/risque :** il faut gérer pile de navigation, liens profonds, brouillons et position de défilement ; un écran plein peut donner le sentiment de quitter le document si le retour n’est pas immédiat.
> - **Quand :** **dès maintenant sur le site**, avec un breakpoint téléphone ; iPad et ordinateur conservent leurs volets.
> 
> ### 2. Faire de « Documents » un véritable accueil de reprise
> - **À l’écran :** titre `Documents`, recherche, puis une première carte `Reprendre` avec le dernier document ouvert et son nombre de signes. En dessous, `Récents` ; le bouton `Nouveau` devient un `+` discret en haut à droite au lieu du grand bouton rouge. Les documents déjà réellement disponibles dans le cache portent la mention `Sur cet iPhone`, les autres `Connexion requise`.
> - **Problème réglé :** reprendre sa lecture en train, retrouver un document et comprendre le hors ligne sans ouvrir le plan du document courant.
> - **Coût/risque :** ne jamais déduire la disponibilité hors ligne de la seule liste des récents ; il faut refléter l’état réel du cache et prévoir son éviction.
> - **Quand :** **accueil réalisable maintenant sur le site** ; indicateurs hors ligne fiables à valider dans l’appli.
> 
> ### 3. Donner à l’appli des capacités natives substantielles
> - **À l’écran :** les documents déjà ouverts restent lisibles et modifiables hors connexion, avec les états sobres `Hors ligne` et `Modifications non synchronisées`. L’import Word ouvre le sélecteur de documents iOS ; « Exporter… » aboutit à la feuille de partage pour enregistrer dans Fichiers ou envoyer ; le lien de connexion rouvre l’appli et le document concerné.
> - **Problème réglé :** l’usage hors connexion et le sentiment d’un simple site embarté. Cela donne des arguments concrets pour la règle 4.2, **sans garantir l’acceptation par Apple**.
> - **Coût/risque :** l’édition collaborative hors ligne impose une politique de conflit avant activation. Je ne promettrais ni fusion magique, ni synchronisation systématique en arrière-plan.
> - **Quand :** prototype web possible maintenant ; sélecteur natif, feuille de partage et intégration Files **seulement dans l’appli**.
> 
> ### 4. Rendre les trois modes explicites et assainir la lecture
> - **À l’écran :** barre haute allégée : `‹`, titre, sélecteur `Lire ▾`, puis `…`. Le sélecteur ouvre `Lire`, `Éditer — modifier directement`, `Corriger — proposer des modifications`. En lecture, un appui sur le texte ne change plus de mode ; les curseurs et marques de correction sont masqués par défaut. Si du travail attend, une pastille basse indique `Revue · 3 éléments`.
> - **Problème réglé :** l’appui invisible qui ouvre le clavier et la lecture encombrée de la capture 01.
> - **Coût/risque :** écrire demande un appui supplémentaire ; il faudra tester cette friction. Le mode Corriger doit porter un bandeau rappelant que les modifications seront proposées, non appliquées.
> - **Quand :** **dès maintenant sur le site**.
> 
> ### 5. Transformer les corrections en relecture au pouce, une par une
> - **À l’écran :** en-tête `Correction 1 sur 2 · Le port` ; paragraphe de contexte, puis deux blocs libellés `Texte actuel` et `Proposition de Carla`. En bas, dans la zone du pouce : `Refuser`, `Accepter`, et le lien discret `Passer`. Un balayage horizontal change de correction, **il ne l’accepte ni ne la refuse**. Après une décision, message `Correction acceptée · Annuler`, puis passage à la suivante.
> - **Problème réglé :** absence d’avant/après et de contexte, actions bulk trop exposées.
> - **Coût/risque :** le traitement une par une peut ralentir les très gros lots ; conserver « Tout accepter/refuser » dans `…`, avec une confirmation indiquant leur nombre. L’annulation est indispensable.
> - **Quand :** **dès maintenant sur le site**.
> 
> ### 6. Ancrer les commentaires dans le texte
> - **À l’écran :** dans `Revue › Commentaires`, chaque ligne montre une citation `« … »`, le chapitre, l’auteur et l’état. Un appui ouvre le fil en plein écran ; le champ `Répondre` se place au-dessus du clavier et `Résoudre` dans l’en-tête. Les fils résolus proposent `Rouvrir`.
> - **Problème réglé :** le commentaire de `06-commentaires.png` peut concerner n’importe quel passage sans que cela soit visible.
> - **Coût/risque :** un appui supplémentaire pour lire le fil ; éviter de résoudre accidentellement sans possibilité d’annulation.
> - **Quand :** **dès maintenant sur le site**.
> 
> ### 7. Rendre la portée et le consentement de Margo concrets
> - **À l’écran :** depuis « Revue », bouton `Demander à Margo`. L’écran affiche `Portée : paragraphe sélectionné`, `chapitre courant` ou `Tout le document · 555 signes`, sans présélectionner silencieusement tout le manuscrit. Sous le champ : `Margo fera des propositions ; rien ne sera appliqué sans votre accord.` Le bouton devient `Demander une proposition`, et hors connexion il est désactivé avec `Connexion requise`.
> - **Problème réglé :** la puce ambiguë « SUR TOUT LE TEXTE » de `07-margo.png`.
> - **Coût/risque :** sélection de portée plus complexe sur téléphone, latence et coût d’envoi de longs textes ; ne pas transformer cela en chat permanent.
> - **Quand :** **dès maintenant sur le site**.
> 
> ### 8. Placer la barre d’écriture juste au-dessus du clavier
> - **À l’écran :** clavier ouvert, barre fixe directement au-dessus : `Aa`, `B`, `I`, `Note`, `…`, puis le libellé `Terminé` à droite. Le curseur et la ligne courante restent visibles ; « Corriger » quitte cette barre de formatage pour revenir au sélecteur de mode. `Terminé` ferme le clavier et revient à la lecture.
> - **Problème réglé :** commandes hautes et coche sans libellé de `11-ecriture-clavier-ouvert.png`.
> - **Coût/risque :** la barre réduit la hauteur utile ; `visualViewport`, rotations et zones de sécurité iOS demanderont des tests réels. BlockNote et ProseMirror restent en place.
> - **Quand :** **version web possible maintenant**, reprise et durcissement dans l’appli.
> 
> ### 9. Faire du panneau « Aa » une feuille, pas un mur de styles
> - **À l’écran :** feuille ancrée en bas, au-dessus de la barre d’écriture, limitada à environ 40 % de la zone visible et sans repousser le document. Affichage initial : `Paragraphe`, `Titre 1`, `Titre 2`, `Citation`, `Liste à puces` ; `Plus de styles` révèle les autres. Le style courant est coché.
> - **Problème réglé :** la densité de `12-panneau-Aa.png` et le « Titre » redondant.
> - **Coût/risque :** les styles avancés sont moins visibles ; ne pas les supprimer sans audit, et conserver leur accès complet sur iPad et ordinateur.
> - **Quand :** **dès maintenant sur le site**.
> 
> ### 10. Réduire le menu « … » à des groupes compréhensibles
> - **À l’écran :** groupe `Document` : `Partager`, `Rechercher et remplacer`, `Exporter…`, `Dupliquer`, `Ajouter aux favoris` ; groupe `Affichage` : `Taille du texte`, `Afficher les suggestions`. Fusionner « Copier le lien » dans « Partager » et isoler `Supprimer` tout en bas avec confirmation. Conserver l’information `555 signes` dans les informations du document, sans introduire de pages.
> - **Problème réglé :** le menu-fleuve de `08-menu-actions.png`.
> - **Coût/risque :** quelques actions rares deviennent moins découvrables ; c’est un arbitrage assumé en faveur des tâches fréquentes.
> - **Quand :** **dès maintenant sur le site**.
> 
> ### 11. Clarifier l’écran de partage
> - **À l’écran :** un seul bouton principal `Inviter` ; remplacer le `OK` rouge par `Terminé` en haut à droite. Capitaliser les rôles et ajouter une phrase reprenant **leurs permissions réelles**. Remplacer `Personne (lien fermé)` par `Accès par lien : Désactivé`, et ne proposer « Copier le lien » que lorsque le lien est effectivement utilisable.
> - **Problème réglé :** ambiguïtés de `09-partager.png`, y compris la gestion des courriels longs.
> - **Coût/risque :** les explications de rôles doivent rester synchronisées avec le backend ; ne pas laisser croire qu’un lien désactivé peut être copié utilement.
> - **Quand :** **dès maintenant sur le site**.
> 
> ### 12. Séparer strictement connexion de développement et connexion publique
> - **À l’écran :** en production, seulement le logo, `Connexion`, le champ de courriel, `Recevoir un lien de connexion` et les liens légaux, avec environ 20–24 px de marge. Après envoi : `Consultez votre messagerie pour ouvrir votre lien.` Le formulaire de développement reste conditionné à l’environnement de développement.
> - **Problème réglé :** la double connexion et les contenus collés aux bords de `14-connexion.png`.
> - **Coût/risque :** un lien ouvert sur un autre appareil ne doit pas promettre une reconnexion automatique ; le message devra expliquer ce cas sans inventer un code ou un mot de passe.
> - **Quand :** **mise en page sur le site maintenant** ; retour dans l’appli traité avec les liens universels de la proposition 3.
> 
> ## 4. Ce que j’écarterais
> 
> - **Notifications push, relances, séries et objectifs quotidiens.** Je conserverais le résumé unique du matin ; les compteurs de « Revue » décrivent un travail présent, ils ne doivent pas devenir des relances.
> - **Une réécriture native de l’éditeur ou un second éditeur mobile.** BlockNote/ProseMirror restent le cœur commun.
> - **Une barre permanente de cinq onglets.** Elle volerait de la hauteur et donnerait une importance égale à des tâches très inégales.
> - **Accepter ou refuser par geste seul.** Les balayages peuvent naviguer ; une décision sur le texte doit rester un bouton explicite et annulable.
> - **Un chat Margo permanent, un agent autonome ou l’acceptation automatique.** Margo reste une demande ponctuelle produisant des propositions arbitrables.
> - **Pagination, temps de lecture, widgets, Apple Watch, Siri, numérisation et intégrations de clouds.** Rien de tout cela ne sert directement les scénarios prioritaires.
> - **La promesse de toute la bibliothèque hors ligne ou de présence en direct sur téléphone.** Le hors ligne couvre les documents déjà ouverts ; les curseurs distants et avatars de présence n’apportent ici que du bruit.
> 
> ## 5. Ordre de réalisation recommandé
> 
> 1. **Corriger d’abord les risques sur le site :** écrans pleins, retour visible, modes explicites, lecture sans édition accidentelle, avant/après des corrections et annulation.
> 2. **Mener en parallèle deux prototypes techniques :** clavier/`visualViewport` et hors ligne collaboratif avec politique de conflit. Ne pas maquetter des états que la technique ne peut pas tenir.
> 3. **Construire ensuite le parcours complet sur le site :** accueil Documents, Revue unifiée, commentaires, Margo, barre d’écriture, feuille « Aa », puis nettoyage des menus, du partage et de la connexion.
> 4. **Tester sur de vrais iPhone les scénarios supposés :** relire hors ligne, accepter/refuser/annuler, répondre à un commentaire, corriger une phrase clavier ouvert, noter une idée, importer/exporter et ouvrir le lien de connexion — avec VoiceOver et différentes tailles de texte.
> 5. **N’envelopper dans Capacitor qu’ensuite :** stockage hors ligne validé, feuilles natives, Fichiers, liens universels et zones de sécurité ; vérifier aussi l’absence de régression sur iPad et ordinateur. Je ne soumettrais pas à Apple une simple coque attendant encore ces capacités.
### Mistral, après débat

> Je retire mes objections sur les conflits Yjs, le formulaire de développement et la barre dans Safari : tes faits corrigent mes suppositions.
> 
> **A — Ta feuille l’emporte.** Le texte réel est le meilleur contexte et évite une recopie à synchroniser ; je demande seulement une hauteur ajustable et un défilement qui place le passage dans la zone visible. Le clavier pourra également étendre la feuille pour **Margo**, pas seulement pour répondre à un commentaire.
> 
> **B — Je change d’avis pour ta barre basse.** Elle reprend les mots existants, reste accessible au pouce et son masquage au défilement préserve la lecture. Je limiterais les nombres aux corrections et commentaires réellement en attente : pas de badge sur Plan ou Margo, et réapparition au défilement vers le haut.
> 
> **C — Je garde également ton appui pour éditer.** Toucher directement la phrase est plus rapide à une main que d’atteindre un crayon, et un clavier ouvert par erreur coûte surtout un geste pour le fermer. Il faut en revanche un mode courant visible, « Terminé », et ni le défilement ni l’appui long ne doivent déclencher l’édition ; les corrections d’autrui restent visibles en Éditer.
> 
> **D — Je tiens bon sur les modes.** Éditer et Corriger n’ont pas le même effet sur le texte : leur état courant ne doit pas être caché dans « … ». Je cède sur la forme : une pastille compacte, pas nécessairement « Lire ▾ » si cela écrase les titres longs.
> 
> **E — La capture rapide est sous-spécifiée.** Où atterrit la note, et comment crée-t-on toujours un document ? Je conditionne « + » à une destination existante « Notes rapides », consultable et déplaçable, distincte de « Nouveau document » ; sinon je l’écarte. Je ne signerais pas non plus le code à 6 chiffres sans échec mesuré du lien : les liens universels d’abord, car le code double le parcours et la surface de sécurité.
> 
> ## Liste commune — téléphone uniquement
> 
> ### Sur le site dès maintenant
> 1. Remplacer les tiroirs par « Documents » puis « Document », avec « ‹ », glissement depuis le bord et reprise de la position de lecture.
> 2. En lecture, afficher une barre basse auto-masquée « Plan / Corrections / Commentaires / Margo », avec seulement les compteurs de travail en attente.
> 3. Ouvrir la revue dans une feuille ajustable qui laisse le passage réel visible et défilé au bon endroit au-dessus d’elle.
> 4. Arbitrer les corrections une par une avec auteur, avant/après, « Refuser », « Accepter » et « Annuler ».
> 5. Conserver l’appui pour éditer tout en rendant le mode courant visible et le retour à « Lire » immédiat.
> 6. Limiter « Aa » à cinq styles avec « Plus » et grouper « … », sans y cacher le mode courant.
> 7. Faire du « + » une capture dans « Notes rapides », distincte de « Nouveau document ».
> 8. Suivre Dynamic Type et n’annoncer comme disponibles hors ligne que les documents réellement présents dans le cache.
> 
> ### Dans l’appli seulement
> 9. Poser la barre d’écriture au-dessus du clavier avec « Terminé » et le curseur visible, tandis qu’elle reste en haut sur le site.
> 10. Utiliser les feuilles natives, Fichiers et les liens universels pour exporter ou envoyer PDF, Word et lien, importer un Word et rouvrir le bon document, sans confondre envoi de fichier et permissions de partage.
> 
> **Si je dois en retirer une : la 7, la note rapide**, tant que sa destination et son rangement ne sont pas validés ; la relecture passe avant.