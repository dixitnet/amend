// Ce que tous les écrans partagent : le traducteur (initialisé une seule fois, avant
// tout rendu), les appels JSON, les noms traduits et le compte du bandeau.
import {
  creerTraducteur,
  choisirLangue,
  libelleDuRole,
  libelleDuRoleEquipe,
  messageErreur,
  LANGUE_PSEUDO,
} from '../../i18n/index.js'
import { AUTEUR_MARGO, AUTEUR_CLAUDE } from '../../domaine/index.js'
import { couleurAuteur, avatarEnImage, COULEUR_AGENTS, montrerMessage } from '../../design/index.js'
import { nomsDe, appel } from './commentaires.js'
import { oublierFils } from './margo.js'

// La langue : celle demandée dans l'adresse (?langue=fr|en|pseudo, pour les
// essais et les captures), sinon celle du navigateur.
const demandee = new URLSearchParams(location.search).get('langue')
export const t = creerTraducteur(
  demandee === LANGUE_PSEUDO ? LANGUE_PSEUDO : choisirLangue([demandee, ...navigator.languages]),
)
document.documentElement.lang = t.langue
document.title = t('application.nom')

export const lireJson = (r) => r.json().catch(() => ({}))

/** La couleur d'un auteur (curseur, présence, corrections, cartes du volet) : celle de la personne, ou la
 * couleur réservée aux agents, Margo et Claude (Sylvain, 19/11/2026). */
export const couleurDe = (id) => (id === AUTEUR_MARGO || id === AUTEUR_CLAUDE ? COULEUR_AGENTS : couleurAuteur(id))

/** Les noms des personnes, et ceux des agents, Margo et Claude par le
 * connecteur (le serveur rend un code) ; chacun avec sa couleur, que BlockNote
 * donne à ses corrections dans le texte (`color` de ses utilisateurs). */
export const nomsAvecMargo = (ids) =>
  nomsDe(ids).then((l) =>
    l.map((p) => ({
      ...p,
      color: couleurDe(p.id),
      ...(p.id === AUTEUR_MARGO
        ? { username: t('interface.margo') }
        : p.id === AUTEUR_CLAUDE
          ? { username: t('interface.claude') }
          : {}),
    })),
  )

/** Les mêmes, pour BlockNote (commentaires, historique) : une personne dont le nom n'a pas pu être lu
 * (`/api/personnes` en panne, compte supprimé) s'affiche « Quelqu’un », pas son identifiant (comme Docs,
 * « Anonymous » ; audit complet du 04/12/2026, Client A5). Le volet des corrections garde
 * `nomsAvecMargo`, où l'identifiant rendu dit « nom à redemander ». Chacun avec ses initiales à sa couleur
 * (Sylvain, 30/12/2026). */
export const nomsPourLEditeur = (ids) =>
  nomsAvecMargo(ids).then((l) =>
    l.map((p) => {
      const username = p.username === p.id ? t('suggestions.auteurInconnu') : p.username
      return { ...p, username, avatarUrl: avatarEnImage(username, p.color) }
    }),
  )

export const envoyerJson = appel

/**
 * « Copier le lien » : l'adresse du document dans le presse-papiers. Rend
 * toujours une promesse de `{ copie, lien }` (jamais rejetée) : chaque appelant
 * garde sa façon de répondre, et redonne le lien à recopier si le
 * presse-papiers refuse (audit complet du 21/12/2026).
 */
export function copierLienDuDocument(docId) {
  const lien = `${location.origin}/#${encodeURIComponent(docId)}`
  return Promise.resolve(navigator.clipboard?.writeText(lien) ?? Promise.reject(new Error('presse-papiers absent')))
    .then(() => ({ copie: true, lien }))
    .catch(() => ({ copie: false, lien }))
}

/** Se déconnecter : la session est fermée côté serveur, les échanges avec Margo gardés dans l'onglet sont
 * effacés et la page repart de zéro. Un échec se dit, sans recharger : la page reviendrait connectée, sans un
 * mot, et la session resterait ouverte (audit complet du 27/12/2026). */
async function seDeconnecter() {
  try {
    await envoyerJson('POST', '/api/deconnexion')
  } catch (e) {
    montrerMessage(messageErreur(t, e.code || 'reseau'), { erreur: true })
    return
  }
  oublierFils()
  location.reload()
}

/** Les pages légales de l'instance, quand elle en a (mentions légales, confidentialité). */
export const liensLegaux = (config) =>
  [
    { cle: 'mentions', libelle: t('interface.mentions'), adresse: config?.mentions },
    { cle: 'confidentialite', libelle: t('interface.confidentialite'), adresse: config?.confidentialite },
  ].filter((l) => l.adresse)

/** Le compte, dans le bandeau : l'administration (administrateurs de
 * l'instance), l'aide quand l'instance en a une (pages statiques, lot du
 * 11/11/2026 ; comme le lien de documentation de Docs, `HelpMenu.tsx`) et un
 * seul « Se déconnecter » (Sylvain, 09/11/2026). */
export function compteDe(personne, config) {
  const sortir = seDeconnecter
  return {
    libelle: t('interface.compte'),
    nom: personne.nom,
    couleur: couleurAuteur(personne.id),
    actions: [
      // Ce qui est à la personne d'abord, les pages légales en dernier (Sylvain, 30/12/2026).
      {
        cle: 'compte',
        libelle: t('compte.titre'),
        picto: 'moi',
        surClic: () => (location.hash = '#/compte'),
      },
      ...(personne.admin === true
        ? [
            {
              cle: 'admin',
              libelle: t('admin.titre'),
              picto: 'administration',
              // Dans un nouvel onglet (Sylvain, 14/12/2026) : le document en cours reste ouvert.
              surClic: () => window.open(`${location.origin}${location.pathname}#/admin`, '_blank', 'noopener'),
            },
          ]
        : []),
      ...(config?.aide
        ? [
            {
              cle: 'aide',
              libelle: t('interface.aide'),
              picto: 'aide',
              surClic: () => window.open(config.aide, '_blank', 'noopener'),
            },
          ]
        : []),
      // Les pages légales (02/12/2026), comme le menu d'aide de Docs (\`legal_links\`).
      ...liensLegaux(config).map((l) => ({
        cle: l.cle,
        libelle: l.libelle,
        picto: 'nouvelOnglet',
        surClic: () => window.open(l.adresse, '_blank', 'noopener'),
      })),
      { cle: 'sortir', libelle: t('documents.deconnexion'), picto: 'deconnexion', surClic: sortir },
    ],
  }
}

/** Le bouton du volet gauche, dans le bandeau. */
export const boutonGauche = (volets) => ({
  libelle: t('telephone.planEtDocuments'),
  ouvert: volets.gauche,
  surClic: volets.basculerGauche,
})

export const nomDuRole = (role) => libelleDuRole(t, role)
export const nomDuRoleEquipe = (role) => libelleDuRoleEquipe(t, role)

/** Les noms des modèles de Margo (identifiants de l'adaptateur IA). */
const NOMS_MODELES = {
  'deepseek-v4.1-flash-1017': () => t('admin.modeles.deepseek'),
  'mistral-5-flash': () => t('admin.modeles.mistral5Flash'),
  'claude-sonnet-5-5': () => t('admin.modeles.sonnet'),
  'claude-haiku-5-5': () => t('admin.modeles.haiku'),
  'claude-fable-5-2': () => t('admin.modeles.fable'),
}
export const nomDuModele = (id) => NOMS_MODELES[id]?.() ?? id
