// La campagne de test (exploitation/campagne/verdicts.mjs) : verdicts,
// comparaison avec l'état de référence, rapport.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import {
  verdict,
  comparer,
  rapport,
  statutPour,
  referenceDepuis,
  cle,
  versionsEnLigne,
} from '../../exploitation/campagne/verdicts.mjs'

const joue = (nom, reussis, exceptions = 0, fois = 3) => ({ nom, fois, reussis, exceptions, notes: [] })
const releve = (navigateur, format, scenarios, famille = 'suivi') => ({ famille, navigateur, format, scenarios })

test('verdict : passé, échoué, instable, script en panne', () => {
  assert.equal(verdict({ fois: 3, reussis: 3, exceptions: 0 }), 'passe')
  assert.equal(verdict({ fois: 3, reussis: 0, exceptions: 0 }), 'echoue')
  assert.equal(
    verdict({ fois: 3, reussis: 0, exceptions: 2 }),
    'echoue',
    'allé au bout une fois : le produit est en cause',
  )
  assert.equal(verdict({ fois: 3, reussis: 0, exceptions: 3 }), 'panne', 'jamais allé au bout : le script est en cause')
  assert.equal(verdict({ fois: 3, reussis: 1, exceptions: 2 }), 'instable')
  assert.equal(
    verdict({ fois: 0, reussis: 0, exceptions: 0 }),
    'panne',
    'rien de joué (le lanceur joue au moins une fois)',
  )
})

const reference = {
  qualifiees: ['chromium/L', 'webkit/L'],
  scenarios: {
    [cle('suivi', 'A')]: { statut: 'attendu' },
    [cle('suivi', 'B')]: { statut: 'connu', note: 'défaut amont', lien: 'y-prosemirror#245' },
    [cle('suivi', 'C')]: { statut: 'diagnostic' },
    [cle('suivi', 'D')]: { statut: 'attendu', sauf: { webkit: { statut: 'connu', note: 'propre à WebKit' } } },
    [cle('suivi', 'Z')]: { statut: 'attendu' },
  },
}

test('statut : celui de la référence, sauf exception pour un navigateur ou un format', () => {
  assert.equal(statutPour(reference, cle('suivi', 'D'), 'chromium', 'L').statut, 'attendu')
  assert.deepEqual(statutPour(reference, cle('suivi', 'D'), 'webkit', 'L'), {
    statut: 'connu',
    note: 'propre à WebKit',
    lien: '',
    verdicts: null,
  })
  assert.equal(statutPour(reference, cle('suivi', 'inconnu'), 'chromium', 'L'), null)
  const precise = {
    scenarios: {
      k: { statut: 'attendu', sauf: { firefox: { statut: 'connu' }, 'firefox/S': { statut: 'diagnostic' } } },
    },
  }
  assert.equal(statutPour(precise, 'k', 'firefox', 'S').statut, 'diagnostic', 'le plus précis l’emporte')
  assert.equal(statutPour(precise, 'k', 'firefox', 'L').statut, 'connu')
})

test('comparaison : régression, défaut connu, défaut corrigé, diagnostic, nouveau, non joué', () => {
  const b = comparer(
    [releve('chromium', 'L', [joue('A', 0), joue('B', 0), joue('C', 0), joue('D', 3), joue('N', 3)])],
    reference,
  )
  assert.deepEqual(
    b.regressions.map((l) => l.nom),
    ['A'],
  )
  assert.deepEqual(
    b.connus.map((l) => l.nom),
    ['B'],
  )
  assert.deepEqual(
    b.nouveaux.map((l) => l.nom),
    ['N'],
  )
  assert.deepEqual(b.nonJoues, [cle('suivi', 'Z')])
  assert.equal(b.lignes.find((l) => l.nom === 'C').classe, 'diagnostic')
  assert.equal(b.echec, true, 'une régression fait échouer la campagne')
  const mieux = comparer([releve('chromium', 'L', [joue('A', 3), joue('B', 3)])], reference)
  assert.deepEqual(
    mieux.corriges.map((l) => l.nom),
    ['B'],
    'un défaut connu qui passe est signalé',
  )
  assert.equal(mieux.echec, false)
})

test('comparaison : un script en panne ou un scénario instable, sur un attendu, fait échouer aussi', () => {
  assert.equal(comparer([releve('chromium', 'L', [joue('A', 0, 3)])], reference).pannes.length, 1)
  assert.equal(comparer([releve('chromium', 'L', [joue('A', 0, 3)])], reference).echec, true)
  assert.equal(comparer([releve('chromium', 'L', [joue('A', 2)])], reference).instables.length, 1)
  // Sur un défaut connu, un résultat instable n'est pas une régression ; un script en panne se
  // répare (audit du 27/12/2026), sauf si c'est la panne que la référence a notée.
  assert.equal(comparer([releve('chromium', 'L', [joue('B', 1)])], reference).echec, false)
  const panne = comparer([releve('chromium', 'L', [joue('B', 0, 3)])], reference)
  assert.equal(panne.pannes.length, 1)
  assert.equal(panne.echec, true)
  const notee = {
    qualifiees: ['chromium/L'],
    scenarios: { [cle('suivi', 'B')]: { statut: 'connu', verdicts: { 'chromium/L': 'panne' } } },
  }
  assert.equal(comparer([releve('chromium', 'L', [joue('B', 0, 3)])], notee).echec, false)
})

test('comparaison : une famille demandée sans aucun relevé fait échouer, et le rapport la nomme (audit du 27/12/2026)', () => {
  const recu = [releve('chromium', 'L', [joue('A', 3)])]
  const attendus = [
    { famille: 'suivi', ou: 'chromium/L' },
    { famille: 'suivi', ou: 'en ligne' },
    { famille: 'roles', ou: 'chromium/L' },
  ]
  const b = comparer(recu, reference, attendus)
  assert.deepEqual(b.sansReleve, attendus.slice(1))
  assert.equal(b.echec, true)
  const texte = rapport(b, { date: 'x' })
  assert.match(texte, /Familles sans aucun relevé \(2\).*suivi \(en ligne\), roles \(chromium\/L\)/)
  assert.doesNotMatch(texte, /Aucune régression/)
  assert.equal(comparer(recu, reference, attendus.slice(0, 1)).echec, false)
})

test('comparaison : l’exception d’un navigateur vaut pour lui seul', () => {
  const b = comparer([releve('webkit', 'L', [joue('D', 0)]), releve('chromium', 'L', [joue('D', 0)])], reference)
  assert.deepEqual(
    b.connus.map((l) => l.ou),
    ['webkit/L'],
  )
  assert.deepEqual(
    b.regressions.map((l) => l.ou),
    ['chromium/L'],
  )
})

test('comparaison : une combinaison jamais passée au bilan n’a pas de régression, tout y est à qualifier', () => {
  const b = comparer([releve('firefox', 'S', [joue('A', 0), joue('B', 3), joue('D', 0, 3)])], reference)
  assert.deepEqual(
    b.aQualifier.map((l) => l.nom),
    ['A', 'D'],
  )
  assert.equal(b.regressions.length + b.pannes.length, 0)
  assert.equal(b.echec, false)
})

test('rapport : le tableau par famille et les sections qui ont un contenu', () => {
  const b = comparer([releve('chromium', 'L', [joue('A', 0), joue('B', 0), joue('C', 3), joue('D', 3)])], reference)
  const texte = rapport(b, { date: '2026-11-13', commit: 'abc1234' })
  assert.match(texte, /^# Campagne de test de la v2, 2026-11-13 \(abc1234\)/)
  assert.match(texte, /\| suivi \| 1\/3 \|/, 'les diagnostics ne comptent pas dans le tableau')
  assert.match(texte, /## Régressions \(1\)/)
  assert.match(texte, /## Défauts connus toujours là \(1\)/)
  assert.match(texte, /y-prosemirror#245/)
  assert.doesNotMatch(texte, /## Scripts en panne/)
  assert.match(
    rapport(comparer([releve('chromium', 'L', [joue('A', 3)])], reference), { date: 'x' }),
    /Aucune régression/,
  )
})

test('référence de départ : attendu si le scénario passe partout, connu sinon, diagnostic d’après son nom', () => {
  const r = referenceDepuis(
    [
      releve('chromium', 'L', [joue('A', 3), joue('B', 3), joue('H13 (diagnostic de 4) relevé', 0)]),
      releve('webkit', 'L', [joue('A', 3), joue('B', 0)]),
      releve('firefox', 'L', [joue('A', 0)]),
    ],
    ['chromium/L', 'webkit/L'],
    { qualifiees: [], scenarios: { [cle('suivi', 'A')]: { statut: 'connu', note: 'déjà classé' } } },
  )
  assert.deepEqual(r.qualifiees, ['chromium/L', 'webkit/L'])
  assert.deepEqual(referenceDepuis([], ['firefox/S']).qualifiees, [], 'une combinaison sans relevé n’est pas qualifiée')
  assert.equal(r.scenarios[cle('suivi', 'A')].note, 'déjà classé', 'un scénario déjà classé n’est pas touché')
  assert.equal(r.scenarios[cle('suivi', 'B')].statut, 'connu')
  assert.equal(r.scenarios[cle('suivi', 'H13 (diagnostic de 4) relevé')].statut, 'diagnostic')
})

test('bilan : lit les relevés d’un dossier (sous-dossiers compris), écrit le rapport, sort en erreur sur une régression', () => {
  const dossier = mkdtempSync(join(tmpdir(), 'campagne-'))
  try {
    // Un scénario de la référence commitée, « attendu » sous Chromium en format L.
    const reference = JSON.parse(
      readFileSync(new URL('../../exploitation/campagne/reference.json', import.meta.url), 'utf8'),
    )
    const [k] = Object.entries(reference.scenarios).find(([, s]) => s.statut === 'attendu')
    const [famille, nom] = k.split(' :: ')
    const ecrire = (reussis) => {
      mkdirSync(join(dossier, 'releve-x'), { recursive: true })
      writeFileSync(
        join(dossier, 'releve-x', `campagne-${famille}-chromium-L.json`),
        JSON.stringify({ famille, navigateur: 'chromium', format: 'L', scenarios: [joue(nom, reussis)] }),
      )
    }
    const lancer = (...options) =>
      spawnSync(
        process.execPath,
        ['exploitation/campagne/bilan.mjs', dossier, `--rapport=${join(dossier, 'r.md')}`, ...options],
        { encoding: 'utf8' },
      )
    ecrire(3)
    assert.equal(lancer().status, 0)
    assert.match(readFileSync(join(dossier, 'r.md'), 'utf8'), /Aucune régression/)
    ecrire(0)
    assert.equal(lancer().status, 1, 'un scénario attendu qui ne passe plus')
    assert.match(readFileSync(join(dossier, 'r.md'), 'utf8'), /## Régressions \(1\)/)
    // Ce qui a été demandé, dit en options : une famille absente fait échouer (audit du 27/12/2026).
    ecrire(3)
    const demande = (...o) => lancer(`--familles=${famille}`, '--navigateurs=chromium', '--formats=L', ...o)
    assert.equal(demande().status, 0)
    const manque = demande('--en-ligne')
    assert.equal(manque.status, 1)
    assert.match(manque.stdout, /Familles sans aucun relevé \(1\)/)
    // Un relevé sans scénarios est nommé, sans pile brute.
    writeFileSync(join(dossier, 'campagne-vide.json'), 'null')
    const illisible = lancer()
    assert.equal(illisible.status, 2)
    assert.match(illisible.stderr, /relevé illisible : .*campagne-vide\.json/)
  } finally {
    rmSync(dossier, { recursive: true, force: true })
  }
})

test('un défaut connu dont le résultat a changé est signalé (P13), pas un connu stable', () => {
  const ref = {
    qualifiees: ['chromium/L'],
    scenarios: {
      [cle('suivi', 'K')]: { statut: 'connu', verdicts: { 'chromium/L': 'echoue', 'en ligne': 'passe' } },
      [cle('suivi', 'S')]: { statut: 'connu', verdicts: { 'chromium/L': 'echoue' } },
    },
  }
  const b = comparer(
    [
      releve('chromium', 'L', [joue('K', 0), joue('S', 0)]),
      { famille: 'suivi', navigateur: 'chromium', format: 'L', enLigne: true, scenarios: [joue('K', 0)] },
    ],
    ref,
  )
  assert.deepEqual(
    b.changes.map((l) => [l.nom, l.ou, l.verdict]),
    [['K', 'en ligne', 'echoue']],
  )
  const texte = rapport(b, { date: '2026-11-14', commit: 'abc' })
  assert.match(texte, /## Défauts connus dont le résultat a changé \(1\)/)
  assert.match(texte, /noté « passe », maintenant « echoue »/)
})

test('non joués : seulement les familles lancées ; un passage filtré est noté, pas compté', () => {
  const ref = {
    qualifiees: ['chromium/L'],
    scenarios: {
      [cle('suivi', 'A')]: { statut: 'attendu' },
      [cle('suivi', 'Z')]: { statut: 'attendu' },
      [cle('commentaires', 'D1')]: { statut: 'attendu' },
      [cle('roles', 'R1')]: { statut: 'attendu' },
      [cle('roles', 'R2')]: { statut: 'attendu' },
    },
  }
  const b = comparer(
    [releve('chromium', 'L', [joue('A', 3)]), { ...releve('chromium', 'L', [joue('R1', 3)], 'roles'), filtre: 'R1' }],
    ref,
  )
  assert.deepEqual(b.nonJoues, [cle('suivi', 'Z')], 'ni la famille non lancée, ni les scénarios écartés par le filtre')
  assert.deepEqual(b.filtrees, ['roles (« R1 »)'])
  assert.match(rapport(b, { date: 'x' }), /Passages filtrés \(roles \(« R1 »\)\)/)
  // La même famille passée aussi sans filtre (un autre navigateur) : ses manquants comptent.
  const complete = comparer(
    [
      { ...releve('chromium', 'L', [joue('R1', 3)], 'roles'), filtre: 'R1' },
      releve('webkit', 'L', [joue('R1', 3)], 'roles'),
    ],
    ref,
  )
  assert.deepEqual(complete.nonJoues, [cle('roles', 'R2')])
  assert.deepEqual(complete.filtrees, [])
})

test('version en ligne : changée seulement si les deux sont connues et diffèrent', () => {
  assert.deepEqual(versionsEnLigne('abc', 'abc'), { version: 'abc', versionChangee: false, versionInconnue: false })
  assert.deepEqual(versionsEnLigne('abc', 'def'), { version: 'def', versionChangee: true, versionInconnue: false })
  assert.deepEqual(versionsEnLigne(null, 'def'), { version: 'def', versionChangee: false, versionInconnue: true })
  assert.deepEqual(versionsEnLigne('abc', null), { version: null, versionChangee: false, versionInconnue: true })
  const enLigne = (v) => ({ famille: 'suivi', navigateur: 'chromium', format: 'L', enLigne: true, scenarios: [], ...v })
  const b = comparer([enLigne(versionsEnLigne(null, 'def'))], reference)
  assert.deepEqual(b.versionsChangees, [])
  assert.deepEqual(b.versionsInconnues, ['suivi'])
  const texte = rapport(b, { date: 'x' })
  assert.doesNotMatch(texte, /a changé pendant la campagne/)
  assert.match(texte, /Version servie en ligne inconnue au début ou à la fin \(suivi\)/)
  assert.match(
    rapport(comparer([enLigne(versionsEnLigne('abc', 'def'))], reference), { date: 'x' }),
    /La version servie en ligne a changé pendant la campagne/,
  )
})

test('bilan : une référence illisible est dite en une ligne ; le dossier du rapport est créé', () => {
  // Copie du script et de ses verdicts à côté d'une référence tronquée : la vraie n'est pas touchée.
  const dossier = mkdtempSync(join(tmpdir(), 'campagne-ref-'))
  try {
    for (const f of ['bilan.mjs', 'verdicts.mjs'])
      copyFileSync(new URL(`../../exploitation/campagne/${f}`, import.meta.url), join(dossier, f))
    mkdirSync(join(dossier, 'releves'))
    writeFileSync(
      join(dossier, 'releves', 'campagne-suivi-chromium-L.json'),
      JSON.stringify(releve('chromium', 'L', [joue('A', 3)])),
    )
    const lancer = (...args) =>
      spawnSync(process.execPath, [join(dossier, 'bilan.mjs'), join(dossier, 'releves'), ...args], {
        encoding: 'utf8',
      })
    writeFileSync(join(dossier, 'reference.json'), '{ "scenarios": {')
    const r = lancer()
    assert.equal(r.status, 2)
    assert.match(r.stderr, /^référence illisible : .*reference\.json/)
    assert.doesNotMatch(r.stderr, /at JSON\.parse/, 'pas de pile brute')
    writeFileSync(join(dossier, 'reference.json'), JSON.stringify(reference))
    const rapportDans = join(dossier, 'neuf', 'sous', 'r.md')
    assert.equal(lancer(`--rapport=${rapportDans}`).status, 0)
    assert.match(readFileSync(rapportDans, 'utf8'), /Aucune régression/)
  } finally {
    rmSync(dossier, { recursive: true, force: true })
  }
})
