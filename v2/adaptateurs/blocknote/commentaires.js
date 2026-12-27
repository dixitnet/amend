// Adaptateur BlockNote (couche 2) : le magasin des fils de commentaires, sur
// le modèle de Docs (`DocsThreadStore`, dérivé de `ThreadStore`) : les fils
// vivent sur notre serveur, BlockNote les affiche. Le service (les appels à
// nos routes) est fourni par l'application ; qui peut faire quoi vient du
// domaine, et le serveur le vérifie de nouveau.
//
// L'ancre d'un fil (la marque `comment` dans le texte) : qui peut écrire la
// pose dans son navigateur, comme dans Docs ; pour le correcteur, qui ne le
// peut pas, on envoie au serveur le passage en coordonnées du texte principal
// (bloc, décalage sans les insertions suggérées, passage cité), et il la pose.
import { ThreadStore, ThreadStoreAuth } from '@blocknote/core/comments'
import { peutCommenter, typographier } from '../../domaine/index.js'

const SUGGERE = 'y-attributed-insert'

/** Un point de la sélection, en coordonnées du texte principal. Dans un tableau, le paragraphe de la
 * cellule, adressé comme le fait le serveur (`tableau/ligne.colonne`, `.n` à partir du deuxième
 * paragraphe de la cellule ; `idDeCellule`, serveur.js) : compter dans le tableau entier donnait une
 * ancre fausse, et le commentaire d'un correcteur dans une cellule était refusé (audit complet du
 * 29/11/2026, BlockNote A1). */
function point($p) {
  let d = $p.depth
  while (d > 0 && $p.node(d - 1).type.name !== 'blockContainer') d--
  if (d === 0) return null
  let blocId = $p.node(d - 1).attrs.id
  if ($p.node(d).type.name === 'table') {
    // Tableau, ligne, cellule, paragraphe : le point doit être dans le paragraphe d'une cellule.
    if ($p.depth < d + 3) return null
    const [ligne, colonne, rang] = [$p.index(d), $p.index(d + 1), $p.index(d + 2)]
    blocId = `${blocId}/${ligne + 1}.${colonne + 1}${rang ? `.${rang + 1}` : ''}`
    d += 3
  }
  const contenu = $p.node(d)
  const jusqua = $p.pos - $p.start(d)
  let decalage = 0
  contenu.forEach((enfant, debut) => {
    if (debut >= jusqua || enfant.marks.some((m) => m.type.name === SUGGERE)) return
    decalage += enfant.isText ? Math.min(enfant.nodeSize, jusqua - debut) : 1
  })
  return { blocId, decalage }
}

/** La sélection de l'éditeur, en ancre pour le serveur ; `null` si impossible. */
function ancreDeLaSelection(editeur) {
  return editeur.transact((tr) => {
    const { $from, $to, from, to } = tr.selection
    const debut = point($from)
    const fin = point($to)
    if (!debut || !fin) return null
    let citation = ''
    tr.doc.nodesBetween(from, to, (n, pos) => {
      if (n.isText && !n.marks.some((m) => m.type.name === SUGGERE))
        citation += n.text.slice(Math.max(0, from - pos), to - pos)
      else if (n.type.name === 'blockContainer' && citation) citation += '\n'
    })
    return { debut, fin, citation }
  })
}

/** Les fils ancrés dans un document ProseMirror : ceux dont une marque de commentaire y reste. */
export function filsAncres(doc) {
  const ancres = new Set()
  doc.descendants((n) => {
    for (const m of n.marks) if (m.type.name === 'comment') ancres.add(m.attrs.threadId)
  })
  return ancres
}

/** Les droits sur les fils, dits par le domaine. */
class AutorisationsFils extends ThreadStoreAuth {
  constructor(caps, idPersonne) {
    super()
    this.idPersonne = idPersonne
    this.peut = (action, objet) => peutCommenter(caps, idPersonne, action, objet)
  }
  canCreateThread = () => this.peut('creer')
  canAddComment = () => this.peut('repondre')
  canUpdateComment = (c) => this.peut('modifier', { auteur: c.userId })
  canDeleteComment = (c) => this.peut('supprimer', { auteur: c.userId })
  // L'auteur du fil, enregistré à sa création (Sylvain, 10/11/2026, Q4).
  canDeleteThread = (f) => this.peut('supprimer', { auteur: f.auteur })
  canResolveThread = (f) => this.peut('resoudre', { auteur: f.auteur })
  // Un fil orphelin n'est rangé dans « Résolus » que par l'affichage : « Rouvrir » n'y ferait rien.
  canUnresolveThread = (f) => !f.orphelin && this.peut('resoudre', { auteur: f.auteur })
  // BlockNote choisit entre ajouter et retirer une réaction d'après ces deux réponses, pour un emoji
  // donné, et montre la pastille « choisie » d'après la seconde : comme `DefaultThreadStoreAuth`, elles
  // disent si la personne a déjà cette réaction (sans emoji : la permission seule). Ignorer l'emoji
  // empêchait de retirer sa réaction et montrait toutes les pastilles choisies (audit complet du
  // 29/11/2026, BlockNote A3).
  canAddReaction = (c, emoji) => this.peut('reagir') && (!emoji || !this.aDejaReagi(c, emoji))
  canDeleteReaction = (c, emoji) => this.peut('reagir') && (!emoji || this.aDejaReagi(c, emoji))
  aDejaReagi = (c, emoji) => (c?.reactions ?? []).some((r) => r.emoji === emoji && r.userIds.includes(this.idPersonne))
}

// Sans `resolvedBy` : BlockNote 0.57 lève une erreur en affichant un fil résolu
// tant que le nom de qui l'a résolu n'est pas chargé (`Thread`, « …but their data
// could not be found »), au lieu d'attendre. Contournement (veille) : la ligne
// « résolu par » ne s'affiche pas ; à retirer quand BlockNote attendra le nom.
/**
 * La typographie du document appliquée au message d'un commentaire, à l'envoi :
 * l'éditeur des commentaires de BlockNote ne prend pas d'extension (pas de
 * règle de frappe), on corrige donc le texte des blocs (domaine, `typographier`).
 * Le contexte (`avant`) suit les morceaux de texte d'un bloc ; il repart à zéro
 * après un autre élément (lien) : acceptable pour des messages courts.
 */
function typographierCorps(blocs, langue) {
  if (!Array.isArray(blocs)) return blocs
  return blocs.map((b) => {
    let avant = ''
    const contenu = Array.isArray(b.content)
      ? b.content.map((x) => {
          if (x?.type !== 'text' || typeof x.text !== 'string') return x
          const text = typographier(x.text, { langue, avant })
          avant = text
          return { ...x, text }
        })
      : b.content
    return { ...b, content: contenu, children: typographierCorps(b.children, langue) }
  })
}

/** Les fils orphelins d'une table, en une chaîne comparable. */
const cleDesOrphelins = (vus) =>
  [...vus.values()]
    .filter((f) => f.orphelin)
    .map((f) => f.id)
    .join(' ')

const enDates = ({ resolvedBy, ...f }) => ({
  ...f,
  createdAt: new Date(f.createdAt),
  updatedAt: new Date(f.updatedAt),
  resolvedUpdatedAt: f.resolvedUpdatedAt ? new Date(f.resolvedUpdatedAt) : undefined,
  comments: f.comments.map((c) => ({
    ...c,
    createdAt: new Date(c.createdAt),
    updatedAt: new Date(c.updatedAt),
    reactions: c.reactions.map((r) => ({ ...r, createdAt: new Date(r.createdAt) })),
  })),
})

/**
 * @param {object} service  les appels à nos routes (application) : `lister()`,
 *   `creer(corps, metadonnees)`, `repondre(fil, corps)`, `modifier(fil, c, corps)`,
 *   `supprimer(fil, c)`, `supprimerFil(fil)`, `resoudre(fil)`, `rouvrir(fil)`,
 *   `reagir(fil, c, emoji)`, `retirerReaction(fil, c, emoji)`, `ancrer(fil, ancre)`,
 *   `abonner(rappel) → arrêter`, et `surEchecAncre(code)`, facultatif : un fil
 *   n'a pas pu être rattaché au texte
 * @param {readonly string[]} caps  les capacités de la personne
 * @param {string} idPersonne
 * @param {boolean} ancreParLeServeur  vrai pour qui ne peut pas écrire le texte (correcteur)
 * @param {string} [langue]  la langue du document (typographie des messages)
 */
export class MagasinFils extends ThreadStore {
  constructor(service, caps, idPersonne, ancreParLeServeur, langue = 'fr') {
    super(new AutorisationsFils(caps, idPersonne))
    this.langue = langue
    this.service = service
    this.fils = new Map()
    // Les fils ancrés dans le texte au dernier relevé, et ceux qu'on connaissait alors : `null` tant que
    // le texte n'a pas été relevé (rien n'est rangé). Voir `rangerOrphelins`.
    this.releve = null
    this.vus = new Map()
    this.rappels = new Set()
    this.arreter = null
    if (ancreParLeServeur)
      // Un fil qu'on n'a pas pu ancrer (sélection hors d'un bloc, passage
      // changé entre-temps) est retiré : pas de fil rattaché à rien.
      this.addThreadToDocument = async ({ threadId, editor }) => {
        try {
          const ancre = ancreDeLaSelection(editor)
          if (!ancre) throw Object.assign(new Error('ancre impossible'), { code: 'ancre-invalide' })
          await service.ancrer(threadId, ancre)
        } catch (err) {
          // Un fil sans ancre qui ne se supprime pas reste invisible dans le texte : au journal.
          await this.apres(service.supprimerFil(threadId)).catch((e) =>
            console.error('fil sans ancre non supprimé :', e?.code ?? e?.message),
          )
          // L'application dit pourquoi (un code, jamais une phrase ici).
          service.surEchecAncre?.(err.code || 'reseau')
          throw err
        }
      }
  }
  async recharger() {
    // Une réponse partie avant une autre et arrivée après elle est plus ancienne : écartée.
    const demande = (this.demandes = (this.demandes ?? 0) + 1)
    const fils = await this.service.lister()
    if (demande < (this.recue ?? 0)) return
    this.recue = demande
    this.fils = new Map(fils.map((f) => [f.id, enDates(f)]))
    this.presenter()
    for (const r of this.rappels) r(this.vus)
  }
  /**
   * Un fil ouvert dont le passage a disparu du texte (un orphelin) est rangé avec les fils résolus,
   * pour l'affichage seulement : son statut ne change pas, et il revient parmi les ouverts si son
   * passage revient (Ctrl+Z, version rétablie). Écart à Docs et à BlockNote, qui le laissent ouvert
   * (Sylvain, 08/12/2026). Un fil créé après le relevé n'est pas un orphelin : son ancre suit.
   * @param {Set<string> | null} ancres  les fils ancrés dans le texte ; `null` : texte pas encore là
   */
  rangerOrphelins(ancres) {
    const avant = this.vus
    this.releve = ancres ? { ancres, connus: new Set(this.fils.keys()) } : null
    this.presenter()
    if (cleDesOrphelins(this.vus) === cleDesOrphelins(avant)) this.vus = avant
    else for (const r of this.rappels) r(this.vus)
  }
  estOrphelin(f) {
    return !f.resolved && !!this.releve && this.releve.connus.has(f.id) && !this.releve.ancres.has(f.id)
  }
  /** Les fils tels que BlockNote les affiche (une même table tant que rien ne change). */
  presenter() {
    this.vus = new Map(
      [...this.fils].map(([id, f]) => [id, this.estOrphelin(f) ? { ...f, resolved: true, orphelin: true } : f]),
    )
  }
  async apres(promesse) {
    const r = await promesse
    await this.recharger()
    return r
  }
  getThread(id) {
    const f = this.vus.get(id)
    if (!f) throw Object.assign(new Error('fil introuvable'), { code: 'fil-introuvable' })
    return f
  }
  getThreads() {
    return this.vus
  }
  subscribe(rappel) {
    this.rappels.add(rappel)
    if (!this.arreter) {
      this.arreter = this.service.abonner(() => this.recharger().catch(() => {}))
      this.recharger().catch(() => {})
    }
    return () => {
      this.rappels.delete(rappel)
      if (!this.rappels.size) {
        this.arreter?.()
        this.arreter = null
      }
    }
  }
  createThread = async ({ initialComment, metadata }) =>
    enDates(await this.apres(this.service.creer(typographierCorps(initialComment.body, this.langue), metadata ?? null)))
  addComment = async ({ comment, threadId }) => {
    const { id } = await this.apres(this.service.repondre(threadId, typographierCorps(comment.body, this.langue)))
    return this.getThread(threadId).comments.find((c) => c.id === id)
  }
  updateComment = ({ comment, threadId, commentId }) =>
    this.apres(this.service.modifier(threadId, commentId, typographierCorps(comment.body, this.langue))).then(() => {})
  deleteComment = ({ threadId, commentId }) => this.apres(this.service.supprimer(threadId, commentId)).then(() => {})
  deleteThread = ({ threadId }) => this.apres(this.service.supprimerFil(threadId)).then(() => {})
  resolveThread = ({ threadId }) => this.apres(this.service.resoudre(threadId)).then(() => {})
  unresolveThread = ({ threadId }) => this.apres(this.service.rouvrir(threadId)).then(() => {})
  addReaction = ({ threadId, commentId, emoji }) =>
    this.apres(this.service.reagir(threadId, commentId, emoji)).then(() => {})
  deleteReaction = ({ threadId, commentId, emoji }) =>
    this.apres(this.service.retirerReaction(threadId, commentId, emoji)).then(() => {})
}
