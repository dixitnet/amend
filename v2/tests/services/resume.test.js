// T3 : le résumé du matin contre PostgreSQL (Sylvain, 30/12/2026) : qui le reçoit, ce qu'il annonce, une seule
// fois ; le réglage et le lien d'arrêt. Les courriers sont gardés en mémoire ; y/hub est simulé.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { preparerServices, POSTGRES } from '../../exploitation/dev/pile.mjs'
import { creerServeur } from '../../application/serveur/index.js'
import { creerJeton } from '../../application/serveur/session.js'
import { ouvrirComptes } from '../../adaptateurs/postgres/comptes.js'
import { ouvrirCommentaires } from '../../adaptateurs/postgres/index.js'
import { creerCourrier } from '../../adaptateurs/courrier/index.js'
import { ecrireBlocs, suggererRemplacements, blocsATexteDe } from '../../adaptateurs/blocknote/serveur.js'

const SECRET = 's'.repeat(32)
const ADRESSE = 'https://essai.amend.ink'
const JOUR = 24 * 3600 * 1000
const courrier = creerCourrier({ expediteur: 'amend.ink <x@y.fr>', journalComplet: false })
let comptes, commentaires, serveur, base
/** Un lundi à 8 h 30 (Paris, hiver ou été : 6 h 30 ou 7 h 30 UTC, selon le mois), après maintenant. */
let lundi = Date.now() + JOUR
const texte = ecrireBlocs([{ type: 'paragraph', content: 'Il faisait nuit.' }])
const bloc = blocsATexteDe(texte)[0]
const cote = suggererRemplacements(texte, null, [{ blocId: bloc.id, debut: 11, fin: 15, apres: 'calme' }])

before(async () => {
  preparerServices()
  comptes = await ouvrirComptes(POSTGRES)
  commentaires = await ouvrirCommentaires(POSTGRES)
  serveur = creerServeur(
    { secret: SECRET, jetonInterne: 'j', collaboration: 'ws://x', statique: '/x', adresse: ADRESSE },
    {
      comptes,
      commentaires,
      courrier,
      collaboration: { lireTexte: async () => texte, lireSuggestions: async () => cote.mise },
    },
  )
  await new Promise((r) => serveur.listen(0, '127.0.0.1', r))
  base = `http://127.0.0.1:${serveur.address().port}`
  while (new Date(lundi).getUTCDay() !== 1) lundi += JOUR
  const heure = Number(
    new Intl.DateTimeFormat('en', { timeZone: 'Europe/Paris', hour: '2-digit', hourCycle: 'h23' }).format(lundi),
  )
  lundi = lundi - (heure - 8) * 3600 * 1000
})
after(async () => {
  await comptes?.definirReglage('resume.dernier', null)
  serveur?.close()
  await comptes?.fermer()
  await commentaires?.fermer()
})

async function personne(nom) {
  const p = await comptes.personneOuNouvelle(`${nom.toLowerCase()}-${randomUUID().slice(0, 8)}@exemple.fr`)
  await comptes.definirNom(p.id, nom)
  return { ...p, cookie: `amend2_session=${creerJeton(SECRET, { id: p.id, nom }, Date.now() + 1000)}` }
}
const appel = (methode, chemin, cookie, corps) =>
  fetch(`${base}${chemin}`, {
    method: methode,
    redirect: 'manual',
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: corps === undefined ? undefined : JSON.stringify(corps),
  })
const commenter = (doc, p) => commentaires.creerFil(doc, p.id ?? p, [{ type: 'paragraph', content: [] }])
/** Le résumé envoyé `maintenant`, tout ce qui précède n'étant pas encore annoncé ; les courriers reçus par `p`. */
async function resumer(p, depuis = Date.now() - 60_000, maintenant = lundi) {
  await comptes.definirReglage('resume.dernier', depuis)
  const avant = courrier.envoyes.length
  await serveur.envoyerResume(maintenant)
  return courrier.envoyes.slice(avant).filter((m) => m.a === p.courriel)
}

test('un seul courriel, tous documents réunis, aux propriétaires et aux éditeurs ; rien deux fois', async () => {
  const [paule, claire, marc, colin] = await Promise.all(['Paule', 'Claire', 'Marc', 'Colin'].map(personne))
  const [un, deux] = [randomUUID(), randomUUID()]
  await comptes.creerDocument(un, paule.id, 'La traversée', null)
  await comptes.creerDocument(deux, paule.id, 'Le carnet', null)
  await comptes.donnerAcces(un, claire.id, 'editeur')
  await comptes.donnerAcces(un, marc.id, 'editeur')
  await comptes.donnerAcces(un, colin.id, 'correcteur')
  await commenter(un, claire)
  await commenter(un, marc)
  await commenter(un, 'margo')
  await commenter(un, paule)
  await commenter(deux, claire)
  const resolu = await commenter(deux, claire)
  await commentaires.resoudre(resolu.id, true, claire.id)

  const [m, ...reste] = await resumer(paule)
  assert.equal(reste.length, 0, 'un seul courriel')
  assert.equal(m.sujet, '3 nouveaux commentaires sur 2 documents')
  assert.match(
    m.texte,
    /«\u00A0La traversée\u00A0»\u00A0: 2 commentaires, de Claire et Marc, et 1 correction proposée dans le texte\./,
  )
  assert.match(m.texte, /«\u00A0Le carnet\u00A0»\u00A0: 1 commentaire, de Claire/)
  assert.match(m.arret, /\/api\/resume\/arret\//)

  // La même fenêtre : l'éditeur reçoit ce que les autres ont écrit, le correcteur rien.
  const pour = (p) => courrier.envoyes.filter((x) => x.a === p.courriel)
  assert.equal(pour(claire)[0].sujet, '2 nouveaux commentaires sur 1 document')
  assert.equal(pour(colin).length, 0)

  // Le même jour, puis le lendemain sans rien de nouveau : aucun rappel.
  const n = courrier.envoyes.length
  assert.equal(await serveur.envoyerResume(lundi + 900_000), 0)
  await serveur.envoyerResume(lundi + JOUR)
  assert.equal(courrier.envoyes.slice(n).filter((x) => x.a === paule.courriel).length, 0)

  // Une visite efface ce qui a été vu, un document à la corbeille ne compte plus.
  assert.equal((await appel('POST', `/api/documents/${un}/visite`, paule.cookie)).status, 200)
  assert.equal((await resumer(paule))[0].sujet, '1 nouveau commentaire sur 1 document')
  await comptes.mettreALaCorbeille(deux, true)
  assert.equal((await resumer(paule)).length, 0)
})

test('par l’équipe : ses éditeurs le reçoivent ; qui n’est passé que par le lien, non', async () => {
  const [paule, edith, luc] = await Promise.all(['Paule', 'Edith', 'Luc'].map(personne))
  const equipe = await comptes.creerEquipe('Éditions', paule.id)
  await comptes.modifierMembre(equipe.id ?? equipe, edith.id, 'editeur')
  const doc = randomUUID()
  await comptes.creerDocumentEquipe(doc, equipe.id ?? equipe, paule.id, 'Collectif')
  await comptes.definirRoleLien(doc, 'editeur')
  await comptes.noterPassageParLien(doc, luc.id)
  await commenter(doc, paule)
  assert.equal((await resumer(edith)).length, 1)
  assert.equal(courrier.envoyes.filter((m) => m.a === luc.courriel).length, 0)
})

test('ne plus le recevoir : par Mon compte, ou par le lien du courriel, sans connexion', async () => {
  const [paule, claire] = await Promise.all(['Paule', 'Claire'].map(personne))
  const doc = randomUUID()
  await comptes.creerDocument(doc, paule.id, 'La gare', null)
  await commenter(doc, claire)
  const [m] = await resumer(paule)
  const chemin = new URL(m.arret).pathname
  // Une messagerie qui visite le lien ne change rien.
  const visite = await appel('GET', chemin)
  assert.equal(visite.status, 303)
  assert.match(visite.headers.get('location'), /^\/#\/resume\/arret\//)
  const voulu = async () => (await (await appel('GET', '/api/moi/resume', paule.cookie)).json()).voulu
  assert.equal(await voulu(), true)
  assert.equal((await appel('POST', chemin)).status, 200)
  assert.equal(await voulu(), false)
  assert.equal((await resumer(paule)).length, 0)
  assert.equal((await appel('PUT', '/api/moi/resume', paule.cookie, { voulu: true })).status, 200)
  assert.equal((await resumer(paule)).length, 1)
  // Un jeton d'une autre personne, un réglage illisible, une visite sans droit.
  const autre = `${claire.id}.${chemin.split('.').pop()}`
  assert.equal((await appel('POST', `/api/resume/arret/${autre}`)).status, 400)
  assert.equal((await appel('PUT', '/api/moi/resume', paule.cookie, { voulu: 'non' })).status, 400)
  assert.equal((await appel('POST', `/api/documents/${doc}/visite`, claire.cookie)).status, 404)
  assert.equal((await appel('POST', `/api/documents/${doc}/visite`)).status, 401)
})
