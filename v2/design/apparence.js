// L'apparence de l'instance (Sylvain, 11/11/2026) : une couleur, choisie au
// back-office. Un seul modèle d'interface depuis le 13/12/2026 (Sylvain : « ne
// garder qu'un modèle ») : celui d'« Épure », dans la coquille de la mise à jour
// graphique ; « Atelier » et « Origine » sont retirés. Ce fichier ne porte que
// des noms, sans Mantine : le serveur les lit pour valider un choix. Les valeurs
// de chaque couleur sont dans reglages.js (`couleurs`), décisions notées dans
// l'ADR 0008.
export const APPARENCE = {
  // Les couleurs, dans l'ordre où le back-office les propose.
  couleurs: ['vermillon', 'vert', 'encre', 'indigo', 'bleu', 'violet', 'petrole', 'sepia'],
  // Sans choix au back-office : vermillon.
  parDefaut: { couleur: 'vermillon' },
}

/** L'apparence retenue : la couleur donnée si elle porte un nom connu (une
 * valeur retirée ne vaut plus rien, un ancien champ `modele` est ignoré),
 * sinon celle par défaut. Lue par le serveur (configuration) et par le cadre
 * de design. */
export function apparenceRetenue(valeur) {
  const v = valeur && typeof valeur === 'object' ? valeur : {}
  return { couleur: APPARENCE.couleurs.includes(v.couleur) ? v.couleur : APPARENCE.parDefaut.couleur }
}
