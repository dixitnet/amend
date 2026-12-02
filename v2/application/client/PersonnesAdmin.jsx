// Les personnes du back-office (Sylvain, 02/12/2026, « un écran pour suivre les utilisateurs et évaluer leur
// activité. Simple. ») : la recherche, et les lignes de `GET /api/admin/personnes` mises en forme pour le panneau.
// Comme l'administration des comptes de Docs (Django : adresse, nom, création, dernière connexion, recherche),
// avec en plus l'activité sur 30 jours, gardée dans notre base.
import { useState } from 'react'
import { PanneauPersonnes } from '../../design/index.js'
import { t } from './commun.js'

/** Les lignes montrées au plus : au-delà, la recherche les retrouve (une page qui reste légère). */
const LIGNES_MAX = 200

/** Les lignes dont l'adresse ou le nom contient le texte cherché (sans casse ni accents). */
function filtrer(personnes, recherche) {
  const plat = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase(t.langue)
  const cherche = plat(recherche.trim())
  return cherche ? personnes.filter((p) => plat(`${p.courriel} ${p.nom}`).includes(cherche)) : personnes
}

/** @param {{ donnees: { jours: number, personnes: Array<any> } }} props */
export function PersonnesInstance({ donnees }) {
  const [recherche, setRecherche] = useState('')
  const jour = new Intl.DateTimeFormat(t.langue, { dateStyle: 'medium' })
  const nombre = new Intl.NumberFormat(t.langue)
  const { jours } = donnees
  const trouvees = filtrer(donnees.personnes, recherche)
  const lignes = trouvees.slice(0, LIGNES_MAX).map((p) => ({
    cle: p.id,
    nom: p.nom,
    courriel: p.courriel,
    inscription: jour.format(p.inscription),
    activite: p.derniereActivite === null ? t('admin.utilisateurs.jamais') : jour.format(p.derniereActivite),
    crees: nombre.format(p.documentsCrees),
    ouverts: nombre.format(p.documentsOuverts),
    demandes: nombre.format(p.margoDemandes),
    signes: nombre.format(p.margoSignes),
  }))
  return (
    <PanneauPersonnes
      libelles={{
        note: t('admin.utilisateurs.note', { jours }),
        recherche: t('admin.utilisateurs.recherche'),
        aucune: t('admin.utilisateurs.aucune'),
        colonnes: {
          personne: t('admin.utilisateurs.colonnes.personne'),
          inscription: t('admin.utilisateurs.colonnes.inscription'),
          activite: t('admin.utilisateurs.colonnes.activite'),
          crees: t('admin.utilisateurs.colonnes.crees'),
          ouverts: t('admin.utilisateurs.colonnes.ouverts', { jours }),
          demandes: t('admin.utilisateurs.colonnes.demandes', { jours }),
          signes: t('admin.utilisateurs.colonnes.signes', { jours }),
        },
      }}
      suite={
        trouvees.length > lignes.length
          ? t('admin.utilisateurs.suite', { n: lignes.length, total: trouvees.length })
          : null
      }
      recherche={recherche}
      surRecherche={setRecherche}
      lignes={lignes}
    />
  )
}
