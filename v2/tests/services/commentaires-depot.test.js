// Le dépôt des commentaires (adaptateurs/postgres/index.js) seul, contre une base PostgreSQL
// réelle : ses transactions (audit complet du 21/12/2026, A2 et A5). Sans PostgreSQL, le fichier
// se déclare sauté, avec la raison.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'
import postgres from 'postgres'
import { preparerServices, POSTGRES } from '../../exploitation/dev/pile.mjs'
import { ouvrirCommentaires } from '../../adaptateurs/postgres/index.js'

const joignable = (port) =>
  new Promise((r) => {
    const s = net.connect(port, '127.0.0.1')
    s.on('connect', () => (s.destroy(), r(true)))
    s.on('error', () => r(false))
  })
let raisonSaut = null
let depot, sql
const DOC = `depot-comm-${Date.now().toString(36)}`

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
  depot = await ouvrirCommentaires(POSTGRES)
  // Une connexion à part, pour lire les dates telles que la base les a écrites.
  sql = postgres(POSTGRES, { max: 1, onnotice: () => {} })
})
after(async () => {
  if (sql) {
    await sql`delete from amend.fils where document = ${DOC}`
    await sql.end({ timeout: 5 })
  }
  await depot?.fermer()
})

const t = (nom, f) => test(nom, (c) => (raisonSaut ? c.skip(raisonSaut) : f(c)))
const corps = (texte) => [{ type: 'paragraph', content: texte }]

t('supprimer en même temps les deux derniers commentaires d’un fil emporte le fil (A2)', async () => {
  // Sans le verrou du fil, chaque suppression comptait l'autre commentaire encore présent, et le fil
  // restait vide. Plusieurs tours : la course n'apparaît pas à chaque fois sans le verrou.
  for (let tour = 0; tour < 8; tour++) {
    const fil = await depot.creerFil(DOC, 'auteur', corps('Premier.'))
    const second = await depot.ajouterCommentaire(fil.id, 'auteur', corps('Second.'))
    await Promise.all([
      depot.supprimerCommentaire(fil.id, fil.comments[0].id),
      depot.supprimerCommentaire(fil.id, second),
    ])
    assert.equal(await depot.fil(DOC, fil.id), null, `tour ${tour} : le fil vide a disparu`)
  }
})

t('supprimer un commentaire qui n’est pas le dernier garde le fil, avec l’autre commentaire', async () => {
  const fil = await depot.creerFil(DOC, 'auteur', corps('Premier.'))
  const second = await depot.ajouterCommentaire(fil.id, 'auteur', corps('Second.'))
  await depot.supprimerCommentaire(fil.id, fil.comments[0].id)
  const reste = await depot.fil(DOC, fil.id)
  assert.deepEqual(
    reste.comments.map((c) => c.id),
    [second],
  )
})

t('ajouter un commentaire : le commentaire et la date du fil s’écrivent dans une même transaction (A5)', async () => {
  const fil = await depot.creerFil(DOC, 'auteur', corps('Premier.'))
  const id = await depot.ajouterCommentaire(fil.id, 'auteur', corps('Réponse.'), { cle: 'v' })
  // `now()` est l'heure du début de la transaction : la date du fil est exactement celle du commentaire
  // si, et seulement si, les deux requêtes sont dans la même transaction.
  const [l] = await sql`
    select c.cree_le = f.modifie_le as ensemble from amend.commentaires c join amend.fils f on f.id = c.fil
    where c.id = ${id}`
  assert.equal(l.ensemble, true)
  const relu = await depot.fil(DOC, fil.id)
  assert.deepEqual(relu.comments.at(-1).metadata, { cle: 'v' })
  assert.ok(relu.updatedAt >= fil.updatedAt)
})
