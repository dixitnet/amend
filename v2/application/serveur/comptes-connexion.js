// Les routes de la connexion par lien magique (ADR 0005) : envoi du lien par
// courriel, lien du courrier, ouverture de la session. Découpé de `comptes.js`
// sans changement de logique ; `ctx` porte les aides construites par `creerComptes`.
import {
  identifiantDocument,
  invitationValable,
  adresseCourriel,
  DUREE_LIEN_CONNEXION_MS,
  inscriptionPermise,
  FENETRE_INSCRIPTIONS_MS,
} from '../../domaine/index.js'

/** Le code montré quand un lien de connexion a servi ou expiré. */
const LIEN_INVALIDE = 'lien-invalide'

/** Liens de connexion envoyés au plus, par adresse, dans la fenêtre. */
const LIENS_MAX = 5
const FENETRE_LIENS_MS = 15 * 60 * 1000

/**
 * D'où vient la requête (comme la v1, \`origineDe\`) : derrière Caddy, la connexion est locale et l'adresse du
 * client est le premier maillon de X-Forwarded-For, que Caddy écrase. Une requête locale sans cet en-tête vient de
 * la machine elle-même (essais, développement : le serveur n'écoute que 127.0.0.1) : \`null\`, non comptée.
 */
function origineDe(req) {
  const ip = req.socket?.remoteAddress || 'inconnue'
  const locale = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1'
  if (!locale) return ip
  const transmis = req.headers['x-forwarded-for']
  return transmis ? String(transmis).split(',')[0].trim().slice(0, 64) || ip : null
}

/** Les demandes de lien pour des adresses sans compte, en mémoire (un seul processus ; un redémarrage les oublie). */
function creerCompteurInscriptions() {
  /** @type {Map<string, number[]>} */
  const parOrigine = new Map()
  let total = []
  const recents = (liste, depuis) => liste.filter((m) => m > depuis)
  return {
    /**
     * Rend \`true\` si la demande est permise, et la compte si elle vise une adresse nouvelle (\`nouvelle\`) ;
     * refusée, elle n'est pas comptée. Une origine qui a atteint sa limite est refusée pour toute adresse, connue
     * ou non : la réponse ne dit pas qui a un compte (audit du 02/12/2026).
     */
    essayer(origine, nouvelle, maintenant = Date.now()) {
      const depuis = maintenant - FENETRE_INSCRIPTIONS_MS
      total = recents(total, depuis)
      for (const [o, l] of parOrigine) {
        const r = recents(l, depuis)
        if (r.length) parOrigine.set(o, r)
        else parOrigine.delete(o)
      }
      const siens = parOrigine.get(origine) ?? []
      if (!inscriptionPermise({ parOrigine: siens.length, total: nouvelle ? total.length : 0 })) return false
      if (!nouvelle) return true
      parOrigine.set(origine, [...siens, maintenant])
      total.push(maintenant)
      return true
    },
  }
}

/** @param {any} ctx  les aides et dépendances de \`creerComptes\` */
export function creerConnexion(ctx) {
  const { comptes, lireCorps, json, t, err, ok, envoyerLien, cookieDeSession, offrirBienvenue } = ctx
  const inscriptions = creerCompteurInscriptions()
  /** Les demandes de lien en cours, par adresse : comptées avant toute attente, avec les liens déjà en base ;
   * sinon des demandes simultanées passeraient ensemble la limite (audit du 27/12/2026). */
  const liensEnCours = new Map()

  /** Envoie le lien de connexion, une fois la limite de l'adresse passée. */
  async function demanderUnLien(req, res, courriel, document) {
    // Une adresse sans compte compte parmi les inscriptions de l'heure (domaine). La limite totale, elle, ne
    // retient que les adresses nouvelles : quelqu'un qui l'atteindrait n'empêcherait pas les autres d'entrer.
    const origine = origineDe(req)
    if (origine !== null) {
      const nouvelle = (await comptes.personneParCourriel(courriel)) === null
      if (!inscriptions.essayer(origine, nouvelle)) return err(res, 429, 'trop-de-demandes')
    }
    const doc = document ? await comptes.document(document) : null
    try {
      await envoyerLien(courriel, doc ? doc.id : null, {
        dureeMs: DUREE_LIEN_CONNEXION_MS,
        sujet: t('courriel.connexion.sujet'),
        titre: t('courriel.connexion.titre'),
        intro: t('courriel.connexion.intro'),
        libelleLien: t('courriel.connexion.lien'),
      })
    } catch (e) {
      // Le courrier n'est pas parti : on le dit, comme pour une invitation (pas une erreur interne).
      if (e?.code !== 'courrier-non-envoye') throw e
      console.error('courrier de connexion :', e.message)
      return err(res, 502, 'courrier-non-envoye')
    }
    return ok(res)
  }

  /** Rend `undefined` quand la requête n'est pas une route de connexion. */
  async function connexion(req, res, racine, segments, methode) {
    // --- Connexion par lien magique (entrée libre : domaine) ---
    if (racine === 'connexion' && !segments.length && methode === 'POST') {
      const corps = await lireCorps(req)
      const a = adresseCourriel(corps.courriel)
      if (!a.ok) return err(res, 400, a.code)
      let document = null
      if (corps.document !== undefined && corps.document !== null) {
        const d = identifiantDocument(corps.document)
        if (!d.ok) return err(res, 400, d.code)
        document = d.id
      }
      const avant = liensEnCours.get(a.courriel) ?? 0
      liensEnCours.set(a.courriel, avant + 1)
      try {
        if ((await comptes.jetonsRecents(a.courriel, FENETRE_LIENS_MS)) + avant >= LIENS_MAX)
          return err(res, 429, 'trop-de-liens')
        return await demanderUnLien(req, res, a.courriel, document)
      } finally {
        const reste = liensEnCours.get(a.courriel) - 1
        if (reste) liensEnCours.set(a.courriel, reste)
        else liensEnCours.delete(a.courriel)
      }
    }
    // Le lien du courrier ne consomme rien : une passerelle de messagerie qui le
    // visite avant la personne ne le brûle pas. Il renvoie à la page, qui envoie
    // le jeton par POST (comme la v1, `/api/auth/verify` ; audit du 11/11/2026).
    if (racine === 'connexion' && segments.length === 1 && methode === 'GET') {
      res.writeHead(303, {
        location: `/#/connexion/${encodeURIComponent(segments[0])}`,
        'cache-control': 'no-store',
        'referrer-policy': 'no-referrer',
      })
      return (res.end(), true)
    }
    if (racine === 'connexion' && segments.length === 1 && methode === 'POST') {
      const j = await comptes.consommerJeton(segments[0])
      if (!j) return err(res, 400, LIEN_INVALIDE)
      const p = await comptes.personneOuNouvelle(j.courriel)
      // Un nouveau compte reçoit le document de bienvenue de l'instance (comme Docs, à la création du compte) ; la
      // création est connue par la même écriture, si bien que deux liens consommés ensemble n'en donnent qu'un.
      if (p.nouvelle) await offrirBienvenue(p.id).catch((e) => console.error('[serveur] bienvenue :', e.message))
      // Les invitations valables deviennent des accès (comme Docs, à la connexion). Le jeton est
      // déjà consommé : une invitation qui échoue est notée au journal et reste en place (elle
      // n'est retirée qu'une fois traitée), reprise à la connexion suivante, et la session
      // s'ouvre quand même (audit complet du 21/12/2026).
      const sansBloquer = (f) => f().catch((e) => console.error('[serveur] invitation à la connexion :', e.message))
      await sansBloquer(async () => {
        for (const i of await comptes.invitationsDe(j.courriel))
          await sansBloquer(async () => {
            // Le dépôt refuse de retirer son rôle au dernier propriétaire : une invitation
            // plus ancienne ne peut pas abaisser le rôle de qui tient seul le document.
            if (invitationValable(i.creeLe)) await comptes.donnerAcces(i.document, p.id, i.role, i.auteur)
            await comptes.retirerInvitation(i.document, j.courriel)
          })
      })
      // De même pour les invitations dans une équipe (étape 6d), sans baisser un rôle déjà donné.
      await sansBloquer(async () => {
        for (const i of await comptes.invitationsEquipeDe(j.courriel))
          await sansBloquer(async () => {
            if (invitationValable(i.creeLe) && !(await comptes.roleMembre(i.equipe, p.id)))
              await comptes.modifierMembre(i.equipe, p.id, i.role, i.auteur)
            await comptes.retirerInvitationEquipe(i.equipe, j.courriel)
          })
      })
      if (j.document && (await comptes.document(j.document))?.roleLien)
        await comptes.noterPassageParLien(j.document, p.id)
      return (
        json(
          res,
          200,
          { document: j.document ?? null },
          { 'set-cookie': cookieDeSession({ id: p.id, nom: p.nom ?? '' }) },
        ),
        true
      )
    }
  }

  return connexion
}
