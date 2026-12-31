// Le suivi des auteurs des suggestions (adaptateurs/blocknote/suggestions.js) :
// quand y/hub ne répond pas, un nouvel essai, un seul, sans attendre le
// prochain changement (audit du 10/11/2026).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BlockNoteEditor } from '@blocknote/core'
import { YAttributionMarksExtension } from '@blocknote/core/y'
import { suivreAuteurs, listeDesSuggestions, retrouverSuggestion } from '../../adaptateurs/blocknote/suggestions.js'
import { schemaLivre } from '../../adaptateurs/blocknote/schema.js'

const attendre = (ms) => new Promise((r) => setTimeout(r, ms))

test('y/hub muet : un seul nouvel essai, puis on attend le prochain changement', async () => {
  let demandes = 0
  const ecouteurs = new Set()
  const contexte = {
    suggestions: {
      fragment: null,
      auteurs: async () => (demandes++, null),
      doc: { on: (_, f) => ecouteurs.add(f), off: (_, f) => ecouteurs.delete(f) },
    },
  }
  const arreter = suivreAuteurs(contexte, () => assert.fail('rien à transmettre sans auteurs'), 5)
  await attendre(80)
  assert.equal(demandes, 2, 'la demande du départ, puis un seul nouvel essai')
  for (const f of ecouteurs) f(null, 'quelqu’un')
  await attendre(80)
  assert.equal(demandes, 4, 'un changement relance une demande, et son nouvel essai')
  arreter()
  assert.equal(ecouteurs.size, 0)
})

// --- La liste des suggestions, sur un vrai éditeur BlockNote sans réseau ------

const AJOUT = 'y-attributed-insert'
const SUPPRESSION = 'y-attributed-delete'

/** Un éditeur d'un paragraphe, dont des morceaux portent les marques que pose
 * l'afficheur de Yjs : `[marque, début, fin, auteur]`, positions dans le texte. */
function monter(texte, marques) {
  const editeur = BlockNoteEditor.create({ schema: schemaLivre, extensions: [YAttributionMarksExtension()] })
  editeur.replaceBlocks(editeur.document, [{ type: 'paragraph', content: texte }])
  editeur.transact((tr) => {
    // Le texte du paragraphe commence à la position 3 (groupe, conteneur, paragraphe).
    for (const [marque, de, a, auteur] of marques)
      tr.addMark(3 + de, 3 + a, editeur.pmSchema.marks[marque].create({ userIds: auteur ? [auteur] : null }))
  })
  return editeur
}

test('liste des suggestions : un ajout', () => {
  const [s, ...autres] = listeDesSuggestions(monter('Un chat noir', [[AJOUT, 3, 7, 'a']]))
  assert.equal(autres.length, 0)
  assert.deepEqual(s, {
    type: 'ajout',
    auteur: 'a',
    avant: '',
    apres: 'chat',
    debut: 6,
    fin: 10,
    plage: { debut: 6, fin: 10 },
  })
})

test('liste des suggestions : une suppression', () => {
  const [s, ...autres] = listeDesSuggestions(monter('Un chat noir', [[SUPPRESSION, 3, 7, 'a']]))
  assert.equal(autres.length, 0)
  assert.deepEqual([s.type, s.auteur, s.avant, s.apres], ['suppression', 'a', 'chat', ''])
})

test('liste des suggestions : une suppression et un ajout du même auteur qui se touchent font un remplacement', () => {
  const [s, ...autres] = listeDesSuggestions(
    monter('Un chatchien noir', [
      [SUPPRESSION, 3, 7, 'a'],
      [AJOUT, 7, 12, 'a'],
    ]),
  )
  assert.equal(autres.length, 0)
  assert.deepEqual([s.type, s.auteur, s.avant, s.apres], ['remplacement', 'a', 'chat', 'chien'])
  assert.deepEqual(s.plage, { debut: s.debut, fin: s.fin })
})

test('liste des suggestions : deux auteurs qui se touchent font une ligne, qui dit les deux (31/12/2026)', () => {
  const [s, ...autres] = listeDesSuggestions(
    monter('Un chatchien noir', [
      [SUPPRESSION, 3, 7, 'a'],
      [AJOUT, 7, 12, 'b'],
    ]),
  )
  assert.equal(autres.length, 0)
  assert.equal(s.type, 'ensemble')
  assert.deepEqual(
    s.parties.map((x) => [x.type, x.auteur, x.avant, x.apres]),
    [
      ['suppression', 'a', 'chat', ''],
      ['ajout', 'b', '', 'chien'],
    ],
  )
  assert.deepEqual(s.plage, { debut: s.parties[0].debut, fin: s.parties[1].fin })
  // Un signe de texte sûr entre les deux : deux lignes.
  const separees = monter('Un chat chien noir', [
    [SUPPRESSION, 3, 7, 'a'],
    [AJOUT, 8, 13, 'b'],
  ])
  assert.deepEqual(
    listeDesSuggestions(separees).map((x) => x.type),
    ['suppression', 'ajout'],
  )
})

test('liste des suggestions : des paragraphes neufs à la suite font une ligne, un vide entre eux compris ; pas après un paragraphe en place', () => {
  const lister = (neufs, contenuSeul = []) => {
    const editeur = BlockNoteEditor.create({ schema: schemaLivre, extensions: [YAttributionMarksExtension()] })
    editeur.replaceBlocks(
      editeur.document,
      ['Un.', '', 'Deux.', 'Trois.'].map((content) => ({ type: 'paragraph', content })),
    )
    editeur.transact((tr) => {
      const marque = () => editeur.pmSchema.marks[AJOUT].create({ userIds: ['a'] })
      const blocs = []
      tr.doc.firstChild.forEach((n, pos, i) => neufs.includes(i) && blocs.push([pos + 1, n]))
      for (const [pos, n] of blocs) {
        tr.addNodeMark(contenuSeul.includes(n.textContent) ? pos + 1 : pos, marque())
        if (n.textContent) tr.addMark(pos + 2, pos + 2 + n.textContent.length, marque())
      }
    })
    return listeDesSuggestions(editeur).map((s) => s.parties?.map((x) => x.apres) ?? s.apres)
  }
  assert.deepEqual(lister([0, 1, 2]), [['Un.', 'Deux.']])
  assert.deepEqual(lister([2, 3], ['Deux.']), ['Deux.', 'Trois.'], 'un bloc en place, au contenu proposé, sépare')
  assert.deepEqual(lister([0, 2, 3]), ['Un.', ['Deux.', 'Trois.']], 'le paragraphe vide est en place')
})

test('liste des suggestions : un paragraphe coupé fait une ligne, en deux plages ; pas si la suppression n’est pas à la fin (31/12/2026)', () => {
  const lister = (de, a, neufs = [1]) => {
    const editeur = BlockNoteEditor.create({ schema: schemaLivre, extensions: [YAttributionMarksExtension()] })
    editeur.replaceBlocks(
      editeur.document,
      ['Il pleut et vente.', ' et vente.', 'Fin.'].map((content) => ({ type: 'paragraph', content })),
    )
    editeur.transact((tr) => {
      const marque = (nom) => editeur.pmSchema.marks[nom].create({ userIds: ['a'] })
      tr.addMark(3 + de, 3 + a, marque(SUPPRESSION))
      const blocs = []
      tr.doc.firstChild.forEach((n, pos, i) => neufs.includes(i) && blocs.push([pos + 1, n]))
      for (const [pos, n] of blocs) {
        tr.addNodeMark(pos, marque(AJOUT))
        tr.addMark(pos + 2, pos + 2 + n.textContent.length, marque(AJOUT))
      }
    })
    return listeDesSuggestions(editeur)
  }
  const [s, ...autres] = lister(8, 18)
  assert.equal(autres.length, 0)
  assert.deepEqual([s.type, s.avant.trim(), s.apres.trim()], ['ensemble', 'et vente.', 'et vente.'])
  assert.deepEqual(s.plages, [s.parties[0].plage, s.parties[1].plage])
  assert.equal(lister(8, 18, [1, 2]).length, 1, 'coupé deux fois')
  assert.equal(lister(8, 18, [2]).length, 2, 'un paragraphe en place entre les deux')
  assert.equal(lister(3, 8).length, 2, 'une suppression au milieu')
})

test('liste des suggestions : deux ajouts d’un même auteur qui se touchent font une ligne ; sans auteur connu, auteur null', () => {
  const liste = listeDesSuggestions(
    monter('Un chatchien noir', [
      [AJOUT, 3, 7, null],
      [AJOUT, 7, 12, null],
    ]),
  )
  assert.equal(liste.length, 1)
  assert.deepEqual([liste[0].auteur, liste[0].apres], [null, 'chatchien'])
  assert.deepEqual(listeDesSuggestions(monter('Aucune suggestion', [])), [])
})

test('y/hub qui échoue (rejet) : même unique nouvel essai que pour une réponse nulle', async () => {
  let demandes = 0
  const contexte = {
    suggestions: {
      fragment: null,
      auteurs: async () => {
        demandes++
        throw new Error('y/hub : 500')
      },
      doc: { on: () => {}, off: () => {} },
    },
  }
  const arreter = suivreAuteurs(contexte, () => assert.fail('rien à transmettre sans auteurs'), 5)
  await attendre(80)
  assert.equal(demandes, 2, 'la demande du départ, puis un seul nouvel essai')
  arreter()
})

// 04/12/2026 : refuser à l'unité la suppression d'un bloc entier l'applique (défaut amont, veille) ;
// elle n'a donc pas de carte, et la liste dit combien elle en écarte.
test('liste des suggestions : la suppression d’un paragraphe entier n’est pas listée ; son ajout, si', () => {
  const entier = (marque) => {
    const editeur = monter('Un chat noir', [[marque, 0, 12, 'a']])
    // Le bloc lui-même est proposé : son conteneur (position 1) porte la marque.
    editeur.transact((tr) => tr.addNodeMark(1, editeur.pmSchema.marks[marque].create({ userIds: ['a'] })))
    return listeDesSuggestions(editeur)
  }
  const supprime = entier(SUPPRESSION)
  assert.equal(supprime.length, 0)
  assert.equal(supprime.horsListe, 1)
  const ajoute = entier(AJOUT)
  assert.deepEqual(
    ajoute.map((s) => [s.type, s.apres]),
    [['ajout', 'Un chat noir']],
  )
  assert.equal(ajoute.horsListe, 0)
  // Tout le texte d'un paragraphe supprimé, sans le bloc : une carte, comme avant.
  const texteSeul = listeDesSuggestions(monter('Un chat noir', [[SUPPRESSION, 0, 12, 'a']]))
  assert.deepEqual([texteSeul.length, texteSeul.horsListe], [1, 0])
})

test('liste des suggestions : un bloc sans texte ajouté a sa ligne ; supprimé, il n’est pas listé', () => {
  const avec = (marque, auteur = 'a') => {
    const editeur = BlockNoteEditor.create({ schema: schemaLivre, extensions: [YAttributionMarksExtension()] })
    editeur.replaceBlocks(editeur.document, [{ type: 'paragraph', content: 'Avant' }, { type: 'divider' }])
    let conteneur = null
    editeur.prosemirrorState.doc.descendants((n, pos) => {
      if (n.type.name === 'divider') conteneur = pos - 1
    })
    const userIds = auteur ? [auteur] : null
    editeur.transact((tr) => tr.addNodeMark(conteneur, editeur.pmSchema.marks[marque].create({ userIds })))
    return {
      liste: listeDesSuggestions(editeur),
      conteneur,
      taille: editeur.prosemirrorState.doc.nodeAt(conteneur).nodeSize,
    }
  }
  const { liste, conteneur, taille } = avec(AJOUT)
  assert.equal(liste.length, 1)
  assert.deepEqual(
    [liste[0].type, liste[0].objet, liste[0].auteur, liste[0].plage],
    ['ajout', 'divider', 'a', { debut: conteneur, fin: conteneur + taille }],
  )
  const supprime = avec(SUPPRESSION).liste
  assert.deepEqual([supprime.length, supprime.horsListe], [0, 1])
  // Sans auteur sur la marque ni table des auteurs : la ligne reste, auteur inconnu.
  const anonyme = avec(AJOUT, null).liste
  assert.deepEqual([anonyme.length, anonyme[0].auteur], [1, null])
})

// --- Les mises en forme proposées (17/12/2026) --------------------------------

/** Un paragraphe dont un morceau porte une mise en forme proposée : `format`, la table de l'afficheur de Yjs
 * (nom du format → auteurs), `userIds` les auteurs de la marque. */
function monterForme(texte, de, a, format, userIds = null) {
  const editeur = BlockNoteEditor.create({ schema: schemaLivre, extensions: [YAttributionMarksExtension()] })
  editeur.replaceBlocks(editeur.document, [{ type: 'paragraph', content: texte }])
  editeur.transact((tr) =>
    tr.addMark(3 + de, 3 + a, editeur.pmSchema.marks['y-attributed-format'].create({ userIds, format })),
  )
  return editeur
}

test('liste des suggestions : une mise en forme proposée fait une ligne, avec ses formats', () => {
  const [s, ...autres] = listeDesSuggestions(monterForme('Un chat noir', 3, 7, { bold: ['a'], italic: ['a'] }, ['a']))
  assert.equal(autres.length, 0)
  assert.deepEqual(s, {
    type: 'format',
    auteur: 'a',
    formats: ['bold', 'italic'],
    avant: 'chat',
    apres: 'chat',
    debut: 6,
    fin: 10,
    plage: { debut: 6, fin: 10 },
  })
})

test('liste des suggestions : un lien posé sans auteur connu (document de Sylvain, 17/12/2026)', () => {
  const [s] = listeDesSuggestions(monterForme('Voir https://exemple.fr/ ici', 5, 24, { link: [] }, []))
  assert.deepEqual([s.type, s.auteur, s.formats, s.avant], ['format', null, ['link'], 'https://exemple.fr/'])
})

test('liste des suggestions : la mise en forme fantôme d’un commentaire supprimé n’est pas listée', () => {
  assert.deepEqual(listeDesSuggestions(monterForme('Un chat noir', 3, 7, { 'comment--abc': ['a'] }, ['a'])), [])
})

test('liste des suggestions : un texte ajouté et mis en forme ne fait qu’une ligne, l’ajout', () => {
  const editeur = monter('Un chat noir', [[AJOUT, 3, 7, 'a']])
  editeur.transact((tr) =>
    tr.addMark(
      6,
      10,
      editeur.pmSchema.marks['y-attributed-format'].create({ userIds: ['a'], format: { bold: ['a'] } }),
    ),
  )
  const liste = listeDesSuggestions(editeur)
  assert.deepEqual(
    liste.map((s) => s.type),
    ['ajout'],
  )
})

test('auteurs : une réponse partie avant une autre et arrivée après elle est écartée (audit complet du 27/12/2026)', async () => {
  const reponses = []
  const ecouteurs = new Set()
  const contexte = {
    suggestions: {
      auteurs: () => new Promise((r) => reponses.push(r)),
      doc: { on: (_, f) => ecouteurs.add(f), off: (_, f) => ecouteurs.delete(f) },
    },
  }
  const recues = []
  const arreter = suivreAuteurs(contexte, (a) => recues.push(a), 5)
  await attendre(30)
  for (const f of ecouteurs) f(null, 'quelqu’un')
  await attendre(40)
  assert.equal(reponses.length, 2)
  reponses[1]('récente')
  await attendre(5)
  reponses[0]('ancienne')
  await attendre(5)
  assert.deepEqual(recues, ['récente'])
  arreter()
})

test('un geste sur une carte vise la même suggestion, jamais sa voisine (audit complet du 27/12/2026)', () => {
  const s = (auteur, apres, debut, type = 'ajout') => ({
    type,
    auteur,
    avant: '',
    apres,
    debut,
    fin: debut + apres.length,
  })
  const chat = s('a', 'chat', 10)
  const dort = s('b', 'dort', 20)
  assert.equal(retrouverSuggestion([chat, dort], chat, 0), chat)
  // « chat » vient d'être arbitrée par une autre personne : au même rang, « dort » n'est pas elle.
  assert.equal(retrouverSuggestion([dort], chat, 0), null)
  assert.equal(retrouverSuggestion([s('a', 'dort', 20)], chat, 0), null, 'même auteur, mais ailleurs')
  // Elle a grandi sous la frappe : même rang, même auteur, même endroit.
  const chaton = s('a', 'chaton', 10)
  assert.equal(retrouverSuggestion([chaton, dort], chat, 0), chaton)
  // Plusieurs identiques : la plus proche.
  const loin = s('a', 'chat', 90)
  assert.equal(retrouverSuggestion([loin, s('a', 'chat', 12)], chat, 0).debut, 12)
})
