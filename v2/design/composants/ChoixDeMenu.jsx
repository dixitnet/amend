// Composant de présentation : dans un menu, un choix parmi plusieurs (mode, zoom, rôle), avec sa coche. `Menu.Item` de
// Mantine se dit toujours « menuitem », sans état : un lecteur d'écran n'annonçait pas le choix en cours (audit de
// Mistral, puis Sylvain, 31/12/2026, « 3 »). Le bouton rendu à sa place se dit « menuitemradio », coché ou non.
// `Menu.RadioItem` a le bon rôle, mais une place de coche plus étroite que nos pictos : les libellés d'un même menu
// ne seraient plus alignés. Rien ne change à l'écran.
import { Menu } from '@mantine/core'
import { PictoDe } from '../pictos.jsx'

const BoutonChoix = (props) => <button {...props} role="menuitemradio" />
// Un réglage qui s'allume ou s'éteint seul (`bascule`) : une case, pas un choix parmi plusieurs (02/01/2027).
const BoutonBascule = (props) => <button {...props} role="menuitemcheckbox" />

/** @param {{ coche: boolean, bascule?: boolean, surClic: () => void, children: import('react').ReactNode }} p */
export const ChoixDeMenu = ({ coche, bascule = false, surClic, children }) => (
  <Menu.Item
    component={bascule ? BoutonBascule : BoutonChoix}
    type="button"
    leftSection={<PictoDe role="choisi" />}
    aria-checked={coche}
    onClick={surClic}
  >
    {children}
  </Menu.Item>
)
