// Composant de présentation : l'accueil du format S (Sylvain, 31/12/2026, « 1 a 8 », points 1 et 2 ; comme Docs, qui a une
// page de documents, sans sa barre de volets) : la recherche, « Reprendre » (le dernier document ouvert), les
// documents récents, puis l'arbre des dossiers, le même qu'en L et M ; « Nouvelle note » et « + » sous le pouce.
// Pendant une recherche, ses seuls résultats. Mantine tel quel ; textes déjà traduits.
import { Button, NavLink, Paper, Stack, Text, TextInput, Title } from '@mantine/core'
import { PictoDe } from '../pictos.jsx'
import { REGLAGES } from '../reglages.js'
import { LigneAlertes, MenuCompte } from './Coquille.jsx'
import { Arbre, MenuNouveau } from './VoletDocuments.jsx'

const A = REGLAGES.accueilS

/** Une partie de l'accueil, sous son titre. */
const Partie = ({ titre, children }) => (
  <Stack component="section" aria-label={titre} {...A.partie}>
    <Title order={2} {...A.titrePartie}>
      {titre}
    </Title>
    {children}
  </Stack>
)

/**
 * @param {{
 *   titre: string, compte: any, alertes?: any[],
 *   recherche: { libelle: string, valeur: string, surChange: (v: string) => void },
 *   reprendre?: { titre: string, document: { nom: string, detail: string, href: string } } | null,
 *   recents?: { titre: string, documents: Array<{ cle: string, nom: string, detail: string, href: string }> } | null,
 *   dossiers: { titre: string, entrees: any[], vide: string, libelleActions: (nom: string) => string },
 *   note: { libelle: string, surClic: () => void }, nouveau: any,
 *   children?: any,  les fenêtres de l'application
 * }} p
 */
export function EcranDocumentsS({
  titre,
  compte,
  alertes,
  recherche,
  reprendre,
  recents,
  dossiers,
  note,
  nouveau,
  children,
}) {
  const arbre = dossiers.entrees.length ? (
    <Arbre entrees={dossiers.entrees} libelleActions={dossiers.libelleActions} />
  ) : (
    <Text>{dossiers.vide}</Text>
  )
  return (
    <div className="amend-accueil-s">
      <LigneAlertes alertes={alertes} />
      <main>
        <header>
          <Title order={1} {...A.titre}>
            {titre}
          </Title>
          <MenuCompte compte={compte} />
        </header>
        <TextInput
          type="search"
          aria-label={recherche.libelle}
          placeholder={recherche.libelle}
          leftSection={<PictoDe role="rechercher" />}
          {...A.recherche}
          value={recherche.valeur}
          onChange={(e) => recherche.surChange(e.currentTarget.value)}
        />
        {recherche.valeur.trim() ? (
          arbre
        ) : (
          <>
            {reprendre ? (
              <Partie titre={reprendre.titre}>
                <Paper component="a" href={reprendre.document.href} {...A.carte}>
                  <Text {...A.nom}>{reprendre.document.nom}</Text>
                  <Text component="time" {...A.detail}>
                    {reprendre.document.detail}
                  </Text>
                </Paper>
              </Partie>
            ) : null}
            {recents?.documents.length ? (
              <Partie titre={recents.titre}>
                <div>
                  {recents.documents.map((d) => (
                    <NavLink
                      key={d.cle}
                      component="a"
                      href={d.href}
                      label={d.nom}
                      description={<time>{d.detail}</time>}
                      leftSection={<PictoDe role="document" />}
                    />
                  ))}
                </div>
              </Partie>
            ) : null}
            <Partie titre={dossiers.titre}>{arbre}</Partie>
          </>
        )}
      </main>
      <div className="amend-accueil-creer">
        <Button {...A.note} leftSection={<PictoDe role="note" />} onClick={note.surClic}>
          {note.libelle}
        </Button>
        <MenuNouveau nouveau={nouveau} rond />
      </div>
      {children}
    </div>
  )
}
