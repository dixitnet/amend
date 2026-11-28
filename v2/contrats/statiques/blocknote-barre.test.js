// La barre de mise en forme du format S, posée dans le bandeau, est habillée par sa classe chez BlockNote
// (`.bn-toolbar`, design/feuilles/telephone.css, css.telephone.barre ; 28/11/2026), un nom qui n'est pas
// documenté. Une montée de version qui le renommerait doit se voir (audit partiel du 28/11/2026).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const css = readFileSync(createRequire(import.meta.url).resolve('@blocknote/react/style.css'), 'utf8')
const feuille = readFileSync(new URL('../../design/feuilles/telephone.css', import.meta.url), 'utf8')

test('BlockNote garde la classe de sa barre de mise en forme, que la feuille du téléphone habille', () => {
  assert.match(css, /\.bn-toolbar[{,: ]/)
  assert.ok(feuille.includes('.bn-toolbar'), 'la feuille du téléphone s’y appuie toujours')
})
