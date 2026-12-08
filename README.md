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
| S'embraser (jauge pleine) | F | clic du milieu | LB |
| Parler, examiner, se reposer | E | | Y |
| Carnet / pause | Tab / Échap | | Select / Start |

Menu ou pause, « Les yeux d'Ellike » : forme, couleur, lueur (`YEUX` en tête de `ellike.js`), gardées avec les réglages.

## Combat
- S'élancer juste avant un choc ralentit le temps ; le coup suivant frappe double.
- Frapper une créature pendant son attaque la contre. Un coup d'élan (frapper juste après l'élan) compte double.
- Les gouttes d'encre se renvoient d'un coup de lame. Une créature projetée s'abîme contre la roche et renverse les autres.
- Nids d'encre (`Nid`, `objets.js`) : vagues de créatures, listées dans `histoire.js` ; rincés, ils le restent.
- Réglages : `COUPS`, `JAUGE`, `EMBRASE` en tête de `ellike.js` ; `pv` et vitesses dans `betes.js` et `loupiote.js`.

## Fichiers
- `js/base.js` outils et entrées · `textes.js` tous les textes (fr, en) · `rendu.js`, `nuances.js` moteur WebGL et shaders
- `zones.js` forme et palette des 4 lieux · `monde.js` terrain (champ de distance, cases de 12) · `histoire.js` peuplement des lieux et scènes
- `ellike.js` héroïne et ses coups · `veilleuse.js` habitantes · `betes.js` créatures · `loupiote.js` boss · `objets.js` décor et mécanismes · `effets.js` particules
- `faune.js` vie du décor : bancs, baleines, méduses, crabes. `RIGS` décrit comment chaque image nage, `FAUNE` qui vit où
- `ui.js` + `css/style.css` interface (lavis au survol : `UI.maj`, peint dans le papier par `FS_POST` de `nuances.js` ; couleurs dans `PIGMENTS`) · `jeu.js` boucle, sauvegarde, caméra
- `js/art.js` **généré** (~4 Mo, images en base64 pour marcher en `file://`) : ne pas éditer, voir `atelier/`
- `atelier/` scripts Python qui découpent `assets/` et peignent l'atlas (`heros.py` : Ellike et ses yeux, couleurs en tête de fichier ; il faut numpy, scipy et pillow) · `assets/` images sources, classées dans `2d/backgrounds/watercolor/` et `2d/textures/`, gardées hors du dépôt ; `asset-catalog.json` en conserve l'inventaire et le statut des droits

Sauvegarde : localStorage `ellike:v1` (partie), `ellike:reglages`. `index.html?essai` arrête le temps réel, pour les tests.

## Avant toute diffusion
`assets/asset-catalog.json` précise que les droits des images sources ne sont pas vérifiés.
