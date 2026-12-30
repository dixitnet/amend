// Le résumé du matin (Sylvain, 30/12/2026) : un seul courriel par jour au plus, du lundi au vendredi, pour les
// propriétaires et les éditeurs, quand d'autres ont commenté leurs documents depuis leur dernière visite. Ni
// relance ni urgence : un commentaire n'est annoncé qu'une fois. Règles pures, sans base ni courrier.
import { capacites } from './droits.js'
import { AGENTS } from './margo.js'

const FUSEAU = 'Europe/Paris'
/** Le résumé part à partir de 8 h ; un serveur revenu après midi attend le lendemain. */
const HEURE_DEBUT = 8
const HEURE_FIN = 12

/** Le jour (« 2026-12-30 »), l'heure et le jour de la semaine (0 : dimanche) d'un instant, à Paris. */
function aParis(ms) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: FUSEAU,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(ms))
      .map((x) => [x.type, x.value]),
  )
  const jour = `${p.year}-${p.month}-${p.day}`
  return { jour, heure: Number(p.hour), semaine: new Date(`${jour}T12:00:00Z`).getUTCDay() }
}

/** Est-ce le moment du résumé ? Un matin de semaine, si le dernier (`dernier`, ms) est d'un autre jour. */
export function heureDuResume(maintenant, dernier) {
  const { jour, heure, semaine } = aParis(maintenant)
  if (semaine === 0 || semaine === 6 || heure < HEURE_DEBUT || heure >= HEURE_FIN) return false
  return aParis(dernier).jour !== jour
}

/** Qui reçoit le résumé d'un document : qui peut en écrire le texte (propriétaires et éditeurs). */
export const recoitLeResume = (role) => capacites(role).includes('ecrire')

/**
 * Les commentaires à annoncer à une personne : écrits par d'autres, ni par Margo ni par Claude, après sa
 * dernière visite du document (`vuLe`, ms ; `null` : jamais ouvert).
 * @param {Array<{ auteur: string, creeLe: number }>} commentaires
 */
export const commentairesAAnnoncer = (commentaires, personne, vuLe) =>
  commentaires.filter((c) => c.auteur !== personne && !AGENTS.includes(c.auteur) && c.creeLe > (vuLe ?? 0))
