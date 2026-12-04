// Extension de BlockNote (couche 3) : les limites du mode Suggérer, contournements
// temporaires de défauts des fondations (veille ; Sylvain, 11/11/2026). Tant
// qu'elle est active (`actif()`), elle refuse :
//  - une suppression qui franchit la fin d'un paragraphe (sélection à cheval,
//    Retour arrière en début de paragraphe, Suppr en fin) : `@y/prosemirror`
//    l'enregistre comme une fusion sans noter le texte supprimé, et l'accepter
//    donne un texte faux ;
//  - la mise en forme (gras, italique, souligné, barré) : une suggestion de
//    mise en forme n'est ni appliquée ni listée, donc pas arbitrable.
// Les touches et la frappe sont refusées avant d'atteindre la page ; depuis le
// 03/12/2026, toute autre voie l'est aussi, au niveau de la transaction : une
// saisie composée (touche morte, accent, dictée, clavier d'un téléphone) sur une
// sélection à cheval ne passe par aucune de ces portes, et supprimait les
// paragraphes sélectionnés, lignes vides comprises (invisibles une fois
// proposées à la suppression).
// Ce qui vient de la collaboration passe, et l'annulation aussi (en Corriger,
// BlockNote annule par l'historique de ProseMirror : défaire sa propre coupure
// de paragraphe est une fusion) ; une autre commande locale qui supprimerait à
// cheval est refusée, c'est voulu.
// Chaque refus appelle `refuser(code)` pour que l'application le dise (au plus
// une fois par seconde pour une transaction refusée). À
// retirer quand les fondations traitent ces cas (scénarios H20, B6).
// Écrite comme si elle devait partir en amont : BlockNote et ProseMirror seulement.
import { createExtension } from '@blocknote/core'
import { Plugin } from 'prosemirror-state'

const A_CHEVAL = 'suggestion-a-cheval'
const MISE_EN_FORME = 'suggestion-mise-en-forme'

/** La sélection franchit-elle la limite d'un paragraphe ? */
export function aCheval(selection) {
  return !selection.empty && !selection.$from.sameParent(selection.$to)
}

/** Retour arrière (`arriere`) ou Suppr (`avant`) fusionnerait-il deux paragraphes ?
 * Limite connue du contournement : en bout de paragraphe, le geste est refusé
 * même si le bloc voisin n'est pas du texte (image, séparateur). */
export function fusionnerait(selection, sens) {
  if (!selection.empty) return aCheval(selection)
  const $p = selection.$from
  if (!$p.parent.isTextblock) return false
  return sens === 'arriere' ? $p.parentOffset === 0 : $p.parentOffset === $p.parent.content.size
}

/**
 * Une étape, appliquée au document `doc`, supprime-t-elle à travers la limite d'un bloc de texte
 * (une sélection à cheval effacée ou remplacée, deux paragraphes fusionnés, la fin d'un paragraphe
 * emportée avec le bloc suivant) ? Des blocs entiers retirés, enveloppés ou déplacés n'en sont
 * pas une, ni une mise en forme.
 * @param {any} etape  une étape de ProseMirror
 * @param {import('prosemirror-model').Node} doc  le document d'avant l'étape
 */
export function franchitUnParagraphe(etape, doc) {
  if (etape.mark || typeof etape.gapFrom === 'number') return false
  if (typeof etape.from !== 'number' || typeof etape.to !== 'number' || etape.from >= etape.to) return false
  const $de = doc.resolve(etape.from)
  const $a = doc.resolve(etape.to)
  return ($de.parent.isTextblock || $a.parent.isTextblock) && !$de.sameParent($a)
}

/** Une transaction vient-elle de la collaboration plutôt que de la personne ? (Conventions
 * publiques de `@y/prosemirror`, comme dans `extensions/garde-suggestions`.) */
const collaboration = (tr) =>
  tr.getMeta('y-sync-transaction') != null || tr.getMeta('y-sync$') != null || tr.getMeta('y-sync-append') != null

/** La transaction locale `tr` supprimerait-elle à travers la fin d'un paragraphe ? */
export function supprimeACheval(tr) {
  if (!tr.docChanged || collaboration(tr)) return false
  // Annuler ou rétablir (`history$`, la clé du greffon d'historique de ProseMirror) : on ne défait
  // que ce qui a été fait, donc accepté ici.
  if (tr.getMeta('history$') != null) return false
  return tr.steps.some((etape, i) => franchitUnParagraphe(etape, tr.docs[i]))
}

export const extensionLimitesDuSuivi = createExtension(({ options }) => {
  const actif = options.actif ?? (() => false)
  const refuser = options.refuser ?? (() => {})
  // Un refus se dit une fois par seconde au plus, pour chaque raison : une touche maintenue (Retour
  // arrière en début de paragraphe) empilait sinon autant de messages que de répétitions (cinq à
  // l'écran, les autres en file ; reproduit le 04/12/2026, audit complet, BlockNote 14).
  const horloge = options.horloge ?? Date.now
  const derniers = new Map()
  const non = (code) => {
    const maintenant = horloge()
    if (maintenant - (derniers.get(code) ?? 0) > 1000) refuser(code)
    derniers.set(code, maintenant)
    return true
  }
  const nonSansRepeter = non
  const suppression =
    (sens) =>
    ({ editor }) =>
      actif() && editor.transact((tr) => fusionnerait(tr.selection, sens)) ? non(A_CHEVAL) : false
  const forme = () => (actif() ? non(MISE_EN_FORME) : false)
  return {
    key: 'limitesDuSuivi',
    keyboardShortcuts: {
      Backspace: suppression('arriere'),
      'Mod-Backspace': suppression('arriere'),
      Delete: suppression('avant'),
      'Mod-Delete': suppression('avant'),
      // Entrée sur une sélection à cheval la supprime d'abord.
      Enter: ({ editor }) => (actif() && editor.transact((tr) => aCheval(tr.selection)) ? non(A_CHEVAL) : false),
      'Mod-b': forme,
      'Mod-i': forme,
      'Mod-u': forme,
      'Mod-Shift-s': forme,
      'Mod-Shift-x': forme,
    },
    prosemirrorPlugins: [
      new Plugin({
        props: {
          // Taper ou couper sur une sélection à cheval la supprime aussi.
          handleTextInput: (vue) => (actif() && aCheval(vue.state.selection) ? non(A_CHEVAL) : false),
          handlePaste: (vue) => (actif() && aCheval(vue.state.selection) ? non(A_CHEVAL) : false),
          handleDOMEvents: {
            cut: (vue, evenement) => {
              if (!actif() || !aCheval(vue.state.selection)) return false
              evenement.preventDefault()
              return non(A_CHEVAL)
            },
          },
        },
        // Toute autre voie (saisie composée, dictée, dépôt, commande).
        filterTransaction: (tr) => !(actif() && supprimeACheval(tr) && nonSansRepeter(A_CHEVAL)),
      }),
    ],
  }
})
