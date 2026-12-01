// Univers visuels et décors 3D (formes simples, style low-poly).
(function (CX) {
  'use strict';

  const PI = Math.PI;

  // Chaque décor est une liste de pièces : g = géométrie, c = couleur (ou liste de variantes),
  // p = position, s = échelle, r = rotation, e = lumineux.
  CX.PREFABS = {
    pine: [
      { g: ['cyl', 3, 4, 16, 6], c: '#6b4a2b', p: [0, 8, 0] },
      { g: ['cone', 18, 36, 7], c: ['#2f6b34', '#367a3a', '#2a5f30'], p: [0, 30, 0] },
      { g: ['cone', 13, 26, 7], c: ['#3a8040', '#408a45'], p: [0, 48, 0] },
    ],
    tree: [
      { g: ['cyl', 3, 4, 22, 6], c: '#6b4a2b', p: [0, 11, 0] },
      { g: ['ico', 18, 0], c: ['#4f9a3c', '#5aa845', '#3f8a37', '#77b84a'], p: [0, 32, 0] },
    ],
    bush: [{ g: ['ico', 12, 0], c: ['#3f8a37', '#4f9a3c', '#5aa845'], p: [0, 6, 0], s: [1.3, 0.8, 1.1] }],
    flower: [
      { g: ['cyl', 0.6, 0.6, 8, 4], c: '#3f8a37', p: [0, 4, 0] },
      { g: ['sphere', 3, 6, 4], c: ['#ff6fa8', '#ffd84a', '#ffffff', '#b98cff'], p: [0, 9, 0] },
    ],
    stone: [{ g: ['dodeca', 10], c: ['#8a9097', '#9aa0a6', '#7b8188'], p: [0, 3, 0], s: [1.2, 0.6, 1] }],

    deadtree: [
      { g: ['cyl', 2, 4, 40, 5], c: '#3b3328', p: [0, 20, 0] },
      { g: ['cyl', 1, 1.6, 18, 4], c: '#3b3328', p: [6, 32, 0], r: [0, 0, -0.8] },
      { g: ['cyl', 1, 1.4, 14, 4], c: '#3b3328', p: [-5, 26, 2], r: [0.3, 0, 0.9] },
    ],
    reed: [
      { g: ['cyl', 0.8, 0.8, 26, 4], c: '#6f8a3a', p: [0, 13, 0] },
      { g: ['cyl', 0.8, 0.8, 22, 4], c: '#6f8a3a', p: [4, 11, 2], r: [0.1, 0, -0.15] },
      { g: ['cyl', 1.8, 1.8, 6, 5], c: '#6b4426', p: [0, 26, 0] },
    ],
    mush: [
      { g: ['cyl', 2, 2.5, 8, 6], c: '#efe3c8', p: [0, 4, 0] },
      { g: ['sphere', 7, 8, 6, 1], c: ['#c0392b', '#d35400', '#8e44ad'], p: [0, 8, 0], s: [1, 0.7, 1] },
    ],
    swamptree: [
      { g: ['cyl', 4, 7, 34, 6], c: '#4a4032', p: [0, 17, 0] },
      { g: ['ico', 20, 0], c: ['#4d6b3a', '#56753f', '#3f5a30'], p: [0, 40, 0], s: [1.3, 0.7, 1.3] },
    ],

    bamboo: [
      { g: ['cyl', 2, 2, 70, 6], c: ['#7fb04a', '#8cc152'], p: [0, 35, 0] },
      { g: ['cyl', 2, 2, 58, 6], c: ['#6fa03f', '#8cc152'], p: [6, 29, 4], r: [0.05, 0, -0.06] },
      { g: ['cyl', 1.8, 1.8, 64, 6], c: ['#7fb04a', '#5f9036'], p: [-5, 32, -3], r: [-0.05, 0, 0.05] },
      { g: ['cone', 10, 14, 5], c: '#5f9036', p: [0, 72, 0] },
    ],
    stonelantern: [
      { g: ['box', 8, 14, 8], c: '#8d8d86', p: [0, 7, 0] },
      { g: ['box', 12, 8, 12], c: '#ffd88a', p: [0, 18, 0], e: true },
      { g: ['cone', 12, 8, 4], c: '#7a7a73', p: [0, 26, 0], r: [0, PI / 4, 0] },
    ],

    snowpine: [
      { g: ['cyl', 3, 4, 14, 6], c: '#5a4030', p: [0, 7, 0] },
      { g: ['cone', 18, 34, 7], c: '#2c5a3c', p: [0, 28, 0] },
      { g: ['cone', 12, 18, 7], c: '#f2f7fb', p: [0, 44, 0] },
    ],
    icecrystal: [
      { g: ['octa', 12], c: ['#bfe6ff', '#d8f1ff', '#9fd4f5'], p: [0, 16, 0], s: [0.6, 2, 0.6], e: true },
      { g: ['octa', 7], c: '#cfeeff', p: [9, 8, 4], s: [0.6, 1.6, 0.6], e: true },
    ],
    snowrock: [{ g: ['dodeca', 14], c: ['#eef4f8', '#dfe9f0'], p: [0, 4, 0], s: [1.2, 0.6, 1] }],

    house: [
      { g: ['box', 50, 36, 40], c: ['#c97b5a', '#d8b36a', '#8fa6b8', '#b5735d'], p: [0, 18, 0] },
      { g: ['cone', 38, 22, 4], c: ['#5b3b33', '#3f4a5c'], p: [0, 47, 0], r: [0, PI / 4, 0] },
      { g: ['box', 10, 10, 1], c: '#ffd96b', p: [-12, 20, 20.5], e: true },
      { g: ['box', 10, 10, 1], c: '#ffd96b', p: [12, 20, 20.5], e: true },
    ],
    lamp: [
      { g: ['cyl', 1.5, 1.5, 40, 5], c: '#2c2c33', p: [0, 20, 0] },
      { g: ['sphere', 5, 8, 6], c: ['#ffcf6b', '#ff8a5b', '#ff6b9e'], p: [0, 42, 0], e: true },
    ],

    giantmush: [
      { g: ['cyl', 5, 7, 50, 8], c: '#efe3c8', p: [0, 25, 0] },
      { g: ['sphere', 30, 10, 8, 1], c: ['#c0392b', '#8e44ad', '#16a085', '#e67e22'], p: [0, 50, 0], s: [1, 0.55, 1] },
    ],
    smallmush: [
      { g: ['cyl', 2, 3, 12, 6], c: '#efe3c8', p: [0, 6, 0] },
      { g: ['sphere', 9, 8, 6, 1], c: ['#ff6fa8', '#b98cff', '#5ee0c7'], p: [0, 12, 0], s: [1, 0.6, 1], e: true },
    ],
    spore: [{ g: ['sphere', 3, 6, 4], c: ['#9dfcff', '#e6a8ff'], p: [0, 26, 0], e: true }],

    cactus: [
      { g: ['cyl', 5, 5, 40, 7], c: '#4f8a3a', p: [0, 20, 0] },
      { g: ['cyl', 3, 3, 10, 6], c: '#4f8a3a', p: [7, 20, 0], r: [0, 0, PI / 2] },
      { g: ['cyl', 3, 3, 16, 6], c: '#4f8a3a', p: [11, 27, 0] },
    ],
    palm: [
      { g: ['cyl', 2.5, 3.5, 50, 6], c: '#8a6a43', p: [0, 25, 0] },
      { g: ['box', 32, 1.5, 8], c: '#4f9a3c', p: [12, 50, 0], r: [0, 0, -0.35] },
      { g: ['box', 32, 1.5, 8], c: '#5aa845', p: [-12, 50, 0], r: [0, 0, 0.35] },
      { g: ['box', 8, 1.5, 32], c: '#4f9a3c', p: [0, 50, 12], r: [0.35, 0, 0] },
      { g: ['box', 8, 1.5, 32], c: '#5aa845', p: [0, 50, -12], r: [-0.35, 0, 0] },
    ],
    dune: [{ g: ['sphere', 40, 8, 6], c: ['#e6c787', '#dcb974'], p: [0, -4, 0], s: [1.6, 0.35, 1] }],
    sandrock: [{ g: ['box', 30, 40, 26], c: ['#c9834f', '#b8703f', '#d6955f'], p: [0, 18, 0] }],

    stalag: [{ g: ['cone', 10, 50, 6], c: ['#5b5267', '#4a4356'], p: [0, 25, 0] }],
    crystal: [
      { g: ['octa', 14], c: ['#b16bff', '#5ee0ff', '#ff6bd6'], p: [0, 22, 0], s: [0.5, 1.8, 0.5], e: true },
      { g: ['octa', 8], c: ['#d4a8ff', '#a8f3ff'], p: [8, 10, 3], s: [0.5, 1.5, 0.5], e: true },
    ],
    caverock: [{ g: ['dodeca', 16], c: ['#3e3848', '#4a4356'], p: [0, 4, 0], s: [1.3, 0.8, 1] }],

    lavarock: [{ g: ['dodeca', 14], c: ['#2b2222', '#362a28', '#1f1a1a'], p: [0, 4, 0], s: [1.2, 0.8, 1] }],
    ember: [{ g: ['sphere', 3, 6, 4], c: ['#ff7b2e', '#ffb02e'], p: [0, 5, 0], e: true }],
    volcano: [
      { g: ['cone', 200, 240, 9], c: '#3a2c2a', p: [0, 110, 0] },
      { g: ['cyl', 40, 50, 12, 9], c: '#ff5a1f', p: [0, 226, 0], e: true },
    ],
    basaltcol: [{ g: ['cyl', 9, 9, 40, 6], c: ['#2f2a2a', '#3a3332'], p: [0, 20, 0] }],

    cloud: [
      { g: ['ico', 24, 1], c: '#ffffff', p: [0, 0, 0], s: [1.6, 0.8, 1.2] },
      { g: ['ico', 18, 1], c: '#f4f8ff', p: [22, 6, 6], s: [1.2, 0.8, 1] },
      { g: ['ico', 16, 1], c: '#eef4ff', p: [-20, 4, -4], s: [1.2, 0.8, 1] },
    ],
    island: [
      { g: ['cone', 30, 50, 6], c: '#7a5a3a', p: [0, -25, 0], r: [PI, 0, 0] },
      { g: ['cyl', 30, 30, 6, 8], c: '#6cc04a', p: [0, 2, 0] },
      { g: ['cyl', 2, 3, 16, 6], c: '#6b4a2b', p: [0, 12, 0] },
      { g: ['ico', 12, 0], c: '#4f9a3c', p: [0, 24, 0] },
    ],
    star: [{ g: ['octa', 4], c: '#fff6c8', p: [0, 0, 0], e: true }],
    // Décors du bord de l'eau et de la surface
    lily: [{ g: ['cyl', 10, 10, 1.2, 10], c: ['#4f9a3c', '#5aa845', '#3f8a37'], p: [0, 0, 0], s: [1, 1, 0.9] }],
    lilyflower: [
      { g: ['cyl', 10, 10, 1.2, 10], c: ['#4f9a3c', '#5aa845'], p: [0, 0, 0], s: [1, 1, 0.9] },
      { g: ['cone', 3.5, 5, 6], c: ['#ff9fc6', '#ffffff', '#ffd84a'], p: [2, 3, 1], e: true },
    ],
    floe: [{ g: ['cyl', 11, 13, 3, 6], c: ['#ffffff', '#e8f6ff'], p: [0, 0, 0], s: [1, 1, 0.8] }],
    grass: [
      { g: ['cone', 2, 12, 4], c: ['#4f9a3c', '#5aa845', '#6cbf4a'], p: [0, 6, 0] },
      { g: ['cone', 1.8, 10, 4], c: ['#4f9a3c', '#77b84a'], p: [3, 5, 1], r: [0.2, 0, -0.3] },
      { g: ['cone', 1.8, 9, 4], c: ['#3f8a37', '#5aa845'], p: [-3, 4.5, -1], r: [-0.2, 0, 0.3] },
    ],
    pebble: [{ g: ['dodeca', 5], c: ['#9aa0a6', '#b8bec4', '#8a9097'], p: [0, 1.5, 0], s: [1.3, 0.6, 1] }],
    sakura: [
      { g: ['cyl', 3, 4.5, 26, 6], c: '#6b4a3a', p: [0, 13, 0] },
      { g: ['ico', 17, 1], c: ['#ffb7d5', '#ffc8e0', '#ff9fc6'], p: [0, 34, 0], s: [1.2, 0.85, 1.2] },
      { g: ['ico', 11, 1], c: ['#ffd6e8', '#ffb7d5'], p: [9, 40, 4] },
    ],
  };

  // ---------- Décors du quartier « Chats contre Chiens » ----------
  Object.assign(CX.PREFABS, {
    // chat de la bande de Duc Moustache, assis, qui regarde passer Brutus
    catSit: [
      { g: ['sphere', 7, 10, 8], c: '#8a3fd6', p: [0, 7, 0], s: [1, 1.2, 0.9] },
      { g: ['sphere', 4.5, 8, 6], c: '#e2a3f2', p: [3, 7, 0], s: [0.6, 1, 0.9] },
      { g: ['sphere', 5.6, 10, 8], c: '#8a3fd6', p: [1, 17, 0] },
      { g: ['cone', 2.2, 4.6, 4], c: '#8a3fd6', p: [0, 22.5, 3], r: [0.3, 0, 0] },
      { g: ['cone', 2.2, 4.6, 4], c: '#8a3fd6', p: [0, 22.5, -3], r: [-0.3, 0, 0] },
      { g: ['sphere', 1.3, 6, 4], c: '#ffe066', p: [5.6, 18, 2], e: true },
      { g: ['sphere', 1.3, 6, 4], c: '#ffe066', p: [5.6, 18, -2], e: true },
      { g: ['cyl', 1.1, 1.3, 13, 5], c: '#5a2399', p: [-7, 6, 2], r: [0, 0, 1.1] },
      { g: ['torus', 5, 1, 5, 14], c: '#d7263d', p: [1, 12.4, 0], r: [PI / 2, 0, 0] },
    ],
    // niche de chien avec sa gamelle
    niche: [
      { g: ['box', 22, 16, 20], c: ['#d7263d', '#2f6fdb', '#f6b40e'], p: [0, 8, 0] },
      { g: ['cone', 18, 11, 4], c: '#7a4a22', p: [0, 21.5, 0], r: [0, PI / 4, 0] },
      { g: ['box', 1, 10, 8], c: '#1a1020', p: [11.1, 6, 0] },
      { g: ['cyl', 3.6, 2.8, 2.4, 10], c: '#2f6fdb', p: [16, 1.2, 7] },
      { g: ['cyl', 3, 3, 0.6, 10], c: '#b9773f', p: [16, 2.5, 7] },
    ],
    // arbre à chat
    catTree: [
      { g: ['box', 20, 3, 20], c: '#8a3fd6', p: [0, 1.5, 0] },
      { g: ['cyl', 2.6, 2.6, 36, 6], c: '#e6c39a', p: [0, 19, 0] },
      { g: ['box', 15, 2.6, 15], c: '#8a3fd6', p: [0, 22, 0] },
      { g: ['cyl', 8, 8, 3, 10], c: '#5a2399', p: [0, 37, 0] },
      { g: ['sphere', 4, 8, 6], c: ['#f07ca6', '#7ec8ff', '#ffe066'], p: [6, 17, 3] },
    ],
    // os posé dans l'herbe
    bone: [
      { g: ['cyl', 1.4, 1.4, 10, 6], c: '#fffaf0', p: [0, 2, 0], r: [0, 0, PI / 2] },
      { g: ['sphere', 2, 6, 4], c: '#fffaf0', p: [5, 2, 1.4] },
      { g: ['sphere', 2, 6, 4], c: '#fffaf0', p: [5, 2, -1.4] },
      { g: ['sphere', 2, 6, 4], c: '#fffaf0', p: [-5, 2, 1.4] },
      { g: ['sphere', 2, 6, 4], c: '#fffaf0', p: [-5, 2, -1.4] },
    ],
    // pelote de laine
    yarn: [
      { g: ['sphere', 4.5, 10, 8], c: ['#f07ca6', '#7ec8ff', '#ffe066', '#8a3fd6'], p: [0, 4.5, 0] },
      { g: ['torus', 4.6, 0.5, 4, 14], c: '#ffffff', p: [0, 4.5, 0], r: [0.6, 0, 0.3] },
      { g: ['cyl', 0.4, 0.4, 9, 4], c: '#ffffff', p: [5, 0.5, 0], r: [0, 0, PI / 2] },
    ],
    // bouche d'incendie (les chiens adorent)
    hydrant: [
      { g: ['cyl', 3.4, 4, 13, 8], c: '#d7263d', p: [0, 6.5, 0] },
      { g: ['sphere', 3.6, 8, 6, 1], c: '#d7263d', p: [0, 13, 0] },
      { g: ['cyl', 1.4, 1.4, 10, 6], c: '#9e1b2a', p: [0, 8, 0], r: [PI / 2, 0, 0] },
    ],
    // palissade de jardin
    picket: [
      { g: ['box', 2, 16, 32], c: '#fffaf0', p: [0, 8, 0] },
      { g: ['box', 3, 2, 34], c: '#e8dcc8', p: [0, 11, 0] },
    ],
  });

  // Univers : couleurs, lumière, brouillard, styles d'obstacles et décors.
  const base = {
    sky: '#9fd8ff', fog: ['#bfe6ff', 900, 2400],
    hemi: ['#ffffff', '#5a8a3a', 0.75], sun: ['#ffffff', 0.85],
    water: '#3d8fd1', waterOpacity: 0.82, bed: '#2a5f8a',
    shore: '#d9c48d', ground: '#5fae4b', ground2: '#4a9a3f', high: '#3f8a37', hills: 1,
    rock: '#8a9097', bank: 'ground', spike: 'spikes', kelp: 'algae', bouncer: 'mushroom',
    raftLight: 0, decor: [['tree', 1]], decorDensity: 2,
  };
  const T = (o) => Object.assign({}, base, o);

  // ---------- Modèles 3D du Nature Kit de Kenney (CC0, voir assets/CREDITS.md) ----------
  // m : fichier dans assets/models · h : hauteur voulue dans le jeu (ou w : largeur)
  // colors : couleurs imposées pour certains matériaux, quel que soit l'univers.
  const STEM = { _defaultMat: ['#efe3c8', '#f3ead8'] };
  CX.MODELS = {
    oak: { m: 'tree_oak', h: 46 },
    roundTree: { m: 'tree_default', h: 58 },
    fatTree: { m: 'tree_fat', h: 50 },
    pineRound: { m: 'tree_pineRoundA', h: 54 },
    pineRound2: { m: 'tree_pineRoundC', h: 50 },
    pineTall: { m: 'tree_pineTallA', h: 78 },
    coneTree: { m: 'tree_cone', h: 62 },
    tallDark: { m: 'tree_tall_dark', h: 72 },
    thinDark: { m: 'tree_thin_dark', h: 60 },
    defaultDark: { m: 'tree_default_dark', h: 56 },
    palmTall: { m: 'tree_palmTall', h: 66 },
    palmBend: { m: 'tree_palmBend', h: 58 },
    palmShort: { m: 'tree_palmDetailedShort', h: 42 },
    fallFat: { m: 'tree_fat_fall', h: 50 },
    fallTree: { m: 'tree_default_fall', h: 56 },
    bushBig: { m: 'plant_bushLarge', h: 18 },
    bush: { m: 'plant_bush', h: 12 },
    bushSmall: { m: 'plant_bushSmall', h: 8 },
    flowerRed: { m: 'flower_redA', h: 13 },
    flowerYellow: { m: 'flower_yellowA', h: 13 },
    flowerPurple: { m: 'flower_purpleA', h: 13 },
    tallGrass: { m: 'grass_large', h: 11 },
    leafGrass: { m: 'grass_leafs', h: 10 },
    rockBig: { m: 'rock_largeA', h: 18 },
    rockBig2: { m: 'rock_largeC', h: 18 },
    rockSmall: { m: 'rock_smallA', h: 6 },
    rockSmall2: { m: 'rock_smallC', h: 6 },
    rockTall: { m: 'rock_tallA', h: 50 },
    rockTall2: { m: 'rock_tallC', h: 44 },
    rockTall3: { m: 'rock_tallE', h: 56 },
    stoneTall: { m: 'stone_tallB', h: 46 },
    stoneBig: { m: 'stone_largeB', h: 20 },
    stoneSmall: { m: 'stone_smallA', h: 6 },
    stump: { m: 'stump_round', h: 9 },
    stumpOld: { m: 'stump_old', h: 10 },
    stumpTall: { m: 'stump_oldTall', h: 20 },
    logPile: { m: 'log', h: 7 },
    logBig: { m: 'log_large', h: 9 },
    mushRed: { m: 'mushroom_redTall', h: 14, colors: STEM },
    mushRedGroup: { m: 'mushroom_redGroup', h: 10, colors: STEM },
    mushTanGroup: { m: 'mushroom_tanGroup', h: 10, colors: STEM },
    // champignons géants de la forêt
    mushGiant: { m: 'mushroom_redTall', h: 80, colors: STEM },
    mushGiantTan: { m: 'mushroom_tanTall', h: 66, colors: STEM },
    cactusTall: { m: 'cactus_tall', h: 46 },
    cactusShort: { m: 'cactus_short', h: 24 },
    bambooCrop: { m: 'crops_bambooStageB', h: 66 },
    lilyBig: { m: 'lily_large', w: 26 },
    lilySmall: { m: 'lily_small', w: 18 },

    // Assemblages : petites maisons du Fantasy Town Kit (une case = 1, quatre murs + un toit)
    townHouse: {
      unit: 36,
      parts: [
        { m: 'town-wall-door' }, { m: 'town-wall-window-shutters', r: [0, PI / 2, 0] },
        { m: 'town-wall-window-round', r: [0, PI, 0] }, { m: 'town-wall-window-shutters', r: [0, -PI / 2, 0] },
        { m: 'town-roof-high-point', p: [0, 1, 0] },
      ],
    },
    townHouseTall: {
      unit: 34,
      parts: [
        { m: 'town-wall-wood-door' }, { m: 'town-wall-wood-window-shutters', r: [0, PI / 2, 0] },
        { m: 'town-wall-wood', r: [0, PI, 0] }, { m: 'town-wall-wood-window-shutters', r: [0, -PI / 2, 0] },
        { m: 'town-wall-wood-window-round', p: [0, 1, 0] }, { m: 'town-wall-wood-window-shutters', p: [0, 1, 0], r: [0, PI / 2, 0] },
        { m: 'town-wall-wood-window-round', p: [0, 1, 0], r: [0, PI, 0] }, { m: 'town-wall-wood-window-shutters', p: [0, 1, 0], r: [0, -PI / 2, 0] },
        { m: 'town-roof-high-point', p: [0, 2, 0] },
      ],
    },
    townLantern: { m: 'town-lantern', h: 42 },
    townTree: { m: 'town-tree', h: 60 },
    townTreeRound: { m: 'town-tree-high-round', h: 66 },
    townStall: { m: 'town-stall-red', h: 34 },
    townStall2: { m: 'town-stall-green', h: 34 },
    townFountain: { m: 'town-fountain-round', w: 46 },
    townCart: { m: 'town-cart', h: 18 },

    // Île flottante des Nuages : dalle d'herbe, rocher pointu dessous, arbre et buisson dessus
    skyIsland: {
      parts: [
        { m: 'platform_grass', w: 90 },
        { m: 'rock_tallC', h: 80, p: [0, 1, 0], r: [PI, 0, 0] },
        { m: 'tree_oak', h: 44, p: [10, 7, -6] },
        { m: 'plant_bushLarge', h: 14, p: [-22, 7, 10] },
      ],
    },
  };

  // Couleurs des matériaux des modèles, par défaut (une liste = variantes tirées au hasard)
  CX.MODEL_PALETTE = {
    leafsGreen: ['#4f9a3c', '#5aa845', '#3f8a37', '#77b84a'],
    leafsDark: ['#2f6b34', '#367a3a', '#2a5f30'],
    leafsFall: ['#e8a03a', '#d9822b', '#f0b44a'],
    grass: ['#5aa845', '#4f9a3c', '#6cbf4a'],
    woodBark: ['#7a5233', '#6b4a2b'],
    woodBarkDark: ['#5e3f28', '#4e3522'],
    woodInner: '#e8cfa4',
    woodBirch: '#efe8dc',
    dirt: ['#8a6a48', '#7d6043'],
    stone: ['#9aa0a6', '#8a9097', '#a9aeb3'],
    colorRed: ['#e8424a', '#ff5f7e'],
    colorYellow: ['#ffd23a', '#ffe066'],
    colorPurple: ['#b98cff', '#9d6bff'],
    colorTan: ['#d9b38a', '#e6c39a'],
    _defaultMat: ['#9aa0a6', '#b0b6bb'],
  };

  CX.THEMES = {
    prairie: T({
      drop: { shape: 'pinecone', color: '#8a5a2b', name: 'une pomme de pin' },
      decor: [['pine', 3], ['tree', 3], ['bush', 4], ['flower', 4], ['stone', 1]],
      shoreDecor: [['grass', 4], ['flower', 3], ['pebble', 2], ['reed', 1]], floaters: 'lilyflower',
      models: {
        decor: [['oak', 3], ['roundTree', 3], ['fatTree', 2], ['pineRound', 3], ['bushBig', 3], ['bush', 3],
          ['flowerRed', 2], ['flowerYellow', 2], ['flowerPurple', 2], ['rockBig', 1], ['stump', 1], ['logPile', 1]],
        shore: [['tallGrass', 4], ['flowerRed', 1], ['flowerYellow', 1], ['flowerPurple', 1], ['rockSmall', 2], ['bushSmall', 2]],
        floaters: ['lilyBig', 'lilySmall'],
      },
    }),
    swamp: T({
      drop: { shape: 'branch', color: '#4a4032', name: 'une branche morte' },
      sky: '#8aa597', fog: ['#9fb5a5', 160, 900],
      hemi: ['#d8e8d0', '#3a4a30', 0.75], sun: ['#e8f0d8', 0.55],
      water: '#4f6b45', waterOpacity: 0.88, bed: '#2f3f2a',
      shore: '#6b6040', ground: '#55704a', ground2: '#4a6340', high: '#3d5535',
      rock: '#5f655d', spike: 'thorns',
      decor: [['swamptree', 3], ['deadtree', 2], ['reed', 5], ['mush', 2]],
      shoreDecor: [['reed', 5], ['grass', 3], ['mush', 1]], floaters: 'lily',
      models: {
        decor: [['tallDark', 3], ['thinDark', 2], ['defaultDark', 2], ['deadtree', 2], ['swamptree', 1], ['stumpOld', 2],
          ['stumpTall', 1], ['logBig', 1], ['reed', 4], ['mushTanGroup', 2]],
        shore: [['reed', 4], ['leafGrass', 3], ['mushTanGroup', 1], ['stumpOld', 1]],
        floaters: ['lilySmall', 'lilyBig'],
      },
      palette: {
        leafsGreen: ['#4d6b3a', '#56753f', '#3f5a30'], leafsDark: ['#3d5535', '#46603a'], grass: ['#55704a', '#4a6340'],
        woodBark: ['#4a4032', '#55493a'], woodBarkDark: ['#3b3328', '#4a4032'],
      },
    }),
    bamboo: T({
      drop: { shape: 'branch', color: '#8cc152', name: 'un bambou' },
      sky: '#cfe8c8', fog: ['#d8ecd0', 600, 1800],
      water: '#3fa0b5', bed: '#2a6a78',
      shore: '#cbb98a', ground: '#7bb05a', ground2: '#6ba04e', high: '#5a8f42', hills: 2.2,
      rock: '#7c8a80', spike: 'bamboo', moverKind: 'bamboo',
      decor: [['bamboo', 6], ['stonelantern', 1], ['stone', 2], ['bush', 2]],
      shoreDecor: [['grass', 3], ['pebble', 3]], floaters: 'lily',
      models: {
        decor: [['bambooCrop', 1], ['bamboo', 6], ['stonelantern', 1], ['rockTall', 2], ['bushBig', 2], ['pineRound2', 1]],
        shore: [['tallGrass', 3], ['rockSmall2', 3]],
        floaters: ['lilySmall', 'lilyBig'],
      },
      palette: { grass: ['#8cc152', '#7fb04a', '#6fa03f'], _defaultMat: ['#7c8a80', '#8d9a90'] },
    }),
    ice: T({
      drop: { shape: 'cone', color: '#cfeeff', name: 'un glaçon' },
      sky: '#d6ecff', fog: ['#e4f2ff', 700, 2000],
      hemi: ['#ffffff', '#9fb8cc', 0.85], sun: ['#ffffff', 0.8],
      water: '#5fb3e0', waterOpacity: 0.75, bed: '#3a7ca8',
      shore: '#e9f2f8', ground: '#f2f7fb', ground2: '#e3edf5', high: '#ffffff', hills: 1.6,
      rock: '#d8ecf8', spike: 'icicles', kelp: 'slush',
      decor: [['snowpine', 4], ['icecrystal', 2], ['snowrock', 2]],
      shoreDecor: [['pebble', 1]], floaters: 'floe',
      models: {
        decor: [['pineTall', 4], ['coneTree', 2], ['snowpine', 2], ['icecrystal', 2], ['rockTall3', 2]],
        shore: [['rockSmall', 2], ['stoneSmall', 1]],
        floaters: ['floe'],
      },
      palette: {
        leafsDark: ['#2c5a3c', '#36684a', '#3f7552'], leafsGreen: ['#3f7552', '#4a8060'], grass: ['#eef6fb'],
        woodBarkDark: ['#5a4030'], dirt: ['#d8ecf8'], stone: ['#e3edf5', '#d0e2ee'], _defaultMat: ['#d8ecf8', '#c6dcec'],
      },
    }),
    canal: T({
      drop: { shape: 'pot', color: '#c96a3a', name: 'un pot de fleurs' },
      sky: '#1d2140', fog: ['#262a4d', 500, 1500],
      hemi: ['#8a90c8', '#2a2440', 0.6], sun: ['#b8b0ff', 0.35],
      water: '#2a4a78', waterOpacity: 0.85, bed: '#18284a',
      shore: '#7a7a85', ground: '#5c5c66', ground2: '#52525c', high: '#4a4a52', hills: 0.3,
      rock: '#6a6a72', spike: 'spikes', moverKind: 'barge', raftLight: 0.7,
      decor: [['house', 4], ['lamp', 3]], decorDensity: 2,
      models: {
        decor: [['townHouse', 4], ['townHouseTall', 4], ['townLantern', 2], ['lamp', 2], ['townTreeRound', 1],
          ['townStall', 1], ['townStall2', 1], ['townFountain', 0.5], ['townCart', 0.5]],
        shore: [['townLantern', 2], ['stoneSmall', 1]],
      },
      palette: { stone: ['#7a7a85', '#6a6a72'], _defaultMat: ['#7a7a85'] },
      modelGlow: 0.45,
    }),
    mushroom: T({
      drop: { shape: 'ball', color: '#e6a8ff', name: 'une spore géante' },
      sky: '#5a3f7a', fog: ['#6a4f8a', 400, 1400],
      hemi: ['#e6c8ff', '#3a2a4a', 0.7], sun: ['#ffd8f0', 0.5],
      water: '#4a7ac8', waterOpacity: 0.82, bed: '#2a3f7a',
      shore: '#a08a70', ground: '#6a5a8a', ground2: '#5a4a7a', high: '#4a3f6a', hills: 1.4,
      rock: '#7a6a8a', spike: 'thorns', kelp: 'spores', bouncer: 'mushroom', raftLight: 0.35,
      decor: [['giantmush', 3], ['smallmush', 4], ['spore', 3]],
      shoreDecor: [['smallmush', 2], ['grass', 2]], floaters: 'lily',
      models: {
        decor: [['mushGiant', 3], ['mushGiantTan', 2], ['giantmush', 2], ['mushRedGroup', 3], ['smallmush', 3], ['spore', 3]],
        shore: [['mushRedGroup', 3], ['leafGrass', 2], ['mushRed', 1]],
        floaters: ['lilySmall'],
      },
      palette: {
        colorRed: ['#ff5f9e', '#b06bff', '#5ee0c7', '#ff8a3a'], colorTan: ['#c9a8ff', '#ffb0d8'],
        grass: ['#8a6ab0', '#7a5aa0'], leafsGreen: ['#5ea88a', '#6ab89a'],
      },
    }),
    desert: T({
      drop: { shape: 'ball', color: '#7a4f2a', name: 'une noix de coco' },
      sky: '#ffd9a0', fog: ['#f0c890', 600, 1700],
      hemi: ['#fff2d8', '#a07a40', 0.85], sun: ['#fff0c8', 1.0],
      water: '#3fb0b0', waterOpacity: 0.8, bed: '#2a7a70',
      shore: '#e6c787', ground: '#e0b870', ground2: '#d6aa60', high: '#c99a52', hills: 1.3,
      rock: '#c9834f', spike: 'cactus', kelp: 'quicksand',
      decor: [['dune', 4], ['cactus', 3], ['palm', 2], ['sandrock', 2]],
      models: {
        decor: [['dune', 4], ['cactusTall', 3], ['cactusShort', 2], ['palmTall', 2], ['palmBend', 2], ['rockTall2', 2], ['sandrock', 1]],
        shore: [['rockSmall2', 3], ['cactusShort', 1], ['palmShort', 1]],
      },
      palette: {
        dirt: ['#c9834f', '#b8703f'], _defaultMat: ['#d6955f', '#c9834f'], grass: ['#a8b860', '#9aac52'],
        leafsGreen: ['#4f8a3a', '#5aa845', '#3f7a30'],
      },
      shoreDecor: [['pebble', 3]],
    }),
    cave: T({
      drop: { shape: 'cone', color: '#6a6078', name: 'une stalactite' },
      sky: '#0a0812', fog: ['#0a0812', 160, 820],
      hemi: ['#8a7aaa', '#1a1424', 0.55], sun: ['#8a7aff', 0.25],
      water: '#2a4a6a', waterOpacity: 0.85, bed: '#141c2a',
      shore: '#3e3848', ground: '#2e2838', ground2: '#28222f', high: '#3a3346', hills: 2.5,
      rock: '#4a4356', spike: 'crystal', raftLight: 1.1,
      decor: [['stalag', 4], ['crystal', 3], ['caverock', 2]],
      models: {
        decor: [['rockTall', 2], ['rockTall2', 2], ['rockTall3', 2], ['stalag', 3], ['crystal', 3], ['caverock', 1]],
        shore: [['rockSmall', 2], ['crystal', 1], ['stoneSmall', 1]],
      },
      palette: {
        _defaultMat: ['#4a4356', '#5b5267', '#3e3848'], dirt: ['#3e3848'], stone: ['#5b5267', '#4a4356'], grass: ['#3a3346'],
      },
      shoreDecor: [['pebble', 2], ['crystal', 1]],
    }),
    volcano: T({
      drop: { shape: 'ball', color: '#ff6a1f', name: 'une bombe volcanique' },
      sky: '#3a1a14', fog: ['#4a2418', 400, 1500],
      hemi: ['#ffb08a', '#2a1010', 0.6], sun: ['#ffb070', 0.7],
      water: '#3a6a8a', waterOpacity: 0.85, bed: '#1a2a3a',
      shore: '#2b2222', ground: '#2f2626', ground2: '#3a2e2c', high: '#241c1c', hills: 1.8,
      rock: '#2b2222', bank: 'lava', moverKind: 'basalt', raftLight: 0.25,
      decor: [['lavarock', 4], ['ember', 3], ['basaltcol', 2], ['volcano', 0.08]],
      models: {
        decor: [['rockBig', 2], ['rockBig2', 2], ['stoneTall', 2], ['lavarock', 2], ['ember', 3], ['basaltcol', 2], ['volcano', 0.08]],
        shore: [['ember', 1], ['rockSmall', 2]],
      },
      palette: {
        _defaultMat: ['#2b2222', '#362a28'], dirt: ['#2f2626', '#3a2e2c'], grass: ['#3a2e2c', '#241c1c'], stone: ['#3a2e2c', '#2b2222'],
      },
      shoreDecor: [['ember', 1], ['pebble', 2]],
    }),
    sunset: T({
      drop: { shape: 'ball', color: '#ffb02e', name: 'une lanterne en papier' },
      sky: '#ff9f80', fog: ['#ffc9a8', 700, 2100],
      hemi: ['#fff0e0', '#a05a7a', 0.8], sun: ['#ffd8a8', 0.9],
      water: '#4fc4c4', waterOpacity: 0.8, bed: '#2a7a8a',
      shore: '#f2d6a8', ground: '#e8a0bc', ground2: '#dc8fb0', high: '#c97098', hills: 1.5,
      rock: '#9a7f8f', spike: 'thorns', bouncer: 'mushroom', raftLight: 0.2,
      decor: [['sakura', 5], ['stonelantern', 2], ['bush', 2], ['flower', 3]],
      models: {
        decor: [['fallFat', 3], ['fallTree', 3], ['sakura', 2], ['stonelantern', 2], ['bushBig', 2], ['flowerRed', 2], ['flowerPurple', 2]],
        shore: [['flowerRed', 2], ['flowerPurple', 2], ['tallGrass', 3], ['rockSmall', 1]],
        floaters: ['lilyBig', 'lilySmall'],
      },
      palette: {
        leafsFall: ['#ffb7d5', '#ffc8e0', '#ff9fc6'], woodBirch: ['#6b4a3a', '#7a5545'],
        colorRed: ['#ff6fa8', '#ff9fc6'], colorPurple: ['#c9a8ff', '#e0b8ff'],
      },
      shoreDecor: [['flower', 4], ['grass', 3], ['pebble', 1]], floaters: 'lilyflower',
    }),
    // Quartier pavillonnaire de Chats contre Chiens : maisons, niches, arbres à chat
    quartier: T({
      drop: { shape: 'pot', color: '#c96a3a', name: 'un pot de fleurs poussé par un chat' },
      sky: '#8fd0ff', fog: ['#bfe6ff', 800, 2200],
      hemi: ['#fff8ec', '#5a8a3a', 0.8], sun: ['#fff2d8', 0.9],
      water: '#3a9be0', waterOpacity: 0.8, bed: '#22608f',
      shore: '#c9c2b4', ground: '#6cc04a', ground2: '#5cb043', high: '#4f9a3c', hills: 0.6,
      rock: '#9a8f86', spike: 'spikes',
      decor: [['house', 3], ['niche', 3], ['catTree', 2], ['catSit', 3], ['tree', 2], ['bush', 2], ['picket', 2]],
      decorDensity: 2,
      shoreDecor: [['grass', 3], ['catSit', 1.2], ['bone', 1], ['yarn', 1], ['hydrant', 0.6], ['flower', 2]],
      floaters: 'lily',
      models: {
        decor: [['townHouse', 3], ['townHouseTall', 2], ['niche', 3], ['catTree', 2], ['catSit', 3], ['picket', 2],
          ['roundTree', 2], ['oak', 1], ['bushBig', 2], ['flowerRed', 1], ['flowerYellow', 1], ['townFountain', 0.3]],
        shore: [['tallGrass', 3], ['catSit', 1.2], ['bone', 1], ['yarn', 1], ['hydrant', 0.6], ['flowerPurple', 1], ['flowerYellow', 1]],
        floaters: ['lilySmall'],
      },
    }),
    sky: T({
      drop: { shape: 'ball', color: '#eef6ff', name: 'un grêlon géant' },
      sky: '#7ec8ff', fog: ['#a8dcff', 700, 2200],
      hemi: ['#ffffff', '#a8c8ff', 0.9], sun: ['#fff8e0', 0.9],
      water: '#58c8f0', waterOpacity: 0.85, bed: '#ffffff',
      shore: '#ffffff', bank: 'void', bouncer: 'cloud', moverKind: 'cloud',
      decor: [['cloud', 5], ['island', 1], ['star', 1]],
      models: { decor: [['cloud', 5], ['skyIsland', 1.4], ['star', 1]] },
    }),
  };
})(window.CX);
