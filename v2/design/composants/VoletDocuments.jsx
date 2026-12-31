// Composant de présentation : l'onglet « Documents » du volet gauche, qui
// remplace la page « Mes documents » (Sylvain, 10/11/2026 ; écart avec Docs,
// qui garde une page d'accueil). En tête, le menu « Nouveau » et la recherche
// (document, note, dossier, équipe ; Sylvain, 12/11/2026), sauf quand il est en tête du volet ; puis l'arbre : Mes documents et ses dossiers, une entrée par
// équipe, Partagé avec moi, Corbeille (11/11/2026). Chaque entrée a son menu
// « … » quand elle a des actions ; un document de la corbeille ne s'ouvre pas
// (pas de lien) et porte un détail (les jours restants). L'ordre est fixé par
// l'application (sans sélecteur, 12/11/2026). Mantine tel quel ; textes traduits ; les gestes remontent par les
// fonctions de rappel. Le même composant sert aux formats L, M et S.
import { useEffect, useState } from 'react'
import {
  Stack,
  Group,
  TextInput,
  Button,
  NavLink,
  Menu,
  ActionIcon,
  Text,
  Select,
  Modal,
  FileButton,
} from '@mantine/core'
import { PictoDe } from '../pictos.jsx'
import { REGLAGES } from '../reglages.js'

/** Le menu « Nouveau » (document, import, note, dossier, équipe) : un bouton plein, sur toute la largeur, l'action
 * principale de l'écran (Sylvain, 13/12/2026, mise à jour graphique, comme le bouton « Nouveau » de Docs en
 * tête de son volet). En tête du volet gauche d'un document, en tête de la liste à l'accueil. */
/** `rond` : le « + » de l'accueil du format S, sous le pouce (31/12/2026). */
export function MenuNouveau({ nouveau, rond = false }) {
  // `keepMounted` : le champ de fichier d'« Importer » reste dans la page quand le menu se ferme, sans quoi
  // le choix du fichier ne remonterait pas (18/12/2026).
  return (
    <Menu keepMounted {...(rond ? {} : REGLAGES.menuNouveau)}>
      <Menu.Target>
        {rond ? (
          <ActionIcon aria-label={nouveau.libelle} {...REGLAGES.accueilS.plus}>
            <PictoDe role="nouveau" />
          </ActionIcon>
        ) : (
          <Button {...REGLAGES.boutonNouveau} leftSection={<PictoDe role="nouveau" />}>
            {nouveau.libelle}
          </Button>
        )}
      </Menu.Target>
      <Menu.Dropdown>
        {nouveau.elements.map((b) =>
          b.fichier ? (
            // Un élément qui choisit un fichier (« Importer », 18/12/2026) : le FileButton de Mantine.
            <FileButton key={b.cle} accept={b.fichier.accept} onChange={b.fichier.surFichier}>
              {(props) => (
                <Menu.Item {...props} leftSection={<PictoDe role={b.picto} />}>
                  {b.libelle}
                </Menu.Item>
              )}
            </FileButton>
          ) : (
            <Menu.Item key={b.cle} leftSection={<PictoDe role={b.picto} />} onClick={b.surClic}>
              {b.libelle}
            </Menu.Item>
          ),
        )}
      </Menu.Dropdown>
    </Menu>
  )
}

/** Le menu « … » d'une entrée. */
function MenuEntree({ libelle, actions }) {
  return (
    <Menu>
      <Menu.Target>
        <ActionIcon aria-label={libelle}>
          <PictoDe role="autres" />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        {actions.map((a) => (
          <Menu.Item
            key={a.cle}
            leftSection={a.picto ? <PictoDe role={a.picto} /> : null}
            {...(a.danger ? REGLAGES.boutonDanger : {})}
            onClick={a.surClic}
          >
            {a.libelle}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  )
}

/** Une entrée de l'arbre : un dossier (ou un espace) qui s'ouvre, ou un document. */
function Entree({ e, libelleActions, premier = false }) {
  const [ouvert, setOuvert] = useState(e.ouvert ?? false)
  // Un dossier qui reçoit le document ouvert se déplie (l'application le dit).
  useEffect(() => {
    if (e.ouvert) setOuvert(true)
  }, [e.ouvert])
  const menu = e.actions?.length ? <MenuEntree libelle={libelleActions(e.nom)} actions={e.actions} /> : null
  const ligne = e.enfants ? (
    <NavLink
      {...REGLAGES.arbre.lien}
      component="button"
      label={e.nom}
      leftSection={<PictoDe role={e.picto} />}
      aria-expanded={ouvert}
      // Le premier niveau de l'arbre (un espace ou un dossier) : en gras, par la feuille (20/11/2026).
      data-amend-premier-niveau={premier || undefined}
      onClick={() => setOuvert((o) => !o)}
    />
  ) : e.href ? (
    // Un document : sans picto, pour alléger l'arbre (Sylvain, 12/11/2026 ;
    // écart avec Docs). Dossiers et espaces gardent le leur.
    <NavLink
      {...REGLAGES.arbre.lien}
      component="a"
      href={e.href}
      label={e.nom}
      description={e.detail}
      active={e.actif}
    />
  ) : (
    // Un document de la corbeille : pas de lien, pas de picto non plus.
    <NavLink {...REGLAGES.arbre.lien} component="div" label={e.nom} description={e.detail} />
  )
  return (
    <div>
      <Group {...REGLAGES.arbre.ligne}>
        {ligne}
        {menu}
      </Group>
      {e.enfants && ouvert ? (
        <Stack {...REGLAGES.arbre.enfants}>
          {e.enfants.map((x) => (
            <Entree key={x.cle} e={x} libelleActions={libelleActions} />
          ))}
        </Stack>
      ) : null}
    </div>
  )
}

/** L'arbre des documents : le volet de L et M, et l'accueil du format S. */
export const Arbre = ({ entrees, libelleActions }) => (
  <Stack {...REGLAGES.arbre.racine}>
    {entrees.map((e) => (
      <Entree key={e.cle} e={e} libelleActions={libelleActions} premier />
    ))}
  </Stack>
)

/**
 * @param {{
 *   recherche: { libelle: string, valeur: string, surChange: (v: string) => void },
 *   nouveau?: { libelle: string, elements: Array<{ cle: string, libelle: string, picto: string, surClic: () => void }> },
 *   entrees: Array<any>, vide: string, libelleActions: (nom: string) => string,
 * }} p
 */
export function VoletDocuments({ recherche, nouveau, entrees, vide, libelleActions }) {
  return (
    <Stack>
      {nouveau ? <MenuNouveau nouveau={nouveau} /> : null}
      <TextInput
        type="search"
        className="amend-volet-recherche"
        {...REGLAGES.arbre.recherche}
        aria-label={recherche.libelle}
        placeholder={recherche.libelle}
        value={recherche.valeur}
        onChange={(ev) => recherche.surChange(ev.currentTarget.value)}
      />
      {entrees.length ? <Arbre entrees={entrees} libelleActions={libelleActions} /> : <Text>{vide}</Text>}
    </Stack>
  )
}

/** Choisir une destination dans une liste (« Déplacer… »), dans une fenêtre. */
export function FenetreChoix({
  ouverte,
  titre,
  libelle,
  options,
  libelleValider,
  libelleAnnuler,
  surValider,
  surFermer,
}) {
  const [valeur, setValeur] = useState(null)
  return (
    <Modal opened={ouverte} onClose={surFermer} title={titre} withCloseButton={false}>
      <Stack>
        <Select
          label={libelle}
          data={options}
          value={valeur}
          onChange={setValeur}
          allowDeselect={false}
          data-autofocus
        />
        <Group {...REGLAGES.fenetre.pied}>
          <Button {...REGLAGES.boutonSecondaire} onClick={surFermer}>
            {libelleAnnuler}
          </Button>
          <Button disabled={!valeur} onClick={() => surValider(valeur)}>
            {libelleValider}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}
