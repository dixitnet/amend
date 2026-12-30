// Le domaine d'amend.ink (couche 4) : règles en JavaScript pur, sans dépendance.
export {
  identifiantDocument,
  identifiantDansAdresse,
  titreDocument,
  nomDeFichier,
  LANGUE_DOCUMENT_PAR_DEFAUT,
} from './document.js'
export { nomPersonne } from './personne.js'
export { ROLES, BRANCHES, roleEffectif, capacites, accesBranche, peutCommenter } from './droits.js'
export { typographier, saisie, ESPACE_INSECABLE, ESPACE_FINE } from './typographie.js'
export {
  DUREE_INVITATION_MS,
  DUREE_LIEN_CONNEXION_MS,
  DUREE_SESSION_MS,
  rolesDonnables,
  refusAcces,
  invitationValable,
  roleDuLienValide,
  INSCRIPTIONS_PAR_ORIGINE,
  INSCRIPTIONS_TOTAL,
  FENETRE_INSCRIPTIONS_MS,
  inscriptionPermise,
  adresseCourriel,
  INVITATIONS_MAX,
  FENETRE_INVITATIONS_MS,
  plafondInvitationsAtteint,
  DOMAINE_ESSAI,
  estAdresseDEssai,
  extraitPourObjet,
  nomAvecAdresse,
} from './partage.js'
export { nomDossier, refusDeplacementDossier, sectionDuDocument, refusRetrait } from './dossiers.js'
export {
  refusMembre,
  refusDepart,
  peutModifierEquipe,
  peutGererEquipe,
  peutGererModeles,
  deplacementDocument,
} from './equipes.js'
export {
  listeAdministrateurs,
  estAdministrateur,
  numeroDeVersion,
  adresseAide,
  DUREE_JOURNAL_MS,
  DUREE_MESURES_MS,
  PAS_MESURE_MS,
  evenementDeReponse,
  mesureValable,
  DUREE_ACTIVITE_JOURS,
  resumeActivite,
} from './administration.js'
export { nfc } from './propre.js'
export { compter, PROFONDEURS_TABLE, PROFONDEUR_TABLE_PAR_DEFAUT, profondeurTable, entreesTable } from './compteur.js'
export {
  gabaritTypst,
  grille,
  lignesQuiTiennent,
  margeBasPourLignes,
  chaineTypst,
  appliquerReglages,
  verifierModele,
  completerModele,
  famillesDuModele,
  NOMS_STYLES,
  valeurDuReglage,
  modeleRetenu,
  peutChoisirModele,
} from './miseEnPage.js'
export {
  estEnLignes,
  lignesOccupees,
  demiLigneAjoutee,
  blancsDuBloc,
  retraitsDuStyle,
  grilleEnLignes,
  gabaritEnLignes,
  STYLES_MESURES,
} from './miseEnPageLignes.js'
export { heureDuResume, recoitLeResume, commentairesAAnnoncer } from './resume.js'
export { SIGNES_DE_SEPARATEUR } from './ecritureTypst.js'
export {
  AUTEUR_MARGO,
  AUTEUR_CLAUDE,
  AGENTS,
  GARDE_FOUS_MARGO,
  MARGO_DEMANDE_MAX_SIGNES,
  PLAFOND_MARGO_JOUR,
  PLAFOND_MARGO_MIN,
  plafondMargoValable,
  plafondMargoAtteint,
  MARGO_HISTORIQUE_MAX_SIGNES,
  signes,
  texteNumerote,
  porteeMargo,
  normaliser,
  situerCitation,
  situerRemplacement,
  suiviDesRefus,
  ATOME,
  sansAtomes,
  sansAppels,
  porteUnAppel,
  avecAppels,
} from './margo.js'
export {
  DUREE_CORBEILLE_MS,
  dansLaCorbeille,
  joursRestants,
  titreDeCopie,
  lieuDeLaCopie,
  ORDRES_TRI,
  trierDocuments,
} from './corbeille.js'
export {
  IMAGE_MAX_OCTETS,
  IMAGES_DOCUMENT_MAX_OCTETS,
  IMAGE_ENTREE_MAX_OCTETS,
  IMAGE_LARGEUR_MAX_PX,
  IMAGE_SEUIL_JPEG_OCTETS,
  IMAGE_QUALITES_JPEG,
  typeImage,
  refusImage,
  refusEntree,
  nomImageValide,
  imageDuDocument,
  dimensionsReduites,
  garderOriginal,
} from './images.js'
export {
  EXTENSIONS_IMPORT,
  IMPORT_FICHIER_MAX_OCTETS,
  IMPORT_CONTENU_MAX_OCTETS,
  formatImport,
  titreImporte,
  texteDuFichier,
  paragraphesDuTexte,
} from './importation.js'
export {
  ancienModele,
  versModeleParStyle,
  versModeleEnLignes,
  valeursEnLignes,
  citationSelonLeTexte,
} from './migrationModeles.js'
export {
  POLICE_MAX_OCTETS,
  STYLES_POLICE,
  lirePolice,
  nomFichierPolice,
  stylesManquants,
  famillesDePolices,
} from './polices.js'
export { planSuppressionCompte, confirmationSuppressionValide } from './compte.js'
export { dateDuJour } from './date.js'

export { DELAI_GRACE_IMAGES_MS, DOCUMENTS_LISTES_MAX, nomsCites, analyserImages } from './imagesOrphelines.js'
