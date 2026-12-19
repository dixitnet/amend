// Exporter en Markdown les documents d'une sauvegarde (19/12/2026,
// tools/exporter-sauvegarde.mjs) : une sauvegarde fabriquée avec le code du
// serveur (registre, journaux, rangement, images), dépliée et exportée comme
// le fera Sylvain sur son Mac.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import * as Y from 'yjs'
import { prosemirrorToYXmlFragment } from 'y-prosemirror'
import { schema } from '../src/schema.js'
import { Storage } from '../../server/storage.js'
import { idCompte } from '../../server/users.js'
import { markdownDuJournal } from '../outils/exportSauvegarde.mjs'

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const s = schema
const suivi = { user: 'Carla', userColor: '#c00', ts: 1 }

/** L'état Yjs d'un document ProseMirror, comme l'écrit l'éditeur. */
function etat(doc) {
  const y = new Y.Doc()
  prosemirrorToYXmlFragment(doc, y.getXmlFragment('prosemirror-content'))
  return Buffer.from(Y.encodeStateAsUpdate(y))
}

const IMAGE = 'a'.repeat(32) + '.png'
const livre = (id) =>
  s.node('doc', null, [
    s.node('heading', { level: 1 }, [s.text('Chapitre')]),
    s.node('paragraph', null, [
      s.text('Un texte '),
      s.text('ajouté', [s.marks.insertion.create(suivi)]),
      s.text('retiré', [s.marks.deletion.create(suivi)]),
      s.text(' et une note'),
      s.node('footnote', null, [s.text('La note.')]),
      s.text('.'),
    ]),
    s.node('image', { src: `/api/docs/${id}/images/${IMAGE}`, alt: 'carré' }),
  ])

test('le Markdown d’un journal : document final, notes en fin de fichier, signes du texte final', () => {
  const { markdown, signes } = markdownDuJournal([etat(livre('d1'))])
  assert.match(markdown, /^# Chapitre/m)
  assert.match(markdown, /Un texte ajouté et une note\[\^1\]\./, 'insertion acceptée, suppression retirée')
  assert.doesNotMatch(markdown, /retiré/)
  assert.match(markdown, /^\[\^1\]: La note\.$/m)
  assert.match(markdown, /!\[carré\]\(\/api\/docs\/d1\/images\//)
  assert.equal(signes, 'ChapitreUn texte ajouté et une noteLa note..'.length)
})

test('toute une sauvegarde : un dossier par propriétaire, ses dossiers, la corbeille, les images, l’index', async () => {
  const travail = mkdtempSync(join(tmpdir(), 'amend-export-test-'))
  try {
    const data = join(travail, 'data')
    const storage = new Storage(data)
    const a = storage.createDoc('Mon livre', 'sylvain@exemple.fr')
    storage.appendUpdate(a.id, etat(livre(a.id)))
    mkdirSync(join(data, 'uploads', a.id), { recursive: true })
    writeFileSync(join(data, 'uploads', a.id, IMAGE), Buffer.from([0x89, 0x50, 0x4e, 0x47]))
    storage.createDoc('Mon livre', 'sylvain@exemple.fr') // même titre : pas d'écrasement
    const c = storage.createDoc('Vieux', 'sylvain@exemple.fr')
    storage.mettreALaCorbeille(c.id, 'sylvain@exemple.fr')
    const d = storage.createDoc('Essai : 1/2', 'carla@exemple.fr')
    storage.appendUpdate(d.id, etat(s.node('doc', null, [s.node('paragraph', null, [s.text('Bonjour')])])))
    mkdirSync(join(data, 'rangements'), { recursive: true })
    writeFileSync(
      join(data, 'rangements', `${idCompte('sylvain@exemple.fr')}.json`),
      JSON.stringify({
        version: 1,
        dossiers: [
          { id: 'r', nom: 'Romans', parent: null },
          { id: 'e', nom: 'En cours', parent: 'r' },
        ],
        placement: { [a.id]: 'e' },
        favoris: [],
      })
    )
    await storage.flushAll() // les journaux sont écrits par lots : sur le disque avant l'archive
    const archive = join(travail, 'amend-essai.tar.gz')
    assert.equal(spawnSync('tar', ['czf', archive, '-C', travail, 'data']).status, 0)
    const sortie = join(travail, 'export')
    const r = spawnSync(process.execPath, [join(RACINE, 'tools', 'exporter-sauvegarde.mjs'), archive, sortie], {
      encoding: 'utf8',
    })
    assert.equal(r.status, 0, r.stderr)

    const livreMd = join(sortie, 'sylvain@exemple.fr', 'Romans', 'En cours', 'Mon livre.md')
    const texte = readFileSync(livreMd, 'utf8')
    assert.match(texte, /!\[carré\]\(<Mon livre - images\/a{32}\.png>\)/, 'lien vers le dossier d’images')
    assert.ok(existsSync(join(dirname(livreMd), 'Mon livre - images', IMAGE)), 'image copiée')
    assert.ok(existsSync(join(sortie, 'sylvain@exemple.fr', 'Mon livre.md')), 'l’autre « Mon livre », à la racine')
    assert.ok(existsSync(join(sortie, 'sylvain@exemple.fr', 'Corbeille', 'Vieux.md')))
    assert.equal(readFileSync(join(sortie, 'carla@exemple.fr', 'Essai - 1-2.md'), 'utf8'), 'Bonjour\n')
    const index = readFileSync(join(sortie, 'index.csv'), 'utf8')
    assert.ok(index.startsWith('\uFEFF"chemin";"titre"'))
    assert.equal(index.trim().split('\n').length, 5, 'une ligne par document, plus l’en-tête')
    assert.match(index, /"sylvain@exemple\.fr\/Corbeille\/Vieux\.md";"Vieux";"sylvain@exemple\.fr";[^\n]*;"oui";/)
    assert.match(index, /"sylvain@exemple\.fr\/Mon livre\.md";"Mon livre";[^\n]*;"0";"";"0";""/)
    assert.ok(!existsSync(archive.replace('.tar.gz', '')), 'l’archive n’est pas dépliée à côté')
  } finally {
    rmSync(travail, { recursive: true, force: true })
  }
})
