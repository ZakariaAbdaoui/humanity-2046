# MEMORIA — Le musée de la mémoire de l'Humanité

Projet **Nuit de l'Info 2026**. C'est une histoire interactive en 3D : on se réveille dans le Musée de la Mémoire en 2046, guidé par MNÉMO, l'IA du musée, et on visite quatre époques, de 2006 à 2046.

Technologies : **Vite** et **three.js** en JavaScript simple. Aucun framework, aucun serveur : c'est un site 100 % statique.

---

## 1. Lancer le projet en local

Il faut [Node.js](https://nodejs.org) version 18 ou plus récente.

```bash
npm install
npm run dev
```

Ouvre ensuite le lien affiché, en général http://localhost:5173.

## 2. Construire la version finale

```bash
npm run build      # génère le dossier dist/
npm run preview    # teste le contenu de dist/ en local
```

## 3. Déployer en ligne (gratuit)

### Option A : Vercel (recommandé)
1. Pousse le projet sur GitHub.
2. Va sur https://vercel.com, clique sur **Add New → Project**, puis importe le dépôt.
3. Vercel détecte Vite tout seul : Build command `npm run build`, Output `dist`.
4. Clique sur **Deploy**. Chaque nouveau `git push` redéploie le site automatiquement.

### Option B : Netlify
- **Avec GitHub** : *Add new site → Import from Git*, avec Build command `npm run build` et Publish directory `dist`.
- **Sans GitHub** : lance `npm run build`, puis glisse-dépose le dossier `dist/` sur https://app.netlify.com/drop.

### Option C : GitHub Pages
```bash
npm run build
```
Publie ensuite le dossier `dist/`, par exemple avec l'action officielle « Deploy static content to Pages ». Le fichier `vite.config.js` utilise `base: './'`, donc le site fonctionne aussi dans un sous-dossier.

---

## 4. Structure

```
index.html          → l'interface (écran titre, menus, sous-titres, fiches)
src/main.js         → le joueur, l'histoire, l'IA guide, la qualité graphique
src/world.js        → la construction du musée : hall + 4 salles à thème, cadres, statues
src/data.js         → TOUT LE CONTENU : époques, œuvres, chefs-d'œuvre, statues, textes
src/audio.js        → son d'ambiance, bips et voix de MNÉMO
src/credits.js      → l'écran CRÉDITS en 3D (spirale de cartes + sablier)
src/style.css       → le style
public/art/         → les 14 illustrations des œuvres (SVG)
public/masterpieces/→ les tableaux célèbres (domaine public) : Joconde, Nuit étoilée, Cri…
public/models/      → vos modèles Blender (.glb) + statues/ (Néfertiti, Lucy, tête, robot)
```

### Les salles à thème
Chaque époque a le style de son temps (champ `theme` dans `src/data.js`) :

| Salle | Thème | Ambiance |
|---|---|---|
| I · 2006-2015 | `classic` | salon ancien : papier peint damassé, parquet, lustre en cristal, colonnes, cadres dorés, cordons de velours |
| II · 2016-2025 | `gallery` | galerie contemporaine « white cube » : murs blancs, béton ciré, rails de spots, cadres noirs |
| III · 2026-2035 | `lab` | laboratoire numérique : murs quadrillés lumineux, écrans, baies de serveurs qui clignotent |
| IV · 2036-2046 | `future` | station techno 2046 : verrière sur l'espace et Mars, hologrammes flottants, sol à circuits |

### Chefs-d'œuvre et statues
- `MASTERPIECES` (dans `src/data.js`) : chaque tableau a sa salle (`room`), son emplacement (`slot`), son image dans `public/masterpieces/` et sa fiche. La Joconde est dans le hall, derrière une vitre, comme au Louvre.
- `STATUES` : chaque statue a son modèle 3D (`public/models/statues/`) et un style : `marble`, `bronze`, `original` ou `holo` (hologramme).
- Tableaux et statues ont une fiche « cartel » : cliquez dessus ou regardez-les de près.

### Modifier les textes
Tout se trouve dans `src/data.js`. Chaque œuvre suit ce format :
`[date, titre, texte court, image, « En savoir plus », « Le saviez-vous ? »]`

### Modifier les crédits
Les cartes de l'écran CRÉDITS sont dans `CREDITS`, à la fin de `src/data.js` : `kicker` (petit titre), `title`, `lines` (4 lignes max conseillé). Remplacez les `[Prénom Nom]` par les noms de l'équipe.

### Remplacer les images par vos rendus Blender
Mets un PNG ou un JPG dans `public/art/` (format portrait 4:5, par exemple 800×1000), puis change le nom du fichier dans `src/data.js`.

### Ajouter vos modèles 3D Blender
1. Dans Blender, fais **File → Export → glTF 2.0**, choisis le format **glTF Binary (.glb)** et coche *Apply Modifiers*.
2. Place le fichier `.glb` dans `public/models/`.
3. Ajoute une ligne dans `MODELS`, dans `src/data.js` :
   ```js
   { file: 'portail.glb', room: 0, position: [0, 0, -2], rotationY: 0, scale: 1 },
   ```
   - `room` : `0` pour le hall, `1` à `4` pour les salles des époques I à IV.
   - Le hall mesure 16 × 12 m (x de −8 à 8, z de −6 à 6).
   - Une salle d'époque mesure 12 × 9 m (x de −6 à 6, z de −4,5 à 4,5).
   - `spin: true` fait tourner le modèle sur lui-même.

---

## 5. Commandes du jeu

| Action | Souris uniquement | Clavier + Souris |
|---|---|---|
| Regarder | bouger la souris | bouger la souris (la souris est capturée) |
| Avancer | viser le sol avec le cercle, puis cliquer | Z Q S D, W A S D ou les flèches |
| Voir une œuvre | la regarder de près (la fiche s'ouvre), ou cliquer dessus | pareil |
| Menu | bouton ÉCHAP ou touche Échap | touche Échap |

Le bouton « Passer l'introduction » permet d'aller directement au hall, pratique pour la démo.

## 6. Bon à savoir
- Le musée utilise un rendu réaliste (matériaux PBR, sol poli avec reflets, ombres douces, tone mapping ACES).
- **Fluidité** : Échap → *Qualité graphique*. En **AUTO**, le jeu baisse tout seul la résolution, les reflets et le halo si l'image saccade. **FLUIDE** est conseillé sur un PC faible. Les ombres sont calculées une seule fois par salle, et les shaders de toutes les salles sont préparés pendant l'écran de lancement : passer une porte ne fige plus l'image.
- Maintenez **Maj** pour marcher plus vite (mode clavier).
- Crédits des œuvres : tableaux du domaine public ; Lucy © Stanford 3D Scanning Repository ; Néfertiti : Fraunhofer IGD (CC BY-NC, usage non commercial) ; tête : Lee Perry-Smith ; robot : Tomás Laulhé (CC0).
- La voix de MNÉMO utilise la synthèse vocale **du navigateur**. Elle est meilleure sur Chrome et Edge.
- Les époques III et IV sont des **prévisions** imaginées. Les anecdotes « Le saviez-vous ? » sont à faire relire avant la présentation.
- three.js est figé à la version `0.147.0`. Une version plus récente change le rendu des couleurs et de la lumière : si vous mettez à jour, il faudra régler les éclairages.
