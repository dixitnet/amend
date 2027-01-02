// Composants de présentation de la coquille des formats M et L
// (docs/v2-formats-M-L.md) : l'AppShell de Mantine (bandeau, volet gauche,
// texte, volet droit), le bandeau, les volets, l'alerte hors ligne et les
// fenêtres. Ils n'appellent rien et ne décident rien : l'application dit quels
// volets sont ouverts, leur donne leurs textes traduits et reçoit les gestes
// par les fonctions de rappel. Valeurs : design/reglages.js et
// design/feuilles/coquille.css (ADR 0008).
import {
  AppShell,
  useAppShellResize,
  Container,
  Group,
  Stack,
  Text,
  ActionIcon,
  Button,
  Menu,
  Avatar,
  Tooltip,
  Indicator,
  Badge,
  Tabs,
  NavLink,
  ScrollArea,
  Anchor,
  Alert,
  Modal,
  TextInput,
  Textarea,
  UnstyledButton,
  VisuallyHidden,
  SegmentedControl,
} from '@mantine/core'
import { useRef, useState } from 'react'
import { REGLAGES } from '../reglages.js'
import { PictoDe } from '../pictos.jsx'
import { ChoixDeMenu } from './ChoixDeMenu.jsx'
import { Marque } from './Picto.jsx'
import { MenuNouveau } from './VoletDocuments.jsx'

const C = REGLAGES.coquille

/** Le corps d'un volet, qui défile : une section de l'AppShell. */
const CorpsDeVolet = ({ children }) => (
  <AppShell.Section grow component={ScrollArea}>
    {children}
  </AppShell.Section>
)

/**
 * La coquille : bandeau en haut, volet gauche redimensionnable, texte, volet
 * droit. `voletDroit` absent : pas de volet droit (écran de la liste).
 * Un volet replié est inactif (`inert`, comme Docs) : ni clavier ni lecteur
 * d'écran n'y entrent.
 * `connexion` : l'état de la connexion, en attribut seulement (rien n'est
 * affiché hors ligne mis à part, comme Docs).
 */
export function Coquille({
  connexion,
  bandeau,
  voletGauche,
  voletDroit,
  alertes,
  gaucheOuvert,
  droiteOuvert,
  libelleRedimension,
  libelleRedimensionDroite,
  compteur,
  children,
  zoneTexte,
  barreRecherche = null,
}) {
  const resize = useAppShellResize({
    navbar: { min: C.voletGauche.min, max: C.voletGauche.max, label: libelleRedimension },
    aside: { min: C.voletDroit.min, max: C.voletDroit.max, label: libelleRedimensionDroite },
  })
  const replie = (ouvert) => ({ desktop: !ouvert, mobile: !ouvert })
  // La ligne des alertes, tout en haut de la page et sur toute sa largeur, au-dessus du bandeau et des
  // volets (Sylvain, 14/12/2026) : elle pousse la page, l'AppShell (en mode statique) prend le reste.
  return (
    <div className="amend-coquille-cadre">
      <LigneAlertes alertes={alertes} />
      <AppShell
        data-connexion={connexion}
        resize={resize}
        {...C.appShell}
        header={{ height: C.bandeau }}
        navbar={{ width: C.voletGauche.largeur, breakpoint: C.pointDeRupture, collapsed: replie(gaucheOuvert) }}
        aside={
          voletDroit
            ? { width: C.voletDroit.largeur, breakpoint: C.pointDeRupture, collapsed: replie(droiteOuvert) }
            : undefined
        }
      >
        <AppShell.Header>{bandeau}</AppShell.Header>
        <AppShell.Navbar {...C.filetVolets} inert={!gaucheOuvert}>
          {voletGauche}
        </AppShell.Navbar>
        {voletDroit ? (
          <AppShell.Aside {...C.filetVolets} inert={!droiteOuvert}>
            {voletDroit}
          </AppShell.Aside>
        ) : null}
        {/* `zoneTexte` : rappel de référence vers la zone centrale, où l'éditeur reçoit les clics dans le blanc. */}
        <AppShell.Main ref={zoneTexte}>
          {barreRecherche}
          {/* Le texte défile seul, son ascenseur le long de la colonne (comme
            Docs) : le bandeau et les volets ne bougent pas. Les tests de la
            pile font défiler le texte par cette classe. */}
          <div className="amend-coquille-defilement">{children}</div>
          {/* Le nombre de signes, en bas à droite du texte (Sylvain, 15/12/2026, « 3 ») : texte déjà traduit. */}
          {compteur ? (
            <Text className="amend-coquille-compteur" aria-live="off" {...C.compteur}>
              {compteur}
            </Text>
          ) : null}
        </AppShell.Main>
      </AppShell>
    </div>
  )
}

/**
 * La colonne du texte (Container de Mantine, réglage de taille). Marquée pour
 * la feuille du texte (largeur de la colonne, réglage css.epure.colonne).
 */
export const ColonneTexte = ({ children }) => <Container data-amend-colonne="">{children}</Container>

/**
 * Le zoom du texte de l'éditeur (11/11/2026, comme la v1) : le palier choisi,
 * en pour cent (REGLAGES.zoom), que la feuille de l'éditeur applique au texte
 * seul (réglage css.editeur.zoom). Dans tous les formats. `lecture` : le mode
 * Lire, où les commentaires ne se voient pas (réglage css.editeur.lecture).
 * `numeros` : les numéros de paragraphes dans la marge (réglage css.editeur.numeros).
 */
export const ZoneZoom = ({ zoom, lecture = false, numeros = false, children }) => (
  <div
    className="amend-texte"
    data-amend-zoom={zoom}
    data-amend-lecture={lecture ? '' : undefined}
    data-amend-numeros={numeros ? '' : undefined}
  >
    {children}
  </div>
)

/**
 * Les éléments d'un menu « … » : une action ; un titre de groupe (`titre`) ;
 * un choix parmi plusieurs (`coche` : vrai pour celui retenu ; la coche garde sa place, invisible, devant les
 * autres : réglage css.coquille.coches) ; un réglage à allumer ou éteindre (`coche` et `bascule`).
 * `pied` : un texte en bas du menu, comme le nombre de mots du menu de Docs.
 */
export function ElementsDeMenu({ elements, pied, champPicto = 'picto' }) {
  return (
    <>
      {elements.map((a) => [
        a.separe ? <Menu.Divider key={`${a.cle}-sep`} /> : null,
        a.titre ? (
          <Menu.Label key={a.cle}>{a.libelle}</Menu.Label>
        ) : a.coche !== undefined ? (
          <ChoixDeMenu key={a.cle} coche={a.coche} bascule={a.bascule} surClic={a.surClic}>
            {a.libelle}
          </ChoixDeMenu>
        ) : (
          <Menu.Item key={a.cle} leftSection={<PictoDe role={a[champPicto]} />} onClick={a.surClic}>
            {a.libelle}
          </Menu.Item>
        ),
      ])}
      {pied ? [<Menu.Divider key="pied-sep" />, <Menu.Label key="pied">{pied}</Menu.Label>] : null}
    </>
  )
}

/** L'étoile des favoris, devant le titre d'un document (Sylvain, 10/11/2026). */
const Etoile = ({ favori }) => (
  <ActionIcon aria-label={favori.libelle} aria-pressed={favori.actif} onClick={favori.surBasculer}>
    <PictoDe role={favori.actif ? 'favoriActif' : 'favori'} />
  </ActionIcon>
)

/** Le titre du document, modifiable d'un clic (Sylvain, 10/11/2026) : Entrée
 * ou sortie du champ enregistrent, Échap annule. Sans `renommer`, un titre. */
function TitreModifiable({ titre, renommer }) {
  const [edition, setEdition] = useState(false)
  // Entrée puis la perte du champ ne valident qu'une fois (audit du 10/11/2026).
  const valide = useRef(false)
  if (!renommer)
    return (
      <Text component="h1" className="amend-coquille-titre">
        {titre}
      </Text>
    )
  if (edition) {
    const valider = (v) => {
      if (valide.current) return
      valide.current = true
      setEdition(false)
      if (v !== renommer.valeur) renommer.surValider(v)
    }
    return (
      <form
        className="amend-coquille-titre"
        onSubmit={(e) => (e.preventDefault(), valider(new FormData(e.currentTarget).get('titre')))}
      >
        <TextInput
          name="titre"
          aria-label={renommer.libelle}
          defaultValue={renommer.valeur}
          autoFocus
          onBlur={(e) => valider(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Escape' && setEdition(false)}
        />
      </form>
    )
  }
  return (
    <Text component="h1" className="amend-coquille-titre">
      {/* Le nom du bouton reste le titre affiché (axe : label-content-name-mismatch) ; « Renommer » en info-bulle. */}
      <UnstyledButton title={renommer.libelle} onClick={() => ((valide.current = false), setEdition(true))}>
        {titre}
      </UnstyledButton>
    </Text>
  )
}

/**
 * Le bandeau : volet gauche, étoile des favoris, titre (modifiable d’un clic), mention du mode (« Mode correction »,
 * « Lecture seule »), puis (document) le choix du mode d'un éditeur
 * (Éditer, Corriger, Lire), « Terminer »,
 * présence, « Partager », menu « … », compte,
 * volet droit. Le volet gauche est toujours là ; le reste est facultatif.
 */
/** Le picto de chaque état de la connexion (tout autre état : hors ligne). */
const ETAT_PICTO = { connecte: 'synchro', connexion: 'synchroEnCours' }

/** L'état de la mise à jour du document : un picto (synchronisé, en cours, hors
 * ligne), son libellé en infobulle ; au bandeau des formats L et M comme au
 * téléphone (Sylvain, 17/11/2026). */
export function EtatConnexion({ libelle, connexion }) {
  return (
    <span role="status" aria-label={libelle} title={libelle} className="amend-synchro" data-connexion={connexion}>
      <PictoDe role={ETAT_PICTO[connexion] ?? 'horsLigne'} />
    </span>
  )
}

export function Bandeau({
  voletGauche,
  titre,
  renommer,
  favori,
  mention,
  modes,
  terminer,
  presence,
  etat,
  actions,
  compte,
  voletDroit,
  propositionTitre = null,
}) {
  return (
    <div className="amend-coquille-bandeau">
      <ActionIcon aria-label={voletGauche.libelle} aria-expanded={voletGauche.ouvert} onClick={voletGauche.surClic}>
        <PictoDe role="plan" />
      </ActionIcon>
      {favori ? <Etoile favori={favori} /> : null}
      <TitreModifiable titre={titre} renommer={renommer} />
      {/* Un document sans titre qui commence par un titre : le reprendre, d'un clic (Sylvain, 30/12/2026). */}
      {propositionTitre ? (
        <Button
          className="amend-coquille-proposition"
          title={propositionTitre.libelle}
          {...REGLAGES.propositionTitre}
          onClick={propositionTitre.surClic}
        >
          {propositionTitre.libelle}
        </Button>
      ) : null}
      {mention ? <Badge>{mention}</Badge> : null}
      {/* La présence des autres personnes, au milieu du bandeau, chacune de sa couleur
          (celle de son curseur ; Sylvain, 17/11/2026). */}
      <div className="amend-coquille-presence">
        <Presence presence={presence} />
      </div>
      {modes ? (
        <SegmentedControl
          aria-label={modes.libelle}
          value={modes.valeur}
          data={modes.options.map((o) => ({ value: o.valeur, label: o.libelle }))}
          onChange={modes.surChange}
        />
      ) : null}
      {terminer ? (
        <Button {...REGLAGES.boutonSecondaire} onClick={terminer.surClic}>
          {terminer.libelle}
        </Button>
      ) : null}
      {etat ? <EtatConnexion libelle={etat.libelle} connexion={etat.connexion} /> : null}
      {/* « Partager » et le nombre de signes et de mots sont dans ce menu, mis en avant (Sylvain, 14/12/2026 :
          « alléger l'interface »). Docs garde « Partager » dans la barre : écart décidé. */}
      {actions?.elements.length ? (
        <Menu onOpen={actions.surOuvrir}>
          <Menu.Target>
            <ActionIcon {...REGLAGES.boutonActions} aria-label={actions.libelle}>
              <PictoDe role="autres" />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            <ElementsDeMenu elements={actions.elements} pied={actions.pied} />
          </Menu.Dropdown>
        </Menu>
      ) : null}
      {compte ? <MenuCompte compte={compte} /> : null}
      {voletDroit ? (
        // Le volet ouvert, ses onglets portent déjà leurs nombres (Sylvain, 30/12/2026).
        <Indicator
          {...REGLAGES.nombreSuggestions}
          label={voletDroit.nombre}
          disabled={!voletDroit.nombre || voletDroit.ouvert}
        >
          <ActionIcon aria-label={voletDroit.libelle} aria-expanded={voletDroit.ouvert} onClick={voletDroit.surClic}>
            <PictoDe role="modifications" />
          </ActionIcon>
        </Indicator>
      ) : null}
    </div>
  )
}

/** La présence des autres personnes, chacune de sa couleur (celle de son curseur ; Sylvain, 17/11/2026) : un
 * avatar par personne, son nom en infobulle, un clic mène à son curseur. `reduite` (format S, Sylvain,
 * 17/12/2026, étape 1) : le premier avatar et « +n », qui ouvrent la liste des personnes (pas d'infobulle au
 * doigt) ; `presence.libelle` nomme ce bouton et titre la liste. */
export function Presence({ presence, reduite = false }) {
  const personnes = presence?.personnes ?? []
  if (!personnes.length) return null
  if (reduite) {
    const visibles = personnes.slice(0, REGLAGES.presenceS.visibles)
    const reste = personnes.length - visibles.length
    return (
      <Menu>
        <Menu.Target>
          <UnstyledButton className="amend-presence-reduite" aria-label={presence.libelle}>
            <Avatar.Group aria-hidden>
              {visibles.map((p) => (
                <Avatar key={p.cle} name={p.nom} {...REGLAGES.couleurDePersonne(p.couleur)} />
              ))}
              {reste > 0 ? <Avatar>{`+${reste}`}</Avatar> : null}
            </Avatar.Group>
          </UnstyledButton>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>{presence.libelle}</Menu.Label>
          {personnes.map((p) => (
            <Menu.Item
              key={p.cle}
              leftSection={<Avatar name={p.nom} aria-hidden {...REGLAGES.couleurDePersonne(p.couleur)} />}
              aria-label={p.libelleAller ?? p.nom}
              onClick={p.surClic}
            >
              {p.nom}
            </Menu.Item>
          ))}
        </Menu.Dropdown>
      </Menu>
    )
  }
  return (
    <Tooltip.Group>
      <Avatar.Group aria-label={presence.libelle} role="group">
        {personnes.map((p) => (
          <Tooltip key={p.cle} label={p.nom}>
            <Avatar
              component="button"
              type="button"
              name={p.nom}
              {...REGLAGES.couleurDePersonne(p.couleur)}
              aria-label={p.libelleAller ?? p.nom}
              onClick={p.surClic}
            />
          </Tooltip>
        ))}
      </Avatar.Group>
    </Tooltip.Group>
  )
}

/** Le menu du compte, sous son propre avatar, aux trois formats (format S : Sylvain, 17/12/2026, étape 1). */
export function MenuCompte({ compte }) {
  return (
    <Menu>
      <Menu.Target>
        <UnstyledButton className="amend-bouton-compte">
          {/* Son propre avatar, neutre : ses initiales sur gris (13/12/2026) ; la présence des autres garde
              leurs couleurs, celles de leurs corrections. Les initiales sont décoratives : le bouton se
              nomme par son libellé, masqué à l'écran (un `aria-label` qui ne les contient pas est un défaut
              pour axe-core). */}
          <VisuallyHidden>{compte.libelle}</VisuallyHidden>
          <Avatar name={compte.nom} aria-hidden {...REGLAGES.avatarCompte} />
        </UnstyledButton>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{compte.courriel || compte.nom}</Menu.Label>
        {compte.actions.map((a) => (
          <Menu.Item key={a.cle} leftSection={<PictoDe role={a.picto} />} onClick={a.surClic}>
            {a.libelle}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  )
}

/** Le plan : les titres du document, celui de la lecture en cours marqué. L'onglet « Plan » du volet gauche en L et
 * M, une feuille du bas au format S. */
export function PlanDuDocument({ plan, surTitre, vide }) {
  return (
    <div className="amend-plan">
      {plan.length ? (
        plan.map((t) => (
          <NavLink
            key={t.cle}
            component="button"
            label={t.libelle}
            active={t.actif}
            data-niveau={t.niveau}
            onClick={() => surTitre(t.cle)}
          />
        ))
      ) : (
        <Text className="amend-coquille-volet-vide">{vide}</Text>
      )}
    </div>
  )
}

/** Le volet gauche d'un document : onglets Plan et Documents (le contenu de
 * l'onglet Documents : VoletDocuments), sans marque en tête (Sylvain, 10/11/2026).
 * `nouveau` : le menu « Nouveau », en tête, au-dessus des onglets (13/12/2026). */
export function VoletPlanDocuments({ onglets, plan, surTitre, videPlan, documents, nouveau, ongletInitial = 'plan' }) {
  return (
    <>
      {nouveau ? (
        <div className="amend-coquille-tete-volet">
          <MenuNouveau nouveau={nouveau} />
        </div>
      ) : null}
      <Tabs defaultValue={ongletInitial} className="amend-coquille-onglets">
        <Tabs.List grow>
          <Tabs.Tab value="plan" leftSection={<PictoDe role="plan" />}>
            {onglets.plan}
          </Tabs.Tab>
          <Tabs.Tab value="documents" leftSection={<PictoDe role="documents" />}>
            {onglets.documents}
          </Tabs.Tab>
        </Tabs.List>
        <CorpsDeVolet>
          <Tabs.Panel value="plan">
            <PlanDuDocument plan={plan} surTitre={surTitre} vide={videPlan} />
          </Tabs.Panel>
          <Tabs.Panel value="documents">{documents}</Tabs.Panel>
        </CorpsDeVolet>
      </Tabs>
    </>
  )
}

/** Un picto avec son nombre en pastille (les tâches en attente : suggestions,
 * commentaires ouverts ; Sylvain, 12/11/2026) ; sans nombre, le picto seul. */
export function PictoCompte({ role, nombre, occupe = false }) {
  // Margo au travail : sans nombre, une pastille animée sans chiffre.
  const reglage =
    nombre || !occupe ? REGLAGES.nombreSuggestions : { ...REGLAGES.nombreSuggestions, ...REGLAGES.margoOccupe }
  return (
    // Pas de « 0 » dans la pastille animée de Margo (Mantine montre le zéro ; audit complet du 29/11/2026).
    <Indicator {...reglage} label={nombre || undefined} disabled={!nombre && !occupe} processing={Boolean(occupe)}>
      <PictoDe role={role} />
    </Indicator>
  )
}

/** Un onglet compact (Sylvain, 12/11/2026 : les onglets du volet droit sur
 * une ligne) : le texte pour l'onglet actif seulement ; les autres, leur
 * picto et leur nombre, nommés pour les lecteurs d'écran. Le rôle du picto
 * est celui de l'onglet, sauf mention. */
function OngletCompact({ valeur, actif, libelle, nombre, role = valeur }) {
  return (
    <Tabs.Tab value={valeur} aria-label={libelle} leftSection={<PictoCompte role={role} nombre={nombre} />}>
      {actif === valeur ? libelle : null}
    </Tabs.Tab>
  )
}

/** Le volet droit : onglets Suggestions, Commentaires, Margo (IA) et Notes, ou l'historique seul. Le titre
 * (« Relecture ») n'est plus affiché (Sylvain, 10/11/2026) : il nomme les
 * onglets pour les lecteurs d'écran. L'onglet ouvert peut être piloté
 * (`actif`, `surOnglet`) : « Corriger » ouvre Margo (étape 8). Un onglet n'est
 * là que si son contenu est donné : sans `margo`, pas d'onglet Margo (le
 * correcteur n'y a pas accès) ; sans `notes`, pas d'onglet Notes (le document
 * n'en a pas) ; en Lire, les notes seules (Sylvain, 06/12/2026). L'onglet
 * Notes n'a pas de nombre. */
export function VoletRelecture({
  titre,
  onglets,
  nombres = {},
  modifications,
  commentaires,
  margo,
  notes,
  historique,
  actif,
  surOnglet,
}) {
  const [local, setLocal] = useState(null)
  // L'historique ouvert prend tout le volet, à la place des onglets : le texte montre alors une version, où
  // corrections, commentaires et notes n'ont plus cours (Sylvain, 09/12/2026). La liste et son en-tête sont
  // ceux de BlockNote, placés par l'éditeur dans l'élément que rend `historique` (rappel de référence).
  if (historique)
    return (
      <CorpsDeVolet>
        <div ref={historique} className="amend-historique" />
      </CorpsDeVolet>
    )
  const presents = [
    modifications ? { cle: 'modifications', contenu: modifications, nombre: nombres.modifications } : null,
    commentaires ? { cle: 'commentaires', contenu: commentaires, nombre: nombres.commentaires, garde: true } : null,
    margo ? { cle: 'margo', contenu: margo } : null,
    notes ? { cle: 'notes', contenu: notes, role: 'note' } : null,
  ].filter(Boolean)
  const voulu = actif ?? local
  const valeur = presents.some((o) => o.cle === voulu) ? voulu : presents[0]?.cle
  return (
    <>
      <Tabs value={valeur} onChange={surOnglet ?? setLocal} className="amend-coquille-onglets">
        <Tabs.List aria-label={titre}>
          {presents.map((o) => (
            <OngletCompact
              key={o.cle}
              valeur={o.cle}
              actif={valeur}
              libelle={onglets[o.cle]}
              nombre={o.nombre}
              role={o.role ?? o.cle}
            />
          ))}
        </Tabs.List>
        <CorpsDeVolet>
          {presents.map((o) => (
            <Tabs.Panel key={o.cle} value={o.cle} keepMounted={o.garde}>
              <div className="amend-coquille-volet-corps">{o.contenu}</div>
            </Tabs.Panel>
          ))}
        </CorpsDeVolet>
      </Tabs>
    </>
  )
}

/**
 * La liste des fils de commentaires (comme Docs : un filtre « Ouverts »,
 * « Résolus », puis la liste). La liste elle-même est celle de BlockNote,
 * placée par l'éditeur dans l'élément que rend `cible` (rappel de référence).
 */
export function ListeDesFils({ filtre, cible }) {
  return (
    <Stack>
      <SegmentedControl
        aria-label={filtre.libelle}
        value={filtre.valeur}
        data={filtre.options.map((o) => ({ value: o.valeur, label: o.libelle }))}
        onChange={filtre.surChange}
      />
      <div ref={cible} className="amend-fils" />
    </Stack>
  )
}

/** Un texte simple dans un volet (onglet vide, par exemple). */
export const TexteDeVolet = ({ texte }) => <Text>{texte}</Text>

/** La ligne des alertes, tout en haut de la page (14/12/2026) : `alertes`, la plus grave en premier, chacune
 * `{ cle, niveau: 'info' | 'alerte' | 'urgence', texte, picto?, action?: { libelle, surClic } }` ; sans alerte,
 * rien. Docs pose son alerte hors ligne dans l'en-tête du document (AlertOffline) : écart décidé le 14/12/2026. */
export function LigneAlertes({ alertes }) {
  const L = REGLAGES.ligneAlertes
  if (!alertes?.length) return null
  return (
    <div className="amend-ligne-alertes">
      {alertes.map((a) => (
        <Alert
          key={a.cle}
          {...L.alerte}
          {...L.niveaux[a.niveau]}
          icon={<PictoDe role={a.picto ?? a.niveau} />}
          role={a.niveau === 'urgence' ? 'alert' : 'status'}
        >
          {a.texte}
          {a.action ? (
            <>
              {' '}
              <Button {...L.bouton} {...L.niveaux[a.niveau]} onClick={a.action.surClic}>
                {a.action.libelle}
              </Button>
            </>
          ) : null}
        </Alert>
      ))}
    </div>
  )
}

/** Une fenêtre (Modal de Mantine) : le partage, par exemple. */
export const Fenetre = ({ ouverte, titre, surFermer, libelleFermer, children }) => (
  <Modal opened={ouverte} onClose={surFermer} title={titre} closeButtonProps={{ 'aria-label': libelleFermer }}>
    {children}
  </Modal>
)

/**
 * Une confirmation, comme celles de Docs (ModalRemoveDoc) : « Annuler »
 * secondaire et pris par le focus ; l'action en rouge quand elle détruit.
 */
export function FenetreConfirmation({
  ouverte,
  titre,
  texte,
  libelleConfirmer,
  libelleAnnuler,
  danger,
  surConfirmer,
  surFermer,
}) {
  return (
    <Modal opened={ouverte} onClose={surFermer} title={titre} withCloseButton={false}>
      <Stack>
        <Text>{texte}</Text>
        <Group {...REGLAGES.fenetre.pied}>
          <Button {...REGLAGES.boutonSecondaire} onClick={surFermer} data-autofocus>
            {libelleAnnuler}
          </Button>
          <Button {...(danger ? REGLAGES.boutonDanger : {})} onClick={surConfirmer}>
            {libelleConfirmer}
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

/** Une fenêtre de saisie d'un nom (remplace la boîte du navigateur). */
export function FenetreSaisie({
  ouverte,
  titre,
  libelle,
  valeur,
  libelleValider,
  libelleAnnuler,
  surValider,
  surFermer,
}) {
  const soumettre = (e) => {
    e.preventDefault()
    const v = String(new FormData(e.currentTarget).get('valeur') || '').trim()
    if (v) surValider(v)
  }
  return (
    <Modal opened={ouverte} onClose={surFermer} title={titre} withCloseButton={false}>
      <form onSubmit={soumettre}>
        <Stack>
          <TextInput name="valeur" label={libelle} defaultValue={valeur} data-autofocus required />
          <Group {...REGLAGES.fenetre.pied}>
            <Button {...REGLAGES.boutonSecondaire} onClick={surFermer}>
              {libelleAnnuler}
            </Button>
            <Button type="submit">{libelleValider}</Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  )
}

/**
 * La fenêtre d'une note de bas de page (12/11/2026) : son texte simple, à lire
 * ou à écrire ; « Supprimer la note » pour une note existante.
 * @param {{ ouverte: boolean, titre: string, valeur: string, lectureSeule: boolean,
 *   libelles: { texte: string, enregistrer: string, annuler: string, fermer: string, retirer: string },
 *   surEnregistrer: (texte: string) => void, surRetirer?: (() => void) | null, surFermer: () => void }} p
 */
export function FenetreNote({ ouverte, titre, valeur, lectureSeule, libelles, surEnregistrer, surRetirer, surFermer }) {
  const soumettre = (e) => {
    e.preventDefault()
    surEnregistrer(String(new FormData(e.currentTarget).get('texte') || ''))
  }
  return (
    <Modal opened={ouverte} onClose={surFermer} title={titre} withCloseButton={false}>
      {lectureSeule ? (
        <Stack>
          <Text>{valeur}</Text>
          <Group {...REGLAGES.fenetre.pied}>
            <Button {...REGLAGES.boutonSecondaire} onClick={surFermer} data-autofocus>
              {libelles.fermer}
            </Button>
          </Group>
        </Stack>
      ) : (
        <form onSubmit={soumettre}>
          <Stack>
            <Textarea name="texte" label={libelles.texte} defaultValue={valeur} autosize data-autofocus />
            <Group {...REGLAGES.fenetre.pied}>
              {surRetirer ? (
                <Button {...REGLAGES.boutonDanger} {...REGLAGES.fenetre.retirer} onClick={surRetirer}>
                  {libelles.retirer}
                </Button>
              ) : null}
              <Button {...REGLAGES.boutonSecondaire} onClick={surFermer}>
                {libelles.annuler}
              </Button>
              <Button type="submit">{libelles.enregistrer}</Button>
            </Group>
          </Stack>
        </form>
      )}
    </Modal>
  )
}
