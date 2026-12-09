// Les modèles de mise en page des livres (règle 21), tels que décidés dans
// les réglages (`livre`, ADR 0008) : ceux d'amend.ink, et les règles des
// modèles d'équipe (réglages ouverts, catalogue des polices ; ADR 0011).
import { REGLAGES_LIVRE } from './reglagesLivre.js'

export const MODELES_LIVRE = REGLAGES_LIVRE.modeles

/** Ce qu'on peut changer dans un modèle (équipes et instance, 13/11/2026) et ce qui le borne. */
export const REGLES_MODELES = Object.freeze({
  reglables: REGLAGES_LIVRE.reglables,
  polices: REGLAGES_LIVRE.polices,
  largeurUtileMin: REGLAGES_LIVRE.largeurUtileMin,
})

/** Les modèles qui ont quitté le code, à reprendre en modèles de l'instance (`[{ id, nom, valeurs }]`). */
export const REPRISE_MODELES = REGLAGES_LIVRE.reprise

/** La couleur du surlignage dans le PDF, la même pour tous les modèles (27/11/2026) : ce n'est pas un
 * réglage de modèle. */
export const SURLIGNAGE_DU_LIVRE = REGLAGES_LIVRE.surlignage

/** La case d'une liste à cocher dans le PDF (09/12/2026), la même pour tous les modèles. */
export const CASES_DU_LIVRE = REGLAGES_LIVRE.cases

/** La hauteur d'une ligne de titre par unité de corps (27/11/2026) : la même pour tous les modèles, et pour ceux
 * que le serveur convertit des points aux lignes. */
export const HAUTEUR_TITRE_DU_LIVRE = REGLAGES_LIVRE.hauteurTitre
