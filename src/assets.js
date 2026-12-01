// Ressources externes (toutes CC0, voir assets/CREDITS.md) : modèles 3D, textures, bruitages et musiques.
// Elles sont embarquées en base64 dans src/assets-data.js (généré par tools/pack-assets.js).
// Si quelque chose manque ou échoue, le jeu retombe sur ses formes et sons générés par le code.
(function (CX) {
  'use strict';

  const DATA = () => CX.ASSET_DATA || {};

  function bytes(key) {
    const b64 = DATA()[key];
    if (!b64) return null;
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // Les pièces du Fantasy Town Kit (« town-… ») s'assemblent sur une grille : on garde leur origine.
  const MODULAR = (name) => name.startsWith('town-');
  // Matériau des pièces de ville : il utilise la palette en texture (textures/colormap)
  const TEXTURED = 'colormap';

  // Modèle 3D → liste de pièces { geom, mat, tex } : chaque maillage est « aplati » dans le repère
  // du modèle, pour pouvoir le dessiner en instances (un seul appel de dessin par pièce et par décor).
  function parseModel(T, loader, key) {
    return new Promise((resolve) => {
      const buf = bytes(key);
      if (!buf) { resolve(null); return; }
      loader.parse(buf.buffer, '', (gltf) => {
        const root = gltf.scene;
        root.updateMatrixWorld(true);
        const parts = [];
        root.traverse((o) => {
          if (!o.isMesh) return;
          const g = o.geometry.clone();
          g.applyMatrix4(o.matrixWorld);
          const mat = (o.material && o.material.name) || '_defaultMat';
          const tex = mat === TEXTURED;
          // position et normale suffisent (couleurs = palette de l'univers), sauf les pièces texturées
          for (const name of Object.keys(g.attributes)) {
            if (name !== 'position' && name !== 'normal' && !(tex && name === 'uv')) g.deleteAttribute(name);
          }
          if (!g.attributes.normal) g.computeVertexNormals();
          parts.push({ geom: g, mat, tex });
        });
        const all = new T.Box3();
        for (const pt of parts) { pt.geom.computeBoundingBox(); all.union(pt.geom.boundingBox); }
        // on recale le modèle (base posée à y = 0, centré en x / z), sauf les pièces modulaires
        if (!MODULAR(key.slice(7))) {
          const c = all.getCenter(new T.Vector3());
          for (const pt of parts) pt.geom.translate(-c.x, -all.min.y, -c.z);
        }
        for (const pt of parts) pt.geom.computeBoundingSphere();
        resolve({ parts, size: all.getSize(new T.Vector3()) });
      }, () => resolve(null));
    });
  }

  // Texture PNG embarquée → THREE.Texture (pixels nets : c'est une petite palette de couleurs)
  function loadTexture(T, key) {
    return new Promise((resolve) => {
      const b64 = DATA()[key];
      if (!b64) { resolve(null); return; }
      const img = new Image();
      img.onload = () => {
        const t = new T.Texture(img);
        t.magFilter = T.NearestFilter;
        t.minFilter = T.NearestFilter;
        t.generateMipmaps = false;
        t.flipY = false; // convention des modèles glTF
        t.encoding = T.sRGBEncoding;
        t.needsUpdate = true;
        resolve(t);
      };
      img.onerror = () => resolve(null);
      img.src = 'data:image/png;base64,' + b64;
    });
  }

  CX.Assets = {
    models: {},
    textures: {},
    ready: false,
    has(key) { return !!DATA()[key]; },
    bytes,
    // Adresse jouable par une balise <audio> (musiques)
    url(key) {
      const b64 = DATA()[key];
      return b64 ? 'data:audio/mpeg;base64,' + b64 : null;
    },
    keys(prefix) { return Object.keys(DATA()).filter((k) => k.startsWith(prefix)); },

    // Décode tous les modèles et textures. Ne lève jamais d'erreur : en cas d'échec, les décors d'origine restent.
    async load() {
      const T = window.THREE;
      if (!T || !T.GLTFLoader) return;
      const loader = new T.GLTFLoader();
      const tkeys = this.keys('textures/');
      const texs = await Promise.all(tkeys.map((k) => loadTexture(T, k)));
      tkeys.forEach((k, i) => { if (texs[i]) this.textures[k.slice(9)] = texs[i]; });
      const keys = this.keys('models/');
      const res = await Promise.all(keys.map((k) => parseModel(T, loader, k).catch(() => null)));
      keys.forEach((k, i) => {
        const m = res[i];
        if (!m || !m.parts.length) return;
        // une pièce texturée sans sa texture serait toute blanche : on écarte le modèle
        if (m.parts.some((p) => p.tex) && !this.textures[TEXTURED]) return;
        this.models[k.slice(7)] = m;
      });
      this.ready = true;
    },
  };
})(window.CX);
