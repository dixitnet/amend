// T1 : la sauvegarde de la v2 hors du VPS (04/12/2026), autonome de la v1 : ce que le NAS a le
// droit de tirer (sauvegarde-serveur-v2.sh) et l'envoi sur Proton (sauvegarde-vers-proton-v2.sh),
// joués pour de vrai avec un faux « proton-drive » qui imite les deux commandes documentées
// (`filesystem upload`, `filesystem list`) sur un dossier local. Ce qui compte : une archive n'est
// notée envoyée que si elle se relit à distance, un échec ne perd rien, rien de la v1 n'est lu.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  readdirSync,
  existsSync,
  rmSync,
  chmodSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const PROD = fileURLToPath(new URL('../../exploitation/prod/', import.meta.url))
const DISTANT = '/my-files/Sauvegardes/amend-v2'

/** Une fausse production : la sauvegarde de la nuit, le fichier d'environnement, un faux Proton. */
function monter(t, { dossiersDistants = true } = {}) {
  const d = mkdtempSync(join(tmpdir(), 'sauvegarde-v2-'))
  t.after(() => rmSync(d, { recursive: true, force: true }))
  const racine = join(d, 'sauvegardes-v2')
  mkdirSync(join(racine, 'courante', 'documents', 'Un-livre-abcdef12', 'images'), { recursive: true })
  writeFileSync(join(racine, 'courante', 'amendv2.dump'), 'PGDMP faux')
  writeFileSync(join(racine, 'courante', 'manifeste.json'), '{"tables":{}}')
  writeFileSync(join(racine, 'courante', 'amendv2.dump.tmp'), 'à moitié écrit')
  writeFileSync(join(racine, 'courante', 'documents', 'Un-livre-abcdef12', 'document.md'), '# Un livre\n')
  writeFileSync(join(d, 'v2.env'), 'V2_SECRET=secret-de-test\n')
  const distant = join(d, 'proton')
  if (dossiersDistants)
    for (const n of ['quotidiennes', 'secrets']) mkdirSync(join(distant, DISTANT, n), { recursive: true })
  const cli = join(d, 'proton-drive')
  writeFileSync(
    cli,
    `#!/bin/bash
echo "$*" >> "${d}/appels.log"
[ "$1" = "filesystem" ] || exit 2
cmd=$2; shift 2
if [ "$cmd" = "upload" ]; then
  [ -n "\${FAUX_ECHEC:-}" ] && { echo "erreur réseau" >&2; exit 1; }
  args=("$@"); n=\${#args[@]}; dest="\${args[$((n-1))]}"
  [ -d "${distant}$dest" ] || { echo "dossier introuvable : $dest" >&2; exit 1; }
  [ -n "\${FAUX_PERTE:-}" ] && exit 0
  for ((i=0; i<n-1; i++)); do cp "\${args[$i]}" "${distant}$dest/"; done
elif [ "$cmd" = "list" ]; then
  [ -d "${distant}$1" ] || { echo "dossier introuvable : $1" >&2; exit 1; }
  ls "${distant}$1"
fi
`,
  )
  chmodSync(cli, 0o755)
  const dest = join(racine, 'proton')
  const conf = join(d, 'conf')
  writeFileSync(conf, `PROTON_CLI=${cli}\nDEST=${dest}\n`)
  const env = { ...process.env, V2_SAUVEGARDES: racine, V2_ENV: join(d, 'v2.env'), AMEND_V2_PROTON_CONF: conf }
  delete env.SSH_ORIGINAL_COMMAND
  return {
    d,
    racine,
    dest,
    serveur: (commande, plus = {}) =>
      spawnSync('bash', [join(PROD, 'sauvegarde-serveur-v2.sh')], {
        env: { ...env, SSH_ORIGINAL_COMMAND: commande, ...plus },
        maxBuffer: 16 * 1024 * 1024,
      }),
    proton: (args = [], plus = {}) =>
      spawnSync('bash', [join(PROD, 'sauvegarde-vers-proton-v2.sh'), ...args], {
        env: { ...env, ...plus },
        encoding: 'utf8',
      }),
    distantes: (n) => readdirSync(join(distant, DISTANT, n)).sort(),
    contenu: (n, nom) => spawnSync('tar', ['tzf', join(distant, DISTANT, n, nom)], { encoding: 'utf8' }).stdout,
    registre: () => readFileSync(join(dest, 'proton-envoye.txt'), 'utf8').split('\n').filter(Boolean).sort(),
  }
}
const lister = (archive) => spawnSync('tar', ['tzf', '-'], { input: archive, encoding: 'utf8' }).stdout

test('NAS : la clé de sauvegarde de la v2 ne tire que la sauvegarde de la nuit, les secrets de la v2, ou signale', (t) => {
  const m = monter(t)
  const donnees = m.serveur('donnees')
  assert.equal(donnees.status, 0, String(donnees.stderr))
  const liste = lister(donnees.stdout)
  assert.match(liste, /^courante\/amendv2\.dump$/m)
  assert.match(liste, /^courante\/manifeste\.json$/m)
  assert.match(liste, /^courante\/documents\/Un-livre-abcdef12\/document\.md$/m)
  assert.doesNotMatch(liste, /\.tmp$/m, 'jamais une sauvegarde à moitié écrite')
  assert.doesNotMatch(liste, /v2\.env|proton/, 'ni les secrets ni les archives de Proton dans les données')
  const secrets = m.serveur('secrets')
  assert.equal(secrets.status, 0, String(secrets.stderr))
  assert.match(lister(secrets.stdout), /v2\.env$/m)
  assert.equal(m.serveur('signaler').status, 0)
  assert.ok(Date.parse(readFileSync(join(m.racine, 'copie-distante.txt'), 'utf8').trim()) > 0)
  // Tout le reste est refusé : pas de commande libre par cette clé.
  for (const c of ['', 'bash', 'donnees; cat /etc/passwd', 'cat /opt/amend/v2.env'])
    assert.equal(m.serveur(c).status, 2, c)
})

test('NAS : sans sauvegarde de la nuit, ou sans fichier d’environnement, un échec qui le dit', (t) => {
  const m = monter(t)
  rmSync(join(m.racine, 'courante', 'amendv2.dump'))
  assert.equal(m.serveur('donnees').status, 3)
  assert.equal(m.serveur('secrets', { V2_ENV: join(m.d, 'absent.env') }).status, 3)
})

test('Proton : un passage fabrique données et secrets de la v2, les envoie dans son dossier, relit, note', (t) => {
  const m = monter(t)
  const r = m.proton([], { HORODATAGE: '20261204-044500' })
  assert.equal(r.status, 0, r.stderr)
  assert.deepEqual(m.distantes('quotidiennes'), ['amendv2-20261204-044500.tar.gz'])
  assert.deepEqual(m.distantes('secrets'), ['amendv2-secrets-20261204-044500.tar.gz'])
  assert.match(m.contenu('quotidiennes', 'amendv2-20261204-044500.tar.gz'), /^courante\/amendv2\.dump$/m)
  assert.match(m.contenu('quotidiennes', 'amendv2-20261204-044500.tar.gz'), /document\.md$/m)
  assert.match(m.contenu('secrets', 'amendv2-secrets-20261204-044500.tar.gz'), /v2\.env$/m)
  assert.deepEqual(m.registre(), [
    'quotidiennes/amendv2-20261204-044500.tar.gz',
    'secrets/amendv2-secrets-20261204-044500.tar.gz',
  ])
  assert.ok(existsSync(join(m.dest, 'dernier-succes-proton')))
  assert.equal(m.proton(['age']).status, 0)
  const mode = (f) => spawnSync('stat', ['-c', '%a', f], { encoding: 'utf8' }).stdout.trim()
  assert.equal(mode(m.dest), '700')
  assert.equal(mode(join(m.dest, 'secrets', 'amendv2-secrets-20261204-044500.tar.gz')), '600')
  // Le même horodatage ne renvoie rien.
  const appels = () =>
    readFileSync(join(m.d, 'appels.log'), 'utf8')
      .split('\n')
      .filter((l) => l.startsWith('filesystem upload')).length
  const avant = appels()
  assert.equal(m.proton([], { HORODATAGE: '20261204-044500' }).status, 0)
  assert.equal(appels(), avant)
})

test('Proton : un envoi en échec ou perdu n’est pas noté envoyé ; la nuit suivante envoie ce qui manque', (t) => {
  const m = monter(t)
  assert.equal(m.proton(['age']).status, 1, 'aucun envoi encore')
  assert.equal(m.proton([], { HORODATAGE: '20261203-044500', FAUX_ECHEC: '1' }).status, 1)
  assert.deepEqual(m.registre(), [])
  assert.ok(existsSync(join(m.dest, 'dernier-echec-proton')))
  // Le CLI répond « bien » sans rien ranger : la relecture du dossier distant le voit.
  assert.equal(m.proton([], { HORODATAGE: '20261203-050000', FAUX_PERTE: '1' }).status, 1)
  assert.deepEqual(m.registre(), [])
  assert.equal(m.proton([], { HORODATAGE: '20261204-044500' }).status, 0)
  assert.ok(m.distantes('quotidiennes').includes('amendv2-20261203-044500.tar.gz'), 'l’archive de la veille part aussi')
  assert.ok(m.distantes('quotidiennes').includes('amendv2-20261204-044500.tar.gz'))
  assert.ok(!existsSync(join(m.dest, 'dernier-echec-proton')))
})

test('Proton : dossiers distants absents → échec explicite, rien de noté', (t) => {
  const m = monter(t, { dossiersDistants: false })
  const r = m.proton([], { HORODATAGE: '20261204-044500' })
  assert.equal(r.status, 1)
  assert.match(r.stderr, /ÉCHEC/)
  assert.deepEqual(m.registre(), [])
})

test('NAS : le tirage range données et secrets de la v2 chez lui, signale la copie, refuse une archive sans la base', (t) => {
  const m = monter(t)
  const nas = join(m.d, 'nas')
  // Le « ssh » du test : la commande forcée, lancée ici même (le dernier mot est la commande).
  const ssh = join(m.d, 'faux-ssh')
  writeFileSync(
    ssh,
    `#!/bin/bash\nSSH_ORIGINAL_COMMAND="\${@: -1}" V2_SAUVEGARDES="${m.racine}" V2_ENV="${join(m.d, 'v2.env')}" exec bash "${join(PROD, 'sauvegarde-serveur-v2.sh')}"\n`,
  )
  chmodSync(ssh, 0o755)
  const tirer = (plus = {}) =>
    spawnSync('bash', [join(PROD, '../nas/tirer-sauvegarde-v2.sh')], {
      env: {
        ...process.env,
        AMEND_V2_SAUVEGARDE_CONF: '/dev/null',
        HOTE: 'faux',
        DEST: nas,
        SSH_CMD: ssh,
        JOUR_SEMAINE: '5',
        ...plus,
      },
      encoding: 'utf8',
    })
  const r = tirer({ HORODATAGE: '20261204-040000' })
  assert.equal(r.status, 0, r.stderr)
  assert.deepEqual(readdirSync(join(nas, 'quotidiennes')), ['amendv2-20261204-040000.tar.gz'])
  assert.deepEqual(readdirSync(join(nas, 'secrets')), ['amendv2-secrets-20261204-040000.tar.gz'])
  assert.ok(existsSync(join(m.racine, 'copie-distante.txt')), 'le serveur sait que la copie a eu lieu')
  const age = spawnSync('bash', [join(PROD, '../nas/tirer-sauvegarde-v2.sh'), 'age'], {
    env: { ...process.env, AMEND_V2_SAUVEGARDE_CONF: '/dev/null', HOTE: 'faux', DEST: nas },
    encoding: 'utf8',
  })
  assert.equal(age.status, 0, 'une sauvegarde récente')
  // Un dimanche : la quotidienne devient aussi l'hebdomadaire ; la rotation ne garde que le nombre dit.
  assert.equal(tirer({ HORODATAGE: '20261206-040000', JOUR_SEMAINE: '7', GARDER_QUOTIDIENNES: '2' }).status, 0)
  assert.deepEqual(readdirSync(join(nas, 'hebdomadaires')), ['amendv2-20261206-040000.tar.gz'])
  assert.equal(readdirSync(join(nas, 'quotidiennes')).length, 2)
  // Une archive bien plus petite que la précédente est mise de côté, pas rangée.
  writeFileSync(join(m.racine, 'courante', 'gros.bin'), randomBytes(200_000))
  assert.equal(tirer({ HORODATAGE: '20261207-040000' }).status, 0)
  rmSync(join(m.racine, 'courante', 'gros.bin'))
  const petit = tirer({ HORODATAGE: '20261208-040000' })
  assert.equal(petit.status, 1)
  assert.ok(readdirSync(join(nas, 'quotidiennes')).includes('amendv2-20261208-040000.tar.gz.suspecte'))
  assert.ok(!readdirSync(join(nas, 'quotidiennes')).includes('amendv2-20261208-040000.tar.gz'))
  // Plus de sauvegarde sur le serveur : un échec dit, rien de rangé de plus.
  rmSync(join(m.racine, 'courante', 'amendv2.dump'))
  const r2 = tirer({ HORODATAGE: '20261205-040000' })
  assert.equal(r2.status, 1)
  assert.match(r2.stderr, /ÉCHEC/)
  assert.ok(!readdirSync(join(nas, 'quotidiennes')).some((n) => n.startsWith('amendv2-20261205')))
})
