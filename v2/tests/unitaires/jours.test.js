// Le jour d'un document sur l'accueil du format S (31/12/2026).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { jourDe } from '../../application/client/jours.js'

const le = (annee, mois, jour, heure = 12) => new Date(annee, mois - 1, jour, heure)

test('le jour d’un document : aujourd’hui et hier au calendrier, puis la date, l’année seulement si elle change', () => {
  const maintenant = le(2027, 1, 2, 0)
  const jour = (d, langue = 'fr') => jourDe(d.getTime(), langue, maintenant)
  assert.equal(jour(le(2027, 1, 2, 0)), 'Aujourd’hui')
  assert.equal(jour(le(2027, 1, 1, 23)), 'Hier', 'une heure avant, mais la veille')
  assert.equal(jour(le(2026, 12, 31)), '31 décembre 2026')
  assert.equal(jourDe(le(2027, 3, 4).getTime(), 'fr', le(2027, 6, 1)), '4 mars')
  assert.equal(jour(le(2027, 1, 1), 'en'), 'Yesterday')
})
