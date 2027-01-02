// Pièce de l'essai du 31/12/2026 (docs/v2-tests/2026-12-31-essai-plan-b-2.md), hors de l'application et des contrôles.
// Sans aucun suivi : deux personnes agissent en même temps dans le même paragraphe. Demande, dans un dossier à part :
// @blocknote/core 0.57.1, @y/y rc.29, @y/prosemirror 2.0.0-15, yjs 13.6, y-prosemirror 1.3.7.
// Limite connue : « les deux changent le paragraphe en liste » rend ici un bloc vide avec Yjs 14, ce que les vrais
// éditeurs ne font pas (le paragraphe y est doublé). Le tableau du rapport vient des vrais éditeurs.
import * as Y14 from '@y/y'; import * as Y13 from 'yjs'
import { ynodeToPmnode, pmnodeToDelta } from '@y/prosemirror'; import * as delta from 'lib0/delta'
import { updateYFragment, yXmlFragmentToProseMirrorRootNode } from 'y-prosemirror'
import { blocksToYDoc as b14, blockNoteTransformer } from '@blocknote/core/y'; import { blocksToYDoc as b13 } from '@blocknote/core/yjs'
import { Mark } from '@tiptap/core'; import { Transform } from 'prosemirror-transform'
import { BlockNoteEditor, createExtension, BLOCK_LEVEL_SUGGESTION_GROUP, NON_FORMATTING_MARK_GROUP } from '@blocknote/core'
const m = (name) => Mark.create({ name, inclusive: false, excludes: '', group: `${BLOCK_LEVEL_SUGGESTION_GROUP} ${NON_FORMATTING_MARK_GROUP}`, addAttributes: () => ({ id: { default: null } }), extendMarkSchema: (x) => x.name === name ? { blocknoteIgnore: true, toDOM: () => ['span', 0] } : {} })
const ed = BlockNoteEditor.create({ extensions: [createExtension({ key: 'm', tiptapExtensions: [m('insertion'), m('deletion')] })] }); const schema = ed.pmSchema
const blocs = [{ type: 'paragraph', content: 'Le vent soufflait sur la ville endormie.' }]
const lire = (d) => { let t = ''; d.descendants((x) => { if (x.type.name === 'blockContainer') t += '¶'; if (x.isText) t += x.text; if (x.type.name === 'hardBreak') t += '↵'; if (x.type.name === 'bulletListItem') t += '• ' }); return t }
const V = {
  14: { Y: Y14, doc: () => b14(ed, blocs, 'doc'), lit: (d) => ynodeToPmnode(d.get('doc'), schema, { transformer: blockNoteTransformer }), ecrit: (d, a, n) => { const o = { transformer: blockNoteTransformer }; const x = delta.diff(pmnodeToDelta(a, o), pmnodeToDelta(n, o)); d.transact(() => d.get('doc').applyDelta(x)) } },
  13: { Y: Y13, doc: () => b13(ed, blocs, 'doc'), lit: (d) => yXmlFragmentToProseMirrorRootNode(d.getXmlFragment('doc'), schema), ecrit: (d, a, n) => d.transact(() => updateYFragment(d, d.getXmlFragment('doc'), n, { mapping: new Map(), isOMark: new Map() })) } }

const saut = () => schema.nodes.hardBreak.create()
const gestes = {
  'saut de ligne au milieu / mot ajouté à la fin': [(t) => t.insert(3 + 17, saut()), (t) => t.insert(3 + 31, schema.text('encore '))],
  'saut de ligne au milieu / mot effacé après': [(t) => t.insert(3 + 17, saut()), (t) => t.delete(3 + 25, 3 + 31)],
  'saut de ligne au milieu / gras après': [(t) => t.insert(3 + 17, saut()), (t) => t.addMark(3 + 25, 3 + 30, schema.marks.bold.create())],
  'deux sauts de ligne': [(t) => t.insert(3 + 8, saut()), (t) => t.insert(3 + 25, saut())],
  'les deux changent le paragraphe en liste': [(t) => t.setNodeMarkup(2, schema.nodes.bulletListItem), (t) => t.setNodeMarkup(2, schema.nodes.bulletListItem)],
  'paragraphe changé en liste / mot ajouté': [(t) => t.setNodeMarkup(2, schema.nodes.bulletListItem), (t) => t.insert(3 + 31, schema.text('encore '))],
  'paragraphe changé en liste / mot effacé': [(t) => t.setNodeMarkup(2, schema.nodes.bulletListItem), (t) => t.delete(3 + 25, 3 + 31)],
}
for (const [nom, [ga, gb]] of Object.entries(gestes)) for (const [v, { Y, doc, lit, ecrit }] of Object.entries(V)) { const r = new Set(); let err = ''
  for (const [ia, ib] of [[1, 2], [2, 1]]) try { const e = Y.encodeStateAsUpdate(doc()); const [a, b] = [ia, ib].map((c) => { const d = new Y.Doc(); Y.applyUpdate(d, e); d.clientID = c * 1000; return d }); const pa = lit(a), pb = lit(b); ecrit(a, pa, ga(new Transform(pa)).doc); ecrit(b, pb, gb(new Transform(pb)).doc)
    const ua = Y.encodeStateAsUpdate(a), ub = Y.encodeStateAsUpdate(b); Y.applyUpdate(a, ub); Y.applyUpdate(b, ua); r.add(lire(lit(a))); if (lire(lit(a)) !== lire(lit(b))) err = 'DIFFÉRENTS' } catch (x) { err = x.message.slice(0, 100) }
  console.log(v, nom, '→', [...r].join('  OU  '), err) }
process.exit(0)
