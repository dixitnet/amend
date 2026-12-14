// Composant de présentation : la page d'un document en format S (téléphone,
// vertical), d'après la maquette validée (docs/v2-format-S.md) : un bandeau
// fixe (volet gauche, titre, « Terminer » en modification, menu « … », volet
// droit tout à droite), le texte, deux tiroirs à onglets et, au besoin, un
// panneau plein écran (le partage). Mantine et Tabler tels quels ; réglages
// décidés dans design/feuilles/telephone.css (ADR 0008) ; textes traduits.
import { ActionIcon, Button, Drawer, Menu, Modal, NavLink, Tabs, Text, UnstyledButton } from '@mantine/core'
import { PictoDe } from '../pictos.jsx'
import { REGLAGES } from '../reglages.js'
import { useEffect, useRef, useState } from 'react'
import { ElementsDeMenu, EtatConnexion, LigneAlertes, PictoCompte } from './Coquille.jsx'
import { MenuNouveau } from './VoletDocuments.jsx'

/** Un tiroir à onglets, les deux de la même façon (Sylvain, 14/11/2026,
 * « harmoniser les volets gauche et droite avec une version réduite
 * uniquement avec picto », piste 1) : des onglets en pictos seuls sur toute la
 * largeur (nommés pour les lecteurs d'écran, nombre en pastille sur le picto),
 * et le nom de l'onglet ouvert en titre du tiroir. L'onglet ouvert peut être
 * piloté (`actif`, `surOnglet`). */
function Volet({ volet, position, ouvert, surFermer }) {
  const [local, setLocal] = useState(null)
  if (!volet) return null
  const valeur = volet.actif ?? local ?? volet.onglets[0]?.cle
  const titre = volet.onglets.find((o) => o.cle === valeur)?.libelle ?? volet.titre
  return (
    <Drawer opened={ouvert} onClose={surFermer} position={position} title={titre}>
      {/* Le menu « Nouveau » en tête du volet gauche, au-dessus des onglets (13/12/2026). */}
      {volet.nouveau ? (
        <div className="amend-volet-tete">
          <MenuNouveau nouveau={volet.nouveau} />
        </div>
      ) : null}
      <Tabs value={valeur} onChange={volet.surOnglet ?? setLocal} className="amend-volet-onglets">
        <Tabs.List grow aria-label={volet.titre}>
          {volet.onglets.map((o) => (
            <Tabs.Tab
              key={o.cle}
              value={o.cle}
              aria-label={o.libelle}
              leftSection={<PictoCompte role={o.icone} nombre={o.nombre} />}
            />
          ))}
        </Tabs.List>
        {volet.onglets.map((o) => (
          <Tabs.Panel key={o.cle} value={o.cle}>
            {o.contenu}
          </Tabs.Panel>
        ))}
      </Tabs>
    </Drawer>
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
 *   menu: Array<{ cle: string, libelle: string, icone?: string, titre?: boolean, coche?: boolean, surClic?: () => void }>,
 *   piedMenu?: string, surOuvrirMenu?: () => void,
 *   voletGauche: { titre: string, nouveau?: any, onglets: Array<{ cle: string, libelle: string, icone: string, contenu: any }> },
 *   voletDroit?: { titre: string, nombre?: number, occupe?: boolean, onglets: Array<{ cle: string, libelle: string, icone: string, nombre?: number, contenu: any }>, actif?: string, surOnglet?: (cle: string) => void } | null,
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
  voletGauche,
  voletDroit,
  volet,
  surVolet,
  panneau,
  editeur,
  alertes,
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
          <div className="amend-bandeau-titre">
            {surTitre ? (
              <UnstyledButton onClick={surTitre} aria-label={libelles.titre}>
                <Text {...REGLAGES.titreTelephone}>{titre}</Text>
              </UnstyledButton>
            ) : (
              <Text {...REGLAGES.titreTelephone}>{titre}</Text>
            )}
          </div>
          {enModification ? <Button onClick={surTerminer}>{libelles.terminer}</Button> : null}
          <Menu onOpen={surOuvrirMenu}>
            <Menu.Target>
              <ActionIcon {...REGLAGES.boutonActions} aria-label={libelles.actions}>
                <PictoDe role="autres" />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <ElementsDeMenu elements={menu} pied={piedMenu} champPicto="icone" />
            </Menu.Dropdown>
          </Menu>
          {voletDroit ? (
            <ActionIcon
              className="amend-bandeau-volet-droit"
              aria-label={libelles.droite}
              aria-expanded={volet === 'droite'}
              onClick={() => surVolet('droite')}
            >
              <PictoCompte role="modifications" nombre={voletDroit.nombre} occupe={voletDroit.occupe} />
            </ActionIcon>
          ) : null}
        </header>
      )}
      <main>
        {mention ? <Text>{mention}</Text> : null}
        {editeur}
      </main>
      <Volet volet={voletGauche} position="left" ouvert={volet === 'gauche'} surFermer={fermer} />
      <Volet volet={voletDroit} position="right" ouvert={volet === 'droite'} surFermer={fermer} />
      {panneau ? (
        <Modal opened onClose={panneau.surFermer} title={panneau.titre} fullScreen>
          {panneau.contenu}
        </Modal>
      ) : null}
    </div>
  )
}

/** Le plan d'un document : ses titres, en retrait selon le niveau. */
export function PlanDocument({ titres, vide, surChoix }) {
  if (!titres.length) return <Text className="amend-coquille-volet-vide">{vide}</Text>
  return titres.map((t) => (
    <NavLink
      key={t.id}
      component="button"
      className={`amend-plan-niveau-${t.niveau}`}
      label={t.texte}
      onClick={() => surChoix(t.id)}
    />
  ))
}
