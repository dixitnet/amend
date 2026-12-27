// T1 : la veille de la production (exploitation/prod/veiller.sh) et le masquage des alertes
// (alerter.sh), joués pour de vrai avec de faux `systemctl`, `journalctl` et `curl` : un incident
// ne donne qu'un courriel, puis un « rétabli » ; un redémarrage seul est signalé, pas celui d'un
// déploiement ; aucun secret ne part dans une alerte (audit du 16/11/2026, reste du lot E).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, chmodSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const PROD = fileURLToPath(new URL('../../exploitation/prod/', import.meta.url))

/** Un faux VPS : état des services dans des fichiers, alertes notées dans `alertes.txt`. */
function fauxVps(t) {
  const d = mkdtempSync(join(tmpdir(), 'veille-'))
  // Nettoyé même si une assertion échoue.
  t.after(() => rmSync(d, { recursive: true, force: true }))
  const bin = join(d, 'bin')
  mkdirSync(bin)
  mkdirSync(join(d, 'sauvegardes', 'courante'), { recursive: true })
  mkdirSync(join(d, 'sauvegardes', 'proton'))
  const script = (nom, corps) => {
    writeFileSync(join(bin, nom), `#!/bin/bash\n${corps}\n`)
    chmodSync(join(bin, nom), 0o755)
  }
  // systemctl : is-active [--quiet] S ; is-failed --quiet S ; show -p X --value S.
  script(
    'systemctl',
    `F=${d}
s="\${@: -1}"
case "$1" in
  is-active) if [[ -e "$F/inactif-$s" ]]; then [[ "$2" == --quiet ]] || echo inactive; exit 3; fi; [[ "$2" == --quiet ]] || echo active; exit 0 ;;
  is-failed) exit 1 ;;
  show) if [[ "$3" == NRestarts ]]; then cat "$F/redemarrages-$s" 2>/dev/null || echo 0; else echo success; fi ;;
esac`,
  )
  script('journalctl', 'exit 0')
  script('curl', `[[ -e ${d}/site-en-panne ]] && exit 22; exit 0`)
  script('alerter', `echo "$1" >> ${d}/alertes.txt`)
  writeFileSync(join(d, 'v2.env'), 'V2_ADRESSE=https://exemple.invalid\n')
  // Une nuit ordinaire : sauvegarde faite, restaurée à l'essai, envoyée sur Proton.
  writeFileSync(join(d, 'sauvegardes', 'courante', 'derniere-sauvegarde.txt'), new Date().toISOString() + '\n')
  writeFileSync(join(d, 'sauvegardes', 'courante', 'essai-restauration.txt'), new Date().toISOString() + ' ok\n')
  writeFileSync(join(d, 'sauvegardes', 'proton', 'dernier-succes-proton'), '')
  mkdirSync(join(d, 'sauvegardes', 'courante', 'documents'))
  writeFileSync(
    join(d, 'sauvegardes', 'courante', 'documents', 'index.json'),
    JSON.stringify({ exporteLe: new Date().toISOString(), documents: [] }, null, 1),
  )
  const passer = (env = {}) => {
    const r = spawnSync('bash', [join(PROD, 'veiller.sh')], {
      env: {
        ...process.env,
        PATH: `${bin}:${process.env.PATH}`,
        V2_ENV: join(d, 'v2.env'),
        V2_VEILLE: join(d, 'veille'),
        V2_SAUVEGARDES: join(d, 'sauvegardes'),
        V2_ALERTER: join(bin, 'alerter'),
        ...env,
      },
      encoding: 'utf8',
    })
    assert.equal(r.status, 0, 'la veille ne fait jamais échouer ce qui l’appelle')
  }
  /** Les alertes envoyées depuis le dernier appel. */
  const alertes = () => {
    const f = join(d, 'alertes.txt')
    const lues = existsSync(f) ? readFileSync(f, 'utf8').trim().split('\n').filter(Boolean) : []
    rmSync(f, { force: true })
    return lues
  }
  return {
    d,
    passer,
    alertes,
    poser: (nom, contenu = '') => writeFileSync(join(d, nom), contenu),
    oter: (nom) => rmSync(join(d, nom), { force: true }),
  }
}

test('veille : au premier passage, un seul courriel « en place » ; ensuite, le silence quand tout va bien', (t) => {
  const v = fauxVps(t)
  v.passer()
  assert.deepEqual(v.alertes(), ['la veille est en place'])
  v.passer()
  assert.deepEqual(v.alertes(), [])
})

test('veille : un service arrêté donne un courriel, un seul, puis un « rétabli »', (t) => {
  const v = fauxVps(t)
  v.passer()
  v.alertes()
  v.poser('inactif-amend-v2')
  v.passer()
  assert.deepEqual(v.alertes(), ['le service amend-v2 ne tourne pas'])
  v.passer()
  assert.deepEqual(v.alertes(), [], 'pas de second courriel tant que l’incident dure')
  v.oter('inactif-amend-v2')
  v.passer()
  assert.deepEqual(v.alertes(), ['rétabli : le service amend-v2 tourne de nouveau'])
})

test('veille : un redémarrage seul est signalé ; celui d’un déploiement ne l’est pas', (t) => {
  const v = fauxVps(t)
  v.passer()
  v.alertes()
  v.poser('redemarrages-amend-v2-collab', '1\n')
  v.passer()
  assert.deepEqual(v.alertes(), ['le service amend-v2-collab a redémarré tout seul'])
  v.poser('redemarrages-amend-v2-collab', '2\n')
  v.passer({ AMEND_VEILLE_DEPLOYE: '1' })
  assert.deepEqual(v.alertes(), [], 'le passage qui déploie relève le compteur sans comparer')
  v.passer()
  assert.deepEqual(v.alertes(), [], 'compteur inchangé depuis')
})

test('veille : l’application qui ne répond pas est signalée au deuxième passage de suite, puis « rétabli »', (t) => {
  const v = fauxVps(t)
  v.passer()
  v.alertes()
  v.poser('site-en-panne')
  v.passer()
  assert.deepEqual(v.alertes(), [], 'un seul échec ne prévient pas')
  v.passer()
  assert.deepEqual(v.alertes(), ['l’application de la v2 ne répond pas'])
  v.oter('site-en-panne')
  v.passer()
  assert.deepEqual(v.alertes(), ['rétabli : l’application de la v2 répond de nouveau'])
})

test('veille : une sauvegarde trop vieille est signalée', (t) => {
  const v = fauxVps(t)
  v.passer()
  v.alertes()
  v.poser('sauvegardes/courante/derniere-sauvegarde.txt', new Date(Date.now() - 30 * 3600_000).toISOString() + '\n')
  v.passer()
  assert.deepEqual(v.alertes(), ['la sauvegarde de la base est absente ou trop vieille'])
})

test('alerte : la clé de Mailgun et les adresses de bases n’apparaissent jamais, même au journal', (t) => {
  const d = mkdtempSync(join(tmpdir(), 'alerte-'))
  t.after(() => rmSync(d, { recursive: true, force: true }))
  // Une clé sans domaine : l'alerte ne part pas, elle est écrite au journal (stderr), masquée.
  writeFileSync(join(d, 'v2.env'), 'V2_MAILGUN_CLE=cle-tres-secrete-123\n')
  const r = spawnSync(
    'bash',
    [
      join(PROD, 'alerter.sh'),
      'essai',
      'clé cle-tres-secrete-123 ; base postgres://amend:motdepasse@127.0.0.1/x et redis://:secret@127.0.0.1',
    ],
    { env: { ...process.env, V2_ENV: join(d, 'v2.env') }, encoding: 'utf8' },
  )
  assert.equal(r.status, 0)
  assert.doesNotMatch(r.stderr, /cle-tres-secrete-123|motdepasse|:secret@/)
  assert.match(r.stderr, /postgres:\/\/\*\*\*/)
})

test('veille : un essai de restauration en écart, absent ou trop vieux est signalé, puis rétabli', (t) => {
  const v = fauxVps(t)
  v.passer()
  v.alertes()
  const OBJET = "l'essai de restauration de la sauvegarde manque ou a échoué"
  v.poser('sauvegardes/courante/essai-restauration.txt', new Date().toISOString() + ' ecart\n')
  v.passer()
  assert.deepEqual(v.alertes(), [OBJET])
  v.passer()
  assert.deepEqual(v.alertes(), [], 'un seul courriel par incident')
  v.poser('sauvegardes/courante/essai-restauration.txt', new Date().toISOString() + ' ok\n')
  v.passer()
  assert.deepEqual(v.alertes(), ["rétabli : la sauvegarde se restaure à l'identique"])
  v.poser('sauvegardes/courante/essai-restauration.txt', new Date(Date.now() - 30 * 3600_000).toISOString() + ' ok\n')
  v.passer()
  assert.deepEqual(v.alertes(), [OBJET])
  v.oter('sauvegardes/courante/essai-restauration.txt')
  v.passer()
  assert.deepEqual(v.alertes(), [], 'le même incident reste ouvert')
})

test('veille : un envoi sur Proton absent ou trop vieux est signalé ; le NAS seulement quand il a déjà tiré une copie', (t) => {
  const v = fauxVps(t)
  v.passer()
  v.alertes()
  v.oter('sauvegardes/proton/dernier-succes-proton')
  v.passer()
  assert.deepEqual(v.alertes(), ["l'envoi de la sauvegarde sur Proton manque ou est trop vieux"])
  v.poser('sauvegardes/proton/dernier-succes-proton')
  v.passer()
  assert.deepEqual(v.alertes(), ['rétabli : la sauvegarde part de nouveau sur Proton'])
  // Pas de copie-distante.txt : le NAS n'est pas en place, rien à dire.
  v.poser('sauvegardes/copie-distante.txt', new Date(Date.now() - 40 * 3600_000).toISOString() + '\n')
  v.passer()
  assert.deepEqual(v.alertes(), ['la copie de la sauvegarde par le NAS est trop vieille'])
  v.poser('sauvegardes/copie-distante.txt', new Date().toISOString() + '\n')
  v.passer()
  assert.deepEqual(v.alertes(), ['rétabli : le NAS tire de nouveau la sauvegarde'])
  // Un fichier présent mais illisible est un incident, pas un silence.
  v.poser('sauvegardes/copie-distante.txt', 'pas une date\n')
  v.passer()
  assert.deepEqual(v.alertes(), ['la copie de la sauvegarde par le NAS est trop vieille'])
})

test('veille : une copie des documents en Markdown absente, trop vieille ou sans date est signalée, puis rétablie (audit du 21/12/2026)', (t) => {
  const v = fauxVps(t)
  v.passer()
  assert.deepEqual(v.alertes(), ['la veille est en place'], 'une nuit ordinaire : rien d’autre')
  const OBJET = 'la copie des documents en Markdown manque ou est trop vieille'
  const index = (date) =>
    v.poser('sauvegardes/courante/documents/index.json', JSON.stringify({ exporteLe: date, documents: [] }, null, 1))
  index(new Date(Date.now() - 30 * 3600_000).toISOString())
  v.passer()
  assert.deepEqual(v.alertes(), [OBJET])
  v.passer()
  assert.deepEqual(v.alertes(), [], 'un seul courriel par incident')
  index(new Date().toISOString())
  v.passer()
  assert.deepEqual(v.alertes(), ['rétabli : la copie des documents en Markdown est à jour'])
  v.poser('sauvegardes/courante/documents/index.json', '{"documents": []}')
  v.passer()
  assert.deepEqual(v.alertes(), [OBJET], 'sans date lisible')
  index(new Date().toISOString())
  v.passer()
  v.alertes()
  v.oter('sauvegardes/courante/documents/index.json')
  v.passer()
  assert.deepEqual(v.alertes(), [OBJET], 'absente')
})

test('veille : un document absent de la copie en Markdown est signalé ; la corbeille, non (27/12/2026)', (t) => {
  const v = fauxVps(t)
  v.passer()
  v.alertes()
  const index = (...erreurs) =>
    v.poser(
      'sauvegardes/courante/documents/index.json',
      JSON.stringify(
        { exporteLe: new Date().toISOString(), documents: erreurs.map((erreur) => ({ id: 'x', erreur })) },
        null,
        1,
      ),
    )
  index('corbeille-non-exportee')
  v.passer()
  assert.deepEqual(v.alertes(), [])
  index('corbeille-non-exportee', 'export-impossible')
  v.passer()
  assert.deepEqual(v.alertes(), ['des documents manquent à la copie en Markdown'])
  index()
  v.passer()
  assert.deepEqual(v.alertes(), ['rétabli : tous les documents sont dans la copie en Markdown'])
})

test('veille : un dépôt qui ne se lit plus depuis deux heures est signalé, puis rétabli (27/12/2026)', (t) => {
  const v = fauxVps(t)
  v.passer()
  v.alertes()
  v.poser('veille/depot-lu', new Date(Date.now() - 3 * 3600_000).toISOString())
  v.passer()
  assert.deepEqual(v.alertes(), ['le dépôt ne peut plus être lu : les déploiements sont arrêtés'])
  v.poser('veille/depot-lu', new Date().toISOString())
  v.passer()
  assert.deepEqual(v.alertes(), ['rétabli : le dépôt est de nouveau lu'])
})
