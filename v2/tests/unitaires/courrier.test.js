// T1 : l'adaptateur de courrier ne parle jamais à Mailgun pour une adresse
// en .invalid (comptes de développement et d'essai), même avec une clé.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { creerCourrier } from '../../adaptateurs/courrier/index.js'

test('courrier : une adresse en .invalid ne part jamais, même avec une clé', async (t) => {
  const appels = []
  t.mock.method(globalThis, 'fetch', async (...a) => (appels.push(a), new Response('{}')))
  t.mock.method(console, 'log', () => {})
  const c = creerCourrier({ cle: 'cle-factice', domaine: 'mg.exemple.fr', expediteur: 'x <x@y.fr>' })
  await c.envoyer({ a: '61@essai.amend.invalid', sujet: 's', texte: 't', html: 'h' })
  await c.envoyer({ a: ' 62@dev.amend.INVALID ', sujet: 's', texte: 't', html: 'h' })
  assert.equal(appels.length, 0)
  assert.equal(c.envoyes.length, 2)
  await c.envoyer({ a: 'quelqu.un@exemple.fr', sujet: 's', texte: 't', html: 'h' })
  assert.equal(appels.length, 1, 'une vraie adresse part')
})

test('courrier sans clé : le texte (et son lien) va au journal en développement seulement ; en ligne, l’objet seul (04/12/2026)', async () => {
  const lignes = []
  const [log, error] = [console.log, console.error]
  console.log = (...a) => lignes.push(a.join(' '))
  console.error = (...a) => lignes.push(a.join(' '))
  try {
    const m = { a: 'paule@exemple.fr', sujet: 'Votre lien', texte: 'https://exemple.fr/api/connexion/JETON', html: '' }
    const dev = creerCourrier({ expediteur: 'x <x@y.fr>' })
    await dev.envoyer(m)
    assert.match(lignes.join('\n'), /JETON/, 'en développement, on lit le lien au journal')
    lignes.length = 0
    const enLigne = creerCourrier({ expediteur: 'x <x@y.fr>', journalComplet: false })
    await enLigne.envoyer(m)
    assert.equal(enLigne.envoyes.length, 1)
    assert.match(lignes.join('\n'), /clé de Mailgun absente : Votre lien/)
    assert.doesNotMatch(lignes.join('\n'), /JETON|paule@/, 'ni le lien ni l’adresse')
  } finally {
    console.log = log
    console.error = error
  }
})

test('courrier : le corps de la réponse de Mailgun est annulé, envoi réussi ou refusé (27/12/2026)', async (t) => {
  let annules = 0
  let statut = 200
  t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(new ReadableStream({ cancel: () => void (annules += 1) }), { status: statut }),
  )
  const c = creerCourrier({ cle: 'k', domaine: 'd', expediteur: 'e' })
  const m = { a: 'a@exemple.fr', sujet: 's', texte: 't', html: 'h' }
  await c.envoyer(m)
  statut = 500
  await assert.rejects(c.envoyer(m), { code: 'courrier-non-envoye' })
  assert.equal(annules, 2)
})
