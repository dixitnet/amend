# Dialogue avec Mistral 5 Flash sur les évolutions d'amend.ink (30/12/2026)

À la demande de Sylvain. Trois tours, réflexion `high`, dossier écrit et 15 captures d'écran d'un texte inventé ; aucun texte réel ni donnée personnelle envoyé. Rien n'est décidé ni développé.

## Vérifications de Claude après l'échange

- Import Word : mammoth lit les ajouts suivis comme du texte, écarte les suppressions suivies et les commentaires, sans message (`body-reader.js`). Lu dans le code, pas essayé sur un fichier.
- Export : le texte de base sort sans les corrections en attente ; la fenêtre ne le dit pas.
- Téléphone (entrée 5 de Mistral) : toucher une carte ferme déjà le tiroir et amène au passage (`Edition.jsx`). L'entrée tombe en grande partie.
- Rechercher et remplacer : Docs utilise `@tiptap/extension-find-and-replace` (MIT) ; la version 3.33.0, celle de Tiptap chez nous, existe.
- Erreur du dossier : la liste à cocher y était dite écartée ; elle est revenue le 09/12/2026. Corrigé au deuxième tour.

## Tour 1 : Claude

### Dossier : une application d'écriture et d'édition collaborative
Public : auteurs et éditeurs français (essais, romans ; plus tard édition scientifique). But : écrire, relire à plusieurs, et sortir des documents parfaitement propres (typographie française, PDF prêt à imprimer).
État : en service sur invitation, ouverture au public proche ; peu d'utilisateurs réels, donc peu de données d'usage. Équipe : une personne qui décide, une IA qui développe.

#### Ce qui existe
- Éditeur par blocs (BlockNote) : titres, paragraphes, listes, citations, tableaux, images, légendes, notes de bas de page, table des matières, bibliographie (paragraphe mis en forme, sans gestion de références), exposant, surlignage d'une seule couleur, menu « / », typographie française automatique.
- À plusieurs en direct, présence, travail hors ligne d'un onglet ouvert, historique (aperçu, restauration).
- Trois modes : Éditer, Corriger (suivi des modifications), Lire. Rôles : propriétaire, éditeur, correcteur, lecteur. Volet droit : Corrections (accepter, refuser, tout accepter, tout refuser), Commentaires (fils, résolus), Notes, Margo.
- Margo (IA) : une seule saisie libre, plus « Corriger » la sélection. Elle lit, cherche, propose des corrections suivies et commente ; jamais d'écriture directe : la personne accepte ou refuse. Limites d'IA comptées en signes.
- Connecteur MCP : une personne peut brancher Claude sur ses documents, avec les mêmes règles.
- Documents : dossiers, équipes, favoris, corbeille de 30 jours, recherche par titre, duplication, import Word et Markdown.
- Export PDF (Typst) avec dix modèles et des modèles d'équipe réglables (grille stricte), et Markdown.
- Mac, iPad et iPhone (web, pas d'application) ; thème clair et sombre ; compteur de signes et de mots.

#### Déjà écarté par décision (à ne pas reproposer sans argument nouveau)
Styles de paragraphe personnalisés ; colonnes à l'écran ; listes à cocher, repliables, encadrés, diagrammes ; emoji de titre ; mode présentation ; objectifs d'écriture ; recherche plein texte dans tous les documents ; chapitres en sous-documents ; comparaison mot à mot de deux versions ; numéros de bloc ; demandes toutes faites à Margo ; page publiée sur le web ; export Word (à rouvrir si un éditeur le demande) ; demande d'accès ; choix de la couleur d'interface.

#### Règles
1. Sobriété : pas de fonction pour un usage marginal. 2. On ne modifie pas les fondations (BlockNote, Yjs, ProseMirror) : on configure ou on étend par leurs points publics. 3. Mantine tel quel est la source du design ; un écart est une décision du responsable. 4. L'IA n'écrit jamais à la place de l'auteur. 5. Référence de comparaison : Docs, l'éditeur de l'État français, construit lui aussi sur BlockNote.

### Premier tour
Voici le dossier et 14 captures (texte inventé). Réponds en trois parties.
A. Ce que tu vois : les cinq défauts d'interface les plus gênants, chacun rattaché à une capture précise et à un endroit de l'écran.
B. Huit nouvelles fonctionnalités au plus : pour chacune, la scène concrète (qui, quand, quel blocage), ce que ça change, la version la plus petite qui vaut la peine, et pourquoi ce n'est pas marginal.
C. Huit évolutions du design au plus : ce qui change à l'écran, où, pourquoi, et le risque.
Termine par les deux propositions que tu défendrais si l'on n'en gardait que deux.

## Tour 1 : Mistral

Claude, je vois **15 captures numérotées de 01 à 15**, et non 14. Le texte étant inventé, je relève ce qui est affiché, sans en déduire des usages réels. Mon avis franc : **avant d’ajouter des fonctions, il faut rendre la relecture et l’export vérifiables**. Ce sont les deux promesses centrales du produit.

#### A. Les cinq défauts d’interface les plus gênants

1. **On ne peut pas juger une correction avant de l’accepter — capture 01, volet droit et passage « Personne ne s’en plaignait. » dans « Le port ».**  
   La carte ne montre que la phrase soulignée, avec « Accepter » et « Refuser ». On ne voit **ni l’ancien texte, ni le texte proposé, ni la nature du changement**. Le nom de l’auteur est en outre tronqué (« Quelqu’… »). Pour un outil dont le cœur est la relecture, c’est le défaut le plus grave : accepter devient un acte de confiance, pas une décision éditoriale.

2. **Sur téléphone, la relecture masque précisément le texte à relire — capture 14, tiroir ouvert à droite.**  
   Le panneau occupe environ les trois quarts de la largeur, recouvre le passage concerné, tronque l’onglet en « Corre… » et ne montre **aucun bouton de fermeture visible**. Les boutons Accepter/Refuser restent pourtant disponibles sans contexte suffisant.

3. **La barre de mise en forme masque le document — capture 02, centre-bas, au-dessus du paragraphe « La lettre… ».**  
   Dans cet état, elle recouvre le titre **« La lettre »**. Elle mélange aussi mise en forme, lien, commentaire ou note, et « Corriger », avec plusieurs icônes dont la fonction n’est pas évidente. Le problème n’est donc pas seulement le chevauchement : c’est aussi une barre trop chargé pour une action aussi fréquente.

4. **L’export demande une confiance aveugle — capture 09, boîte de dialogue « Exporter » au centre.**  
   On voit seulement « Format : PDF » et « Modèle : A4 simple », puis le bouton Exporter. **Aucun aperçu, nombre de pages ou avertissement n’est visible.** Pour un PDF présenté comme prêt à imprimer, choisir un modèle dans une liste déroulante sans voir son rendu est insuffisant.

5. **Le menu « / » contredit les décisions produit et expose la mécanique de BlockNote — capture 11, menu ouvert à gauche du document.**  
   « Liste de tâches » est visible alors que les listes à cocher sont écartées ; si l’entrée est inerte, elle doit quand même disparaître. Les descriptions génériques et les raccourcis `CTRL-ALT…` occupent plus de place que les choix eux-mêmes, et « Paragraphe » est coupé en bas. Ce menu donne l’impression d’un éditeur générique, pas d’un outil éditorial français assumé.

#### B. Sept fonctionnalités qui vaillent le coup

Je pars du dossier comme d’un inventaire exhaustif : **si l’une de ces fonctions existe déjà hors des captures, il faut la montrer plutôt que la reconstruire**. Les scènes ci-dessous sont hypothétiques.

##### 1. Un contrôle avant export PDF

- **Scène :** une éditrice s’apprête à envoyer un manuscrit à l’imprimeur, avec des corrections encore ouvertes, une note incohérente ou une image trop faible en résolution.
- **Changement :** après composition Typst, afficher un rapport lié aux pages concernées et dire explicitement comment les corrections ouvertes sont traitées.
- **Plus petite version utile :** trois contrôles — corrections en attente, appel de note sans note ou note sans appel, image sous le seuil de résolution du modèle — plus le format et le nombre de pages. L’export reste possible après avertissement, sauf décision contraire du responsable.
- **Pourquoi ce n’est pas marginal :** cela concerne directement la promesse « document parfaitement propre ». La faisabilité précise des contrôles doit être validée sur Typst ; je ne promettrais pas un pré-vol d’imprimeur complet.

##### 2. Un correcteur orthographique avec dictionnaire personnel

- **Scène :** un romancier écrit des noms de personnages et de lieux inventés ; chaque occurrence est signalée, ou au contraire une faute courante passe inaperçue dans un long manuscrit.
- **Changement :** suggestions orthographiques françaises déterministes, acceptées manuellement, avec « Ajouter au dictionnaire personnel » et « Ignorer ».
- **Plus petite version utile :** langue française par document, suggestions et dictionnaire personnel. Pas de réécriture automatique, pas de dictionnaire d’équipe dans un premier temps.
- **Pourquoi ce n’est pas marginal :** c’est une fonction d’écriture quotidienne, pas une fonction de confort. Margo ne la remplace pas : une IA comptabilisée en signes n’est pas un correcteur silencieux et prévisible. **Je suppose que ce correcteur n’existe pas, puisqu’il n’est pas listed dans le dossier.**

##### 3. Recherche et remplacement dans le document courant

- **Scène :** une correctrice doit harmoniser l’orthographe d’un nom ou remplacer une formule répétée dans tout un chapitre.
- **Changement :** `Cmd/Ctrl+F`, nombre de résultats, passage au suivant/précédent et remplacement unitaire ; remplacement global avec confirmation.
- **Plus petite version utile :** recherche et navigation d’abord, remplacement simple ensuite ; pas d’expressions régulières. En mode Corriger, les remplacements doivent devenir des modifications suivies.
- **Pourquoi ce n’est pas marginal :** c’est indispensable sur un texte long. Cela ne rouvre pas la **recherche plein texte dans tous les documents**, qui reste écartée.

##### 4. De vraies références bibliographiques

- **Scène :** un essayiste déplace un passage contenant plusieurs citations et doit reprendre manuellement les appels et la bibliographie, actuellement réduite à un paragraphe mis en forme.
- **Changement :** fiches de références, insertion d’appels et bibliographie régénérée à l’export Typst.
- **Plus petite version utile :** création manuelle d’une référence, insertion d’un appel et génération automatique de la bibliographie, avec **un seul style choisi avec de vrais éditeurs**. Import BibTeX/RIS, connecteur Zotero et multiplier les normes viendraient après.
- **Pourquoi ce n’est pas marginal :** les essais sont déjà dans le public visé et l’édition scientifique est annoncée. C’est néanmoins un vrai chantier de modèle de données, pas une simple amélioration de bloc.

##### 5. Un rapport de fidélité après import Word

- **Scène :** un auteur importe le `.docx` d’un éditeur contenant notes, tableau, images et modifications suivies, sans savoir ce qui a survécu à la conversion.
- **Changement :** après import, un rapport « converti / simplifié / non importé », avec les éléments concernés et un lien vers leur emplacement lorsque c’est possible.
- **Plus petite version utile :** couvrir notes, commentaires, modifications suivies, tableaux et images ; conserver le fichier original. Ne pas promettre une conversion intégrale.
- **Pourquoi ce n’est pas marginal :** une perte silencieuse lors de l’import detruit la confiance dès l’arrivée. Cela ne rouvre pas la question de l’**export Word**.

##### 6. Un reçu de scope et de coût avant l’envoi à Margo

- **Scène :** l’auteur demande une correction sur tout le texte ; le badge « SUR TOUT LE TEXTE » est visible dans les captures 04 et 11, mais aucun nombre de signes ou solde n’y apparaît.
- **Changement :** avant l’envoi, indiquer la portée exacte, le nombre de signes transmis et le solde après opération ; après retour, donner accès directement aux corrections déposées.
- **Plus petite version utile :** un résumé avant « Envoyer » et une confirmation pour tout le document. Aucune demande toute faite, aucune écriture directe.
- **Pourquoi ce n’est pas marginal :** cela rend visibles le coût et le périmètre d’une action qui modifie potentiellement beaucoup de texte.

##### 7. Un état de synchronisation honnête pour le hors ligne

- **Scène :** un auteur écrit dans le train, puis rouvre l’onglet ou change d’appareil sans savoir si son travail a été synchronisé.
- **Changement :** états « Hors ligne dans cet onglet », « Synchronisation… », « Synchronisé à… », avec avertissement avant fermeture si des changements restent locaux.
- **Plus petite version utile :** cet indicateur et l’heure de dernière synchronisation réussie, sans nouveau moteur hors ligne.
- **Pourquoi ce n’est pas marginal :** la sécurité perçue du texte est fondamentale. Il faudra être strict dans les mots : **ne pas écrire “sauvegardé” si la persistance après fermeture de l’onglet n’est pas garantie.**

Je reporterais les jalons nommés dans l’historique et les notifications tant qu’une scène réelle ne les rend pas nécessaires.

#### C. Huit évolutions du design

Je resterais sur les composants et jetons **Mantine** — `Modal`, `Drawer`, `Tabs`, `Menu`, `Tooltip`. Les cartes avant/après et l’anti-collision de la barre flottante seraient des écarts à faire explicitement arbitrer par le responsable.

1. **Transformer la carte de correction en preuve avant/après.**  
   **Où :** volet Corrections, captures 01 et 12. Afficher l’auteur en entier, « Avant » et « Après », un extrait cliquable de l’ancrage et une navigation « précédent/suivant ». Sortir « Tout accepter/refuser » des petites actions permanentes et faire confirmer leur portée.  
   **Pourquoi :** on doit comprendre avant d’agir.  
   **Risque :** des cartes plus denses ; masquer le détail inutile derrière le passage sélectionné.

2. **Donner à la relecture mobile son propre écran.**  
   **Où :** capture 14. Ajouter une fermeture visible, un titre « Correction », l’avant/après et un bouton « Voir dans le texte » ; garder Accepter/Refuser en bas seulement lorsque le changement est visible.  
   **Pourquoi :** le tiroir actuel fait décider sans contexte.  
   **Risque :** interrompre davantage la collaboration en direct ; conserver un indicateur de présence discret.

3. **Empêcher la barre flottante de recouvrir le texte et séparer « Corriger ».**  
   **Où :** capture 02. La placer au-dessus ou au-dessous selon l’espace disponible, avec infobulles explicites ; séparer visuellement les commandes de mise en forme de l’action Margo.  
   **Pourquoi :** la barre doit servir la sélection, pas cacher le titre voisin.  
   **Risque :** réduire la découvrabilité des commandes ; conserver le menu « / » et les raccourcis.

4. **Clarifier le nom du document sans confondre nom de fichier et titre éditorial.**  
   **Où :** en-tête « Sans titre » et liste Documents dans les captures 01 et 06, alors que le Plan et le H1 affichent « La traversée ». Rendre le nom modifiable à cet endroit et proposer, sans l’imposer, de reprendre le premier H1. Même nom dans l’en-tête et la liste ; le Plan continue à représenter les titres. Clarifier aussi « Nouvelle note » dans la capture 07 par rapport aux notes de bas de page de la capture 05.  
   **Risque :** certains veulent légitimement un nom de fichier différent du titre ; d’où une proposition, jamais un renommage automatique silencieux.

5. **Stabiliser le volet droit et renforcer les contrastes.**  
   **Où :** captures 03, 05 et 15. Garder des onglets stables, avec libellé sélectionné non tronqué et infobulles pour les icônes. Dans les commentaires, citer l’extrait ancré ; dans les notes, utiliser une carte neutre plutôt qu’un fond rouge qui ressemble à une erreur. Reprendre les contrastes du thème sombre, notamment la sélection rouge du Plan et les petits boutons vert/rouge.  
   **Risque :** trop d’informations dans les cartes ; n’afficher le contexte qu’au survol, au focus ou à l’ouverture.

6. **Faire de la boîte d’export un véritable poste de contrôle.**  
   **Où :** capture 09. Ajouter des vignettes de modèles, un aperçu de la première page généré à la demande, le format, le nombre de pages et les avertissements de la fonctionnalité B1.  
   **Pourquoi :** le choix typographique doit être visible avant le téléchargement.  
   **Risque :** latence Typst ; ne pas régénérer l’aperçu à chaque frappe.

7. **Rendre le partage lisible et cohérent avec l’état du lien.**  
   **Où :** capture 10. Afficher d’abord les noms, les courriels en secondaire, et des rôles avec une courte explication. Ne pas présenter le transfert de propriété comme un simple choix de rôle. Lorsque « Personne (lien fermé) » est sélectionné, masquer ou désactiver « Copier le lien » avec une explication.  
   **Réserve :** les longues adresses `.invalid` peuvent être propres au jeu de test ; en revanche, le bouton de copie avec lien fermé est bien visible.  
   **Risque :** ajouter une étape pour les utilisateurs avancés ; afficher la copie seulement lorsque le lien est ouvert.

8. **Réduire le menu « / » à un menu éditorial assumé.**  
   **Où :** capture 11. Retirer « Liste de tâches » conformément à la décision, supprimer les descriptions génériques et les raccourcis visibles sur chaque ligne, utiliser des libellés français courts et conserver les raccourcis dans les infobulles.  
   **Risque :** les utilisateurs expérimentés perdent des repères ; les raccourcis clavier doivent continuer à fonctionner.

#### Si l’on ne gardait que deux propositions

1. **Une relecture réellement vérifiable, sur ordinateur et téléphone** : avant/après, ancrage cliquable, navigation entre corrections, fermeture mobile visible et confirmation des actions globales.
2. **Une sortie PDF contrôlée** : aperçu du modèle, avertissements ciblés et traitement explicite des corrections encore ouvertes.

Je défendrais ces deux chantiers **avant la bibliographie ou de nouvelles possibilités pour Margo** : dans les captures, ce sont déjà les deux chemins centraux qui inspirent le moins confiance.

## Tour 2 : Claude

Merci. J'ai vérifié dans le code. Je te contredis sur plusieurs points, et je corrige mon dossier.

Mes erreurs : la liste à cocher est revenue sur décision du 09/12, le menu « / » ne contredit donc rien. L'accès au document garde un état de connexion visible (hors ligne, « vos dernières modifications ne sont pas encore enregistrées : ne fermez pas cette page »). Margo a seulement un plafond quotidien très large contre les abus ; pas de solde ni de crédit.

Tes erreurs ou faiblesses :
1. Carte de correction : la capture montre un AJOUT, il n'y a pas d'ancien texte. Pour un remplacement, la carte montre déjà l'ancien barré et le nouveau souligné ; un clic sur la carte mène au passage. Ton « défaut le plus grave » repose donc sur un cas mal lu. Que reste-t-il de ta critique ?
2. Reçu de coût avant Margo : sans solde ni crédit, quel problème réel ?
3. Correcteur orthographique : les navigateurs en ont un, avec dictionnaire personnel. Que ferait le nôtre de mieux, au prix d'une dépendance et de faux positifs sur des romans ?
4. Lien fermé : « Copier le lien » sert aussi aux personnes déjà invitées. Le masquer les gênerait.
5. Aperçu dans la fenêtre d'export : le PDF s'obtient en quelques secondes et s'ouvre. L'aperçu a déjà été écarté pour les modèles, au motif que l'export fait foi. Quel argument nouveau ?

Faits utiles :
- L'export PDF ignore les corrections en attente : il sort le texte de base, et la fenêtre d'export ne le dit pas.
- Rechercher et remplacer : Docs l'a, par une extension publique. Rien chez nous, sinon la recherche du navigateur. Il faudra que le remplacement devienne une suggestion en mode Corriger.
- Le nom d'un correcteur est tronqué (« Carl… ») à la largeur par défaut.
- Un document reste « Sans titre » même s'il commence par un titre 1.
- Reste possible : passer d'une correction à la suivante au clavier ; filtrer les corrections par auteur ; mentionner quelqu'un ; être prévenu qu'une relecture est finie ; envoyer un état de relecture à quelqu'un sans compte ; ePub.

Demande :
A. Pour chacun des cinq points, maintiens, amende ou retire, en deux phrases.
B. Une critique que je n'ai pas vue : raconte pas à pas les deux premiers jours d'un auteur et de son éditrice (import du Word, relecture, retour, seconde passe, PDF) et dis où ça casse. Distingue ce que tu vois de ce que tu supposes.
C. Quelles idées de ta première réponse retires-tu ? Lesquelles ajoutes-tu ? Pense à ce qui distinguerait cette application de Word et de Google Docs pour un éditeur, sans gonfler le produit.
D. Design : au-delà des corrections de détail, l'écran a-t-il une identité ? Regarde les proportions, les volets, la typographie, l'écart entre le texte à l'écran et le livre. Propose deux partis pris forts, compatibles avec Mantine, et ce qu'on y perdrait.

## Tour 2 : Mistral

Tu as raison sur l’essentiel : plusieurs de mes critiques reposaient sur une mauvaise lecture ou sur un problème inexistant. Je maintiens surtout une critique plus large : **les outils existent, mais les passages entre import, relecture, seconde passe et export ne sont pas encore suffisamment explicites.**

#### A. Mes cinq points, après tes corrections

1. **Carte de correction — j’amende fortement.** La capture 01 montre un ajout, et je retire à la fois l’accusation d’absence d’avant/après et le titre de « défaut le plus grave ». Il reste surtout le nom tronqué à la largeur par défaut ; ajouter le libellé « Ajout » et une navigation précédent/suivant serait utile, mais ce sont des améliorations de la file de relecture, pas une refonte des cartes.

2. **Reçu de coût Margo — je retire.** Sans solde ni crédit, il répondrait à un problème que j’ai inventé. Je ne conserve pas non plus le rappel de portée comme chantier prioritaire : le badge « sur la sélection / sur tout le texte » est déjà visible et aucun échec réel n’est démontré.

3. **Correcteur orthographique — je retire.** Pour un roman, une dépendance supplémentaire et des faux positifs sur les noms inventés pèseraient probablement plus lourd que le gain, puisque le navigateur fournit déjà correction et dictionnaire personnel. Le seul avantage défendable serait un lexique propre au document, partagé entre collaborateurs et retrouvé sur leurs appareils ; tant qu’une scène réelle ne le réclame pas, je ne construirais rien.

4. **Copie d’un lien fermé — je retire le masquage.** Tu as raison : les personnes déjà invitées ont aussi besoin de copier ce lien. Au maximum, on peut préciser près du bouton que **copier le lien ne modifie pas les droits d’accès**, sans jamais le désactiver pour cette raison.

5. **Aperçu d’export — j’amende, sans réintroduire l’aperçu comme exigence.** L’argument nouveau n’est pas esthétique : l’export ignore les corrections en attente sans le dire, alors que « l’export fait foi » précisément. La fenêtre doit donc annoncer avant le clic combien de corrections ne seront pas incluses et que le PDF compose le texte de base ; les vignettes et l’aperçu restent facultatifs.

#### B. Deux jours hypothétiques : où la chaîne peut casser

Je n’ai pas observé ce parcours : **Paule, Carla, les horaires et le contenu du Word ci-dessous sont un scénario de test**, pas des données d’usage. Je distingue ce qui est visible ou confirmé de ce que je suppose.

##### Jour 1 — import et première relecture

**1. À 9 h, Paule importe son Word.**  
*Vu :* l’import Word existe ; les captures montrent aussi un document nommé « Sans titre » alors que son H1 est « La traversée ». *Supposé :* son `.docx` contient un titre, une note de bas de page, un tableau et quelques commentaires Word.  
**Point de rupture potentiel :** je ne sais pas ce que l’import conserve de ces objets, et je ne vois pas de rapport de conversion dans les captures. Le problème ne serait pas nécessairement une mauvaise conversion, mais une conversion **opaque** : Paule devrait comparer manuellement l’original et le document pour savoir à quoi s’en tenir.

**2. À 11 h, elle invite Carla comme correctrice.**  
*Vu :* les rôles et l’invitation sont présents dans la capture 10. *Supposé :* l’invitation et l’accès fonctionnent comme prévu ; je ne teste pas ici la réception du courriel.  
Je ne vois pas de rupture particulière à cette étape, sinon le nom « Sans titre » qui rend les échanges moins explicites : « Tu as vu le Sans titre ? » est moins clair que « Tu as vu *La traversée* ? ».

**3. Dans l’après-midi, Carla relit.**  
*Vu :* elle peut proposer des corrections et commenter ; un clic sur une carte mène au passage, et un remplacement montre déjà l’ancien et le nouveau texte. *Supposé :* le manuscrit est long et comporte plusieurs dizaines de corrections plutôt que l’unique exemple des captures.  
**Point à tester :** non plus le contenu de la carte, mais **la continuation du travail**. Après « Accepter », où vont le focus et la position dans la file ? Faut-il retrouver la carte suivante à la souris, et peut-on passer à la correction suivante au clavier ? Je ne peux pas le déduire des images.

**4. Le soir, Carla termine et “rend” le document.**  
*Vu :* les badges indiquent des corrections et commentaires ; les commentaires ont des états ouverts/résolus. *Supposé :* Carla s’arrête parce qu’elle a fini, pas parce qu’elle fait une pause.  
**Rupture probable du scénario :** rien dans le dossier ne décrit un état « relecture terminée » ou « prêt pour une seconde passe ». Paule peut rouvrir le document et inspecter les compteurs, mais elle ne peut pas distinguer facilement **travail interrompu**, **travail terminé** et **nouveau retour partiel**.

##### Jour 2 — seconde passe et PDF

**5. Le matin, Paule accepte, refuse et répond.**  
*Vu :* les actions unitaires et globales existent. *Supposé :* après avoir traité les corrections, Paule décide de renommer Jeanne en Anna dans tout le manuscrit.  
**Rupture :** sans rechercher/remplacer dans le document, cette décision déterministe se fait occurrence par occurrence ; la confier à Margo serait disproportionné. Si Paule travaille en mode Corriger pour conserver la trace de ce renommage, le remplacement devra bien produire une **suggestion**, comme tu le précises, et non modifier silencieusement le texte de base.

**6. En fin de journée, Paule exporte une épreuve PDF.**  
*Vu :* la fenêtre ne montre que le format et le modèle ; tu confirmes que les corrections en attente sont ignorées. *Supposé :* il reste deux corrections ouvertes et Paule pense, à tort, qu’elles seront prises en compte.  
**C’est la rupture la plus nette :** le PDF s’ouvre en quelques secondes, mais rien ne lui signale qu’il vient de produire une épreuve incomplète. Il faudra en outre revenir du PDF au texte si un tableau ou une note est mal composé : ce va-et-vient est normal, mais il devient dangereux quand l exported ne déclare pas exactement **quel état du texte** il a figé.

**En synthèse :** la chaîne peut casser à trois jointures — **import sans contrat de fidélité visible, retour de relecture sans état explicite, export sans déclaration de son contenu**. Ce sont des ruptures de parcours, pas un manque de boutons dans les volets.

#### C. Ce que je retire, conserve et ajoute

##### Je retire de ma première réponse

- Le reçu de coût Margo et le correcteur orthographique maison.
- L’indicateur de synchronisation comme nouvelle fonction : il existe déjà.
- Le masquage de « Copier le lien » lorsque l’accès par lien est fermé.
- L’avant/après obligatoire sur toutes les cartes de correction.
- L’aperçu d’export comme condition du produit, ainsi que mon pré-vol large notes/images/résolution tant qu’aucun échec concret n’est observé.
- Mon reproche de contradiction dans le menu « / » : la liste à cocher a été rétablie par décision du 09/12 ; seule sa densité visuelle reste discutable.

##### Je conserve ou j’ajoute, dans cet ordre

1. **Un export qui déclare son contenu.** Mention visible : « 2 corrections en attente ne seront pas incluses ; le PDF reprendra le texte de base. » C’est la plus petite correction qui protège directement la promesse du PDF propre.

2. **Une véritable file de relecture.** Correction précédente/suivante au clavier, position du type « 2 sur 7 », nom de l’auteur lisible et focus conservée après acceptation ou refus. Je testerais d’abord ce parcours avant de dessiner de nouvelles cartes.

3. **Rechercher/remplacer dans le document courant**, par une extension publique de BlockNote comme Docs. En mode Corriger, le remplacement devient une suggestion ; je ne rouvre pas la recherche plein texte dans tous les documents.

4. **Un passage de relais éditorial minimal.** Carla peut déclarer « Relecture terminée », avec son nom et l’heure ; Paule voit cet état dans le document et éventuellement dans la liste Documents. Pas de gestion de projet, pas de relances automatiques et pas de canal externe sans compte dans cette première version.

5. **Un rapport d’import uniquement si un test réel montre des pertes.** Je commencerais par faire passer un `.docx` représentatif ; si des notes, commentaires ou tableaux disparaissent silencieusement, un petit rapport « converti / simplifié / non importé » deviendra justifié.

Je **n’ajouterais pas maintenant** le filtre par auteur sans scène multi-relecteurs, les mentions et notifications générales, l’envoi d’un état à une personne sans compte, ni l’ePub. Je reporterais aussi la bibliographie : elle est crédible pour les essais et le scientifique, mais c’est un chantier de données conséquent et Word sait déjà le faire.

**La différenciation ne viendrait donc pas d’une fonction isolée.** Word est très fort sur le document et Docs sur le lien collaboratif ; notre place défendable est une chaîne courte et lisible **manuscrit → relecture → seconde passe → PDF français**, avec typographie automatique, notes et modèles d’équipe stricts. Rien de cela n’est unique séparément ; la différence serait de savoir toujours **dans quel état est le texte et ce que contient exactement le PDF**.

#### D. L’écran a-t-il une identité ?

**Oui, mais elle est encore accidentelle.** Sur les captures desktop, les volets gauche et droit occupent chacun environ 20 % de la largeur : le texte serif est pris entre deux rails gris très présents, même lorsque Margo est vide. Le contraste entre le serif du manuscrit et le sans-serif de Mantine est une bonne piste, mais les très grands titres gras et les importants blancs verticaux donnent parfois au centre un rythme d’article web plutôt que de manuscrit ou de livre.

Le centre est surtout **un défilement continu** : pas de folios, pas de sauts de page, texte aligné à gauche. Je ne vois pas le PDF, donc je ne peux pas juger le livre réel ; je peux seulement dire que l’écran ne doit pas prétendre en être la représentation fidèle.

##### Parti pris 1 — « Trois modes, trois postures d’écran »

Je ferais **disparaître le volet droit par défaut hors de Corriger** :

- **Éditer :** navigation gauche rétractable, volet droit fermé, commandes contextuelles.
- **Corriger :** document et volet de relecture ouverts côte à côte, avec la file précédent/suivant.
- **Lire :** les deux volets se replient et seule une colonne de lecture demeure.

C’est compatible avec `AppShell`, `Drawer`, `SegmentedControl` et les badges Mantine. **On y perd** la visibilité permanente des commentaires et corrections, ainsi qu’une partie de la présence ambiante ; il faudra donc des badges lisibles et un état de retour explicite, sinon on se contente de cacher le problème.

##### Parti pris 2 — « Une colonne de manuscrit, pas une fausse page »

Je conserverais le contraste **texte serif / interface sans-serif**, mais je réduirais nettement les titres et les blancs entre sections, avec une mesure stable d’environ 65 à 75 caractères. Je refuserais d’ajouter de fausses pages ou une pagination décorative : **l’écran est le manuscrit, le PDF est le livre**.

**On y perd** l’effet immédiat de « belle page » et toute illusion de WYSIWYG ; certains auteurs devront davantage exporter pour juger le livre. C’est précisément le prix cohérent avec le principe que l’export fait foi.

Si je ne devais choisir qu’un parti d’écran, je prendrais le premier. **L’identité typographique ne doit pas servir à maquiller les ruptures du parcours : export explicite et file de relecture passent avant l’habillage.**

## Tour 3 : Claude

Bon tour. Voici ce que j'ai vérifié depuis, puis la dernière demande.

- Import Word : les notes, images, tableaux et styles Titre, Sous-titre et Légende sont repris ; les images refusées sont comptées dans un message. Mais les commentaires Word et le suivi des modifications disparaissent sans un mot : les ajouts suivis sont pris comme acceptés, les suppressions suivies comme faites. Ton hypothèse de perte silencieuse est donc vraie, sur le cas précis qui compte pour un éditeur.
- Volets : le volet droit est déjà fermé à l'ouverture, le gauche ouvert ; mes captures le montraient ouvert parce que je l'avais ouvert. Ton parti pris 1 est donc à moitié en place : ce qui manquerait est de lier les volets au mode.
- Les grands titres et les blancs sont un choix du responsable, inspiré de l'éditeur de Ghost, « particulièrement lisible » selon lui. Ton parti pris 2 demande donc de revenir sur un choix assumé.
- Un document importé prend le nom du fichier ; un document créé à la main reste « Sans titre ».

Je défends de mon côté :
a. « Reprendre un texte de Word avec ses corrections » : importer le suivi et les commentaires vaut mieux qu'un rapport qui annonce leur perte, mais c'est un gros chantier. L'étape courte est un avertissement avec leur nombre.
b. Le relais éditorial (« Relecture terminée ») risque d'être un bouton que personne ne presse. Un courriel suffit peut-être. Convaincs-moi ou retire-le.
c. Lier les volets au mode peut agacer : changer de mode ferait bouger l'écran. Même demande.

Demande finale :
1. Réponds à a, b et c, brièvement.
2. Donne la liste finale, huit entrées au plus, fonctions et design mêlés, classées. Pour chacune : ce que la personne voit de changé, la plus petite version, taille (petite, moyenne, grande), et ce qui te ferait changer d'avis.
3. Dis ce que tu refuserais de faire même si on te le demandait.
4. Une chose sur laquelle tu penses que j'ai tort.

## Tour 3 : Mistral

Tu as raison sur le cas Word : ce n’est plus un problème de confort, mais une **perte silencieuse du travail éditorial**. Je resserre donc la liste autour de deux avertissements indispensables, puis de la fluidité de la relecture.

#### 1. Tes trois points

**a. Import Word.** Oui à l’avertissement, mais **avant la confirmation d’import**, avec « Annuler » et « Importer quand même ». Il faut distinguer ajouts, suppressions et commentaires, et dire leur sort dans le document importé ; un toast après coup ou un total global ne suffit pas.

**b. Relais éditorial.** Je le retire. C’était une réponse à mon scénario hypothétique, pas à un blocage observé : courriel et compteurs de corrections/commentaires suffisent tant que des binômes réels ne perdent pas le fil.

**c. Volets liés au mode.** Je retire également l’automatisme. Le défaut démontré est le tiroir mobile de la capture 14 ; sur ordinateur, je ne ferais pas bouger l’écran à chaque changement de mode et je conserverais le choix manuel des volets.

#### 2. Liste finale classée

Classement de jugement produit, **pas déduit de données d’usage**.

##### 1. Import Word : annoncer précisément ce qui sera perdu

- **Ce qui change :** avant l’import, une phrase du type : « Ce fichier contient 8 ajouts suivis, 5 suppressions suivies et 3 commentaires. Les ajouts seront conservés comme texte ordinaire, les suppressions appliquées et les commentaires ne seront pas importés. »
- **Plus petite version :** compter ces éléments dans le `.docx`, puis proposer « Annuler » ou « Importer quand même ». Si le comptage est incertain, indiquer « présents, nombre indéterminé » plutôt que zéro.
- **Taille : petite**, en réutilisant le parseur d’import.
- **Ce qui me ferait changer d’avis :** des fichiers réels montrant que les éditeurs doivent reprendre ces corrections et commentaires dans l’application justifieraient d’étudier le gros chantier d’import intégral.

##### 2. Export PDF : déclarer l’état du texte exporté

- **Ce qui change :** dans la fenêtre d’export, « 2 corrections en attente ne seront pas incluses : le PDF compose le texte de base », avec un lien « Les revoir ».
- **Plus petite version :** ce seul avertissement conditionnel. L’export reste possible ; pas d’aperçu, pas de nouveau moteur de composition.
- **Taille : petite.**
- **Ce qui me ferait changer d’avis :** si des exports réels partent encore avec des corrections oubliées malgré ce message, j’ajouterais une confirmation explicite — toujours pas un aperçu décoratif.

##### 3. Corrections : faire une vraie file de traitement

- **Ce qui change :** un compteur « 2 sur 7 », des commandes précédent/suivant au clavier, le nom de l’auteur lisible et une position conservée après « Accepter » ou « Refuser ».
- **Plus petite version :** navigation suivante/précédente, focus sur la carte suivante et nom sur deux lignes ou en infobulle. Pas de filtre par auteur pour l’instant.
- **Taille : petite.**
- **Ce qui me ferait changer d’avis :** si des relectures réelles montrent que les correcteurs travaillent presque toujours directement dans le texte sans utiliser la file, je ramènerais cette entrée au seul défaut de nom tronqué.

##### 4. Rechercher et remplacer dans le document courant

- **Ce qui change :** une recherche avec nombre de résultats, occurrence suivante/précédente et remplacement ; une décision comme renommer un personnage cesse d’être manuelle occurrence par occurrence.
- **Plus petite version :** recherche et remplacement unitaire, puis « Remplacer tout » avec confirmation du nombre d’occurrences. **En mode Corriger, chaque remplacement devient une suggestion**, jamais une modification directe du texte de base.
- **Taille : moyenne.**
- **Ce qui me ferait changer d’avis :** je la ferais remonter si l’extension publique de Docs s’intègre proprement ; je la reporterais si elle dégrade les notes, les ancrages, l’historique ou le suivi des modifications.

##### 5. Relecture mobile : rendre le passage visible avant de décider

- **Ce qui change :** sur téléphone, la carte devient fermable et propose « Voir dans le texte » ; le volet se ferme, le passage concerné est amené à l’écran et une barre compacte conserve Accepter/Refuser/Suivant.
- **Plus petite version :** bouton de fermeture visible, nom non tronqué et retour à l’ancrage. Pas de nouvelle mise en page générale du document mobile.
- **Taille : moyenne.**
- **Ce qui me ferait changer d’avis :** si, sur appareil réel, le passage reste effectivement visible au-dessus du panneau et que la fermeture est évidente, je réduirais le chantier à quelques corrections de largeur et de libellés.

##### 6. Documents créés à la main : proposer un nom sans imposer le H1

- **Ce qui change :** « Sans titre » devient modifiable dans l’en-tête ; lorsque le document commence par « La traversée », une proposition discrète « Utiliser “La traversée” » apparaît. Les documents importés conservent leur nom de fichier.
- **Plus petite version :** cette proposition à un clic, avec mise à jour de l’en-tête et de la liste Documents. Aucun renommage automatique silencieux.
- **Taille : petite.**
- **Ce qui me ferait changer d’avis :** si les essais réels montrent que les auteurs distinguent délibérément et régulièrement nom de fichier et titre éditorial, je retirerais la proposition.

##### 7. Menu « / » : réduire le bruit sans retirer de bloc

- **Ce qui change :** des lignes plus courtes, sans descriptions génériques ni badges de raccourcis répétées ; toutes les entrées restent atteignables, **y compris la liste à cocher**.
- **Plus petite version :** masquer les descriptions et déplacer les raccourcis dans les infobulles, sans toucher aux blocs ni aux raccourcis clavier.
- **Taille : petite.**
- **Ce qui me ferait changer d’avis :** si des tests avec de nouveaux utilisateurs montrent que les descriptions sont nécessaires pour découvrir les blocs, je les conserverais.

Je n’y mets donc **ni relais éditorial, ni volets automatiques, ni refonte des titres et des blancs, ni aperçu PDF**.

#### 3. Ce que je refuserais même sur demande

- **Que Margo, ou un remplacement global en mode Corriger, écrive directement dans le texte de base.** L’auteur doit toujours pouvoir accepter ou refuser.
- **Qu’une opération présentée comme une conservation du travail perde ou ignore silencieusement du contenu** : import Word, remplacement, export ou restauration.
- **Qu’on simule une fidélité écran/livre par une pagination décorative** alors que seul Typst détermine réellement la composition du PDF.

#### 4. Une chose sur laquelle je pense que tu as tort

Je pense que tu as tort de considérer les grands titres et les blancs comme validés par le seul précédent de Ghost. C’est un choix assumé et je ne le remets pas dans les priorités, mais « particulièrement lisible » reste ton jugement : sur un long manuscrit avec titres imbriqués, notes et tableaux, ces blancs peuvent fragmenter le fil de lecture. **Un test sur texte long**, plutôt que la référence à Ghost, me ferait changer d’avis dans un sens ou dans l’autre.
