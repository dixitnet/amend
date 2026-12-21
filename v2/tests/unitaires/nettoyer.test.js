// Le nettoyage de la base de développement (exploitation/dev/nettoyer.mjs) vide
// toutes les tables du schéma `amend`, sauf celles qu'il garde exprès : une table
// nouvelle qui n'est dans aucune des deux listes s'accumulerait en silence
// (audit complet du 21/12/2026). Lecture des fichiers seulement : le script
// lui-même se connecte à la base dès qu'on le charge.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const lire = (chemin) => readFileSync(new URL(`../../${chemin}`, import.meta.url), 'utf8')
const nettoyer = lire('exploitation/dev/nettoyer.mjs')
const liste = (nom) => {
  const m = new RegExp(`^const ${nom} = \\[([\\s\\S]*?)^\\]`, 'm').exec(nettoyer)
  assert.ok(m, `${nom} introuvable dans nettoyer.mjs`)
  return [...m[1].matchAll(/^\s*'([\w.]+)',/gm)].map((x) => x[1])
}

test('nettoyer : chaque table du schéma amend est vidée ou gardée exprès, une seule fois', () => {
  const tables = liste('TABLES').filter((t) => t.startsWith('amend.'))
  const gardees = liste('GARDEES')
  const schemas = readdirSync(new URL('../../adaptateurs/postgres/', import.meta.url))
    .filter((f) => f.endsWith('.js'))
    .flatMap((f) => [...lire(`adaptateurs/postgres/${f}`).matchAll(/create table (?:if not exists )?(amend\.\w+)/gi)])
    .map((m) => m[1])
  assert.ok(schemas.length >= 20, 'schémas introuvables')
  assert.deepEqual([...tables, ...gardees].sort(), [...new Set(schemas)].sort())
  assert.equal(new Set([...tables, ...gardees]).size, tables.length + gardees.length, 'une table dans les deux listes')
})
