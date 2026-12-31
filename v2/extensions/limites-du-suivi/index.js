// Extension de BlockNote (couche 3) : les limites du mode Suggérer, contournements
// temporaires de défauts des fondations (veille ; Sylvain, 11/11/2026). Tant
// qu'elle est active (`actif()`), elle refuse :
//  - une suppression qui franchit la fin d'un paragraphe (sélection à cheval,
//    Retour arrière en début de paragraphe, Suppr en fin) : `@y/prosemirror`
//    l'enregistre comme une fusion sans noter le texte supprimé, et l'accepter
//    donne un texte faux ;
//  - la mise en forme (gras, italique, souligné, barré, lien) : une suggestion de
//    mise en forme n'était ni appliquée ni listée, donc pas arbitrable (listée
//    depuis le 17/12/2026, mais le mode Corriger ne la propose toujours pas).
//    Depuis le 18/12/2026, les voies sans raccourci le sont aussi, au niveau de
//    la transaction : coller une adresse sur une sélection (BlockNote en fait un
//    lien) et le lien automatique posé sur une adresse déjà dans le texte, qui
//    créaient une mise en forme proposée.
// Dans tous les modes (18/12/2026), le lien automatique de BlockNote ne réagit
// plus à la frappe des autres : il se déclenchait sur une modification reçue de
// la collaboration (une correction tapée après une adresse) et posait, chez qui
// la recevait, un lien dans le texte et une mise en forme proposée à son nom.
// Chacun garde le lien automatique de sa propre frappe.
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

/**
 * La transaction locale `tr` pose-t-elle ou retire-t-elle une mise en forme (une marque de `formes` :
 * gras, italique, lien…) sans rien écrire ? Les autres marques (commentaires, suggestions) passent.
 * @param {any} tr
 * @param {Set<string>} formes  les noms des marques de mise en forme
 */
export function changeUneForme(tr, formes) {
  if (!tr.docChanged || collaboration(tr) || tr.getMeta('history$') != null) return false
  return tr.steps.some((etape) => etape.mark && formes.has(etape.mark.type.name))
}

/**
 * La transaction `tr`, ajoutée juste après une modification reçue de la collaboration, ne fait-elle que
 * poser une mise en forme (le lien automatique de BlockNote, qui réagit à tout changement du texte) ?
 * @param {any} tr
 * @param {Set<string>} formes
 */
export function suiteDistante(tr, formes) {
  return tr.steps.length > 0 && tr.steps.every((etape) => etape.mark && formes.has(etape.mark.type.name))
}

/**
 * Couper un paragraphe (Entrée) emporte dans le bloc neuf tout ce qui suit le curseur, texte déjà proposé à la
 * suppression compris : il y revenait comme un ajout, et la correction était annulée sans que rien ne le dise
 * (31/12/2026, trouvé par la relecture au hasard). Les plages de ce texte dans les blocs neufs, à retirer : il
 * reste barré à sa place, dans le premier paragraphe.
 * @param {readonly any[]} transactions
 * @param {import('prosemirror-model').Node} doc  le document qu'elles ont produit
 */
export function barreRecopie(transactions, doc) {
  const plages = []
  transactions.forEach((tr, n) => {
    if (collaboration(tr) || tr.getMeta('history$') != null) return
    tr.steps.forEach((etape, i) => {
      if (!etape.slice?.openStart || etape.slice.openStart !== etape.slice.openEnd) return
      // En début de paragraphe, c'est le bloc vide du dessus qui est neuf.
      const $de = tr.docs[i].resolve(etape.from)
      if (!$de.parent.isTextblock || $de.parentOffset === 0) return
      const apres = (p, cote) =>
        transactions.slice(n + 1).reduce((q, t) => t.mapping.map(q, cote), tr.mapping.slice(i).map(p, cote))
      const $pos = doc.resolve(apres(etape.to, 1))
      // Dans le paragraphe d'origine (un collage sans coupure) : rien n'a été recopié.
      if (!$pos.parent.isTextblock || $pos.start() <= apres(etape.from, -1)) return
      $pos.parent.forEach((noeud, decalage) => {
        const de = $pos.start() + decalage
        if (noeud.marks.some((m) => m.type.name === 'y-attributed-delete')) plages.push([de, de + noeud.nodeSize])
      })
    })
  })
  return plages
}

export const extensionLimitesDuSuivi = createExtension(({ editor, options }) => {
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
  const suppression =
    (sens) =>
    ({ editor }) =>
      actif() && editor.transact((tr) => fusionnerait(tr.selection, sens)) ? non(A_CHEVAL) : false
  const forme = () => (actif() ? non(MISE_EN_FORME) : false)
  // Le document que vient de produire une modification reçue de la collaboration : une transaction
  // ajoutée juste après elle (lien automatique), dans le même cycle, part de ce document-là. Le cycle
  // finit quand la page est mise à jour : un geste qui suit (un collage) n'est plus une suite.
  let apresDistant = null
  // Les marques de mise en forme : les styles du schéma de l'éditeur, et le lien.
  let formes = null
  const formesDuSchema = () => (formes ??= new Set([...Object.keys(editor?.schema?.styleSchema ?? {}), 'link']))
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
        view: () => ({ update: () => (apresDistant = null) }),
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
        appendTransaction: (transactions, _, etat) => {
          const plages = actif() ? barreRecopie(transactions, etat.doc) : []
          if (!plages.length) return null
          return plages.reduceRight((tr, [de, a]) => tr.delete(de, a), etat.tr)
        },
        // Toute autre voie (saisie composée, dictée, dépôt, commande). Une mise en forme posée sur une
        // sélection (adresse collée dessus) se dit ; le lien automatique, ajouté par BlockNote après la
        // frappe, curseur sans sélection, est écarté sans message : la frappe, elle, passe. (Choix voulu :
        // une autre voie sans sélection serait aussi écartée sans message ; aucune n'est connue.)
        filterTransaction: (tr) => {
          if (collaboration(tr)) {
            apresDistant = tr.doc
            return true
          }
          if (tr.before === apresDistant && suiteDistante(tr, formesDuSchema())) return false
          if (!actif()) return true
          if (supprimeACheval(tr)) return !non(A_CHEVAL)
          if (!changeUneForme(tr, formesDuSchema())) return true
          if (!tr.selection.empty) non(MISE_EN_FORME)
          return false
        },
      }),
    ],
  }
})
