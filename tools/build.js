// Fabrique les deux versions du jeu à envoyer en ligne :
//   dist/croa-chats-chiens-itch.zip     itch.io : sans pub, sauvegarde dans le navigateur
//   dist/crazygames/index.html     CrazyGames : UN SEUL fichier (styles, code, Three.js et
//                                  police intégrés) + SDK CrazyGames (pubs, sauvegarde cloud)
// Les ressources (modèles 3D, sons, musiques) sont déjà dans src/assets-data.js :
// après avoir modifié assets/, relancer d'abord node tools/pack-assets.js.
// Utilisation : node tools/build.js
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const CONTENT = ['index.html', 'css', 'fonts', 'lib', 'src'];
const PLACEHOLDER = /<!-- CRAZYGAMES_SDK[^>]*-->/;
const SDK_TAG = '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>';

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function copy(src, dst) {
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const f of fs.readdirSync(src)) copy(path.join(src, f), path.join(dst, f));
  } else {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
}

// Zip avec des chemins en « / » (indispensable pour les serveurs Linux d'itch.io)
function zip(dir, out) {
  if (fs.existsSync(out)) fs.unlinkSync(out);
  const winTar = 'C:\\Windows\\System32\\tar.exe';
  if (process.platform === 'win32' && fs.existsSync(winTar)) {
    execFileSync(winTar, ['-a', '-c', '-f', out, ...CONTENT, 'CREDITS.md'], { cwd: dir });
  } else {
    execFileSync('zip', ['-r', '-q', out, ...CONTENT, 'CREDITS.md'], { cwd: dir });
  }
}

function checkPlaceholder(html) {
  if (!PLACEHOLDER.test(html)) throw new Error('Repère CRAZYGAMES_SDK introuvable dans index.html');
}

// --- itch.io : dossier zippé ---
function buildItch() {
  const dir = path.join(DIST, 'itch');
  fs.rmSync(dir, { recursive: true, force: true });
  for (const item of CONTENT) copy(path.join(ROOT, item), path.join(dir, item));
  copy(path.join(ROOT, 'assets', 'CREDITS.md'), path.join(dir, 'CREDITS.md'));
  const htmlPath = path.join(dir, 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  checkPlaceholder(html);
  fs.writeFileSync(htmlPath, html.replace(PLACEHOLDER, ''));
  const out = path.join(DIST, 'croa-chats-chiens-itch.zip');
  zip(dir, out);
  console.log('ok', path.relative(ROOT, out), Math.round(fs.statSync(out).size / 1024) + ' Ko');
}

// --- CrazyGames : tout dans un seul index.html ---
function buildCrazyGames() {
  let html = read('index.html');
  checkPlaceholder(html);
  html = html.replace(PLACEHOLDER, SDK_TAG);

  // Styles, avec la police intégrée en base64
  html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => {
    const css = read(href).replace(/url\('\.\.\/fonts\/([^']+)'\)/g, (m2, font) =>
      "url('data:font/ttf;base64," + fs.readFileSync(path.join(ROOT, 'fonts', font)).toString('base64') + "')");
    return '<style>\n' + css + '\n</style>';
  });

  // Scripts locaux (lib/ et src/) ; « </script » dans le code est échappé
  html = html.replace(/<script src="((?:lib|src)\/[^"]+)"><\/script>/g, (m, src) =>
    '<script>\n' + read(src).replace(/<\/script/gi, '<\\/script') + '\n</script>');

  // Licence de la police (Apache 2.0) : elle doit accompagner la police
  html = html.replace('</body>', '<!--\nPolice Luckiest Guy, Copyright (c) 2010 by Brian J. Bonislawsky DBA Astigmatic (AOETI).\n' +
    'Licence Apache 2.0, texte complet ci-dessous.\n\n' + read('fonts/LuckiestGuy-LICENSE.txt').replace(/-->/g, '- ->') + '\n-->\n' +
    '<!--\n' + read('assets/CREDITS.md').replace(/-->/g, '- ->') + '\n-->\n</body>');

  // Vérifie qu'il ne reste aucun fichier externe à part le SDK
  const leftovers = html.match(/(?:src|href)="(?!https:\/\/sdk\.crazygames\.com|data:)[^"]+"/g);
  if (leftovers) throw new Error('Fichiers encore externes : ' + leftovers.join(', '));

  const dir = path.join(DIST, 'crazygames');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, 'index.html');
  fs.writeFileSync(out, html);
  const old = path.join(DIST, 'croa-chats-chiens-crazygames.zip');
  if (fs.existsSync(old)) fs.unlinkSync(old);
  console.log('ok', path.relative(ROOT, out), Math.round(fs.statSync(out).size / 1024) + ' Ko (fichier unique)');
}

fs.mkdirSync(DIST, { recursive: true });
buildItch();
buildCrazyGames();
