// Extension de BlockNote (couche 3) : rechercher et remplacer dans le document (Sylvain, 30/12/2026). Docs le
// fait avec `@tiptap/extension-find-and-replace` ; écart : cette extension ne sait pas qu'un texte peut être une
// correction en attente. Elle trouverait les mots déjà proposés à la suppression, les remplacerait sans fin en
// Corriger, et un seul passage protégé ferait refuser tout le remplacement en Éditer. Ici :
//  - le texte proposé à la suppression ne compte pas ; une occurrence qui en contient se trouve, mais ne se
//    remplace pas ;
//  - une occurrence dont le remplacement serait refusé (`refuse`, le garde-fou du mode Éditer) est laissée, et comptée ;
//  - en Corriger, un remplacement est une frappe comme une autre : une correction à accepter ou refuser ;
//  - les espaces insécables et les apostrophes courbes se trouvent en tapant une espace ou une apostrophe simple.
// Les occurrences se montrent par l'API CSS « Custom Highlight », comme la sélection gardée : ni le texte ni le
// document ne sont touchés ; l'apparence est dans `design/` (réglage `css.editeur.recherche`).
// Écrite comme si elle devait partir en amont : BlockNote et ProseMirror seulement.
import { createExtension } from '@blocknote/core'
import { Plugin, PluginKey, TextSelection } from 'prosemirror-state'

const NOM = 'amend-recherche'
const NOM_COURANTE = 'amend-recherche-courante'
const SUPPRESSION = 'y-attributed-delete'
const ATTRIBUTION = /^y-attributed-/
/** Tient la place d'un élément en ligne (appel de note) : aucune recherche ne le traverse. */
const ELEMENT = '\uFFFC'
/** La place où le nouveau texte ira, suivie d'une transaction à l'autre (celles de la synchronisation comprises). */
const CLE = new PluginKey('amend-recherche')
/** La recherche est refaite au repos quand le texte change (une autre personne écrit). */
const AU_REPOS = 200

const supprime = (noeud) => noeud.marks.some((m) => m.type.name === SUPPRESSION)

/** Un signe, sous la forme où on le compare : sans casse, apostrophes et espaces unifiées ; toujours un seul signe. */
function plier(signe) {
  if (/[’‘ʼ]/.test(signe)) return "'"
  if (/\s/.test(signe)) return ' '
  const bas = signe.toLocaleLowerCase('fr')
  return bas.length === signe.length ? bas : signe
}
const plierTexte = (texte) => Array.from({ length: texte.length }, (_, i) => plier(texte[i])).join('')

/**
 * Les occurrences d'un texte, dans l'ordre du document.
 * @param {import('prosemirror-model').Node} doc
 * @param {string} terme
 * @returns {Array<{ de: number, a: number, coupee: boolean }>}  `coupee` : elle enjambe un texte proposé à la suppression
 */
export function occurrences(doc, terme) {
  const cherche = plierTexte(String(terme ?? '').normalize('NFC'))
  if (!cherche) return []
  const trouvees = []
  doc.descendants((bloc, debut) => {
    if (supprime(bloc)) return false
    if (!bloc.isTextblock) return true
    let texte = ''
    const positions = []
    bloc.forEach((enfant, decalage) => {
      if (supprime(enfant)) return
      const contenu = enfant.isText ? enfant.text : ELEMENT
      for (let i = 0; i < contenu.length; i++) positions.push(debut + 1 + decalage + i)
      texte += enfant.isText ? plierTexte(contenu) : ELEMENT
    })
    for (let i = texte.indexOf(cherche); i >= 0; i = texte.indexOf(cherche, i + cherche.length)) {
      const de = positions[i]
      const a = positions[i + cherche.length - 1] + 1
      trouvees.push({ de, a, coupee: a - de !== cherche.length })
    }
    return false
  })
  return trouvees
}

const disponible = () => typeof CSS !== 'undefined' && CSS.highlights && typeof Highlight !== 'undefined'
const effacer = () => {
  if (!disponible()) return
  CSS.highlights.delete(NOM)
  CSS.highlights.delete(NOM_COURANTE)
}

function plage(vue, { de, a }) {
  const debut = vue.domAtPos(de, 1)
  const fin = vue.domAtPos(a, -1)
  const p = new Range()
  p.setStart(debut.node, debut.offset)
  p.setEnd(fin.node, fin.offset)
  return p
}

/**
 * Options :
 *  - `refuse(tr)` : cette transaction serait-elle refusée ? (elle toucherait une correction en attente) ;
 *  - `propose()` : la frappe devient-elle une correction proposée ? La synchronisation compare alors le texte lettre à
 *    lettre après chaque transaction : « Jeanne » remplacé d'un coup par « Marthe » se lirait « JeMannrthe », en deux
 *    corrections. Le mot est donc d'abord barré, puis le nouveau ajouté : une correction par mot.
 */
export const extensionRecherche = createExtension(({ options }) => {
  const refuse = options?.refuse ?? (() => false)
  const propose = options?.propose ?? (() => false)
  let vue = null
  let terme = ''
  let liste = []
  let rang = -1
  let rappel = () => {}
  let attente = null

  const signaler = () => rappel({ nombre: liste.length, rang })
  const montrer = () => {
    effacer()
    if (!disponible() || !vue || !liste.length) return
    try {
      const autres = liste.filter((_, i) => i !== rang)
      CSS.highlights.set(NOM, new Highlight(...autres.map((o) => plage(vue, o))))
      if (liste[rang]) CSS.highlights.set(NOM_COURANTE, new Highlight(plage(vue, liste[rang])))
    } catch {
      // Une position qui n'est plus affichée (changement en cours) : la recherche se refait au repos.
      effacer()
    }
  }
  const amener = () => {
    if (!vue || !liste[rang]) return
    const { node } = vue.domAtPos(liste[rang].de, 1)
    const element = node.nodeType === 1 ? node : node.parentElement
    element?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
  /** Refait la recherche ; la courante devient la première à partir de `depuis`, sinon la première du texte. */
  const refaire = (depuis) => {
    clearTimeout(attente)
    liste = vue ? occurrences(vue.state.doc, terme) : []
    const suivante = liste.findIndex((o) => o.de >= depuis)
    rang = liste.length ? Math.max(0, suivante) : -1
    montrer()
    signaler()
  }
  const remplacement = (tr, o, texte) => tr.insertText(texte, o.de, o.a)
  /**
   * De quoi envoyer plusieurs transactions qui s'annulent d'un seul geste : chacune se dit la suite de la première,
   * comme celles qu'un plugin ajoute (`appendedTransaction` : l'historique de ProseMirror n'ouvre pas de groupe).
   */
  const lot = () => {
    let premiere = null
    return (tr) => {
      if (premiere) tr.setMeta('appendedTransaction', premiere)
      else premiere = tr
      vue.dispatch(tr)
    }
  }
  /** Remplace une occurrence ; rend la fin du remplacement. */
  const remplacerUne = (o, texte, envoyer = lot()) => {
    if (!propose()) {
      envoyer(remplacement(vue.state.tr, o, texte))
      return o.de + texte.length
    }
    // Le nouveau texte garde la mise en forme du début de l'ancien.
    const marques = vue.state.doc.nodeAt(o.de).marks.filter((m) => !ATTRIBUTION.test(m.type.name))
    envoyer(vue.state.tr.delete(o.de, o.a).setMeta(CLE, { place: o.a }))
    const { place } = CLE.getState(vue.state)
    const ajout = vue.state.tr.setMeta(CLE, { place: null })
    envoyer(texte ? ajout.insert(place, vue.state.schema.text(texte, marques)) : ajout)
    return place + texte.length
  }
  const permis = (o, texte) => !o.coupee && !refuse(remplacement(vue.state.tr, o, texte))

  return {
    key: 'recherche',
    prosemirrorPlugins: [
      new Plugin({
        key: CLE,
        state: {
          init: () => ({ place: null }),
          apply: (tr, avant) => {
            const { place } = tr.getMeta(CLE) ?? avant
            return place === null ? { place } : { place: tr.mapping.map(place, 1) }
          },
        },
        view: (v) => {
          vue = v
          return {
            update: (_, avant) => {
              if (!terme || avant.doc.eq(v.state.doc)) return
              clearTimeout(attente)
              attente = setTimeout(() => refaire(liste[rang]?.de ?? 0), AU_REPOS)
            },
            destroy: () => {
              clearTimeout(attente)
              if (vue === v) vue = null
              effacer()
            },
          }
        },
      }),
    ],
    /** `rappel({ nombre, rang })` à chaque changement des occurrences (`rang` : -1 sans occurrence). */
    surEtat: (r) => {
      rappel = r ?? (() => {})
    },
    /** Le texte sélectionné, s'il tient dans un seul bloc : le point de départ d'une recherche. */
    selection: () => {
      const s = vue?.state.selection
      return s && !s.empty && s.$from.sameParent(s.$to) ? vue.state.doc.textBetween(s.from, s.to) : ''
    },
    chercher: (texte) => {
      terme = texte
      refaire(vue?.state.selection.from ?? 0)
      amener()
    },
    /** L'occurrence suivante (1) ou précédente (-1), en boucle. */
    aller: (pas) => {
      if (!liste.length) return
      rang = (rang + pas + liste.length) % liste.length
      montrer()
      signaler()
      amener()
    },
    /** Remplace l'occurrence courante et passe à la suivante ; faux si elle touche une correction en attente. */
    remplacer: (texte) => {
      if (!vue?.editable) return false
      refaire(liste[rang]?.de ?? 0)
      const o = liste[rang]
      if (!o) return false
      const fait = permis(o, texte)
      refaire(fait ? remplacerUne(o, texte) : o.a)
      amener()
      return fait
    },
    /** Remplace tout ; ce qui touche une correction en attente est laissé. */
    toutRemplacer: (texte) => {
      if (!vue?.editable) return { remplacees: 0, laissees: 0 }
      refaire(0)
      const permises = liste.filter((o) => permis(o, texte))
      const laissees = liste.length - permises.length
      // De la fin au début, une à la fois : les positions qui restent à traiter ne bougent pas, et la synchronisation
      // ne fond pas deux occurrences d'un même paragraphe en un seul changement.
      // Un seul Annuler pour le tout ; sauf en proposant, où l'annulation d'une suppression réinsère le mot à côté de
      // celui qui est barré : défaites ensemble dans un paragraphe, elles mêleraient le texte. Là, un Annuler par mot.
      const ensemble = propose() ? undefined : lot()
      for (const o of permises.reverse()) remplacerUne(o, texte, ensemble)
      refaire(0)
      return { remplacees: permises.length, laissees }
    },
    /** Ferme la recherche ; l'occurrence courante devient la sélection, et le texte reprend la main. */
    fermer: () => {
      const o = liste[rang]
      clearTimeout(attente)
      terme = ''
      liste = []
      rang = -1
      effacer()
      if (!vue?.editable) return
      if (o && o.a <= vue.state.doc.content.size)
        vue.dispatch(vue.state.tr.setSelection(TextSelection.create(vue.state.doc, o.de, o.a)))
      vue.focus()
    },
  }
})
