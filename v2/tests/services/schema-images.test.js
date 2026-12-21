// La reprise des images d'une base de l'ancienne façon (adaptateurs/postgres/schema-comptes.js) :
// sans colonne `origine`, le schéma l'ajoute et chaque image prend son document pour origine ;
// la reprise ne se rejoue plus à chaque ouverture (audit complet du 21/12/2026, A10). L'ancienne
// base est simulée dans une transaction annulée à la fin : la base de développement n'en garde rien.
// Sans PostgreSQL, le fichier se déclare sauté, avec la raison.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'
import postgres from 'postgres'
import { preparerServices, POSTGRES } from '../../exploitation/dev/pile.mjs'
import { ouvrirComptes } from '../../adaptateurs/postgres/comptes.js'
import { SCHEMA } from '../../adaptateurs/postgres/schema-comptes.js'

const joignable = (port) =>
  new Promise((r) => {
    const s = net.connect(port, '127.0.0.1')
    s.on('connect', () => (s.destroy(), r(true)))
    s.on('error', () => r(false))
  })
let raisonSaut = null
let sql

before(async () => {
  try {
    preparerServices()
  } catch (e) {
    raisonSaut = `services indisponibles : ${e.message.slice(0, 120)}`
    return
  }
  if (!(await joignable(5432))) {
    raisonSaut = 'PostgreSQL injoignable'
    return
  }
  // Le schéma à jour d'abord (comme au démarrage du serveur).
  await (await ouvrirComptes(POSTGRES)).fermer()
  sql = postgres(POSTGRES, { max: 1, onnotice: () => {} })
})
after(() => sql?.end({ timeout: 5 }))

const t = (nom, f) => test(nom, (c) => (raisonSaut ? c.skip(raisonSaut) : f(c)))
const ANNULER = Symbol('annuler')

t(
  'une base sans origine des images : la colonne est ajoutée, chaque image garde son document pour origine',
  async () => {
    const doc = `schema-ancien-${Date.now().toString(36)}`
    let lu
    await assert.rejects(
      sql.begin(async (tx) => {
        await tx`alter table amend.images drop column origine`
        await tx`insert into amend.documents (id) values (${doc})`
        await tx`insert into amend.images (document, nom, type, octets, taille)
               values (${doc}, 'a.png', 'image/png', ${Buffer.from([1])}, 1)`
        await tx.unsafe(SCHEMA)
        // Rejoué sur la base reprise : sans effet, sans erreur.
        await tx.unsafe(SCHEMA)
        lu = await tx`select origine from amend.images where document = ${doc}`
        throw ANNULER
      }),
      (e) => e === ANNULER,
    )
    assert.deepEqual(
      lu.map((l) => l.origine),
      [doc],
    )
    const [{ n }] = await sql`select count(*)::int as n from information_schema.columns
    where table_schema = 'amend' and table_name = 'images' and column_name = 'origine'`
    assert.equal(n, 1, 'la transaction annulée a rendu la colonne')
  },
)
