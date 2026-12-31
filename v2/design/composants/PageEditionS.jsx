// Composant de présentation : la page d'un document en format S (téléphone, vertical), refaite le 31/12/2026
// (Sylvain, « 1 a 8 », docs/v2-revues/2026-12-30-format-S-appli-claude-mistral.md ; écarts décidés avec Docs, qui garde deux
// volets latéraux) : un bandeau (retour à l'accueil, titre, présence, mode, « … »), le texte, une barre basse en
// lecture (Plan, Corrections, Commentaires, Margo), qui s'efface quand on descend dans le texte, et une feuille du bas à la place
// du volet droit. Pendant qu'on écrit, la barre de mise en forme prend la place du titre dans le bandeau ; dans l'appli
// (`surLeClavier`), elle se pose sur le clavier. Mantine et Tabler tels quels ; réglages décidés dans
// design/feuilles/telephone.css (ADR 0008) ; textes traduits.
import {
  ActionIcon,
  Badge,
  Button,
  Drawer,
  Menu,
  Modal,
  NavLink,
  SegmentedControl,
  Text,
  UnstyledButton,
} from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { PictoDe } from '../pictos.jsx'
import { REGLAGES } from '../reglages.js'
import { ElementsDeMenu, EtatConnexion, LigneAlertes, PictoCompte, Presence } from './Coquille.jsx'
import { Feuille } from './Feuille.jsx'

/** Le mode du moment, visible, et le choix d'un autre. */
function ChoixDuMode({ modes }) {
  const courant = modes.options.find((o) => o.valeur === modes.valeur)
  return (
    <Menu>
      <Menu.Target>
        {/* Le nom du bouton contient le mode affiché (axe : label-content-name-mismatch). */}
        <Button {...REGLAGES.modeS} aria-label={modes.nom} rightSection={<PictoDe role="deplier" />}>
          {courant?.libelle}
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <ElementsDeMenu
          elements={modes.options.map((o) => ({
            cle: o.valeur,
            libelle: o.libelle,
            coche: o.valeur === modes.valeur,
            surClic: () => modes.surChange(o.valeur),
          }))}
        />
      </Menu.Dropdown>
    </Menu>
  )
}

/** Le menu « … » : une feuille courte, les actions les plus fréquentes en grand, puis les autres. */
function ActionsEnFeuille({ libelle, actions, ouvert, surFermer }) {
  // Un geste ferme la feuille, puis agit : une fenêtre ouverte par lui reçoit le foyer.
  const geste = (a) => () => {
    surFermer()
    a.surClic()
  }
  return (
    <Drawer.Root opened={ouvert} onClose={surFermer} className="amend-actions" {...REGLAGES.actionsS.tiroir}>
      <Drawer.Overlay />
      <Drawer.Content aria-label={libelle}>
        <Drawer.Body>
          <div className="amend-actions-grandes">
            {actions.grandes.map((a) => (
              <UnstyledButton key={a.cle} onClick={geste(a)} aria-label={a.nom} aria-pressed={a.actif}>
                <PictoDe role={a.picto} />
                <Text {...REGLAGES.actionsS.libelle}>{a.libelle}</Text>
              </UnstyledButton>
            ))}
          </div>
          {actions.taille ? (
            <div className="amend-actions-taille">
              <Text>{actions.taille.libelle}</Text>
              <SegmentedControl
                aria-label={actions.taille.libelle}
                value={actions.taille.valeur}
                data={actions.taille.options.map((o) => ({ value: o.valeur, label: o.libelle }))}
                onChange={actions.taille.surChange}
              />
            </div>
          ) : null}
          {actions.autres.map((a) => (
            <NavLink
              key={a.cle}
              component="button"
              label={a.libelle}
              leftSection={<PictoDe role={a.picto} />}
              {...(a.danger ? REGLAGES.actionsS.danger : {})}
              onClick={geste(a)}
            />
          ))}
          {actions.pied ? (
            <Text className="amend-actions-pied" {...REGLAGES.actionsS.pied}>
              {actions.pied}
            </Text>
          ) : null}
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  )
}

/**
 * La barre basse s'efface quand la personne descend dans le texte, et revient quand elle remonte ou arrive au bout. Un
 * défilement que l'application décide (reprendre sa lecture, aller à un titre) ne l'efface pas.
 */
function useBarreEffacee() {
  const [effacee, setEffacee] = useState(false)
  const position = useRef(0)
  const parLaPersonne = useRef(false)
  const repos = useRef(null)
  const geste = () => (parLaPersonne.current = true)
  const surDefilement = (e) => {
    // L'élan continue après le doigt levé : le geste ne finit qu'avec le défilement.
    clearTimeout(repos.current)
    repos.current = setTimeout(() => (parLaPersonne.current = false), REGLAGES.barreBasse.repos)
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget
    const pas = scrollTop - position.current
    if (Math.abs(pas) < REGLAGES.barreBasse.seuil) return
    position.current = scrollTop
    const auBout = scrollTop <= 0 || scrollHeight - scrollTop - clientHeight < REGLAGES.barreBasse.seuil
    setEffacee(parLaPersonne.current && pas > 0 && !auBout)
  }
  return {
    effacee,
    montrer: () => setEffacee(false),
    ecoutes: { onScroll: surDefilement, onTouchMove: geste, onWheel: geste },
  }
}

/**
 * @param {{
 *   titre: string, surTitre?: () => void,
 *   retour: { libelle: string, surClic: () => void },
 *   libelles: { actions: string, terminer: string, titre: string, outils: string, agrandir: string, reduire: string,
 *     fermer: string },
 *   etat: string, connexion?: string, mention?: string | null,
 *   modes?: { nom: string, valeur: string, options: Array<{ valeur: string, libelle: string }>,
 *     surChange: (v: string) => void } | null,
 *   enModification: boolean, surTerminer: () => void,
 *   surLeClavier?: boolean,  l'appli : la barre de mise en forme se pose sur le clavier, et non dans le bandeau,
 *   surEmplacementBarre?: (el: Element | null) => void,  la place de la barre de mise en forme pendant qu'on écrit
 *     (l'éditeur l'y pose)
 *   actions: { grandes: any[], autres: any[], taille?: any, pied?: string },  la feuille du menu « … »,
 *   surOuvrirActions?: () => void,
 *   presence?: { libelle: string, personnes: Array<any> },  réduite, à côté du titre,
 *   outils: Array<{ cle: string, libelle: string, picto: string, nombre?: number, occupe?: boolean }>,  la barre basse,
 *   feuille?: { cle: string, titre: string, contenu: any } | null,  l'outil ouvert dans la feuille du bas,
 *   surOutil: (cle: string | null) => void,
 *   panneau?: { titre: string, contenu: any, surFermer: () => void } | null,
 *   editeur: any,
 * }} p
 */
export function PageEditionS({
  titre,
  surTitre,
  retour,
  libelles,
  etat,
  connexion,
  mention,
  modes,
  enModification,
  surTerminer,
  surLeClavier = false,
  surEmplacementBarre,
  actions,
  surOuvrirActions,
  presence,
  outils,
  feuille,
  surOutil,
  panneau,
  editeur,
  alertes,
  barreRecherche = null,
}) {
  // Clavier ouvert, Safari fait glisser la zone visible dans la page : un bandeau collé en haut de la page sortait
  // de l'écran, et le faire suivre se voyait (à-coups ; essais de Sylvain sur l'iPhone, 28/11/2026). Montage de
  // Docs (MainLayout) : un cadre de la hauteur de la zone visible, qui ne change qu'à l'ouverture et à la
  // fermeture du clavier ; la page ne défile plus, seul le texte défile, sous le bandeau. Le bas du cadre est donc
  // le haut du clavier : la feuille et, dans l'appli, la barre de mise en forme s'y posent.
  const cadre = useRef(null)
  useEffect(() => {
    const el = cadre.current
    const zone = window.visualViewport
    if (!el || !zone) return undefined
    const suivre = () => {
      el.style.setProperty('--amend-zone-haut', `${zone.offsetTop}px`)
      el.style.setProperty('--amend-zone-hauteur', `${zone.height}px`)
      // Clavier ouvert, la moitié de ce qui reste ne suffit pas pour taper : la feuille prend toute la place.
      el.toggleAttribute('data-clavier', zone.height < window.innerHeight * REGLAGES.feuille.clavier)
    }
    zone.addEventListener('scroll', suivre)
    zone.addEventListener('resize', suivre)
    suivre()
    return () => {
      zone.removeEventListener('scroll', suivre)
      zone.removeEventListener('resize', suivre)
    }
  }, [])
  const [actionsOuvertes, setActionsOuvertes] = useState(false)
  const { effacee, montrer, ecoutes } = useBarreEffacee()
  // La feuille fermée, son bouton reprend le foyer (lecteurs d'écran, clavier).
  const barre = useRef(null)
  const precedente = useRef(null)
  const ouverte = feuille?.cle ?? null
  useEffect(() => {
    const avant = precedente.current
    precedente.current = ouverte
    if (ouverte || !avant) return
    montrer()
    if (document.activeElement === document.body)
      barre.current?.querySelector(`[data-amend-outil="${avant}"]`)?.focus({ preventScroll: true })
  }, [ouverte])
  // Pendant qu'on écrit, la barre de mise en forme prend la place du titre, avec « Terminer » en coche (Sylvain,
  // 28/11/2026 : « bandeau titre clavier fermé / bandeau style clavier ouvert ») ; dans l'appli, elle est sur le clavier.
  const enEcriture = enModification && Boolean(surEmplacementBarre)
  const horsLigne = connexion && connexion !== 'connecte' && connexion !== 'connexion'
  return (
    <div className="amend-cadre-s" ref={cadre}>
      {/* La ligne des alertes, tout en haut, au-dessus du bandeau (Sylvain, 14/12/2026). */}
      <LigneAlertes alertes={alertes} />
      {enEcriture && !surLeClavier ? (
        <header className="amend-bandeau" data-connexion={connexion} data-amend-ecriture="">
          <div className="amend-bandeau-barre" ref={surEmplacementBarre} />
          {/* Hors ligne, l'état revient à côté de la coche : écrire sans savoir que rien n'est envoyé était
              le risque de ce bandeau (Sylvain, 30/11/2026, « lance 3 ») ; synchronisé ou en cours, rien. */}
          {horsLigne ? <EtatConnexion libelle={etat} connexion={connexion} /> : null}
          <ActionIcon aria-label={libelles.terminer} onClick={surTerminer} {...REGLAGES.terminerTelephone}>
            <PictoDe role="choisi" />
          </ActionIcon>
        </header>
      ) : (
        <header className="amend-bandeau" data-connexion={connexion}>
          <ActionIcon aria-label={retour.libelle} onClick={retour.surClic}>
            <PictoDe role="retourAccueil" />
          </ActionIcon>
          {/* L'état de la synchronisation : à l'œil, seulement hors ligne (13/12/2026). */}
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
          {modes ? <ChoixDuMode modes={modes} /> : null}
          {mention ? <Badge {...REGLAGES.mentionS}>{mention}</Badge> : null}
          <ActionIcon
            {...REGLAGES.boutonActions}
            aria-label={libelles.actions}
            aria-haspopup="dialog"
            aria-expanded={actionsOuvertes}
            onClick={() => {
              surOuvrirActions?.()
              setActionsOuvertes(true)
            }}
          >
            <PictoDe role="autres" />
          </ActionIcon>
        </header>
      )}
      {barreRecherche}
      <main {...ecoutes}>{editeur}</main>
      {enEcriture && surLeClavier ? (
        <div className="amend-barre-clavier">
          <div className="amend-bandeau-barre" ref={surEmplacementBarre} />
          <Button {...REGLAGES.terminerClavier} onClick={surTerminer}>
            {libelles.terminer}
          </Button>
        </div>
      ) : null}
      {feuille ? (
        <Feuille
          key={feuille.cle}
          titre={feuille.titre}
          libelles={{ agrandir: libelles.agrandir, reduire: libelles.reduire, fermer: libelles.fermer }}
          surFermer={() => surOutil(null)}
        >
          {feuille.contenu}
        </Feuille>
      ) : null}
      {!feuille && !enEcriture && outils.length ? (
        <nav
          ref={barre}
          className="amend-barre-basse"
          aria-label={libelles.outils}
          data-effacee={effacee || undefined}
          inert={effacee}
        >
          {outils.map((o) => (
            <UnstyledButton key={o.cle} data-amend-outil={o.cle} onClick={() => surOutil(o.cle)}>
              <PictoCompte role={o.picto} nombre={o.nombre} occupe={o.occupe} />
              <Text {...REGLAGES.barreBasse.libelle}>{o.libelle}</Text>
            </UnstyledButton>
          ))}
        </nav>
      ) : null}
      <ActionsEnFeuille
        libelle={libelles.actions}
        actions={actions}
        ouvert={actionsOuvertes}
        surFermer={() => setActionsOuvertes(false)}
      />
      {panneau ? (
        <Modal opened onClose={panneau.surFermer} title={panneau.titre} fullScreen>
          {panneau.contenu}
        </Modal>
      ) : null}
    </div>
  )
}
