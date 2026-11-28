// La page d'essai du clavier (Sylvain, 28/11/2026) : `#/essai/clavier`. Un éditeur seul, que rien n'enregistre,
// pour juger sur un vrai téléphone la barre de mise en forme courte de l'étude
// (docs/v2-format-S-clavier-etude.md). Isolée : aucun document, aucun lien vers elle dans l'application.
import { useCallback, useMemo, useState } from 'react'
import { PageEssaiClavier, PictoDe } from '../../design/index.js'
import { EditeurDEssaiClavier } from '../../adaptateurs/blocknote/essaiClavier.jsx'
import { t } from './commun.js'
import { TEXTES_EDITEUR, useDefilementEnCours } from './aidesEdition.jsx'

const texte = (cle) => ({ type: 'text', text: cle, styles: {} })
const paragraphe = (contenu) => ({ type: 'paragraph', content: [texte(contenu)] })

export function EssaiClavier() {
  const [enEcriture, setEnEcriture] = useState(false)
  // Où et quand la barre se montre (Sylvain, 28/11/2026 : « il faudrait que la barre s'affiche en continu »), à
  // comparer : cachée pendant le défilement, comme dans un document ; toujours affichée, replacée par BlockNote ;
  // ou posée dans le bandeau, sans replacement, seulement pendant qu'on écrit (Sylvain, 28/11/2026, après essai
  // sur l'iPhone : « mettre simplement la barre dans le bandeau uniquement quand le clavier est ouvert »).
  const [position, setPosition] = useState('bandeau')
  useDefilementEnCours(position === 'cachee')
  const surEcriture = useCallback((v) => setEnEcriture(v), [])
  // Les blocs de départ et les textes de la barre : les mêmes d'un rendu à l'autre (la barre garde son panneau ouvert).
  const contenu = useMemo(() => {
    const corps = [t('essai.clavier.texte1'), t('essai.clavier.texte2'), t('essai.clavier.texte3')]
    return [
      { type: 'heading', props: { level: 2 }, content: [texte(t('essai.clavier.intertitre'))] },
      ...corps.map(paragraphe),
      { type: 'bulletListItem', content: [texte(t('essai.clavier.point1'))] },
      { type: 'bulletListItem', content: [texte(t('essai.clavier.point2'))] },
      ...corps.map(paragraphe),
      ...corps.map(paragraphe),
    ]
  }, [])
  const textes = useMemo(
    () => ({
      forme: { libelle: t('essai.clavier.forme'), picto: <PictoDe role="formeDuTexte" /> },
      fermer: { libelle: t('essai.clavier.fermer'), picto: <PictoDe role="fermerClavier" /> },
      surligne: TEXTES_EDITEUR.surligne,
      exposant: TEXTES_EDITEUR.exposant,
      styles: {
        texte: t('essai.clavier.styles.texte'),
        titre1: t('modeles.styles.titre1'),
        titre2: t('modeles.styles.titre2'),
        titre3: t('modeles.styles.titre3'),
        citation: t('modeles.styles.citation'),
        liste: t('essai.clavier.styles.liste'),
        listeNumerotee: t('essai.clavier.styles.listeNumerotee'),
      },
    }),
    [],
  )
  return (
    <PageEssaiClavier
      titre={t('essai.clavier.titre')}
      aide={t('essai.clavier.aide')}
      libelles={{ terminer: t('telephone.terminer') }}
      enEcriture={enEcriture}
      surTerminer={() => document.activeElement?.blur?.()}
      barreDansLeBandeau={position === 'bandeau' && enEcriture}
      zoneFixe={position === 'bandeau'}
      choix={{
        libelle: t('essai.clavier.position.libelle'),
        valeur: position,
        surChange: setPosition,
        options: [
          { value: 'cachee', label: t('essai.clavier.position.cachee') },
          { value: 'continue', label: t('essai.clavier.position.continue') },
          { value: 'bandeau', label: t('essai.clavier.position.bandeau') },
        ],
      }}
      editeur={(emplacement) => (
        <EditeurDEssaiClavier
          contenu={contenu}
          surEcriture={surEcriture}
          textes={textes}
          dansLeBandeau={position === 'bandeau'}
          emplacement={emplacement}
        />
      )}
    />
  )
}
