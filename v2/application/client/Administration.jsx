// Le back-office de l'instance (administrateurs).
import { useEffect, useState } from 'react'
import { EcranMessage, PageAdministration, Bouton, PanneauConnecteur } from '../../design/index.js'
import { messageErreur } from '../../i18n/index.js'
import { PLAFOND_MARGO_MIN } from '../../domaine/index.js'
import { t, envoyerJson, nomDuModele } from './commun.js'
import { courbeDeMemoire } from './suivi.js'
import { ModelesInstance, PolicesInstance, nomDuModeleDeMiseEnPage } from './Modeles.jsx'
import { ImagesInstance } from './ImagesAdmin.jsx'
import { PersonnesInstance } from './PersonnesAdmin.jsx'
import { useConfirmation } from './fenetres.jsx'

/** La période du suivi (le serveur garde sept jours de relevés). */
const SEPT_JOURS_MS = 7 * 24 * 3600 * 1000

// Les noms des modèles d'interface et des couleurs (design/apparence.js).
const NOMS_INTERFACES = {
  atelier: () => t('admin.interfaces.atelier'),
  epure: () => t('admin.interfaces.epure'),
  origine: () => t('admin.interfaces.origine'),
}
const nomDuModeleInterface = (n) => NOMS_INTERFACES[n]?.() ?? n
const NOMS_COULEURS = {
  vermillon: () => t('admin.couleurs.vermillon'),
  vert: () => t('admin.couleurs.vert'),
  encre: () => t('admin.couleurs.encre'),
  indigo: () => t('admin.couleurs.indigo'),
  bleu: () => t('admin.couleurs.bleu'),
  violet: () => t('admin.couleurs.violet'),
  petrole: () => t('admin.couleurs.petrole'),
  sepia: () => t('admin.couleurs.sepia'),
}
const nomDeLaCouleur = (n) => NOMS_COULEURS[n]?.() ?? n

/** Le back-office de l'instance (administrateurs) : les rubriques Système
 * (version 2.NNN, serveur, nombres), Apparence (modèle d'interface et couleur
 * de l'instance, 11/11/2026) et IA (le modèle de Margo, étape 8) ; le serveur
 * refuse les autres. `surApparence` : l'apparence choisie, appliquée tout de
 * suite à l'écran. */
export function Administration({ surApparence, rubrique = null }) {
  const [systeme, setSysteme] = useState(null)
  const [ia, setIa] = useState(null)
  const [message, setMessage] = useState(null)
  const [erreur, setErreur] = useState(null)
  // Deux chargements indépendants : une panne de la rubrique IA ne cache pas
  // la rubrique Système (audit du 11/11/2026, 3).
  const [erreurIa, setErreurIa] = useState(null)
  // Un plafond refusé : le champ se remet à la valeur enregistrée.
  const [refusPlafond, setRefusPlafond] = useState(0)
  // Le suivi (mémoire, journal) : indépendant lui aussi ; `maintenant` est
  // l'heure du chargement, la fin de la période tracée.
  const [suivi, setSuivi] = useState(null)
  const [erreurSuivi, setErreurSuivi] = useState(null)
  const [maintenant] = useState(() => Date.now())
  // Le connecteur Claude (12/11/2026) : son état, et l'adresse juste après sa création.
  const [connecteur, setConnecteur] = useState(null)
  const [adresseConnecteur, setAdresseConnecteur] = useState(null)
  const [erreurConnecteur, setErreurConnecteur] = useState(null)
  const chargerConnecteur = () =>
    envoyerJson('GET', '/api/admin/connecteur')
      .then((c) => (setErreurConnecteur(null), setConnecteur(c)))
      // La rubrique dit l'erreur au lieu de rester sur « Chargement… » (audit du 16/11/2026).
      .catch((e) => setErreurConnecteur(e.code || 'reseau'))
  useEffect(() => {
    chargerConnecteur()
  }, [])
  const creerConnecteur = () =>
    envoyerJson('POST', '/api/admin/connecteur')
      .then((r) => (setAdresseConnecteur(r.adresse), chargerConnecteur()))
      .catch((e) => setMessage(messageErreur(t, e.code || 'reseau')))
  const revoquerConnecteur = async () => {
    const ok = await confirmer({
      titre: t('admin.connecteur.revoquer'),
      texte: t('admin.connecteur.confirmerRevocation'),
      libelle: t('admin.connecteur.revoquer'),
      danger: true,
    })
    if (!ok) return
    await envoyerJson('DELETE', '/api/admin/connecteur').catch((e) => setMessage(messageErreur(t, e.code || 'reseau')))
    setAdresseConnecteur(null)
    chargerConnecteur()
  }
  // Les modèles de mise en page de l'instance (12/11/2026).
  const [modeles, setModeles] = useState(null)
  const [erreurModeles, setErreurModeles] = useState(null)
  const [fenetreConfirmation, confirmer] = useConfirmation()
  const chargerModeles = () =>
    envoyerJson('GET', '/api/admin/modeles')
      .then((d) => (setModeles(d), setErreurModeles(null)))
      .catch((e) => setErreurModeles(e.code || 'reseau'))
  // Les polices de l'instance (13/11/2026) ; une police envoyée ou retirée
  // change aussi le catalogue des modèles.
  const [polices, setPolices] = useState(null)
  const [erreurPolices, setErreurPolices] = useState(null)
  const chargerPolices = () =>
    envoyerJson('GET', '/api/admin/polices')
      .then((d) => (setPolices(d), setErreurPolices(null)))
      .catch((e) => setErreurPolices(e.code || 'reseau'))
  useEffect(() => {
    chargerModeles()
    chargerPolices()
  }, [])
  const [apparence, setApparence] = useState(null)
  const [erreurApparence, setErreurApparence] = useState(null)
  // Le document de bienvenue (02/12/2026) : chargé à part ; un refus remet le champ à la valeur enregistrée.
  const [bienvenue, setBienvenue] = useState(null)
  const [erreurBienvenue, setErreurBienvenue] = useState(null)
  const [refusBienvenue, setRefusBienvenue] = useState(0)
  useEffect(() => {
    envoyerJson('GET', '/api/admin/bienvenue')
      .then(setBienvenue)
      .catch((e) => setErreurBienvenue(e.code || 'reseau'))
  }, [])
  const choisirBienvenue = (document) =>
    envoyerJson('PUT', '/api/admin/bienvenue', { document: document || null })
      .then((r) => {
        setBienvenue(r)
        setMessage(
          r.document
            ? t('admin.bienvenue.enregistre', { titre: r.document.titre || t('documents.sansTitre') })
            : t('admin.bienvenue.retire'),
        )
      })
      .catch((e) => (setMessage(messageErreur(t, e.code || 'reseau')), setRefusBienvenue((n) => n + 1)))
  // Les personnes et leur activité (02/12/2026) : chargées à part, comme les autres rubriques.
  const [personnes, setPersonnes] = useState(null)
  const [erreurPersonnes, setErreurPersonnes] = useState(null)
  useEffect(() => {
    envoyerJson('GET', '/api/admin/personnes')
      .then(setPersonnes)
      .catch((e) => setErreurPersonnes(e.code || 'reseau'))
    envoyerJson('GET', '/api/admin/suivi')
      .then(setSuivi)
      .catch((e) => setErreurSuivi(e.code || 'reseau'))
    envoyerJson('GET', '/api/admin/apparence')
      .then(setApparence)
      .catch((e) => setErreurApparence(e.code || 'reseau'))
    envoyerJson('GET', '/api/admin/systeme')
      .then(setSysteme)
      .catch((e) => setErreur(e.code || 'reseau'))
    envoyerJson('GET', '/api/admin/ia')
      .then(setIa)
      .catch((e) => setErreurIa(e.code || 'reseau'))
  }, [])
  if (erreur) return <EcranMessage texte={messageErreur(t, erreur)} />
  if (!systeme || (!ia && !erreurIa) || (!apparence && !erreurApparence))
    return <EcranMessage texte={t('application.chargement')} />
  const date = new Intl.DateTimeFormat(t.langue, { dateStyle: 'medium', timeStyle: 'short' })
  const nombre = new Intl.NumberFormat(t.langue)
  const mo = new Intl.NumberFormat(t.langue, { style: 'unit', unit: 'megabyte', maximumFractionDigits: 0 })
  const { version: v, comptes: c } = systeme
  const periode = { debut: maintenant - SEPT_JOURS_MS, fin: maintenant }
  const courbes = [
    ['serveur', t('admin.memoireServeur'), t('admin.processusServeur')],
    ['collaboration', t('admin.memoireCollaboration'), t('admin.processusCollaboration')],
  ].flatMap(([processus, libelle, nom]) => {
    const courbe = courbeDeMemoire(suivi?.mesures ?? [], processus, periode)
    return courbe
      ? [
          {
            libelle,
            legende: t('admin.memoireLegende', {
              processus: nom,
              min: mo.format(courbe.min / 1e6),
              max: mo.format(courbe.max / 1e6),
              dernier: mo.format(courbe.dernier / 1e6),
            }),
            points: courbe.points,
          },
        ]
      : []
  })
  const dateCourte = new Intl.DateTimeFormat(t.langue, { dateStyle: 'short', timeStyle: 'medium' })
  const lignesDuJournal = (suivi?.journal ?? []).map((j) => {
    const v = { code: j.code, methode: j.detail?.methode ?? '', chemin: j.detail?.chemin ?? '' }
    return {
      libelle: dateCourte.format(j.le),
      valeur: j.type === 'erreur' ? t('admin.journalErreur', v) : t('admin.journalRefus', v),
    }
  })
  const choisirModele = (modele) =>
    envoyerJson('PUT', '/api/admin/ia', { modele })
      .then(
        () => (setIa((i) => ({ ...i, modele })), setMessage(t('admin.modeleEnregistre', { nom: nomDuModele(modele) }))),
      )
      .catch((e) => setMessage(messageErreur(t, e.code || 'reseau')))
  const choisirPlafond = (plafond) =>
    envoyerJson('PUT', '/api/admin/ia', { plafond })
      .then(
        () => (
          setIa((i) => ({ ...i, plafond })),
          setMessage(t('admin.plafondEnregistre', { plafond: nombre.format(plafond) }))
        ),
      )
      // Refusé : le message dit pourquoi, et le champ revient à la valeur enregistrée.
      .catch(
        (e) => (
          setMessage(messageErreur(t, e.code || 'reseau', { min: nombre.format(PLAFOND_MARGO_MIN) })),
          setRefusPlafond((n) => n + 1)
        ),
      )
  // L'apparence s'applique tout de suite à l'écran, et à toute l'instance.
  const choisirApparence = (champ) => (valeur) => {
    const nouvelle = { ...apparence.apparence, [champ]: valeur }
    envoyerJson('PUT', '/api/admin/apparence', nouvelle)
      .then(() => {
        setApparence((a) => ({ ...a, apparence: nouvelle }))
        surApparence?.(nouvelle)
        setMessage(t('admin.apparenceEnregistree'))
      })
      .catch((e) => setMessage(messageErreur(t, e.code || 'reseau')))
  }
  // `apparence` est nul quand la rubrique n'a pas pu se lire : la ligne
  // affiche alors l'erreur, sans faire tomber la page.
  const ligneApparence = (champ, libelle, noms, nomDe) =>
    erreurApparence
      ? { libelle, valeur: messageErreur(t, erreurApparence) }
      : {
          libelle,
          choix: {
            valeur: apparence.apparence[champ],
            surChange: choisirApparence(champ),
            options: noms.map((n) => ({ valeur: n, libelle: nomDe(n) })),
          },
        }
  /** Ce que dit une ligne dont les données ne sont pas là : l'erreur, ou l'attente. */
  const attente = (code) => (code ? messageErreur(t, code) : t('application.chargement'))
  return (
    <PageAdministration
      nomApplication={t('application.nom')}
      titre={t('admin.titre')}
      actions={<Bouton libelle={t('document.mesDocuments')} surClic={() => (location.hash = '#')} />}
      message={message}
      ligneInitiale={rubrique === 'modeles' || rubrique === 'personnes' ? rubrique : null}
      chiffres={[
        { libelle: t('admin.personnes'), valeur: nombre.format(c.personnes) },
        { libelle: t('admin.documents'), valeur: nombre.format(c.documents) },
        { libelle: t('admin.equipes'), valeur: nombre.format(c.equipes) },
        { libelle: t('admin.essai'), valeur: nombre.format(c.essai) },
      ]}
      rubriques={[
        {
          titre: t('admin.utilisateurs.rubrique'),
          lignes: [
            {
              cle: 'personnes',
              nom: t('admin.utilisateurs.titre'),
              resume: personnes ? t('admin.utilisateurs.resume', personnes.resume) : attente(erreurPersonnes),
              vide: attente(erreurPersonnes),
              contenu: personnes ? <PersonnesInstance donnees={personnes} /> : null,
            },
          ],
        },
        {
          titre: t('admin.rubriques.instance'),
          lignes: [
            {
              cle: 'apparence',
              nom: t('admin.apparence'),
              resume: apparence
                ? t('admin.resume.apparence', {
                    modele: nomDuModeleInterface(apparence.apparence.modele),
                    couleur: nomDeLaCouleur(apparence.apparence.couleur),
                  })
                : messageErreur(t, erreurApparence),
              lignes: [
                ligneApparence('modele', t('admin.modeleInterface'), apparence?.modeles ?? [], nomDuModeleInterface),
                ligneApparence('couleur', t('admin.couleur'), apparence?.couleurs ?? [], nomDeLaCouleur),
              ],
            },
            {
              cle: 'margo',
              nom: t('admin.ia'),
              resume: erreurIa
                ? messageErreur(t, erreurIa)
                : t('admin.resume.ia', {
                    modele: nomDuModele(ia.modele ?? ia.defaut),
                    plafond: nombre.format(ia.plafond),
                  }),
              lignes: [
                erreurIa
                  ? { libelle: t('admin.modeleMargo'), valeur: messageErreur(t, erreurIa) }
                  : {
                      libelle: t('admin.modeleMargo'),
                      choix: {
                        valeur: ia.modele ?? ia.defaut,
                        surChange: choisirModele,
                        options: ia.modeles.map((m) => ({
                          valeur: m.id,
                          libelle: m.disponible
                            ? nomDuModele(m.id)
                            : t('admin.modeleSansCle', { nom: nomDuModele(m.id) }),
                          desactive: !m.disponible,
                        })),
                      },
                    },
                // Le plafond du jour, contre les abus manifestes (Sylvain, 02/12/2026).
                erreurIa
                  ? null
                  : {
                      libelle: t('admin.plafondMargo'),
                      nombre: {
                        valeur: ia.plafond,
                        min: PLAFOND_MARGO_MIN,
                        separateur: nombre.formatToParts(1000).find((x) => x.type === 'group')?.value,
                        surValider: choisirPlafond,
                        version: refusPlafond,
                      },
                    },
              ].filter(Boolean),
            },
            {
              cle: 'bienvenue',
              nom: t('admin.bienvenue.titre'),
              resume: bienvenue
                ? bienvenue.document
                  ? bienvenue.document.titre || t('documents.sansTitre')
                  : t('admin.bienvenue.aucun')
                : attente(erreurBienvenue),
              vide: attente(erreurBienvenue),
              lignes: bienvenue
                ? [
                    { libelle: t('admin.bienvenue.explicationLibelle'), valeur: t('admin.bienvenue.explication') },
                    {
                      libelle: t('admin.bienvenue.adresse'),
                      texte: {
                        valeur: bienvenue.document ? `${location.origin}/#${bienvenue.document.id}` : '',
                        surValider: choisirBienvenue,
                        version: refusBienvenue,
                      },
                    },
                  ]
                : [],
            },
            {
              cle: 'connecteur',
              nom: t('admin.connecteur.titre'),
              resume: connecteur
                ? connecteur.actif
                  ? t('admin.connecteur.actif', { date: date.format(connecteur.creeLe) })
                  : t('admin.connecteur.inactif')
                : attente(erreurConnecteur),
              vide: attente(erreurConnecteur),
              contenu: connecteur ? (
                <>
                  <PanneauConnecteur
                    explication={t('admin.connecteur.explication')}
                    etat={
                      connecteur.actif
                        ? t('admin.connecteur.actif', { date: date.format(connecteur.creeLe) })
                        : t('admin.connecteur.inactif')
                    }
                    actif={connecteur.actif}
                    adresse={adresseConnecteur}
                    avertissement={t('admin.connecteur.avertissement')}
                    libelles={{
                      creer: t('admin.connecteur.creer'),
                      renouveler: t('admin.connecteur.renouveler'),
                      revoquer: t('admin.connecteur.revoquer'),
                      copier: t('admin.connecteur.copier'),
                      copie: t('admin.connecteur.copie'),
                      adresse: t('admin.connecteur.adresse'),
                    }}
                    surCreer={creerConnecteur}
                    surRevoquer={revoquerConnecteur}
                  />
                  {fenetreConfirmation}
                </>
              ) : null,
            },
          ],
        },
        {
          titre: t('admin.rubriques.livres'),
          lignes: [
            {
              cle: 'modeles',
              nom: t('admin.modelesPdf.titre'),
              resume: modeles
                ? t('admin.resume.modeles', {
                    n: modeles.modeles.length + 1,
                    defaut: nomDuModeleDeMiseEnPage(
                      [modeles.modeleCode, ...modeles.modeles].find(
                        (m) => m.id === (modeles.defaut ?? modeles.modeleCode.id),
                      ),
                    ),
                  })
                : attente(erreurModeles),
              vide: attente(erreurModeles),
              contenu: modeles ? (
                <>
                  <ModelesInstance donnees={modeles} confirmer={confirmer} surChangement={chargerModeles} />
                  {fenetreConfirmation}
                </>
              ) : null,
            },
            {
              cle: 'polices',
              nom: t('admin.polices.titre'),
              resume: polices
                ? t('admin.resume.polices', {
                    n: polices.fournies.length + polices.familles.length,
                    a: [...polices.fournies, ...polices.familles].filter((f) => f.actif).length,
                    i: polices.familles.length,
                  })
                : attente(erreurPolices),
              vide: attente(erreurPolices),
              contenu: polices ? (
                <PolicesInstance
                  donnees={polices}
                  confirmer={confirmer}
                  surChangement={() => (chargerPolices(), chargerModeles())}
                />
              ) : null,
            },
            {
              cle: 'images',
              nom: t('admin.images.titre'),
              resume: t('admin.resume.images'),
              contenu: <ImagesInstance />,
            },
          ],
        },
        {
          // Le système (Sylvain, 12/11/2026) : la version, la mémoire des processus, le journal.
          titre: t('admin.systeme'),
          lignes: [
            {
              cle: 'version',
              nom: t('admin.version'),
              resume: v.numero
                ? t('admin.versionValeur', { numero: v.numero, commit: v.commit, date: date.format(v.date) })
                : t('admin.versionInconnue'),
              lignes: [
                { libelle: t('admin.demarrage'), valeur: date.format(systeme.demarrage) },
                { libelle: t('admin.node'), valeur: systeme.node },
              ],
            },
            {
              cle: 'memoire',
              nom: t('admin.suivi'),
              resume: t('admin.resume.memoire', { memoire: mo.format(systeme.memoire / 1e6) }),
              courbes,
              vide: suivi ? t('admin.memoireAucune') : attente(erreurSuivi),
            },
            {
              cle: 'journal',
              nom: t('admin.journal'),
              resume: suivi
                ? lignesDuJournal.length
                  ? t('admin.resume.journal', { n: lignesDuJournal.length })
                  : t('admin.journalVide')
                : attente(erreurSuivi),
              vide: suivi ? t('admin.journalVide') : attente(erreurSuivi),
              lignes: lignesDuJournal,
            },
          ],
        },
      ]}
    />
  )
}
