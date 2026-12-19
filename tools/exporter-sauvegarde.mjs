#!/usr/bin/env node
// Exporter en Markdown tous les documents d'une sauvegarde de la v1 (Sylvain,
// 19/12/2026, pour la bascule vers la v2), sans le VPS :
//
//   node tools/exporter-sauvegarde.mjs amend-AAAAMMJJ-HHMMSS.tar.gz ~/Desktop/export-v1
//
// L'archive est celle des données (NAS, Proton Drive, ou « Télécharger la
// sauvegarde » du back-office) ; elle est dépliée dans un dossier jetable,
// comme pour l'essai de restauration, et n'est jamais modifiée. Choix de
// Sylvain : tous les documents ; « document final » (corrections acceptées) ;
// les images dans un dossier à côté de chaque fichier ; les notes en `[^n]`,
// telles que les écrit l'export ; un dossier par propriétaire, puis ses
// dossiers à lui, la corbeille à part ; un index (index.csv) ; le tout aussi
// en .zip à côté du dossier, si `zip` est là (il l'est sur un Mac).
//
// Demande les dépendances de la v1 (racine et client : `npm ci`, puis
// `cd client && npm ci`). Sort avec le code 1 si un document n'a pas pu être
// exporté (les autres le sont).
import { mkdtempSync, rmSync, existsSync, mkdirSync, writeFileSync, copyFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, basename, dirname, relative } from 'node:path'
import { spawnSync } from 'node:child_process'
import { Storage } from '../server/storage.js'
import { idCompte } from '../server/users.js'
import { lireJson } from '../server/fichiers.js'
import { markdownDuJournal } from '../client/outils/exportSauvegarde.mjs'
import { nomDeFichier } from '../client/src/exportCommun.js'

const [archive, sortieBrute] = process.argv.slice(2)
if (!archive || !existsSync(archive) || !sortieBrute) {
  console.error('usage : node tools/exporter-sauvegarde.mjs <archive.tar.gz> <dossier de sortie>')
  process.exit(2)
}
const sortie = resolve(sortieBrute)
if (existsSync(sortie) && readdirSync(sortie).length) {
  console.error(`${sortie} existe et n’est pas vide : choisir un autre dossier.`)
  process.exit(2)
}

/** Un nom de fichier ou de dossier sûr, sans doublon dans `pris` (« Titre (2) »). */
function nomLibre(base, pris, extension = '') {
  const propre = nomDeFichier(base)
  let nom = `${propre}${extension}`
  for (let i = 2; pris.has(nom.toLowerCase()); i++) nom = `${propre} (${i})${extension}`
  pris.add(nom.toLowerCase())
  return nom
}

/** Le chemin de dossiers d'un document dans le rangement de son propriétaire (noms, de la racine à lui). */
function cheminDeDossiers(rangement, docId) {
  const parId = new Map((rangement?.dossiers ?? []).map((d) => [d.id, d]))
  const chemin = []
  for (let d = parId.get(rangement?.placement?.[docId]); d && !chemin.includes(d); d = parId.get(d.parent))
    chemin.unshift(d)
  return chemin.map((d) => d.nom || 'Dossier')
}

const csv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
const date = (ms) => (ms ? new Date(ms).toISOString().slice(0, 16).replace('T', ' ') : '')

const jetable = mkdtempSync(join(tmpdir(), 'amend-export-'))
const lignes = [
  ['chemin', 'titre', 'proprietaire', 'acces', 'cree', 'modifie', 'signes', 'corbeille', 'images', 'probleme'],
]
let echecs = 0
try {
  const t = spawnSync('tar', ['xzf', resolve(archive), '-C', jetable], { encoding: 'utf8' })
  if (t.status !== 0) throw new Error(`l’archive ne se déplie pas : ${t.stderr.trim()}`)
  const dataDir = join(jetable, 'data')
  if (!existsSync(join(dataDir, 'docs.json')))
    throw new Error('data/docs.json manque : ce n’est pas une sauvegarde de la v1')
  const storage = new Storage(dataDir)
  const docs = storage.allDocs().sort((a, b) => String(a.title ?? '').localeCompare(String(b.title ?? ''), 'fr'))
  console.log(`${docs.length} document(s) au registre.`)
  const rangements = new Map()
  const rangementDe = (email) => {
    if (!rangements.has(email))
      rangements.set(email, email ? lireJson(join(dataDir, 'rangements', `${idCompte(email)}.json`), null) : null)
    return rangements.get(email)
  }
  const pris = new Map() // dossier → noms déjà pris (minuscules)
  const prisDans = (d) => (pris.has(d) ? pris.get(d) : pris.set(d, new Set()).get(d))

  for (const doc of docs) {
    const proprietaire = storage.ownerOf(doc.id) || ''
    const enCorbeille = Boolean(doc.corbeille)
    const dossiers = enCorbeille ? ['Corbeille'] : cheminDeDossiers(rangementDe(proprietaire), doc.id)
    const parent = join(sortie, nomDeFichier(proprietaire || 'sans propriétaire'), ...dossiers.map(nomDeFichier))
    mkdirSync(parent, { recursive: true })
    const fichier = nomLibre(doc.title || 'Sans titre', prisDans(parent), '.md')
    const relatif = relative(sortie, join(parent, fichier))
    const acces = (doc.access ?? []).map((a) => `${a.email}:${a.role}`).join(' ')
    let signes = ''
    let images = 0
    let probleme = ''
    try {
      const journal = storage.cheminDuJournal(doc.id)
      const { markdown, signes: n } = existsSync(journal)
        ? markdownDuJournal(storage.readUpdates(doc.id))
        : { markdown: '\n', signes: 0 }
      signes = n
      // Les images : copiées dans « <titre> - images/ », le lien réécrit vers elles.
      const dossierImages = `${fichier.slice(0, -3)} - images`
      const manquantes = []
      const texte = markdown.replace(/\]\(\/api\/docs\/([^/)\s]+)\/images\/([^)\s]+)\)/g, (tout, source, nom) => {
        const origine = join(dataDir, 'uploads', source, nom)
        if (!/^[\w.-]+$/.test(source) || !/^[\w.-]+$/.test(nom) || !existsSync(origine)) {
          manquantes.push(nom)
          return tout
        }
        mkdirSync(join(parent, dossierImages), { recursive: true })
        copyFileSync(origine, join(parent, dossierImages, nom))
        images++
        return `](<${dossierImages}/${nom}>)`
      })
      if (manquantes.length) probleme = `image(s) introuvable(s) : ${manquantes.join(' ')}`
      writeFileSync(join(parent, fichier), texte)
    } catch (e) {
      echecs++
      probleme = `non exporté : ${e.message}`
      console.error(`  ✗ ${doc.title} (${doc.id}) : ${e.message}`)
    }
    lignes.push([
      relatif,
      doc.title,
      proprietaire,
      acces,
      date(doc.createdAt),
      date(doc.updatedAt),
      signes,
      enCorbeille ? 'oui' : '',
      images,
      probleme,
    ])
  }
  mkdirSync(sortie, { recursive: true })
  writeFileSync(join(sortie, 'index.csv'), '\uFEFF' + lignes.map((l) => l.map(csv).join(';')).join('\n') + '\n')
  console.log(`Exporté : ${docs.length - echecs} document(s) dans ${sortie} (index : index.csv).`)
  const z = spawnSync('zip', ['-qr', `${basename(sortie)}.zip`, basename(sortie)], { cwd: dirname(sortie) })
  if (z.status === 0) console.log(`Archive : ${sortie}.zip`)
  else console.log('Pas de « zip » sur cette machine : le dossier seul est produit.')
} catch (e) {
  console.error(`ÉCHEC : ${e.message}`)
  echecs = Math.max(echecs, 1)
} finally {
  rmSync(jetable, { recursive: true, force: true })
}
if (echecs) console.error(`${echecs} document(s) non exporté(s) : voir index.csv.`)
process.exit(echecs ? 1 : 0)
