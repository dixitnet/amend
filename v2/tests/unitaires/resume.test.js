// T1 : les règles du résumé du matin (Sylvain, 30/12/2026).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { heureDuResume, recoitLeResume, commentairesAAnnoncer } from '../../domaine/index.js'
import { jetonArret } from '../../application/serveur/resume.js'
import { adresseSansSecret } from '../../application/serveur/adresse.js'

const le = (iso) => Date.parse(iso)

test('le résumé part un matin de semaine, une fois par jour, à l’heure de Paris, été comme hiver', () => {
  const vendredi = le('2027-01-08T07:05:00Z') // 8 h 05 à Paris
  assert.equal(heureDuResume(le('2027-01-11T06:59:00Z'), vendredi), false, 'lundi, 7 h 59')
  assert.equal(heureDuResume(le('2027-01-11T07:00:00Z'), vendredi), true, 'lundi, 8 h')
  assert.equal(heureDuResume(le('2027-01-11T07:15:00Z'), le('2027-01-11T07:00:00Z')), false, 'déjà parti ce jour')
  assert.equal(heureDuResume(le('2027-01-09T07:05:00Z'), vendredi), false, 'samedi')
  assert.equal(heureDuResume(le('2027-01-10T07:05:00Z'), vendredi), false, 'dimanche')
  assert.equal(heureDuResume(le('2027-01-11T11:00:00Z'), vendredi), false, 'midi : le lendemain')
  assert.equal(heureDuResume(le('2027-07-05T06:00:00Z'), vendredi), true, 'l’été, 8 h à Paris')
  assert.equal(heureDuResume(le('2027-07-05T05:59:00Z'), vendredi), false)
})

test('le reçoivent les propriétaires et les éditeurs', () => {
  assert.deepEqual(
    ['proprietaire', 'editeur', 'correcteur', 'lecteur', null].map((r) => recoitLeResume(r)),
    [true, true, false, false, false],
  )
})

test('sont annoncés les commentaires des autres, ni Margo ni Claude, depuis la dernière visite', () => {
  const c = (auteur, creeLe) => ({ auteur, creeLe })
  const tous = [c('claire', 10), c('claire', 30), c('paule', 40), c('margo', 50), c('claude', 60)]
  assert.deepEqual(commentairesAAnnoncer(tous, 'paule', 20), [c('claire', 30)])
  assert.deepEqual(commentairesAAnnoncer(tous, 'paule', null), [c('claire', 10), c('claire', 30)])
  assert.deepEqual(commentairesAAnnoncer(tous, 'paule', 30), [])
})

test('le jeton du lien d’arrêt ne va pas au journal', () => {
  const jeton = jetonArret('s'.repeat(32), 'abc')
  assert.equal(adresseSansSecret(`/api/resume/arret/${jeton}`), '/api/resume/arret/***')
})
