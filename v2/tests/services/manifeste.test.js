// T3 : le manifeste d'une sauvegarde (exploitation/prod/manifeste.mjs, 04/12/2026), contre un
// PostgreSQL réel : la sauvegarde et son manifeste sortent ensemble, une base identique se compare
// sans écart, une ligne ou une image changée se voit. Sans services, le fichier se déclare sauté.
// La restauration elle-même (restaurer.sh --essai) demande root et le compte postgres : elle est
// essayée à la main à chaque changement, et chaque nuit sur le VPS.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { preparerServices, POSTGRES } from '../../exploitation/dev/pile.mjs'

const SCRIPT = join(import.meta.dirname, '../../exploitation/prod/manifeste.mjs')
let raisonSaut = null
let dossier
before(() => {
  try {
    preparerServices()
  } catch (e) {
    raisonSaut = `services indisponibles : ${e.message.slice(0, 120)}`
  }
  if (spawnSync('pg_dump', ['--version']).status !== 0) raisonSaut = 'pg_dump absent'
  dossier = mkdtempSync(join(tmpdir(), 'manifeste-'))
})
after(() => rmSync(dossier, { recursive: true, force: true }))

const u = new URL(POSTGRES)
const env = {
  PATH: process.env.PATH,
  V2_POSTGRES: POSTGRES,
  PGUSER: decodeURIComponent(u.username),
  PGPASSWORD: decodeURIComponent(u.password),
  PGHOST: u.hostname,
  PGPORT: u.port || '5432',
  PGDATABASE: u.pathname.slice(1),
}
const lancer = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { env, encoding: 'utf8' })

test('manifeste : pris avec la sauvegarde ; la même base se compare sans écart ; un écart est dit, table par table', (t) => {
  if (raisonSaut) return t.skip(raisonSaut)
  const dump = join(dossier, 'a.dump')
  const r = lancer(`--sauvegarder=${dump}`)
  assert.equal(r.status, 0, r.stderr)
  assert.ok(statSync(dump).size > 0)
  assert.equal(spawnSync('pg_restore', ['--list', dump]).status, 0, 'une sauvegarde lisible')
  const m = JSON.parse(r.stdout)
  assert.ok(Date.parse(m.faitLe) > 0)
  for (const table of ['amend.documents', 'amend.images', 'amend.personnes'])
    assert.match(m.tables[table].empreinte, /^[0-9a-f]{32}$/, table)
  // Aucun mot de passe ni adresse dans le manifeste.
  assert.doesNotMatch(r.stdout, /postgres:|amendv2-dev/)
  const fichier = join(dossier, 'manifeste.json')
  writeFileSync(fichier, r.stdout)
  const meme = lancer(`--comparer=${fichier}`)
  assert.equal(meme.status, 0, meme.stdout + meme.stderr)
  assert.match(meme.stdout, /✓ base restaurée identique à la sauvegarde : \d+ tables, \d+ lignes, dont \d+ image\(s\)/)
  // Une image abîmée (même nombre de lignes) et un document en moins.
  m.tables['amend.images'].empreinte = '0'.repeat(32)
  m.tables['amend.documents'].lignes += 1
  writeFileSync(fichier, JSON.stringify(m))
  const autre = lancer(`--comparer=${fichier}`)
  assert.equal(autre.status, 5)
  assert.match(autre.stdout, /✗ amend\.images : .*contenu différent/)
  assert.match(autre.stdout, /✗ amend\.documents : \d+ ligne\(s\) attendue\(s\), \d+ restaurée\(s\)/)
  assert.match(autre.stdout, /diffère de la sauvegarde sur 2 table\(s\)/)
})

test('manifeste : sans adresse → code 2 ; base injoignable → code 3', () => {
  assert.equal(spawnSync(process.execPath, [SCRIPT], { env: { PATH: process.env.PATH } }).status, 2)
  assert.equal(
    spawnSync(process.execPath, [SCRIPT], {
      env: { PATH: process.env.PATH, V2_POSTGRES: 'postgres://x:y@127.0.0.1:1/z' },
    }).status,
    3,
  )
})
