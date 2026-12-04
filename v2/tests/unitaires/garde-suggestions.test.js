// Le garde-fou du mode Éditer (extensions/garde-suggestions), réduit le
// 24/11/2026 aux gestes qui abîment une correction : son contenu effacé ou
// remplacé, son déplacement (coupure, fusion, type de bloc), un ajout qui
// n'est pas de la frappe à son contact (essai : docs/v2-tests/essai-garde-fou-2026-11-24.md).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Schema } from 'prosemirror-model'
import { EditorState } from 'prosemirror-state'
import {
  zonesDuBloc,
  recouvreUneCorrection,
  auContactDUneCorrection,
  changeUneSuggestion,
  dansUnBlocSupprime,
  creeUnBlocContreUnAjout,
} from '../../extensions/garde-suggestions/index.js'

const schema = new Schema({
  nodes: {
    doc: { content: 'block+' },
    paragraph: { group: 'block', content: 'text*' },
    heading: { group: 'block', content: 'text*' },
    text: {},
  },
  marks: {
    'y-attributed-insert': {},
    'y-attributed-delete': {},
    'y-attributed-format': {},
    comment: {},
    bold: {},
  },
})
const ins = schema.marks['y-attributed-insert'].create()
const del = schema.marks['y-attributed-delete'].create()
/** Un paragraphe fait de morceaux : texte simple, ou [texte, marque]. */
const p = (...morceaux) =>
  schema.node(
    'paragraph',
    null,
    morceaux.map((m) => (typeof m === 'string' ? schema.text(m) : schema.text(m[0], [m[1]]))),
  )

// « Il faisait donc nuit noire. » : « donc » suggéré (positions 11 à 15 du bloc).
const bloc = p('Il faisait ', ['donc', ins], ' nuit noire.')

const fmt = schema.marks['y-attributed-format'].create()
const etat = (doc) => EditorState.create({ doc })
// Positions du document = positions du bloc + 1 : « donc » occupe 12 à 16.
const libre = p('Libre ici.')
const doc = schema.node('doc', null, [p('Avant.'), bloc, libre])
const D = p('Avant.').nodeSize // décalage du bloc corrigé dans ce document
const s = etat(doc)

test('zone : la correction seule, sans marge ; deux corrections voisines font une plage', () => {
  assert.deepEqual(zonesDuBloc(bloc), [[11, 15]])
  assert.deepEqual(zonesDuBloc(p('Rien ici.')), [])
  assert.deepEqual(zonesDuBloc(p('Un ', ['deux', ins], ['trois', del], ' quatre cinq')), [[3, 12]])
  assert.deepEqual(zonesDuBloc(p('Il faisait nuit ', ['noire', del], ' sur la ville.')), [[16, 21]])
})

test('zone : une « modification de mise en forme » n’est pas une correction (commentaire supprimé ou résolu)', () => {
  const marque = p('Il faisait ', ['nuit', fmt], ' noire.')
  assert.deepEqual(zonesDuBloc(marque), [])
  const e = etat(schema.node('doc', null, [marque]))
  assert.equal(changeUneSuggestion(e.tr.delete(13, 15)), false, 'effacer dans le mot')
  assert.equal(changeUneSuggestion(e.tr.delete(10, 12)), false, 'effacer juste avant')
  assert.equal(changeUneSuggestion(e.tr.split(8)), false, 'couper le paragraphe avant')
})

test('recouvrement et contact : le contenu de la correction ; pour un ajout, de son début à sa fin', () => {
  assert.equal(recouvreUneCorrection(doc, D + 13, D + 14), true, 'dans la correction')
  assert.equal(recouvreUneCorrection(doc, D + 5, D + 13), true, 'entre par la gauche')
  assert.equal(recouvreUneCorrection(doc, D + 11, D + 12), false, 'le signe juste avant')
  assert.equal(recouvreUneCorrection(doc, D + 16, D + 17), false, 'le signe juste après')
  for (const pos of [12, 14, 16]) assert.equal(auContactDUneCorrection(doc, D + pos), true, `pos ${pos}`)
  for (const pos of [1, 11, 17, 18, 25]) assert.equal(auContactDUneCorrection(doc, D + pos), false, `pos ${pos}`)
})

test('1. effacer ou remplacer le contenu d’une correction : refusé ; à côté : libre', () => {
  assert.equal(changeUneSuggestion(s.tr.delete(D + 15, D + 16)), true, 'Retour arrière sur sa dernière lettre')
  assert.equal(changeUneSuggestion(s.tr.delete(D + 5, D + 13)), true, 'suppression qui y entre')
  assert.equal(changeUneSuggestion(s.tr.insertText('Z', D + 1, D + 20)), true, 'sélection qui la recouvre, remplacée')
  assert.equal(changeUneSuggestion(s.tr.delete(D + 11, D + 12)), false, 'le signe juste avant')
  assert.equal(changeUneSuggestion(s.tr.delete(D + 16, D + 17)), false, 'le signe juste après')
  assert.equal(changeUneSuggestion(s.tr.delete(D + 18, D + 20)), false, 'dans le mot voisin')
  assert.equal(changeUneSuggestion(s.tr.delete(D + 4, D + 9)), false, 'dans le mot d’avant')
})

test('2. déplacer une correction : coupure avant elle, fusion de son bloc, type de bloc ; refusés', () => {
  assert.equal(changeUneSuggestion(s.tr.split(D + 5)), true, 'Entrée avant la correction')
  assert.equal(changeUneSuggestion(s.tr.split(D + 14)), true, 'Entrée dans la correction')
  assert.equal(changeUneSuggestion(s.tr.split(D + 16)), false, 'Entrée juste après elle')
  assert.equal(changeUneSuggestion(s.tr.split(D + 22)), false, 'Entrée plus loin')
  assert.equal(changeUneSuggestion(s.tr.join(D)), true, 'son bloc rejoint le précédent')
  assert.equal(changeUneSuggestion(s.tr.join(D + bloc.nodeSize)), false, 'le bloc suivant la rejoint')
  assert.equal(
    changeUneSuggestion(s.tr.setBlockType(D + 1, D + 2, schema.nodes.heading)),
    true,
    'son paragraphe devient un titre',
  )
  const fin = D + bloc.nodeSize
  assert.equal(
    changeUneSuggestion(s.tr.setBlockType(fin + 1, fin + 2, schema.nodes.heading)),
    false,
    'un autre paragraphe devient un titre',
  )
  assert.equal(changeUneSuggestion(s.tr.split(3)), false, 'Entrée dans un autre paragraphe')
  // Un paragraphe vide devant la correction se retire (Entrée par erreur en début de paragraphe) : BlockNote
  // supprime le paragraphe corrigé et le recopie à la place du vide ; au bout du compte, seul le vide part.
  const avecVide = etat(schema.node('doc', null, [schema.node('paragraph'), bloc, libre]))
  const finCorrige = 2 + bloc.nodeSize
  const retrait = avecVide.tr.delete(2, finCorrige).replaceWith(0, 2, bloc)
  assert.equal(changeUneSuggestion(retrait), false, 'le paragraphe vide d’avant est retiré')
  assert.equal(changeUneSuggestion(avecVide.tr.delete(2, finCorrige)), true, 'le paragraphe corrigé seul est supprimé')
})

test('3. au contact : la frappe, un remplacement ou un autre ajout sont refusés ; libres dans le mot voisin', () => {
  assert.equal(changeUneSuggestion(s.tr.insertText('Q', D + 16)), true, 'une lettre juste après')
  assert.equal(changeUneSuggestion(s.tr.insertText('Q', D + 17)), false, 'un signe après la fin : libre (04/12/2026)')
  assert.equal(changeUneSuggestion(s.tr.insertText('Q', D + 16, D + 18)), true, 'une sélection au contact, remplacée')
  assert.equal(changeUneSuggestion(s.tr.insertText('Q', D + 18)), false, 'dans le mot voisin')
  assert.equal(changeUneSuggestion(s.tr.insertText('Q', D + 1)), false, 'début du paragraphe')
  const gras = schema.text('gras', [schema.marks.bold.create()])
  assert.equal(changeUneSuggestion(s.tr.insert(D + 16, gras)), true, 'texte en gras collé au contact')
  assert.equal(changeUneSuggestion(s.tr.insert(D + 19, gras)), false, 'le même, dans le mot voisin')
})

test('mise en forme et commentaires : libres, même par-dessus une correction', () => {
  assert.equal(changeUneSuggestion(s.tr.addMark(D + 4, D + 9, schema.marks.bold.create())), false, 'gras à côté')
  assert.equal(changeUneSuggestion(s.tr.addMark(D + 1, D + 20, schema.marks.bold.create())), false, 'gras par-dessus')
  assert.equal(changeUneSuggestion(s.tr.addMark(D + 12, D + 16, schema.marks.comment.create())), false)
})

test('transaction : la collaboration et les transactions ajoutées passent', () => {
  assert.equal(changeUneSuggestion(s.tr.delete(D + 13, D + 14).setMeta('y-sync-transaction', {})), false)
  assert.equal(changeUneSuggestion(s.tr.delete(D + 13, D + 14).setMeta('y-sync$', {})), false)
  assert.equal(changeUneSuggestion(s.tr.delete(D + 13, D + 14).setMeta('appendedTransaction', s.tr)), false)
  assert.equal(changeUneSuggestion(s.tr.setSelection(s.selection)), false, 'sans changement du texte')
})

// 03/12/2026 : une ligne (vide ou non) proposée à la suppression porte la marque sur le bloc lui-même.
test('écrire dans un bloc proposé à la suppression est refusé', () => {
  // Comme chez BlockNote : le document accepte une marque sur ses blocs.
  const sch = new Schema({
    nodes: { doc: { content: 'block+', marks: '_' }, paragraph: { group: 'block', content: 'text*' }, text: {} },
    marks: { 'y-attributed-delete': {} },
  })
  const para = (t, marques) => sch.node('paragraph', null, t ? [sch.text(t)] : [], marques)
  const d = sch.node('doc', null, [
    para('Avant.'),
    para('', [sch.marks['y-attributed-delete'].create()]),
    para('Après.'),
  ])
  const dedans = para('Avant.').nodeSize + 1
  assert.equal(dansUnBlocSupprime(d, dedans), true)
  assert.equal(dansUnBlocSupprime(d, 2), false)
  assert.equal(changeUneSuggestion(etat(d).tr.insertText('x', dedans)), true, 'frappe')
  assert.equal(changeUneSuggestion(etat(d).tr.split(dedans)), true, 'Entrée')
  assert.equal(changeUneSuggestion(etat(d).tr.insertText('x', 2)), false, 'ailleurs : libre')
  const venue = etat(d).tr.insertText('x', dedans).setMeta('y-sync-transaction', true)
  assert.equal(changeUneSuggestion(venue), false, 'ce qui vient de la collaboration')
})

// 04/12/2026 (essai docs/v2-tests/essai-zone-2026-12-04.md) : rien n'absorbe la frappe aux bords d'un
// passage proposé à la suppression ; dedans, elle le couperait en deux corrections.
test('3. suppression proposée : libre aux deux bords, refusé dedans ; un remplacement garde la zone de son ajout', () => {
  // « Il faisait nuit noire. » : « nuit » (positions 12 à 16 du document) proposé à la suppression.
  const d = schema.node('doc', null, [p('Il faisait ', ['nuit', del], ' noire.')])
  for (const pos of [12, 16, 17]) assert.equal(auContactDUneCorrection(d, pos), false, `bord ou après : ${pos}`)
  for (const pos of [13, 14, 15]) assert.equal(auContactDUneCorrection(d, pos), true, `dedans : ${pos}`)
  assert.equal(changeUneSuggestion(etat(d).tr.insertText('Q', 12)), false, 'juste avant le passage barré')
  assert.equal(changeUneSuggestion(etat(d).tr.insertText('Q', 16)), false, 'juste après')
  assert.equal(changeUneSuggestion(etat(d).tr.insertText('Q', 14)), true, 'dedans')
  assert.equal(changeUneSuggestion(etat(d).tr.delete(15, 16)), true, 'effacer un signe du passage barré')
  // « était » remplacé par « étais » : suppression (12 à 17) puis ajout (17 à 22).
  const r = schema.node('doc', null, [p('Il faisait ', ['était', del], ['étais', ins], ' noir.')])
  assert.equal(auContactDUneCorrection(r, 12), false, 'avant la suppression : libre')
  for (const pos of [14, 17, 20, 22]) assert.equal(auContactDUneCorrection(r, pos), true, `remplacement : ${pos}`)
  assert.equal(auContactDUneCorrection(r, 23), false, 'un signe après l’ajout : libre')
  // Un ajout qui finit le paragraphe (essai du 04/12/2026 : la frappe à sa fin y est absorbée).
  const f = schema.node('doc', null, [p('Il faisait nuit.', [' Ajout.', ins]), p('Suite.')])
  assert.equal(auContactDUneCorrection(f, 24), true, 'fin de l’ajout, fin du paragraphe : refusé')
  assert.equal(auContactDUneCorrection(f, 26), false, 'début du paragraphe suivant : libre')
})

// Des blocs à identifiant, comme ceux de BlockNote : un conteneur (`id`) autour d'un paragraphe.
const schemaBlocs = new Schema({
  nodes: {
    doc: { content: 'bloc+', marks: '_' },
    bloc: { content: 'paragraph | heading', attrs: { id: { default: null } } },
    paragraph: { content: 'text*' },
    heading: { content: 'text*' },
    text: {},
  },
  marks: { 'y-attributed-insert': {}, 'y-attributed-delete': {} },
})
const B = (id, texte, marques = []) =>
  schemaBlocs.node(
    'bloc',
    { id },
    [schemaBlocs.node('paragraph', null, texte ? [schemaBlocs.text(texte)] : [])],
    marques,
  )
const ajoutBloc = schemaBlocs.marks['y-attributed-insert'].create()

test('5. un paragraphe créé dans un bloc proposé à l’ajout, juste avant ou juste après lui : refusé ; ailleurs : libre', () => {
  // Texte de « Premier. » : 2 à 10 ; « Proposé. », proposé à l'ajout : 14 à 22 ; « Troisième. » : 26 à 36 ; « Fin. » : 40 à 44.
  const d = schemaBlocs.node('doc', null, [
    B('a', 'Premier.'),
    B('b', 'Proposé.', [ajoutBloc]),
    B('c', 'Troisième.'),
    B('d', 'Fin.'),
  ])
  const e = EditorState.create({ doc: d })
  assert.equal(changeUneSuggestion(e.tr.split(10, 2)), true, 'Entrée à la fin du paragraphe d’avant')
  assert.equal(changeUneSuggestion(e.tr.split(22, 2)), true, 'Entrée à la fin du paragraphe proposé')
  assert.equal(changeUneSuggestion(e.tr.insert(24, B(null, ''))), true, 'un paragraphe vide juste après lui')
  assert.equal(changeUneSuggestion(e.tr.insert(12, B(null, 'Collé.'))), true, 'un bloc collé devant lui')
  assert.equal(changeUneSuggestion(e.tr.split(36, 2)), false, 'Entrée à la fin du paragraphe d’après')
  assert.equal(changeUneSuggestion(e.tr.split(44, 2)), false, 'Entrée plus loin')
  assert.equal(changeUneSuggestion(e.tr.insertText('x', 10)), false, 'la frappe à la fin du paragraphe d’avant')
  assert.equal(creeUnBlocContreUnAjout(e.tr.insertText('x', 30)), false, 'la frappe ne crée pas de bloc')
  // Le type du bloc d'avant (il serait recréé contre l'ajout) : refusé ; celui du bloc d'après : libre.
  const titre = schemaBlocs.nodes.heading
  assert.equal(changeUneSuggestion(e.tr.setBlockType(2, 3, titre)), true, 'le paragraphe d’avant devient un titre')
  assert.equal(changeUneSuggestion(e.tr.setBlockType(26, 27, titre)), false, 'le paragraphe d’après devient un titre')
  assert.equal(changeUneSuggestion(e.tr.setBlockType(40, 41, titre)), false, 'plus loin')
  // Sans correction, rien n'est refusé.
  const sans = EditorState.create({ doc: schemaBlocs.node('doc', null, [B('a', 'Premier.'), B('c', 'Troisième.')]) })
  assert.equal(changeUneSuggestion(sans.tr.split(10, 2)), false)
})
