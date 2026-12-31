# Regard critique sur l'architecture de la v2 d'amend.ink

amend.ink v2 : éditeur de texte collaboratif auto-hébergé pour auteurs et éditeurs (essais, romans, édition scientifique). Une personne non développeuse décide ; une IA écrit tout le code. Très petite production (un VPS de 1 processeur, 1 Go de mémoire), en service ; l'ancienne v1, faite maison sur ProseMirror + Yjs 13, tourne encore et sera arrêtée. Besoins centraux, non négociables : écrire à plusieurs en direct ; **suivi des modifications** (modes Éditer, Corriger, Lire ; accepter ou refuser, auteurs) ; commentaires ; notes de bas de page ; exports propres Word, PDF (Typst), Markdown ; assistant IA qui propose des corrections ; téléphone ; hébergement en France ; licence libre compatible AGPL-3.0.

Objectifs de l'analyse : **simplifier**, **vérifier qu'il n'existe pas d'alternative crédible**, **vérifier la stratégie d'attente des correctifs des couches basses**.

Faits au 31/12/2026 (npm) : BlockNote chez nous 0.57.0, dernière 0.59.0 (impose lib0 rc.36 exact) ; @y/y rc.29, dernière rc.31 (veut lib0 rc.37) ; @y/prosemirror 2.0.0-15, dernière ; @y/hub 0.10.1, dernière 0.12.1 (Node 26, lib0 rc.37) ; Mantine 9.7.5 / 9.9.3. Docs (suitenumerique/docs) : BlockNote 0.57.1, yjs 13.6.33, y-prosemirror 1.3.7, pas de suivi des modifications. Décision du jour : pas de montée vers BlockNote 0.57.1 ; elle peut être discutée si un fait le justifie.

## Questions (répondre à toutes, dans cet ordre)

- **A. Architecture et couches.** Le découpage (plateforme, fondations, adaptateurs, extensions, domaine, application, design, exploitation) et ses règles sont-ils proportionnés ? Quelles couches, règles, documents ou contrôles coûtent plus qu'ils ne rapportent ? Que supprimer, fusionner ou alléger ?
- **B. Exceptions et développements greffés.** Inventaire de ce qui est greffé sur les fondations (correctifs locaux, correctif-forme, décorations, garde-suggestions, limites-du-suivi, décision visible, réunion des corrections, notes, export, connecteur…). Pour chacun : encore nécessaire ? déjà fait par l'amont ? à garder, simplifier, retirer ? quel poids et quel risque ?
- **C. Bugs connus et contournements.** Pour chacun : cause réelle au bon niveau ? contournement sain ou fragile ? risque pour le texte des auteurs (perte, corruption, mauvaise décision) ? que se passe-t-il à la prochaine montée ? tests qui le couvrent ?
- **D. Alternatives crédibles.** Au moins : rester ainsi ; BlockNote + Yjs 13 comme Docs avec suivi fait maison ; Tiptap + Hocuspocus (suivi : extension payante ou maison) ; ProseMirror direct + Yjs 14 ; ProseMirror + suivi libre du marché (prosemirror-suggest-changes, etc.) ; garder y/hub ou le remplacer par un serveur plus simple ; Loro, Automerge, Lexical ; CKEditor. Pour chacune : ce qu'elle résout, ce qu'elle casse, coût, verdict.
- **E. Stratégie d'attente.** Attendre l'amont, corriger localement, contribuer en amont, ou changer ? Les préversions (Yjs 14 rc, y-prosemirror 2) sont-elles un risque acceptable en production ? Quels déclencheurs précis et vérifiables pour monter ou pour sortir ? Quel plan de repli si l'amont s'arrête ?
- **F. Simplifications.** Liste numérotée, de la plus à la moins rentable : gain, coût (petit, moyen, grand), risque, ce qu'on perd.

## Règles
- Écrire en français, 9 000 à 14 000 signes. Conclure par « Mes 5 constats les plus importants » et « Ce dont je ne suis pas sûr ».
- Citer la preuve de chaque constat (`fichier:ligne`, version, date, ticket). Séparer ce qui est **vérifié**, **déduit** et **supposé**. Ne rien inventer.
- Un choix écrit dans une règle n'est pas intouchable ici : le contester est permis, en disant pourquoi.
- Ne pas chercher à plaire ni à trouver des problèmes à tout prix : « à garder tel quel » est une réponse valable.
- Pas de montants en euros, pas de durées en jours de développeur.
