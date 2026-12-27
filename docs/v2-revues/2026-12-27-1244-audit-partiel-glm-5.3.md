# Audit partiel avant fusion (2026-12-27)

- Auditeur : Scaleway, modèle `glm-5.3` ; consommation : 791429 signes envoyés, 3511 reçus (et 12420 de réflexion) ; réflexion `low` ; 27 s ; arrêt : stop
- Diff audité : `v2/` de `f4cc7f4` à `7126bc8` (25 fichiers)
- Statut : avis reçu ; réponse de Claude écrite ; arbitrage de Sylvain à venir.

## Avis de l'auditeur

## Synthèse
Ce diff corrige plusieurs défauts réels issus de l'audit du 27/12/2026 (fenêtre de confirmation du back-office, déconnexion en échec, fils de Margo par personne, frappe d'une note concurrente, double invitation) et supprime une redondance (les signes de séparateur dupliqués dans la fiche). Les corrections sont globalement bien placées et testées. Deux points retiennent l'attention : des clés et paramètres de traduction nouveaux ou modifiés sans catalogue visible dans le diff, et des données passées au panneau des notes dont l'usage ne se voit pas.

## Constats
1. **[important]** Traductions — `v2/application/client/textesMargo.js:22`, `v2/application/client/Membres.jsx:37`, `v2/application/client/Partage.jsx:52`. Le code utilise une nouvelle clé (`margo.arret.accesRetire`) et change la signature de deux messages (`partage.roleDe` et `partage.optionsInvitation` reçoivent un paramètre `role`), mais aucun catalogue `v2/i18n/` n'apparaît dans le diff. Si les catalogues ne sont pas mis à jour dans le même lot, la clé manque et le paramètre `role` n'est pas rendu (le nom accessible testé, « propriétaire, rôle de Paule », le serait à tort). Vérifier que les catalogues fr (et en, préparé) portent ces clés et paramètres ; le test de complétude (règle 31) doit passer.
2. **[mineur]** Simplicité — `v2/application/client/Edition.jsx:491-492`. Chaque note transmise à `PanneauNotes` reçoit `double: n.double` et `nombre: notes.liste.length`, mais aucun code visible du panneau (`v2/design/composants/PanneauNotes.jsx:22-64`) ne lit ces champs : `ChampDeNote` n'utilise que `note.texte` et l'objet entier passé à `ecrire`. Si `double` sert réellement à `notes.ecrire`, le documenter ; sinon retirer `double` et `nombre` (option « au cas où », règle 12).
3. **[question]** Correction — `v2/application/client/Edition.jsx:509`. L'ancien code vérifiait `!notes.liste[i]` (note supprimée par une autre personne pendant la frappe) avant d'écrire ; le nouveau passe seulement `lue` à `notes.ecrire(i, lue, texte)`. Le test couvre la note modifiée, pas la note supprimée. `ecrire` rend-il faux dans ce cas, ou écrit-il au rang d'une autre note ? À vérifier, avec un test si le cas existe.
4. **[mineur]** Correction — `v2/application/client/margo.js:11-12`. Le changement de clé (`amend2.margo.<personne>.<docId>`) laisse dans `sessionStorage` les fils écrits sous l'ancienne clé `amend2.margo.<docId>` : ils ne sont jamais lus ni effacés par `oublierFils` (qui ne connaît que le préfixe avec personne). Données mortes jusqu'à la fermeture de l'onglet, sans fuite entre personnes ; proposer de les ignorer (acceptable) ou de les effacer une fois.
5. **[question]** Tests — `v2/contrats/pile/comptes.test.js:431-433`. Le test du double envoi appelle `requestSubmit()` deux fois de façon synchrone puis une troisième après 100 ms ; il vérifie le garde-fou `envoi.current`, mais la troisième soumission arrive après la fin de l'envoi simulé (500 ms d'attente ? non : `attendre(500)` est dans la route, la troisième à 100 ms est encore bloquée). Le scénario me semble courir le double clic réel, mais la marge entre les 100 et 500 ms est fragile en machine lente ; à confirmer ou à stabiliser (attendre le message avant la troisième soumission).

## Points de grille sans remarque
1 (couches), 2 (API publique), 3 (redondance amont — au contraire, `SIGNES_DE_SEPARATEUR` déduplique), 5 (sécurité — le fil par personne et l'effacement à la déconnexion vont dans le bon sens), 8 (exports), 10 (licences).

## Citations vérifiées par le script

- 1 : citations valides
- 2 : citations valides
- 3 : citations valides
- 4 : citations valides
- 5 : citations valides

## Réponse de Claude

1. *Faux* : les catalogues sont dans l'autre moitié du lot, auditée à part (`i18n/fr.json` et `en.json`, lignes 289, 299 et 735) ; le test de complétude est au vert.
2. *Faux* : `double` et `nombre` servent à `ecrireLaNote` (`adaptateurs/blocknote/notes.js`), et c'est documenté dans l'adaptateur.
3. *Vérifié* : `ecrireLaNote` compare le texte de la note du rang à celui qu'on a lu ; une note supprimée donne un autre texte, ou un nombre de notes différent quand deux notes portent le même : rien n'est écrit. Limite connue : la carte d'une note supprimée emporte la frappe en cours.
4. *Faux* : `oublierFils` efface tout ce qui commence par `amend2.margo.`, donc aussi les anciennes clés.
5. *Voulu* : la troisième soumission doit tomber pendant l'envoi. Sur une machine lente, un écart de 400 ms suffit ; à revoir si le test devient instable.

## Arbitrage de Sylvain

(À compléter.)
