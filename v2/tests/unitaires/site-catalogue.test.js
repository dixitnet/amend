// Les clés du catalogue des pages publiques (i18n/site/fr.json) : chacune est lue par
// exploitation/site/construire.mjs, et aucune clé lue ne manque (audit complet du 21/12/2026,
// Traductions 3 : coherence.test.js ne couvre que les catalogues de l'interface).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { accueil, aide, pageLegale } from '../../exploitation/site/construire.mjs'

const lireCatalogue = () => JSON.parse(readFileSync(new URL('../../i18n/site/fr.json', import.meta.url), 'utf8'))
const pages = (c) => [
  accueil('fr', c),
  aide('fr', c),
  pageLegale('mentions', 'fr', c),
  pageLegale('confidentialite', 'fr', c),
]

/** Remplace chaque texte du catalogue (listes comprises) par un repère unique, noté avec sa clé dans `reperes`. */
function marquer(valeur, chemin, reperes) {
  if (typeof valeur === 'string') {
    const repere = `REPERE${String(reperes.size).padStart(4, '0')}X`
    reperes.set(repere, chemin)
    // Les marques `{contact}` et `{nom}` restent : construire.mjs y pose l'adresse de contact, le nom.
    const marques = (valeur.match(/\{(contact|nom)\}/g) ?? []).join(' ')
    return marques ? `${repere} ${marques}` : repere
  }
  if (Array.isArray(valeur)) return valeur.map((v, i) => marquer(v, `${chemin}[${i}]`, reperes))
  if (valeur && typeof valeur === 'object')
    return Object.fromEntries(
      Object.entries(valeur).map(([k, v]) => [k, marquer(v, chemin ? `${chemin}.${k}` : k, reperes)]),
    )
  return valeur
}

test('site : chaque texte du catalogue apparaît dans une page produite (aucune clé inutilisée)', () => {
  const reperes = new Map()
  const c = marquer(lireCatalogue(), '', reperes)
  const html = pages(c).join('\n')
  const absentes = [...reperes].filter(([repere]) => !html.includes(repere)).map(([, cle]) => cle)
  assert.deepEqual(absentes, [], 'clés du catalogue que construire.mjs ne lit pas')
})

test('site : aucune clé lue ne manque au catalogue (pas de « undefined » dans les pages)', () => {
  for (const html of pages(lireCatalogue())) assert.doesNotMatch(html, /undefined/)
})
