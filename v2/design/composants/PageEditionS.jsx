// Composant de présentation : la page d'un document en format S (téléphone,
// vertical), d'après la maquette validée (docs/v2-format-S.md) : un bandeau
// fixe (volet gauche, titre, présence, « Terminer » en modification, menu « … »,
// compte, volet droit tout à droite), le texte, deux tiroirs et, au besoin, un
// panneau plein écran (le partage). Les tiroirs portent les volets des formats
// L et M tels quels, à la même largeur, par-dessus le texte avec un voile,
// comme Docs sur téléphone (Sylvain, 17/12/2026, étape 1). Mantine et Tabler
// tels quels ; réglages décidés dans design/feuilles/telephone.css (ADR 0008) ;
// textes traduits.
import { ActionIcon, Button, Drawer, Menu, Modal, Text, UnstyledButton } from '@mantine/core'
import { PictoDe } from '../pictos.jsx'
import { REGLAGES } from '../reglages.js'
import { useEffect, useRef } from 'react'
import {
  DansUnTiroir,
  ElementsDeMenu,
  EtatConnexion,
  LigneAlertes,
  MenuCompte,
  PictoCompte,
  Presence,
} from './Coquille.jsx'

/** Un tiroir : le volet de L tel quel, sans titre ni croix (on le ferme par le voile ou Échap), nommé pour
 * les lecteurs d'écran. Il reste monté fermé, comme les volets de L : l'onglet choisi ne change pas. */
function Tiroir({ libelle, position, ouvert, surFermer, children }) {
  if (!children) return null
  return (
    <Drawer.Root
      opened={ouvert}
      onClose={surFermer}
      position={position}
      className="amend-tiroir"
      keepMounted
      {...REGLAGES.tiroir}
    >
      <Drawer.Overlay />
      <Drawer.Content aria-label={libelle}>
        <Drawer.Body>
          <DansUnTiroir.Provider value>{children}</DansUnTiroir.Provider>
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  )
}

/**
 * @param {{
 *   titre: string, surTitre?: () => void,
 *   libelles: { gauche: string, droite: string, actions: string, terminer: string, titre: string },
 *   etat: string, connexion?: string, mention?: string | null,
 *   enModification: boolean, surTerminer: () => void,
 *   surEmplacementBarre?: (el: Element | null) => void,  la place de la barre de mise en forme dans le bandeau,
 *     pendant qu'on écrit (l'éditeur l'y pose)
 *   menu: Array<{ cle: string, libelle: string, picto?: string, titre?: boolean, coche?: boolean, surClic?: () => void }>,
 *     le menu « … », le même qu'en L et M,
 *   piedMenu?: string, surOuvrirMenu?: () => void,
 *   presence?: { libelle: string, personnes: Array<any> },  comme le bandeau de L (réduite),
 *   compte?: any,  le menu du compte, comme le bandeau de L,
 *   voletGauche: any,  le volet gauche de L (VoletPlanDocuments),
 *   voletDroit?: any,  le volet droit de L (VoletRelecture), ou rien,
 *   indicateurDroit?: { nombre?: number, occupe?: boolean },  la pastille du bouton du volet droit,
 *   volet: 'gauche' | 'droite' | null, surVolet: (v: 'gauche' | 'droite' | null) => void,
 *   panneau?: { titre: string, contenu: any, surFermer: () => void } | null,
 *   editeur: any,
 * }} p
 */
export function PageEditionS({
  titre,
  surTitre,
  libelles,
  etat,
  connexion,
  mention,
  enModification,
  surTerminer,
  surEmplacementBarre,
  menu,
  piedMenu,
  surOuvrirMenu,
  presence,
  compte,
  voletGauche,
  voletDroit,
  indicateurDroit,
  volet,
  surVolet,
  panneau,
  editeur,
  alertes,
  barreRecherche = null,
}) {
  // Clavier ouvert, Safari fait glisser la zone visible dans la page : un bandeau collé en haut de la page sortait
  // de l'écran, et le faire suivre se voyait (à-coups ; essais de Sylvain sur l'iPhone, 28/11/2026). Montage de
  // Docs (MainLayout) : un cadre de la hauteur de la zone visible, qui ne change qu'à l'ouverture et à la
  // fermeture du clavier ; la page ne défile plus, seul le texte défile, sous le bandeau.
  const cadre = useRef(null)
  useEffect(() => {
    const el = cadre.current
    const zone = window.visualViewport
    if (!el || !zone) return undefined
    const suivre = () => {
      el.style.setProperty('--amend-zone-haut', `${zone.offsetTop}px`)
      el.style.setProperty('--amend-zone-hauteur', `${zone.height}px`)
    }
    zone.addEventListener('scroll', suivre)
    zone.addEventListener('resize', suivre)
    suivre()
    return () => {
      zone.removeEventListener('scroll', suivre)
      zone.removeEventListener('resize', suivre)
    }
  }, [])
  const fermer = () => surVolet(null)
  // Pendant qu'on écrit, la barre de mise en forme prend la place du titre, avec « Terminer » en coche (Sylvain,
  // 28/11/2026 : « bandeau titre clavier fermé / bandeau style clavier ouvert »).
  const enEcriture = enModification && Boolean(surEmplacementBarre)
  return (
    <div className="amend-cadre-s" ref={cadre}>
      {/* La ligne des alertes, tout en haut, au-dessus du bandeau (Sylvain, 14/12/2026). */}
      <LigneAlertes alertes={alertes} />
      {enEcriture ? (
        <header className="amend-bandeau" data-connexion={connexion} data-amend-ecriture="">
          <div className="amend-bandeau-barre" ref={surEmplacementBarre} />
          {/* Hors ligne, l'état revient à côté de la coche : écrire sans savoir que rien n'est envoyé était
              le risque de ce bandeau (Sylvain, 30/11/2026, « lance 3 ») ; synchronisé ou en cours, rien. */}
          {connexion && connexion !== 'connecte' && connexion !== 'connexion' ? (
            <EtatConnexion libelle={etat} connexion={connexion} />
          ) : null}
          <ActionIcon aria-label={libelles.terminer} onClick={surTerminer} {...REGLAGES.terminerTelephone}>
            <PictoDe role="choisi" />
          </ActionIcon>
        </header>
      ) : (
        <header className="amend-bandeau" data-connexion={connexion}>
          <ActionIcon
            aria-label={libelles.gauche}
            aria-expanded={volet === 'gauche'}
            onClick={() => surVolet('gauche')}
          >
            <PictoDe role="plan" />
          </ActionIcon>
          {/* L'état de la synchronisation (13/11/2026), entre le volet gauche et le titre, où était l'étoile. */}
          <EtatConnexion libelle={etat} connexion={connexion} />
          {/* Le titre de la page, comme en L et M (`h1`), pour les lecteurs d'écran. */}
          <h1 className="amend-bandeau-titre">
            {surTitre ? (
              // Le nom du bouton reste le titre affiché, comme en L (axe : label-content-name-mismatch,
              // audit complet du 21/12/2026) ; « Renommer » en info-bulle.
              <UnstyledButton onClick={surTitre} title={libelles.titre}>
                <Text component="span" {...REGLAGES.titreTelephone}>
                  {titre}
                </Text>
              </UnstyledButton>
            ) : (
              <Text component="span" {...REGLAGES.titreTelephone}>
                {titre}
              </Text>
            )}
          </h1>
          {/* La présence des autres, réduite à côté du titre (Sylvain, 17/12/2026, étape 1). */}
          <Presence presence={presence} reduite />
          {enModification ? <Button onClick={surTerminer}>{libelles.terminer}</Button> : null}
          <Menu onOpen={surOuvrirMenu}>
            <Menu.Target>
              <ActionIcon {...REGLAGES.boutonActions} aria-label={libelles.actions}>
                <PictoDe role="autres" />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <ElementsDeMenu elements={menu} pied={piedMenu} />
            </Menu.Dropdown>
          </Menu>
          {compte ? <MenuCompte compte={compte} /> : null}
          {voletDroit ? (
            <ActionIcon
              className="amend-bandeau-volet-droit"
              aria-label={libelles.droite}
              aria-expanded={volet === 'droite'}
              onClick={() => surVolet('droite')}
            >
              <PictoCompte role="modifications" nombre={indicateurDroit?.nombre} occupe={indicateurDroit?.occupe} />
            </ActionIcon>
          ) : null}
        </header>
      )}
      {barreRecherche}
      <main>
        {mention ? <Text>{mention}</Text> : null}
        {editeur}
      </main>
      <Tiroir libelle={libelles.gauche} position="left" ouvert={volet === 'gauche'} surFermer={fermer}>
        {voletGauche}
      </Tiroir>
      <Tiroir libelle={libelles.droite} position="right" ouvert={volet === 'droite'} surFermer={fermer}>
        {voletDroit}
      </Tiroir>
      {panneau ? (
        <Modal opened onClose={panneau.surFermer} title={panneau.titre} fullScreen>
          {panneau.contenu}
        </Modal>
      ) : null}
    </div>
  )
}
