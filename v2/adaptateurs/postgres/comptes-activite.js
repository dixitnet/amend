// Dépôt des comptes : l'activité des personnes, pour le back-office (Sylvain, 02/12/2026, « un écran pour suivre
// les utilisateurs et évaluer leur activité. Simple. »). Une ligne par jour, par personne et par document ouvert,
// avec les demandes à Margo et les signes qu'elle a lus ; des nombres, jamais un mot d'un document. Docs garde la
// dernière connexion de chaque compte (`last_login`) et confie le reste à un outil extérieur ; ici, tout reste dans
// notre base. Aucune règle ici : les durées et ce qui compte comme « actif » sont dans le domaine.
import { estUuid } from './base.js'

/** @param {any} sql  la connexion de `ouvrirBase` */
export function partiesActivite(sql) {
  return {
    /** Note qu'une personne est venue ce `jour` (« 2026-12-02 »), sur un document (`''` : sans document). */
    async noterActivite(jour, personne, document = '') {
      if (!estUuid(personne)) return
      await sql.begin(async (tx) => {
        await tx`insert into amend.activite (jour, personne, document) values (${jour}::date, ${personne}, ${document})
                 on conflict (jour, personne, document) do nothing`
        await tx`update amend.personnes set derniere_activite = now() where id = ${personne}`
      })
    },
    /** Ajoute une demande à Margo, et les signes qu'elle a lus, à ce `jour` de cette personne sur ce document. */
    async noterMargo(jour, personne, document, signes) {
      if (!estUuid(personne)) return
      const n = Number.isSafeInteger(signes) && signes > 0 ? signes : 0
      await sql.begin(async (tx) => {
        await tx`insert into amend.activite (jour, personne, document, margo_demandes, margo_signes)
                 values (${jour}::date, ${personne}, ${document}, 1, ${n})
                 on conflict (jour, personne, document) do update set
                   margo_demandes = amend.activite.margo_demandes + 1,
                   margo_signes = amend.activite.margo_signes + excluded.margo_signes`
        await tx`update amend.personnes set derniere_activite = now() where id = ${personne}`
      })
    },
    /** Les signes lus par Margo pour une personne ce `jour` (« 2026-12-02 »), tous documents confondus. */
    async signesMargoDuJour(jour, personne) {
      if (!estUuid(personne)) return 0
      const [r] = await sql`select coalesce(sum(margo_signes), 0)::bigint as n from amend.activite
                            where jour = ${jour}::date and personne = ${personne}`
      return Number(r.n)
    },
    /**
     * Une ligne par personne (les comptes d'essai et de développement, en .invalid, à part), la plus récemment
     * active d'abord : inscription, dernière activité, documents créés (hors corbeille), et sur les `jours`
     * derniers jours, les documents ouverts, les demandes à Margo et les signes lus.
     */
    async activiteDesPersonnes(jours) {
      const lignes = await sql`
        select p.id, p.courriel, p.nom, p.cree_le, p.derniere_activite,
          (select count(*)::int from amend.documents d where d.cree_par = p.id and d.supprime_le is null) as crees,
          coalesce(a.ouverts, 0)::int as ouverts,
          coalesce(a.demandes, 0)::int as demandes,
          coalesce(a.signes, 0)::bigint as signes
        from amend.personnes p
        left join (
          select personne,
            count(distinct document) filter (where document <> '') as ouverts,
            sum(margo_demandes) as demandes,
            sum(margo_signes) as signes
          from amend.activite where jour > current_date - ${jours}::int
          group by personne
        ) a on a.personne = p.id
        where lower(p.courriel) not like '%.invalid'
        order by p.derniere_activite desc nulls last, p.cree_le desc`
      return lignes.map((l) => ({
        id: l.id,
        courriel: l.courriel,
        nom: l.nom ?? '',
        inscription: l.cree_le.getTime(),
        derniereActivite: l.derniere_activite ? l.derniere_activite.getTime() : null,
        documentsCrees: l.crees,
        documentsOuverts: l.ouverts,
        margoDemandes: l.demandes,
        margoSignes: Number(l.signes),
      }))
    },
    /** Efface l'activité des jours d'avant `avant` (ms) ; la dernière activité reste sur la personne. */
    purgerActivite: (avant) => sql`delete from amend.activite where jour < ${new Date(avant)}::date`.then(() => {}),
  }
}
