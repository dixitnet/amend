// T1 : la décision du déploiement automatique (deploy/auto/maj.sh) : quels fichiers changés
// reconstruisent la v1, la v2, ou rien. Les motifs sont lus dans le script lui-même : un motif
// qui oublierait un dossier livrerait du code périmé sans erreur (audit du 16/11/2026).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const script = readFileSync(new URL('../../../deploy/auto/maj.sh', import.meta.url), 'utf8')
const motif = (cible) => {
  const m = new RegExp(`a_change '([^']+)' && ${cible}=1`).exec(script)
  assert.ok(m, `motif de ${cible} introuvable dans maj.sh`)
  return new RegExp(m[1])
}
const V1 = motif('V1')
const V2 = motif('V2')

test('déploiement : le code et les dépendances de la v1 la reconstruisent, pas le reste', () => {
  for (const f of [
    'client/src/home.js',
    'server/storage.js',
    'shared/diff.js',
    'deploy/deploy.sh',
    'package.json',
    'package-lock.json',
  ])
    assert.ok(V1.test(f), f)
  for (const f of [
    'v2/domaine/partage.js',
    'docs/journal-decisions.md',
    'CLAUDE.md',
    'tools/audit-ia.mjs',
    'deploy/auto/maj.sh',
    'v2/package.json',
  ])
    assert.ok(!V1.test(f), f)
})

test('déploiement : tout v2/ et son flux de tests reconstruisent la v2, pas le reste', () => {
  for (const f of [
    'v2/domaine/partage.js',
    'v2/package-lock.json',
    'v2/exploitation/prod/amend-v2.service',
    '.github/workflows/v2.yml',
  ])
    assert.ok(V2.test(f), f)
  for (const f of [
    'client/src/home.js',
    'docs/v2-veille.md',
    'tools/v2/x.js',
    '.github/workflows/tests.yml',
    'package.json',
  ])
    assert.ok(!V2.test(f), f)
})

test('déploiement : l’état porte l’avancement, et un déploiement interrompu est signalé sans être retenté', () => {
  for (const etat of ['encours', 'fait', 'echec']) assert.match(script, new RegExp(`\\$ENV2 ${etat}"`), etat)
  assert.match(script, /\$FAIT_ENV2 interrompu"/, 'interrompu')
  // « encours » est écrit avant les déploiements, « fait » après le dernier.
  assert.ok(script.indexOf('$ENV2 encours"') < script.indexOf('lancer v1'), 'encours avant le déploiement')
  assert.ok(script.lastIndexOf('$ENV2 fait"') > script.lastIndexOf('lancer v2'), 'fait après le déploiement')
})

// Audit complet du 04/12/2026 : rien ne comparait l'installeur (root, une fois) à ce que les
// scripts de déploiement appellent ensuite sans mot de passe, ni aux services que maj.sh surveille.
const lire = (chemin) => readFileSync(new URL(`../../../${chemin}`, import.meta.url), 'utf8')
const installeur = lire('deploy/auto/installer.sh')

test('déploiement : la règle sudo de l’installeur est celle des commandes appelées par les scripts', () => {
  const regle = /^amend ALL=\(root\) NOPASSWD: (.+)$/m.exec(installeur)?.[1].split(', ')
  assert.ok(regle, 'règle sudo introuvable dans installer.sh')
  const v1 = lire('deploy/deploy.sh')
  const service = /^SERVICE=(\S+)$/m.exec(v1)?.[1]
  const appels = [
    ...[...lire('v2/exploitation/prod/deployer.sh').matchAll(/^\s*sudo (systemctl [^|\n]+?)\s*(?:\||$)/gm)].map(
      (m) => m[1],
    ),
    ...[...v1.matchAll(/^\s*sudo (systemctl [^|\n]+?)\s*(?:\||$)/gm)].map((m) => m[1].replace('"$SERVICE"', service)),
  ].map((a) => `/usr/bin/${a}`)
  assert.ok(appels.length >= 3, 'appels sudo introuvables')
  assert.deepEqual([...new Set(appels)].sort(), [...regle].sort())
})

test('déploiement : chaque service posé par l’installeur est surveillé par maj.sh, et inversement', () => {
  const poses = [...installeur.matchAll(/install -m 644 "[^"]*\/([\w.-]+\.(?:service|timer))"/g)].map((m) => m[1])
  const enBoucle = /^for u in ([^;]+); do\n\s+install -m 644 "\$V2PROD\/\$u"/m.exec(installeur)?.[1].split(/\s+/) ?? []
  const surveilles = [...script.matchAll(/[\w/]+\/([\w.-]+\.(?:service|timer))/g)].map((m) => m[1])
  assert.ok(enBoucle.length, 'boucle des unités de la v2 introuvable dans installer.sh')
  assert.deepEqual([...new Set([...poses, ...enBoucle])].sort(), [...new Set(surveilles)].sort())
  assert.match(
    script,
    /bash "\$ALERTER" "des services installés ne sont plus ceux du dépôt/,
    'un courriel, pas une seule ligne au journal',
  )
})

// Audit complet du 21/12/2026 : la sortie d'un déploiement tué en route restait dans /tmp,
// et les fichiers d'état étaient créés lisibles par tous.
test('déploiement : la sortie de `lancer` d’un passage tué est retirée au passage suivant, sous le verrou', () => {
  const modele = /sortie=\$\(mktemp -t (amend-maj-sortie)\.XXXXXX\)/.exec(script)?.[1]
  assert.ok(modele, 'mktemp nommé introuvable dans lancer')
  const menage = script.indexOf(`-name '${modele}.*' -user "$(id -u)" -delete`)
  assert.ok(menage > 0, 'ménage des sorties restées introuvable')
  assert.ok(
    script.indexOf('flock -n 9 || exit 0') < menage,
    'après la prise du verrou : jamais la sortie d’un passage en cours',
  )
  assert.ok(menage < script.indexOf('lancer() {'), 'avant tout déploiement')
})

test('déploiement : l’installeur réserve les fichiers d’état à amend (mode 600)', () => {
  assert.match(
    installeur,
    /for f in \/opt\/amend\/deploiement-auto\.etat [^;]+; do\n\s+touch "\$f" && chown amend:amend "\$f" && chmod 600 "\$f"\n/,
  )
})
