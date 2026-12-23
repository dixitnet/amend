// La grille stricte, comptée en lignes (27/11/2026, docs/v2-grille-plan.md) : la règle et son gabarit.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  lignesOccupees,
  demiLigneAjoutee,
  blancsDuBloc,
  retraitsDuStyle,
  grilleEnLignes,
  gabaritEnLignes,
  gabaritTypst,
  grille,
  estEnLignes,
  citationSelonLeTexte,
} from '../../domaine/index.js'
import { MODELE_EN_LIGNES } from '../donnees/modele-en-lignes.js'
import { REPRISE_EN_POINTS as REPRISE_MODELES } from '../donnees/modeles-en-points.js'

const avec = (changements) => {
  const m = structuredClone(MODELE_EN_LIGNES)
  for (const [cle, v] of Object.entries(changements)) {
    const k = cle.split('.')
    k.slice(0, -1).reduce((o, p) => o[p], m)[k.at(-1)] = v
  }
  return m
}

test('un titre occupe le nombre entier de lignes que sa taille demande', () => {
  // Pas de 14 pt, 1,15 fois le corps par ligne de titre.
  assert.equal(lignesOccupees(11, 14, 1.15), 1) // 12,65 pt
  assert.equal(lignesOccupees(12, 14, 1.15), 1) // 13,8 pt
  assert.equal(lignesOccupees(13, 14, 1.15), 2) // 14,95 pt : le seuil
  assert.equal(lignesOccupees(24, 14, 1.15), 2) // 27,6 pt
  assert.equal(lignesOccupees(25, 14, 1.15), 3)
  // Sur deux lignes, le titre entier est arrondi, non chaque ligne : 29,9 pt font 3 lignes, pas 4.
  assert.equal(lignesOccupees(13, 14, 1.15, 2), 3)
  assert.equal(lignesOccupees(11, 14, 1.15, 2), 2)
  // Une hauteur qui tombe juste ne monte pas d'une ligne.
  assert.equal(lignesOccupees(14, 14, 1), 1)
  assert.equal(lignesOccupees(4, 14, 1.15), 1, 'jamais moins d’une ligne')
})

test('une demi-ligne est ajoutée quand les deux blancs ne font pas un nombre entier', () => {
  assert.equal(demiLigneAjoutee(1.5, 0.5), false)
  assert.equal(demiLigneAjoutee(1, 0), false)
  assert.equal(demiLigneAjoutee(0.5, 0), true)
  assert.equal(demiLigneAjoutee(1, 0.5), true)
  assert.equal(demiLigneAjoutee(0, 0), false)
  // Une valeur hors pas est ramenée à la demi-ligne ; une valeur absurde vaut zéro.
  assert.equal(demiLigneAjoutee(0.4, 0), true)
  assert.equal(demiLigneAjoutee(NaN, -3), false)
})

test('les blancs d’un bloc : l’entier dehors, la demi-ligne dedans', () => {
  assert.deepEqual(blancsDuBloc(1.5, 0.5), { dehors: 1, dedans: 0.5, apres: 0.5 })
  assert.deepEqual(blancsDuBloc(1, 0), { dehors: 1, dedans: 0, apres: 0 })
  // La demi-ligne ajoutée s'ajoute au blanc avant : 0,5 + 0,5 fait une ligne entière, dehors.
  assert.deepEqual(blancsDuBloc(0.5, 0), { dehors: 1, dedans: 0, apres: 0 })
  assert.deepEqual(blancsDuBloc(1, 0.5), { dehors: 1, dedans: 0.5, apres: 0.5 })
  // Un titre qui ouvre une page garde tout son blanc : Typst retirerait un blanc placé hors du bloc.
  assert.deepEqual(blancsDuBloc(13, 0, true), { dehors: 0, dedans: 13, apres: 0 })
  for (const [a, b] of [
    [0, 0],
    [0.5, 0],
    [1.5, 2],
    [3, 0.5],
    [2.5, 2.5],
  ]) {
    const r = blancsDuBloc(a, b)
    assert.ok(Number.isInteger(r.dehors + r.dedans + r.apres), `${a} et ${b} : un nombre entier de lignes`)
  }
})

test('les retraits d’un style en briques viennent de l’alinéa du texte', () => {
  assert.deepEqual(retraitsDuStyle('citation', 5), { retrait: 5, suspendu: 0 })
  assert.deepEqual(retraitsDuStyle('bibliographie', 5), { retrait: 0, suspendu: 5 })
  assert.deepEqual(retraitsDuStyle('legende', 5), { retrait: 0, suspendu: 0 })
  assert.deepEqual(retraitsDuStyle('citation', undefined), { retrait: 0, suspendu: 0 })
})

test('la grille d’un modèle en lignes : la marge de pied vient du nombre de lignes', () => {
  const g = grilleEnLignes(MODELE_EN_LIGNES)
  assert.equal(g.pas, 14)
  assert.equal(g.lignes, 33)
  assert.equal(g.hauteurTexte, 462)
  assert.ok(Math.abs(g.margeBas - (220 - 25 - 462 / (72 / 25.4))) < 1e-9)
  assert.ok(Math.abs(g.margeBas - 32.01) < 0.01, 'environ 32 mm')
  // `grille` et `gabaritTypst` reconnaissent le modèle à sa règle.
  assert.equal(estEnLignes(MODELE_EN_LIGNES), true)
  assert.equal(estEnLignes(REPRISE_MODELES[0].valeurs), false)
  assert.deepEqual(grille(MODELE_EN_LIGNES), g)
  assert.equal(gabaritTypst(MODELE_EN_LIGNES, { titre: 'T' }), gabaritEnLignes(MODELE_EN_LIGNES, { titre: 'T' }))
})

test('un modèle en lignes impossible est refusé avec sa raison', () => {
  const raison = (m) => {
    try {
      grilleEnLignes(m)
      return null
    } catch (e) {
      assert.equal(e.code, 'modele-impossible')
      return e.raison
    }
  }
  assert.equal(raison(avec({ 'grille.lignes': NaN })), 'valeur')
  assert.equal(raison(avec({ 'grille.hauteurTitre': undefined })), 'valeur')
  // La largeur et les marges de côté aussi : elles s'écrivent dans le gabarit (audit partiel du 27/11/2026).
  for (const cle of ['page.largeur', 'marges.interieure', 'marges.exterieure'])
    assert.equal(raison(avec({ [cle]: 'x' })), 'valeur', cle)
  assert.equal(raison(avec({ 'grille.interligne': 10 })), 'interligne', 'un interligne sous le corps')
  assert.equal(raison(avec({ 'styles.citation.corps': 15 })), 'interligne', 'une citation plus haute que la brique')
  assert.equal(raison(avec({ 'grille.lignes': 33.5 })), 'lignes')
  assert.equal(raison(avec({ 'grille.lignes': 0 })), 'lignes')
  assert.equal(raison(avec({ 'grille.lignes': 60 })), 'lignes', 'plus de lignes que la page n’en contient')
  // 38 lignes laissent 7,3 mm de pied : moins que les deux pas qu'il faut au numéro de page.
  assert.equal(raison(avec({ 'grille.lignes': 38 })), 'folio')
  assert.equal(raison(avec({ 'grille.lignes': 38, 'folio.position': 'aucun' })), null)
  // Une marge de tête de 9 mm (25,5 pt) ne loge pas l'en-tête à deux pas (28 pt) du texte ; sans en-tête, si.
  assert.equal(raison(avec({ 'marges.haut': 9, 'grille.lignes': 30 })), 'enTete')
  assert.equal(
    raison(
      avec({
        'marges.haut': 9,
        'grille.lignes': 30,
        'folio.position': 'haut-exterieur',
        'enTete.gauche': 'rien',
        'enTete.droite': 'rien',
      }),
    ),
    'enTete',
  )
  assert.equal(
    raison(avec({ 'marges.haut': 9, 'grille.lignes': 30, 'enTete.gauche': 'rien', 'enTete.droite': 'rien' })),
    null,
  )
  // Un titre plus gros que le pas n'est pas un obstacle : il est mesuré.
  assert.equal(raison(avec({ 'styles.titre1.corps': 40 })), null)
})

test('le gabarit en lignes : la brique, les blancs en lignes, les titres mesurés', () => {
  const g = gabaritEnLignes(MODELE_EN_LIGNES, { titre: 'Essai', langue: 'fr', auteur: 'Ada', surlignage: '#d8f5a2' })
  assert.match(g, /^#set document\(title: "Essai", author: "Ada"\)\n#let amend-pas = 14pt\n/)
  // La brique : chaque ligne fait un pas, rien entre les lignes ni entre les blocs.
  assert.match(g, /#set text\(font: \("EB Garamond",\), size: 11pt, .*top-edge: amend-pas, bottom-edge: "baseline"/)
  assert.match(
    g,
    /#set par\(justify: true, leading: 0pt, spacing: 0pt, first-line-indent: \(amount: 5mm, all: true\)\)/,
  )
  assert.match(g, /#set block\(spacing: 0pt\)/)
  // La marge de pied vient des 33 lignes ; l'en-tête et le numéro de page sont à un pas du texte.
  assert.match(g, /margin: \(top: 25mm, bottom: 32\.017mm - 0\.1pt, inside: 21mm, outside: 18mm\)/)
  assert.match(g, /footer-descent: amend-pas \+ 0\.1pt, header-ascent: amend-pas/)
  // Titre 3 : 1 ligne ½ avant, ½ après → une ligne hors du bloc, une demie dedans, une demie après ; 13 pt × 1,15.
  assert.match(
    g,
    /#show heading\.where\(level: 3\): it => amend-mesure\(14pt, 7pt, 7pt, \{ set text\(size: 13pt, weight: "bold", style: "normal", top-edge: 14\.95pt, hyphenate: false\)/,
  )
  // Titre 5 : ½ avant, rien après → la demi-ligne ajoutée fait une ligne entière avant.
  assert.match(g, /#show heading: it => amend-mesure\(14pt, 0pt, 0pt, /)
  // Titre 1, en belle page : tout son blanc (13 lignes) est gardé dans le bloc, après le saut de page.
  assert.match(
    g,
    /#show heading\.where\(level: 1\): it => \{\[#metadata\(none\) <amend-fin>\]; pagebreak\(to: "odd", weak: true\); \[#metadata\(none\) <amend-debut>\]; amend-mesure\(0pt, 182pt, 0pt, .*smallcaps\(it\.body\)/,
  )
  // La citation : en briques, au retrait de l'alinéa ; la bibliographie : en retrait suspendu.
  assert.match(
    g,
    /#show quote\.where\(block: true\): it => amend-brique\(0pt, 7pt, 7pt, \{ set text\(size: 10pt, .*pad\(left: 5mm, /,
  )
  assert.match(
    g,
    /#let amend-bibliographie\(corps\) = amend-brique\(0pt, 0pt, 0pt, .*hanging-indent: 5mm\); align\(left, par\(corps\)\)/,
  )
  // Images et tableaux, un seul traitement (23/12/2026) : une demi-ligne avant, que Typst retire en haut de page,
  // puis le recalage sur la grille.
  assert.ok(
    g.includes('#let amend-recale(corps) = { v(amend-pas / 2, weak: true); corps; context { '),
    'une demi-ligne avant, que Typst retire en haut de page',
  )
  // L'image est coupée au quart de ligne ; le `figure` qui la porte (export de BlockNote) est recalé.
  assert.match(g, /#show image: it => amend-coupe\(it\)\n/)
  assert.match(g, /#show figure: it => amend-recale\(it\)\n/)
  // Un tableau se coupe d'une page à l'autre (06/12/2026) : pas de bloc d'un seul tenant autour de lui.
  assert.match(g, /#let amend-tableau\(corps\) = amend-recale\(corps\)\n/)
  // Le recalage : jusqu'à la ligne suivante de la grille, à une demi-ligne au moins du tableau.
  assert.ok(
    g.includes(
      'let n = calc.ceil((y + amend-pas / 2) / amend-pas - 0.001); block(width: 100%, height: n * amend-pas - y, breakable: false)',
    ),
    'le recalage',
  )
  assert.match(g, /\n#show table: it => amend-tableau\(it\)\n/)
  assert.match(g, /#let amend-surligne\(corps\) = highlight\(fill: rgb\("#d8f5a2"\), corps\)/)
  // Toutes les fonctions que le corps du document appelle existent.
  for (const nom of [
    'blanc',
    'separateur',
    'titre',
    'sous-titre',
    'legende',
    'bibliographie',
    'surligne',
    'sans-alinea',
    'sans-alinea-2',
  ])
    assert.match(g, new RegExp(`#let amend-${nom}[ (]`), nom)
  assert.doesNotMatch(g, /NaN|undefined|Infinity/)
})

test('le gabarit en lignes : débuts, numéros de page, en-têtes, séparateur', () => {
  const suite = gabaritEnLignes(avec({ 'chapitre.debut': 'continuer', 'ouverture2.debut': 'continuer' }))
  assert.match(suite, /#show heading\.where\(level: 1\): it => amend-mesure\(182pt, 0pt, 0pt, /)
  // Les titres n'ouvrent pas de page ; seul le saut de page de l'autrice en garde un.
  assert.doesNotMatch(suite.replace('#let amend-saut = { amend-vide; pagebreak(); amend-vide }', ''), /pagebreak/)
  assert.doesNotMatch(suite, /ouverture2/)
  const page = gabaritEnLignes(avec({ 'chapitre.debut': 'page' }))
  assert.match(page, /level: 1\): it => \{\[#metadata\(none\) <amend-fin>\]; pagebreak\(weak: true\); /)
  // Sans en-tête ni numéro : ni l'un ni l'autre.
  const nu = gabaritEnLignes(avec({ 'folio.position': 'aucun', 'enTete.gauche': 'rien', 'enTete.droite': 'rien' }))
  assert.match(nu, /footer: none, header: none\)/)
  const enHaut = gabaritEnLignes(avec({ 'folio.position': 'haut-exterieur' }))
  assert.match(enHaut, /footer: none, header: context/)
  assert.match(enHaut, /place\(if calc\.odd\(p\) \{ right \} else \{ left \} \+ bottom, counter\(page\)\.display\(\)\)/)
  // Le texte libre d'un en-tête est échappé.
  const libre = gabaritEnLignes(avec({ 'enTete.gauche': 'texte', 'enTete.texteGauche': 'Un "titre"' }))
  assert.match(libre, /\[#"Un \\"titre\\""\]/)
  assert.match(
    gabaritEnLignes(avec({ separateur: 'points' })),
    /#let amend-separateur = block\(width: 100%, align\(center, "• • •"\)\)/,
  )
  assert.match(
    gabaritEnLignes(MODELE_EN_LIGNES),
    /#let amend-separateur = block\(width: 100%, height: amend-pas, breakable: false\)/,
  )
  assert.match(gabaritEnLignes(avec({ 'folio.depart': 7 })), /numbering: n => if n \+ 6 > 0 \{ str\(n \+ 6\) \}/)
  // Un premier numéro nul ou négatif (30/11/2026) : décalé, et ce qui ne dépasse pas zéro ne s'affiche pas.
  assert.match(gabaritEnLignes(avec({ 'folio.depart': -2 })), /numbering: n => if n \+ -3 > 0 \{ str\(n \+ -3\) \}/)
  assert.doesNotMatch(gabaritEnLignes(avec({ 'folio.depart': 7 })), /counter\(page\)\.update/)
  assert.doesNotMatch(gabaritEnLignes(MODELE_EN_LIGNES), /numbering/, 'premier numéro 1 : rien à décaler')
  assert.match(gabaritEnLignes(avec({ cesure: false })), /hyphenate: false, top-edge: amend-pas/)
})

test('régler un modèle : une copie, style par style ; inconnu, hors bornes, mauvais type refusés', async () => {
  const { appliquerReglages, verifierModele, completerModele, famillesDuModele } =
    await import('../../domaine/index.js')
  const { MODELES_LIVRE, REGLES_MODELES } = await import('../../design/livre.js')
  const a4 = MODELES_LIVRE[0]
  const avant = JSON.stringify(a4)
  const r = appliquerReglages(
    a4,
    { 'page.largeur': 150, 'styles.titre2.gras': true, 'styles.titre2.blancAvant': 2.5, 'chapitre.debut': 'continuer' },
    REGLES_MODELES,
  )
  assert.equal(r.ok, true)
  assert.deepEqual(
    [r.modele.page.largeur, r.modele.styles.titre2.gras, r.modele.styles.titre2.blancAvant, r.modele.chapitre.debut],
    [150, true, 2.5, 'continuer'],
  )
  assert.equal(JSON.stringify(a4), avant, 'le modèle de départ ne bouge pas')
  assert.equal(r.modele.styles.titre3.blancAvant, a4.styles.titre3.blancAvant, 'les autres styles non plus')
  const refus = (reglages) => appliquerReglages(a4, reglages, REGLES_MODELES)
  assert.deepEqual(refus({ 'nimporte.quoi': 1 }), { ok: false, code: 'reglage-inconnu', reglage: 'nimporte.quoi' })
  assert.equal(refus({ 'page.largeur': 10 }).code, 'reglage-hors-bornes')
  assert.equal(refus({ 'page.largeur': '150' }).code, 'reglage-hors-bornes')
  assert.equal(refus({ cesure: 'oui' }).code, 'reglage-hors-bornes')
  assert.equal(refus({ 'chapitre.debut': 'ailleurs' }).code, 'reglage-hors-bornes')
  assert.equal(refus({ 'styles.texte.police': 'Inconnue' }).code, 'reglage-hors-bornes')
  assert.equal(
    refus({ 'enTete.texteGauche': 'a\nb' }).code,
    'reglage-hors-bornes',
    'un texte libre tient sur une ligne',
  )
  assert.equal(refus(null).code, 'reglages-invalides')
  // Des marges qui ne laissent pas la largeur utile minimale.
  assert.deepEqual(refus({ 'marges.interieure': 100, 'marges.exterieure': 100 }), {
    ok: false,
    code: 'modele-impossible',
    raison: 'largeur',
  })
  // Un modèle complet se vérifie ; un modèle enregistré plus tôt est complété par le modèle de référence.
  assert.equal(verifierModele(a4, REGLES_MODELES).ok, true)
  const partiel = completerModele({ regle: 'lignes', page: { largeur: 150 }, styles: { titre3: { gras: true } } }, a4)
  assert.deepEqual([partiel.page.largeur, partiel.page.hauteur, partiel.styles.titre3.gras], [150, 297, true])
  assert.equal(partiel.styles.titre3.blancAvant, a4.styles.titre3.blancAvant)
  assert.equal(verifierModele(partiel, REGLES_MODELES).ok, true)
  assert.deepEqual(famillesDuModele(a4), ['EB Garamond'])
})

test('un modèle en points n’a plus de gabarit ni de grille : il se convertit d’abord', () => {
  const enPoints = REPRISE_MODELES[0].valeurs
  for (const f of [grille, gabaritTypst])
    assert.throws(
      () => f(enPoints),
      (e) => e.code === 'modele-impossible' && e.raison === 'valeur',
    )
})

test('la police d’un style : la sienne dans le gabarit, celle du texte quand elle est vide (Sylvain, 27/11/2026)', async () => {
  const { famillesDuModele } = await import('../../domaine/index.js')
  const sans = gabaritEnLignes(MODELE_EN_LIGNES)
  assert.equal(sans.match(/font: \(/g).length, 1, 'une seule police : celle du texte')
  const m = avec({
    'styles.titre3.police': 'Inter',
    'styles.citation.police': 'Lora',
    'styles.titre4.police': 'EB Garamond',
  })
  const g = gabaritEnLignes(m)
  assert.match(g, /level: 3\): it => amend-mesure\(14pt, 7pt, 7pt, \{ set text\(font: \("Inter",\), size: 13pt, /)
  assert.match(
    g,
    /#show quote\.where\(block: true\): it => amend-brique\(0pt, 7pt, 7pt, \{ set text\(font: \("Lora",\), size: 10pt, /,
  )
  // La police du texte, redite pour un style, ne s'écrit pas deux fois.
  assert.match(g, /level: 4\): it => amend-mesure\(14pt, 0pt, 0pt, \{ set text\(size: 11pt, /)
  // Le PDF embarque les polices de tous les styles.
  assert.deepEqual(famillesDuModele(m), ['EB Garamond', 'Inter', 'Lora'])
})

test('chaque style a son alignement, parmi quatre (Sylvain, 06/12/2026)', () => {
  // Le texte courant : justifié, à gauche, à droite, centré.
  const texte = (a) => gabaritEnLignes(avec({ 'styles.texte.alignement': a }))
  assert.match(texte('justifie'), /#set par\(justify: true,/)
  assert.doesNotMatch(texte('justifie'), /^#set align\(/m)
  assert.match(texte('gauche'), /#set par\(justify: false,/)
  assert.doesNotMatch(texte('gauche'), /^#set align\(/m)
  assert.match(texte('droite'), /^#set align\(right\)$/m)
  assert.match(texte('centre'), /^#set align\(center\)$/m)
  // Un titre : à droite, ou justifié (calé à gauche).
  const titre = (a) => gabaritEnLignes(avec({ 'styles.titre3.alignement': a }))
  assert.match(titre('droite'), /set par\(justify: false, first-line-indent: 0pt\); align\(right, /)
  assert.match(titre('justifie'), /set par\(justify: true, first-line-indent: 0pt\); align\(left, /)
  // La citation ne suit plus le texte : à gauche dans un texte justifié, elle n'est pas justifiée.
  const citation = (a) => gabaritEnLignes(avec({ 'styles.citation.alignement': a }))
  const justifiees = (g) => (g.match(/set par\(justify: true, first-line-indent: 0pt\); pad\(/g) ?? []).length
  assert.equal(justifiees(citation('justifie')) - justifiees(citation('gauche')), 1)
  assert.match(citation('droite'), /align\(right, /)
  assert.doesNotMatch(citation('gauche'), /align\(right, /)
})

test('reprise : la citation à gauche d’un texte justifié devient justifiée, une fois', () => {
  const ancien = avec({ 'styles.citation.alignement': 'gauche' })
  const repris = citationSelonLeTexte(ancien)
  assert.equal(repris.styles.citation.alignement, 'justifie')
  assert.equal(ancien.styles.citation.alignement, 'gauche', 'l’original n’est pas touché')
  assert.equal(citationSelonLeTexte(repris), null)
  // Rien à reprendre : un texte qui n'est pas justifié, une citation centrée, un modèle en points.
  assert.equal(
    citationSelonLeTexte(avec({ 'styles.citation.alignement': 'gauche', 'styles.texte.alignement': 'gauche' })),
    null,
  )
  assert.equal(citationSelonLeTexte(avec({ 'styles.citation.alignement': 'centre' })), null)
  assert.equal(citationSelonLeTexte({ styles: { texte: { alignement: 'justifie' }, citation: {} } }), null)
  // Sans style de citation : rien n'est inventé.
  const sans = avec({})
  delete sans.styles.citation
  assert.equal(citationSelonLeTexte(sans), null)
})

test('les cellules d’un tableau : la césure du modèle (Sylvain, 06/12/2026)', () => {
  assert.match(gabaritEnLignes(MODELE_EN_LIGNES), /^#show table\.cell: set text\(hyphenate: true\)$/m)
  assert.doesNotMatch(gabaritEnLignes(avec({ cesure: false })), /#show table\.cell: set text\(hyphenate/)
})

test('les cellules d’un tableau : un point de moins que le texte courant (Sylvain, 06/12/2026)', () => {
  assert.match(gabaritEnLignes(MODELE_EN_LIGNES), /^#show table\.cell: set text\(size: 10pt\)$/m)
  assert.match(gabaritEnLignes(avec({ 'grille.corps': 12.5 })), /^#show table\.cell: set text\(size: 11\.5pt\)$/m)
  assert.match(gabaritEnLignes(avec({ 'grille.corps': 12.25 })), /^#show table\.cell: set text\(size: 11\.25pt\)$/m)
})

test('la page du titre du livre n’a ni numéro ni en-tête (Sylvain, 06/12/2026)', () => {
  const g = gabaritEnLignes(MODELE_EN_LIGNES)
  assert.match(g, /#let amend-titre\(corps\) = .*\[#metadata\(none\)<amend-page-de-titre>#corps\]/)
  assert.match(g, /footer: context \{.*if not blanche and not page-de-titre and /)
  const enHaut = gabaritEnLignes(avec({ 'folio.position': 'haut-exterieur' }))
  assert.match(enHaut, /header: context \{.*if not blanche and not page-de-titre \{ if .*place\(/)
  // L'en-tête courant aussi, où que soit le numéro.
  assert.match(g, /header: context \{.*let page-de-titre = .*if not blanche and not page-de-titre \{ /)
})

test('exceptions de haut de page (Sylvain, 06/12/2026) : le haut de page se lit à la position, le blanc avant reste pour les titres qui ouvrent', () => {
  const g = gabaritEnLignes(MODELE_EN_LIGNES, { titre: 'Essai', langue: 'fr' })
  assert.ok(g.includes('#let amend-en-haut() = calc.abs(here().position().y - 25mm) < amend-pas / 20\n'))
  // La brique : la demi-ligne dedans, au-dessus ; en haut de page, dessous.
  assert.match(
    g,
    /#let amend-brique\(dehors, dedans, apres, corps\) = .*inset: if haut \{ \(bottom: dedans\) \} else \{ \(top: dedans\) \}/,
  )
  // Le titre : le complément au-dessus ; en haut de page, dessous, avec le blanc avant, sauf `garde`.
  assert.match(g, /#let amend-mesure\(dehors, dedans, apres, corps, garde: false\) = /)
  assert.ok(
    g.includes(
      'context { if not amend-en-haut() { pad(top: reste + dedans, corps) } else if garde { pad(top: dehors + dedans, bottom: reste, corps) } else { pad(bottom: reste + dedans, corps) } }',
    ),
  )
  // `garde` : le titre et le sous-titre du livre, les titres qui ouvrent leur page ; pas les titres dans le fil.
  const ligne = (debut) => g.split('\n').find((l) => l.startsWith(debut))
  for (const d of [
    '#let amend-titre(',
    '#let amend-sous-titre(',
    '#show heading.where(level: 1)',
    '#show heading.where(level: 2)',
  ])
    assert.match(ligne(d), /, garde: true\)/, d)
  for (const d of ['#show heading.where(level: 3)', '#show heading.where(level: 4)', '#show heading: it'])
    assert.doesNotMatch(ligne(d), /garde/, d)
  // Un titre 2 à la suite n'ouvre pas sa page : son blanc passe dessous comme pour les autres.
  const suite = gabaritEnLignes(
    { ...MODELE_EN_LIGNES, ouverture2: { debut: 'continuer' } },
    { titre: 'Essai', langue: 'fr' },
  )
  assert.doesNotMatch(
    suite.split('\n').find((l) => l.startsWith('#show heading.where(level: 2)')),
    /garde/,
  )
})
