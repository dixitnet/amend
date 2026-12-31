# Architecture, greffes, contournements : trois regards croisés (31/12/2026)

Demande de Sylvain. Trois analyses indépendantes sur les mêmes questions (`questions.md`) : agent 1, depuis notre code (`regard-1.md`) ; agent 2, depuis l'amont et le marché (`regard-2.md`) ; Mistral 5 Flash, sur un dossier du dépôt, sans web (`mistral.md`). Erreur dans les questions : l'export Word y est dit non négociable, alors qu'il est au registre des renoncements (n° 28).

## Accords des trois
- Garder le socle (BlockNote, Yjs 14, y/hub) : aucune alternative libre trouvée avec le suivi à plusieurs. Mistral ne l'accepte que comme transition.
- Garder les frontières de couches et les contrats ; alléger l'ADR 0008, la règle 1 et ses exceptions, « un lot = une couche ».
- L'attente est passive : les tickets sont prêts et non envoyés.
- BlockNote 0.57.1 : à reconsidérer.

## Désaccords
- `@y/y` rc.31 : agent 1 « presque prête », agent 2 « pas la solution », Mistral « à essayer ». Les deux agents mesurent pourtant la même chose : 4 échecs sans nos correctifs ; un seul correctif de moins. Retenu : pas urgente.
- Décision visible : Mistral la retirerait. Écarté : décision de produit du jour même.
- Connecteur : Mistral le croit abandonné (renoncement n° 19). Écarté : il est en service ; c'est le registre qui est à mettre à jour.

## Vérifié par Claude
- **Coupure de paragraphe en Corriger** (agent 1), reproduit dans Chromium avec la touche Entrée : deux cartes ; accepter la suppression et refuser l'ajout perd la fin du paragraphe, l'inverse la double ; tout accepter ou tout refuser est juste.
- **Couleur du curseur** (Mistral, agents 1 et 2) : lu dans BlockNote 0.57.0 installé, la couleur reçue est collée dans un attribut `style`. Pas exploité.

## Pas vérifié
- yjs#842 (agent 2) : une correction placée juste avant un italique, un gras, un lien ou un passage commenté en emporterait une autre située dedans. Le contrôle automatique a refusé l'essai de l'agent ; il n'a pas été refait autrement.
- yjs#843 : refuser une suppression réinsère une copie du texte.
- La fusion de deux paragraphes en Corriger (essai mal écrit, sans résultat).
