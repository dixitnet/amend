// Extension de BlockNote (couche 3) : une décision sur une correction se voit dans le texte avant d'être appliquée
// (Sylvain, 31/12/2026, « 1. Décision visible »). Au format S, la décision attend quelques secondes, le temps
// d'« Annuler » ; le texte montre tout de suite son résultat : ce qui part est caché, ce qui reste se lit comme du
// texte ordinaire. Des décorations seulement : le document ne change pas, rien ne part chez les autres. D'où
// l'import de `prosemirror-view` (règle 1, révisée le même jour) : la surbrillance CSS ne sait pas cacher.
// L'apparence est dans `design/` (réglage `css.editeur.decision`).
// Écrite comme si elle devait partir en amont : BlockNote et ProseMirror seulement.
import { createExtension } from '@blocknote/core'
import { Plugin, PluginKey } from 'prosemirror-state'
import { Decoration, DecorationSet } from 'prosemirror-view'

const CLE = new PluginKey('amendDecisionVisible')
const RESTE = { 'data-amend-decision': 'reste' }
const PART = { 'data-amend-decision': 'part' }

/** Ce que devient un nœud marqué, une fois la décision appliquée ; `null` : rien à montrer. */
function devenir(noeud, geste) {
  const a = (nom) => noeud.marks.some((m) => m.type.name === `y-attributed-${nom}`)
  if (a('insert')) return geste === 'accepter' ? RESTE : PART
  if (a('delete')) return geste === 'accepter' ? PART : RESTE
  // Une mise en forme ou le texte d'une note, refusés : l'ancien état n'est pas dans la page, la marque reste.
  if (a('format') || a('attrs')) return geste === 'accepter' ? RESTE : null
  return null
}

/**
 * Les décorations d'une décision.
 * @param {import('prosemirror-model').Node} doc
 * @param {{ geste: 'accepter' | 'refuser', debut: number, fin: number } | null} decision
 *   `debut` et `fin` : la plage de la correction, blocs compris quand ils sont proposés
 */
export function decorationsDe(doc, decision) {
  if (!decision) return []
  const { geste, debut, fin } = decision
  const decorations = []
  doc.nodesBetween(debut, Math.min(fin, doc.content.size), (n, pos) => {
    const quoi = devenir(n, geste)
    if (n.isInline) {
      if (quoi) decorations.push(Decoration.inline(Math.max(pos, debut), Math.min(pos + n.nodeSize, fin), quoi))
      return
    }
    // Un bloc proposé en entier, et qui part : caché d'un coup, avec sa ligne.
    if (quoi === PART && pos >= debut && pos + n.nodeSize <= fin) {
      decorations.push(Decoration.node(pos, pos + n.nodeSize, PART))
      return false
    }
  })
  return decorations
}

export const extensionDecisionVisible = createExtension(() => {
  let vue = null
  return {
    key: 'decisionVisible',
    prosemirrorPlugins: [
      new Plugin({
        key: CLE,
        state: {
          init: () => null,
          apply: (tr, avant) => {
            const donnee = tr.getMeta(CLE)
            if (donnee) return donnee.decision
            if (!avant || !tr.docChanged) return avant
            // Une autre personne écrit : la plage suit ; effacée entre-temps, plus rien à montrer.
            const debut = tr.mapping.map(avant.debut, 1)
            const fin = tr.mapping.map(avant.fin, -1)
            return debut < fin ? { ...avant, debut, fin } : null
          },
        },
        props: {
          decorations: (etat) => {
            const decision = CLE.getState(etat)
            return decision ? DecorationSet.create(etat.doc, decorationsDe(etat.doc, decision)) : null
          },
        },
        view: (v) => {
          vue = v
          return { destroy: () => vue === v && (vue = null) }
        },
      }),
    ],
    /** Montre le résultat d'une décision (`{ geste, debut, fin }`), ou plus aucun (`null`). */
    montrer: (decision) => {
      if (vue && (decision || CLE.getState(vue.state))) vue.dispatch(vue.state.tr.setMeta(CLE, { decision }))
    },
  }
})
