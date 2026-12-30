// « Rechercher et remplacer » dans le document ouvert (Sylvain, 30/12/2026), comme Docs : par le menu « … » ou par
// Ctrl/Cmd + F, à la place de la recherche du navigateur. En Lire et au format S, la recherche seule. En Corriger,
// chaque remplacement est une correction proposée.
import { useCallback, useEffect, useState } from 'react'
import { BarreRecherche, montrerMessage } from '../../design/index.js'
import { nfc, typographier, LANGUE_DOCUMENT_PAR_DEFAUT } from '../../domaine/index.js'
import { t } from './commun.js'

/** Au-delà, un passage sélectionné n'est pas ce qu'on cherche. */
const SELECTION_MAX_SIGNES = 100
const RIEN = { nombre: 0, rang: -1 }

/**
 * @param {{ controle: { current: any }, peutRemplacer: boolean, possible: boolean }} o  `possible` : faux quand
 *   l'éditeur montre autre chose que le texte (l'historique)
 * @returns {[any, () => void]}  la barre (ou `null`), et de quoi l'ouvrir
 */
export function useRecherche({ controle, peutRemplacer, possible }) {
  // Un nombre qui change à chaque ouverture demandée ; 0 : fermée.
  const [appel, setAppel] = useState(0)
  const [terme, setTerme] = useState('')
  const [par, setPar] = useState('')
  const [etat, setEtat] = useState(RIEN)
  const ouverte = appel > 0 && possible
  const outil = () => controle.current?.recherche

  const chercher = (texte) => {
    setTerme(texte)
    outil()?.chercher(texte)
  }
  const ouvrir = useCallback(() => {
    const outil = controle.current?.recherche
    if (!outil || !possible) return
    outil.surEtat(setEtat)
    const choisi = outil.selection()
    if (choisi && choisi.length <= SELECTION_MAX_SIGNES) setTerme(choisi)
    setAppel((n) => n + 1)
  }, [controle, possible])
  // À l'ouverture, le mot sélectionné, ou celui de la dernière recherche.
  useEffect(() => {
    if (ouverte && terme) outil()?.chercher(terme)
  }, [appel, ouverte])
  const fermer = () => {
    setAppel(0)
    setEtat(RIEN)
    outil()?.fermer()
  }
  // L'historique s'ouvre : la recherche se ferme.
  useEffect(() => {
    if (possible || !appel) return
    setAppel(0)
    setEtat(RIEN)
    outil()?.fermer()
  }, [possible, appel])

  useEffect(() => {
    const surTouche = (e) => {
      const raccourci = (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'f'
      // Dans une fenêtre (partage, export…), la recherche du navigateur garde sa place.
      if (!raccourci || !possible || e.target.closest?.('[role=dialog]')) return
      e.preventDefault()
      ouvrir()
    }
    document.addEventListener('keydown', surTouche, true)
    return () => document.removeEventListener('keydown', surTouche, true)
  }, [ouvrir, possible])

  if (!ouverte) return [null, ouvrir]
  // Le texte exporté doit être propre : ce qu'on met à la place suit la typographie de la frappe.
  const texte = () => typographier(nfc(par), { langue: LANGUE_DOCUMENT_PAR_DEFAUT })
  const direLaissees = (n) => montrerMessage(t('recherche.laissees', { n }), { erreur: true })
  const vide = etat.nombre === 0
  const barre = (
    <BarreRecherche
      libelles={{
        titre: t('recherche.titre'),
        rechercher: t('recherche.rechercher'),
        precedent: t('recherche.precedent'),
        suivant: t('recherche.suivant'),
        fermer: t('interface.fermer'),
      }}
      appel={appel}
      terme={terme}
      surTerme={chercher}
      rang={!terme ? '' : vide ? t('recherche.aucun') : t('recherche.rang', { rang: etat.rang + 1, n: etat.nombre })}
      vide={vide}
      surAller={(pas) => outil()?.aller(pas)}
      remplacer={
        peutRemplacer
          ? {
              libelle: t('recherche.remplacerPar'),
              valeur: par,
              surChange: setPar,
              un: t('recherche.remplacer'),
              tout: t('recherche.toutRemplacer'),
              surUn: () => {
                if (outil()?.remplacer(texte()) === false) direLaissees(1)
              },
              surTout: () => {
                const bilan = outil()?.toutRemplacer(texte())
                if (!bilan) return
                montrerMessage(t('recherche.remplacees', { n: bilan.remplacees }))
                if (bilan.laissees) direLaissees(bilan.laissees)
              },
            }
          : null
      }
      surFermer={fermer}
    />
  )
  return [barre, ouvrir]
}
