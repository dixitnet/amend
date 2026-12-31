// Les réglages de Mantine décidés par Sylvain : le seul endroit de la v2 où
// une valeur de design peut être fixée. Chaque clé doit figurer, avec sa
// décision, dans l'ADR 0008 (« Réglages décidés ») : un contrat statique le
// vérifie. Sans décision, rien ici : Mantine et BlockNote tels quels.
import { REGLAGES_LIVRE } from './reglagesLivre.js'
import { COURRIER } from './reglagesCourrier.js'

export const REGLAGES = {
  // Le fournisseur Mantine (MantineProvider).
  fournisseur: { defaultColorScheme: 'auto' },
  // Le thème Mantine (createTheme).
  theme: {
    // La couleur principale : `couleur` ci-dessous.
    // Mise à jour graphique (Sylvain, 13/12/2026, maquette avant/après) : les coins `md` partout.
    defaultRadius: 'md',
    components: {
      // La colonne du texte, et de toute page en Container : taille sm (720 px).
      Container: { defaultProps: { size: 'sm' } },
      // Les boutons à picto du bandeau et des volets : discrets, en gris neutre (13/12/2026 : la couleur
      // réservée à l'action principale, à l'état actif et aux liens).
      ActionIcon: { defaultProps: { variant: 'subtle', size: 'lg', color: 'gray' } },
      // La coquille sans filets, les volets sur toute la hauteur, le bandeau entre eux (13/12/2026 : volets
      // teintés, sans trait sous le bandeau ; écart avec Docs, dont les volets sont blancs et bordés).
      // Les onglets des volets en sélecteur, comme le SegmentedControl de Mantine (13/12/2026) : variante
      // « pills », couleurs dans feuilles/coquille.css (css.coquille.onglets).
      Tabs: { defaultProps: { variant: 'pills' } },
      // Les menus avec l'ombre `md` de Mantine (13/12/2026).
      Menu: { defaultProps: { shadow: 'md' } },
      // Le titre d'une fenêtre plus fort que les étiquettes de ses champs (30/12/2026).
      Modal: { styles: { title: { fontWeight: 600 } } },
      // Les champs « filled » de Mantine, sans bordure (13/12/2026).
      TextInput: { defaultProps: { variant: 'filled' } },
      Textarea: { defaultProps: { variant: 'filled' } },
      Select: { defaultProps: { variant: 'filled' } },
    },
  },
  // La couleur de l'interface : le vermillon, fixe (Sylvain, 13/12/2026 : « fixe le vermillon et retire
  // le choix de couleur ») ; palette de 10 nuances de la maquette des esthétiques (11/11/2026), nuance
  // principale 7 (#c9381f) : un texte blanc dessus passe à 5,2:1.
  couleur: {
    nom: 'vermillon',
    palette: [
      '#fff0ee',
      '#ffdcd6',
      '#fbb4a8',
      '#f78a77',
      '#f3654d',
      '#f14e33',
      '#e5442a',
      '#c9381f',
      '#b03018',
      '#962611',
    ],
    nuance: 7,
  },
  // Les modèles de mise en page des livres (design/reglagesLivre.js, sans
  // Mantine : le serveur les lit aussi, audit du 11/11/2026).
  livre: REGLAGES_LIVRE,
  // Les courriers (gabarit HTML, `courrier.js`), 18/11/2026.
  courrier: COURRIER,
  // La coquille des formats M et L (AppShell de Mantine).
  coquille: {
    bandeau: 60,
    voletGauche: { largeur: 300, min: 300, max: 450 },
    // Le nombre de signes en bas à droite du texte, petit (Sylvain, 15/12/2026, « 3 ») ; à la couleur du texte
    // (`dimmed` n'atteint pas le contraste de 4,5:1, 13/12/2026).
    compteur: { size: 'xs' },
    // Le volet droit redimensionnable comme le gauche (Sylvain, 15/12/2026, « 7 »).
    voletDroit: { largeur: 300, min: 300, max: 450 },
    // En dessous, l'AppShell passe au format S (hors périmètre) ; au-dessus
    // de `unVolet`, deux volets peuvent être ouverts ensemble.
    pointDeRupture: 'sm',
    unVolet: 'md',
    // Pas de filet sous le bandeau (celui des volets : `filetVolets`, 14/12/2026) ; les volets sur toute la
    // hauteur, le bandeau entre eux (`withBorder`, `layout` de l'AppShell ; Sylvain, 13/12/2026).
    // Mode statique : l'AppShell tient dans son cadre, sous la ligne des alertes (14/12/2026).
    appShell: { withBorder: false, layout: 'alt', mode: 'static' },
    // Un filet entre les volets et le texte, pas sous le bandeau (Sylvain, 14/12/2026, « + filet »).
    filetVolets: { withBorder: true },
  },
  // Le menu « … » du bandeau mis en avant : la variante claire de Mantine, à la couleur principale (Sylvain,
  // 14/12/2026, « 3b »), aux formats L, M et S.
  boutonActions: { variant: 'light', color: 'vermillon' },
  // Boutons secondaires (Terminer, Annuler) : la variante « default » de Mantine.
  boutonSecondaire: { variant: 'default' },
  // Le menu « Nouveau » : l'action principale de l'écran, bouton plein (variante par défaut de Mantine) sur
  // toute la largeur du volet (Sylvain, 13/12/2026).
  boutonNouveau: { fullWidth: true },
  // Son menu, à la largeur du bouton (30/12/2026).
  menuNouveau: { width: 'target' },
  // Le pied d'une fenêtre : « Annuler », puis l'action, à droite, comme Docs ; un retrait (« Supprimer la note »), à
  // gauche (30/12/2026).
  fenetre: { pied: { justify: 'flex-end' }, retirer: { mr: 'auto' } },
  // La page « Mon compte » : la marge de la page de connexion ; la suppression en rouge, discrète (30/12/2026).
  compte: { page: { py: 'xl' }, suppression: { color: 'red', variant: 'light' } },
  // Son propre avatar dans le bandeau : ses initiales sur le gris de Mantine (13/12/2026).
  avatarCompte: { color: 'gray' },
  // La fenêtre de partage, au dessin de celle de Docs (Sylvain, 14/12/2026, « 1, 2, 3, 4 et 5 ok ») : titres de
  // groupe en petit et en gris ; l'avatar à la couleur de la personne, celle du bandeau (30/12/2026 ; en gris pour une
  // invitation, comme Docs) ; le nom,
  // l'adresse dessous en plus petit et en gris ; à droite, le rôle en bouton discret avec un chevron ; en pied,
  // « Copier le lien » et « OK » alignés à droite.
  partage: {
    titreGroupe: { size: 'sm', c: 'dimmed' },
    avatarInvitation: { color: 'gray' },
    nom: { size: 'sm' },
    adresse: { size: 'xs', c: 'dimmed' },
    boutonRole: { variant: 'subtle', color: 'gray' },
  },
  // Le bouton d'une action qui détruit (supprimer, retirer) : rouge, comme Docs.
  boutonDanger: { color: 'red' },
  // Les messages passagers (notifications), comme les toasts de Docs : 3 s ;
  // en rouge pour une erreur, sinon la couleur de l'interface.
  // `annulation` : le temps laissé pour annuler une correction acceptée ou refusée, au format S (31/12/2026).
  messages: { duree: 3000, annulation: 5000, erreur: { color: 'red' } },
  // La pastille du nombre de suggestions : 10 px par défaut, trop petite pour un chiffre.
  nombreSuggestions: { size: 16, inline: true },
  // Margo au travail, sans volet ouvert (Sylvain, 14/11/2026) : la pastille
  // animée de Mantine (`processing`) sur le picto du volet droit, à sa taille
  // par défaut (10 px) puisqu'elle n'a pas de chiffre.
  margoOccupe: { size: 10 },
  // Les nombres des formulaires de modèles avec une virgule décimale, à la
  // française (Sylvain, 12/11/2026 : « 12 » du chantier des modèles).
  // Le tableau des styles d'un modèle (Sylvain, 15/11/2026 : « les styles dans un
  // seul tableau ») : un style par ligne, des commandes à la taille `xs` de Mantine,
  // lignes à l'espacement vertical `xs`.
  modeles: {
    nombre: { decimalSeparator: ',' },
  },
  // Format S, pendant qu'on écrit : « Terminer » en coche pleine et ronde, à côté de la barre de mise en forme
  // posée dans le bandeau (Sylvain, 28/11/2026, essai sur l'iPhone puis « Ok dev sur la prod » ;
  // docs/v2-format-S-clavier-etude.md).
  terminerTelephone: { variant: 'filled', radius: 'xl' },
  // Dans l'appli, « Terminer » en toutes lettres, au bout de la barre posée sur le clavier (31/12/2026).
  terminerClavier: { variant: 'subtle', size: 'compact-md' },
  // Format S (Sylvain, 31/12/2026, « 1 a 8 », d'après la maquette docs/v2-maquettes/telephone-appli).
  // La feuille du bas : en dessous de `fermeture` (part de sa hauteur au départ du geste), un glissement la ferme ;
  // au-dessus d'`agrandissement` (part de la page), il l'agrandit ; `seuil` : les pixels qui font d'un appui un
  // glissement ; `clavier` : la part de l'écran sous laquelle on tient le clavier pour ouvert.
  feuille: { fermeture: 0.6, agrandissement: 0.6, seuil: 6, clavier: 0.8, titre: { fw: 600, m: 0 } },
  // La barre basse : le pas de défilement, en pixels, qui l'efface ou la ramène ; ses libellés en petit.
  // `repos` (ms) : sans défilement depuis ce temps, le geste de la personne est fini.
  barreBasse: { seuil: 8, repos: 200, libelle: { size: 'xs' } },
  // Le mode du moment, en pastille grise dans le bandeau ; « Lecture seule » au même endroit.
  modeS: { variant: 'light', color: 'gray', size: 'compact-md', radius: 'xl' },
  mentionS: { variant: 'light', color: 'gray' },
  // Le menu « … » : une feuille du bas à la hauteur de son contenu.
  actionsS: {
    tiroir: { position: 'bottom', size: 'auto', radius: 'lg' },
    libelle: { size: 'xs' },
    danger: { color: 'red', c: 'red' },
    pied: { size: 'sm' },
  },
  // Les corrections une par une : Refuser et Accepter en grand, à parts égales.
  correctionS: {
    pile: { gap: 'sm' },
    tete: { justify: 'center', gap: 'xs', wrap: 'nowrap' },
    menu: { ml: 'auto' },
    decision: { justify: 'space-between', wrap: 'nowrap' },
    annuler: { variant: 'default', size: 'xs' },
    carte: { gap: 'xs' },
    auteur: { gap: 'xs', wrap: 'nowrap' },
    avatar: { size: 'sm' },
    boutons: { grow: true, gap: 'sm' },
    accepter: { color: 'green', variant: 'light', size: 'md' },
    refuser: { color: 'red', variant: 'light', size: 'md' },
  },
  // L'accueil : cinq documents récents au plus.
  accueilS: {
    recents: 5,
    titre: { fz: 'h1' },
    partie: { gap: 'xs' },
    titrePartie: { fz: 'sm', fw: 600 },
    recherche: { size: 'md' },
    carte: { withBorder: true, p: 'md', radius: 'md' },
    nom: { fw: 600 },
    detail: { size: 'sm' },
    note: { variant: 'default', size: 'md', radius: 'xl' },
    plus: { variant: 'filled', color: 'vermillon', size: 'xl', radius: 'xl' },
  },
  // Format S : la présence des autres réduite à un avatar et « +n » à côté du titre (même décision).
  presenceS: { visibles: 1 },
  // La fiche d'un modèle de mise en page (Sylvain, 27/11/2026 : « On reprend tout le design […] le plus simple et
  // le plus lisible » ; « 4 on essaie » pour la variante de l'accordéon ; docs/v2-grille-plan.md, § 10).
  fiche: {
    // La fiche à gauche, l'aperçu à droite à partir de `sm` ; pas d'aperçu au format S (« 2 pas d'aperçu en S »).
    colonnes: { fiche: { span: { base: 12, sm: 7 } }, apercu: { span: { sm: 5 }, visibleFrom: 'sm' } },
    // Les lignes : l'accordéon de Mantine, variante « séparée », à l'essai.
    lignes: { variant: 'separated' },
    // Le nom d'une rubrique, au-dessus de ses lignes : la taille d'un titre de niveau 5 de Mantine, un blanc avant.
    rubrique: { size: 'h5', mt: 'lg', mb: 'xs' },
    // Le résumé d'une ligne, sous son nom : petit, discret.
    resume: { size: 'sm', c: 'dimmed' },
    // Les champs d'un rang côte à côte à partir de `xs`, l'un sous l'autre au téléphone.
    rangee: (n) => ({ cols: { base: 1, xs: n } }),
    pastilles: { gap: 'xs' },
    // Ce que la grille calcule, sous les champs ; la demi-ligne ajoutée d'office, en encart orange.
    note: { size: 'sm', c: 'dimmed' },
    alerte: { variant: 'light', color: 'orange' },
    // Au-dessus de l'aperçu : le choix de la vue et l'interrupteur de la grille, petits, aux deux bouts.
    commandes: { rangee: { justify: 'space-between' }, taille: { size: 'xs' } },
    legende: { size: 'xs', c: 'dimmed' },
  },
  // Le titre du bandeau du format S tient sur une ligne, coupé par « … » (décision
  // `css.telephone.bandeau` ; la prop passe par ici depuis l'audit du 16/11/2026).
  titreTelephone: { truncate: 'end' },
  // Le rond d'une personne (présence, compte) prend sa couleur : celle de son
  // curseur, une couleur de Mantine donnée par l'application (Sylvain, 17/11/2026).
  couleurDePersonne: (couleur) => ({ color: couleur }),
  // Le même rond en image, pour les commentaires de BlockNote (30/12/2026) : la nuance `filled` de sa couleur sur un
  // fond de cette couleur à 15 %, les initiales en gras (police du système : une image n'a pas celle de la page), au corps 10 pour un rond de 26 px (`sm`, celui de BlockNote).
  avatarEnImage: { nuance: 7, fond: 0.15, corps: 10, graisse: 700 },
  // Les polices du back-office (13/11/2026) : le nom de la famille en gras ;
  // le bouton de suppression d'un fichier, petit.
  // La page des polices (15/11/2026) : un tableau, une famille par ligne ; ses fichiers
  // empilés dans la colonne des styles.
  polices: {
    famille: { fw: 'bold' },
    supprimer: { size: 'xs' },
    tableau: { verticalSpacing: 'xs', withTableBorder: true },
    styles: { gap: 'xs' },
    fichier: { gap: 'xs', wrap: 'nowrap' },
  },
  // Le volet de Margo : la portée de la demande (« Sur la sélection », « Sur
  // tout le texte ») en étiquette discrète de Mantine, pour la distinguer des
  // échanges (Sylvain, 13/11/2026).
  margo: {
    portee: { variant: 'light' },
    // La zone « Votre demande » blanche, bordée (variante par défaut de Mantine) : le champ « filled » du thème,
    // gris, ne se voyait plus sur le volet teinté (Sylvain, 15/12/2026).
    saisie: { variant: 'default' },
    // Le menu « … » du fil (« Nouvelle conversation »), à droite.
    menu: { justify: 'flex-end' },
    // L'attente : trois points animés (`Loader` de Mantine) dans une bulle de Margo.
    attente: { type: 'dots' },
    // Le fil : sans le retrait par défaut d'une liste du navigateur, pour que les bulles tiennent toute la largeur.
    fil: { p: 0, gap: 'xs' },
    // Le volet de Margo : l'espacement `xs`, comme les autres volets.
    section: { gap: 'xs' },
    // Le fil en bulles, comme un échange de SMS (Sylvain, 15/11/2026) : les
    // siennes à droite sur la couleur d'accent, celles de Margo à gauche sur le
    // gris des survols de Mantine ; couleurs et rayon de Mantine.
    bulle: {
      commune: { radius: 'md', p: 'xs', maw: '85%' },
      personne: { bg: 'var(--mantine-primary-color-filled)', c: 'var(--mantine-primary-color-contrast)', ml: 'auto' },
      margo: { bg: 'var(--mantine-color-default-hover)' },
    },
  },
  // Les cartes des suggestions : une carte de Mantine bordée par suggestion ;
  // Accepter en vert, Refuser en rouge, tous deux discrets (variante « light »),
  // petits (Sylvain, 12/11/2026, variante vert / rouge). Cartes resserrées
  // (Sylvain, 12/11/2026 : « trop hautes ») : espacements `xs` ; l'auteur, le
  // passage, puis les boutons (30/12/2026).
  // La page de connexion (Sylvain, 21/11/2026, « 1, 2, 3, 4 ok ») : une colonne étroite, des marges en haut et
  // en bas, des titres plus petits au format S (sous le seuil `sm`, celui du format S).
  connexion: {
    page: { size: 'xs', py: 'xl' },
    pile: { gap: 'xl' },
    marque: { fz: { base: 'h2', sm: 'h1' }, lh: { base: 'h2', sm: 'h1' } },
    titre: { fz: { base: 'h3', sm: 'h2' }, lh: { base: 'h3', sm: 'h2' } },
  },
  // Aller d'un résultat ou d'une correction à l'autre : le rang entre les deux flèches (30/12/2026).
  parcours: { ligne: { gap: 'xs', wrap: 'nowrap' }, texte: { size: 'sm' } },
  // La barre « Rechercher et remplacer », entre le bandeau et le texte (30/12/2026).
  recherche: { barre: { gap: 'xs', px: 'md', py: 'xs' }, fermer: { ml: 'auto' } },
  // « Utiliser « … » », à côté de « Sans titre » : un bouton discret (30/12/2026).
  propositionTitre: { variant: 'subtle', size: 'compact-sm' },
  suggestions: {
    carte: { withBorder: true, p: 'xs', radius: 'md' },
    // La liste des cartes et le volet qui la porte : l'espacement `xs`, comme les autres volets.
    liste: { gap: 'xs' },
    pile: { gap: 'xs' },
    auteur: { size: 'sm' },
    // Le nom et sa pastille, à la couleur de l'auteur dans le texte (Sylvain, 19/11/2026).
    nom: { miw: 0 },
    signature: { gap: 'xs', wrap: 'nowrap', miw: 0 },
    pastille: (couleur) => ({ color: couleur, size: 10, withShadow: false }),
    boutons: { gap: 'xs', wrap: 'nowrap' },
    accepter: { color: 'green', variant: 'light', size: 'xs' },
    refuser: { color: 'red', variant: 'light', size: 'xs' },
  },
  // L'arbre du volet « Documents » : les valeurs des liens imbriqués de Mantine
  // (NavLink : lignes jointives, enfants en retrait de `lg`), le menu « … » à
  // côté de chaque ligne.
  arbre: {
    racine: { gap: 0 },
    ligne: { wrap: 'nowrap', gap: 0 },
    enfants: { gap: 0, pl: 'lg' },
    // Moins d'interligne entre les titres : le haut et le bas d'un lien à 4 px
    // (Mantine : `xs`, 10 px), tous formats (Sylvain, 17/11/2026).
    lien: { py: 4 },
    // La case « Rechercher un document » blanche et bordée (variante par défaut de Mantine), comme la saisie de
    // Margo : le champ « filled » du thème, gris, se voyait mal sur le volet teinté (Sylvain, 15/12/2026).
    recherche: { variant: 'default' },
  },
  // Le zoom du texte de l'éditeur, en pour cent (Sylvain, 11/11/2026 : « 50,
  // 100, 150 », dans le menu « … », comme le réglage de la v1) ; au format S,
  // 100, 150 et 200 % (Sylvain, 13/11/2026).
  zoom: { paliers: [50, 100, 150], paliersS: [100, 150, 200], parDefaut: 100 },
  // Le délai, en millisecondes, au-delà duquel une connexion qui n'aboutit pas
  // est annoncée « hors ligne » (Sylvain, 13/11/2026 : 10 secondes).
  synchro: { delaiHorsLigne: 10000, delaiRechargement: 30000 },
  // La ligne des alertes, tout en haut de la page (14/12/2026) : l'alerte claire de Mantine, comme AlertOffline
  // de Docs, sur toute la largeur (sans coins arrondis) ; trois niveaux, info en vert, alerte en orange, urgence
  // en rouge ; le bouton d'une alerte (« Recharger maintenant ») à sa couleur, en petit.
  // Mince, comme l'alerte hors ligne de Docs (marge intérieure `xs`) ; bouton compact (Sylvain, 14/12/2026 :
  // « annonces trop épaisses », « comme Docs »).
  ligneAlertes: {
    alerte: { variant: 'light', radius: 0, py: 'xs' },
    niveaux: { info: { color: 'green' }, alerte: { color: 'orange' }, urgence: { color: 'red' } },
    bouton: { size: 'compact-xs' },
  },
  // Les pictos ajoutés aux boutons de BlockNote (exposant dans la palette,
  // table des matières dans le menu « / ») : à la taille des siens (16 px dans
  // la palette, 18 px dans le menu), au lieu des 24 px de Tabler.
  // Ceux de l'interface à 20 px et d'un trait plus fin, au lieu des 24 px et du trait de 2 de Tabler, trop forts à côté
  // d'un texte de 14 px (30/12/2026) ; 18 px dans les menus, les onglets et les boutons (css.coquille.pictos).
  pictos: {
    interface: { size: 20, stroke: 1.75 },
    editeur: {
      exposant: 16,
      surligne: 16,
      tableDesMatieres: 18,
      titre: 18,
      sousTitre: 18,
      legende: 18,
      bibliographie: 18,
      paragraphe: 16,
      date: 18,
      noteDePage: 16,
      noteDePageMenu: 18,
      formeDuTexte: 16,
    },
  },
  // Le back-office (Sylvain, 12/11/2026 : « une brique graphique minimaliste
  // pour le back », blocs gratuits de Mantine) : page large, menu des
  // rubriques à gauche (en haut au téléphone), chiffres en cartes bordées,
  // libellé discret en petites capitales, valeur en gras.
  admin: {
    page: { size: 'lg' },
    chiffres: {
      grille: { cols: { base: 1, xs: 2, md: 4 } },
      carte: { withBorder: true, p: 'md', radius: 'md' },
      libelle: { size: 'xs', c: 'dimmed', tt: 'uppercase', fw: 700 },
      valeur: { size: 'xl', fw: 700 },
    },
  },
  // La courbe du back-office (mémoire des processus) : sa proportion, quatre
  // fois plus large que haute.
  courbe: { largeur: 100, hauteur: 25 },
}
