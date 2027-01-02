# Second avis de Mistral, sur le fait nouveau (mistral-5-flash, 31/12/2026)

## Ce qui lui a été envoyé

Fait nouveau, trouvé après ton avis, SANS aucun suivi des modifications : deux personnes agissent en même temps (ou l'une hors ligne) dans « Le vent soufflait sur la ville endormie. », puis les documents fusionnent. Yjs 13 passe par updateYFragment de y-prosemirror 1.3.7, Yjs 14 par applyDelta avec @y/prosemirror 2.
- Saut de ligne après « soufflait » + « encore » ajouté avant « endormie » : 13 → « Le vent soufflaitcore en↵ sur la ville endormie. » ; 14 → juste.
- Saut de ligne + mot « ville » effacé plus loin : 13 → l'effacement est perdu ; 14 → juste.
- Deux sauts de ligne à deux endroits : 13 → « Le vent ↵soufflait sur la ville endormie.↵ville endormie. » (texte doublé) ; 14 → juste.
- Les deux personnes changent le même paragraphe en liste : 13 → le paragraphe disparaît en entier ; 14 → le paragraphe reste, en double ou non selon le relevé ci-dessous.
- L'une change le paragraphe en liste, l'autre y ajoute ou efface un mot : la modification de la seconde est perdue dans les deux versions.
Relevé exact :
13 saut de ligne au milieu / mot ajouté à la fin → ¶Le vent soufflaitcore en↵ sur la ville endormie. 
14 saut de ligne au milieu / mot ajouté à la fin → ¶Le vent soufflait↵ sur la ville encore endormie. 
13 saut de ligne au milieu / mot effacé après → ¶Le vent soufflait↵ sur la ville endormie. 
14 saut de ligne au milieu / mot effacé après → ¶Le vent soufflait↵ sur la endormie. 
13 saut de ligne au milieu / gras après → ¶Le vent soufflait↵ sur la ville endormie. 
14 saut de ligne au milieu / gras après → ¶Le vent soufflait↵ sur la ville endormie. 
13 deux sauts de ligne → ¶Le vent ↵soufflait sur la ville endormie.↵ville endormie.  OU  ¶Le vent ↵ville endormie.↵soufflait sur la ville endormie. 
14 deux sauts de ligne → ¶Le vent ↵soufflait sur la ↵ville endormie. 
13 les deux changent le paragraphe en liste →  
14 les deux changent le paragraphe en liste → ¶ 
13 paragraphe changé en liste / mot ajouté → ¶• Le vent soufflait sur la ville endormie. 
14 paragraphe changé en liste / mot ajouté → ¶• Le vent soufflait sur la ville endormie. 
13 paragraphe changé en liste / mot effacé → ¶• Le vent soufflait sur la ville endormie. 
14 paragraphe changé en liste / mot effacé → ¶• Le vent soufflait sur la ville endormie. 

Une note de bas de page est, comme le saut de ligne, un nœud en ligne. Au hasard, avec suivi, gestes simultanés de structure, 200 tirages : 17 perdent ou coupent un mot du texte de départ avec Yjs 13 (avec le détour), 0 avec Yjs 14 (avec le correctif).
Les 4 802 paires « identiques » du dossier ne portaient que sur du texte sans nœud en ligne ni changement de bloc.

(Script joint : `docs/v2-tests/2026-12-31-yjs13-yjs14-simultane.mjs`.)

## Sa réponse, telle quelle

**1. Test loyal pour 13 ? Oui sur le principe, pas encore sur toute la chaîne.**  
Les clones partent du même état, reçoivent des `clientID` distincts et modifient avant fusion : la concurrence est réelle. Le script ne se contente donc pas de rejouer des opérations dans le mauvais ordre. En revanche, il contourne le vrai plugin : `lit` jette les mappings et `ecrit` fournit `mapping`/`isOMark` vides, alors que le binding les conserve entre transactions. Avec une seule réécriture depuis un document sans nœud en ligne, cet artefact est peu probable, mais il doit être exclu avec `ySyncPlugin` réel. Il faut pareillement vérifier que le `diff`/`applyDelta` du script reproduit exactement l’intégration BlockNote 14. Enfin, `lire` ignore gras et attributs : « juste » n’est pas démontré pour le gras ou la structure.

**2. Mécanisme : oui, c’est précisément la limite de mon raisonnement précédent.**  
Les 4 802 paires ne testaient que du texte : elles ne pouvaient rien dire sur ces fautes. Dans 13, `updateYFragment` réconcilie les enfants ProseMirror avec des enfants XML, en réutilisant ou recréant fragments et éléments. Un saut de ligne fractionne/recompose ce contenu ; les gestes concurrents visent alors des fragments recréés ou de mauvais offsets, ce qui explique réordinations, effacements perdus et suffixe dupliqué. Le delta de 14 conserve mieux les portions inchangées et leurs identités.  
Le changement paragraphe→liste reste, dans les deux bindings, un remplacement de bloc trop grossier : la modification concurrente du contenu est perdue. Ce sont des défauts de **binding et de granularité des remplacements**, pas du CRDT Yjs lui-même. Les 17/200 contre 0/200 avec suivi confirment que le risque concerne aussi les notes en ligne.

**3. Verdict.**  
Je retire l’idée qu’une migration vers 13 pourrait être seulement un arbitrage coût/pérennité : corrupter du texte sans suivi est disqualifiant pour un remplacement à court terme. La conclusion 1 est donc **renforcée**, avec une confiance assez forte pour rester temporairement sur 14. Elle ne devient pas un blanc-seing : 14 perd aussi des éditions, produit parfois un paragraphe vide, reste en préversion, et 0/200 ne prouve pas l’absence du défaut.

**4. Vérifications prioritaires.**  
- Rejouer via les vrais plugins et éditeurs BlockNote, avec mappings persistants ; comparer document Yjs brut, JSON ProseMirror et DOM, pas seulement `lire`.  
- Ajouter témoins séquentiels, gestes isolés, deux ordres de fusion et plusieurs identifiants clients ; tester hub, coupure/reconnexion.  
- Balayer toutes les positions de coupure avec note, saut, mention/image en ligne, insertion/suppression/marque concurrents ; isoler lecture et écriture.  
- Vérifier si le changement de liste peut modifier l’attribut du nœud **sans remplacer ses enfants**.  
- Publier des reproductions minimales amont et tester ces mêmes gestes sur le plan B publié et sur `n`. En l’état, le reproche de corruption contre 13 est solide ; celui d’une fondation 14 pérenne ne l’est pas encore.
