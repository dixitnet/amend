// La palette flottante de BlockNote, moins les boutons d'alignement (décision
// de Sylvain du 09/11/2026, tous formats d'écran). Même procédé que Docs, qui
// filtre les boutons de la palette par leur clé. Pour les remettre : vider
// cette liste. Un test vérifie que chaque clé existe dans la palette de
// BlockNote (une clé renommée en amont ne doit pas passer inaperçue).
export const BOUTONS_RETIRES = ['textAlignLeftButton', 'textAlignCenterButton', 'textAlignRightButton']

/** Le bouton après lequel vient l'exposant (11/11/2026) : le barré, dernier des styles. */
export const APRES_EXPOSANT = 'strikeStyleButton'

/** Les boutons de la palette que l'on garde, avec, s'ils sont donnés, nos boutons de style (l'exposant, le
 * surlignage) après le barré (à la fin si le barré manque). */
export function boutonsGardes(boutons, ajouts = []) {
  const gardes = boutons.filter((bouton) => !BOUTONS_RETIRES.includes(bouton.key))
  const nos = ajouts.filter(Boolean)
  if (!nos.length) return gardes
  const i = gardes.findIndex((b) => b.key === APRES_EXPOSANT)
  return i < 0 ? [...gardes, ...nos] : [...gardes.slice(0, i + 1), ...nos, ...gardes.slice(i + 1)]
}

// En mode Suggérer, pas de mise en forme (contournement temporaire, veille :
// une suggestion de mise en forme n'est pas arbitrable ; Sylvain, 11/11/2026).
const BOUTONS_DE_FORME = [
  'blockTypeSelect',
  'boldStyleButton',
  'italicStyleButton',
  'underlineStyleButton',
  'strikeStyleButton',
  'colorStyleButton',
  // Un lien est une mise en forme comme les autres (Sylvain, 11/11/2026).
  'createLinkButton',
  'nestBlockButton',
  'unnestBlockButton',
]

/** Les boutons gardés en mode Suggérer. */
export function boutonsGardesEnSuggestion(boutons) {
  return boutonsGardes(boutons).filter((bouton) => !BOUTONS_DE_FORME.includes(bouton.key))
}

// Au format S, la barre se pose dans le bandeau pendant qu'on écrit (Sylvain, 28/11/2026, après l'essai sur
// l'iPhone : « bandeau titre clavier fermé / bandeau style clavier ouvert », puis « Ok dev sur la prod ») : elle
// est courte, et « Aa » déplie le reste dessous. Les boutons qui restent dans la barre, par leur clé :
const BOUTONS_DE_LA_BARRE_COURTE = [
  'boldStyleButton',
  'italicStyleButton',
  'surligneStyleButton',
  'createLinkButton',
  'addCommentButton',
]

/** Les boutons gardés, partagés entre la barre courte et son panneau « Aa » (le choix du style de paragraphe
 * n'y est pas : le panneau le montre en boutons). */
export function partagerLaBarre(boutons) {
  const sansChoix = boutons.filter((b) => b.key !== 'blockTypeSelect')
  return {
    barre: BOUTONS_DE_LA_BARRE_COURTE.map((cle) => sansChoix.find((b) => b.key === cle)).filter(Boolean),
    panneau: sansChoix.filter((b) => !BOUTONS_DE_LA_BARRE_COURTE.includes(b.key)),
    choixDuStyle: boutons.some((b) => b.key === 'blockTypeSelect'),
  }
}

// « Aa » : cinq styles d'abord (Sylvain, 31/12/2026, « 1 a 8 »), sous un nom court ; les autres derrière « Plus ».
const STYLES_PREMIERS = [
  ['texte', (x) => x.type === 'paragraph'],
  ['titre1', (x) => x.type === 'heading' && x.props?.level === 1 && !x.props?.isToggleable],
  ['titre2', (x) => x.type === 'heading' && x.props?.level === 2 && !x.props?.isToggleable],
  ['citation', (x) => x.type === 'quote'],
  ['liste', (x) => x.type === 'bulletListItem'],
]

/** Les styles de paragraphe partagés : les premiers, au nom court donné (`noms`, sinon celui de BlockNote), et les
 * autres. */
export function partagerLesStyles(types, noms = {}) {
  const premiers = STYLES_PREMIERS.flatMap(([cle, est]) => {
    const type = types.find(est)
    return type ? [{ type, nom: noms[cle] ?? type.name }] : []
  })
  const pris = premiers.map((p) => p.type)
  return { premiers, autres: types.filter((x) => !pris.includes(x)).map((type) => ({ type, nom: type.name })) }
}
