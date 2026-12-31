// Adaptateur BlockNote (couche 2) : l'éditeur collaboratif, lié au document
// ouvert par l'adaptateur Yjs, avec le schéma du livre et nos extensions. Il
// reçoit la langue de l'interface (menus de l'éditeur), la langue du document
// (typographie), la personne, et ce qu'elle fait du texte. Les trois modes
// (Sylvain, 12/11/2026) reprennent le montage de l'exemple de BlockNote
// (`07-collaboration/12-multi-doc-versioning`) : un seul éditeur et un seul
// afficheur des suggestions, le mode changeant par l'extension des
// suggestions, sans rien recréer :
//  - `editer` : les suggestions et les commentaires affichés, la frappe va
//    dans le texte (`viewSuggestions`), et l'on accepte ou refuse ; au
//    contact d'une suggestion, la frappe la prolongerait (y-prosemirror#245) :
//    le garde-fou (extensions/garde-suggestions) la refuse, comme les autres
//    changements qui abîmeraient une correction ;
//  - `corriger` : tout ce qu'elle tape est une suggestion (`enableSuggestions` ;
//    pour un correcteur, y/hub le garantit, la branche principale lui est fermée) ;
//  - `lire` : le texte seul, sans suggestions ni commentaires, sans frappe
//    (`disableSuggestions`).
// Aucune apparence ici : feuilles de style et thème relèvent de la couche
// design, dont le fournisseur Mantine entoure l'application.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  useCreateBlockNote,
  FormattingToolbar,
  FormattingToolbarController,
  SideMenu,
  SideMenuController,
  DragHandleMenu,
  RemoveBlockItem,
  TableRowHeaderItem,
  TableColumnHeaderItem,
  useDictionary,
  LinkToolbar,
  LinkToolbarController,
  OpenLinkButton,
  getFormattingToolbarItems,
  blockTypeSelectItems,
  useBlockNoteEditor,
  useComponentsContext,
  useSelectedBlocks,
  useEditorState,
  SuggestionMenuController,
  EmojiPickerController,
  getDefaultReactSlashMenuItems,
  getPageBreakReactSlashMenuItems,
  RenderInPortalElement,
  ThreadsSidebar,
  FloatingComposerController,
  UIModeContext,
} from '@blocknote/react'
import { filterSuggestionItems, insertOrUpdateBlockForSlashMenu, formatKeyboardShortcut } from '@blocknote/core'
import { BlockNoteView } from '@blocknote/mantine'
import {
  VersioningSidebar,
  VersionMenu,
  VersionMenuItem,
  NameVersionItem,
  CompareWithVersionItem,
  CompareSinceBeginningItem,
  DeleteVersionItem,
  useRestoreVersionAction,
} from '@blocknote/react/versioning'
import { withCollaboration } from '@blocknote/core/y'
import { CommentsExtension } from '@blocknote/core/comments'
import { dictionnaire } from './dictionnaire.js'
import { schemaLivre } from './schema.js'
import { boutonsGardes, boutonsGardesEnSuggestion, partagerLaBarre, partagerLesStyles } from './palette.js'
import { MagasinFils, filsAncres } from './commentaires.js'
import {
  creerAfficheur,
  suivreAuteurs,
  poserAuteurs,
  listeDesSuggestions,
  retrouverSuggestion,
  compterSuggestions,
  correctionsEnAttente,
} from './suggestions.js'
import { extensionHistorique } from './historique.js'
import { titresDe, premierTitreDe, titreCourant, allerAuTitre, blocEnHaut, revenirAuBloc } from './plan.js'
import { blocsDuTexte, versMarkdown, versTypst, compilerPdf, compterBlocs, textesDuDocument } from './export.js'
import { TYPE_TABLE, EVENEMENT_REGLAGE } from '../../extensions/tableDesMatieres/index.js'
import { TYPE_TITRE, TYPE_SOUS_TITRE, TYPE_LEGENDE, TYPE_BIBLIOGRAPHIE } from '../../extensions/titres/index.js'
import { dateDuJour, typographier, nfc, compter as compterTextes } from '../../domaine/index.js'
import { TYPE_NOTE, EVENEMENT_NOTE } from '../../extensions/note/index.js'
import { notesDe, identifierNotes, rangDeLAppel, allerALaNote, ecrireLaNote } from './notes.js'
import { extensionTypographie } from '../../extensions/typographie/index.js'
import { extensionLimitesDuSuivi } from '../../extensions/limites-du-suivi/index.js'
import { extensionGardeSuggestions, changeUneSuggestion } from '../../extensions/garde-suggestions/index.js'
import { extensionRecherche } from '../../extensions/recherche/index.js'
import { extensionDecisionVisible } from '../../extensions/decision-visible/index.js'
import { extensionSelectionGardee } from '../../extensions/selection-gardee/index.js'
import { extensionSurligne, STYLE_SURLIGNE } from '../../extensions/surligne/index.js'

// Le compte des suggestions en Lire : chaque minute, ou 30 s après le
// dernier changement (Sylvain, 12/11/2026 : « plus rustique »).
const COMPTE_CHAQUE = 60_000
const COMPTE_AU_REPOS = 30_000
/** La liste des suggestions, refaite après une pause de la frappe (ms). */
const LISTE_AU_REPOS = 300
// Le compteur de signes se met à jour une demi-seconde après la dernière frappe.
const SIGNES_AU_REPOS = 500
/** La position de lecture, relevée une fois le défilement fini (ms). */
const LECTURE_AU_REPOS = 300
/** Dans le texte : une correction proposée, un passage commenté. */
const MARQUES_A_MONTRER = '.bn-suggestion-mark, .bn-suggestion-node, .bn-thread-mark'

/** Fait défiler le texte jusqu'à une position, au centre, comme BlockNote
 * pour un commentaire (`selectThread`). */
function montrerPosition(editeur, position) {
  try {
    const { node } = editeur.prosemirrorView.domAtPos(position)
    const element = node.nodeType === 1 ? node : node.parentElement
    element?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  } catch {
    // Une position qui n'existe plus (suggestion traitée entre-temps) : rien.
  }
}
/** Un bloc que Margo peut relire : un bloc à texte, ou un tableau (ses cellules ; 19/11/2026). */
const aDuTexte = (b) => Array.isArray(b.content) || b.type === 'table'
/** La sélection, en blocs : le premier et le dernier bloc à texte touchés
 * (`null` sans sélection étendue). Pour Margo (étape 8). */
function selectionEnBlocs(editeur) {
  const blocs = (editeur.getSelection()?.blocks ?? []).filter(aDuTexte)
  return blocs.length ? { de: blocs[0].id, a: blocs[blocs.length - 1].id } : null
}

/** Le bouton « Corriger » de la palette, à la fin, comme le bouton IA de Docs
 * (`AIToolbarButton`) : seulement quand le texte se modifie et qu'un bloc à
 * texte est sélectionné. Il envoie la sélection, en blocs, à l'application. */
function BoutonCorriger({ corriger }) {
  const editeur = useBlockNoteEditor()
  const Components = useComponentsContext()
  const choisis = useSelectedBlocks(editeur)
  if (!editeur.isEditable || !Components || !choisis.some(aDuTexte)) return null
  const surClic = () => {
    const selection = selectionEnBlocs(editeur)
    if (selection) corriger.surClic(selection)
  }
  return (
    <Components.FormattingToolbar.Button mainTooltip={corriger.libelle} onClick={surClic}>
      {corriger.libelle}
    </Components.FormattingToolbar.Button>
  )
}

/** Le bouton de l'exposant (11/11/2026), sur le modèle des boutons de style
 * de BlockNote (`BasicTextStyleButton`) : seulement quand le texte se modifie
 * et qu'un bloc à texte est sélectionné. Libellé et picto donnés par l'application. */
/** Le bouton « Note de bas de page » de la palette : la note se pose à la fin de la sélection. */
function BoutonNote({ note, surNouvelleNote }) {
  const editeur = useBlockNoteEditor()
  const Components = useComponentsContext()
  const visible = useEditorState({
    editor: editeur,
    selector: ({ editor }) => {
      const blocs = editor.getSelection()?.blocks || [editor.getTextCursorPosition().block]
      return editor.isEditable && blocs.some((b) => Array.isArray(b.content))
    },
  })
  if (!visible || !Components) return null
  return (
    <Components.FormattingToolbar.Button
      label={note.libelle}
      mainTooltip={note.libelle}
      icon={note.pictoPalette ?? note.picto}
      onClick={surNouvelleNote}
    />
  )
}

/** Un bouton de style à nous (l'exposant, le surlignage), sur le modèle des boutons de style de BlockNote. */
function BoutonDeStyle({ nom, textes }) {
  const editeur = useBlockNoteEditor()
  const Components = useComponentsContext()
  const etat = useEditorState({
    editor: editeur,
    selector: ({ editor }) => {
      const blocs = editor.getSelection()?.blocks || [editor.getTextCursorPosition().block]
      if (!editor.isEditable || !blocs.some((b) => b.content !== undefined)) return undefined
      return { actif: nom in editor.getActiveStyles() }
    },
  })
  // « Ctrl » ou « ⌘ » selon la machine, dit par BlockNote comme pour ses propres boutons.
  const ctrl = useDictionary().generic.ctrl_shortcut
  if (etat === undefined || !Components) return null
  const basculer = () => {
    editeur.focus()
    editeur.toggleStyles({ [nom]: true })
  }
  return (
    <Components.FormattingToolbar.Button
      label={textes.libelle}
      mainTooltip={textes.libelle}
      secondaryTooltip={textes.raccourci ? formatKeyboardShortcut(textes.raccourci, ctrl) : undefined}
      isSelected={etat.actif}
      icon={textes.picto}
      onClick={basculer}
    />
  )
}

/** Le menu de la poignée d'un bloc : celui de BlockNote sans « Couleurs » (Sylvain, 26/11/2026 ; les
 * couleurs de bloc sont retirées du livre, renoncement n° 8). Même procédé que Docs (`DocsDragHandleMenu`). */
function MenuDeLaPoignee() {
  const textes = useDictionary().drag_handle
  return (
    <DragHandleMenu>
      <RemoveBlockItem>{textes.delete_menuitem}</RemoveBlockItem>
      <TableRowHeaderItem>{textes.header_row_menuitem}</TableRowHeaderItem>
      <TableColumnHeaderItem>{textes.header_column_menuitem}</TableColumnHeaderItem>
    </DragHandleMenu>
  )
}
const Poignee = (props) => <SideMenu {...props} dragHandleMenu={MenuDeLaPoignee} />

/** « Restaurer », après confirmation (l'API de BlockNote le prévoit :
 * `useRestoreVersionAction`, « custom items can request confirmation ») ;
 * comme Docs, qui demande avant de restaurer. */
function RestaurerApresConfirmation({ libelle, confirmer }) {
  const action = useRestoreVersionAction()
  if (!action.available) return null
  return (
    <VersionMenuItem onClick={() => void confirmer().then((oui) => oui && action.execute())}>{libelle}</VersionMenuItem>
  )
}

/** Les types de bloc du menu de la palette : ceux de BlockNote, puis Titre et
 * Sous-titre, comme Docs y ajoute ses blocs (`BlockNoteToolbar.tsx`). */
function typesDeBloc(editeur, textes) {
  const nos = [
    ['titre', TYPE_TITRE],
    ['sousTitre', TYPE_SOUS_TITRE],
    ['legende', TYPE_LEGENDE],
    ['bibliographie', TYPE_BIBLIOGRAPHIE],
  ]
    // `titre`, `sousTitre` et `legende` sont facultatifs dans les textes de l'éditeur.
    .filter(([cle]) => textes?.[cle])
    .map(([cle, type]) => ({ name: textes[cle].titre, type, icon: () => textes[cle].picto }))
  // Le picto du paragraphe : le nôtre s'il est donné (un P), sinon celui de BlockNote.
  const leurs = blockTypeSelectItems(editeur).map((x) =>
    x.type === 'paragraph' && textes?.paragraphe?.picto ? { ...x, icon: () => textes.paragraphe.picto } : x,
  )
  return [...leurs, ...nos]
}

/** Le style de paragraphe d'un bloc est-il celui d'une entrée du choix (son type, et ses propriétés) ? */
const estCeType = (bloc, x) =>
  bloc?.type === x.type && Object.entries(x.props ?? {}).every(([cle, v]) => bloc.props?.[cle] === v)

/** Les styles de paragraphe en boutons, pour le panneau « Aa » de la barre courte : les mêmes entrées que le
 * choix déroulant de la palette. */
function StylesDeParagraphe({ types, courte }) {
  // Cinq styles d'abord, sous leur nom court ; les autres derrière « Plus » (Sylvain, 31/12/2026).
  const [tous, setTous] = useState(false)
  const editeur = useBlockNoteEditor()
  const Components = useComponentsContext()
  const courant = useEditorState({
    editor: editeur,
    selector: ({ editor }) => types.findIndex((x) => estCeType(editor.getTextCursorPosition().block, x)),
  })
  if (!Components) return null
  const appliquer = (x) => {
    editeur.focus()
    // Le même appel que le choix déroulant de BlockNote (`BlockTypeSelect`) : en une seule transaction.
    const blocs = editeur.getSelection()?.blocks ?? [editeur.getTextCursorPosition().block]
    editeur.transact(() => {
      for (const b of blocs) editeur.updateBlock(b, { type: x.type, props: x.props })
    })
  }
  const { premiers, autres } = partagerLesStyles(types, courte.styles)
  const bouton = ({ type: x, nom }) => (
    <Components.FormattingToolbar.Button
      key={x.name}
      mainTooltip={nom}
      isSelected={types[courant] === x}
      onClick={() => appliquer(x)}
    >
      {nom}
    </Components.FormattingToolbar.Button>
  )
  return (
    <FormattingToolbar>
      {premiers.map(bouton)}
      {tous ? autres.map(bouton) : null}
      <Components.FormattingToolbar.Button
        mainTooltip={tous ? courte.moins : courte.plus}
        onClick={() => setTous((v) => !v)}
      >
        {tous ? courte.moins : courte.plus}
      </Components.FormattingToolbar.Button>
    </FormattingToolbar>
  )
}

function Palette({ corriger, suggerer, exposant, surligne, note, surNouvelleNote, titres, courte = null, surPanneau }) {
  const editeur = useBlockNoteEditor()
  const Components = useComponentsContext()
  const [ouvert, setOuvert] = useState(false)
  const choisis = useSelectedBlocks(editeur)
  // Une image n'a pas de menu : ni légende, ni remplacer, renommer, télécharger, aperçu, supprimer
  // (Sylvain, 16/11/2026 ; « légende n'est qu'un style », un paragraphe sous l'image).
  if (choisis.length > 0 && choisis.every((b) => b.type === 'image')) return null
  const types = typesDeBloc(editeur, titres)
  const tous = getFormattingToolbarItems(types)
  const boutons = suggerer
    ? boutonsGardesEnSuggestion(tous)
    : boutonsGardes(tous, [
        exposant ? <BoutonDeStyle key="exposantStyleButton" nom="exposant" textes={exposant} /> : null,
        surligne ? <BoutonDeStyle key="surligneStyleButton" nom={STYLE_SURLIGNE} textes={surligne} /> : null,
      ])
  const boutonNote = note && surNouvelleNote ? <BoutonNote note={note} surNouvelleNote={surNouvelleNote} /> : null
  const boutonCorriger = corriger ? <BoutonCorriger corriger={corriger} /> : null
  // La barre courte du format S (dans le bandeau) : l'essentiel, et « Aa » qui déplie le reste dessous. En
  // Corriger, il ne reste que peu de boutons : tous dans la barre, sans panneau.
  if (courte && Components) {
    const { barre, panneau, choixDuStyle } = partagerLaBarre(boutons)
    return (
      <div data-amend-barre-courte="">
        <FormattingToolbar>
          {suggerer ? null : (
            <Components.FormattingToolbar.Button
              label={courte.libelle}
              mainTooltip={courte.libelle}
              icon={courte.picto}
              isSelected={ouvert}
              onClick={() => {
                setOuvert(!ouvert)
                surPanneau?.(!ouvert)
              }}
            />
          )}
          {suggerer ? boutons : barre}
          {boutonNote}
          {boutonCorriger}
        </FormattingToolbar>
        {ouvert && !suggerer ? (
          <div data-amend-panneau-forme="">
            {choixDuStyle ? <StylesDeParagraphe types={types} courte={courte} /> : null}
            <FormattingToolbar>{panneau}</FormattingToolbar>
          </div>
        ) : null}
      </div>
    )
  }
  return (
    <FormattingToolbar>
      {boutons}
      {boutonNote}
      {boutonCorriger}
    </FormattingToolbar>
  )
}

/** La barre d'un lien en mode Corriger : seulement l'ouvrir. Le modifier ou
 * le retirer serait une mise en forme suggérée, que le panneau ne sait pas
 * arbitrer (contournement, veille ; Sylvain, 11/11/2026). */
function BarreDuLienEnSuggestion(props) {
  return (
    <LinkToolbar {...props}>
      <OpenLinkButton url={props.url} />
    </LinkToolbar>
  )
}

/** Le menu « / » : celui de BlockNote, plus le saut de page (comme Docs,
 * `BlockNoteSuggestionMenu.tsx`) et la table des matières (11/11/2026), avec
 * les émojis depuis le 17/11/2026 (retirés le 12/11 ; la frappe de « : » ne
 * les ouvre toujours pas, voir `EmojiPickerController` plus bas). */
function itemsDuMenu(editeur, table, textesTitres) {
  const defauts = getDefaultReactSlashMenuItems(editeur)
  // Nos entrées prennent le dernier groupe de BlockNote (« Autres »), à la suite : BlockNote
  // clé les étiquettes de groupe par leur nom, et un même nom deux fois (« Blocs de base »
  // en tête, puis pour le saut de page) laissait des étiquettes en trop pendant la frappe
  // (« /saut » ; Sylvain, 18/11/2026).
  const groupe = defauts.at(-1)?.group ?? editeur.dictionary.slash_menu.page_break.group
  const items = [...defauts, ...getPageBreakReactSlashMenuItems(editeur).map((x) => ({ ...x, group: groupe }))]
  if (table)
    items.push({
      key: 'table_des_matieres',
      title: table.titre,
      subtext: table.description,
      aliases: [],
      group: groupe,
      icon: table.picto,
      onItemClick: () => insertOrUpdateBlockForSlashMenu(editeur, { type: TYPE_TABLE }),
    })
  // « /date » : la date du jour dans le texte, AAAA-MM-JJ (Sylvain, 12/11/2026).
  if (textesTitres?.date)
    items.push({
      key: 'amend_date',
      title: textesTitres.date.titre,
      subtext: textesTitres.date.description,
      aliases: ['date'],
      group: groupe,
      icon: textesTitres.date.picto,
      onItemClick: () => editeur.insertInlineContent(dateDuJour()),
    })
  // La note de bas de page (12/11/2026) : la fenêtre s'ouvre pour l'écrire.
  if (textesTitres?.note && textesTitres.surNouvelleNote)
    items.push({
      key: 'amend_note',
      title: textesTitres.note.titre,
      subtext: textesTitres.note.description,
      aliases: ['note'],
      group: groupe,
      icon: textesTitres.note.picto,
      onItemClick: textesTitres.surNouvelleNote,
    })
  // Titre et sous-titre, en bas du menu (Sylvain, 12/11/2026), dans son
  // dernier groupe.
  for (const [cle, type] of [
    ['titre', TYPE_TITRE],
    ['sousTitre', TYPE_SOUS_TITRE],
    ['legende', TYPE_LEGENDE],
    ['bibliographie', TYPE_BIBLIOGRAPHIE],
  ])
    if (textesTitres?.[cle])
      items.push({
        key: `amend_${type}`,
        title: textesTitres[cle].titre,
        subtext: textesTitres[cle].description,
        aliases: [],
        group: groupe,
        icon: textesTitres[cle].picto,
        onItemClick: () => insertOrUpdateBlockForSlashMenu(editeur, { type }),
      })
  return items
}

/** Ce qui garde son clic dans la zone du texte : les éléments interactifs. */
const INTERACTIFS =
  'button, a, input, textarea, select, [contenteditable], [role=button], [role=link], [role=menu], ' +
  '[role=menuitem], [role=dialog], [role=tab], [role=textbox], [role=checkbox], [role=radio], [role=switch]'

/**
 * Le curseur au point (x, y) de l'écran : par la sélection du navigateur, que l'éditeur relit (sans importer
 * ProseMirror hors de ses points d'extension, règle 1 ; audit du 09/11/2026). Rien hors de l'éditeur.
 */
function curseurAuPoint(editeur, x, y) {
  const plage = document.caretPositionFromPoint
    ? (() => {
        const p = document.caretPositionFromPoint(x, y)
        if (!p) return null
        const r = document.createRange()
        r.setStart(p.offsetNode, p.offset)
        return r
      })()
    : document.caretRangeFromPoint?.(x, y)
  if (!plage || !editeur.domElement?.contains(plage.startContainer)) return
  plage.collapse(true)
  const s = window.getSelection()
  s.removeAllRanges()
  s.addRange(plage)
  // Le navigateur ne signale ce changement qu'un instant plus tard : une touche frappée aussitôt (Fin, une
  // lettre) partirait de l'ancienne position (CI du 09/12/2026). L'éditeur est prévenu tout de suite.
  document.dispatchEvent(new Event('selectionchange'))
}

/**
 * @param {object} p
 * @param {'editer' | 'corriger' | 'lire'} p.mode
 * @param {(ids: string[]) => Promise<Array<{ id: string, username: string, avatarUrl: string }>>} p.nomsDe
 *   les noms des personnes (commentaires, versions) ; doit être stable
 * @param {{ service: object, capacites: readonly string[] } | null} [p.commentaires]
 * @param {(etat: { liste: ReturnType<typeof listeDesSuggestions>, nombre: number, enAttente: boolean, horsListe: number, accepter: Function, refuser: Function, montrer: Function, toutAccepter: Function, toutRefuser: Function } | null) => void} [p.surSuggestions]
 *   `nombre` : en Éditer et Corriger, la longueur de la liste (sans les `horsListe`, les suppressions
 *   de bloc entier que la liste écarte et que seuls « tout accepter » et « tout refuser » traitent) ;
 *   en Lire, un compte refait
 *   à l'ouverture, puis chaque minute ou après 30 s de repos ; `montrer(s)` fait
 *   défiler le texte jusqu'à la suggestion, comme BlockNote pour un commentaire
 * @param {(indice: number) => void} [p.surSuggestionChoisie] rappelé quand on clique dans le texte sur une
 *   correction : son rang dans la liste donnée à `surSuggestions` (l'application ouvre le volet sur sa carte)
 * @param {() => void} [p.surFilChoisi] rappelé quand un fil est choisi (un clic sur un
 *   passage commenté) : l'application ouvre l'onglet « Commentaires », où il se lit
 * @param {(n: number) => void} [p.surNombreFils] rappelé avec le nombre de fils
 *   de commentaires ouverts (non résolus) ; doit être stable
 *   rappelé avec les suggestions à chaque changement (pour qui les voit) ; la liste
 *   n'est remplie qu'en Éditer et Corriger, `enAttente` dit dans tous les modes s'il y en a ; doit être stable
 * @param {boolean} [p.historique]  le panneau de l'historique est ouvert
 * @param {HTMLElement | null} [p.cibleHistorique]  où placer la liste des versions (le volet droit,
 *   Sylvain, 09/12/2026) ; sans elle, rien n'est montré
 * @param {HTMLElement | null} [p.zoneDeClic]  la zone autour de l'éditeur où un clic dans le blanc
 *   met le curseur à la ligne la plus proche (Sylvain, 09/12/2026)
 * @param {boolean} [p.peutRestaurer]  nommer une version et y revenir
 * @param {() => void} [p.surFermerHistorique]
 * @param {{ element: HTMLElement | null, filtre: 'open' | 'resolved' } | null} [p.fils]
 *   où placer la liste des fils de commentaires (onglet « Commentaires »), et son filtre
 * @param {(code: string) => void} [p.surRefus]  un geste refusé en Corriger ou en Éditer (contournements, veille)
 * @param {() => Promise<boolean>} [p.confirmerRestauration]  demandée avant de revenir à une version
 * @param {boolean} [p.lectureAuDepart]  écran tactile : en Éditer et Corriger, le
 *   texte s'ouvre sans clavier ; un appui sur le texte passe en modification
 *   (curseur à l'endroit touché)
 * @param {{ current: { terminer: () => void, exporter: Function } | null }} [p.controle]  reçoit
 *   `terminer()` (bouton « Terminer » du bandeau), `compter()` ({ signes, mots }
 *   du texte de base) et `exporter(format, options)` :
 *   le texte de base (sans les suggestions en cours) en `'markdown'` (une
 *   chaîne) ou en `'pdf'` (des octets), options `{ modele, polices, titre, langue }`
 * @param {(enModification: boolean) => void} [p.surModification]
 * @param {(compte: { signes: number, mots: number, selection: { signes: number, mots: number } | null }) => void} [p.surCompte]  le compte du texte, à l'ouverture
 *   puis au repos après chaque modification (le compteur du bas du texte, Sylvain, 15/12/2026)
 * @param {(plan: { titres: Array<{ id: string, niveau: number, texte: string }>, courant: string | null, allerA: (id: string) => void }) => void} [p.surPlan]
 *   rappelé avec les titres du document (enfants compris) et le titre courant
 *   (le premier visible sous le bandeau, comme Docs), à chaque changement et
 *   au défilement ; doit être stable
 * @param {{ libelle: string, surClic: (selection: { de: string, a: string }) => void } | null} [p.corriger]
 *   le bouton « Corriger » de la palette (Margo, étape 8), ou rien
 * @param {(selection: { de: string, a: string } | null) => void} [p.surSelection]
 *   rappelé quand la sélection change, en blocs (Margo, étape 8) ; doit être stable
 * @param {{ exposant?: { libelle: string, picto: any }, table?: { titre: string, description: string, profondeur: string, niveaux?: Record<number, string>, picto: any }, titre?: { titre: string, description: string, picto: any }, sousTitre?: { titre: string, description: string, picto: any }, legende?: { titre: string, description: string, picto: any } }} [p.textes]
 *   libellés et pictos de nos ajouts (exposant, surlignage, note, table des matières, titres, « Aa » du
 *   format S), donnés par l'application ; doit être stable (il entre dans l'éditeur à sa création)
 * @param {(note: { texte: string, nouvelle: boolean, lectureSeule: boolean, rang?: number,
 *   enregistrer: (texte: string) => void, retirer: (() => void) | null, fermer: () => void } | null) => void} [p.surNote]
 *   une note de bas de page à lire, écrire ou retirer (12/11/2026) : l'application
 *   ouvre sa fenêtre, ou son onglet « Notes » sur la note de ce `rang` (un appel cliqué) ; doit être stable
 * @param {(notes: { liste: Array<{ cle: string, texte: string, etat: 'ajout' | 'suppression' | null, double: boolean }>, lectureSeule: boolean,
 *   allerA: (rang: number) => void, ecrire: (rang: number, lue: { texte: string, double: boolean, nombre: number }, texte: string) => boolean }) => void} [p.surNotes]
 *   les notes du document, dans l'ordre du texte, tenues à jour (onglet « Notes », 06/12/2026) ; `ecrire` reçoit la note
 *   telle qu'on l'a lue (et le nombre de notes d'alors), typographie
 *   le texte, retire la note s'il est vide, et rend faux quand la note a changé entre-temps ; doit être stable
 * @param {boolean} [p.barreDansLaPage]  format S : pas de palette flottante ; la barre de mise en forme, courte,
 *   se pose dans la page, à l'endroit donné (le bandeau lui fait une place pendant qu'on écrit)
 * @param {Element | null} [p.emplacementBarre]  cet endroit, ou rien
 * @param {boolean} [p.panneauAuClavier]  l'appli : « Aa » cache le clavier et se déplie à sa place
 * @param {(bloc: string) => void} [p.positionDeLecture]  le bloc en haut de l'écran, après chaque défilement
 * @param {(fichier: File) => Promise<string>} [p.televerser] envoie une image et rend son
 *   adresse (\`uploadFile\` de BlockNote, comme Docs) ; absent : pas d'envoi de fichier ; doit être stable
 */
export function EditeurCollaboratif({
  contexte,
  personne,
  langue,
  langueDocument,
  nomAccessible,
  mode,
  nomsDe,
  commentaires = null,
  surSuggestions,
  surNombreFils,
  surFilChoisi,
  surSuggestionChoisie,
  historique = false,
  cibleHistorique = null,
  zoneDeClic = null,
  peutRestaurer = false,
  surFermerHistorique,
  confirmerRestauration,
  surRefus,
  fils = null,
  lectureAuDepart = false,
  controle,
  surModification,
  surPlan,
  surCompte,
  corriger = null,
  surSelection,
  textes = {},
  barreDansLaPage = false,
  emplacementBarre = null,
  panneauAuClavier = false,
  positionDeLecture,
  televerser,
  surNote,
  surNotes,
}) {
  // Le lecteur ne reçoit pas les suggestions ; les autres les ont dans tous
  // les modes (en Lire, l'afficheur est seulement débranché).
  const avecSuggestions = contexte.suggestions !== null
  // Le mode du moment, lu par la typographie sans recréer l'éditeur.
  const modeMaintenant = useRef(mode)
  modeMaintenant.current = mode
  const surRefusDuSuivi = useRef(surRefus)
  surRefusDuSuivi.current = surRefus
  // Un afficheur, créé une fois (le mode du départ seulement) ; le mode passe
  // ensuite par l'extension (effet plus bas), sans le recréer.
  const afficheur = useMemo(
    () => (avecSuggestions ? creerAfficheur(contexte, mode === 'corriger') : null),
    [contexte, avecSuggestions],
  )
  const magasin = useMemo(
    () =>
      commentaires
        ? new MagasinFils(
            commentaires.service,
            commentaires.capacites,
            personne.id,
            !commentaires.capacites.includes('ecrire'),
            langueDocument,
          )
        : null,
    [commentaires, personne.id, langueDocument],
  )
  const editeur = useCreateBlockNote(
    withCollaboration({
      schema: schemaLivre,
      // Envoyer une image (choisie, collée ou déposée), comme Docs.
      ...(televerser ? { uploadFile: televerser } : {}),
      // La typographie à la frappe en Éditer seulement : en suggestion, les
      // règles de saisie échouent (défaut de BlockNote, veille ; Sylvain,
      // 08/11/2026 : attendre sa correction). En Éditer, elle marche avec les
      // suggestions affichées (essai du 12/11/2026).
      extensions: [
        extensionTypographie({ langue: langueDocument, actif: () => modeMaintenant.current === 'editer' }),
        // Contournements temporaires du mode Corriger (veille).
        // La sélection reste visible quand le focus passe ailleurs (demande à Margo ; 17/11/2026).
        extensionSelectionGardee(),
        // Le raccourci du surlignage (26/11/2026) : pas en Corriger, où la mise en forme n'est pas proposée.
        extensionSurligne({ actif: () => modeMaintenant.current === 'editer' }),
        extensionLimitesDuSuivi({
          actif: () => modeMaintenant.current === 'corriger',
          refuser: (code) => surRefusDuSuivi.current?.(code),
        }),
        // Le garde-fou du mode Éditer (y-prosemirror#245, veille).
        extensionGardeSuggestions({
          actif: () => modeMaintenant.current === 'editer' && avecSuggestions,
          refuser: (code) => surRefusDuSuivi.current?.(code),
        }),
        // Rechercher et remplacer (30/12/2026) : en Éditer, ce que le garde-fou refuserait est laissé.
        extensionRecherche({
          refuse: (tr) => modeMaintenant.current === 'editer' && avecSuggestions && changeUneSuggestion(tr),
          propose: () => modeMaintenant.current === 'corriger',
        }),
        // Format S : la décision qui attend se voit dans le texte (31/12/2026).
        extensionDecisionVisible(),
        ...(magasin ? [CommentsExtension({ threadStore: magasin, resolveUsers: nomsDe })] : []),
        extensionHistorique(contexte, peutRestaurer, dictionnaire(langue).versioning.before_restore),
      ],
      // Les textes de nos extensions (table des matières) voyagent avec le
      // dictionnaire de BlockNote, que l'éditeur leur donne.
      dictionary: {
        ...dictionnaire(langue),
        amend: {
          // La profondeur se règle en Éditer seulement, comme les cases à cocher : en Corriger, elle ferait une
          // proposition sans carte dans la liste (audit complet du 27/12/2026).
          table: { ...textes.table, reglable: () => modeMaintenant.current === 'editer' },
          note: { appel: textes.note?.libelle },
        },
      },
      // La zone d'édition doit avoir un nom pour les lecteurs d'écran (axe-core).
      domAttributes: { editor: { 'aria-label': nomAccessible } },
      collaboration: {
        fragment: contexte.fragment,
        provider: contexte.fournisseur,
        // L'identifiant de la personne : la présence compte les personnes, pas les noms.
        user: { name: personne.nom, color: personne.couleur, id: personne.id },
        resolveUsers: nomsDe,
        ...(afficheur ? { suggestionDoc: contexte.suggestions.doc, renderer: afficheur } : null),
      },
    }),
    // Les textes de la table suivent la langue, déjà dans la liste : les
    // ajouter recréerait l'éditeur à chaque nouvel objet.
    [contexte, langue, langueDocument, afficheur, magasin, peutRestaurer],
  )

  // Le mode des suggestions, puis les auteurs tenus à jour. Pendant
  // l'historique, l'éditeur montre le texte seul : l'historique de BlockNote
  // demande une liaison sans affichage des suggestions.
  // L'afficheur reste branché sur les deux documents tant qu'on ne le détruit pas.
  useEffect(() => () => afficheur?.destroy(), [afficheur])

  // Le panneau ne s'affiche qu'une fois l'historique ouvert (les effets d'un
  // composant enfant passent avant ceux de l'éditeur).
  const [historiqueOuvert, setHistoriqueOuvert] = useState(false)
  // La liaison du moment (mode des suggestions), pour ne la refaire que si
  // elle change : relier l'éditeur redessine tout le texte. Propre à chaque
  // éditeur (un nouvel éditeur repart sans liaison).
  const lier = useMemo(() => {
    let actuelle = null
    return (m) => {
      if (!afficheur || actuelle === m) return
      actuelle = m
      const ext = editeur.getExtension('suggestions')
      if (m === 'corriger') ext.enableSuggestions()
      else if (m === 'editer') ext.viewSuggestions()
      else ext.disableSuggestions()
    }
  }, [editeur, afficheur])
  useEffect(() => {
    const versions = editeur.getExtension('versioning')
    if (historique) {
      lier('historique')
      versions.open()
      setHistoriqueOuvert(true)
      return () => {
        setHistoriqueOuvert(false)
        versions.close()
      }
    }
    lier(mode)
  }, [editeur, mode, historique, lier])

  // Les auteurs des suggestions, lus à côté de l'afficheur, pour le panneau.
  const [auteurs, setAuteurs] = useState(null)
  useEffect(() => (afficheur ? suivreAuteurs(contexte, setAuteurs) : undefined), [contexte, afficheur])
  // La même table donne à l'afficheur l'auteur de chaque correction du texte (sa couleur, 19/11/2026).
  useEffect(() => {
    if (afficheur && auteurs) poserAuteurs(afficheur, auteurs)
  }, [afficheur, auteurs])

  const surSuggestion = useRef(surSuggestionChoisie)
  surSuggestion.current = surSuggestionChoisie
  // La liste des suggestions : en Éditer et Corriger (l'éditeur les montre
  // alors) ; en Lire, seulement s'il y en a, d'après l'afficheur.
  useEffect(() => {
    if (!afficheur || !surSuggestions) return
    const ext = editeur.getExtension('suggestions')
    // La liste donnée au panneau est refaite au repos (plus bas) : ses
    // positions peuvent avoir vieilli d'une frappe. Au geste, on reprend la
    // même suggestion dans une liste fraîche (audit du 12/11/2026 : en
    // Corriger, la frappe crée des suggestions et décale la liste) ; traitée
    // entre-temps par une autre personne, rien n'est fait et la liste est refaite.
    let donnee = []
    const surLaFraiche = (geste) => (s) => {
      const f = retrouverSuggestion(listeDesSuggestions(editeur, auteurs), s, donnee.indexOf(s))
      if (f) geste(f)
      else signaler()
    }
    const actions = {
      accepter: surLaFraiche((s) => ext.applySuggestion(s.plage.debut, s.plage.fin)),
      refuser: surLaFraiche((s) => ext.revertSuggestion(s.plage.debut, s.plage.fin)),
      montrer: surLaFraiche((s) => montrerPosition(editeur, s.debut)),
      // Le résultat d'une décision qui attend, dans le texte seulement ; sans argument, plus rien.
      apercu: (geste, s) => {
        const f = s && retrouverSuggestion(listeDesSuggestions(editeur, auteurs), s, donnee.indexOf(s))
        editeur.getExtension('decisionVisible').montrer(f ? { geste, debut: f.plage.debut, fin: f.plage.fin } : null)
      },
      toutAccepter: () => ext.applyAllSuggestions(),
      toutRefuser: () => ext.revertAllSuggestions(),
      // Une suggestion d'une liste d'avant, dans celle du moment (`null` : traitée entre-temps).
      retrouver: (s) => (donnee.includes(s) ? s : retrouverSuggestion(donnee, s, -1)),
    }
    const affichees = mode !== 'lire'
    // En Lire, le nombre est compté à part, rarement (compterSuggestions).
    let compte = affichees ? 0 : compterSuggestions(contexte, afficheur)
    const signaler = () => {
      const liste = affichees ? listeDesSuggestions(editeur, auteurs) : []
      const enAttente = liste.length > 0 || correctionsEnAttente(contexte, afficheur)
      donnee = liste
      surSuggestions({
        liste,
        nombre: !enAttente ? 0 : affichees ? liste.length : compte,
        enAttente,
        horsListe: liste.horsListe ?? 0,
        ...actions,
      })
    }
    signaler()
    let repos = null
    const recompter = () => {
      compte = compterSuggestions(contexte, afficheur)
      signaler()
    }
    const intervalle = affichees ? null : setInterval(recompter, COMPTE_CHAQUE)
    const changement = () => {
      clearTimeout(repos)
      // La liste parcourt tout le document : refaite au repos, pas à chaque
      // frappe (banc du 12/11/2026 : 1 000 suggestions, 100 ms par touche).
      if (affichees) return void (repos = setTimeout(signaler, LISTE_AU_REPOS))
      repos = setTimeout(recompter, COMPTE_AU_REPOS)
      signaler()
    }
    // Un clic dans le texte sur une correction (un ajout ou une suppression proposés) : sa carte dans la
    // liste, que l'application montre, comme pour un passage commenté (22/11/2026). Un simple clic seulement :
    // une sélection étendue sur le texte n'ouvre rien.
    const surClic = (e) => {
      if (!affichees || !surSuggestion.current || !e.target.closest?.('.bn-suggestion-mark, .bn-suggestion-node'))
        return
      const vue = editeur.prosemirrorView
      // La sélection du navigateur, à jour dès l'appui dans tous les moteurs (celle de l'éditeur peut suivre
      // avec retard sous WebKit).
      if (!vue || document.getSelection()?.isCollapsed === false) return
      let position
      try {
        position = vue.posAtDOM(e.target, 0)
      } catch {
        return
      }
      // La correction qui contient cette position ; deux corrections qui se touchent partagent leur
      // frontière : celle qui commence là l'emporte sur celle qui s'y termine.
      let indice = donnee.findIndex((s) => position >= s.debut && position < s.fin)
      if (indice < 0) indice = donnee.findIndex((s) => position === s.fin)
      if (indice >= 0) surSuggestion.current(indice)
    }
    const dom = editeur.domElement
    dom?.addEventListener('click', surClic)
    const arreter = editeur.onChange(changement)
    // En Lire, l'éditeur ne montre pas les suggestions : leurs changements
    // arrivent par le document des suggestions.
    let minuterie = null
    const surChangement = () => {
      clearTimeout(minuterie)
      minuterie = setTimeout(changement, 300)
    }
    contexte.suggestions.doc.on('update', surChangement)
    return () => {
      arreter()
      dom?.removeEventListener('click', surClic)
      clearTimeout(minuterie)
      clearTimeout(repos)
      clearInterval(intervalle)
      contexte.suggestions.doc.off('update', surChangement)
      surSuggestions(null)
    }
  }, [editeur, editeur.domElement, contexte, afficheur, mode, surSuggestions, auteurs])

  // Le nombre de fils ouverts, pour le compteur des tâches (Sylvain, 12/11/2026).
  useEffect(() => {
    if (!magasin || !surNombreFils) return
    const compter = (fils) => surNombreFils([...fils.values()].filter((f) => !f.resolved).length)
    compter(magasin.getThreads())
    const arreter = magasin.subscribe(compter)
    return () => {
      arreter()
      surNombreFils(0)
    }
  }, [magasin, surNombreFils])

  // Une case de liste à cocher ne se coche qu'en Éditer (Sylvain, 09/12/2026) : en Corriger, l'éditeur reste
  // modifiable et BlockNote changerait la case sans passer par une correction ; le clic est arrêté avant que
  // la case ne bascule. En Lire, BlockNote la désactive déjà.
  useEffect(() => {
    const racine = editeur.domElement
    if (!racine || mode === 'editer') return
    const arreter = (e) => {
      if (e.target.closest?.('[data-content-type="checkListItem"] input[type="checkbox"]')) e.preventDefault()
    }
    racine.addEventListener('click', arreter, true)
    return () => racine.removeEventListener('click', arreter, true)
  }, [editeur, editeur.domElement, mode])

  // Les fils orphelins (leur passage a disparu du texte) rangés avec les résolus (Sylvain, 08/12/2026) :
  // les fils ancrés sont relevés au repos de la frappe, une fois le texte arrivé (avant, tous paraîtraient
  // orphelins). Pendant l'historique, l'éditeur montre une version : le dernier relevé reste.
  useEffect(() => {
    if (!magasin || historique) return
    const fournisseur = contexte.fournisseur
    let minuterie = null
    const relever = () => magasin.rangerOrphelins(filsAncres(editeur.prosemirrorState.doc))
    const bientot = () => {
      clearTimeout(minuterie)
      if (fournisseur.synced) minuterie = setTimeout(relever, LISTE_AU_REPOS)
    }
    const surSync = (recu) => recu && bientot()
    fournisseur.on('sync', surSync)
    bientot()
    const arreter = editeur.onChange(bientot)
    return () => {
      arreter()
      fournisseur.off('sync', surSync)
      clearTimeout(minuterie)
    }
  }, [editeur, magasin, contexte, historique])

  // Un clic sur un passage commenté choisit son fil : sans bulle, il se lit
  // dans la colonne de droite, que l'application ouvre (13/11/2026) ; la liste
  // défile alors jusqu'à sa carte, que BlockNote marque comme choisie (20/11/2026).
  const surFil = useRef(surFilChoisi)
  surFil.current = surFilChoisi
  const listeDesFils = useRef(null)
  listeDesFils.current = fils?.element ?? null
  useEffect(() => {
    if (!magasin) return
    const etat = editeur.getExtension(CommentsExtension)?.store
    if (!etat) return
    let attente = null
    // La carte du fil choisi, amenée dans la partie visible de la liste. Le volet peut s'ouvrir à
    // l'instant : la carte est attendue un court moment, puis on renonce sans rien dire.
    // La carte choisie s'agrandit ensuite (BlockNote y ouvre le champ de réponse) : un second passage,
    // un instant plus tard, la garde entière à l'écran.
    const montrerLaCarte = (essais = 20, encore = true) => {
      clearTimeout(attente)
      const carte = listeDesFils.current?.querySelector('.bn-thread.selected')
      if (carte?.offsetParent) {
        carte.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
        if (encore) attente = setTimeout(() => montrerLaCarte(0, false), 400)
        return
      }
      if (essais > 0) attente = setTimeout(() => montrerLaCarte(essais - 1, encore), 100)
    }
    const choisir = () => {
      surFil.current?.()
      montrerLaCarte()
    }
    // Le geste est le clic sur un passage commenté, que son fil soit déjà choisi ou non (le volet a pu
    // être refermé) : BlockNote choisit le fil, puis le volet s'ouvre sur sa carte. Les autres
    // changements de son état (le volet qui se ferme, un fil résolu) n'ouvrent rien.
    // BlockNote choisit le fil d'après la sélection du texte, qui suit le clic plus ou moins vite selon le
    // navigateur (sous WebKit, après l'événement « click » : le 21/11/2026, n'y regarder qu'à ce moment
    // laissait le volet fermé). On retient donc l'instant du geste, et le volet s'ouvre dès que le fil est
    // choisi, dans la seconde qui suit : au changement d'état, ou après un court délai s'il l'était déjà.
    const FENETRE_DU_CLIC_MS = 1000
    // Le temps laissé à la sélection pour suivre le geste, avant de conclure que le fil cliqué est
    // celui qui était déjà choisi.
    const MEME_FIL_MS = 250
    let clic = 0
    let avant = null
    let apresClic = null
    const dansLaFenetre = () => clic && Date.now() - clic <= FENETRE_DU_CLIC_MS
    // Le fil choisi a changé depuis le geste : c'est celui du passage cliqué.
    const auChangement = () => {
      const choisi = etat.state.selectedThreadId
      if (!dansLaFenetre() || !choisi || choisi === avant) return
      clic = 0
      clearTimeout(apresClic)
      choisir()
    }
    // Il n'a pas changé : le passage cliqué est celui du fil déjà choisi (le volet a pu être refermé).
    // Jamais avant ce délai : ouvrir plus tôt montrerait l'ancien fil quand la sélection tarde (audit partiel).
    const sansChangement = () => {
      if (!dansLaFenetre() || !etat.state.selectedThreadId) return
      clic = 0
      choisir()
    }
    const surGeste = (e) => {
      if (!e.target.closest?.('.bn-thread-mark')) return
      // L'appui puis le clic d'un même geste : l'état d'avant est celui du premier.
      if (!dansLaFenetre()) avant = etat.state.selectedThreadId
      clic = Date.now()
      clearTimeout(apresClic)
      apresClic = setTimeout(sansChangement, MEME_FIL_MS)
    }
    const abonnement = etat.subscribe(auChangement)
    const dom = editeur.domElement
    // L'appui et le clic : selon le navigateur, la sélection suit l'un ou l'autre.
    const GESTES = ['pointerdown', 'click']
    for (const g of GESTES) dom?.addEventListener(g, surGeste)
    return () => {
      clearTimeout(attente)
      clearTimeout(apresClic)
      for (const g of GESTES) dom?.removeEventListener(g, surGeste)
      return typeof abonnement === 'function' ? abonnement() : abonnement?.unsubscribe?.()
    }
  }, [editeur, editeur.domElement, magasin])

  // Le plan : les titres du document, tenus à jour (volet « Plan » des trois
  // formats), et le titre courant au défilement. Aller à un titre y met le
  // curseur ; le focus seulement hors lecture à l'ouverture (le clavier d'un
  // écran tactile s'ouvrirait).
  useEffect(() => {
    if (!surPlan) return
    let precedent = ''
    let attente
    const allerA = (id) => allerAuTitre(editeur, id, { focaliser: !lectureAuDepart })
    const signaler = () => {
      const titres = titresDe(editeur.document).map((x) => ({ id: x.cle, niveau: x.niveau, texte: x.libelle }))
      const courant = titreCourant(
        editeur.domElement,
        titres.map((x) => ({ cle: x.id })),
      )
      const premierTitre = premierTitreDe(editeur.document)
      const empreinte = JSON.stringify([titres, courant, premierTitre])
      if (empreinte === precedent) return
      precedent = empreinte
      surPlan({ titres, courant, allerA, premierTitre })
    }
    const auDefilement = () => {
      clearTimeout(attente)
      attente = setTimeout(signaler, 200)
    }
    signaler()
    const arreter = editeur.onChange(signaler)
    // En capture : le texte défile dans sa zone (formats M et L) ou dans l'écran.
    document.addEventListener('scroll', auDefilement, { passive: true, capture: true })
    return () => {
      arreter()
      clearTimeout(attente)
      document.removeEventListener('scroll', auDefilement, { capture: true })
    }
  }, [editeur, surPlan, lectureAuDepart])

  // Où en est la lecture, une fois le défilement fini, pour la reprendre à la prochaine ouverture (31/12/2026).
  useEffect(() => {
    if (!positionDeLecture || historique) return
    let attente
    const auDefilement = () => {
      clearTimeout(attente)
      attente = setTimeout(() => {
        const bloc = blocEnHaut(editeur.domElement)
        if (bloc) positionDeLecture(bloc)
      }, LECTURE_AU_REPOS)
    }
    document.addEventListener('scroll', auDefilement, { passive: true, capture: true })
    return () => {
      clearTimeout(attente)
      document.removeEventListener('scroll', auDefilement, { capture: true })
    }
  }, [editeur, positionDeLecture, historique])

  // Format S : lecture à l'ouverture, modification d'un appui sur le texte.
  // Tout se fait dans le geste même (sinon le téléphone n'ouvre pas le
  // clavier) ; la propriété `editable` de BlockNoteView reste à `false` et l'on
  // bascule l'éditeur directement (maquette validée, docs/v2-format-S.md).
  const ecrit = mode !== 'lire'
  const appui = lectureAuDepart && ecrit && !historique
  const [enModification, setEnModification] = useState(false)
  useEffect(() => {
    surModification?.(enModification)
  }, [enModification, surModification])
  // Le mode change si la profondeur d'une table des matières se règle : le dire aux tables, une fois le mode en place.
  useEffect(() => {
    const minuterie = setTimeout(() => {
      for (const table of editeur.domElement?.querySelectorAll(`[data-amend-bloc="${TYPE_TABLE}"]`) ?? [])
        table.dispatchEvent(new CustomEvent(EVENEMENT_REGLAGE))
    }, 0)
    return () => clearTimeout(minuterie)
  }, [editeur, editeur.domElement, mode, historique, enModification])
  // Dans l'appli, « Aa » prend la place du clavier (31/12/2026) : le texte garde le foyer et le curseur, mais ne
  // demande plus de clavier (`inputmode`). Le navigateur ne relit cet attribut qu'à la prise du foyer.
  const clavierCache = useRef(false)
  const cacherLeClavier = (cache) => {
    const dom = editeur.prosemirrorView?.dom
    clavierCache.current = cache
    if (!dom) return
    if (cache) dom.setAttribute('inputmode', 'none')
    else dom.removeAttribute('inputmode')
    dom.blur()
    dom.focus({ preventScroll: true })
  }
  const terminer = () => {
    if (!editeur.isEditable) return
    clavierCache.current = false
    editeur.prosemirrorView?.dom.removeAttribute('inputmode')
    editeur.isEditable = false
    editeur.prosemirrorView?.dom.blur()
    setEnModification(false)
  }
  // Passer en Lire pendant une modification (menu « … » du format S) la termine.
  useEffect(() => {
    if (!ecrit) terminer()
  }, [ecrit])
  const exporter = async (format, { modele, polices, titre, langue, auteur, surlignage, cases } = {}) => {
    const blocs = blocsDuTexte(editeur, contexte.fragment)
    if (format === 'markdown') return versMarkdown(editeur, blocs)
    const { source, fichiers } = await versTypst(editeur, blocs, modele, { titre, langue, auteur, surlignage, cases })
    return compilerPdf(source, { fichiers, polices })
  }
  // Aller à un bloc cité par Margo : le curseur, et le bloc sous le bandeau.
  // Une cellule de tableau (« bloc/ligne.colonne ») : on va à son tableau.
  const allerAuBloc = (id) => allerAuTitre(editeur, String(id).split('/')[0], { focaliser: !lectureAuDepart })
  // Amener le texte au curseur d'une autre personne (clic sur son rond de présence ; 18/11/2026).
  // Le curseur distant est un élément de BlockNote (`.bn-collaboration-cursor__base`) qui porte
  // le nom de la personne : on le retrouve par ce nom, sans rien importer de plus. Vrai s'il est
  // dans le texte (la personne y a un curseur), faux sinon.
  const allerAuCurseur = (nom) => {
    const curseurs = editeur.prosemirrorView?.dom.querySelectorAll('.bn-collaboration-cursor__base') ?? []
    const curseur = [...curseurs].find(
      (c) => c.querySelector('.bn-collaboration-cursor__label')?.textContent.trim() === String(nom).trim(),
    )
    curseur?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    return Boolean(curseur)
  }
  // Signes (espaces compris) et mots du texte de base, comme le menu de Docs : lus sur le document affiché, sans
  // conversion en blocs (30/11/2026 : celle d'un livre coûtait jusqu'à 500 ms sur un téléphone) ; l'historique
  // montre une version, pas le texte : on compte alors le texte.
  const compter = () =>
    historique
      ? compterBlocs(blocsDuTexte(editeur, contexte.fragment))
      : compterTextes(textesDuDocument(editeur.prosemirrorState.doc))
  // Le compte, au repos après la frappe (pas à chaque touche : un livre se compte en quelques millisecondes,
  // mais à chaque frappe ce serait du travail inutile).
  const surCompteActuel = useRef(surCompte)
  surCompteActuel.current = surCompte
  const compterActuel = useRef(compter)
  compterActuel.current = compter
  const avecCompte = Boolean(surCompte)
  useEffect(() => {
    if (!avecCompte) return
    let attente = null
    let precedent = null
    let total = null
    // La sélection, comptée seule quand il y en a une (Sylvain, 15/12/2026, « sélection : 234 signes ») ; pas en
    // historique, où le texte affiché est une version.
    const compterSelection = () => {
      if (historique) return null
      const { from, to, empty } = editeur.prosemirrorState.selection
      return empty ? null : compterTextes(textesDuDocument(editeur.prosemirrorState.doc, from, to))
    }
    const signaler = (recompter) => {
      if (recompter || !total) total = compterActuel.current()
      const selection = compterSelection()
      const empreinte = `${total.signes}/${total.mots}/${selection?.signes}/${selection?.mots}`
      if (empreinte === precedent) return
      precedent = empreinte
      surCompteActuel.current?.({ ...total, selection })
    }
    const bientot = () => {
      clearTimeout(attente)
      attente = setTimeout(() => signaler(true), SIGNES_AU_REPOS)
    }
    signaler(true)
    const arreter = editeur.onChange(bientot)
    const arreterSelection = editeur.onSelectionChange(() => signaler(false))
    return () => {
      arreter()
      arreterSelection()
      clearTimeout(attente)
    }
  }, [editeur, avecCompte, historique])
  useEffect(() => {
    if (controle)
      controle.current = {
        terminer,
        exporter,
        allerAuBloc,
        revenirAuBloc: (id) => revenirAuBloc(editeur.domElement, id),
        allerAuCurseur,
        compter,
        // Rechercher et remplacer : surEtat, selection, chercher, aller, remplacer, toutRemplacer, fermer.
        recherche: editeur.getExtension('recherche'),
      }
    // Au démontage : plus de fonctions tenant un éditeur détruit (audit du 16/11/2026).
    return () => {
      if (controle) controle.current = null
    }
  })
  // La sélection, en blocs, pour l'onglet Margo (« Sur la sélection »).
  useEffect(() => {
    if (!surSelection) return
    let precedente = null
    const signaler = () => {
      const s = selectionEnBlocs(editeur)
      // Hors de l'éditeur (le tiroir du format S prend le focus), la sélection
      // retombe à « aucune » sans que la personne y ait touché : on garde la
      // dernière, qui est celle de la demande (Sylvain, 14/11/2026).
      if (!s && !editeur.isFocused()) return
      const cle = s ? `${s.de} ${s.a}` : null
      if (cle === precedente) return
      precedente = cle
      surSelection(s)
    }
    signaler()
    return editeur.onSelectionChange(signaler)
  }, [editeur, surSelection])
  // Les notes de bas de page (12/11/2026) : le texte est typographié et
  // composé (NFC) à l'enregistrement ; vide, la note est retirée.
  // Une note tient sur une ligne : les sauts de ligne deviennent des espaces.
  const typo = useCallback(
    (t) =>
      typographier(
        nfc(
          String(t ?? '')
            .replace(/\s*\n\s*/g, ' ')
            .trim(),
        ),
        { langue: langueDocument },
      ),
    [langueDocument],
  )
  // La fenêtre fermée, le curseur revient dans le texte (sinon la frappe se perd).
  const rendreLaMain = useCallback(() => setTimeout(() => editeur.isEditable && editeur.focus(), 0), [editeur])
  const surNoteActuel = useRef(surNote)
  surNoteActuel.current = surNote
  useEffect(() => {
    const dom = editeur.domElement
    if (!dom) return undefined
    const ouvrir = (e) => {
      const { texte, modifier, retirer } = e.detail
      surNoteActuel.current?.({
        texte,
        nouvelle: false,
        rang: rangDeLAppel(editeur, e.target),
        // En Corriger, le texte d'une note ne se modifie pas : Yjs 14 ne sait
        // pas accepter une seule proposition d'attribut (veille, 12/11/2026) ;
        // on commente l'appel. Ajouter ou supprimer une note reste possible.
        lectureSeule: !editeur.isEditable || modeMaintenant.current === 'corriger',
        enregistrer: (t) => (typo(t) ? modifier(typo(t)) : retirer()),
        retirer,
        fermer: rendreLaMain,
      })
    }
    dom.addEventListener(EVENEMENT_NOTE, ouvrir)
    return () => dom.removeEventListener(EVENEMENT_NOTE, ouvrir)
  }, [editeur, editeur.domElement, typo, rendreLaMain])
  // La liste des notes (onglet « Notes », 06/12/2026), tenue à jour comme le plan. Le texte d'une note se
  // modifie en Éditer seulement : pas en Lire, ni en Corriger (voir plus haut), ni devant l'historique.
  useEffect(() => {
    if (!surNotes) return undefined
    let precedent = ''
    let connues = []
    let attente
    const allerA = (rang) => allerALaNote(editeur, rang)
    const ecrire = (rang, lue, texte) => ecrireLaNote(editeur, rang, lue, typo(texte))
    const signaler = () => {
      const liste = notesDe(editeur)
      const lectureSeule = mode !== 'editer' || historique
      const empreinte = JSON.stringify([liste, lectureSeule])
      if (empreinte === precedent) return
      precedent = empreinte
      connues = identifierNotes(connues, liste)
      surNotes({ liste: connues, lectureSeule, allerA, ecrire })
    }
    // Après le rendu : les appels se lisent à l'écran.
    const bientot = () => {
      clearTimeout(attente)
      attente = setTimeout(signaler, 0)
    }
    bientot()
    const arreter = editeur.onChange(bientot)
    return () => {
      arreter()
      clearTimeout(attente)
    }
  }, [editeur, editeur.domElement, surNotes, mode, typo, historique])

  /** Une nouvelle note, posée à la fin de la sélection du moment. */
  const nouvelleNote = useCallback(() => {
    surNoteActuel.current?.({
      texte: '',
      nouvelle: true,
      lectureSeule: false,
      enregistrer: (t) => {
        const texte = typo(t)
        if (!texte) return
        // La sélection est relue à l'enregistrement : ProseMirror l'a suivie
        // pendant la saisie, même si d'autres ont écrit entre-temps.
        const position = editeur.prosemirrorState.selection.to
        editeur.transact((tr) => tr.insert(position, editeur.pmSchema.nodes[TYPE_NOTE].create({ texte })))
        editeur.focus()
      },
      retirer: null,
      fermer: rendreLaMain,
    })
  }, [editeur, typo, rendreLaMain])
  const palette = useCallback(
    (props) => (
      <Palette
        {...props}
        corriger={corriger}
        suggerer={mode === 'corriger'}
        exposant={textes.exposant}
        surligne={textes.surligne}
        note={textes.note}
        surNouvelleNote={surNote ? nouvelleNote : null}
        titres={textes}
      />
    ),
    [corriger, mode, textes, surNote, nouvelleNote],
  )
  // La même, courte, pour le bandeau du format S. Le mode « téléphone » de BlockNote vaut pour ses boutons (ils
  // ne prennent pas le focus au texte : le clavier reste ouvert).
  const barreCourte =
    barreDansLaPage && emplacementBarre
      ? createPortal(
          <UIModeContext.Provider value="mobile">
            <Palette
              corriger={corriger}
              suggerer={mode === 'corriger'}
              exposant={textes.exposant}
              surligne={textes.surligne}
              note={textes.note}
              surNouvelleNote={surNote ? nouvelleNote : null}
              titres={textes}
              courte={textes.forme}
              surPanneau={panneauAuClavier ? cacherLeClavier : undefined}
            />
          </UIModeContext.Provider>,
          emplacementBarre,
        )
      : null
  const menu = useCallback(
    async (requete) =>
      filterSuggestionItems(
        itemsDuMenu(editeur, textes.table, { ...textes, surNouvelleNote: surNote ? nouvelleNote : null }),
        requete,
      ),
    [editeur, textes, surNote, nouvelleNote],
  )
  const marqueMontree = useRef(null)
  const commencer = (evenement) => {
    if (!appui || editeur.isEditable) return
    // Un clic de React remonte aussi de ce que l'éditeur pose ailleurs (la liste des fils, dans la feuille).
    if (!evenement.currentTarget.contains(evenement.target)) return
    // Un appel de note, un lien, un bouton ou un champ gardent leur geste, sans ouvrir le clavier. Pas
    // INTERACTIFS : il contient `[contenteditable]`, donc tout le texte.
    if (evenement.target.closest?.('[data-amend-note], a, button, input, select')) return
    // Une correction ou un passage commenté : un premier appui le fait montrer par l'application, un second au
    // même endroit ouvre l'écriture, comme partout ailleurs dans le texte (31/12/2026).
    const marque = evenement.target.closest?.(MARQUES_A_MONTRER)
    const montree = marque ? `${marque.closest('[data-id]')?.dataset.id} ${marque.textContent}` : null
    const dejaMontree = montree === marqueMontree.current
    marqueMontree.current = montree
    if (marque && !dejaMontree) return
    editeur.isEditable = true
    editeur.prosemirrorView?.focus()
    curseurAuPoint(editeur, evenement.clientX, evenement.clientY)
    setEnModification(true)
  }
  // Un clic dans le blanc de la zone du texte, autour de l'éditeur (marges de la page, dessous, et le
  // fond autour de la feuille) : le curseur va à la ligne la plus proche, comme dans un traitement de
  // texte (Sylvain, 09/12/2026, « on devrait pouvoir cliquer dans tout le blanc »). La zone est donnée par
  // l'application ; ce qui est dans l'éditeur ou à lui (son conteneur, où il place ses menus) et les
  // éléments interactifs gardent leur clic. Comme dans un traitement de texte, on ne commence pas de
  // sélection à la souris dans ce blanc.
  useEffect(() => {
    const racine = editeur.domElement
    const zone = zoneDeClic
    if (!racine || !zone) return
    const surAppui = (e) => {
      if (e.button !== 0 || !editeur.isEditable) return
      const cible = e.target
      if (racine.parentElement?.contains(cible) || cible.closest?.(INTERACTIFS)) return
      const r = racine.getBoundingClientRect()
      const x = Math.min(Math.max(e.clientX, r.left + 1), r.right - 1)
      const y = Math.min(Math.max(e.clientY, r.top + 1), r.bottom - 1)
      e.preventDefault()
      editeur.prosemirrorView?.focus()
      curseurAuPoint(editeur, x, y)
    }
    zone.addEventListener('mousedown', surAppui)
    return () => zone.removeEventListener('mousedown', surAppui)
  }, [editeur, editeur.domElement, zoneDeClic])
  // Retour en lecture quand le clavier se ferme : la zone visible
  // (visualViewport) retrouve sa hauteur après avoir rétréci.
  useEffect(() => {
    const zone = window.visualViewport
    if (!zone || !enModification) return
    let clavierOuvert = false
    const surRedimension = () => {
      if (zone.height < window.innerHeight * 0.8) {
        clavierOuvert = true
        // La page s'est raccourcie : la ligne touchée peut être passée sous le clavier.
        const vue = editeur.prosemirrorView
        requestAnimationFrame(() => vue && !vue.isDestroyed && vue.dispatch(vue.state.tr.scrollIntoView()))
      } else if (clavierOuvert && !clavierCache.current) terminer()
    }
    zone.addEventListener('resize', surRedimension)
    return () => zone.removeEventListener('resize', surRedimension)
  }, [enModification])

  const vue = (
    <BlockNoteView
      editor={editeur}
      editable={appui ? false : ecrit && !historique}
      formattingToolbar={false}
      // Notre menu de poignée (sans « Couleurs »), monté plus bas comme le fait Docs.
      sideMenu={false}
      // Pas d'émojis par « : » dans le texte d'un livre (« deux:points » ouvrait
      // le sélecteur ; Sylvain, 11/11/2026, écart avec Docs) : le sélecteur par
      // défaut est coupé, le nôtre ne s'ouvre que par l'entrée « Émoji » du menu
      // « / » (17/11/2026). Les réactions aux commentaires gardent le leur.
      emojiPicker={false}
      // Notre menu « / » (saut de page, table des matières) ; aucun en
      // Suggérer : pas de changement de type de bloc (contournement, veille).
      slashMenu={false}
      linkToolbar={mode !== 'corriger'}
      // Les fils ne s'ouvrent que dans la colonne de droite : pas de bulle au
      // clic sur un passage commenté (Sylvain, 12/11/2026, écart avec Docs, qui
      // n'a que les bulles). La saisie d'un nouveau commentaire reste flottante ;
      // en Lire, ni fil ni saisie (le texte seul).
      comments={false}
    >
      {magasin && mode !== 'lire' ? <FloatingComposerController /> : null}
      {barreDansLaPage ? barreCourte : <FormattingToolbarController formattingToolbar={palette} />}
      {/* En Corriger, pas de poignée (04/12/2026) : son « Supprimer » proposait la suppression d'un bloc
          entier, qui ne se refuse pas à l'unité sans l'appliquer (défaut amont, veille) ; sans lui, son
          menu est vide pour un paragraphe. */}
      {mode === 'corriger' ? null : <SideMenuController sideMenu={Poignee} />}
      {mode === 'corriger' ? <LinkToolbarController linkToolbar={BarreDuLienEnSuggestion} /> : null}
      {mode !== 'corriger' ? <SuggestionMenuController triggerCharacter="/" getItems={menu} /> : null}
      {/* Le menu « / » ouvre le sélecteur d'émojis par programme (ce qui passe outre
          `shouldOpen`) ; la frappe de « : » ne l'ouvre jamais. */}
      {mode !== 'corriger' ? <EmojiPickerController triggerCharacter=":" shouldOpen={() => false} /> : null}
      {/* La liste des fils (exemple 06-comments-with-sidebar de BlockNote, et
          Docs) : rendue dans l'éditeur (elle en a besoin), placée dans l'onglet. */}
      {magasin && fils?.element ? (
        <RenderInPortalElement target={fils.element}>
          <ThreadsSidebar filter={fils.filtre} sort="position" />
        </RenderInPortalElement>
      ) : null}
      {/* La liste des versions, placée dans le volet droit comme la liste des fils (Sylvain, 09/12/2026 :
          « en volet à droite, pas en bas de page »). */}
      {historique && historiqueOuvert && cibleHistorique ? (
        <RenderInPortalElement target={cibleHistorique}>
          <VersioningSidebar
            onClose={surFermerHistorique}
            snapshotMenu={
              confirmerRestauration ? (
                <VersionMenu>
                  <NameVersionItem />
                  <CompareWithVersionItem />
                  <CompareSinceBeginningItem />
                  <RestaurerApresConfirmation
                    libelle={dictionnaire(langue).versioning.restore_menuitem}
                    confirmer={confirmerRestauration}
                  />
                  <DeleteVersionItem />
                </VersionMenu>
              ) : undefined
            }
          />
        </RenderInPortalElement>
      ) : null}
    </BlockNoteView>
  )
  return appui ? <div onClick={commencer}>{vue}</div> : vue
}
