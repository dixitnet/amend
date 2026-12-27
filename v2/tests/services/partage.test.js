// T3 : comptes et partage sur le serveur (étape 6a), contre PostgreSQL :
// connexion par lien magique, service fermé, invitations, accès, plusieurs
// propriétaires, lien de partage, suppression, contrôle d'origine. Les
// courriers sont gardés en mémoire ; y/hub est simulé (suppression notée).
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { preparerServices, POSTGRES } from '../../exploitation/dev/pile.mjs'
import { creerServeur } from '../../application/serveur/index.js'
import { ouvrirComptes } from '../../adaptateurs/postgres/comptes.js'
import { ouvrirCommentaires } from '../../adaptateurs/postgres/index.js'
import { creerCourrier } from '../../adaptateurs/courrier/index.js'

let comptes, commentaires, serveur, base
const courrier = creerCourrier({ expediteur: 'amend.ink <x@y.fr>' })
const effaces = []
/** Vrai : l'effacement dans y/hub échoue. */
let effacementEchoue = false
const corbeille = []
const restaures = []
const copies = []
let copieEchoue = false
const ADRESSE = 'https://essai.amend.ink'
const CLE_ESSAI = 'e'.repeat(40)

before(async () => {
  preparerServices()
  comptes = await ouvrirComptes(POSTGRES)
  commentaires = await ouvrirCommentaires(POSTGRES)
  serveur = creerServeur(
    {
      secret: 's'.repeat(32),
      jetonInterne: 'j',
      collaboration: 'ws://x',
      statique: '/x',
      dev: true,
      adresse: ADRESSE,
      jetonEssai: CLE_ESSAI,
    },
    {
      comptes,
      commentaires,
      courrier,
      collaboration: {
        supprimerDocument: async (id) => {
          if (effacementEchoue) throw Object.assign(new Error('y/hub : 503'), { code: 'collaboration-indisponible' })
          effaces.push(id)
        },
        mettreALaCorbeille: async (id) => corbeille.push(id),
        restaurer: async (id) => restaures.push(id),
        copierTexte: async (source, cible, pour) => {
          if (copieEchoue) throw Object.assign(new Error('y/hub : 503'), { code: 'collaboration-indisponible' })
          copies.push([source, cible, pour])
        },
      },
    },
  )
  await new Promise((r) => serveur.listen(0, '127.0.0.1', r))
  base = `http://127.0.0.1:${serveur.address().port}`
})
after(async () => {
  serveur?.close()
  await comptes?.fermer()
  await commentaires?.fermer()
})

const adresse = (n) => `${n}-${randomUUID().slice(0, 8)}@exemple.fr`
async function appel(methode, chemin, { cookie, corps, entetes = {} } = {}) {
  const r = await fetch(`${base}${chemin}`, {
    method: methode,
    redirect: 'manual',
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...entetes },
    body: corps === undefined ? undefined : JSON.stringify(corps),
  })
  const texte = await r.text()
  let json = null
  try {
    if (texte) json = JSON.parse(texte)
  } catch {
    // une réponse qui n'est pas du JSON (redirection) : json reste null
  }
  return { statut: r.status, json, entetes: r.headers }
}
/** Le dernier lien de connexion envoyé à une adresse, réduit à son chemin. */
const dernierLien = (a) => {
  const m = [...courrier.envoyes].reverse().find((x) => x.a === a)
  return m ? new URL(m.texte.match(/https:\/\/\S+/)[0]).pathname : null
}
/** Suit un lien de connexion, comme la page (POST) : rend le cookie de session et le document visé. */
async function suivre(chemin) {
  const r = await appel('POST', chemin)
  return {
    statut: r.statut,
    cookie: r.entetes.get('set-cookie')?.split(';')[0] ?? null,
    document: r.json?.document ?? null,
    code: r.json?.code ?? null,
  }
}
/** Une personne connectée par la route de développement. */
/** Un compte d'essai (`@essai.amend.invalid`), ouvert avec la clé d'essai. */
async function personneDEssai(nom) {
  const r = await appel('POST', '/api/essai/session', { corps: { nom }, entetes: { 'x-amend-essai-token': CLE_ESSAI } })
  return { id: r.json.id, cookie: r.entetes.get('set-cookie').split(';')[0] }
}
async function personne(nom) {
  const r = await appel('POST', '/api/dev/session', { corps: { nom } })
  return { id: r.json.id, cookie: r.entetes.get('set-cookie').split(';')[0] }
}

test('entrée libre (02/12/2026) : une adresse inconnue reçoit un lien, et son compte se crée au clic', async () => {
  const a = adresse('inconnue')
  const r = await appel('POST', '/api/connexion', { corps: { courriel: a } })
  assert.equal(r.statut, 200)
  assert.ok(dernierLien(a))
  assert.equal(await comptes.personneParCourriel(a), null, 'pas de compte avant le clic')
  assert.equal((await appel('POST', '/api/connexion', { corps: { courriel: 'pas une adresse' } })).statut, 400)
})

test('entrée libre : au plus cinq adresses nouvelles par heure et par origine ; même réponse pour une adresse connue', async () => {
  const ip = `203.0.113.${Math.floor(Math.random() * 200) + 1}`
  const depuis = { 'x-forwarded-for': ip }
  for (let i = 0; i < 5; i++)
    assert.equal(
      (await appel('POST', '/api/connexion', { corps: { courriel: adresse('n') }, entetes: depuis })).statut,
      200,
    )
  const refus = await appel('POST', '/api/connexion', { corps: { courriel: adresse('n') }, entetes: depuis })
  assert.equal(refus.statut, 429)
  assert.equal(refus.json.code, 'trop-de-demandes')
  // Depuis cette origine, une adresse connue reçoit la même réponse : on ne révèle pas qui a un compte.
  const connue = adresse('connue')
  await comptes.personneOuNouvelle(connue)
  assert.equal((await appel('POST', '/api/connexion', { corps: { courriel: connue }, entetes: depuis })).statut, 429)
  // Une autre origine n'est pas concernée, et une adresse connue n'y entame pas la limite.
  const autre = { 'x-forwarded-for': '198.51.100.7' }
  for (let i = 0; i < 6; i++) {
    const r = await appel('POST', '/api/connexion', { corps: { courriel: adresse('n') }, entetes: autre })
    assert.equal(r.statut, i < 5 ? 200 : 429, `adresse nouvelle ${i + 1}`)
    if (i < 4)
      assert.equal((await appel('POST', '/api/connexion', { corps: { courriel: connue }, entetes: autre })).statut, 200)
  }
})

test('invitation d’une adresse nouvelle : courrier, un clic, accès au bon rôle ; lien à usage unique', async () => {
  const paule = await personne('Paule')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: { titre: 'La gare' } })
  const a = adresse('carla')
  const inv = await appel('POST', `/api/documents/${doc.id}/acces`, {
    cookie: paule.cookie,
    corps: { courriel: a, role: 'correcteur' },
  })
  assert.deepEqual(inv.json, { invitation: true })
  const m = courrier.envoyes.at(-1)
  assert.match(m.sujet, /Paule/)
  assert.match(m.texte, /La gare/)
  assert.equal((m.html.match(/<a /g) || []).length, 1, 'un seul lien')
  // Le lien du courrier, visité tel quel (une passerelle de messagerie, un
  // aperçu), ne consomme rien : il renvoie à la page, sans ouvrir de session.
  const visite = await appel('GET', dernierLien(a))
  assert.equal(visite.statut, 303)
  assert.match(visite.entetes.get('location'), /^\/#\/connexion\/[A-Za-z0-9_-]+$/)
  assert.equal(visite.entetes.get('set-cookie'), null, 'aucune session à la simple visite')
  const s = await suivre(dernierLien(a))
  assert.equal(s.statut, 200)
  assert.equal(s.document, doc.id)
  const droits = await appel('GET', `/api/droits?document=${doc.id}`, { cookie: s.cookie })
  assert.equal(droits.json.role, 'correcteur')
  assert.equal((await suivre(dernierLien(a))).code, 'lien-invalide', 'déjà utilisé')
  // L'adresse connue reçoit désormais un lien de connexion.
  await appel('POST', '/api/connexion', { corps: { courriel: a } })
  assert.ok(dernierLien(a))
})

test('connexion : une invitation dont l’écriture échoue n’empêche pas la session ; elle reste, reprise à la connexion suivante (audit complet du 21/12/2026)', async () => {
  const paule = await personne('Paule')
  const a = adresse('ines')
  const docs = []
  for (const titre of ['Le port', 'La digue']) {
    const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: { titre } })
    await appel('POST', `/api/documents/${doc.id}/acces`, {
      cookie: paule.cookie,
      corps: { courriel: a, role: 'editeur' },
    })
    docs.push(doc.id)
  }
  // La première écriture d'un accès échoue (une base qui hoquette).
  const donnerAcces = comptes.donnerAcces
  let echecs = 0
  comptes.donnerAcces = async (...args) => {
    if (echecs++ === 0) throw new Error('écriture refusée (essai)')
    return donnerAcces.apply(comptes, args)
  }
  let s
  try {
    s = await suivre(dernierLien(a))
  } finally {
    comptes.donnerAcces = donnerAcces
  }
  assert.equal(s.statut, 200)
  assert.ok(s.cookie, 'la session s’ouvre')
  const { id } = await comptes.personneOuNouvelle(a)
  const roles = async () => Promise.all(docs.map(async (d) => (await comptes.rolesDe(d, id)).length))
  assert.deepEqual((await roles()).sort(), [0, 1], 'l’autre invitation est devenue un accès')
  assert.equal((await comptes.invitationsDe(a)).length, 1, 'l’invitation en échec reste')
  // À la connexion suivante, elle devient un accès.
  await appel('POST', '/api/connexion', { corps: { courriel: a } })
  assert.equal((await suivre(dernierLien(a))).statut, 200)
  assert.deepEqual(await roles(), [1, 1])
  assert.deepEqual(await comptes.invitationsDe(a), [])
})

test('invitation d’une adresse connue : accès tout de suite, et un courrier qui le dit', async () => {
  const paule = await personne('Paule')
  const a = adresse('edith')
  await comptes.personneOuNouvelle(a)
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: {} })
  const r = await appel('POST', `/api/documents/${doc.id}/acces`, {
    cookie: paule.cookie,
    corps: { courriel: a, role: 'editeur' },
  })
  assert.deepEqual(r.json, { invitation: false })
  assert.match(courrier.envoyes.at(-1).texte, /éditeur/)
  const liste = await appel('GET', `/api/documents/${doc.id}/acces`, { cookie: paule.cookie })
  assert.deepEqual(liste.json.acces.map((x) => x.role).sort(), ['editeur', 'proprietaire'])
})

test('courrier d’invitation : objet avec le titre, « Nom (adresse) » dans le message, carte avec un seul bouton (18/11/2026)', async () => {
  const paule = await personne('Paule courrier')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: { titre: 'La gare' } })
  const a = adresse('carla')
  await appel('POST', `/api/documents/${doc.id}/acces`, {
    cookie: paule.cookie,
    corps: { courriel: a, role: 'editeur' },
  })
  const m = courrier.envoyes.at(-1)
  assert.match(m.sujet, /Paule courrier vous invite\u00A0: «\u00A0La gare\u00A0»/)
  assert.match(m.texte, /Paule courrier \([^)@]+@[^)]+\) vous invite sur le document/)
  assert.doesNotMatch(m.texte, /undefined/, 'jamais « undefined » dans un courrier')
  assert.match(m.html, /border-radius:6px/, 'le bouton du gabarit')
  assert.equal((m.html.match(/<a /g) || []).length, 1, 'un seul lien')
})

test('connexion : si le courrier ne part pas, « courrier non envoyé » (pas une erreur interne), et le lien ne reste pas (04/12/2026)', async () => {
  const a = adresse('lien-perdu')
  const envoyer = courrier.envoyer
  courrier.envoyer = async () => {
    throw Object.assign(new Error('Mailgun : 500'), { code: 'courrier-non-envoye' })
  }
  const silence = console.error
  console.error = () => {}
  try {
    // Plus de fois que la limite des liens par adresse : un lien jamais parti ne compte pas.
    for (let i = 0; i < 7; i++) {
      const r = await appel('POST', '/api/connexion', { corps: { courriel: a } })
      assert.equal(r.statut, 502)
      assert.equal(r.json.code, 'courrier-non-envoye')
    }
  } finally {
    courrier.envoyer = envoyer
    console.error = silence
  }
  assert.equal(await comptes.jetonsRecents(a, 3600_000), 0, 'aucun lien valable que personne n’a reçu')
  const r = await appel('POST', '/api/connexion', { corps: { courriel: a } })
  assert.equal(r.statut, 200, 'le courrier reparti, la demande passe')
})

test('invitation : si le courrier ne part pas, l’invitation n’est pas créée ; elle l’est sinon (18/11/2026)', async () => {
  const paule = await personne('Paule echec')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: {} })
  const a = adresse('perdu')
  const envoyer = courrier.envoyer
  courrier.envoyer = async () => {
    throw Object.assign(new Error('Mailgun : 500'), { code: 'courrier-non-envoye' })
  }
  const silence = console.error
  console.error = () => {}
  try {
    const r = await appel('POST', `/api/documents/${doc.id}/acces`, {
      cookie: paule.cookie,
      corps: { courriel: a, role: 'lecteur' },
    })
    assert.equal(r.statut, 502)
    assert.equal(r.json.code, 'courrier-non-envoye')
  } finally {
    courrier.envoyer = envoyer
    console.error = silence
  }
  assert.deepEqual(await comptes.invitationsDuDocument(doc.id), [], 'aucune entrée « en attente » orpheline')
})

test('renvoyer une invitation en attente : un nouveau courrier et un nouveau lien ; inconnue : 404 (18/11/2026)', async () => {
  const paule = await personne('Paule renvoi')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: {} })
  const a = adresse('relance')
  await appel('POST', `/api/documents/${doc.id}/acces`, {
    cookie: paule.cookie,
    corps: { courriel: a, role: 'lecteur' },
  })
  const avant = courrier.envoyes.length
  const lien1 = dernierLien(a)
  const r = await appel('POST', `/api/documents/${doc.id}/invitations/${encodeURIComponent(a)}`, {
    cookie: paule.cookie,
  })
  assert.equal(r.statut, 200)
  assert.equal(courrier.envoyes.length, avant + 1)
  assert.notEqual(dernierLien(a), lien1, 'un nouveau lien')
  const s = await suivre(dernierLien(a))
  assert.equal(s.statut, 200)
  assert.equal(
    (
      await appel('POST', `/api/documents/${doc.id}/invitations/${encodeURIComponent(adresse('x'))}`, {
        cookie: paule.cookie,
      })
    ).statut,
    404,
  )
  const lecteur = await personne('Lecteur renvoi')
  await comptes.donnerAcces(doc.id, lecteur.id, 'lecteur', paule.id)
  const refus = await appel('POST', `/api/documents/${doc.id}/invitations/${encodeURIComponent(a)}`, {
    cookie: lecteur.cookie,
  })
  assert.equal(refus.statut, 403, 'sans droit d’inviter, pas de renvoi')
})

test('renvoyer une invitation « propriétaire » demande le droit de la donner (audit complet du 21/12/2026)', async () => {
  const paule = await personne('Paule renvoi propriétaire')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: {} })
  const a = adresse('future-proprietaire')
  const r = await appel('POST', `/api/documents/${doc.id}/acces`, {
    cookie: paule.cookie,
    corps: { courriel: a, role: 'proprietaire' },
  })
  assert.equal(r.statut, 200)
  const edith = await personne('Édith renvoi')
  await comptes.donnerAcces(doc.id, edith.id, 'editeur', paule.id)
  const avant = courrier.envoyes.length
  const refus = await appel('POST', `/api/documents/${doc.id}/invitations/${encodeURIComponent(a)}`, {
    cookie: edith.cookie,
  })
  assert.deepEqual([refus.statut, refus.json.code], [403, 'droit-insuffisant'])
  assert.equal(courrier.envoyes.length, avant, 'aucun courrier')
  const ok = await appel('POST', `/api/documents/${doc.id}/invitations/${encodeURIComponent(a)}`, {
    cookie: paule.cookie,
  })
  assert.equal(ok.statut, 200, 'la propriétaire peut la renvoyer')
})

test('plafond : au-delà de 30 courriers de partage dans l’heure, 429 (18/11/2026)', async () => {
  const paule = await personne('Paule plafond')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: {} })
  for (let i = 0; i < 30; i++) {
    const r = await appel('POST', `/api/documents/${doc.id}/acces`, {
      cookie: paule.cookie,
      corps: { courriel: adresse(`p${i}`), role: 'lecteur' },
    })
    assert.equal(r.statut, 200, `courrier ${i + 1}`)
  }
  const trop = await appel('POST', `/api/documents/${doc.id}/acces`, {
    cookie: paule.cookie,
    corps: { courriel: adresse('trop'), role: 'lecteur' },
  })
  assert.equal(trop.statut, 429)
  assert.equal(trop.json.code, 'trop-d-invitations')
  // Une personne ordinaire reste plafonnée, même vers une adresse d'essai (audit partiel du 19/11/2026).
  const versEssai = await appel('POST', `/api/documents/${doc.id}/acces`, {
    cookie: paule.cookie,
    corps: { courriel: 'abc123@essai.amend.invalid', role: 'lecteur' },
  })
  assert.equal(versEssai.statut, 429)
})

test('plafond : les partages d’un compte d’essai vers des adresses d’essai n’en relèvent pas (recette en ligne, 19/11/2026)', async () => {
  const essai = await personneDEssai(`Essai ${randomUUID().slice(0, 8)}`)
  const partager = (chemin, courriel, role) =>
    appel('POST', chemin, { cookie: essai.cookie, corps: { courriel, role } })
  const { json: doc } = await appel('POST', '/api/documents', { cookie: essai.cookie, corps: {} })
  const vers = (i) => `${randomUUID().slice(0, 8)}${i}@essai.amend.invalid`
  // Plus de trente partages vers des adresses d'essai : aucun refus, et aucun n'est compté.
  for (let i = 0; i < 35; i++)
    assert.equal((await partager(`/api/documents/${doc.id}/acces`, vers(i), 'lecteur')).statut, 200, `partage ${i + 1}`)
  // Une équipe de même.
  const { json: equipe } = await appel('POST', '/api/equipes', { cookie: essai.cookie, corps: { nom: 'Recette' } })
  assert.equal((await partager(`/api/equipes/${equipe.id}/membres`, vers('e'), 'correcteur')).statut, 200)
  // Vers de vraies adresses, le compte d'essai a ses trente courriers entiers, puis il est plafonné comme tout le monde.
  for (let i = 0; i < 30; i++)
    assert.equal((await partager(`/api/documents/${doc.id}/acces`, adresse(`r${i}`), 'lecteur')).statut, 200)
  assert.equal((await partager(`/api/documents/${doc.id}/acces`, adresse('trop'), 'lecteur')).statut, 429)
})

test('mes documents : créés par moi et partagés avec moi, avec mon rôle', async () => {
  const paule = await personne('Paule')
  const bruno = await personne('Bruno')
  const { json: d1 } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: { titre: 'Un' } })
  await appel('POST', '/api/dev/acces', {
    cookie: paule.cookie,
    corps: { document: d1.id, personne: bruno.id, role: 'lecteur' },
  })
  const liste = await appel('GET', '/api/documents', { cookie: bruno.cookie })
  const vu = liste.json.documents.find((d) => d.id === d1.id)
  assert.deepEqual(
    { titre: vu.titre, role: vu.role, section: vu.section },
    { titre: 'Un', role: 'lecteur', section: 'partage' },
  )
  const chezPaule = (await appel('GET', '/api/documents', { cookie: paule.cookie })).json.documents
  assert.deepEqual(
    chezPaule.filter((d) => d.id === d1.id).map((d) => [d.section, d.dossier]),
    [['mes-documents', null]],
  )
  assert.equal((await appel('GET', '/api/documents')).statut, 401)
})

test('dossiers : créer, ranger un document, renommer, déplacer sans boucle, supprimer seulement vide', async () => {
  const paule = await personne('Paule')
  const bruno = await personne('Bruno')
  const c = { cookie: paule.cookie }
  const { json: livres } = await appel('POST', '/api/dossiers', { ...c, corps: { nom: '  Livres ' } })
  const { json: essais } = await appel('POST', '/api/dossiers', { ...c, corps: { nom: 'Essais', parent: livres.id } })
  assert.equal((await appel('POST', '/api/dossiers', { ...c, corps: { nom: '' } })).json.code, 'nom-vide')
  const autre = await appel('POST', '/api/dossiers', { cookie: bruno.cookie, corps: { nom: 'X', parent: livres.id } })
  assert.equal(autre.statut, 404, 'pas dans le dossier d’un autre')
  const { json: doc } = await appel('POST', '/api/documents', { ...c, corps: { titre: 'Gare', dossier: essais.id } })
  let vue = (await appel('GET', '/api/documents', c)).json
  const miens = (l) => l.filter((d) => [livres.id, essais.id].includes(d.id))
  assert.deepEqual(
    miens(vue.dossiers).map((d) => [d.nom, d.parent]),
    [
      ['Essais', livres.id],
      ['Livres', null],
    ],
  )
  assert.equal(vue.documents.find((d) => d.id === doc.id).dossier, essais.id)
  // Ranger : le propriétaire seul ; un dossier à lui.
  await appel('PUT', `/api/documents/${doc.id}/dossier`, { ...c, corps: { dossier: livres.id } })
  vue = (await appel('GET', '/api/documents', c)).json
  assert.equal(vue.documents.find((d) => d.id === doc.id).dossier, livres.id)
  await appel('POST', '/api/dev/acces', { ...c, corps: { document: doc.id, personne: bruno.id, role: 'editeur' } })
  const range = (qui, dossier) =>
    appel('PUT', `/api/documents/${doc.id}/dossier`, { cookie: qui.cookie, corps: { dossier } })
  assert.equal((await range(bruno, null)).statut, 403)
  const { json: aBruno } = await appel('POST', '/api/dossiers', { cookie: bruno.cookie, corps: { nom: 'B' } })
  assert.equal((await range(paule, aBruno.id)).statut, 404)
  // Renommer, déplacer.
  await appel('PUT', `/api/dossiers/${essais.id}`, { ...c, corps: { nom: 'Récits' } })
  const boucle = await appel('PUT', `/api/dossiers/${livres.id}`, { ...c, corps: { parent: essais.id } })
  assert.deepEqual([boucle.statut, boucle.json.code], [409, 'deplacement-circulaire'])
  assert.equal((await appel('PUT', `/api/dossiers/${essais.id}`, { ...c, corps: { parent: null } })).statut, 200)
  vue = (await appel('GET', '/api/documents', c)).json
  assert.deepEqual(
    vue.dossiers.find((d) => d.id === essais.id),
    { id: essais.id, nom: 'Récits', parent: null },
  )
  assert.equal(
    (await appel('PUT', `/api/dossiers/${essais.id}`, { cookie: bruno.cookie, corps: { nom: 'Z' } })).statut,
    404,
  )
  // Supprimer : seulement vide.
  const plein = await appel('DELETE', `/api/dossiers/${livres.id}`, c)
  assert.deepEqual([plein.statut, plein.json.code], [409, 'dossier-non-vide'])
  await range(paule, null)
  assert.equal((await appel('DELETE', `/api/dossiers/${livres.id}`, c)).statut, 200)
  assert.equal((await appel('DELETE', `/api/dossiers/${essais.id}`, c)).statut, 200)
  assert.deepEqual(miens((await appel('GET', '/api/documents', c)).json.dossiers), [])
})

test('partagé avec moi : qui me l’a partagé ; me retirer, sauf le dernier propriétaire', async () => {
  const paule = await personne('Paule')
  const a = adresse('lea')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: { titre: 'Note' } })
  await appel('POST', `/api/documents/${doc.id}/acces`, {
    cookie: paule.cookie,
    corps: { courriel: a, role: 'lecteur' },
  })
  const lea = { cookie: (await suivre(dernierLien(a))).cookie }
  const vu = (await appel('GET', '/api/documents', lea)).json.documents.find((d) => d.id === doc.id)
  assert.equal(vu.section, 'partage')
  assert.equal(vu.partagePar.nom, 'Paule', 'l’auteur de l’invitation, gardé à la connexion')
  assert.equal(vu.parLien, false)
  assert.ok(Number.isFinite(vu.partageLe))
  assert.equal((await appel('DELETE', `/api/documents/${doc.id}/moi`, lea)).statut, 200)
  assert.ok(!(await appel('GET', '/api/documents', lea)).json.documents.some((d) => d.id === doc.id))
  const dernier = await appel('DELETE', `/api/documents/${doc.id}/moi`, { cookie: paule.cookie })
  assert.deepEqual([dernier.statut, dernier.json.code], [409, 'dernier-proprietaire'])
})

test('un propriétaire qui part : le document passe dans Mes documents d’un autre propriétaire', async () => {
  const paule = await personne('Paule')
  const edith = await personne('Edith')
  const { json: dossier } = await appel('POST', '/api/dossiers', { cookie: paule.cookie, corps: { nom: 'P' } })
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: { dossier: dossier.id } })
  await appel('POST', '/api/dev/acces', {
    cookie: paule.cookie,
    corps: { document: doc.id, personne: edith.id, role: 'proprietaire' },
  })
  const vu = async (qui) =>
    (await appel('GET', '/api/documents', { cookie: qui.cookie })).json.documents.find((d) => d.id === doc.id)
  assert.equal((await vu(edith)).section, 'partage')
  assert.equal((await vu(edith)).partagePar.nom, 'Paule')
  assert.equal((await appel('DELETE', `/api/documents/${doc.id}/moi`, { cookie: paule.cookie })).statut, 200)
  assert.deepEqual([(await vu(edith)).section, (await vu(edith)).dossier], ['mes-documents', null])
  assert.equal(await vu(paule), undefined)
  // Le dossier de Paule est vide : il se supprime.
  assert.equal((await appel('DELETE', `/api/dossiers/${dossier.id}`, { cookie: paule.cookie })).statut, 200)
})

test('déplacer un dossier : un nom valide mais un parent refusé ne change rien', async () => {
  const paule = await personne('Paule')
  const c = { cookie: paule.cookie }
  const { json: a } = await appel('POST', '/api/dossiers', { ...c, corps: { nom: 'A' } })
  const { json: b } = await appel('POST', '/api/dossiers', { ...c, corps: { nom: 'B', parent: a.id } })
  const r = await appel('PUT', `/api/dossiers/${a.id}`, { ...c, corps: { nom: 'Nouveau', parent: b.id } })
  assert.equal(r.statut, 409)
  const vue = (await appel('GET', '/api/documents', c)).json.dossiers
  assert.deepEqual(
    vue.find((d) => d.id === a.id),
    { id: a.id, nom: 'A', parent: null },
  )
})

test('requêtes mal formées sur les accès : un refus propre, jamais une erreur interne (audit complet du 29/11/2026)', async () => {
  const paule = await personne('Paule')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: {} })
  // Un identifiant de personne qui n'en est pas un : personne, donc 404.
  for (const methode of ['PUT', 'DELETE'])
    assert.equal(
      (
        await appel(methode, `/api/documents/${doc.id}/acces/pas-un-uuid`, {
          cookie: paule.cookie,
          corps: { role: 'lecteur' },
        })
      ).statut,
      404,
      methode,
    )
  // Une adresse qui contient « % » : l'invitation se renvoie.
  const a = `cent%41pour-${randomUUID().slice(0, 8)}@exemple.fr`
  await appel('POST', `/api/documents/${doc.id}/acces`, {
    cookie: paule.cookie,
    corps: { courriel: a, role: 'lecteur' },
  })
  const r = await appel('POST', `/api/documents/${doc.id}/invitations/${encodeURIComponent(a)}`, {
    cookie: paule.cookie,
  })
  assert.equal(r.statut, 200)
})

test('plusieurs propriétaires : seul un propriétaire en nomme ; le dernier ne part pas', async () => {
  const paule = await personne('Paule')
  const edith = await personne('Edith')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: {} })
  await appel('POST', '/api/dev/acces', {
    cookie: paule.cookie,
    corps: { document: doc.id, personne: edith.id, role: 'editeur' },
  })
  assert.equal(
    (
      await appel('PUT', `/api/documents/${doc.id}/acces/${paule.id}`, {
        cookie: edith.cookie,
        corps: { role: 'lecteur' },
      })
    ).statut,
    403,
  )
  assert.equal(
    (await appel('DELETE', `/api/documents/${doc.id}/acces/${paule.id}`, { cookie: paule.cookie })).statut,
    409,
  )
  assert.equal(
    (
      await appel('PUT', `/api/documents/${doc.id}/acces/${edith.id}`, {
        cookie: paule.cookie,
        corps: { role: 'proprietaire' },
      })
    ).statut,
    200,
  )
  assert.equal(
    (await appel('DELETE', `/api/documents/${doc.id}/acces/${paule.id}`, { cookie: paule.cookie })).statut,
    200,
  )
  assert.equal(
    (await appel('GET', `/api/droits?document=${doc.id}`, { cookie: edith.cookie })).json.role,
    'proprietaire',
  )
  assert.equal((await appel('GET', `/api/droits?document=${doc.id}`, { cookie: paule.cookie })).statut, 404)
})

test('lien de partage : une personne connectée qui a le lien gagne son rôle ; une adresse nouvelle crée son compte ; lien fermé : plus rien', async () => {
  const paule = await personne('Paule')
  const lea = await personne('Léa')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: {} })
  assert.equal((await appel('GET', `/api/droits?document=${doc.id}`, { cookie: lea.cookie })).statut, 404)
  assert.equal(
    (await appel('PUT', `/api/documents/${doc.id}/lien`, { cookie: paule.cookie, corps: { role: 'proprietaire' } }))
      .statut,
    400,
  )
  assert.equal(
    (await appel('PUT', `/api/documents/${doc.id}/lien`, { cookie: paule.cookie, corps: { role: 'correcteur' } }))
      .statut,
    200,
  )
  assert.equal((await appel('GET', `/api/droits?document=${doc.id}`, { cookie: lea.cookie })).json.role, 'correcteur')
  // Une adresse inconnue venue par le lien reçoit un lien de connexion (compte vérifié par courriel).
  const a = adresse('nouvelle')
  await appel('POST', '/api/connexion', { corps: { courriel: a, document: doc.id } })
  const s = await suivre(dernierLien(a))
  assert.equal(s.document, doc.id)
  assert.equal((await appel('GET', `/api/droits?document=${doc.id}`, { cookie: s.cookie })).json.role, 'correcteur')
  // Sans session, rien (pas de connexion anonyme).
  assert.equal((await appel('GET', `/api/droits?document=${doc.id}`)).statut, 401)
  await appel('PUT', `/api/documents/${doc.id}/lien`, { cookie: paule.cookie, corps: { role: null } })
  assert.equal((await appel('GET', `/api/droits?document=${doc.id}`, { cookie: lea.cookie })).statut, 404)
})

test('corbeille (comme Docs) : le propriétaire seul ; le document disparaît pour tous, se restaure entier, s’efface pour de bon', async () => {
  const paule = await personne('Paule')
  const edith = await personne('Edith')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: { titre: 'Brouillon' } })
  await appel('POST', '/api/dev/acces', {
    cookie: paule.cookie,
    corps: { document: doc.id, personne: edith.id, role: 'editeur' },
  })
  await commentaires.creerFil(doc.id, paule.id, [{ type: 'paragraph', content: 'x' }])
  assert.equal((await appel('DELETE', `/api/documents/${doc.id}`, { cookie: edith.cookie })).statut, 403)
  assert.equal((await appel('DELETE', `/api/documents/${doc.id}`, { cookie: paule.cookie })).statut, 200)
  assert.ok(corbeille.includes(doc.id), 'mis à la corbeille dans y/hub (déconnexion)')
  assert.ok(!effaces.includes(doc.id), 'rien d’effacé')
  for (const p of [paule, edith]) {
    assert.equal((await appel('GET', `/api/droits?document=${doc.id}`, { cookie: p.cookie })).statut, 404)
    const ids = (await appel('GET', '/api/documents', { cookie: p.cookie })).json.documents.map((d) => d.id)
    assert.ok(!ids.includes(doc.id), 'plus listé')
  }
  // La corbeille : la propriétaire seule la voit, avec les jours restants.
  const vue = (await appel('GET', '/api/corbeille', { cookie: paule.cookie })).json.documents
  assert.deepEqual(
    vue.filter((d) => d.id === doc.id).map((d) => [d.titre, d.joursRestants]),
    [['Brouillon', 30]],
  )
  assert.deepEqual(
    (await appel('GET', '/api/corbeille', { cookie: edith.cookie })).json.documents.filter((d) => d.id === doc.id),
    [],
  )
  assert.equal((await appel('POST', `/api/corbeille/${doc.id}`, { cookie: edith.cookie })).statut, 404)
  // Restaurer : y/hub d'abord, puis le document revient avec ses accès et ses fils.
  assert.equal((await appel('POST', `/api/corbeille/${doc.id}`, { cookie: paule.cookie })).statut, 200)
  assert.ok(restaures.includes(doc.id))
  assert.equal((await appel('GET', `/api/droits?document=${doc.id}`, { cookie: edith.cookie })).statut, 200)
  assert.equal((await commentaires.fils(doc.id)).length, 1)
  assert.equal(
    (await appel('POST', `/api/corbeille/${doc.id}`, { cookie: paule.cookie })).statut,
    404,
    'plus dans la corbeille',
  )
  // Effacer pour de bon depuis la corbeille : y/hub et les commentaires suivent.
  await appel('DELETE', `/api/documents/${doc.id}`, { cookie: paule.cookie })
  assert.equal((await appel('DELETE', `/api/corbeille/${doc.id}`, { cookie: paule.cookie })).statut, 200)
  assert.ok(effaces.includes(doc.id), 'effacé dans y/hub')
  assert.deepEqual(await commentaires.fils(doc.id), [])
  assert.equal(await comptes.document(doc.id), null)
})

test('corbeille : purge après 30 jours ; un dossier dont le seul document est à la corbeille se supprime', async () => {
  const paule = await personne('Paule')
  const { json: dossier } = await appel('POST', '/api/dossiers', { cookie: paule.cookie, corps: { nom: 'Vieux' } })
  const { json: doc } = await appel('POST', '/api/documents', {
    cookie: paule.cookie,
    corps: { dossier: dossier.id },
  })
  await appel('DELETE', `/api/documents/${doc.id}`, { cookie: paule.cookie })
  assert.equal((await appel('DELETE', `/api/dossiers/${dossier.id}`, { cookie: paule.cookie })).statut, 200)
  // Le dossier effacé ne laisse pas de référence pendante (clé étrangère, audit du 11/11/2026).
  assert.equal((await comptes.document(doc.id)).dossier, null)
  // Une modification signalée pendant la corbeille ne change pas la date.
  const avant = (await comptes.document(doc.id)).modifieLe
  await comptes.noterModification(doc.id)
  assert.equal((await comptes.document(doc.id)).modifieLe, avant)
  await serveur.purgerCorbeille(Date.now() + 29 * 24 * 3600 * 1000)
  assert.ok(await comptes.document(doc.id), 'gardé avant 30 jours')
  await serveur.purgerCorbeille(Date.now() + 31 * 24 * 3600 * 1000)
  assert.equal(await comptes.document(doc.id), null, 'effacé après 30 jours')
  assert.ok(effaces.includes(doc.id))
})

test('corbeille : si y/hub n’efface pas le texte, le document y reste, et la purge suivante réessaie (27/12/2026)', async (t) => {
  t.mock.method(console, 'error', () => {})
  const paule = await personne('Paule')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: {} })
  await appel('DELETE', `/api/documents/${doc.id}`, { cookie: paule.cookie })
  effacementEchoue = true
  try {
    const r = await appel('DELETE', `/api/corbeille/${doc.id}`, { cookie: paule.cookie })
    assert.deepEqual([r.statut, r.json.code], [502, 'collaboration-indisponible'])
    await serveur.purgerCorbeille(Date.now() + 31 * 24 * 3600 * 1000)
    assert.ok(await comptes.document(doc.id), 'toujours à la corbeille')
  } finally {
    effacementEchoue = false
  }
  await serveur.purgerCorbeille(Date.now() + 31 * 24 * 3600 * 1000)
  assert.equal(await comptes.document(doc.id), null)
  assert.ok(effaces.includes(doc.id))
})

test('dupliquer (comme Docs) : qui lit ; « (copie) » ; à côté de l’original si l’on peut y écrire ; un échec ne laisse rien', async () => {
  const paule = await personne('Paule')
  const luc = await personne('Luc')
  const unique = randomUUID().slice(0, 8)
  const { json: dossier } = await appel('POST', '/api/dossiers', { cookie: paule.cookie, corps: { nom: 'Essais' } })
  const { json: doc } = await appel('POST', '/api/documents', {
    cookie: paule.cookie,
    corps: { titre: `La gare ${unique}`, dossier: dossier.id },
  })
  const r = await appel('POST', `/api/documents/${doc.id}/copie`, { cookie: paule.cookie })
  assert.equal(r.statut, 201)
  assert.deepEqual(copies.at(-1), [doc.id, r.json.id, paule.id])
  const copie = await comptes.document(r.json.id)
  assert.equal(copie.titre, `La gare ${unique} (copie)`)
  assert.equal(copie.dossier, dossier.id, 'à côté de l’original')
  // Un lecteur duplique dans ses propres documents, dont il est propriétaire.
  assert.equal((await appel('POST', `/api/documents/${doc.id}/copie`, { cookie: luc.cookie })).statut, 404)
  await appel('POST', '/api/dev/acces', {
    cookie: paule.cookie,
    corps: { document: doc.id, personne: luc.id, role: 'lecteur' },
  })
  const r2 = await appel('POST', `/api/documents/${doc.id}/copie`, { cookie: luc.cookie })
  const copie2 = await comptes.document(r2.json.id)
  assert.deepEqual([copie2.emplacement, copie2.dossier], [luc.id, null])
  assert.deepEqual(await comptes.rolesDe(r2.json.id, luc.id), ['proprietaire'])
  // y/hub refuse : la copie est défaite.
  copieEchoue = true
  const r3 = await appel('POST', `/api/documents/${doc.id}/copie`, { cookie: paule.cookie })
  copieEchoue = false
  assert.equal(r3.statut, 502)
  const titres = (await appel('GET', '/api/documents', { cookie: paule.cookie })).json.documents.map((d) => d.titre)
  assert.equal(titres.filter((x) => x === `La gare ${unique} (copie)`).length, 1)
})

test('date de modification : notée par y/hub (jeton interne seulement), rendue dans la liste', async () => {
  const paule = await personne('Paule')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: {} })
  const avant = (await appel('GET', '/api/documents', { cookie: paule.cookie })).json.documents.find(
    (d) => d.id === doc.id,
  )
  assert.equal(avant.modifieLe, avant.creeLe, 'jamais modifié : la date de création')
  assert.equal((await appel('POST', `/api/interne/modifie?document=${doc.id}`)).statut, 403)
  await new Promise((r) => setTimeout(r, 20))
  const ok = await appel('POST', `/api/interne/modifie?document=${doc.id}`, { entetes: { 'x-amend-interne': 'j' } })
  assert.equal(ok.statut, 200)
  const apres = (await appel('GET', '/api/documents', { cookie: paule.cookie })).json.documents.find(
    (d) => d.id === doc.id,
  )
  assert.ok(apres.modifieLe > avant.modifieLe)
})

test('liens de connexion limités par adresse', async () => {
  const a = adresse('pressee')
  await comptes.personneOuNouvelle(a)
  const statuts = []
  for (let i = 0; i < 7; i++) statuts.push((await appel('POST', '/api/connexion', { corps: { courriel: a } })).statut)
  assert.deepEqual(statuts.slice(-2), [429, 429])
})

test('liens de connexion : des demandes simultanées ne passent pas ensemble la limite (27/12/2026)', async () => {
  const a = adresse('impatiente')
  await comptes.personneOuNouvelle(a)
  const r = await Promise.all(
    Array.from({ length: 9 }, () => appel('POST', '/api/connexion', { corps: { courriel: a } })),
  )
  const partis = r.filter((x) => x.statut === 200).length
  // Un lien déjà en base et dont la demande finit compte un instant deux fois : jamais plus de cinq, parfois moins.
  assert.ok(partis >= 1 && partis <= 5, String(partis))
  assert.equal(r.filter((x) => x.statut === 429).length, 9 - partis)
})

test('origine : une requête qui modifie et vient d’ailleurs est refusée', async () => {
  const paule = await personne('Paule')
  for (const entetes of [{ origin: 'https://ailleurs.example' }, { 'sec-fetch-site': 'cross-site' }])
    assert.equal(
      (await appel('POST', '/api/documents', { cookie: paule.cookie, corps: {}, entetes })).statut,
      403,
      JSON.stringify(entetes),
    )
  assert.equal(
    (await appel('POST', '/api/documents', { cookie: paule.cookie, corps: {}, entetes: { origin: ADRESSE } })).statut,
    201,
  )
})

test('mon nom : changé, et la session le suit', async () => {
  const p = await personne('Ancien')
  const r = await appel('PUT', '/api/moi', { cookie: p.cookie, corps: { nom: 'Nouveau' } })
  assert.equal(r.statut, 200)
  const cookie = r.entetes.get('set-cookie').split(';')[0]
  assert.equal((await appel('GET', '/api/moi', { cookie })).json.nom, 'Nouveau')
  assert.equal((await appel('PUT', '/api/moi', { cookie, corps: { nom: '' } })).statut, 400)
})

test('favoris (comme Docs) : chacun les siens ; ni sans accès, ni par une autre méthode', async () => {
  const p = await personne('Paule')
  const x = await personne('Xavier')
  const doc = (await appel('POST', '/api/documents', { cookie: p.cookie, corps: {} })).json.id
  const favori = async (qui) =>
    (await appel('GET', '/api/documents', { cookie: qui.cookie })).json.documents.find((d) => d.id === doc)?.favori
  assert.equal(await favori(p), false)
  assert.equal((await appel('PUT', `/api/documents/${doc}/favori`, { cookie: p.cookie })).statut, 200)
  assert.equal(await favori(p), true)
  assert.equal(
    (await appel('PUT', `/api/documents/${doc}/favori`, { cookie: p.cookie })).statut,
    200,
    'deux fois : sans erreur',
  )
  assert.equal((await appel('PUT', `/api/documents/${doc}/favori`, { cookie: x.cookie })).statut, 404, 'sans accès')
  assert.equal((await appel('POST', `/api/documents/${doc}/favori`, { cookie: p.cookie })).statut, 405)
  assert.equal((await appel('DELETE', `/api/documents/${doc}/favori`, { cookie: p.cookie })).statut, 200)
  assert.equal(await favori(p), false)
})

test('images (comme Docs) : qui écrit ou suggère envoie ; qui lit voit ; le reste est refusé ; elles partent avec le document', async () => {
  const paule = await personne('Paule')
  const luc = await personne('Luc')
  const zoe = await personne('Zoé')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: {} })
  await appel('POST', '/api/dev/acces', {
    cookie: paule.cookie,
    corps: { document: doc.id, personne: luc.id, role: 'lecteur' },
  })
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])
  const envoyer = (cookie, corps) =>
    fetch(`${base}/api/documents/${doc.id}/images`, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/octet-stream' },
      body: corps,
    })
  const r = await envoyer(paule.cookie, png)
  assert.equal(r.status, 201)
  const { url } = await r.json()
  assert.match(url, new RegExp(`^/api/documents/${doc.id}/images/[0-9a-f]{32}\\.png$`))
  // Lire : qui lit le document ; le type vient des octets, jamais du navigateur.
  const lue = await fetch(`${base}${url}`, { headers: { cookie: luc.cookie } })
  assert.equal(lue.status, 200)
  assert.equal(lue.headers.get('content-type'), 'image/png')
  assert.deepEqual(Buffer.from(await lue.arrayBuffer()), png)
  assert.equal((await fetch(`${base}${url}`, { headers: { cookie: zoe.cookie } })).status, 404)
  assert.equal((await fetch(`${base}${url}`)).status, 401)
  // Envoyer : ni le lecteur, ni un type inconnu (SVG), ni une image trop lourde.
  assert.equal((await envoyer(luc.cookie, png)).status, 403)
  const svg = await envoyer(paule.cookie, Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'))
  assert.deepEqual([svg.status, (await svg.json()).code], [400, 'image-type-refuse'])
  const lourde = Buffer.alloc(5 * 1024 * 1024 + 1)
  png.copy(lourde)
  const trop = await envoyer(paule.cookie, lourde)
  assert.deepEqual([trop.status, (await trop.json()).code], [413, 'image-trop-lourde'])
  assert.equal(
    (await fetch(`${base}/api/documents/${doc.id}/images/..%2Fx.png`, { headers: { cookie: paule.cookie } })).status,
    404,
  )
  // Le document effacé emporte ses images.
  await appel('DELETE', `/api/documents/${doc.id}`, { cookie: paule.cookie })
  await appel('DELETE', `/api/corbeille/${doc.id}`, { cookie: paule.cookie })
  assert.equal(await comptes.image(doc.id, url.split('/').pop()), null)
})

test('une racine sans segment qui n’est pas « documents » ne rend pas la liste des documents', async () => {
  const paule = await personne('Paule')
  const r = await appel('GET', '/api/connexion', { cookie: paule.cookie })
  assert.deepEqual([r.statut, r.json], [404, { code: 'introuvable' }])
  assert.equal((await appel('GET', '/api/documents', { cookie: paule.cookie })).statut, 200)
})

test('images d’une copie (comme Docs) : qui lit la copie lit les images de la source ; elles survivent à l’effacement de la source', async () => {
  const paule = await personne('Paule')
  const luc = await personne('Luc')
  const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: { titre: 'Source' } })
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 7, 7, 7])
  const envoi = await fetch(`${base}/api/documents/${doc.id}/images`, {
    method: 'POST',
    headers: { cookie: paule.cookie, 'content-type': 'application/octet-stream' },
    body: png,
  })
  const { url } = await envoi.json()
  const lire = (cookie) => fetch(`${base}${url}`, { headers: { cookie } })
  const copie = (await appel('POST', `/api/documents/${doc.id}/copie`, { cookie: paule.cookie })).json.id
  // Luc ne lit que la copie : il voit l'image, dont l'adresse nomme la source.
  assert.equal((await lire(luc.cookie)).status, 404, 'sans accès à la copie : rien')
  await appel('POST', '/api/dev/acces', {
    cookie: paule.cookie,
    corps: { document: copie, personne: luc.id, role: 'lecteur' },
  })
  assert.equal((await lire(luc.cookie)).status, 200)
  // Une copie de la copie hérite aussi.
  const copie2 = (await appel('POST', `/api/documents/${copie}/copie`, { cookie: luc.cookie })).json.id
  // La source effacée pour de bon : l'image passe à une copie, à la même adresse.
  await appel('DELETE', `/api/documents/${doc.id}`, { cookie: paule.cookie })
  await appel('DELETE', `/api/corbeille/${doc.id}`, { cookie: paule.cookie })
  const lue = await lire(luc.cookie)
  assert.equal(lue.status, 200)
  assert.deepEqual(Buffer.from(await lue.arrayBuffer()), png)
  // La première copie effacée : la copie de Luc la garde encore.
  await appel('DELETE', `/api/documents/${copie}`, { cookie: paule.cookie })
  await appel('DELETE', `/api/corbeille/${copie}`, { cookie: paule.cookie })
  assert.equal((await lire(luc.cookie)).status, 200)
  assert.equal((await lire(paule.cookie)).status, 404, 'Paule ne lit plus aucun document qui la contient')
  // Le dernier document qui la contenait effacé : l'image part avec lui.
  await appel('DELETE', `/api/documents/${copie2}`, { cookie: luc.cookie })
  await appel('DELETE', `/api/corbeille/${copie2}`, { cookie: luc.cookie })
  assert.equal(await comptes.image(doc.id, url.split('/').pop()), null)
})

test('supprimer son compte (règle de la v1) : aperçu, refus, puis documents confiés, quittés, supprimés ; commentaires gardés', async () => {
  const marc = await personne(`Marc ${randomUUID().slice(0, 6)}`)
  const eve = await personne('Ève')
  const leo = await personne('Léo')
  const courrielDeMarc = (await comptes.personne(marc.id)).courriel
  const nouveau = async (titre) =>
    (await appel('POST', '/api/documents', { cookie: marc.cookie, corps: { titre } })).json.id
  const seul = await nouveau('Seul')
  const confie = await nouveau('Confié')
  const lu = await nouveau('Lu seulement')
  const donner = (doc, personneId, role) =>
    appel('POST', '/api/dev/acces', { cookie: marc.cookie, corps: { document: doc, personne: personneId, role } })
  await donner(confie, leo.id, 'lecteur')
  await donner(confie, eve.id, 'editeur')
  await donner(lu, leo.id, 'correcteur')
  await commentaires.creerFil(confie, marc.id, [{ type: 'paragraph', content: 'remarque' }])
  // Aperçu : « Lu seulement » n'a qu'un correcteur : refus.
  const apercu = (await appel('GET', '/api/moi/suppression', { cookie: marc.cookie })).json
  const sorts = Object.fromEntries(apercu.documents.map((d) => [d.titre, [d.sort, d.aNom ?? null]]))
  assert.deepEqual(sorts, { Seul: ['supprime', null], Confié: ['confie', 'Ève'], 'Lu seulement': ['refus', null] })
  assert.equal(apercu.peut, false)
  assert.equal(
    (await appel('DELETE', '/api/moi', { cookie: marc.cookie, corps: { courriel: courrielDeMarc } })).statut,
    409,
  )
  // Il confie lui-même le document au correcteur, puis confirme par son adresse.
  await donner(lu, leo.id, 'proprietaire')
  assert.equal(
    (await appel('DELETE', '/api/moi', { cookie: marc.cookie, corps: { courriel: 'autre@x.fr' } })).statut,
    400,
  )
  const r = await appel('DELETE', '/api/moi', { cookie: marc.cookie, corps: { courriel: courrielDeMarc } })
  assert.equal(r.statut, 200)
  assert.equal(await comptes.personne(marc.id), null)
  assert.equal(await comptes.document(seul), null, 'le document qu’il portait seul est supprimé')
  assert.deepEqual(await comptes.rolesDe(confie, eve.id), ['proprietaire'], 'confié à l’éditrice')
  assert.equal((await comptes.document(confie)).emplacement, eve.id, 'rangé chez elle')
  assert.deepEqual(await comptes.rolesDe(lu, leo.id), ['proprietaire'])
  assert.equal((await commentaires.fils(confie)).length, 1, 'ses commentaires restent, sans son nom')
  assert.equal((await appel('GET', '/api/documents', { cookie: marc.cookie })).statut, 401, 'sa session ne vaut plus')
})

test('document de bienvenue (02/12/2026, comme Docs) : copié une fois pour un nouveau compte ; un modèle absent n’empêche pas d’entrer', async (t) => {
  const paule = await personne('Paule')
  const { json: modele } = await appel('POST', '/api/documents', {
    cookie: paule.cookie,
    corps: { titre: 'Bienvenue sur amend.ink' },
  })
  // Le réglage est commun à toute la base : on le retire après l'essai.
  t.after(() => comptes.definirReglage('bienvenue.document', null))
  const inviter = async (a) => {
    const { json: doc } = await appel('POST', '/api/documents', { cookie: paule.cookie, corps: { titre: 'Partagé' } })
    await appel('POST', `/api/documents/${doc.id}/acces`, {
      cookie: paule.cookie,
      corps: { courriel: a, role: 'lecteur' },
    })
  }
  // Une adresse invitée entre : demande d'un lien, puis le lien suivi comme la page le fait.
  const entrer = async (a) => {
    await appel('POST', '/api/connexion', { corps: { courriel: a } })
    assert.equal((await suivre(dernierLien(a))).statut, 200)
  }
  await comptes.definirReglage('bienvenue.document', modele.id)
  const avant = copies.length
  const a = adresse('nouvelle')
  await inviter(a)
  await entrer(a)
  const nouvelle = await comptes.personneParCourriel(a)
  assert.equal(copies.length, avant + 1)
  const [source, cible, pour] = copies.at(-1)
  assert.deepEqual([source, pour], [modele.id, nouvelle.id])
  const copie = await comptes.document(cible)
  assert.deepEqual([copie.titre, copie.creePar, copie.equipe ?? null], ['Bienvenue sur amend.ink', nouvelle.id, null])
  // Une seconde connexion n'en donne pas une seconde.
  await entrer(a)
  assert.equal(copies.length, avant + 1)
  // Un modèle introuvable : on entre quand même, et le journal le dit.
  await comptes.definirReglage('bienvenue.document', randomUUID())
  const a2 = adresse('nouvelle-sans-modele')
  await inviter(a2)
  await entrer(a2)
  assert.equal(copies.length, avant + 1)
  const journal = await comptes.journal(Date.now() - 60_000)
  assert.ok(journal.some((j) => j.code === 'bienvenue-introuvable'))
})
