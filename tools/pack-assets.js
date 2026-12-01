// Empaquette assets/ (modèles 3D, textures, bruitages, musiques) dans src/assets-data.js, en base64.
// Le jeu fonctionne ainsi en ouvrant index.html directement (pas de serveur nécessaire)
// et la version CrazyGames reste un seul fichier.
// Utilisation : node tools/pack-assets.js (à relancer après avoir modifié assets/)
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ASSETS = path.join(ROOT, 'assets');
const OUT = path.join(ROOT, 'src', 'assets-data.js');
const KINDS = { models: '.glb', sfx: '.mp3', music: '.mp3', textures: '.png' };

let out = '// Fichier généré par tools/pack-assets.js à partir du dossier assets/ : ne pas modifier à la main.\n' +
  '// Crédits et licences (toutes CC0) : assets/CREDITS.md\n' +
  'window.CX = window.CX || {};\nCX.ASSET_DATA = {\n';
let total = 0;
for (const [kind, ext] of Object.entries(KINDS)) {
  const dir = path.join(ASSETS, kind);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).sort()) {
    if (!f.endsWith(ext)) continue;
    const buf = fs.readFileSync(path.join(dir, f));
    total += buf.length;
    out += '  ' + JSON.stringify(kind + '/' + f.slice(0, -ext.length)) + ': ' + JSON.stringify(buf.toString('base64')) + ',\n';
  }
}
out += '};\n';
fs.writeFileSync(OUT, out);
console.log('ok', path.relative(ROOT, OUT), Math.round(total / 1024) + ' Ko de ressources, ' + Math.round(out.length / 1024) + ' Ko en base64');
