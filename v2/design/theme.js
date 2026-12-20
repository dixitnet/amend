// Le thème de Mantine de toute la v2 : le thème commun (`REGLAGES.theme`), avec le vermillon pour couleur
// principale (fixe depuis le 13/12/2026 : plus de choix de couleur au back-office). Partagé par le cadre de
// l'application et par la feuille des pages publiques (20/12/2026), pour une seule apparence.
import { createTheme, mergeThemeOverrides } from '@mantine/core'
import { REGLAGES } from './reglages.js'

const C = REGLAGES.couleur
export const THEME = createTheme(
  mergeThemeOverrides(REGLAGES.theme, {
    colors: { [C.nom]: C.palette },
    primaryColor: C.nom,
    primaryShade: C.nuance,
  }),
)
