// La lecture des fichiers d'environnement par les scripts de production
// (exploitation/prod/lire-env.sh, audit complet du 21/12/2026) : une seule copie,
// sourcée par chaque script, et le contrôle des valeurs écrites dans v2.env.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

const PROD = new URL('../../exploitation/prod/', import.meta.url).pathname
const lire = (f) => readFileSync(join(PROD, f), 'utf8')
const bash = (script, ...args) =>
  spawnSync('bash', ['-c', `source "${join(PROD, 'lire-env.sh')}"; ${script}`, 'x', ...args], { encoding: 'utf8' })

test('valeur_de : la dernière valeur, sans guillemets autour, sans exécuter le fichier ; vide sinon', () => {
  const dossier = mkdtempSync(join(tmpdir(), 'lire-env-'))
  try {
    const env = join(dossier, 'v2.env')
    writeFileSync(
      env,
      [
        'V2_A=premiere',
        'V2_A=derniere',
        'V2_EXPEDITEUR="amend.ink <no-reply@exemple.invalid>"',
        "V2_B='entre apostrophes'",
        'V2_C=a=b=c',
        'V2_D=$(touch ' + join(dossier, 'execute') + ')',
        '',
      ].join('\n'),
    )
    const v = (nom, fichier = env) => bash('valeur_de "$1" "$2"', fichier, nom).stdout.replace(/\n$/, '')
    assert.equal(v('V2_A'), 'derniere')
    assert.equal(v('V2_EXPEDITEUR'), 'amend.ink <no-reply@exemple.invalid>')
    assert.equal(v('V2_B'), 'entre apostrophes')
    assert.equal(v('V2_C'), 'a=b=c')
    assert.match(v('V2_D'), /^\$\(touch /)
    assert.ok(!readdirSync(dossier).includes('execute'), 'le fichier n’est jamais exécuté')
    assert.equal(v('V2_ABSENTE'), '')
    const absent = bash('set -euo pipefail; x=$(valeur_de "$1" V2_A); echo "[$x]"', join(dossier, 'absent.env'))
    assert.equal(absent.status, 0, 'un fichier absent ne fait pas sortir un script en set -e')
    assert.equal(absent.stdout, '[]\n')
    assert.equal(absent.stderr, '')
  } finally {
    rmSync(dossier, { recursive: true, force: true })
  }
})

test('simple : une clé s’écrit sans guillemets seulement sans espace, « # », guillemet ni « \\ »', () => {
  const simple = (v) => bash('simple "$1"', v).status === 0
  for (const v of ['0123abcdef', 'key-ABC_12.x', 'sk-ant-api03-xyz', 'a:b/c+d=']) assert.ok(simple(v), v)
  for (const v of ['', 'a b', 'a\tb', 'a#b', 'a"b', "a'b", 'a\\b', 'a\nb']) assert.ok(!simple(v), JSON.stringify(v))
})

test('une seule copie : chaque script qui lit un fichier d’environnement source lire-env.sh', () => {
  const scripts = readdirSync(PROD).filter((f) => f.endsWith('.sh') && f !== 'lire-env.sh')
  const lecteurs = scripts.filter((f) => /valeur_de /.test(lire(f)))
  assert.deepEqual(lecteurs.sort(), [
    'alerter.sh',
    'courrier.sh',
    'deployer.sh',
    'essayer.sh',
    'margo.sh',
    'restaurer.sh',
    'sauvegarder.sh',
    'veiller.sh',
  ])
  for (const f of scripts) {
    const s = lire(f)
    assert.doesNotMatch(s, /grep -E ["']\^\$1=/, `${f} : une copie de la lecture`)
    if (lecteurs.includes(f))
      assert.match(s, /^source "\$\(dirname "\$\{BASH_SOURCE\[0\]\}"\)\/lire-env\.sh"$/m, `${f} : source lire-env.sh`)
  }
})

test('margo.sh et courrier.sh contrôlent les valeurs avant d’écrire dans v2.env', () => {
  for (const [f, valeurs] of [
    ['margo.sh', ['"$SCALEWAY"', '"$ANTHROPIC"']],
    ['courrier.sh', ['"$CLE"', '"$DOMAINE"']],
  ]) {
    const s = lire(f)
    const ecriture = s.indexOf(`sed -i '/^V2_`)
    assert.ok(ecriture > 0, `${f} : écriture introuvable`)
    for (const v of valeurs) {
      const controle = s.indexOf(`simple ${v}`)
      assert.ok(controle > 0 && controle < ecriture, `${f} : ${v} contrôlé avant l’écriture`)
    }
  }
})

test('deployer.sh : V2_ADRESSE est contrôlée avant toute écriture (dépendances, client)', () => {
  const s = lire('deployer.sh')
  const controle = s.indexOf('if [[ -z "$V2_ADRESSE" ]]')
  assert.ok(controle > 0, 'contrôle de V2_ADRESSE introuvable')
  for (const ecriture of ['cd /opt/amend/app/v2', 'npm ci', 'rm -rf dist.neuf', 'mv dist.neuf dist'])
    assert.ok(controle < s.indexOf(ecriture), `contrôle avant « ${ecriture} »`)
  // Le fichier commun est sourcé avant le `cd` : deploy/deployer.sh lance ce script par un chemin relatif.
  assert.ok(s.indexOf('lire-env.sh"') < s.indexOf('cd /opt/amend/app/v2'))
})
