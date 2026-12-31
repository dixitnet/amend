// Le format d'écran (couche design) : le format S (téléphone) sous le seuil
// `sm` de Mantine (48 em, 768 px, le même que Docs), sinon L et M (aucun
// réglage propre : c'est le seuil par défaut de Mantine). La règle est ici,
// pas dans l'application.
import { useMantineTheme } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'

/** `true` en format S. */
export function useFormatS() {
  const { breakpoints } = useMantineTheme()
  return useMediaQuery(`(width < ${breakpoints.sm})`, false, { getInitialValueInEffect: false }) === true
}

/** `true` quand amend.ink est ouverte comme une appli, sans les barres du navigateur (depuis l'écran d'accueil du
 * téléphone ; 31/12/2026) : rien ne s'intercale alors entre la page et le clavier. */
export const useAppliInstallee = () =>
  useMediaQuery('(display-mode: standalone)', false, { getInitialValueInEffect: false }) === true
