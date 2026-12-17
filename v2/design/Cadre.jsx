// Le cadre de design de l'application : Mantine, et les feuilles de style de
// Mantine et de BlockNote telles que leurs auteurs les livrent (installation
// de référence de BlockNote). L'éditeur BlockNote placé dedans reprend ce
// fournisseur Mantine au lieu de créer le sien.
import '@mantine/core/styles.css'
import '@blocknote/core/fonts/inter.css'
import '@blocknote/mantine/style.css'
import '@mantine/notifications/styles.css'
// Nos réglages décidés (ADR 0008), après les feuilles des fondations.
import './feuilles/editeur.css'
import './feuilles/picto.css'
import './feuilles/coquille.css'
import './feuilles/telephone.css'
import './feuilles/tactile.css'
import './feuilles/texte.css'
import './feuilles/apercu-modele.css'
import { MantineProvider, createTheme, mergeThemeOverrides } from '@mantine/core'
import { Notifications } from '@mantine/notifications'
import { REGLAGES } from './reglages.js'

// Le thème de Mantine : le thème commun, avec le vermillon pour couleur principale (fixe depuis le
// 13/12/2026 : plus de choix de couleur au back-office).
const C = REGLAGES.couleur
const THEME = createTheme(
  mergeThemeOverrides(REGLAGES.theme, {
    colors: { [C.nom]: C.palette },
    primaryColor: C.nom,
    primaryShade: C.nuance,
  }),
)

/** Le cadre de design de toute l'application. Un seul modèle d'interface et une seule couleur (13/12/2026). */
export function CadreDesign({ children }) {
  return (
    <MantineProvider theme={THEME} {...REGLAGES.fournisseur}>
      <Notifications />
      {children}
    </MantineProvider>
  )
}
