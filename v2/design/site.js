// Les variables de Mantine pour les pages publiques (accueil, aide), qui sont du HTML fixe, sans script :
// Mantine les pose d'ordinaire par son fournisseur, au chargement de l'application. Elles sont produites
// ici par Mantine lui-même, à partir du thème de l'application (thème commun et vermillon) : aucune valeur
// recopiée. Le sombre suit le réglage du système, comme `defaultColorScheme: 'auto'` dans l'application
// (Sylvain, 20/12/2026 : « aligner esthétiquement avec l'appli »).
import { DEFAULT_THEME, defaultCssVariablesResolver, mergeMantineTheme } from '@mantine/core'
import { THEME } from './theme.js'

const declarations = (variables) =>
  Object.entries(variables)
    .map(([nom, valeur]) => `  ${nom}: ${valeur};`)
    .join('\n')

/** Les variables de Mantine en CSS : communes et claires à la racine, sombres quand le système l'est. */
export function variablesDuSite() {
  const { variables, light, dark } = defaultCssVariablesResolver(mergeMantineTheme(DEFAULT_THEME, THEME))
  return `:root {
  color-scheme: light dark;
  --mantine-color-scheme: light;
${declarations(variables)}
${declarations(light)}
}
@media (prefers-color-scheme: dark) {
  :root {
    --mantine-color-scheme: dark;
${declarations(dark).replace(/^/gm, '  ')}
  }
}
`
}
