// Adaptateur BlockNote (couche 2) : les suggestions, avec le montage de
// BlockNote (`suggestionDoc`, un `DiffRenderer` de Yjs entre le texte et les
// suggestions, créé une fois et jamais reconstruit : exemple de BlockNote
// `07-collaboration/12-multi-doc-versioning`). Deux ajouts à nous, parce que
// ni BlockNote ni Docs ne les fournissent :
//  - les auteurs : y/hub les enregistre mais ne les envoie pas en direct ; on
//    les redemande après chaque changement et on les lit à côté, pour le seul
//    panneau. L'afficheur, lui, n'en reçoit pas : reconstruit avec eux, il
//    faisait sortir du panneau les suggestions d'un éditeur dès qu'il tapait en
//    direct (diagnostic du 10/11/2026, docs/v2-tests/tableau-problemes-2026-11-10.md) ;
//  - la liste des suggestions, pour le panneau où l'éditeur accepte ou refuse
//    (disposition C, choix de Sylvain) ; un remplacement y fait une ligne.
import * as Y from '@y/y'
import { resolvedPositionToRelativePosition } from '@y/prosemirror'
import { preparerCorrectifForme } from './correctif-forme.js'

const INSERTION = 'y-attributed-insert'
const SUPPRESSION = 'y-attributed-delete'
/** Une mise en forme proposée sur un texte qui reste (un lien posé sur une adresse, du gras…). */
const FORMAT = 'y-attributed-format'
/** Un attribut proposé (le texte d'une note de bas de page modifié, 12/11/2026). */
const ATTRIBUTS = 'y-attributed-attrs'
/** L'appel de note : un élément en ligne qui porte son texte en attribut. */
const NOTE = 'note'

/** L'afficheur des suggestions : le texte, plus les propositions attribuées. */
export function creerAfficheur(contexte, suggerer) {
  // Les auteurs des suggestions (`options.attributions` de l'afficheur de Yjs) : y/hub ne les envoie pas en
  // direct, la table arrive à part (`suivreAuteurs`) et se pose ensuite (`poserAuteurs`).
  const attributions = Y.createContentMap()
  // Correctif temporaire (mise en forme retirée en voyant les suggestions) : son écoute se pose avant
  // celle de l'afficheur. À retirer avec `correctif-forme.js` quand l'amont sera corrigé.
  const { brancher: brancherCorrectifForme, arreter: arreterCorrectifForme } = preparerCorrectifForme(contexte.doc)
  let r
  try {
    r = Y.createDiffRenderer(contexte.doc, contexte.suggestions.doc, { attributions })
  } catch (e) {
    // Sans afficheur, personne ne retirerait l'écoute du correctif.
    arreterCorrectifForme()
    throw e
  }
  brancherCorrectifForme(r)
  attributionsDe.set(r, { attributions, signes: { inserts: Y.createIdSet(), deletes: Y.createIdSet() } })
  r.suggestionMode = suggerer
  return r
}

/** Les attributions données à chaque afficheur à sa création, et les passages déjà signés. */
const attributionsDe = new WeakMap()

/**
 * Donne à l'afficheur les auteurs des suggestions (la table de y/hub) : BlockNote colore alors chaque
 * correction du texte à la couleur de son auteur (19/11/2026). Les passages déjà affichés sont repris.
 */
export function poserAuteurs(afficheur, table) {
  const etat = attributionsDe.get(afficheur)
  // Une table incomplète ne remplace rien (elle casserait les transactions suivantes de l'afficheur).
  if (!etat || !table?.inserts || !table?.deletes) return
  const { attributions } = etat
  // Pour les changements à venir : l'afficheur relit cette table à chaque transaction.
  attributions.inserts = table.inserts
  attributions.deletes = table.deletes
  // Limite acceptée : un passage signé garde son auteur (y/hub ne change pas l'auteur d'un changement).
  // Pour les passages déjà affichés et pas encore signés : leurs auteurs, puis un nouveau rendu de ces
  // seuls passages (la table revient après chaque changement : un livre de 500 corrections n'est pas
  // redessiné en entier à chaque frappe).
  const aSigner = (affiches, dejaSignes, auteurs) =>
    Y.intersectMaps(auteurs, Y.diffIdSet(Y.createIdSetFromIdMap(affiches), dejaSignes))
  const ajouts = aSigner(afficheur.inserts, etat.signes.inserts, table.inserts)
  const suppressions = aSigner(afficheur.deletes, etat.signes.deletes, table.deletes)
  const touches = Y.mergeIdSets([Y.createIdSetFromIdMap(ajouts), Y.createIdSetFromIdMap(suppressions)])
  if (touches.clients.size === 0) return
  Y.insertIntoIdMap(afficheur.inserts, ajouts)
  Y.insertIntoIdMap(afficheur.deletes, suppressions)
  Y.insertIntoIdSet(etat.signes.inserts, Y.createIdSetFromIdMap(ajouts))
  Y.insertIntoIdSet(etat.signes.deletes, Y.createIdSetFromIdMap(suppressions))
  afficheur.emit('change', [touches, poserAuteurs, false])
}

/**
 * Tient à jour les auteurs des suggestions (la table de y/hub) : une demande
 * au départ, puis après chaque changement des suggestions. `rappel(auteurs)`
 * à chaque table reçue. Rend la fonction qui arrête.
 */
// La première demande part tout de suite (les noms au plus tôt) ; ensuite, le
// délai laisse passer la mise en cache des réponses de y/hub (1 s), qui
// servirait sinon une table d'avant le changement.
export function suivreAuteurs(contexte, rappel, delai = 1500) {
  let minuterie = null
  let arrete = false
  let demandes = 0
  let recue = 0
  async function rafraichir(essai = 0) {
    const demande = ++demandes
    // Un rejet vaut une absence de réponse : même nouvel essai.
    let attributions = null
    try {
      attributions = await contexte.suggestions.auteurs()
    } catch {
      // attributions reste nul
    }
    if (arrete) return
    // y/hub n'a pas répondu : un nouvel essai, plus tard, sans attendre le
    // prochain changement (audit du 10/11/2026).
    if (!attributions) {
      if (essai === 0) minuterie = setTimeout(() => rafraichir(1).catch(() => {}), delai * 4)
      return
    }
    // Une réponse partie avant une autre et arrivée après elle est plus ancienne : écartée.
    if (demande < recue) return
    recue = demande
    rappel(attributions)
  }
  // Seuls les changements des suggestions comptent (d'une autre personne, par
  // y/hub, ou d'ici) ; le texte principal recopié par l'afficheur n'a pas d'origine.
  const surChangement = (maj, origine) => {
    if (origine === null || origine === undefined) return
    clearTimeout(minuterie)
    minuterie = setTimeout(() => rafraichir().catch(() => {}), delai)
  }
  contexte.suggestions.doc.on('update', surChangement)
  minuterie = setTimeout(() => rafraichir().catch(() => {}), 0)
  return () => {
    arrete = true
    clearTimeout(minuterie)
    contexte.suggestions.doc.off('update', surChangement)
  }
}

/**
 * La suggestion `s`, lue dans une liste un peu ancienne, retrouvée dans une liste fraîche : par son contenu
 * (type, auteur, passage), la plus proche de son ancienne position s'il y en a plusieurs ; à défaut, la ligne du
 * même rang, si elle est du même type et du même auteur et touche l'ancienne position (une correction qui
 * grandit sous la frappe). Sinon `null` : elle a été traitée entre-temps, et le geste ne doit pas en viser une
 * autre (audit complet du 27/12/2026).
 */
export function retrouverSuggestion(liste, s, rang) {
  const memes = liste.filter(
    (x) => x.type === s.type && x.auteur === s.auteur && x.avant === s.avant && x.apres === s.apres,
  )
  if (memes.length) return memes.reduce((a, b) => (Math.abs(b.debut - s.debut) < Math.abs(a.debut - s.debut) ? b : a))
  const x = liste[rang]
  return x && x.type === s.type && x.auteur === s.auteur && x.debut <= s.fin && x.fin >= s.debut ? x : null
}

/**
 * Accepte ou refuse une ligne de la liste, par l'extension des suggestions de BlockNote. Un paragraphe coupé se
 * décide en plusieurs plages, de la dernière à la première : les positions des autres restent justes.
 */
export function decider(ext, geste, s) {
  for (const { debut, fin } of [...(s.plages ?? [s.plage])].reverse())
    geste === 'accepter' ? ext.applySuggestion(debut, fin) : ext.revertSuggestion(debut, fin)
}

/** L'auteur d'un morceau proposé, d'après la table de y/hub (`null` : inconnu). */
function auteurDans(auteurs, vue, $pos, type) {
  if (!auteurs || !vue) return null
  try {
    const rp = resolvedPositionToRelativePosition(vue, $pos)
    const id = rp?.item
    if (!id) return null
    const table = type === 'ajout' ? auteurs.inserts : auteurs.deletes
    for (const r of table.slice(id.client, id.clock, 1)) {
      const a = (r.attrs ?? []).find((x) => typeof x?.val === 'string' && x.val)
      if (a) return a.val
    }
  } catch {
    // Une position que la liaison ne sait pas traduire : auteur inconnu.
  }
  return null
}

/** Les auteurs déjà trouvés, par table des auteurs puis par nœud de texte. */
const dejaTrouves = new WeakMap()

/**
 * L'auteur d'un nœud de texte proposé. La recherche dans la table de y/hub
 * coûte cher, et la liste est recalculée à chaque changement de l'éditeur :
 * sur un livre de 500 suggestions, une phrase tapée par un correcteur mettait
 * 14 s à s'afficher chez l'éditrice en relecture (mesure du 11/11/2026,
 * `exploitation/dev/mesurer-relecture.mjs`). Un nœud de texte qui n'a pas
 * changé garde son objet d'un état de l'éditeur au suivant : son auteur n'est
 * cherché qu'une fois, tant que la table des auteurs est la même.
 */
function auteurDuNoeud(auteurs, vue, noeud, position, type) {
  if (!auteurs || !vue) return null
  let parNoeud = dejaTrouves.get(auteurs)
  if (!parNoeud) dejaTrouves.set(auteurs, (parNoeud = new WeakMap()))
  const connu = parNoeud.get(noeud)
  if (connu) return connu
  const auteur = auteurDans(auteurs, vue, position(), type)
  // Un auteur introuvable n'est pas retenu : il sera cherché de nouveau.
  if (auteur) parNoeud.set(noeud, auteur)
  return auteur
}

const PROPOSE = new Set([INSERTION, SUPPRESSION])
const estPropose = (n) => n.marks.some((m) => PROPOSE.has(m.type.name))

/**
 * Rien de sûr entre deux corrections, dont l'une finit en `a` et l'autre commence en `b`. Dans un même texte, elles se
 * touchent. Entre des blocs, tous ceux qui vont de l'une à l'autre, elles comprises, sont proposés eux-mêmes (un
 * paragraphe neuf resté vide n'a pas de ligne) : un bloc en place dont seul le contenu est proposé arrête Yjs.
 */
function rienDeSur(doc, a, b) {
  const [$a, $b] = [doc.resolve(a), doc.resolve(b)]
  if ($a.parent.isTextblock || $b.parent.isTextblock) return b <= a
  if (!$a.sameParent($b)) return false
  for (let i = Math.max(0, $a.index() - 1); i <= $b.index(); i++) if (!estPropose($a.parent.child(i))) return false
  return true
}

/** Le bloc neuf (proposé à l'ajout, avec son contenu) où est `position`, en plage ; `null` : bloc en place. */
function blocNeuf(doc, position) {
  const $p = doc.resolve(position)
  for (let p = 1; p <= $p.depth; p++)
    if ($p.node(p).marks.some((m) => m.type.name === INSERTION)) return { debut: $p.before(p), fin: $p.after(p) }
  return null
}

/**
 * Un paragraphe coupé (Entrée au milieu) : Yjs n'a pas de coupure, il supprime la fin du paragraphe et l'ajoute dans
 * un bloc neuf, juste dessous. Décider les deux en sens contraire perdait ce texte, ou le doublait (31/12/2026) : une
 * fin de paragraphe supprimée et les blocs neufs qui la suivent vont ensemble. Le texte du bloc neuf n'est pas
 * comparé : il a pu être corrigé depuis la coupure.
 */
function coupure(doc, d, s) {
  const $a = doc.resolve(d.plage.fin)
  if (!d.avant || !$a.parent.isTextblock || $a.parentOffset !== $a.parent.content.size || $a.depth < 2) return false
  const $b = doc.resolve(s.plage.debut)
  return !$b.parent.isTextblock && $b.pos >= $a.after($a.depth - 1) && rienDeSurApres(doc, $a, $b)
}
/** Entre la fin du bloc de `$a` et `$b`, seulement des blocs neufs. */
function rienDeSurApres(doc, $a, $b) {
  const $fin = doc.resolve($a.after($a.depth - 1))
  if (!$fin.sameParent($b)) return false
  for (let i = $fin.index(); i <= $b.index(); i++) if (!estPropose($fin.parent.child(i))) return false
  return true
}

/**
 * Yjs accepte et refuse d'un seul geste tout ce que rien de sûr ne sépare : deux ajouts collés de deux personnes,
 * deux paragraphes neufs à la suite. Une seule ligne pour eux, qui montre tout ce qu'une décision emporte (Sylvain,
 * 31/12/2026, « 1b »). Un paragraphe coupé aussi (`coupure`), en plusieurs `plages` : Yjs ne passe pas d'un bloc à
 * l'autre, la décision s'applique à chacune. Le texte modifié d'une note ne s'enchaîne pas : l'appel de note, lui, n'est pas proposé.
 */
function reunir(doc, lignes) {
  const liste = []
  for (const ligne of lignes) {
    // Dans un bloc neuf écrit à plusieurs, c'est le bloc entier qui se décide.
    const s = ligne.type === 'note' ? ligne : { ...ligne, plage: blocNeuf(doc, ligne.debut) ?? ligne.plage }
    const d = liste.at(-1)
    const suivent = d && d.type !== 'note' && s.type !== 'note'
    const coupe = suivent && coupure(doc, d, s)
    if (!suivent || !(coupe || rienDeSur(doc, d.plage.fin, s.plage.debut))) {
      liste.push(s)
      continue
    }
    const parties = [...(d.parties ?? [d]), s]
    const plages = d.plages ?? [d.plage]
    const plage = { debut: d.plage.debut, fin: Math.max(d.plage.fin, s.plage.fin) }
    liste[liste.length - 1] = {
      type: 'ensemble',
      auteur: parties[0].auteur,
      avant: parties.map((x) => x.avant).join('\n'),
      apres: parties.map((x) => x.apres).join('\n'),
      debut: d.debut,
      fin: Math.max(d.fin, s.fin),
      plage,
      plages: coupe ? [...plages, s.plage] : [...plages.slice(0, -1), { debut: plages.at(-1).debut, fin: plage.fin }],
      parties,
    }
  }
  return liste
}

/**
 * Les suggestions du document, dans l'ordre du texte, telles que Yjs les
 * découpe (Sylvain, 09/11/2026 : on garde ce découpage) : les morceaux d'un
 * même auteur qui se touchent, dans un même bloc, font une ligne ; une
 * suppression et un ajout réunis font un remplacement. Yjs garde les lettres
 * communes à l'ancien et au nouveau texte (« beau » → « blanc » : « b » reste,
 * « eau » barré, « lanc » ajouté) : veille.
 * @param {object} editeur
 * @param {object | null} [auteurs] la table des auteurs de y/hub (`suivreAuteurs`)
 * @returns {Array<{ type: 'ajout' | 'suppression' | 'remplacement' | 'note' | 'format' | 'ensemble', auteur: string | null, avant: string, apres: string, note?: boolean, objet?: string, formats?: string[], parties?: object[], debut: number, fin: number, plage: { debut: number, fin: number } }>}
 *   `note` : la ligne est une note de bas de page (ajoutée, supprimée, ou son texte
 *   modifié pour le type `note`), et `avant` / `apres` sont son texte ; `objet` : la
 *   ligne est un bloc sans texte (son type : `image`, `divider`, `pageBreak`…).
 *   Des corrections que rien ne sépare font une seule ligne, de type `ensemble`, avec ses `parties` et les `plages`
 *   où appliquer la décision (`reunir`).
 */
export function listeDesSuggestions(editeur, auteurs = null) {
  const vue = editeur.prosemirrorView
  return editeur.transact((tr) => {
    // Les morceaux : texte marqué, avec son bloc.
    const morceaux = []
    // Les notes dont le texte est proposé : une ligne chacune (« modifie une note »).
    const notesModifiees = []
    // Les blocs sans texte proposés (image, séparateur, saut de page…) : une ligne chacun
    // (14/12/2026 ; sans elle, une image ajoutée en correction n'avait pas de carte).
    const objets = []
    // Les mises en forme proposées, texte par texte : une ligne par passage d'un seul tenant.
    const formes = []
    const formats = new Set([...Object.keys(editeur.schema.styleSchema), 'link'])
    const marqueDe = (x) => x?.marks.find((m) => m.type.name === INSERTION || m.type.name === SUPPRESSION)
    tr.doc.descendants((n, pos) => {
      if (n.isBlock && n.isLeaf) {
        const $p = tr.doc.resolve(pos)
        const m = marqueDe(n) ?? marqueDe($p.parent)
        if (m && $p.depth > 0) {
          const type = m.type.name === INSERTION ? 'ajout' : 'suppression'
          objets.push({
            type,
            objet: n.type.name,
            auteur: m.attrs.userIds?.[0] ?? auteurDuNoeud(auteurs, vue, n, () => $p, type),
            avant: '',
            apres: '',
            debut: pos,
            fin: pos + n.nodeSize,
            plage: { debut: $p.before(), fin: $p.after() },
            // Comme pour un paragraphe : la suppression d'un bloc entier n'est pas listée.
            ...(type === 'suppression' ? { horsListe: true } : {}),
          })
        }
        return
      }
      const estNote = n.type.name === NOTE
      if (!n.isText && !estNote) return
      const insereOuSupprime = n.marks.some((x) => x.type.name === INSERTION || x.type.name === SUPPRESSION)
      // Une note ajoutée ou supprimée porte aussi la marque d'attribut : elle
      // n'est listée qu'une fois, comme ajout ou suppression.
      const attrs = estNote && !insereOuSupprime && n.marks.find((x) => x.type.name === ATTRIBUTS)
      if (attrs) {
        const debut = pos
        notesModifiees.push({
          type: 'note',
          auteur: Object.values(attrs.attrs.changes ?? {})[0]?.userIds?.[0] ?? null,
          avant: '',
          apres: n.attrs.texte ?? '',
          note: true,
          debut,
          fin: pos + n.nodeSize,
          plage: { debut, fin: pos + n.nodeSize },
        })
      }
      const m = n.marks.find((x) => x.type.name === INSERTION || x.type.name === SUPPRESSION)
      // Une mise en forme proposée sur un texte qui reste (17/12/2026 : un lien posé en Corriger sur une adresse
      // déjà écrite n'avait pas de carte, et rien ne permettait de l'accepter ni de la refuser). Sur un texte
      // ajouté ou supprimé, elle suit l'ajout ou la suppression.
      // Seules les mises en forme du schéma comptent : un commentaire supprimé ou résolu laisse une
      // « modification » fantôme sur sa propre clé (`comment--…`, renoncement n° 29), qui n'a rien à arbitrer.
      const f = !m && n.isText && n.marks.find((x) => x.type.name === FORMAT)
      const changes = f ? (f.attrs.format ?? {}) : {}
      const noms = Object.keys(changes).filter((k) => formats.has(k))
      if (noms.length) {
        formes.push({
          auteur: f.attrs.userIds?.[0] ?? noms.flatMap((k) => changes[k] ?? [])[0] ?? null,
          noms: noms.sort(),
          bloc: tr.doc.resolve(pos).start(),
          debut: pos,
          fin: pos + n.nodeSize,
          texte: n.text,
        })
      }
      if (!m) return
      morceaux.push({
        type: m.type.name === INSERTION ? 'ajout' : 'suppression',
        auteur:
          m.attrs.userIds?.[0] ??
          auteurDuNoeud(
            auteurs,
            vue,
            n,
            () => tr.doc.resolve(pos),
            m.type.name === INSERTION ? 'ajout' : 'suppression',
          ),
        bloc: tr.doc.resolve(pos).start(),
        debut: pos,
        fin: pos + n.nodeSize,
      })
    })
    // Les lignes : morceaux qui se touchent, d'un même auteur, dans un même bloc.
    const groupes = []
    for (const m of morceaux) {
      const g = groupes[groupes.length - 1]
      if (g && g.auteur === m.auteur && g.bloc === m.bloc && m.debut === g.fin) g.fin = m.fin
      else groupes.push({ auteur: m.auteur, bloc: m.bloc, debut: m.debut, fin: m.fin })
    }
    // Le texte avant et après chaque proposition.
    const lignes = groupes.map((g) => {
      let avant = ''
      let apres = ''
      const types = new Set()
      // Une ligne faite d'une note seule, ajoutée ou supprimée : son texte, marqué `note`.
      let texteAutre = false
      let note = false
      tr.doc.nodesBetween(g.debut, g.fin, (n, pos) => {
        const estNote = n.type.name === NOTE
        if (!n.isText && !estNote) return
        if (estNote) note = true
        else texteAutre = true
        const t = estNote ? (n.attrs.texte ?? '') : n.text.slice(Math.max(0, g.debut - pos), g.fin - pos)
        const m = n.marks.find((x) => x.type.name === INSERTION || x.type.name === SUPPRESSION)
        if (m?.type.name === INSERTION) ((apres += t), types.add('ajout'))
        else if (m?.type.name === SUPPRESSION) ((avant += t), types.add('suppression'))
        else ((avant += t), (apres += t))
      })
      const type = types.size === 2 ? 'remplacement' : [...types][0]
      // Un paragraphe entier proposé (ajouté ou supprimé) : on accepte ou on
      // refuse le bloc, pas seulement son texte, sans quoi rien ne change
      // (diagnostic du 10/11/2026, « Tout accepter » le faisait déjà).
      const $d = tr.doc.resolve(g.debut)
      // Seulement si le bloc lui-même est proposé (il porte la marque) : un
      // paragraphe existant dont on supprime tout le texte reste au texte.
      const proposee = (n) => n.marks.some((x) => x.type.name === INSERTION || x.type.name === SUPPRESSION)
      const entier =
        g.debut === $d.start() &&
        g.fin === $d.end() &&
        $d.depth > 1 &&
        (proposee($d.parent) || proposee($d.node($d.depth - 1)))
      const plage = entier
        ? { debut: $d.before($d.depth - 1), fin: $d.after($d.depth - 1) }
        : { debut: g.debut, fin: g.fin }
      return {
        type,
        auteur: g.auteur,
        avant,
        apres,
        debut: g.debut,
        fin: g.fin,
        plage,
        ...(note && !texteAutre ? { note: true } : {}),
        // La suppression d'un bloc entier n'est pas listée (04/12/2026) : la refuser à l'unité
        // l'applique (`revertSuggestion` sur la plage du bloc, défaut amont, veille) ; seuls
        // « Tout accepter » et « Tout refuser » la traitent, comme une ligne vide supprimée.
        ...(entier && type === 'suppression' ? { horsListe: true } : {}),
      }
    })
    // Les mises en forme : passages qui se touchent, d'un même auteur, dans un même bloc, des mêmes formats.
    const lignesFormes = []
    for (const x of formes) {
      const g = lignesFormes[lignesFormes.length - 1]
      if (g && g.auteur === x.auteur && g.bloc === x.bloc && x.debut === g.fin && g.formats.join() === x.noms.join()) {
        g.fin = x.fin
        g.avant += x.texte
        g.apres += x.texte
        g.plage.fin = x.fin
      } else
        lignesFormes.push({
          type: 'format',
          auteur: x.auteur,
          formats: x.noms,
          bloc: x.bloc,
          avant: x.texte,
          apres: x.texte,
          debut: x.debut,
          fin: x.fin,
          plage: { debut: x.debut, fin: x.fin },
        })
    }
    const formesListees = lignesFormes.map(({ bloc, ...ligne }) => ligne)
    const toutes = [...lignes, ...notesModifiees, ...objets, ...formesListees].sort((a, b) => a.debut - b.debut)
    const listees = toutes.filter((s) => !s.horsListe)
    const liste = reunir(tr.doc, listees)
    // Le nombre de corrections écartées, pour que l'application le dise (champ non énumérable :
    // la liste reste un tableau de lignes).
    Object.defineProperty(liste, 'horsListe', { value: toutes.length - listees.length })
    return liste
  })
}

/**
 * Le nombre de suggestions, lu dans Yjs sans passer par l'éditeur : hors
 * relecture, l'éditeur montre le texte seul et ne connaît pas les
 * suggestions. Le rendu des différences (l'afficheur) marque le texte proposé
 * (`attribution`) ; un passage marqué d'un seul tenant, dans un même bloc,
 * compte pour une suggestion, comme une ligne de `listeDesSuggestions` (sans
 * les auteurs : deux propositions de deux personnes qui se touchent comptent
 * pour une). Un calcul de tout le document : à faire rarement (Sylvain,
 * 12/11/2026 : à l'ouverture, puis chaque minute ou après 30 s de repos).
 */
export function compterSuggestions(contexte, afficheur) {
  const delta = contexte.suggestions.fragment.toDeltaDeep({ renderer: afficheur }).toJSON()
  let n = 0
  const parcourir = (noeud) => {
    let dansUnPassage = false
    let blocsNeufs = false
    // Le texte d'un bloc finit-il par une suppression proposée ? Les blocs neufs qui suivent vont avec (`coupure`).
    const finSupprimee = (bloc) => {
      const enLigne = bloc?.children?.[0]?.insert?.[0]?.children ?? []
      for (let i = enLigne.length - 1; i >= 0 && enLigne[i].attribution; i--)
        if (enLigne[i].attribution.delete) return true
      return false
    }
    for (const c of noeud?.children ?? []) {
      if (c.type === 'insert' && typeof c.insert === 'string') {
        if (c.attribution && !dansUnPassage) n++
        dansUnPassage = Boolean(c.attribution)
        continue
      }
      if (c.type === 'insert' && Array.isArray(c.insert))
        for (const x of c.insert) {
          if (!x || typeof x !== 'object') continue
          // Une note de bas de page ajoutée, supprimée ou dont le texte est
          // proposé compte comme un passage (12/11/2026).
          if (x.name === 'note') {
            if (c.attribution || x.attrs?.texte?.attribution) {
              if (!dansUnPassage) n++
              dansUnPassage = true
            } else dansUnPassage = false
            continue
          }
          dansUnPassage = false
          const avant = n
          parcourir(x)
          // Des blocs proposés à la suite : un seul passage, comme une ligne de la liste (`reunir`).
          if (!c.attribution?.insert) blocsNeufs = finSupprimee(x)
          else if (n > avant) {
            n = blocsNeufs ? avant : avant + 1
            blocsNeufs = true
          }
        }
      else dansUnPassage = false
    }
  }
  parcourir(delta)
  return n
}

/**
 * Des corrections attendent-elles d'être arbitrées ? L'afficheur compte aussi ce qui a été ajouté
 * puis supprimé du seul côté des suggestions : une correction que son auteur a effacée, ou une
 * frappe replacée par l'ancien correctif de y-prosemirror#245 (retiré le 04/12/2026 ; les
 * documents écrits avec lui gardent ces traces mortes). Il n'y a là plus rien à accepter ni à
 * refuser. Une suppression suggérée d'un passage du texte, elle, n'est pas un ajout : elle
 * reste à arbitrer.
 */
export function correctionsEnAttente(contexte, afficheur) {
  if (afficheur.attributed.isEmpty()) return false
  const supprimes = Y.createDeleteSetFromStructStore(contexte.suggestions.doc.store)
  const mortes = Y.intersectSets(Y.createIdSetFromIdMap(afficheur.inserts), supprimes)
  return !Y.diffIdSet(afficheur.attributed, mortes).isEmpty()
}
