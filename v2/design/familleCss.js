// Le nom d'une famille de police écrit en chaîne CSS, pour les variables de
// l'aperçu d'un modèle (`FicheModele`) et la mesure de ses lignes. Échappé
// comme une chaîne JSON, que CSS lit de même (`\"`, `\\`) : un guillemet dans
// un nom de famille lu dans un fichier envoyé ne coupe plus la valeur (audit
// complet du 21/12/2026, constat A11 du design ; même écriture que l'adresse
// des polices de l'écran).
/** @param {string} nom */
export const familleCss = (nom) => JSON.stringify(String(nom))
