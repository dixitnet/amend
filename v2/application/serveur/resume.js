// Le résumé du matin (Sylvain, 30/12/2026) : son envoi, et les routes qui vont avec. Docs n'écrit que pour une
// mention « @ », aussitôt ; ici, un seul courriel par jour au plus, tous documents réunis (`domaine/resume.js`).
//
//   POST /api/documents/:doc/visite    la personne voit ce document (à l'ouverture, et en le quittant)
//   GET, PUT /api/moi/resume { voulu } le recevoir ou non
//   GET  /api/resume/arret/:jeton      le lien du courrier : renvoie à la page, sans rien changer
//   POST /api/resume/arret/:jeton      ne plus le recevoir, sans se connecter (aussi le bouton des messageries)
import { createHmac, timingSafeEqual } from 'node:crypto'
import {
  identifiantDocument,
  roleEffectif,
  heureDuResume,
  recoitLeResume,
  commentairesAAnnoncer,
} from '../../domaine/index.js'
import { creerTraducteur } from '../../i18n/index.js'
import { courrierAvecLien } from '../../adaptateurs/courrier/index.js'
import { htmlDuCourrier } from '../../design/courrier.js'
import { decoder } from './adresse.js'

const signer = (secret, id) => createHmac('sha256', secret).update(`resume:${id}`).digest('base64url')
/** Le jeton du lien d'arrêt : il ne sert qu'à cela, et n'expire pas (un vieux courrier doit pouvoir servir). */
export const jetonArret = (secret, id) => `${id}.${signer(secret, id)}`
function personneDuJeton(secret, jeton) {
  const [id, signature] = String(jeton).split('.')
  if (!id || !signature) return null
  const attendue = Buffer.from(signer(secret, id))
  const recue = Buffer.from(signature)
  return attendue.length === recue.length && timingSafeEqual(attendue, recue) ? id : null
}

/**
 * @param {object} o
 * @param {{ secret: string, adresse: string }} o.CONF
 * @param {any} o.comptes  le dépôt des comptes
 * @param {any} o.commentaires  le dépôt des commentaires, ou null
 * @param {{ envoyer: Function }} o.courrier
 * @param {any} o.collaboration  l'accès au texte et aux corrections (y/hub), ou null
 * @param {(req: any) => Promise<{ id: string } | null>} o.personneDe
 * @param {(docId: string, idPersonne: string) => Promise<string | null>} o.roleSur
 */
export function creerResume({
  CONF,
  comptes,
  commentaires,
  courrier,
  collaboration,
  personneDe,
  roleSur,
  json,
  lireCorps,
}) {
  const t = creerTraducteur('fr') // langue des courriers, comme les autres (comptes.js)

  /** Le nombre de corrections proposées dans un document ; 0 si on ne peut pas le lire (le résumé part quand même). */
  async function corrections(docId) {
    if (!collaboration) return 0
    try {
      const [texte, cote] = await Promise.all([collaboration.lireTexte(docId), collaboration.lireSuggestions(docId)])
      if (!cote?.length) return 0
      const { nombreDeCorrections } = await import('../../adaptateurs/blocknote/serveur.js')
      return nombreDeCorrections(texte, cote)
    } catch (e) {
      console.error('[resume] corrections illisibles :', e.code ?? e.message)
      return 0
    }
  }

  function composer(destinataire, documents, noms) {
    const n = documents.reduce((s, d) => s + d.commentaires.length, 0)
    const liste = new Intl.ListFormat(t.langue, { type: 'conjunction' })
    const lignes = documents.map((d) => {
      const auteurs = [...new Set(d.commentaires.map((c) => noms.get(c.auteur) ?? t('courriel.quelquun')))]
      return t('courriel.resume.document', {
        titre: d.titre || t('courriel.sansTitre'),
        n: d.commentaires.length,
        auteurs: liste.format(auteurs),
        corrections: d.corrections,
      })
    })
    const arret = `${CONF.adresse}/api/resume/arret/${jetonArret(CONF.secret, destinataire.id)}`
    const seul = documents.length === 1
    return {
      a: destinataire.courriel,
      sujet: t('courriel.resume.sujet', { n, documents: documents.length }),
      arret,
      ...courrierAvecLien({
        titre: t('courriel.resume.titre'),
        intro: t('courriel.resume.intro'),
        lignes,
        libelleLien: seul ? t('courriel.resume.lienDocument') : t('courriel.resume.lien'),
        lien: seul ? `${CONF.adresse}/#${encodeURIComponent(documents[0].id)}` : `${CONF.adresse}/`,
        apres: t('courriel.resume.apres'),
        arret: { libelle: t('courriel.resume.arret'), lien: arret },
        gabarit: (o) => htmlDuCourrier({ ...o, langue: t.langue, marque: t('application.nom') }),
      }),
    }
  }

  /**
   * Envoie le résumé si c'est l'heure ; rend le nombre de courriers partis. La date est prise avant l'envoi : un
   * arrêt au milieu fait manquer un résumé, jamais recevoir deux fois le même.
   */
  async function envoyer(maintenant = Date.now()) {
    if (!commentaires) return 0
    const dernier = await comptes.dernierResume(maintenant)
    if (!heureDuResume(maintenant, dernier) || !(await comptes.prendreLeResume(dernier, maintenant))) return 0
    const parDocument = Map.groupBy(await commentaires.nouveaux(dernier, maintenant), (c) => c.document)
    const parPersonne = new Map()
    for (const [id, nouveaux] of parDocument) {
      const doc = await comptes.document(id)
      if (!doc || doc.supprimeLe) continue
      let nombre = null
      for (const p of await comptes.lecteursDuResume(id)) {
        const siens = commentairesAAnnoncer(nouveaux, p.id, p.vuLe)
        if (!siens.length || !recoitLeResume(roleEffectif(await comptes.rolesDe(id, p.id)))) continue
        nombre ??= await corrections(id)
        if (!parPersonne.has(p.id)) parPersonne.set(p.id, { ...p, documents: [] })
        parPersonne.get(p.id).documents.push({ id, titre: doc.titre, commentaires: siens, corrections: nombre })
      }
    }
    const auteurs = [...new Set([...parDocument.values()].flat().map((c) => c.auteur))]
    const noms = new Map((await comptes.noms(auteurs)).filter((p) => p.nom).map((p) => [p.id, p.nom]))
    let partis = 0
    for (const { documents, ...p } of parPersonne.values())
      try {
        await courrier.envoyer(composer(p, documents, noms))
        partis++
      } catch (e) {
        console.error('[resume] courrier non envoyé :', e.code ?? e.message)
        await comptes.noter('erreur', 'resume-non-envoye').catch(() => {})
      }
    return partis
  }

  /** Rend `true` si la requête a été traitée (même par une erreur). */
  async function traiter(req, res, url) {
    const arret = /^\/api\/resume\/arret\/([^/]+)$/.exec(url.pathname)
    if (arret) {
      const jeton = decoder(arret[1])
      if (req.method === 'GET') {
        // Une messagerie qui visite les liens ne change rien : la page envoie le jeton (comme la connexion).
        res.writeHead(303, {
          location: `/#/resume/arret/${encodeURIComponent(jeton ?? '')}`,
          'cache-control': 'no-store',
        })
        return (res.end(), true)
      }
      if (req.method !== 'POST') return (json(res, 405, { code: 'methode-refusee' }), true)
      const id = personneDuJeton(CONF.secret, jeton)
      if (!id || !(await comptes.definirResume(id, false))) return (json(res, 400, { code: 'lien-invalide' }), true)
      return (json(res, 200, {}), true)
    }
    const visite = /^\/api\/documents\/([^/]+)\/visite$/.exec(url.pathname)
    const reglage = url.pathname === '/api/moi/resume'
    if (!visite && !reglage) return false
    if (!(visite ? ['POST'] : ['GET', 'PUT']).includes(req.method))
      return (json(res, 405, { code: 'methode-refusee' }), true)
    const p = await personneDe(req)
    if (!p) return (json(res, 401, { code: 'session-absente' }), true)
    if (reglage && req.method === 'GET') return (json(res, 200, { voulu: await comptes.veutLeResume(p.id) }), true)
    if (reglage) {
      const { voulu } = await lireCorps(req)
      if (typeof voulu !== 'boolean') return (json(res, 400, { code: 'requete-invalide' }), true)
      await comptes.definirResume(p.id, voulu)
      return (json(res, 200, { voulu }), true)
    }
    const doc = identifiantDocument(decoder(visite[1]))
    if (!doc.ok) return (json(res, 400, { code: doc.code }), true)
    if (!(await roleSur(doc.id, p.id))) return (json(res, 404, { code: 'document-introuvable' }), true)
    await comptes.noterVisite(p.id, doc.id)
    return (json(res, 200, {}), true)
  }

  return Object.assign(traiter, { envoyer })
}
