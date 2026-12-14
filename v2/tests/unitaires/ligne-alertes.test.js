// La ligne des alertes : le registre commun à l'application (14/12/2026).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { alertesPosees, annoncer, garder, pageQuittable, retirer } from '../../application/client/ligneAlertes.js'

test('les alertes, la plus grave en premier ; une clé remplace la précédente ; retirer', () => {
  annoncer('maj', { niveau: 'info', texte: 'i' })
  annoncer('doc', { niveau: 'alerte', texte: 'a' })
  annoncer('doc', { niveau: 'urgence', texte: 'u' })
  assert.deepEqual(
    alertesPosees().map((a) => [a.cle, a.niveau]),
    [
      ['doc', 'urgence'],
      ['maj', 'info'],
    ],
  )
  retirer('doc')
  retirer('inconnue')
  assert.deepEqual(
    alertesPosees().map((a) => a.cle),
    ['maj'],
  )
  retirer('maj')
  assert.deepEqual(alertesPosees(), [])
})

test('les gardes : la page n’est quittable que si aucune ne la retient', () => {
  assert.equal(pageQuittable(), true)
  let enregistre = false
  const lever = garder(() => enregistre)
  assert.equal(pageQuittable(), false)
  enregistre = true
  assert.equal(pageQuittable(), true)
  enregistre = false
  lever()
  assert.equal(pageQuittable(), true)
})
