// Page d'essai (Sylvain, 28/11/2026 : « une maquette en ligne […] sur une page isolée de test ») : un éditeur
// seul, sans document ni collaboration, pour juger sur un vrai téléphone une barre de mise en forme courte.
// Étude : docs/v2-format-S-clavier-etude.md. Rien ici ne touche l'éditeur des documents.
//
// La barre est celle de BlockNote pour téléphone (`FormattingToolbarController`, qui la fixe tant que le clavier
// est ouvert) ; seul son contenu change : « Aa », gras, italique, surligner, lien, et un bouton qui ferme le
// clavier. « Aa » déplie sous elle les styles de paragraphe et les caractères moins courants. Ce sont des boutons
// de BlockNote : ils gardent le focus au texte, donc le clavier ouvert.
import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  BasicTextStyleButton,
  CreateLinkButton,
  NestBlockButton,
  UnnestBlockButton,
  FormattingToolbar,
  FormattingToolbarController,
  useBlockNoteEditor,
  useComponentsContext,
  useCreateBlockNote,
  useEditorState,
  UIModeContext,
} from '@blocknote/react'
import { BlockNoteView } from '@blocknote/mantine'
import { schemaLivre } from './schema.js'
import { STYLE_SURLIGNE } from '../../extensions/surligne/index.js'

/** Les styles de paragraphe du panneau : un type de bloc, et son niveau pour un titre. */
const STYLES_DE_BLOC = [
  { cle: 'texte', type: 'paragraph' },
  { cle: 'titre1', type: 'heading', level: 1 },
  { cle: 'titre2', type: 'heading', level: 2 },
  { cle: 'titre3', type: 'heading', level: 3 },
  { cle: 'citation', type: 'quote' },
  { cle: 'liste', type: 'bulletListItem' },
  { cle: 'listeNumerotee', type: 'numberedListItem' },
]
const estCeStyle = (bloc, s) => bloc?.type === s.type && (s.level === undefined || bloc.props?.level === s.level)

/** Un bouton de style à nous (surligner, exposant), sur le modèle de ceux de BlockNote. */
function BoutonDeStyle({ nom, textes }) {
  const editeur = useBlockNoteEditor()
  const Components = useComponentsContext()
  const actif = useEditorState({ editor: editeur, selector: ({ editor }) => nom in editor.getActiveStyles() })
  if (!Components) return null
  return (
    <Components.FormattingToolbar.Button
      label={textes.libelle}
      mainTooltip={textes.libelle}
      isSelected={actif}
      icon={textes.picto}
      onClick={() => (editeur.focus(), editeur.toggleStyles({ [nom]: true }))}
    />
  )
}

/** La barre courte, et son panneau. */
function BarreCourte({ textes }) {
  const editeur = useBlockNoteEditor()
  const Components = useComponentsContext()
  const [ouvert, setOuvert] = useState(false)
  const courant = useEditorState({
    editor: editeur,
    selector: ({ editor }) => STYLES_DE_BLOC.find((s) => estCeStyle(editor.getTextCursorPosition().block, s))?.cle,
  })
  if (!Components) return null
  const Bouton = Components.FormattingToolbar.Button
  const appliquer = (s) => {
    editeur.focus()
    const blocs = editeur.getSelection()?.blocks ?? [editeur.getTextCursorPosition().block]
    for (const b of blocs) editeur.updateBlock(b, { type: s.type, props: s.level ? { level: s.level } : {} })
  }
  return (
    <div data-amend-barre-courte="">
      <FormattingToolbar>
        <Bouton
          label={textes.forme.libelle}
          mainTooltip={textes.forme.libelle}
          icon={textes.forme.picto}
          isSelected={ouvert}
          onClick={() => setOuvert((v) => !v)}
        />
        <BasicTextStyleButton basicTextStyle="bold" key="gras" />
        <BasicTextStyleButton basicTextStyle="italic" key="italique" />
        <BoutonDeStyle nom={STYLE_SURLIGNE} textes={textes.surligne} />
        <CreateLinkButton />
        {/* Retirer le focus au texte ferme le clavier. */}
        <Bouton
          label={textes.fermer.libelle}
          mainTooltip={textes.fermer.libelle}
          icon={textes.fermer.picto}
          onClick={() => {
            // Le texte rend le focus : le clavier se ferme. Puis le bouton, s'il l'a pris (à la souris).
            editeur.domElement?.blur()
            document.activeElement?.blur?.()
          }}
        />
      </FormattingToolbar>
      {ouvert ? (
        <div data-amend-panneau-forme="">
          <FormattingToolbar>
            {STYLES_DE_BLOC.map((s) => (
              <Bouton
                key={s.cle}
                mainTooltip={textes.styles[s.cle]}
                isSelected={courant === s.cle}
                onClick={() => appliquer(s)}
              >
                {textes.styles[s.cle]}
              </Bouton>
            ))}
          </FormattingToolbar>
          <FormattingToolbar>
            <BasicTextStyleButton basicTextStyle="underline" key="souligne" />
            <BasicTextStyleButton basicTextStyle="strike" key="barre" />
            <BoutonDeStyle nom="exposant" textes={textes.exposant} />
            <UnnestBlockButton />
            <NestBlockButton />
          </FormattingToolbar>
        </div>
      ) : null}
    </div>
  )
}

/**
 * Un éditeur seul, pour la page d'essai du clavier.
 * @param {{
 *   contenu: Array<object>,  les blocs de départ
 *   textes: { forme: { libelle: string, picto: any }, fermer: { libelle: string, picto: any },
 *     surligne: { libelle: string, picto: any }, exposant: { libelle: string, picto: any }, styles: Record<string, string> },
 *   surEcriture?: (enCours: boolean) => void,  le texte a pris ou perdu le focus (le clavier s'ouvre, se ferme)
 *   dansLeBandeau?: boolean,  la barre se pose dans la page (le bandeau) au lieu de flotter
 *   emplacement?: Element | null,  où la poser, quand le bandeau lui fait une place (pendant qu'on écrit)
 * }} props
 */
export function EditeurDEssaiClavier({ contenu, textes, surEcriture, dansLeBandeau = false, emplacement = null }) {
  const editeur = useCreateBlockNote({ schema: schemaLivre, initialContent: contenu })
  useEffect(() => {
    const el = editeur.domElement
    if (!el || !surEcriture) return undefined
    const pris = () => surEcriture(true)
    // Le focus passé à un bouton de la barre (à la souris ; au doigt, BlockNote le laisse au texte) n'est pas la
    // fin de l'écriture : la barre du bandeau, montrée seulement pendant qu'on écrit, disparaîtrait sous le clic.
    // Une seule vérification à la fois, annulée au démontage (audit partiel du 28/11/2026).
    let attente
    const perdu = () => {
      clearTimeout(attente)
      attente = setTimeout(() => {
        const actif = document.activeElement
        if (actif !== el && !actif?.closest?.('[data-amend-barre-courte]')) surEcriture(false)
      }, 0)
    }
    el.addEventListener('focus', pris)
    // Sur la page entière : le texte qui perd le focus, ou un bouton de la barre à son tour (« Fermer le clavier »).
    document.addEventListener('focusout', perdu)
    return () => {
      clearTimeout(attente)
      el.removeEventListener('focus', pris)
      document.removeEventListener('focusout', perdu)
    }
  }, [editeur, editeur.domElement, surEcriture])
  // Le même composant d'un rendu à l'autre : sinon la barre serait remontée, et son panneau refermé, à chaque
  // changement d'état de la page (le focus du texte, par exemple).
  // (Changer de position la remonte une fois, et referme son panneau : c'est attendu.)
  const barre = useCallback(() => <BarreCourte textes={textes} />, [textes])
  return (
    <BlockNoteView editor={editeur} formattingToolbar={false} sideMenu={false} slashMenu={false} emojiPicker={false}>
      {dansLeBandeau ? (
        // Dans la page : la barre fait partie du bandeau, sans replacement ; rien tant que le bandeau ne lui fait pas
        // de place. Le mode « téléphone » de BlockNote vaut pour ses boutons (ils ne prennent pas le focus au texte).
        emplacement ? (
          createPortal(
            <UIModeContext.Provider value="mobile">
              <BarreCourte textes={textes} />
            </UIModeContext.Provider>,
            emplacement,
          )
        ) : null
      ) : (
        <FormattingToolbarController formattingToolbar={barre} />
      )}
    </BlockNoteView>
  )
}
