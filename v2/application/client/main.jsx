import { createRoot } from 'react-dom/client'
import { CadreDesign } from '../../design/index.js'
import { REGLAGES } from '../../design/reglages.js'
import { App } from './App.jsx'
import { t } from './commun.js'
import { annoncer, pageQuittable } from './ligneAlertes.js'
import { annoncerRechargement, surveillerMiseAJour } from './rechargement.js'

createRoot(document.getElementById('racine')).render(
  <CadreDesign>
    <App />
  </CadreDesign>,
)

// Une nouvelle version : annoncée dans la ligne des alertes, puis la page se recharge une fois tout enregistré
// (14/12/2026).
// Une version plus récente encore remplace l'annonce en cours (audit du 14/12/2026).
const delai = REGLAGES.synchro.delaiRechargement
let abandonner = () => {}
surveillerMiseAJour({
  prevenir: (recharger) => {
    abandonner()
    abandonner = annoncerRechargement(recharger, {
      annoncer: (alerte) => annoncer('mise-a-jour', alerte),
      quittable: pageQuittable,
      delai,
      textes: {
        annonce: t('interface.miseAJour', { secondes: delai / 1000 }),
        enAttente: t('interface.miseAJourEnAttente'),
        maintenant: t('interface.rechargerMaintenant'),
      },
    })
  },
})
