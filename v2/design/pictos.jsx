// Les pictos de l'interface (Tabler, ADR 0008), désignés par un nom de rôle :
// la technique dit « lien », « historique »… et le design choisit le dessin.
// Taille et trait : réglage pictos.interface (18 px dans les menus, les onglets et les boutons : css.coquille.pictos).
import {
  IconListTree,
  IconPencilCheck,
  IconDots,
  IconLink,
  IconShare,
  IconDownload,
  IconCopy,
  IconExternalLink,
  IconHistory,
  IconTrash,
  IconFiles,
  IconFileText,
  IconFolder,
  IconWand,
  IconMessage,
  IconUser,
  IconUsers,
  IconUsersGroup,
  IconPlus,
  IconUpload,
  IconLogout,
  IconWifiOff,
  IconInfoCircle,
  IconAlertTriangle,
  IconAlertOctagon,
  IconSettings,
  IconPencil,
  IconArrowBack,
  IconStar,
  IconCircleCheck,
  IconRefresh,
  IconStarFilled,
  IconRestore,
  IconHelp,
  IconSuperscript,
  IconHighlight,
  IconListDetails,
  IconLetterT,
  IconNote,
  IconCalendar,
  IconAsterisk,
  IconLetterTSmall,
  IconLetterP,
  IconLetterB,
  IconLetterL,
  IconTextSize,
  IconCheck,
  IconChevronDown,
  IconLetterCase,
  IconSearch,
  IconChevronUp,
  IconChevronLeft,
  IconX,
} from '@tabler/icons-react'
import { REGLAGES } from './reglages.js'

const PICTOS = {
  plan: IconListTree,
  modifications: IconPencilCheck,
  autres: IconDots,
  lien: IconLink,
  partager: IconShare,
  exporter: IconDownload,
  dupliquer: IconCopy,
  nouvelOnglet: IconExternalLink,
  historique: IconHistory,
  supprimer: IconTrash,
  documents: IconFiles,
  document: IconFileText,
  dossier: IconFolder,
  margo: IconWand,
  commentaires: IconMessage,
  moi: IconUser,
  partages: IconUsers,
  equipe: IconUsersGroup,
  nouveau: IconPlus,
  // « Importer » (18/12/2026) : la flèche d'envoi, comme le picto d'import de Docs (`upload-arrow`) ; confirmé par Sylvain le 19/12/2026.
  importer: IconUpload,
  deconnexion: IconLogout,
  horsLigne: IconWifiOff,
  // La ligne des alertes (14/12/2026) : un picto par niveau, et la mise à jour de l'application.
  info: IconInfoCircle,
  alerte: IconAlertTriangle,
  urgence: IconAlertOctagon,
  miseAJour: IconRefresh,
  administration: IconSettings,
  renommer: IconPencil,
  retour: IconArrowBack,
  synchro: IconCircleCheck,
  synchroEnCours: IconRefresh,
  favori: IconStar,
  favoriActif: IconStarFilled,
  corbeille: IconTrash,
  restaurer: IconRestore,
  aide: IconHelp,
  // 11/11/2026 (comparaison v1 / v2, points 19, 6, zoom) : dessins proposés, à confirmer.
  exposant: IconSuperscript,
  // 26/11/2026 : le surlignage.
  surligne: IconHighlight,
  tableDesMatieres: IconListDetails,
  titre: IconLetterT,
  note: IconNote,
  date: IconCalendar,
  noteDePage: IconAsterisk,
  noteDePageMenu: IconAsterisk,
  sousTitre: IconLetterTSmall,
  // La légende d'une image ou d'un tableau (13/11/2026).
  legende: IconLetterL,
  // Une entrée de bibliographie (19/11/2026).
  bibliographie: IconLetterB,
  // Le style « Paragraphe » de la palette : un P, pas le T de BlockNote, qui
  // se confondait avec ceux du titre et du sous-titre (Sylvain, 13/11/2026).
  paragraphe: IconLetterP,
  zoom: IconTextSize,
  choisi: IconCheck,
  // Le menu d'une ligne du partage (14/12/2026), comme le chevron du rôle de Docs.
  deplier: IconChevronDown,
  // Rechercher et remplacer, et le parcours des corrections (30/12/2026).
  rechercher: IconSearch,
  precedent: IconChevronUp,
  suivant: IconChevronDown,
  // Format S (31/12/2026) : le retour à l'accueil, comme les applis de l'iPhone, et la croix d'une feuille.
  retourAccueil: IconChevronLeft,
  fermer: IconX,
  // Page d'essai du clavier (28/11/2026) : « Aa », la mise en forme, et la fermeture du clavier.
  formeDuTexte: IconLetterCase,
}

/** Le picto d'un rôle, ou rien si le rôle est inconnu. */
export function PictoDe({ role }) {
  const Dessin = PICTOS[role]
  // Les pictos qui s'ajoutent aux boutons de BlockNote (palette, menu « / »)
  // prennent leur taille, pour ne pas paraître plus gras (réglage pictos.editeur).
  const size = REGLAGES.pictos.editeur[role]
  return Dessin ? <Dessin aria-hidden="true" {...(size ? { size } : REGLAGES.pictos.interface)} /> : null
}
