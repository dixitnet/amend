// La couche design (couche 6) : ce que l'application peut afficher. Mantine
// tel quel ; les seuls réglages permis sont ceux décidés (reglages.js).
export { CadreDesign } from './Cadre.jsx'
export {
  EcranMessage,
  EcranConnexion,
  CadreConnexion,
  EcranCompte,
  EcranSuppressionCompte,
} from './composants/EcranSimple.jsx'
export { PanneauSuggestions } from './composants/PanneauSuggestions.jsx'
export { BarreRecherche } from './composants/BarreRecherche.jsx'
export { PanneauNotes } from './composants/PanneauNotes.jsx'
export { PanneauMargo } from './composants/PanneauMargo.jsx'
export { Bouton } from './composants/Bouton.jsx'
export { EcranCourriel } from './composants/EcranCourriel.jsx'
export { PageAdministration } from './composants/PageAdministration.jsx'
export { PanneauConnecteur } from './composants/PanneauConnecteur.jsx'
export { PanneauPartage } from './composants/PanneauPartage.jsx'
export { VoletDocuments, FenetreChoix } from './composants/VoletDocuments.jsx'
export { couleurAuteur, avatarEnImage, COULEUR_AGENTS } from './auteurs.js'
export { PictoDe } from './pictos.jsx'
export {
  Coquille,
  ColonneTexte,
  ZoneZoom,
  Bandeau,
  VoletPlanDocuments,
  PlanDuDocument,
  VoletRelecture,
  ListeDesFils,
  TexteDeVolet,
  LigneAlertes,
  Fenetre,
  FenetreSaisie,
  FenetreNote,
  FenetreConfirmation,
} from './composants/Coquille.jsx'
export { montrerMessage } from './messages.js'
export { useFormat } from './format.js'
export { PageEditionS } from './composants/PageEditionS.jsx'
export { CorrectionSeule } from './composants/CorrectionSeule.jsx'
export { EcranDocumentsS } from './composants/EcranDocumentsS.jsx'
export { useFormatS, useAppliInstallee } from './formats.js'
export { MODELES_LIVRE, REGLES_MODELES, SURLIGNAGE_DU_LIVRE, CASES_DU_LIVRE } from './livre.js'
export { PanneauExport, PanneauModeles, PanneauPolices } from './composants/Modeles.jsx'
export { FicheModele } from './composants/FicheModele.jsx'
export { PanneauImages } from './composants/PanneauImages.jsx'
export { PanneauPersonnes } from './composants/PanneauPersonnes.jsx'
