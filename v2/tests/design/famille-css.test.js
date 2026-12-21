// Le nom d'une famille de police dans une valeur CSS (design/familleCss.js,
// audit complet du 21/12/2026, design A11) : un guillemet ou une barre oblique
// inverse dans le nom reste dans la chaîne, sans la couper.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { familleCss } from '../../design/familleCss.js'

/** Lit une chaîne CSS entre guillemets droits (échappements `\x` d'un signe), ou `null` si elle est coupée. */
function lireChaineCss(s) {
  if (s[0] !== '"') return null
  let nom = ''
  for (let i = 1; i < s.length; i++) {
    if (s[i] === '\\') nom += s[++i]
    else if (s[i] === '"') return i === s.length - 1 ? nom : null
    else nom += s[i]
  }
  return null
}

test('familleCss : une chaîne CSS entière, qui rend le nom tel quel', () => {
  for (const nom of ['EB Garamond', 'A"B', 'A\\B', 'A";color:red;"', 'Libre « Caslon »'])
    assert.equal(lireChaineCss(familleCss(nom)), nom, nom)
  assert.equal(familleCss('EB Garamond'), '"EB Garamond"', 'un nom ordinaire s’écrit comme avant')
  // L'ancienne écriture, `"${nom}"`, coupait la chaîne au premier guillemet.
  assert.equal(lireChaineCss(`"${'A"B'}"`), null)
})
