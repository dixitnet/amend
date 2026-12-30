// Dépôt des comptes : le résumé du matin (Sylvain, 30/12/2026) : la dernière visite de chacun sur chaque document,
// qui le reçoit, et la date du dernier envoi. Aucune règle ici : le domaine décide (`domaine/resume.js`).
import { estUuid } from './base.js'

const DERNIER = 'resume.dernier'

/** @param {any} sql  la connexion de `ouvrirBase` */
export function partiesResume(sql) {
  return {
    /** Cette personne voit ce document maintenant. */
    noterVisite: (personne, document) =>
      sql`insert into amend.visites (personne, document) values (${personne}, ${document})
          on conflict (personne, document) do update set vu_le = now()`.then(() => {}),
    /** Le résumé est-il voulu ? (oui, sauf refus) */
    async veutLeResume(id) {
      if (!estUuid(id)) return false
      const [p] = await sql`select resume from amend.personnes where id = ${id}`
      return p?.resume === true
    },
    /** Choisit de recevoir le résumé ou non ; faux si la personne n'existe pas. */
    async definirResume(id, voulu) {
      if (!estUuid(id)) return false
      return (await sql`update amend.personnes set resume = ${voulu} where id = ${id} returning id`).length === 1
    },
    /** Les personnes qui ont un accès à elles, ou par l'équipe, à ce document et veulent le résumé (qui n'est
     * passé que par le lien n'en est pas), avec leur dernière visite (ms, ou `null`). */
    async lecteursDuResume(document) {
      return (
        await sql`
          select p.id, p.courriel, v.vu_le from amend.personnes p
          left join amend.visites v on v.personne = p.id and v.document = ${document}
          where p.resume and p.id in (
            select a.personne from amend.acces a where a.document = ${document} and a.personne is not null
            union
            select m.personne from amend.membres m join amend.documents d on d.equipe = m.equipe where d.id = ${document}
          )`
      ).map((p) => ({ id: p.id, courriel: p.courriel, vuLe: p.vu_le?.getTime() ?? null }))
    },
    /** La date du dernier résumé (ms) ; au premier appel, `maintenant` : rien d'antérieur ne sera annoncé. */
    async dernierResume(maintenant) {
      await sql`insert into amend.reglages (cle, valeur) values (${DERNIER}, ${sql.json(maintenant)}) on conflict do nothing`
      const [r] = await sql`select valeur from amend.reglages where cle = ${DERNIER}`
      return Number(r.valeur)
    },
    /** Prend le résumé en charge : vrai pour un seul appel, même si deux serveurs se croisent. */
    prendreLeResume: async (dernier, maintenant) =>
      (
        await sql`update amend.reglages set valeur = ${sql.json(maintenant)}, modifie_le = now()
                  where cle = ${DERNIER} and valeur = ${sql.json(dernier)} returning cle`
      ).length === 1,
  }
}
