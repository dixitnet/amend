// Contrat de la grille stricte (27/11/2026, docs/v2-grille-plan.md) : avec un modèle compté en lignes, chaque
// paragraphe de texte courant commence sur une ligne de la grille, après un titre, une citation, une image,
// un tableau, une note, en haut comme en bas de page. La mesure est faite par Typst lui-même : le livre porte
// un repère en tête de chaque paragraphe, et sa dernière ligne refuse la compilation si l'un d'eux est hors
// grille. Le même livre avec un bloc de cinq points glissé dedans est refusé : le contrôle mord.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { BlockNoteEditor } from '@blocknote/core'
import { schemaLivre } from '../../adaptateurs/blocknote/schema.js'
import { versTypst, compilerPdf } from '../../adaptateurs/blocknote/export.js'
import { REGLES_MODELES, SURLIGNAGE_DU_LIVRE, CASES_DU_LIVRE } from '../../design/livre.js'
import { famillesDuModele, gabaritTypst, grille } from '../../domaine/index.js'
import { MODELE_EN_LIGNES } from '../../tests/donnees/modele-en-lignes.js'

const polices = (m) =>
  famillesDuModele(m)
    .flatMap((f) => REGLES_MODELES.polices.find((p) => p.famille === f).fichiers)
    .map((url) => new Uint8Array(readFileSync(fileURLToPath(url))))
const wasm = () => readFileSync(createRequire(import.meta.url).resolve('@blocknote/xl-typst-compiler/wasm'))
const pages = (pdf) =>
  [
    ...Buffer.from(pdf)
      .toString('latin1')
      .matchAll(/\/Type ?\/Page\b/g),
  ].length

const phrase = 'Au cours du XXIe siècle fut achevée la révolution qui avait commencé avec la bombe d’Hiroshima. '
/** Un paragraphe repéré : le repère est posé en tête de sa première ligne. */
const p = (typst = `#"${phrase.repeat(2).trim()}"`) => `#metadata(none)<repere>${typst}\n\n`
/** Le livre : chaque sorte de bloc, puis des intertitres semés pour qu'il en tombe en haut et en bas de page. */
const LIVRE =
  `#amend-titre[#"Petit conte immoral"]\n\n#amend-sous-titre[#"Un essai"]\n\n#pagebreak()\n\n` +
  `#heading(level: 1)[#"Première partie"]\n\n#heading(level: 2)[#"Premier chapitre"]\n\n` +
  p() +
  p() +
  `#heading(level: 3)[#"Un intertitre long, qui passe sur deux lignes dans un format aussi étroit que celui-ci"]\n\n` +
  p() +
  `#quote(block: true)[#"Une citation détachée, sur plus d’une ligne quand le format est étroit comme celui d’un livre."]\n\n` +
  p(
    `#"${phrase}Une note"#footnote[#"Une note de bas de page, assez longue pour passer sur deux lignes dans la justification."]` +
      `#" et un "#amend-surligne("passage surligné")#super("e")#"."`,
  ) +
  `#amend-blanc\n\n` +
  p() +
  `#amend-separateur\n\n` +
  p() +
  `#list([#"un"], [#"deux"])\n\n#enum([#"premier"], [#"second"])\n\n` +
  p() +
  `#table(columns: (auto, auto), stroke: 0.5pt + luma(200), inset: 6pt, [#"Année"], [#"Titre"], [#"1967"], [#"Petit conte"])\n\n` +
  `#amend-legende[#"Tableau 1 : une légende."]\n\n` +
  p() +
  // Un bloc d'une hauteur quelconque, à la place d'une image (sans ligne de blanc).
  `#figure(rect(width: 100%, height: 83pt))\n\n` +
  p() +
  Array.from(
    { length: 18 },
    (_, i) =>
      p() +
      `#heading(level: ${3 + (i % 3)})[#"Intertitre ${i}"]\n\n` +
      p(`#"${phrase.repeat(2)}Fin"${i % 4 ? '' : '#footnote[#"Note."]'}#"."`),
  ).join('') +
  `#heading(level: 2)[#"Bibliographie"]\n\n` +
  `#amend-bibliographie[#"Ascher, François, "#emph("Les nouveaux principes de l’urbanisme")#", La Tour-d’Aigues, Éditions de l’Aube, 2001, une référence assez longue pour passer à la ligne."]\n\n` +
  p()
/** Le contrôle, écrit en Typst : la position de chaque repère, comptée en pas depuis le haut de la zone de texte. */
const controle = (m) =>
  `#context { let reperes = query(<repere>); assert(reperes.len() > 40, message: "repères absents"); ` +
  `for r in reperes { let n = (r.location().position().y - ${m.marges.haut}mm) / ${grille(m).pas}pt; ` +
  `assert(calc.abs(n - calc.round(n)) < 0.01, message: "hors grille, page " + str(r.location().page()) + ", ligne " + str(calc.round(n, digits: 2))) } }\n`
const compiler = (m) =>
  compilerPdf(gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) + LIVRE + controle(m), {
    polices: polices(m),
    wasm: wasm(),
  })

test('modèle en lignes : tout paragraphe commence sur une ligne de la grille', async () => {
  const pdf = await compiler(MODELE_EN_LIGNES)
  assert.ok(Buffer.from(pdf).toString('latin1').startsWith('%PDF-'))
  assert.ok(pages(pdf) >= 8, 'assez de pages pour des titres en haut et en bas de page')
})

test('notes de bas de page : hors grille, à leur propre interligne, plus serré que le pas du texte (30/11/2026)', async () => {
  const m = MODELE_EN_LIGNES
  // Une note de trois lignes, lue dans le PDF : l'écart entre deux lignes, comparé au pas. En briques, il le
  // dépassait (18,7 pt pour un pas de 14 pt, mesuré le 30/11/2026) ; à l'interligne de Typst, 12,2 pt.
  const source =
    gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) +
    p(`#"${phrase}Appel"#footnote[#"Notun."#linebreak()#"Notdeux."#linebreak()#"Nottrois."]#"."`) +
    p()
  const pdf = await compilerPdf(source, { polices: polices(m), wasm: wasm() })
  const dossier = mkdtempSync(join(tmpdir(), 'notes-'))
  try {
    writeFileSync(join(dossier, 'a.pdf'), pdf)
    let x = ''
    try {
      x = execFileSync('pdftotext', ['-bbox', join(dossier, 'a.pdf'), '-'], { encoding: 'utf8' })
    } catch (e) {
      assert.fail(`pdftotext introuvable ou en échec (poppler-utils requis) : ${e.message}`)
    }
    const y = (mot) => Number(x.match(new RegExp(`yMin="([^"]*)"[^>]*>\\d*${mot}\\.?</word>`))?.[1])
    const [a, b, c] = ['Notun', 'Notdeux', 'Nottrois'].map(y)
    assert.ok([a, b, c].every(Number.isFinite), 'les trois lignes de la note, dans le PDF (pdftotext : poppler-utils)')
    const { pas } = grille(m)
    for (const ecart of [b - a, c - b])
      assert.ok(
        ecart > pas * 0.5 && ecart < pas * 0.9,
        `interligne des notes : ${ecart.toFixed(2)} pt pour un pas de ${pas} pt`,
      )
  } finally {
    rmSync(dossier, { recursive: true, force: true })
  }
})

test('image (23/12/2026) : une demi-ligne avant, comme un tableau, la suite sur la grille à une demi-ligne au moins', async () => {
  const m = MODELE_EN_LIGNES
  const { pas } = grille(m)
  // Une ligne de texte, une « image » d'exactement deux lignes, une ligne : une demi-ligne avant l'image, une
  // demi-ligne après, la seconde ligne est quatre lignes plus bas.
  const ligne = (n) => `#metadata(none)<l${n}>#"Ligne."\n\n`
  const mesure =
    `#context { let a = query(<l1>).first().location().position().y; let b = query(<l2>).first().location().position().y; ` +
    `let n = (b - a) / ${pas}pt; assert(calc.abs(n - 4) < 0.01, message: "lignes entre les deux : " + str(calc.round(n, digits: 2))) }\n`
  const source =
    gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) +
    ligne(1) +
    `#figure(rect(width: 100%, height: ${2 * pas}pt))\n\n` +
    ligne(2) +
    `#figure([#rect(width: 100%, height: ${1.5 * pas}pt)<image-basse>])\n\n` +
    ligne(3) +
    mesure +
    // Une image d'une ligne et demie : une demi-ligne sous la ligne 2, hors de ses jambages ; la suite sur la
    // grille, une ligne plus bas.
    `#context { let haut = query(<image-basse>).first().location().position().y; let l2 = query(<l2>).first().location().position().y; ` +
    `let l3 = query(<l3>).first().location().position().y; ` +
    `assert(calc.abs((haut - l2) / ${pas}pt - 1.5) < 0.01, message: "pas de demi-ligne avant l'image : " + str((haut - l2) / ${pas}pt)); ` +
    `assert(calc.abs((l3 - l2) / ${pas}pt - 4) < 0.01, message: "ligne suivante : " + str((l3 - l2) / ${pas}pt)) }\n`
  await compilerPdf(source, { polices: polices(m), wasm: wasm() })
})

test('image (16/12/2026) : un dépassement d’un quart de ligne au plus est coupé en bas, au-delà une ligne de plus', async () => {
  const m = MODELE_EN_LIGNES
  const { pas } = grille(m)
  // Une image SVG pleine largeur, de la hauteur voulue (en lignes) : ses proportions suivent la largeur du texte.
  const largeur = (m.page.largeur - m.marges.interieure - m.marges.exterieure) * (72 / 25.4)
  const image = (lignes) =>
    // Telle que l'écrit l'export de BlockNote : dans un `figure`, dans un bloc qui règle son alignement.
    `#[#show figure: set align(left); #figure(image(bytes("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 ${Math.round((1000 * lignes * pas) / largeur)}'>` +
    `<rect width='100%' height='100%' fill='gray'/></svg>"), format: "svg"), alt: "")]\n\n`
  const ligne = (n) => `#metadata(none)<l${n}>#"Ligne."\n\n`
  const y = (n) => `query(<l${n}>).first().location().position().y`
  const source =
    gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) +
    ligne(1) +
    // Deux lignes et un cinquième : coupée à deux lignes (avec ses deux demi-lignes, trois lignes).
    image(2.2) +
    ligne(2) +
    // Deux lignes et trois dixièmes : gardée telle quelle, sur quatre lignes.
    image(2.3) +
    ligne(3) +
    `#context { let d12 = (${y(2)} - ${y(1)}) / ${pas}pt; let d23 = (${y(3)} - ${y(2)}) / ${pas}pt; ` +
    `assert(calc.abs(d12 - 4) < 0.01, message: "coupée : " + str(calc.round(d12, digits: 2))); ` +
    `assert(calc.abs(d23 - 5) < 0.01, message: "gardée : " + str(calc.round(d23, digits: 2))) }\n`
  await compilerPdf(source, { polices: polices(m), wasm: wasm() })
})

test('numéros de page (30/11/2026) : un premier numéro à −1 ; zéro et moins ne s’affichent pas, puis 1, 2', async () => {
  const m = structuredClone(MODELE_EN_LIGNES)
  m.folio = { ...m.folio, position: 'bas-centre', depart: -1 }
  const source =
    gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) +
    ['Pageun', 'Pagedeux', 'Pagetrois', 'Pagequatre'].map((mot) => `#"${mot}."`).join('\n\n#pagebreak()\n\n') +
    '\n'
  const pdf = await compilerPdf(source, { polices: polices(m), wasm: wasm() })
  const dossier = mkdtempSync(join(tmpdir(), 'folio-'))
  try {
    writeFileSync(join(dossier, 'a.pdf'), pdf)
    let x = ''
    try {
      x = execFileSync('pdftotext', ['-layout', join(dossier, 'a.pdf'), '-'], { encoding: 'utf8' })
    } catch (e) {
      assert.fail(`pdftotext introuvable ou en échec (poppler-utils requis) : ${e.message}`)
    }
    // Le numéro en bas de chaque page, ou rien (le titre courant, en haut, n'est pas un nombre).
    const numeros = x
      .split('\f')
      .slice(0, 4)
      .map((p) => p.trim().match(/(\d+)$/)?.[1] ?? '')
    assert.deepEqual(numeros, ['', '', '1', '2'])
  } finally {
    rmSync(dossier, { recursive: true, force: true })
  }
})

test('pas de numéro sur la page qui porte le titre du livre (06/12/2026), en bas comme en haut ; les autres le gardent', async () => {
  for (const position of ['bas-centre', 'haut-exterieur']) {
    const m = structuredClone(MODELE_EN_LIGNES)
    m.folio = { ...m.folio, position, depart: 1 }
    m.enTete = { ...m.enTete, gauche: 'rien', droite: 'rien' }
    const source =
      gabaritTypst(m, { langue: 'fr' }) +
      `#"Mentions."\n\n#pagebreak()\n\n#amend-titre[#"Petit conte"]\n\n#amend-sous-titre[#"Essai"]\n\n#pagebreak()\n\n#"Texte."\n`
    const pdf = await compilerPdf(source, { polices: polices(m), wasm: wasm() })
    const dossier = mkdtempSync(join(tmpdir(), 'folio-titre-'))
    try {
      writeFileSync(join(dossier, 'a.pdf'), pdf)
      const x = execFileSync('pdftotext', ['-layout', join(dossier, 'a.pdf'), '-'], { encoding: 'utf8' })
      const numeros = x
        .split('\f')
        .slice(0, 3)
        .map((page) => page.match(/\b\d+\b/)?.[0] ?? '')
      assert.deepEqual(numeros, ['1', '', '3'], position)
    } finally {
      rmSync(dossier, { recursive: true, force: true })
    }
  }
})

test('pas d’en-tête sur la page qui porte le titre du livre (06/12/2026) ; les autres le gardent', async () => {
  const m = structuredClone(MODELE_EN_LIGNES)
  m.enTete = { ...m.enTete, gauche: 'titreDocument', droite: 'titreDocument', petitesCapitales: false }
  // Le titre du livre en page 2 (paire) puis en page 3 (impaire) : l'en-tête manque sur ces deux pages seulement.
  const source =
    gabaritTypst(m, { titre: 'Courant', langue: 'fr' }) +
    `#"Mentions."\n\n#pagebreak()\n\n#amend-titre[#"Petit conte"]\n\n#pagebreak()\n\n#amend-titre[#"Autre conte"]\n\n#pagebreak()\n\n#"Texte."\n`
  const pdf = await compilerPdf(source, { polices: polices(m), wasm: wasm() })
  const dossier = mkdtempSync(join(tmpdir(), 'entete-titre-'))
  try {
    writeFileSync(join(dossier, 'a.pdf'), pdf)
    const x = execFileSync('pdftotext', ['-layout', join(dossier, 'a.pdf'), '-'], { encoding: 'utf8' })
    const enTetes = x
      .split('\f')
      .slice(0, 4)
      .map((page) => page.includes('Courant'))
    assert.deepEqual(enTetes, [true, false, false, true])
  } finally {
    rmSync(dossier, { recursive: true, force: true })
  }
})

test('le contrôle mord : un bloc de cinq points glissé dans le livre met la suite hors grille', async () => {
  const fausse =
    gabaritTypst(MODELE_EN_LIGNES, { titre: 'Essai', langue: 'fr' }) +
    LIVRE.replace('#quote(block: true)', '#block(height: 5pt)\n\n#quote(block: true)')
  await assert.rejects(
    compilerPdf(fausse + controle(MODELE_EN_LIGNES), { polices: polices(MODELE_EN_LIGNES), wasm: wasm() }),
    /hors grille/,
  )
})

test('modèle en lignes : les titres à la suite, un autre pas, des demi-lignes partout', async () => {
  const m = structuredClone(MODELE_EN_LIGNES)
  Object.assign(m.grille, { corps: 10, interligne: 12.5, lignes: 36 })
  m.chapitre.debut = 'continuer'
  m.ouverture2.debut = 'continuer'
  m.folio.position = 'haut-exterieur'
  for (const [nom, avant, apres] of [
    ['titre1', 2.5, 1],
    ['titre2', 1.5, 1.5],
    ['titre3', 0.5, 0],
    ['titre4', 0, 0.5],
    ['citation', 1, 0.5],
    ['legende', 0, 0],
  ])
    Object.assign(m.styles[nom], { blancAvant: avant, blancApres: apres })
  m.styles.titre3.corps = 18
  await compiler(m)
})

test('modèle en lignes : le livre exporté par BlockNote se compile', async () => {
  const t = (text, styles = {}) => ({ type: 'text', text, styles })
  const editeur = BlockNoteEditor.create({ schema: schemaLivre })
  editeur.replaceBlocks(editeur.document, [
    { type: 'titre', content: [t('Petit conte immoral')] },
    { type: 'sousTitre', content: [t('Un essai')] },
    { type: 'tableDesMatieres', props: { profondeur: 3 } },
    { type: 'heading', props: { level: 1 }, content: [t('Premier chapitre')] },
    {
      type: 'paragraph',
      content: [t('Un '), t('texte', { surligne: true }), { type: 'note', props: { texte: 'Une note.' } }, t('.')],
    },
    { type: 'quote', content: [t('Une citation.')] },
    { type: 'paragraph', content: [] },
    { type: 'divider' },
    { type: 'heading', props: { level: 2 }, content: [t('Un chapitre')] },
    { type: 'bulletListItem', content: [t('un')] },
    {
      type: 'table',
      content: { type: 'tableContent', rows: [{ cells: ['Année', 'Titre'] }, { cells: ['1967', 'Conte'] }] },
    },
    { type: 'legende', content: [t('Une légende.')] },
    { type: 'heading', props: { level: 4 }, content: [t('Un intertitre')] },
    { type: 'bibliographie', content: [t('Choay, Françoise, L’urbanisme, Paris, Seuil, 1965.')] },
  ])
  const { source, fichiers } = await versTypst(editeur, editeur.document, MODELE_EN_LIGNES, {
    titre: 'Essai',
    langue: 'fr',
    surlignage: SURLIGNAGE_DU_LIVRE,
  })
  assert.match(source, /^#set document\(title: "Essai"\)\n#let amend-pas = 14pt\n/)
  const pdf = await compilerPdf(source, { fichiers, polices: polices(MODELE_EN_LIGNES), wasm: wasm() })
  assert.ok(pages(pdf) >= 3)
})

test('une page est pleine : la dernière ligne de la grille est prise, que la page commence par du texte ou par un titre', async () => {
  // Remplace le « jeu en bas de page » du gabarit en points (22/11/2026) : avec la brique, une page qui commence
  // par un intertitre ne perd pas sa dernière ligne. Des paragraphes d'une ligne ; le titre 4 (une ligne de
  // blanc avant, que Typst retire en haut de page, et une ligne de titre) arrive après une page pleine.
  const m = MODELE_EN_LIGNES
  const n = m.grille.lignes
  const ligne = '#metadata(none)<repere>#"Une ligne."\n\n'
  const livre = ligne.repeat(n) + '#heading(level: 4)[#"Intertitre"]\n\n' + ligne.repeat(2 * n)
  // Sur la page 1 : n lignes de texte. Sur la page 2 : le titre puis n − 1 lignes, la dernière sur la ligne n.
  const pleines =
    `#context { let parPage(p) = query(<repere>).filter(r => r.location().page() == p); ` +
    `let derniere(p) = calc.round((parPage(p).last().location().position().y - ${m.marges.haut}mm) / ${grille(m).pas}pt); ` +
    `assert(parPage(1).len() == ${n}, message: "page 1 : " + str(parPage(1).len()) + " lignes"); ` +
    `assert(parPage(2).len() == ${n - 1}, message: "page 2 : " + str(parPage(2).len()) + " lignes sous le titre"); ` +
    `assert(derniere(1) == ${n - 1} and derniere(2) == ${n - 1}, message: "dernière ligne : " + str(derniere(1)) + ", " + str(derniere(2))) }\n`
  // Le titre 4 du modèle d'essai a une ligne de blanc avant et aucune après : en haut de page, il occupe une ligne.
  await compilerPdf(
    gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) +
      livre +
      controle(m).replace('reperes.len() > 40', 'reperes.len() > 0') +
      pleines,
    {
      polices: polices(m),
      wasm: wasm(),
    },
  )
})

test('un tableau plus haut que la page se coupe et continue page suivante ; la suite revient sur la grille (06/12/2026)', async () => {
  const m = MODELE_EN_LIGNES
  const cellule = (i) =>
    `[#"Zones recouvertes de bâtiments ou d’autres types de constructions, ligne ${i}"], [#"Sols nus, ligne ${i}"]`
  const lignes = Array.from({ length: 40 }, (_, i) => cellule(i)).join(', ')
  const livre =
    p() +
    `#table(columns: (auto, auto), stroke: 0.5pt + amend-filet, inset: 6pt, ` +
    `[#metadata(none)<premiere>#"Sols artificialisés"], [#"Sols non artificialisés"], ${lignes}, ` +
    `[#metadata(none)<derniere>#"Dernière ligne"], [#"Fin"])\n\n` +
    `#amend-legende[#"Tableau : une légende."]\n\n` +
    Array.from({ length: 45 }, () => p()).join('') +
    // Un tableau court, après, là où il tient : il n'est pas coupé.
    `#table(columns: (auto, auto), stroke: 0.5pt + amend-filet, inset: 6pt, [#metadata(none)<court-debut>#"Année"], [#"Titre"], [#metadata(none)<court-fin>#"1967"], [#"Petit conte"])\n\n` +
    p()
  // Le contrôle, en Typst : la fin du tableau est plus loin que son début, et dans la zone de texte de sa page
  // (elle ne déborde ni sur la marge ni sur le folio) ; tout paragraphe qui suit commence sur la grille.
  const { pas, lignes: parPage } = grille(m)
  const controleDuTableau =
    `#context { let a = query(<premiere>).first().location(); let z = query(<derniere>).first().location(); ` +
    `assert(z.page() > a.page(), message: "le tableau n'est pas coupé"); ` +
    `assert(z.position().y < ${m.marges.haut}mm + ${parPage * pas}pt, message: "la fin du tableau déborde de la zone de texte"); ` +
    `assert(query(<court-debut>).first().location().page() == query(<court-fin>).first().location().page(), message: "un tableau court est coupé"); ` +
    `let reperes = query(<repere>); assert(reperes.len() > 40, message: "repères absents"); ` +
    `for r in reperes { let n = (r.location().position().y - ${m.marges.haut}mm) / ${pas}pt; ` +
    `assert(calc.abs(n - calc.round(n)) < 0.01, message: "hors grille après le tableau, page " + str(r.location().page())) } }\n`
  const pdf = await compilerPdf(gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) + livre + controleDuTableau, {
    polices: polices(m),
    wasm: wasm(),
  })
  assert.ok(Buffer.from(pdf).toString('latin1').startsWith('%PDF-'))
  assert.ok(pages(pdf) >= 4)
})

test('un tableau qui ne tient pas dans le bas de la page y commence et se coupe dans une cellule : pas de bas de page vide (06/12/2026)', async () => {
  const m = MODELE_EN_LIGNES
  const long =
    'La France s’engage à réduire l’artificialisation des sols, dans les conditions prévues au présent chapitre. '
  // Quelques paragraphes, puis un tableau de deux lignes dont la seconde est haute (thèse, p. 166).
  const livre =
    Array.from({ length: 4 }, () => p()).join('') +
    `#metadata(none)<avant>#"Mais le fond reste le même :"\n\n` +
    `#table(columns: (1fr, 1fr), stroke: 0.5pt + amend-filet, inset: 6pt, ` +
    `[#metadata(none)<debut>#"Rose"], [#"Bleu"], [#"${long.repeat(8)}"#metadata(none)<fin>], [#"${long.repeat(5)}"])\n\n` +
    Array.from({ length: 12 }, () => p()).join('')
  const { pas } = grille(m)
  const controle =
    `#context { let a = query(<avant>).first().location(); let d = query(<debut>).first().location(); ` +
    `let f = query(<fin>).first().location(); ` +
    `assert(d.page() == a.page(), message: "le tableau a quitté la page de ce qui le précède"); ` +
    `assert(f.page() == d.page() + 1, message: "le tableau n'est pas coupé dans sa cellule"); ` +
    `for r in query(<repere>) { let n = (r.location().position().y - ${m.marges.haut}mm) / ${pas}pt; ` +
    `assert(calc.abs(n - calc.round(n)) < 0.01, message: "hors grille après le tableau, page " + str(r.location().page())) } }\n`
  const pdf = await compilerPdf(gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) + livre + controle, {
    polices: polices(m),
    wasm: wasm(),
  })
  assert.ok(Buffer.from(pdf).toString('latin1').startsWith('%PDF-'))
})

// Les exceptions de haut de page (Sylvain, 06/12/2026 : « créer des exceptions de haut de page pour gérer les
// titres et autres styles », « 1 à 5, le blanc avant reste »). Tout est mesuré par Typst : `haut(nom)` est la
// position d'un repère, en lignes depuis le haut de la zone de texte.
const mesures = (m, corps) =>
  `#context { let haut(nom) = (query(label(nom)).first().location().position().y - ${m.marges.haut}mm) / ${grille(m).pas}pt; ` +
  `let page(nom) = query(label(nom)).first().location().page(); ` +
  `let egal(a, b, message) = assert(calc.abs(a - b) < 0.02, message: message + " : " + str(calc.round(a, digits: 2)) + " au lieu de " + str(calc.round(b, digits: 2))); ` +
  `${corps} }\n`
const compilerAvec = (m, livre, corps) =>
  compilerPdf(
    gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) +
      livre +
      controle(m).replace('reperes.len() > 40', 'reperes.len() > 0') +
      mesures(m, corps),
    { polices: polices(m), wasm: wasm() },
  )
const uneLigne = '#metadata(none)<repere>#"Une ligne."\n\n'
const marque = (nom) => `#metadata(none)<${nom}>`

test('haut de page, titre dans le fil : il commence sur la première ligne, son blanc et son complément passent dessous', async () => {
  // Le titre 3 du modèle d'essai : une ligne et demie avant, une demi-ligne après, 13 pt (deux lignes de 14).
  const m = MODELE_EN_LIGNES
  const n = m.grille.lignes
  const titre = (nom) => `#heading(level: 3)[${marque(nom)}#"Intertitre"]\n\n`
  const livre =
    uneLigne.repeat(3) +
    titre('milieu') +
    `${marque('apres-milieu')}${uneLigne}` +
    uneLigne.repeat(n - 8) +
    // La page est pleine : le titre suivant tombe en haut de la page 2 ; un autre, après un saut de page.
    titre('pousse') +
    `${marque('apres-pousse')}${uneLigne}` +
    `#pagebreak()\n\n` +
    titre('saute') +
    `${marque('apres-saute')}${uneLigne}`
  await compilerAvec(
    m,
    livre,
    // Au milieu : le complément est au-dessus du titre (il ne commence pas sur une ligne). En haut : sur la première.
    `assert(calc.abs(haut("milieu") - calc.round(haut("milieu"))) > 0.02, message: "au milieu de la page, le complément est au-dessus"); ` +
      `assert(page("pousse") == 2 and page("saute") == 3, message: "pages des titres : " + str(page("pousse")) + ", " + str(page("saute"))); ` +
      `egal(haut("pousse"), 0, "titre poussé en haut de page"); egal(haut("saute"), 0, "titre après un saut de page"); ` +
      // La hauteur occupée ne change pas : au milieu, quatre lignes ; en haut, trois (Typst y retire la ligne
      // entière de blanc avant, comme avant ce lot), la demi-ligne et le complément sous le titre.
      `egal(haut("apres-pousse"), 3, "texte sous le titre poussé"); egal(haut("apres-saute"), 3, "texte sous le titre après un saut"); ` +
      `egal(haut("apres-milieu"), 7, "texte sous le titre du milieu")`,
  )
})

test('haut de page, titre qui ouvre sa page : le blanc avant reste, deux titres d’une et de deux lignes commencent à la même hauteur', async () => {
  // Le titre 1 (treize lignes avant) et le titre 2 (cinq) du modèle d'essai ouvrent en belle page.
  const m = MODELE_EN_LIGNES
  const long = 'Un titre long, qui passe sur deux lignes dans un format aussi étroit que celui de ce livre'
  const livre =
    `#heading(level: 1)[${marque('un-court')}#"Partie"]\n\n${uneLigne}` +
    `#heading(level: 1)[${marque('un-long')}#"${long}, et plus encore s’il le faut"]\n\n${uneLigne}` +
    `#heading(level: 2)[${marque('deux-court')}#"Chapitre"]\n\n${marque('sous-court')}${uneLigne}` +
    `#heading(level: 2)[${marque('deux-long')}#"${long}"]\n\n${marque('sous-long')}${uneLigne}`
  await compilerAvec(
    m,
    livre,
    `egal(haut("un-court"), 13, "titre 1 d'une ligne"); egal(haut("un-long"), 13, "titre 1 de deux lignes"); ` +
      `egal(haut("deux-court"), 5, "titre 2 d'une ligne"); egal(haut("deux-long"), 5, "titre 2 de deux lignes"); ` +
      // Cinq lignes avant, le titre (une ou deux lignes), quatre après.
      `egal(haut("sous-court"), 10, "texte sous le titre 2 d'une ligne"); egal(haut("sous-long"), 11, "texte sous le titre 2 de deux lignes")`,
  )
})

test('haut de page, titre et sous-titre du livre : le blanc avant reste, le complément passe dessous', async () => {
  // Le titre du modèle d'essai : cinq lignes avant, 20 pt (deux lignes de 14), une après ; le sous-titre, 14 pt
  // (deux lignes), quatre après. Le sous-titre n'est pas en haut de page : son complément reste au-dessus de lui.
  const m = MODELE_EN_LIGNES
  const { pas } = grille(m)
  const complement = (2 * pas - m.styles.sousTitre.corps * m.grille.hauteurTitre) / pas
  const livre =
    `#amend-titre[${marque('titre')}#"Petit conte"]\n\n#amend-sous-titre[${marque('sous-titre')}#"Un essai"]\n\n${marque('texte')}${uneLigne}` +
    `#pagebreak()\n\n#amend-sous-titre[${marque('seul')}#"Un sous-titre seul"]\n\n${uneLigne}`
  await compilerAvec(
    m,
    livre,
    `egal(haut("titre"), 5, "titre du livre"); egal(haut("sous-titre"), ${8 + complement}, "sous-titre"); egal(haut("texte"), 14, "texte"); ` +
      `egal(haut("seul"), 0, "sous-titre en haut de page, sans blanc avant")`,
  )
})

test('haut de page, citation, légende et bibliographie : la demi-ligne avant passe après', async () => {
  const m = {
    ...MODELE_EN_LIGNES,
    styles: { ...MODELE_EN_LIGNES.styles, bibliographie: { corps: 10, blancAvant: 0.5, blancApres: 0.5 } },
  }
  const n = m.grille.lignes
  const blocs = {
    citation: (nom) => `#quote(block: true)[${marque(nom)}#"Une citation."]\n\n`,
    legende: (nom) => `#amend-legende[${marque(nom)}#"Une légende."]\n\n`,
    bibliographie: (nom) => `#amend-bibliographie[${marque(nom)}#"Ascher, François."]\n\n`,
  }
  for (const [sorte, bloc] of Object.entries(blocs)) {
    const livre =
      uneLigne.repeat(2) +
      bloc('milieu') +
      `${marque('apres-milieu')}${uneLigne}` +
      uneLigne.repeat(n - 5) +
      bloc('pousse') +
      `${marque('apres-pousse')}${uneLigne}` +
      `#pagebreak()\n\n` +
      bloc('saute') +
      `${marque('apres-saute')}${uneLigne}`
    const apres = 2
    // Dans la bibliographie (un paragraphe explicite, pour le retrait suspendu), Typst rend la position du
    // repère au pied de sa ligne : une ligne plus bas que pour les autres (mesuré le 06/12/2026).
    const pied = sorte === 'bibliographie' ? 1 : 0
    await compilerAvec(
      m,
      livre,
      `egal(haut("milieu"), ${2.5 + pied}, "${sorte} au milieu de la page"); ` +
        `assert(page("pousse") == 2 and page("saute") == 3, message: "${sorte}, pages : " + str(page("pousse")) + ", " + str(page("saute"))); ` +
        `egal(haut("pousse"), ${pied}, "${sorte} poussée en haut de page"); egal(haut("saute"), ${pied}, "${sorte} après un saut de page"); ` +
        `egal(haut("apres-pousse"), ${apres}, "texte sous la ${sorte} poussée"); egal(haut("apres-saute"), ${apres}, "texte sous la ${sorte} après un saut"); ` +
        `egal(haut("apres-milieu"), 4, "texte sous la ${sorte} du milieu")`,
    )
  }
})

test('haut de page, tableau : pas de demi-ligne avant lui ; ailleurs, elle y est', async () => {
  const m = MODELE_EN_LIGNES
  const n = m.grille.lignes
  const tableau = (nom) =>
    `#table(columns: (auto, auto), stroke: 0.5pt + amend-filet, inset: 6pt, [${marque(nom)}#"Année"], [#"Titre"], [#"1967"], [#"Petit conte"])\n\n`
  // Trois tableaux : au milieu d'une page, poussé en haut de la suivante par une page pleine, après un saut de page.
  const livre =
    uneLigne.repeat(2) +
    tableau('milieu') +
    `${marque('apres-milieu')}${uneLigne}` +
    `#pagebreak()\n\n` +
    uneLigne.repeat(n) +
    tableau('pousse') +
    uneLigne +
    `#pagebreak()\n\n` +
    tableau('saute') +
    uneLigne
  // Le repère est dans la première cellule : sous le filet, à la marge intérieure de la cellule (6 pt).
  const marge = 6 / grille(m).pas
  await compilerAvec(
    m,
    livre,
    `egal(haut("milieu"), 2.5 + ${marge}, "tableau au milieu de la page"); ` +
      `assert(page("pousse") == 3 and page("saute") == 4, message: "pages des tableaux : " + str(page("pousse")) + ", " + str(page("saute"))); ` +
      `egal(haut("pousse"), ${marge}, "tableau poussé en haut de page"); egal(haut("saute"), ${marge}, "tableau après un saut de page")`,
  )
})

test('pages blanches (10/12/2026) : sans folio ni titre courant ; une page d’image ou de texte garde le sien', async () => {
  const m = structuredClone(MODELE_EN_LIGNES)
  m.folio = { ...m.folio, position: 'bas-centre', depart: 1 }
  // Comme l'export : les blocs écrits voisins d'un vide marqués ; deux sauts de page de suite, des lignes
  // blanches seules en fin de livre.
  const plein = (corps) => `#(amend-plein)${corps}#(amend-plein)\n\n`
  const source =
    gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) +
    plein('#"Pageun."') +
    '#amend-saut\n\n#amend-saut\n\n' +
    plein('#"Pagetrois."') +
    '#amend-saut\n\n' +
    plein('#box(width: 1cm, height: 1cm, fill: black)') +
    '#amend-saut\n\n#amend-blanc\n\n#amend-blanc\n'
  const pdf = await compilerPdf(source, { polices: polices(m), wasm: wasm() })
  const dossier = mkdtempSync(join(tmpdir(), 'blanches-'))
  try {
    writeFileSync(join(dossier, 'a.pdf'), pdf)
    let x = ''
    try {
      x = execFileSync('pdftotext', ['-layout', join(dossier, 'a.pdf'), '-'], { encoding: 'utf8' })
    } catch (e) {
      assert.fail(`pdftotext introuvable ou en échec (poppler-utils requis) : ${e.message}`)
    }
    const pages = x
      .split('\f')
      .slice(0, 5)
      .map((p) => p.trim())
    assert.deepEqual(
      pages.map((p) => p.match(/(\d+)$/)?.[1] ?? ''),
      ['1', '', '3', '4', ''],
    )
    assert.equal(pages[1], '', 'la page blanche n’a ni folio ni titre courant')
    assert.equal(pages[4], '', 'la dernière page, faite de lignes blanches, est blanche')
  } finally {
    rmSync(dossier, { recursive: true, force: true })
  }
})

test('page blanche avant une belle page (10/12/2026) : seule celle que Typst ajoute ; un chapitre de deux pages garde ses folios', async () => {
  const m = structuredClone(MODELE_EN_LIGNES)
  m.chapitre = { ...m.chapitre, debut: 'belle-page' }
  m.folio = { ...m.folio, position: 'bas-centre', depart: 1 }
  // « Un » sur deux pages (1 et 2), « Deux » en page 3, « Trois » après la page 4 laissée blanche.
  const source =
    gabaritTypst(m, { titre: 'Essai', langue: 'fr' }) +
    '#heading(level: 1)[#"Un"]\n\n#"Pageun."\n\n#pagebreak()\n\n#"Pagedeux."\n\n' +
    '#heading(level: 1)[#"Deux"]\n\n#"Pagetrois."\n\n#heading(level: 1)[#"Trois"]\n\n#"Pagecinq."\n'
  const pdf = await compilerPdf(source, { polices: polices(m), wasm: wasm() })
  const dossier = mkdtempSync(join(tmpdir(), 'belle-page-'))
  try {
    writeFileSync(join(dossier, 'a.pdf'), pdf)
    let x = ''
    try {
      x = execFileSync('pdftotext', ['-layout', join(dossier, 'a.pdf'), '-'], { encoding: 'utf8' })
    } catch (e) {
      assert.fail(`pdftotext introuvable ou en échec (poppler-utils requis) : ${e.message}`)
    }
    const pages = x
      .split('\f')
      .slice(0, 5)
      .map((p) => p.trim())
    assert.match(
      pages[1],
      /Pagedeux\.[\s\S]*\b2$/,
      `la deuxième page du chapitre a son folio : ${JSON.stringify(pages)}`,
    )
    assert.equal(pages[3], '', `la page laissée blanche avant « Trois » : ${JSON.stringify(pages)}`)
    assert.match(pages[4], /Pagecinq/)
  } finally {
    rmSync(dossier, { recursive: true, force: true })
  }
})

test('retour à la ligne dans un titre (10/12/2026) : coupé dans la page, une espace dans la table et les signets', async () => {
  const t = (text) => ({ type: 'text', text, styles: {} })
  const editeur = BlockNoteEditor.create({ schema: schemaLivre })
  editeur.replaceBlocks(editeur.document, [
    { type: 'tableDesMatieres' },
    { type: 'heading', props: { level: 1 }, content: [t(' Nîmes, \nquartier ')] },
    { type: 'paragraph', content: [t('Texte.')] },
    // En gras, la ligne s'écrit `#strong("…")` : la coupure se pose entre deux appels.
    {
      type: 'heading',
      props: { level: 2 },
      content: [{ type: 'text', text: 'Gras, \nsur deux', styles: { bold: true } }],
    },
  ])
  const m = MODELE_EN_LIGNES
  const { source } = await versTypst(editeur, editeur.document, m, { titre: 'Essai', langue: 'fr' })
  assert.match(source, /#heading\(level: 1\)\[#"Nîmes,"#amend-coupure#"quartier"\]/)
  assert.match(source, /#heading\(level: 2\)\[#strong\("Gras,"\)#amend-coupure#strong\("sur deux"\)\]/)
  const pdf = await compilerPdf(source, { polices: polices(m), wasm: wasm() })
  // Les signets du PDF : une seule espace, ni retour à la ligne ni espace en trop (en UTF-16, ou en clair).
  const signets = [
    ...Buffer.from(pdf)
      .toString('latin1')
      .matchAll(/\/Title ?(?:<FEFF([0-9A-F]+)>|\(([^)]*)\))/g),
  ].map((r) => (r[1] ? Buffer.from(r[1], 'hex').swap16().toString('utf16le') : r[2]))
  assert.ok(
    signets.includes('Nîmes, quartier') && signets.includes('Gras, sur deux'),
    `signets : ${JSON.stringify(signets)}`,
  )
  const dossier = mkdtempSync(join(tmpdir(), 'coupure-'))
  try {
    writeFileSync(join(dossier, 'a.pdf'), pdf)
    let x = ''
    try {
      x = execFileSync('pdftotext', [join(dossier, 'a.pdf'), '-'], { encoding: 'utf8' })
    } catch (e) {
      assert.fail(`pdftotext introuvable ou en échec (poppler-utils requis) : ${e.message}`)
    }
    const pages = x.split('\f')
    // La table, une page laissée blanche, le chapitre en belle page.
    assert.ok(pages.length >= 3, `pages : ${JSON.stringify(pages)}`)
    const [table, , chapitre] = pages
    assert.match(table, /^Nîmes, quartier \. \./m, 'la table, sur une ligne')
    assert.doesNotMatch(table, /\u2060/, 'sans gluon invisible devant le numéro')
    assert.match(chapitre, /Nîmes,\nquartier/, `le titre, coupé : ${JSON.stringify(pages)}`)
  } finally {
    rmSync(dossier, { recursive: true, force: true })
  }
})

test('liste à cocher (09/12/2026) : la case en puce, le texte d’une ligne cochée barré, la suite sur la grille', async () => {
  const t = (text) => ({ type: 'text', text, styles: {} })
  const editeur = BlockNoteEditor.create({ schema: schemaLivre })
  const long = 'Relire tout le chapitre et vérifier les citations, assez longtemps pour passer à la ligne.'
  editeur.replaceBlocks(editeur.document, [
    { type: 'paragraph', content: [t('Avant.')] },
    { type: 'checkListItem', props: { checked: true }, content: [t(long)] },
    {
      type: 'checkListItem',
      content: [t('Envoyer à l’éditrice')],
      children: [
        { type: 'paragraph', content: [t('Avec la préface.')] },
        { type: 'checkListItem', props: { checked: true }, content: [t('Imbriquée')] },
      ],
    },
    { type: 'paragraph', content: [t('Après.')] },
  ])
  const m = MODELE_EN_LIGNES
  const { source } = await versTypst(editeur, editeur.document, m, {
    titre: 'Essai',
    langue: 'fr',
    cases: CASES_DU_LIVRE,
  })
  assert.match(source, /#list\(marker: amend-case\(true\), \[#strike\[#"Relire/)
  assert.match(
    source,
    /#list\(marker: amend-case\(false\), \[#"Envoyer à l’éditrice"\n\n#"Avec la préface\."\n\n#list\(marker: amend-case\(true\), \[#strike\[#"Imbriquée"\]\]\)\]\)/,
  )
  // Compilée, avec la case du design et sans (les signes de Typst) ; les paragraphes autour, repérés, sur la grille.
  for (const cases of [CASES_DU_LIVRE, undefined]) {
    const corps =
      p() +
      `#list(marker: amend-case(true), [#strike[#"${long}"]])\n#list(marker: amend-case(false), [#"Envoyer."\n\n#"Avec la préface."\n\n#list(marker: amend-case(true), [#strike[#"Imbriquée"]])])\n\n` +
      p() +
      p()
    const pdf = await compilerPdf(
      gabaritTypst(m, { titre: 'Essai', langue: 'fr', cases }) +
        corps +
        controle(m).replace('reperes.len() > 40', 'reperes.len() > 2'),
      { polices: polices(m), wasm: wasm() },
    )
    assert.ok(Buffer.from(pdf).toString('latin1').startsWith('%PDF-'))
  }
})
