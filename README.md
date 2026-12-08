# Ellike — premier chapitre : La Lampe descend

Aventure sous-marine en 2D, peinte à l'aquarelle. JS sans dépendance, WebGL 2, hors ligne, sans aucun son.
Jouer en ligne : https://clem232.github.io/ellike/ (sur ordinateur, clavier ou manette).
Sur le PC : `Desktop\Jeux\Ellike.lnk`, ou double-clic sur `index.html`.

## Commandes
| | Clavier | Souris | Manette |
|---|---|---|---|
| Nager | ZQSD ou flèches | | stick |
| Frapper (3 coups, le dernier tourne) | J | clic gauche | X |
| Percée (après la braise) | garder J puis relâcher | garder le clic puis relâcher | garder X |
| S'élancer | Espace | | A |
| Lancer l'anneau, puis le rejoindre | L, puis L | clic droit, deux fois | B, puis B |
| S'embraser (jauge pleine), puis tout lâcher | F, puis F | clic du milieu, deux fois | LB, puis LB |
| Parler, examiner, se reposer | E | | Y |
| Carnet / pause | Tab / Échap | | Select / Start |

Menu ou pause, « Les yeux d'Ellike » : forme, couleur, lueur (`YEUX` en tête de `ellike.js`), gardées avec les réglages.

## Combat
- S'élancer juste avant un choc ralentit le temps ; le coup suivant frappe double.
- Frapper une créature pendant son attaque la contre. Un coup d'élan (frapper juste après l'élan) compte double.
- Les gouttes d'encre se renvoient d'un coup de lame. Une créature projetée s'abîme contre la roche et renverse les autres.
- S'embraser rend une goutte de vie, repousse tout autour, puis donne 8 s de lame géante où chaque coup lance une vague. Un second appui lâche d'un coup le feu restant : plus il en reste, plus ça frappe fort. Étapes : `embrase`, `inspire`, `eclate`, `gerbe`, `retombe` dans `ellike.js` ; la marge qui brûle est `G.feu`.
- Nids d'encre (`Nid`, `objets.js`) : vagues de créatures, listées dans `histoire.js` ; rincés, ils le restent.
- Réglages : `COUPS`, `JAUGE`, `EMBRASE` en tête de `ellike.js` ; `pv` et vitesses dans `betes.js` et `loupiote.js`.

## Fichiers
- `js/base.js` outils et entrées · `textes.js` tous les textes (fr, en) · `rendu.js`, `nuances.js` moteur WebGL et shaders
- `zones.js` forme et palette des 4 lieux · `monde.js` terrain (champ de distance, cases de 12) · `histoire.js` peuplement des lieux et scènes
- `ellike.js` héroïne et ses coups · `veilleuse.js` habitantes · `betes.js` créatures · `loupiote.js` boss · `objets.js` décor et mécanismes · `effets.js` particules
- `faune.js` vie du décor : bancs, baleines, méduses, crabes. `RIGS` décrit comment chaque image nage, `FAUNE` qui vit où. `GRANDS` : rorqual, baleine à bosse, cachalot, dauphin (corps, nageoires et queue en bandes séparées, courbées à chaque image) ; `BRAS` : bras du calmar et de la méduse, chaque segment suit le précédent avec retard ; `Faune.manta` : battement d'ailes vu de trois quarts
- Plans lointains : `voile` (dans `fonds` de `zones.js`, ou dernier paramètre de `G.debut`) les fond dans l'eau, de 0 net à 3 très flou
- `ui.js` + `css/style.css` interface (lavis au survol : `UI.maj`, peint dans le papier par `FS_POST` de `nuances.js` ; couleurs dans `PIGMENTS`). Le bord de la peinture, les blancs réservés aux textes, la braise de l'encoche (anneau-lame, godet, touche calligraphiée par `G.glyphe`) et le trait du gardien sont peints par le même shader, à partir de `UI.feuille` · `jeu.js` boucle, sauvegarde, caméra
- `js/art.js` **généré** (~4 Mo, images en base64 pour marcher en `file://`) : ne pas éditer, voir `atelier/`
- `js/art_vie.js` **généré** (~1,2 Mo) par `atelier/nageurs.py` : troisième page d'images (animaux déroulés en bandes, coraux et algues récents, dont `algue_pastel` et `corail_rouge_or`, et `epave_fond`, La Constance vue de loin)
- `atelier/` scripts Python qui découpent `assets/` et peignent l'atlas (`heros.py` : Ellike et ses yeux, couleurs en tête de fichier ; il faut numpy, scipy et pillow) · `assets/` images sources, classées dans `2d/sprites/`, `2d/backgrounds/`, `2d/textures/` et `references/`, gardées hors du dépôt ; une partie seulement des nouvelles sources est utilisée (liste dans `nageurs.py`) ; `asset-catalog.json` en conserve l'inventaire et le statut des droits

Sauvegarde : localStorage `ellike:v1` (partie), `ellike:reglages`. `index.html?essai` arrête le temps réel, pour les tests.

## Avant toute diffusion
`assets/asset-catalog.json` indique le statut des sources ; plusieurs droits restent à vérifier avant toute diffusion.
