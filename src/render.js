// Rendu 3D avec Three.js. La simulation est en 2D (x, y) : en 3D, x reste x,
// y devient z, et la hauteur vient du niveau de l'eau.
// Trois styles graphiques : 'lowpoly' (facettes), 'doux' (lissé + ombres),
// 'cartoon' (ombrage en aplats + contours noirs).
(function (CX) {
  'use strict';

  const T = window.THREE;
  const { TAU, clamp, lerp, hash, rand } = CX;
  const CFG = CX.CFG;
  const PI = Math.PI;

  let STYLE = 'cartoon';
  let SHADOWS = false;

  // ---------- Matériaux selon le style ----------
  function lit(o) {
    o = o || {};
    const p = {
      color: o.color === undefined ? 0xffffff : o.color,
      vertexColors: !!o.vertexColors,
      transparent: !!o.transparent,
      opacity: o.opacity === undefined ? 1 : o.opacity,
      side: o.side || T.FrontSide,
      depthWrite: o.depthWrite !== undefined ? o.depthWrite : !o.transparent,
    };
    if (o.map) p.map = o.map;
    if (STYLE === 'cartoon') return new T.MeshToonMaterial(Object.assign(p, { gradientMap: TEX.toon }));
    if (STYLE === 'doux') return new T.MeshPhongMaterial(Object.assign(p, { shininess: 14, specular: 0x151515, flatShading: false }));
    return new T.MeshLambertMaterial(Object.assign(p, { flatShading: o.flat !== false }));
  }

  // ---------- Caches ----------
  const geoCache = new Map();
  function geo(def) {
    const key = def.join(',');
    let g = geoCache.get(key);
    if (g) return g;
    const [k, a, b, c, d] = def;
    switch (k) {
      case 'cyl': g = new T.CylinderGeometry(a, b, c, d || 8); break;
      case 'cone': g = new T.ConeGeometry(a, b, c || 8); break;
      case 'sphere': g = new T.SphereGeometry(a, b || 10, c || 8, 0, TAU, 0, d ? PI / 2 : PI); break;
      case 'box': g = new T.BoxGeometry(a, b, c); break;
      case 'ico': g = new T.IcosahedronGeometry(a, b || 0); break;
      case 'octa': g = new T.OctahedronGeometry(a, 0); break;
      case 'dodeca': g = new T.DodecahedronGeometry(a, 0); break;
      case 'torus': g = new T.TorusGeometry(a, b, c || 8, d || 24); break;
      case 'circle': g = new T.CircleGeometry(a, b || 24); break;
      default: throw new Error('géométrie inconnue ' + k);
    }
    geoCache.set(key, g);
    return g;
  }
  const matCache = new Map();
  function mat(color, o) {
    o = o || {};
    const op = o.o === undefined ? 1 : o.o;
    const key = [color, o.e ? 1 : 0, op, o.basic ? 1 : 0, o.smooth ? 1 : 0].join('|');
    let m = matCache.get(key);
    if (m) return m;
    if (o.basic || o.e) {
      m = new T.MeshBasicMaterial({ color, transparent: op < 1, opacity: op, depthWrite: op >= 1 });
    } else {
      m = lit({ color, flat: !o.smooth, transparent: op < 1, opacity: op });
    }
    matCache.set(key, m);
    return m;
  }
  function clearMatCache() {
    for (const m of matCache.values()) m.dispose();
    matCache.clear();
  }
  function mesh(def, color, o) { return new T.Mesh(geo(def), mat(color, o)); }

  let OUTLINE_MAT = null;
  // Contour noir (style cartoon) : une copie agrandie, retournée, en noir.
  function outline(obj, k) {
    if (STYLE !== 'cartoon') return obj;
    const list = [];
    obj.traverse((o) => {
      if (o.isMesh && !o.isInstancedMesh && !o.userData.noOutline && !o.material.transparent && !o.material.isMeshBasicMaterial) list.push(o);
    });
    for (const m of list) {
      const ol = new T.Mesh(m.geometry, OUTLINE_MAT);
      ol.scale.setScalar(k || 1.08);
      ol.userData.noOutline = true;
      m.add(ol);
    }
    return obj;
  }
  function shadows(obj, cast, recv) {
    if (!SHADOWS) return obj;
    obj.traverse((o) => {
      if (!o.isMesh || o.userData.noOutline) return;
      if (o.material && (o.material.transparent || o.material.isMeshBasicMaterial)) return;
      if (cast) o.castShadow = true;
      if (recv) o.receiveShadow = true;
    });
    return obj;
  }

  function canvasTex(w, h, draw, repeat) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }

  const TEX = {};
  function makeTextures() {
    TEX.ripple = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = 'rgb(205,205,205)';
      g.fillRect(0, 0, w, h);
      const blob = (x, y, rw, rh, col) => {
        g.fillStyle = col;
        for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
          g.beginPath();
          g.ellipse(x + ox, y + oy, rw, rh, 0, 0, TAU);
          g.fill();
        }
      };
      for (let i = 0; i < 70; i++) blob(Math.random() * w, Math.random() * h, 8 + Math.random() * 30, 3 + Math.random() * 6, 'rgba(160,160,160,0.35)');
      for (let i = 0; i < 55; i++) blob(Math.random() * w, Math.random() * h, 4 + Math.random() * 16, 1 + Math.random() * 2, 'rgba(255,255,255,0.85)');
    }, true);
    // Tourbillon vu de dessus : centre sombre, bras en spirale, bords transparents
    TEX.vortex = canvasTex(256, 256, (g, w) => {
      const c = w / 2;
      const grad = g.createRadialGradient(c, c, 4, c, c, c);
      grad.addColorStop(0, 'rgba(5,20,45,0.95)');
      grad.addColorStop(0.35, 'rgba(15,45,90,0.6)');
      grad.addColorStop(1, 'rgba(15,45,90,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, w);
      for (let arm = 0; arm < 4; arm++) {
        for (let t = 0.04; t < 1; t += 0.006) {
          const a = arm * (TAU / 4) + t * 7.5;
          const rr = t * c * 0.95;
          g.fillStyle = 'rgba(255,255,255,' + (0.75 * (1 - t) * Math.min(1, t * 6)).toFixed(3) + ')';
          g.beginPath();
          g.arc(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 2 + t * 7, 0, TAU);
          g.fill();
        }
      }
    }, false);
    // Bandes rouges et blanches de danger le long des berges à piques
    TEX.hazard = canvasTex(64, 16, (g, w, h) => {
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e8262b';
      for (let x = -16; x < w + 16; x += 32) {
        g.beginPath();
        g.moveTo(x, h); g.lineTo(x + 16, 0); g.lineTo(x + 32, 0); g.lineTo(x + 16, h);
        g.closePath();
        g.fill();
      }
    }, true);
    TEX.checker = canvasTex(128, 32, (g, w, h) => {
      const s = 16;
      for (let x = 0; x < w; x += s) for (let y = 0; y < h; y += s) {
        g.fillStyle = ((x + y) / s) % 2 === 0 ? '#ffffff' : '#222222';
        g.fillRect(x, y, s, s);
      }
    }, true);
    const tg = new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]);
    TEX.toon = new T.DataTexture(tg, 3, 1, T.RGBAFormat);
    TEX.toon.minFilter = TEX.toon.magFilter = T.NearestFilter;
    TEX.toon.needsUpdate = true;
  }

  // ---------- Eau (shader) ----------
  const WATER_VS = [
    'attribute float edge;',
    'attribute float danger;',
    'uniform float time;',
    'varying vec2 vUv;',
    'varying float vEdge;',
    'varying float vDanger;',
    'varying vec3 vWorld;',
    'varying vec3 vN;',
    '#include <fog_pars_vertex>',
    'void main() {',
    '  vec3 p = position;',
    '  float k = smoothstep(0.0, 30.0, edge);',
    '  float a1 = p.x * 0.045 + time * 1.6;',
    '  float a2 = p.z * 0.06 - time * 2.1;',
    '  float a3 = (p.x + p.z) * 0.03 + time;',
    '  p.y += (sin(a1) * 0.9 + sin(a2) * 0.8 + sin(a3) * 0.6) * k;',
    '  float dx = (cos(a1) * 0.0405 + cos(a3) * 0.018) * k;',
    '  float dz = (cos(a2) * 0.048 + cos(a3) * 0.018) * k;',
    '  vN = normalize(vec3(-dx, 1.0, -dz));',
    '  vUv = uv;',
    '  vEdge = edge;',
    '  vDanger = danger;',
    '  vec4 wp = modelMatrix * vec4(p, 1.0);',
    '  vWorld = wp.xyz;',
    '  vec4 mvPosition = viewMatrix * wp;',
    '  gl_Position = projectionMatrix * mvPosition;',
    '  #include <fog_vertex>',
    '}',
  ].join('\n');
  const WATER_FS = [
    'uniform sampler2D map;',
    'uniform vec3 shallow;',
    'uniform vec3 deep;',
    'uniform vec3 foam;',
    'uniform float opacity;',
    'uniform float time;',
    'uniform float toon;',
    'uniform float facet;',
    'uniform vec2 flow;',
    'uniform vec3 sunDir;',
    'varying vec2 vUv;',
    'varying float vEdge;',
    'varying float vDanger;',
    'varying vec3 vWorld;',
    'varying vec3 vN;',
    '#include <fog_pars_fragment>',
    'void main() {',
    '  vec2 uv1 = vUv - flow * time;',
    '  vec2 uv2 = vUv * 1.7 + vec2(0.13, 0.37) - flow * time * 1.3 + vec2(time * 0.012, 0.0);',
    '  float r1 = texture2D(map, uv1).r;',
    '  float r2 = texture2D(map, uv2).r;',
    '  float rip = (r1 + r2) * 0.5;',
    '  vec3 col = mix(shallow, deep, smoothstep(0.0, 110.0, vEdge));',
    '  col *= 0.86 + rip * 0.28;',
    '  vec3 N = normalize(vN);',
    '  if (facet > 0.5) N = normalize(cross(dFdx(vWorld), dFdy(vWorld)));',
    '  if (N.y < 0.0) N = -N;',
    '  vec3 V = normalize(cameraPosition - vWorld);',
    '  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);',
    '  col = mix(col, vec3(0.88, 0.95, 1.0), fres * 0.4);',
    '  vec3 H = normalize(normalize(sunDir) + V);',
    '  col += pow(max(dot(N, H), 0.0), 90.0) * 0.45;',
    '  col += smoothstep(0.95, 1.0, r2) * 0.35;',
    '  float fn = texture2D(map, vUv * 2.3 + vec2(time * 0.03, -time * 0.05)).r;',
    '  float dw = vDanger * 10.0;',
    '  float foamLine = 1.0 - smoothstep(3.0 + fn * 9.0 + dw, 9.0 + fn * 14.0 + dw * 1.6, vEdge);',
    '  if (toon > 0.5) {',
    '    col = floor(col * 6.0 + 0.5) / 6.0;',
    '    foamLine = step(0.45, foamLine);',
    '  }',
    '  // écume rouge qui clignote doucement le long des berges dangereuses',
    '  vec3 fcol = mix(foam, vec3(1.0, 0.22, 0.18), vDanger * (0.75 + 0.25 * sin(time * 5.0)));',
    '  col = mix(col, fcol, foamLine * 0.85);',
    '  gl_FragColor = vec4(col, mix(opacity, 1.0, foamLine * 0.7));',
    '  #include <fog_fragment>',
    '}',
  ].join('\n');

  function waterMaterial(th, L) {
    const u = T.UniformsUtils.merge([T.UniformsLib.fog, {
      map: { value: null },
      shallow: { value: new T.Color() },
      deep: { value: new T.Color() },
      foam: { value: new T.Color('#ffffff') },
      opacity: { value: th.waterOpacity },
      time: { value: 0 },
      toon: { value: STYLE === 'cartoon' ? 1 : 0 },
      facet: { value: STYLE === 'lowpoly' ? 1 : 0 },
      flow: { value: new T.Vector2(L.baseCurrent.x / 160, L.baseCurrent.y / 160) },
      sunDir: { value: new T.Vector3(-0.4, 1, 0.35) },
    }]);
    u.map.value = TEX.ripple;
    u.shallow.value.copy(brighten(th.water, 1.35));
    u.deep.value.copy(brighten(th.water, 0.95));
    return new T.ShaderMaterial({
      uniforms: u, vertexShader: WATER_VS, fragmentShader: WATER_FS,
      transparent: true, depthWrite: false, fog: true, extensions: { derivatives: true },
    });
  }

  // ---------- Ciel en dégradé ----------
  function skyDome() {
    const m = new T.ShaderMaterial({
      uniforms: { top: { value: new T.Color() }, horizon: { value: new T.Color() }, bottom: { value: new T.Color() } },
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; varying vec3 vP;' +
        'void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(horizon, top, pow(smoothstep(0.0, 0.5, h), 0.7)) : mix(horizon, bottom, smoothstep(0.0, -0.25, h));' +
        ' gl_FragColor = vec4(c, 1.0); }',
      side: T.BackSide, depthWrite: false, fog: false,
    });
    const s = new T.Mesh(new T.SphereGeometry(5000, 32, 16), m);
    s.renderOrder = -10;
    s.frustumCulled = false;
    return s;
  }

  // ---------- Particules ----------
  function pointsMaterial() {
    return new T.ShaderMaterial({
      uniforms: { scale: { value: 600 } },
      vertexShader: [
        'attribute float size;',
        'attribute vec4 pcolor;',
        'varying vec4 vC;',
        'uniform float scale;',
        'void main() {',
        '  vC = pcolor;',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  gl_PointSize = size * scale / -mv.z;',
        '  gl_Position = projectionMatrix * mv;',
        '}',
      ].join('\n'),
      fragmentShader: [
        'varying vec4 vC;',
        'void main() {',
        '  vec2 c = gl_PointCoord - 0.5;',
        '  float d = length(c);',
        '  if (d > 0.5) discard;',
        '  gl_FragColor = vec4(vC.rgb, vC.a * smoothstep(0.5, 0.2, d));',
        '}',
      ].join('\n'),
      transparent: true,
      depthWrite: false,
    });
  }

  class PSystem {
    constructor(scene, cap) {
      this.cap = cap;
      this.list = [];
      this.pos = new Float32Array(cap * 3);
      this.col = new Float32Array(cap * 4);
      this.size = new Float32Array(cap);
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(this.pos, 3));
      g.setAttribute('pcolor', new T.BufferAttribute(this.col, 4));
      g.setAttribute('size', new T.BufferAttribute(this.size, 1));
      this.geo = g;
      this.mat = pointsMaterial();
      this.points = new T.Points(g, this.mat);
      this.points.frustumCulled = false;
      this.points.renderOrder = 5;
      scene.add(this.points);
    }
    add(x, y, z, vx, vy, vz, o) {
      if (this.list.length >= this.cap) this.list.shift();
      const c = new T.Color(o.color || '#ffffff');
      this.list.push({
        x, y, z, vx, vy, vz,
        life: o.life || 0.5, max: o.life || 0.5, size: o.size || 5,
        r: c.r, g: c.g, b: c.b, a: o.a === undefined ? 1 : o.a,
        grav: o.grav || 0, drag: o.drag === undefined ? 2.5 : o.drag, rainbow: !!o.rainbow,
      });
    }
    update(dt, now) {
      const L = this.list;
      let n = 0;
      for (let i = 0; i < L.length; i++) {
        const p = L[i];
        p.life -= dt;
        if (p.life <= 0) continue;
        const f = Math.exp(-p.drag * dt);
        p.vx *= f; p.vz *= f;
        if (p.grav) p.vy -= p.grav * dt; else p.vy *= f;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        L[n++] = p;
      }
      L.length = n;
      this.write(L, now);
    }
    write(L, now) {
      const tmp = this._c || (this._c = new T.Color());
      const n = Math.min(L.length, this.cap);
      for (let i = 0; i < n; i++) {
        const p = L[i];
        this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
        let r = p.r, g = p.g, b = p.b;
        if (p.rainbow) { tmp.setHSL(((now * 1.2 + p.x * 0.003 + p.z * 0.003) % 1 + 1) % 1, 0.9, 0.62); r = tmp.r; g = tmp.g; b = tmp.b; }
        this.col[i * 4] = r; this.col[i * 4 + 1] = g; this.col[i * 4 + 2] = b;
        this.col[i * 4 + 3] = p.a * Math.min(1, (p.life / p.max) * 1.6);
        this.size[i] = p.size;
      }
      this.geo.setDrawRange(0, n);
      this.geo.attributes.position.needsUpdate = true;
      this.geo.attributes.pcolor.needsUpdate = true;
      this.geo.attributes.size.needsUpdate = true;
    }
  }

  const AMBIENT = {
    ice: { color: '#ffffff', rate: 40, vy: -40, size: 4, life: 4, spread: 700 },
    volcano: { color: '#ff8a3a', rate: 18, vy: 30, size: 4, life: 3, spread: 600 },
    mushroom: { color: '#c8a8ff', rate: 14, vy: 8, size: 5, life: 4, spread: 600 },
    cave: { color: '#a8f3ff', rate: 8, vy: 4, size: 3, life: 4, spread: 500 },
    swamp: { color: '#e8ff8a', rate: 6, vy: 6, size: 4, life: 3, spread: 600 },
    desert: { color: '#f0d8a0', rate: 12, vy: 0, size: 3, life: 2.5, spread: 600 },
    sunset: { color: '#ffc0dc', rate: 26, vy: -30, size: 4, life: 4, spread: 700 },
    quartier: { color: '#fffaf0', rate: 10, vy: -12, size: 4, life: 4, spread: 650 },
  };

  // ---------- Terrain ----------
  const OFFS = [0, 10, 30, 70, 150, 300, 550, 900];
  const PROF = [-10, 3, 10, 18, 28, 40, 55, 75];
  const PROF_LAVA = [-10, 0, 1, 14, 26, 40, 55, 75];

  function terrainH(th, off, y, side) {
    const prof = th.bank === 'lava' ? PROF_LAVA : PROF;
    let base = prof[prof.length - 1];
    for (let j = 0; j < OFFS.length - 1; j++) {
      if (off <= OFFS[j + 1]) {
        const t = (off - OFFS[j]) / (OFFS[j + 1] - OFFS[j]);
        base = lerp(prof[j], prof[j + 1], clamp(t, 0, 1));
        break;
      }
    }
    if (off > 30) base = lerp(prof[2], base, th.hills);
    const n = (Math.sin(y * 0.011 + side * 1.7 + off * 0.004) * 0.5 + Math.sin(y * 0.027 + off * 0.01) * 0.5);
    return base + n * 12 * th.hills * clamp((off - 30) / 500, 0, 1);
  }

  function brighten(hex, k) {
    const c = new T.Color(hex);
    c.r = Math.min(1, c.r * k); c.g = Math.min(1, c.g * k); c.b = Math.min(1, c.b * k);
    return c;
  }

  // ---------- Brutus (le chien), ventilo ----------
  // Brutus a ses propres matériaux pour pouvoir changer de pelage (garde-robe).
  // Mêmes points d'accroche que l'ancienne grenouille : inner, eyes, smile, cheek, hatSlot.
  function buildFrog() {
    const g = new T.Group();
    const mats = {
      body: lit({ color: '#f6b40e', flat: false }),
      dark: lit({ color: '#8b4a1f', flat: false }),
      pale: lit({ color: '#ffe08a', flat: false }),
    };
    const part = (def, m) => new T.Mesh(geo(def), m);
    // tout le corps est dans « inner » pour pouvoir l'écraser / l'étirer (souffle, saut)
    const inner = new T.Group();
    g.add(inner);
    const body = part(['sphere', 9.5, 18, 14], mats.body);
    body.scale.set(1.15, 0.95, 1);
    body.position.set(-2, 8.5, 0);
    inner.add(body);
    const belly = part(['sphere', 7, 14, 10], mats.pale);
    belly.scale.set(0.8, 0.95, 0.95);
    belly.position.set(3.2, 7.5, 0);
    inner.add(belly);
    const head = part(['sphere', 8.6, 18, 14], mats.body);
    head.position.set(4.5, 19, 0);
    inner.add(head);
    const muzzle = part(['sphere', 5, 14, 10], mats.pale);
    muzzle.scale.set(1.15, 0.8, 1);
    muzzle.position.set(11.5, 16.5, 0);
    inner.add(muzzle);
    const nose = part(['sphere', 2.1, 10, 8], mats.dark);
    nose.scale.set(1, 0.8, 1.2);
    nose.position.set(16.6, 18, 0);
    inner.add(nose);
    const eyes = [];
    for (const s of [-1, 1]) {
      // globe de l'œil, pupille et reflet : un groupe qu'on écrase pour cligner
      const eye = new T.Group();
      eye.position.set(10.4, 22.6, s * 3.6);
      const white = mesh(['sphere', 3.2, 14, 10], '#ffffff', { smooth: true });
      const pupil = mesh(['sphere', 1.7, 10, 8], '#14181f', { smooth: true });
      pupil.position.set(2.2, 0.2, -s * 0.2);
      pupil.userData.noOutline = true;
      const shine = mesh(['sphere', 0.7, 8, 6], '#ffffff', { e: true });
      shine.position.set(3.5, 1.1, -s * 0.6);
      eye.add(white, pupil, shine);
      inner.add(eye);
      eyes.push(eye);
      // sourcil froncé : Brutus a toujours l'air décidé
      const brow = mesh(['box', 1.4, 1.3, 4.6], '#5a2e12');
      brow.position.set(11.4, 26, s * 3.6);
      brow.rotation.x = s * 0.35;
      brow.userData.noOutline = true;
      inner.add(brow);
      // grandes oreilles tombantes brunes
      const ear = part(['sphere', 4.2, 12, 8], mats.dark);
      ear.scale.set(0.75, 1.55, 0.45);
      ear.position.set(2, 20.5, s * 8.6);
      ear.rotation.set(s * 0.45, 0, -0.35);
      inner.add(ear);
      const leg = part(['sphere', 4, 10, 8], mats.body);
      leg.scale.set(1.3, 0.75, 0.9);
      leg.position.set(-6, 3, s * 6.5);
      const paw = part(['sphere', 2.8, 10, 8], mats.pale);
      paw.scale.set(1.4, 0.7, 1.1);
      paw.position.set(6.5, 1.6, s * 4.6);
      inner.add(leg, paw);
    }
    // collier rouge à pics, avec sa médaille dorée
    const collar = mesh(['torus', 6.6, 1.5, 8, 22], '#d7263d', { smooth: true });
    collar.rotation.x = PI / 2;
    collar.position.set(4, 12.6, 0);
    inner.add(collar);
    for (let i = 0; i < 7; i++) {
      const a = -PI / 2 + (i / 6) * PI;
      const spike = mesh(['cone', 1, 2.8, 5], '#e8eef4');
      const dir = new T.Vector3(Math.cos(a), 0, Math.sin(a));
      spike.position.set(4 + Math.cos(a) * 7.8, 12.6, Math.sin(a) * 7.8);
      spike.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
      spike.userData.noOutline = true;
      inner.add(spike);
    }
    const tag = mesh(['sphere', 1.6, 8, 6], '#ffd23a', { e: true });
    tag.position.set(11.4, 10.8, 0);
    inner.add(tag);
    // queue dressée
    const tail = part(['cyl', 0.9, 1.8, 10, 6], mats.body);
    tail.position.set(-12, 13, 0);
    tail.rotation.z = 0.7;
    inner.add(tail);
    g.userData.tail = tail;
    // bouche ouverte et langue
    if (!geoCache.has('smile')) geoCache.set('smile', new T.TorusGeometry(4.2, 0.8, 6, 14, PI).rotateZ(PI));
    const smile = new T.Mesh(geoCache.get('smile'), mat('#14181f', { basic: true }));
    smile.scale.set(0.8, 0.6, 1);
    smile.rotation.set(0, PI / 2, 0);
    smile.position.set(15.2, 14.6, 0);
    smile.userData.noOutline = true;
    inner.add(smile);
    const tongue = mesh(['sphere', 1.9, 10, 8], '#f07ca6', { smooth: true });
    tongue.scale.set(0.8, 1.3, 1);
    tongue.position.set(15.4, 12.3, 0.8);
    tongue.userData.noOutline = true;
    inner.add(tongue);
    // joues gonflées quand il souffle
    const cheek = part(['sphere', 5.6, 12, 8], mats.pale);
    cheek.position.set(13.5, 15, 0);
    cheek.scale.setScalar(0.01);
    cheek.userData.noOutline = true;
    inner.add(cheek);
    g.userData.cheek = cheek;
    g.userData.inner = inner;
    g.userData.eyes = eyes;
    g.userData.smile = smile;
    g.userData.mats = mats;
    outline(inner, 1.09);
    // emplacement du chapeau, sur le haut de la tête, entre les oreilles
    const hatSlot = new T.Group();
    hatSlot.position.set(3, 26.5, 0);
    inner.add(hatSlot);
    g.userData.hatSlot = hatSlot;
    g.scale.setScalar(1.18);
    return g;
  }

  // Chapeaux de la garde-robe (repère local : +x = devant la grenouille)
  function buildHat(id) {
    const g = new T.Group();
    const cyl = (rt, rb, h, color, y, o) => {
      const m = mesh(['cyl', rt, rb, h, 18], color, Object.assign({ smooth: true }, o || {}));
      m.position.y = y;
      g.add(m);
      return m;
    };
    switch (id) {
      case 'cap': {
        const dome = mesh(['sphere', 8, 16, 10, 1], '#e8262b', { smooth: true });
        dome.scale.set(1, 0.75, 1);
        const visor = mesh(['box', 9, 1.2, 11], '#e8262b');
        visor.position.set(7, 0.6, 0);
        g.add(dome, visor);
        break;
      }
      case 'bucket':
        cyl(12, 12, 1.2, '#b8a878', 0.6);
        cyl(7.5, 8.5, 6, '#c9b98a', 3.5);
        break;
      case 'straw':
        cyl(15, 15, 1.2, '#e8c66a', 0.6);
        cyl(7.5, 8, 6, '#e8c66a', 3.6);
        cyl(8.15, 8.15, 1.8, '#e8262b', 1.8).userData.noOutline = true;
        break;
      case 'tophat':
        cyl(11, 11, 1.2, '#1d1d22', 0.6);
        cyl(7, 7, 15, '#1d1d22', 8);
        cyl(7.15, 7.15, 2.6, '#e8262b', 2.4).userData.noOutline = true;
        break;
      case 'cowboy': {
        const brim = cyl(16, 16, 1.2, '#a0632b', 0.6);
        brim.scale.z = 0.8;
        cyl(6, 8, 10, '#a0632b', 5.5);
        cyl(8.1, 8.2, 2, '#3a2412', 1.8).userData.noOutline = true;
        break;
      }
      case 'crown': {
        cyl(7, 7, 6, '#ffd23a', 3);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          const spike = mesh(['cone', 2, 6, 5], '#ffd23a');
          spike.position.set(Math.cos(a) * 6, 9, Math.sin(a) * 6);
          spike.userData.noOutline = true;
          g.add(spike);
        }
        const gem = mesh(['sphere', 1.8, 8, 6], '#e8262b', { e: true });
        gem.position.set(7, 3, 0);
        g.add(gem);
        break;
      }
      case 'lotus': {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          const p = mesh(['sphere', 4, 10, 6], i % 2 ? '#ffc94a' : '#ffe07a', { e: true });
          p.scale.set(1.6, 0.45, 0.8);
          p.position.set(Math.cos(a) * 5, 1 + (i % 2) * 1.5, Math.sin(a) * 5);
          p.rotation.y = -a;
          p.rotation.z = 0.5;
          g.add(p);
        }
        const c = mesh(['sphere', 2.6, 10, 8], '#fff3c2', { e: true });
        c.position.y = 2.5;
        g.add(c);
        break;
      }
      default:
    }
    return outline(g, 1.1);
  }

  function buildFan(scale) {
    const g = new T.Group();
    const base = mesh(['box', 10, 8, 12], '#5a6570');
    base.position.set(0, 4, 0);
    const ring = mesh(['torus', 8, 1.2, 6, 18], '#d7dde3');
    ring.rotation.y = PI / 2;
    ring.position.set(3, 15, 0);
    ring.userData.noOutline = true;
    const blades = new T.Group();
    blades.position.set(3, 15, 0);
    for (let i = 0; i < 3; i++) {
      const b = mesh(['box', 1, 13, 3.5], '#e6f4ff');
      b.userData.noOutline = true;
      const holder = new T.Group();
      holder.rotation.x = (i / 3) * TAU;
      b.position.set(0, 4, 0);
      holder.add(b);
      blades.add(holder);
    }
    const hub = mesh(['sphere', 2.2, 8, 6], '#333333');
    hub.position.set(4, 15, 0);
    g.add(base, ring, blades, hub);
    g.userData.blades = blades;
    if (scale) g.scale.setScalar(scale);
    return outline(g, 1.1);
  }

  // ---------- Rendu ----------
  class Renderer {
    constructor(canvas, style) {
      STYLE = style || 'lowpoly';
      this.mobile = CX.Input && CX.Input.isTouch;
      this.gl = new T.WebGLRenderer({ canvas, antialias: true });
      this.gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobile ? 1.5 : 2));
      this.gl.shadowMap.type = T.PCFSoftShadowMap;
      this.scene = new T.Scene();
      this.camera = new T.PerspectiveCamera(50, 1, 5, 6000);
      this.hemi = new T.HemisphereLight(0xffffff, 0x445533, 0.8);
      this.sun = new T.DirectionalLight(0xffffff, 0.8);
      this.sun.shadow.mapSize.set(2048, 2048);
      const sc = this.sun.shadow.camera;
      sc.left = -700; sc.right = 700; sc.top = 700; sc.bottom = -700; sc.near = 10; sc.far = 3000;
      this.sun.shadow.bias = -0.0006;
      this.sun.shadow.normalBias = 1.5;
      this.raftLight = new T.PointLight(0xffd8a0, 0, 560, 1);
      this.scene.add(this.hemi, this.sun, this.sun.target, this.raftLight);
      makeTextures();
      OUTLINE_MAT = new T.MeshBasicMaterial({ color: '#1d2633', side: T.BackSide });
      this.sky = skyDome();
      this.scene.add(this.sky);
      this.parts = new PSystem(this.scene, 2000);
      this.foam = new PSystem(this.scene, 240);
      this.foamList = [];
      this.ripples = [];
      const rg = new T.RingGeometry(0.86, 1, 40).rotateX(-PI / 2);
      for (let i = 0; i < 10; i++) {
        const m = new T.Mesh(rg, new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
        m.visible = false;
        m.renderOrder = 2;
        this.scene.add(m);
        this.ripples.push({ m, t: 0, r0: 30, k: 1 });
      }
      // Flèche posée sur l'eau : direction dans laquelle le souffle pousse la bouée (aide du niveau 1)
      {
        const sh = new T.Shape();
        sh.moveTo(0, -9); sh.lineTo(22, -9); sh.lineTo(22, -20); sh.lineTo(46, 0);
        sh.lineTo(22, 20); sh.lineTo(22, 9); sh.lineTo(0, 9); sh.closePath();
        const g = new T.ShapeGeometry(sh).rotateX(-PI / 2); // face vers le haut
        this.aimArrow = new T.Group();
        this.aimFill = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false });
        this.aimEdge = new T.MeshBasicMaterial({ color: '#1d2633', transparent: true, opacity: 0.6, depthWrite: false });
        const edge = new T.Mesh(g, this.aimEdge);
        edge.scale.set(1.14, 1, 1.3);
        edge.position.x = -3;
        const fill = new T.Mesh(g, this.aimFill);
        fill.position.y = 0.3;
        this.aimArrow.add(edge, fill);
        edge.renderOrder = 3; // contour d'abord, remplissage blanc par-dessus
        fill.renderOrder = 4;
        this.aimArrow.visible = false;
        this.scene.add(this.aimArrow);
      }
      this.camPos = new T.Vector3();
      this.camLook = new T.Vector3();
      this.shake = 0;
      this.flash = 0;
      this.levelGroup = null;
      this.own = [];
      this.applyStyle();
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    get style() { return STYLE; }

    applyStyle() {
      SHADOWS = STYLE !== 'lowpoly' && !this.mobile;
      this.gl.shadowMap.enabled = SHADOWS;
      this.sun.castShadow = SHADOWS;
      clearMatCache();
      if (this.raft) {
        this.scene.remove(this.raft, this.shadow);
      }
      this.buildRaft();
    }

    setStyle(style) {
      if (style === STYLE) return;
      STYLE = style;
      this.applyStyle();
      if (this.L) this.loadLevel(this.L);
    }

    resize() {
      const w = window.innerWidth, h = window.innerHeight;
      this.gl.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.updatePointScale();
      this.snap = true;
    }

    // Taille des particules à l'écran : dépend de la hauteur de l'image et de l'angle de vue
    updatePointScale() {
      const h = window.innerHeight;
      const s = (h * this.gl.getPixelRatio()) / (2 * Math.tan(T.MathUtils.degToRad(this.camera.fov / 2)));
      this.parts.mat.uniforms.scale.value = s;
      this.foam.mat.uniforms.scale.value = s;
    }

    keep(x) { this.own.push(x); return x; }

    buildRaft() {
      const R = CFG.R;
      this.tube = R * 0.3;
      this.rimR = R - this.tube;
      this.raft = new T.Group();
      this.scene.add(this.raft);
      this.raftSpin = new T.Group();
      this.raft.add(this.raftSpin);
      this.raftBaseMat = lit({ color: '#ff7b2e', flat: false });
      this.raftArcMats = [];
      const torus = new T.Mesh(new T.TorusGeometry(this.rimR, this.tube, 14, 40), this.raftBaseMat);
      torus.rotation.x = -PI / 2;
      torus.position.y = 4;
      this.raftSpin.add(torus);
      for (let i = 0; i < 4; i++) {
        const am = lit({ color: '#ffffff', flat: false });
        this.raftArcMats.push(am);
        const arc = new T.Mesh(new T.TorusGeometry(this.rimR, this.tube * 1.05, 14, 8, 0.5), am);
        arc.rotation.x = -PI / 2;
        arc.rotation.z = (i * PI) / 2;
        arc.position.y = 4;
        arc.userData.noOutline = true;
        this.raftSpin.add(arc);
      }
      outline(this.raftSpin, 1.06);
      this.frog = buildFrog();
      this.raft.add(this.frog);
      this.fan = buildFan();
      this.raft.add(this.fan);
      this.fanGlowMat = new T.MeshBasicMaterial({ color: '#9fd8ff', transparent: true, opacity: 0.45, depthWrite: false });
      this.fanGlow = new T.Mesh(geo(['sphere', 11, 12, 8]), this.fanGlowMat);
      this.fanGlow.position.set(4, 15, 0);
      this.fan.add(this.fanGlow);
      this.shieldMesh = new T.Mesh(new T.SphereGeometry(R + 14, 24, 16),
        new T.MeshLambertMaterial({ color: '#7fe0ff', transparent: true, opacity: 0.28, depthWrite: false }));
      this.shieldMesh.position.y = 10;
      this.raft.add(this.shieldMesh);
      shadows(this.raft, true, false);
      this.shadow = new T.Mesh(geo(['circle', R, 24]), new T.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false }));
      this.shadow.rotation.x = -PI / 2;
      this.scene.add(this.shadow);
      if (this.cos) this.applyCosmetics(this.cos);
    }

    // Applique la bouée, le chapeau et la couleur de grenouille choisis.
    applyCosmetics(c) {
      this.cos = Object.assign({}, CX.DEFAULT_COSMETICS, c || {});
      const R = CX.cosmetic('raft', this.cos.raft);
      const F = CX.cosmetic('frog', this.cos.frog);
      this.raftBaseMat.color.set(R.base);
      this.raftArcMats.forEach((m, i) => m.color.set(Array.isArray(R.stripe) ? R.stripe[i % R.stripe.length] : R.stripe));
      const fm = this.frog.userData.mats;
      fm.body.color.set(F.body);
      fm.dark.color.set(F.dark);
      fm.pale.color.set(F.pale);
      const slot = this.frog.userData.hatSlot;
      while (slot.children.length) slot.remove(slot.children[0]);
      if (this.cos.hat !== 'none') slot.add(shadows(buildHat(this.cos.hat), true, false));
    }

    unload() {
      if (this.levelGroup) {
        this.levelGroup.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
        this.scene.remove(this.levelGroup);
      }
      for (const x of this.own) if (x && x.dispose) x.dispose();
      this.own = [];
      this.levelGroup = null;
      this.lavaMat = null;
    }

    loadLevel(L) {
      this.unload();
      this.L = L;
      const th = (this.th = CX.THEMES[L.theme]);
      this.G = this.levelGroup = new T.Group();
      this.scene.add(this.G);
      this.scene.background = new T.Color(th.fog[0]);
      this.scene.fog = new T.Fog(th.fog[0], th.fog[1], th.fog[2]);
      const su = this.sky.material.uniforms;
      su.top.value.set(th.sky);
      su.horizon.value.set(th.fog[0]);
      su.bottom.value.set(th.fog[0]).multiplyScalar(0.8);
      this.hemi.color.set(th.hemi[0]);
      this.hemi.groundColor.set(th.hemi[1]);
      this.hemiBase = th.hemi[2];
      this.hemi.intensity = th.hemi[2];
      this.sun.color.set(th.sun[0]);
      this.sun.intensity = th.sun[1];
      this.raftLight.intensity = th.raftLight;
      // le décor continue derrière la ligne de départ (la caméra voit en arrière en portrait)
      this.yTop = L.river[0].y + 700;
      this.yBot = L.river[L.river.length - 1].y;
      this.ambient = AMBIENT[L.theme] || null;

      this.buildWater();
      if (th.bank === 'void') this.buildVoid(); else this.buildBanks();
      if (th.bank === 'lava') this.buildLava();
      this.buildSpikes();
      this.buildDecor();
      this.buildObstacles();
      this.buildItems();
      this.buildMarkers();
      this.buildFlow();
      this.parts.list.length = 0;
      this.foamList = [];
    }

    // --- Eau ---
    buildWater() {
      const L = this.L, th = this.th;
      const step = 20, cols = 16;
      const rows = Math.ceil((this.yTop - this.yBot) / step) + 1;
      const mk = (pad, dh, extra) => {
        const pos = [], uv = [], edge = [], danger = [], idx = [];
        for (let r = 0; r < rows; r++) {
          const y = this.yTop - r * step;
          const rv = CX.riverAt(L, y);
          const h = CX.waterH(L, y) + dh;
          const left = rv.cx - rv.w / 2;
          const dl = CX.spikyAt(L, y, 'left') ? 1 : 0, dr = CX.spikyAt(L, y, 'right') ? 1 : 0;
          for (let c = 0; c <= cols; c++) {
            const x = left - pad + (c / cols) * (rv.w + pad * 2);
            pos.push(x, h, y);
            if (extra) {
              uv.push(x / 160, y / 160);
              edge.push(Math.max(0, Math.min(x - left, left + rv.w - x)));
              danger.push(c * 2 < cols ? dl : c * 2 > cols ? dr : 0);
            }
          }
        }
        for (let r = 0; r < rows - 1; r++) {
          for (let c = 0; c < cols; c++) {
            const a = r * (cols + 1) + c, b = a + 1, cc = a + cols + 1, d = cc + 1;
            idx.push(a, b, cc, b, d, cc);
          }
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        if (extra) {
          g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
          g.setAttribute('edge', new T.Float32BufferAttribute(edge, 1));
          g.setAttribute('danger', new T.Float32BufferAttribute(danger, 1));
        }
        g.setIndex(idx);
        g.computeVertexNormals();
        return this.keep(g);
      };
      this.waterMat = this.keep(waterMaterial(th, L));
      const water = new T.Mesh(mk(6, 0, true), this.waterMat);
      water.renderOrder = -1; // dessinée avant les autres objets transparents (tourbillons, algues…)
      this.G.add(water);
      if (th.bank !== 'void') {
        const bed = new T.Mesh(mk(40, -26, false), this.keep(lit({ color: th.bed })));
        this.G.add(bed);
      }
    }

    // --- Berges ---
    buildBanks() {
      const L = this.L, th = this.th;
      const step = 25;
      const rows = Math.ceil((this.yTop - this.yBot) / step) + 1;
      const shore = new T.Color(th.shore), ground = new T.Color(th.ground), ground2 = new T.Color(th.ground2), high = new T.Color(th.high);
      const tmp = new T.Color();
      const m = this.keep(lit({ vertexColors: true }));
      for (const side of [-1, 1]) {
        const pos = [], col = [], idx = [];
        const n = OFFS.length;
        for (let r = 0; r < rows; r++) {
          const y = this.yTop - r * step;
          const rv = CX.riverAt(L, y);
          const wh = CX.waterH(L, y);
          const edge = rv.cx + (side * rv.w) / 2;
          for (let j = 0; j < n; j++) {
            const off = OFFS[j];
            pos.push(edge + side * off, wh + terrainH(th, off, y, side), y);
            if (j <= 1) tmp.copy(shore);
            else if (j === 2) tmp.copy(shore).lerp(ground, 0.6);
            else if (j >= 6) tmp.copy(ground2).lerp(high, 0.7);
            else tmp.copy(hash(y * 0.05 + j * 3 + side) > 0.5 ? ground : ground2);
            const v = 0.92 + hash(y * 0.13 + j * 7.7 + side * 3) * 0.12;
            col.push(tmp.r * v, tmp.g * v, tmp.b * v);
          }
        }
        for (let r = 0; r < rows - 1; r++) {
          for (let j = 0; j < n - 1; j++) {
            const a = r * n + j, b = a + 1, cc = a + n, d = cc + 1;
            if (side > 0) idx.push(a, b, cc, b, d, cc);
            else idx.push(a, cc, b, b, cc, d);
          }
        }
        const g = this.keep(new T.BufferGeometry());
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        const bank = new T.Mesh(g, m);
        bank.receiveShadow = SHADOWS;
        this.G.add(bank);
      }
    }

    buildLava() {
      const L = this.L;
      const step = 25;
      const rows = Math.ceil((this.yTop - this.yBot) / step) + 1;
      this.lavaMat = this.keep(new T.MeshBasicMaterial({ color: '#ff5a1f' }));
      for (const side of [-1, 1]) {
        const pos = [], idx = [];
        for (let r = 0; r < rows; r++) {
          const y = this.yTop - r * step;
          const rv = CX.riverAt(L, y);
          const wh = CX.waterH(L, y);
          const edge = rv.cx + (side * rv.w) / 2;
          pos.push(edge - side * 4, wh + 1.5, y, edge + side * 60, wh + 1.5, y);
        }
        for (let r = 0; r < rows - 1; r++) {
          const a = r * 2, b = a + 1, cc = a + 2, d = a + 3;
          if (side > 0) idx.push(a, b, cc, b, d, cc); else idx.push(a, cc, b, b, cc, d);
        }
        const g = this.keep(new T.BufferGeometry());
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        this.G.add(new T.Mesh(g, this.lavaMat));
      }
    }

    buildVoid() {
      const L = this.L;
      const step = 25;
      const rows = Math.ceil((this.yTop - this.yBot) / step) + 1;
      const m = this.keep(lit({ color: '#e8f4ff', side: T.DoubleSide }));
      for (const side of [-1, 1]) {
        const pos = [], idx = [];
        for (let r = 0; r < rows; r++) {
          const y = this.yTop - r * step;
          const rv = CX.riverAt(L, y);
          const wh = CX.waterH(L, y);
          const x = rv.cx + (side * (rv.w + 12)) / 2;
          pos.push(x, wh + 2, y, x + side * 8, wh - 18, y, x - side * 10, wh - 60, y);
        }
        for (let r = 0; r < rows - 1; r++) {
          for (let k = 0; k < 2; k++) {
            const a = r * 3 + k, b = a + 1, cc = a + 3, d = cc + 1;
            idx.push(a, b, cc, b, d, cc);
          }
        }
        const g = this.keep(new T.BufferGeometry());
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        this.G.add(new T.Mesh(g, m));
      }
      const len = this.yTop - this.yBot + 4000;
      const floor = new T.Mesh(this.keep(new T.PlaneGeometry(6000, len)), this.keep(lit({ color: '#ffffff' })));
      floor.rotation.x = -PI / 2;
      floor.position.set(0, -420, (this.yTop + this.yBot) / 2);
      this.G.add(floor);
    }

    buildSpikes() {
      const L = this.L, th = this.th;
      if (th.bank === 'lava' || th.bank === 'void') return;
      const zones = L.allBanksDeadly ? [{ y0: this.yTop, y1: this.yBot, side: 'both' }] : L.spikyBanks;
      // Piques bien visibles : plus grandes, couleurs contrastées, bordure rouge et blanche.
      const styles = {
        spikes: { g: ['cone', 7, 38, 6], c: '#eef2f6' },
        thorns: { g: ['cone', 6, 34, 5], c: '#b0302a' },
        bamboo: { g: ['cone', 5, 44, 5], c: '#d8f07a' },
        icicles: { g: ['cone', 7, 40, 5], c: '#e8f8ff' },
        cactus: { g: ['cone', 6, 34, 6], c: '#4fb83a' },
        crystal: { g: ['octa', 10], c: '#d080ff', s: [0.6, 2.8, 0.6], e: true },
      };
      const st = styles[th.spike] || styles.spikes;
      const list = [];
      const curbMat = this.keep(new T.MeshBasicMaterial({ map: TEX.hazard, side: T.DoubleSide }));
      for (const z of zones) {
        for (const side of [-1, 1]) {
          const nm = side < 0 ? 'left' : 'right';
          if (z.side !== 'both' && z.side !== nm) continue;
          const pos = [], uv = [], idx = [];
          let n = 0, dist = 0;
          for (let y = z.y0; y >= z.y1 - 1; y -= 14) {
            const rv = CX.riverAt(L, y);
            const wh = CX.waterH(L, y);
            const edge = rv.cx + (side * rv.w) / 2;
            for (let k = 0; k < 3; k++) {
              const jy = y + k * 5 + (hash(y + k * 3 + side) - 0.5) * 4;
              list.push({ x: edge + side * (k * 9 - 3), y: jy, h: wh + 3 + k * 4, side, s: 1 - k * 0.12 });
            }
            // bordure rayée posée sur la berge, juste au bord de l'eau
            pos.push(edge - side * 2, wh + 2.2, y, edge + side * 16, wh + 6, y);
            uv.push(dist / 40, 0, dist / 40, 1);
            if (n > 0) {
              const a = (n - 1) * 2, b = a + 1, c = a + 2, d = a + 3;
              idx.push(a, b, c, b, d, c);
            }
            n++;
            dist += 14;
          }
          const g = this.keep(new T.BufferGeometry());
          g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
          g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
          g.setIndex(idx);
          this.G.add(new T.Mesh(g, curbMat));
        }
      }
      if (!list.length) return;
      const m = new T.InstancedMesh(geo(st.g), st.e ? mat(st.c, { e: true }) : this.keep(lit({ color: st.c })), list.length);
      const ol = STYLE === 'cartoon' ? new T.InstancedMesh(geo(st.g), OUTLINE_MAT, list.length) : null;
      const d = new T.Object3D();
      list.forEach((p, i) => {
        d.position.set(p.x, p.h, p.y);
        // pointées vers la rivière et un peu vers le haut
        d.rotation.set(0, 0, p.side < 0 ? -1.15 : 1.15);
        const s = st.s || [1, 1, 1];
        d.scale.set(s[0] * p.s, s[1] * p.s, s[2] * p.s);
        d.updateMatrix();
        m.setMatrixAt(i, d.matrix);
        if (ol) {
          d.scale.multiplyScalar(1.12);
          d.updateMatrix();
          ol.setMatrixAt(i, d.matrix);
        }
      });
      m.castShadow = SHADOWS;
      this.G.add(m);
      if (ol) this.G.add(ol);
    }

    // --- Décors instanciés ---
    // Modèle 3D isolé (obstacle), avec ses propres couleurs ; null si le modèle n'est pas chargé.
    // Le groupe est centré, posé sur y = 0, et garde la taille d'origine dans userData.size.
    modelMesh(key, colors) {
      const model = CX.Assets && CX.Assets.ready && CX.Assets.models[key];
      if (!model) return null;
      const g = new T.Group();
      for (const pt of model.parts) {
        const c = colors[pt.mat] || colors._defaultMat || '#9aa0a6';
        g.add(new T.Mesh(pt.geom, mat(Array.isArray(c) ? c[0] : c)));
      }
      g.userData.size = model.size;
      return g;
    }

    // Décor fait d'un modèle 3D du Nature Kit, recoloré avec la palette de l'univers
    // Une entrée de CX.MODELS est soit un modèle seul ({ m, h | w }), soit un assemblage
    // ({ unit, parts: [{ m, p, r, h | w | k }] }) : maison faite de murs et d'un toit, île flottante…
    // Les pièces texturées (Fantasy Town Kit) gardent la palette en texture au lieu des couleurs de l'univers.
    // Pas de contour noir sur ces modèles : la copie agrandie en noir (style cartoon)
    // recouvre certains d'entre eux au lieu de les border.
    modelPrefab(name) {
      const def = CX.MODELS && CX.MODELS[name];
      if (!def) return null;
      const pal = Object.assign({}, CX.MODEL_PALETTE, this.th.palette || {}, def.colors || {});
      const subs = def.parts || [{ m: def.m, h: def.h, w: def.w }];
      const unit = def.unit || 1;
      const tex = CX.Assets.textures.colormap;
      const out = [];
      for (const sub of subs) {
        const model = CX.Assets && CX.Assets.models[sub.m];
        if (!model) return null;
        const k = sub.h ? sub.h / model.size.y : sub.w ? sub.w / Math.max(model.size.x, model.size.z) : unit * (sub.k || 1);
        const p = (sub.p || [0, 0, 0]).map((v) => v * (def.parts && !sub.h && !sub.w ? unit : 1));
        for (const pt of model.parts) {
          out.push({
            geom: pt.geom, s: [k, k, k], p, r: sub.r || [0, 0, 0], nol: true,
            c: pt.tex ? '#ffffff' : pal[pt.mat] || pal._defaultMat,
            map: pt.tex ? tex : null,
          });
        }
      }
      return out;
    }

    buildDecor() {
      const L = this.L, th = this.th;
      const groups = new Map();
      // avec les modèles 3D chargés, chaque univers a sa propre liste de décors plus détaillés
      const md = CX.Assets && CX.Assets.ready && th.models;
      const decorList = (md && md.decor) || th.decor;
      const shore = (md && md.shore) || th.shoreDecor;
      const floaters = (md && md.floaters) || (th.floaters ? [th.floaters] : null);
      const cache = new Map();
      const prefab = (name) => {
        if (!cache.has(name)) cache.set(name, CX.PREFABS[name] || this.modelPrefab(name));
        return cache.get(name);
      };
      const total = decorList.reduce((s, d) => s + d[1], 0);
      const M = new T.Matrix4(), P = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3();
      const isVoid = th.bank === 'void';
      // ajoute un décor (toutes ses pièces) à la liste des instances
      const put = (name, x, h, z, sc, seed) => {
        const pf = prefab(name);
        if (!pf) return;
        M.compose(V.set(x, h, z), Q.setFromEuler(E.set(0, hash(seed + 7) * TAU, 0)), S.set(sc, sc, sc));
        pf.forEach((part, pi) => {
          const key = name + ':' + pi;
          if (!groups.has(key)) groups.set(key, { part, mats: [], cols: [] });
          const gr = groups.get(key);
          const r = part.r || [0, 0, 0], s = part.s || [1, 1, 1], p = part.p || [0, 0, 0];
          P.compose(V.set(p[0], p[1], p[2]), Q.setFromEuler(E.set(r[0], r[1], r[2])), S.set(s[0], s[1], s[2]));
          gr.mats.push(M.clone().multiply(P));
          const cs = Array.isArray(part.c) ? part.c : [part.c];
          gr.cols.push(cs[Math.floor(hash(seed + 11 + pi) * cs.length) % cs.length]);
        });
      };
      for (let y = this.yTop + 300; y >= this.yBot; y -= 45) {
        const rv = CX.riverAt(L, y);
        const wh = CX.waterH(L, y);
        for (const side of [-1, 1]) {
          for (let j = 0; j < th.decorDensity; j++) {
            const seed = y * 0.37 + side * 13 + j * 7.1;
            let pick = hash(seed + 1) * total, name = decorList[0][0];
            for (const [n, w] of decorList) { if (pick < w) { name = n; break; } pick -= w; }
            if (!prefab(name)) continue;
            const big = name === 'volcano';
            const off = big ? 900 + hash(seed + 2) * 500 : 55 + hash(seed + 3) * 620;
            // sur téléphone, un décor lointain sur deux suffit (on les voit à peine)
            if (this.mobile && !big && off > 360 && hash(seed + 8) < 0.5) continue;
            const x = rv.cx + (side * rv.w) / 2 + side * off;
            const z = y + (hash(seed + 4) - 0.5) * 40;
            let h;
            if (isVoid) h = name === 'star' ? wh + 60 + hash(seed + 5) * 200 : wh - 60 - hash(seed + 5) * 220;
            else h = wh + terrainH(th, off, z, side) - 1;
            const sc = big ? 1 : 0.7 + hash(seed + 6) * 0.7;
            put(name, x, h, z, sc, seed);
          }
        }
      }
      // petits détails au ras de l'eau (fleurs, roseaux, cailloux…)
      if (shore && !isVoid) {
        const tot = shore.reduce((s, d) => s + d[1], 0);
        for (let y = this.yTop; y >= this.yBot; y -= 34) {
          const rv = CX.riverAt(L, y);
          const wh = CX.waterH(L, y);
          for (const side of [-1, 1]) {
            const seed = y * 0.71 + side * 31;
            if (hash(seed) < 0.25) continue;
            let pick = hash(seed + 1) * tot, name = shore[0][0];
            for (const [n, w] of shore) { if (pick < w) { name = n; break; } pick -= w; }
            const off = 12 + hash(seed + 3) * 34;
            const z = y + (hash(seed + 4) - 0.5) * 24;
            put(name, rv.cx + side * (rv.w / 2 + off), wh + terrainH(th, off, z, side) - 0.5, z, 0.55 + hash(seed + 6) * 0.45, seed);
          }
        }
      }
      // nénuphars / plaques de glace le long des berges (décor, sans collision)
      if (floaters) {
        for (let y = this.yTop - 300; y >= this.yBot; y -= 55) {
          const rv = CX.riverAt(L, y);
          const wh = CX.waterH(L, y);
          for (const side of [-1, 1]) {
            const seed = y * 1.37 + side * 7;
            if (hash(seed) < 0.45) continue;
            const x = rv.cx + side * (rv.w / 2 - 14 - hash(seed + 2) * 26);
            const fl = floaters[Math.floor(hash(seed + 9) * floaters.length) % floaters.length];
            put(fl, x, wh + 1.2, y + (hash(seed + 3) - 0.5) * 30, 0.8 + hash(seed + 5) * 0.5, seed);
          }
        }
      }
      const c = new T.Color();
      const OS = new T.Matrix4().makeScale(1.07, 1.07, 1.07);
      for (const gr of groups.values()) {
        const m = this.keep(gr.part.e ? new T.MeshBasicMaterial({ color: '#ffffff' }) : lit({ color: '#ffffff', map: gr.part.map }));
        // univers de nuit : les pièces texturées (maisons…) gardent un peu de leur couleur dans l'ombre
        if (gr.part.map && th.modelGlow && m.emissive) {
          m.emissiveMap = gr.part.map;
          m.emissive.setScalar(th.modelGlow);
        }
        const g = gr.part.geom || geo(gr.part.g);
        const im = new T.InstancedMesh(g, m, gr.mats.length);
        gr.mats.forEach((mm, i) => {
          im.setMatrixAt(i, mm);
          im.setColorAt(i, c.set(gr.cols[i]));
        });
        im.instanceColor.needsUpdate = true;
        im.castShadow = SHADOWS && !gr.part.e;
        im.receiveShadow = SHADOWS;
        this.G.add(im);
        if (STYLE === 'cartoon' && !gr.part.e && !gr.part.nol) {
          const ol = new T.InstancedMesh(g, OUTLINE_MAT, gr.mats.length);
          gr.mats.forEach((mm, i) => ol.setMatrixAt(i, mm.clone().multiply(OS)));
          this.G.add(ol);
        }
      }
    }

    // --- Obstacles ---
    buildObstacles() {
      const L = this.L, th = this.th, G = this.G;
      const wh = (y) => CX.waterH(L, y);
      const add = (o) => { G.add(shadows(outline(o), true, false)); return o; };

      const ROCKS = ['stone_largeA', 'stone_largeB', 'stone_largeC', 'stone_largeD'];
      for (const rk of L.rocks) {
        // rocher du Nature Kit si disponible (même encombrement que la collision), sinon forme simple
        let m = this.modelMesh(ROCKS[Math.floor(hash(rk.x * 3.1 + rk.y) * ROCKS.length) % ROCKS.length], { stone: th.rock, _defaultMat: th.rock });
        if (m) {
          const sz = m.userData.size, k = (rk.r * 2.3) / Math.max(sz.x, sz.z);
          m.scale.set(k, k * 1.25, k);
          m.rotation.y = hash(rk.y) * TAU;
          m.position.set(rk.x, wh(rk.y) - rk.r * 0.15, rk.y);
        } else {
          m = mesh(['dodeca', rk.r * 1.05], th.rock);
          m.scale.set(1.1, 0.9, 1.1);
          m.rotation.set(hash(rk.x) * 3, hash(rk.y) * 3, 0);
          m.position.set(rk.x, wh(rk.y) - rk.r * 0.25, rk.y);
        }
        const ring = mesh(['torus', rk.r + 5, 2.2, 6, 24], '#ffffff', { o: 0.5 });
        ring.rotation.x = -PI / 2;
        ring.position.set(rk.x, wh(rk.y) + 0.6, rk.y);
        add(m);
        G.add(ring);
      }

      this.bouncers = L.bouncers.map((b) => {
        const g = new T.Group();
        if (th.bouncer === 'cloud') {
          const a = mesh(['ico', b.r, 1], '#ffffff', { smooth: true });
          a.scale.set(1, 0.55, 1);
          a.position.y = 10;
          const a2 = mesh(['ico', b.r * 0.65, 1], '#f0f6ff', { smooth: true });
          a2.position.set(b.r * 0.5, 18, 0);
          const a3 = mesh(['ico', b.r * 0.6, 1], '#f0f6ff', { smooth: true });
          a3.position.set(-b.r * 0.5, 16, b.r * 0.2);
          g.add(a, a2, a3);
        } else {
          const stem = mesh(['cyl', b.r * 0.35, b.r * 0.45, 18, 10], '#f3e6cc', { smooth: true });
          stem.position.y = 2;
          const cap = mesh(['sphere', b.r, 18, 10, 1], '#ff5f9e', { smooth: true });
          cap.scale.set(1, 0.6, 1);
          cap.position.y = 10;
          g.add(stem, cap);
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU;
            const dot = mesh(['sphere', b.r * 0.14, 8, 6], '#ffffff', { smooth: true });
            dot.position.set(Math.cos(a) * b.r * 0.6, 10 + b.r * 0.38, Math.sin(a) * b.r * 0.6);
            dot.userData.noOutline = true;
            g.add(dot);
          }
        }
        g.position.set(b.x, wh(b.y), b.y);
        add(g);
        return { g, t: 0 };
      });

      this.mines = L.mines.map((m) => {
        // chat embusqué : une tête violette qui dépasse de l'eau, griffes sorties
        const g = new T.Group();
        const head = mesh(['sphere', 13, 16, 12], '#8a3fd6', { smooth: true });
        head.scale.set(1, 0.9, 1.05);
        head.position.y = 4;
        g.add(head);
        const cheeks = mesh(['sphere', 8, 12, 8], '#e2a3f2', { smooth: true });
        cheeks.scale.set(0.7, 0.6, 1.2);
        cheeks.position.set(9, 0, 0);
        g.add(cheeks);
        for (const s of [-1, 1]) {
          const ear = mesh(['cone', 5, 11, 4], '#8a3fd6');
          ear.position.set(-1, 16, s * 7.5);
          ear.rotation.x = s * 0.35;
          g.add(ear);
          const inEar = mesh(['cone', 2.6, 6, 4], '#f07ca6');
          inEar.position.set(1.6, 15.5, s * 7.2);
          inEar.rotation.x = s * 0.35;
          inEar.userData.noOutline = true;
          g.add(inEar);
          // moustaches en guidon
          if (!geoCache.has('mous')) geoCache.set('mous', new T.TorusGeometry(4, 0.9, 5, 10, PI));
          const wh2 = new T.Mesh(geoCache.get('mous'), mat('#2a1438'));
          wh2.position.set(12.6, 0.5, s * 4);
          wh2.rotation.set(0, PI / 2, s * 0.4);
          wh2.userData.noOutline = true;
          g.add(wh2);
          // pattes griffues de chaque côté
          const paw = mesh(['sphere', 4, 10, 8], '#8a3fd6', { smooth: true });
          paw.position.set(4, -2, s * 14);
          g.add(paw);
          for (let k = -1; k <= 1; k++) {
            const claw = mesh(['cone', 0.9, 4.5, 4], '#ffffff');
            claw.position.set(7.5, 0, s * 14 + k * 2);
            claw.rotation.z = -1.2;
            claw.userData.noOutline = true;
            g.add(claw);
          }
        }
        const nose = mesh(['sphere', 1.6, 8, 6], '#f07ca6', { smooth: true });
        nose.position.set(13, 4, 0);
        nose.userData.noOutline = true;
        g.add(nose);
        // yeux jaunes qui clignotent (même rôle que le voyant rouge de la mine)
        const lm = this.keep(new T.MeshBasicMaterial({ color: '#ffe066' }));
        for (const s of [-1, 1]) {
          const eye = new T.Mesh(geo(['sphere', 2.6, 8, 6]), lm);
          eye.scale.set(0.6, 1, 1.2);
          eye.position.set(11, 8, s * 4.2);
          g.add(eye);
          const slit = mesh(['box', 0.6, 3.6, 0.8], '#14181f', { basic: true });
          slit.position.set(12.6, 8, s * 4.2);
          slit.userData.noOutline = true;
          g.add(slit);
        }
        g.position.set(m.x, wh(m.y) + 2, m.y);
        add(g);
        return { g, lm, m, seed: hash(m.x + m.y) * 10 };
      });

      // Tourniquets : poteau + planche qui tourne (pointes de métal si dangereux)
      this.spinners = L.spinners.map((sp) => {
        const g = new T.Group();
        const post = mesh(['cyl', 9, 11, 34, 10], sp.spiked ? '#4a4f58' : '#6b4a2b');
        post.position.y = 6;
        const cap = mesh(['cone', 11, 10, 10], sp.spiked ? '#e8262b' : '#c99c62');
        cap.position.y = 28;
        const arm = new T.Group();
        const bar = mesh(['box', sp.len, 9, sp.thick * 2], sp.spiked ? '#7a8088' : '#a8743a');
        bar.position.y = 9;
        arm.add(bar);
        if (sp.spiked) {
          for (const s of [-1, 1]) {
            const ball = mesh(['sphere', 9, 12, 8], '#3a3d44', { smooth: true });
            ball.position.set((s * sp.len) / 2, 9, 0);
            arm.add(ball);
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * TAU;
              const dir = new T.Vector3(Math.cos(a) * 0.8 + s * 0.6, Math.sin(a) * 0.6, Math.sin(a + 1) * 0.8).normalize();
              const spike = mesh(['cone', 3, 11, 5], '#e8ecf0');
              spike.position.set((s * sp.len) / 2 + dir.x * 10, 9 + dir.y * 10, dir.z * 10);
              spike.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
              arm.add(spike);
            }
          }
        } else {
          for (const s of [-1, 1]) {
            const end = mesh(['box', 6, 12, sp.thick * 2 + 4], '#e8262b');
            end.position.set((s * sp.len) / 2 - s * 3, 9, 0);
            arm.add(end);
          }
        }
        g.add(post, cap, arm);
        g.position.set(sp.x, wh(sp.y), sp.y);
        add(g);
        return { g, arm, sp };
      });

      const vortexMat = this.keep(new T.MeshBasicMaterial({ map: TEX.vortex, transparent: true, depthWrite: false }));
      this.whirls = L.whirlpools.map((w) => {
        const disc = new T.Mesh(geo(['circle', w.r * 1.1, 48]), vortexMat);
        disc.rotation.x = -PI / 2;
        const g = new T.Group();
        g.add(disc);
        g.position.set(w.x, wh(w.y) + 2.5, w.y);
        G.add(g);
        return g;
      });

      const kelpStyles = {
        algae: { disc: '#2f5f33', o: 0.8, blade: '#4f8f45' },
        quicksand: { disc: '#b8925a', o: 0.92, blade: null },
        slush: { disc: '#eef6fb', o: 0.85, blade: null },
        spores: { disc: '#8a5fb0', o: 0.55, blade: null },
      };
      const ks = kelpStyles[th.kelp] || kelpStyles.algae;
      this.kelps = L.kelp.map((k) => {
        const g = new T.Group();
        const disc = new T.Mesh(geo(['circle', k.r, 28]), mat(ks.disc, { o: ks.o }));
        disc.rotation.x = -PI / 2;
        disc.position.y = 0.8;
        g.add(disc);
        const n = Math.round(k.r / 8);
        for (let i = 0; i < n; i++) {
          const a = hash(k.x + i) * TAU, d = Math.sqrt(hash(k.y + i * 3)) * k.r * 0.85;
          let p;
          if (ks.blade) { p = mesh(['cone', 2.2, 18, 4], ks.blade); p.position.set(Math.cos(a) * d, 8, Math.sin(a) * d); }
          else if (th.kelp === 'spores') { p = mesh(['sphere', 3, 6, 4], '#e6b8ff', { e: true }); p.position.set(Math.cos(a) * d, 6 + hash(i) * 14, Math.sin(a) * d); }
          else if (th.kelp === 'slush') { p = mesh(['ico', 5 + hash(i) * 4, 0], '#ffffff'); p.position.set(Math.cos(a) * d, 1, Math.sin(a) * d); }
          else { p = mesh(['sphere', 4 + hash(i) * 4, 6, 4], '#9c7a48'); p.scale.y = 0.3; p.position.set(Math.cos(a) * d, 1, Math.sin(a) * d); }
          p.userData.noOutline = true;
          g.add(p);
        }
        g.position.set(k.x, wh(k.y), k.y);
        G.add(g);
        return g;
      });

      this.movers = L.movers.map((m) => {
        const g = new T.Group();
        const inner = new T.Group();
        const t = m.thick;
        switch (m.kind) {
          case 'barge': {
            const hull = mesh(['box', m.len + t * 2, 16, t * 2], '#6b2f2a');
            hull.position.y = 4;
            const deck = mesh(['box', m.len + t * 2 - 6, 3, t * 2 - 6], '#8a6a4a');
            deck.position.y = 13;
            deck.userData.noOutline = true;
            const cab = mesh(['box', m.len * 0.35, 16, t * 1.4], '#d8d0b8');
            cab.position.set(-m.len * 0.2, 22, 0);
            const win = mesh(['box', m.len * 0.3, 5, t * 1.45], '#ffd96b', { e: true });
            win.position.set(-m.len * 0.2, 24, 0);
            inner.add(hull, deck, cab, win);
            break;
          }
          case 'iceberg': {
            const parts = Math.max(1, Math.round(m.len / 50));
            for (let i = 0; i <= parts; i++) {
              const b = mesh(['ico', t * 1.15, 0], i % 2 ? '#e8f6ff' : '#d0ecfb');
              b.position.set(-m.len / 2 + (i / parts) * m.len, 2 + hash(i + m.x) * 6, 0);
              b.scale.set(1, 0.8 + hash(i) * 0.5, 1);
              inner.add(b);
            }
            break;
          }
          case 'bamboo': {
            for (let i = 0; i < 5; i++) {
              const c = mesh(['cyl', 3.6, 3.6, m.len + t * 2, 8], i % 2 ? '#8cc152' : '#7fb04a');
              c.rotation.z = PI / 2;
              c.position.set(0, 3, -t + (i / 4) * t * 2);
              inner.add(c);
            }
            const tie = mesh(['box', 4, 8, t * 2 + 4], '#6b4a2b');
            tie.position.set(m.len * 0.3, 4, 0);
            const tie2 = tie.clone();
            tie2.position.x = -m.len * 0.3;
            inner.add(tie, tie2);
            break;
          }
          case 'cloud': {
            const parts = Math.max(2, Math.round(m.len / 40));
            for (let i = 0; i <= parts; i++) {
              const b = mesh(['ico', t * 1.2, 1], '#ffffff', { smooth: true });
              b.position.set(-m.len / 2 + (i / parts) * m.len, 6 + hash(i) * 6, 0);
              b.scale.y = 0.7;
              inner.add(b);
            }
            break;
          }
          case 'basalt': {
            const slab = mesh(['box', m.len + t * 2, 14, t * 2], '#2b2222');
            slab.position.y = 3;
            const crack = mesh(['box', m.len * 0.8, 1, 2.5], '#ff6a1f', { e: true });
            crack.position.y = 10.6;
            inner.add(slab, crack);
            break;
          }
          default: {
            const lm = this.modelMesh('log_large', { woodBark: '#8a5a30', woodInner: '#e8cfa4' });
            if (lm) {
              // rondin du Nature Kit, étiré à la longueur et l'épaisseur de la collision
              const sz = lm.userData.size;
              lm.scale.set((m.len + t * 2) / sz.x, (t * 2.2) / sz.y, (t * 2.2) / sz.z);
              lm.position.y = -t * 0.55;
              // pas de contour : étiré avec le modèle, il dépasserait en noir aux deux bouts
              lm.traverse((o) => { o.userData.noOutline = true; });
              inner.add(lm);
              break;
            }
            const log = mesh(['cyl', t, t, m.len, 12], '#7d4f24', { smooth: STYLE !== 'lowpoly' });
            log.rotation.z = PI / 2;
            log.position.y = 2;
            inner.add(log);
            for (const s of [-1, 1]) {
              const end = mesh(['cyl', t * 0.85, t * 0.85, 1.5, 12], '#c99c62');
              end.rotation.z = PI / 2;
              end.position.set((s * m.len) / 2 + s * 0.5, 2, 0);
              end.userData.noOutline = true;
              inner.add(end);
            }
          }
        }
        if (m.axis === 'y') inner.rotation.y = PI / 2;
        g.add(inner);
        add(g);
        return g;
      });

      this.geysers = L.geysers.map((gy) => {
        const g = new T.Group();
        const o = { g, kind: gy.kind };
        if (gy.kind === 'drop') {
          o.shadowMat = this.keep(new T.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0, depthWrite: false }));
          const sh = new T.Mesh(geo(['circle', gy.r, 28]), o.shadowMat);
          sh.rotation.x = -PI / 2;
          sh.position.y = 1.2;
          o.ringMat = this.keep(new T.MeshBasicMaterial({ color: '#ff2b2b', transparent: true, opacity: 0, depthWrite: false }));
          const ring = new T.Mesh(geo(['torus', gy.r, 2.6, 6, 36]), o.ringMat);
          ring.rotation.x = -PI / 2;
          ring.position.y = 1.6;
          o.obj = outline(this.dropMesh(th.drop || { shape: 'ball', color: '#888888' }), 1.1);
          o.obj.visible = false;
          g.add(sh, ring, o.obj);
        } else if (gy.kind === 'jet') {
          const rv = CX.riverAt(L, gy.y);
          o.len = rv.w + 20;
          o.pipeMat = this.keep(lit({ color: '#7a8088' }));
          const pipe = new T.Mesh(geo(['cyl', 10, 10, 44, 12]), o.pipeMat);
          pipe.rotation.z = PI / 2;
          pipe.position.set(-gy.dir * 12, 12, 0);
          const mouth = mesh(['cyl', 12.5, 12.5, 6, 12], '#3a3d44');
          mouth.rotation.z = PI / 2;
          mouth.position.set(gy.dir * 10, 12, 0);
          const base = mesh(['box', 30, 14, 30], '#8a8a80');
          base.position.set(-gy.dir * 26, 4, 0);
          o.beamMat = this.keep(new T.MeshBasicMaterial({ color: '#cfefff', transparent: true, opacity: 0.6, depthWrite: false }));
          o.beam = new T.Mesh(geo(['box', 1, 12, 1]), o.beamMat);
          o.beam.scale.z = gy.r * 1.4;
          o.beam.position.y = 10;
          o.beam.visible = false;
          g.add(shadows(outline(new T.Group().add(pipe, mouth, base)), true, false), o.beam);
        } else if (gy.kind === 'bolt') {
          o.shadowMat = this.keep(new T.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0, depthWrite: false }));
          const sh = new T.Mesh(geo(['circle', gy.r, 28]), o.shadowMat);
          sh.rotation.x = -PI / 2;
          sh.position.y = 1;
          g.add(sh);
          o.bolt = new T.Group();
          const bm = mat('#fffbd0', { basic: true });
          let px = 0, pz = 0;
          for (let i = 0; i < 6; i++) {
            const nx = (hash(gy.x + i) - 0.5) * 40, nz = (hash(gy.y + i) - 0.5) * 40;
            const seg = new T.Mesh(geo(['box', 4, 90, 4]), bm);
            seg.position.set((px + nx) / 2, 45 + i * 85, (pz + nz) / 2);
            seg.rotation.z = (nx - px) / 120;
            seg.rotation.x = -(nz - pz) / 120;
            o.bolt.add(seg);
            px = nx; pz = nz;
          }
          g.add(o.bolt);
        } else {
          const fire = gy.kind === 'fire';
          const base = mesh(['torus', gy.r * 0.8, 4, 6, 20], fire ? '#2b2222' : '#bfe6ff');
          base.rotation.x = -PI / 2;
          base.position.y = 1;
          o.coreMat = this.keep(new T.MeshBasicMaterial({ color: fire ? '#ff6a1f' : '#ffffff', transparent: true, opacity: 0.3, depthWrite: false }));
          const core = new T.Mesh(geo(['circle', gy.r * 0.75, 24]), o.coreMat);
          core.rotation.x = -PI / 2;
          core.position.y = 1.2;
          o.colMat = this.keep(fire
            ? new T.MeshBasicMaterial({ color: '#ff7b2e', transparent: true, opacity: 0.85, depthWrite: false })
            : new T.MeshLambertMaterial({ color: '#e6f6ff', transparent: true, opacity: 0.8, depthWrite: false }));
          o.col = new T.Mesh(this.keep(new T.CylinderGeometry(gy.r * 0.45, gy.r * 0.75, 1, 14, 1, true)), o.colMat);
          g.add(base, core, o.col);
        }
        g.position.set(gy.x, wh(gy.y), gy.y);
        G.add(g);
        return o;
      });
    }

    // Objet qui tombe, selon l'univers
    dropMesh(d) {
      const g = new T.Group();
      const e = this.L.theme === 'volcano';
      switch (d.shape) {
        case 'pinecone': {
          const b = mesh(['sphere', 12, 10, 8], d.color);
          b.scale.set(0.8, 1.25, 0.8);
          for (let i = 0; i < 3; i++) {
            const r = mesh(['torus', 9 - i * 2, 2.2, 5, 10], '#5e3a19');
            r.rotation.x = PI / 2;
            r.position.y = -6 + i * 6;
            g.add(r);
          }
          g.add(b);
          break;
        }
        case 'branch': {
          const b = mesh(['cyl', 4, 6, 70, 7], d.color);
          b.rotation.z = 1.2;
          const twig = mesh(['cyl', 2, 3, 26, 5], d.color);
          twig.position.set(8, 10, 0);
          twig.rotation.z = -0.5;
          g.add(b, twig);
          break;
        }
        case 'cone': {
          const c = mesh(['cone', 11, 54, 7], d.color);
          c.rotation.x = PI;
          c.position.y = 10;
          g.add(c);
          break;
        }
        case 'pot': {
          const p = mesh(['cyl', 13, 9, 18, 10], d.color);
          const soil = mesh(['cyl', 12, 12, 2, 10], '#4a3020');
          soil.position.y = 9;
          const plant = mesh(['ico', 10, 0], '#4f9a3c');
          plant.position.y = 16;
          const flower = mesh(['sphere', 4, 6, 4], '#ff6fa8');
          flower.position.set(4, 24, 0);
          g.add(p, soil, plant, flower);
          break;
        }
        default: {
          const b = mesh(['sphere', 15, 14, 10], d.color, { e, smooth: true });
          g.add(b);
        }
      }
      return g;
    }

    buildItems() {
      const L = this.L, G = this.G;
      this.items = L.items.map((it) => {
        const g = new T.Group();
        const o = { g, type: it.type };
        if (it.type === 'fly') {
          // croquette en forme de petit os, avec des ailes : elle « vole » comme une mouche
          const bar = mesh(['cyl', 1.8, 1.8, 7, 8], '#b9773f', { smooth: true });
          bar.rotation.z = PI / 2;
          g.add(bar);
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            const k = mesh(['sphere', 2.3, 8, 6], '#b9773f', { smooth: true });
            k.position.set(sx * 4, 0, sz * 1.6);
            g.add(k);
          }
          o.wings = [];
          for (const s of [-1, 1]) {
            const w = new T.Mesh(geo(['circle', 6, 10]), mat('#ffffff', { o: 0.75 }));
            w.material.side = T.DoubleSide;
            w.position.set(0, 3, s * 5);
            w.scale.set(1, 0.5, 1);
            g.add(w);
            o.wings.push({ w, s });
          }
        } else if (it.type === 'battery') {
          const b = mesh(['cyl', 7, 7, 18, 12], '#ffd23a', { smooth: true });
          const band = mesh(['cyl', 7.2, 7.2, 5, 12], '#2b2b2b', { smooth: true });
          band.position.y = -6;
          band.userData.noOutline = true;
          const cap = mesh(['cyl', 3, 3, 4, 8], '#9a9a9a', { smooth: true });
          cap.position.y = 11;
          g.add(b, band, cap);
        } else if (it.type === 'lotus') {
          // os doré géant
          const bar = mesh(['cyl', 3, 3, 18, 10], '#ffd23a', { e: true });
          bar.rotation.z = PI / 2;
          g.add(bar);
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            const k = mesh(['sphere', 4.4, 10, 8], '#ffe07a', { e: true });
            k.position.set(sx * 9.5, 0, sz * 3);
            g.add(k);
          }
          const glow = mesh(['sphere', 22, 14, 10], '#ffe07a', { o: 0.18, basic: true });
          g.add(glow);
        } else if (it.type === 'shield') {
          const s = mesh(['ico', 12, 1], '#7fe0ff', { o: 0.55, smooth: true });
          const core = mesh(['octa', 5], '#ffffff', { e: true });
          g.add(s, core);
        } else if (it.type === 'fan') {
          g.add(buildFan(1.6));
          const glow = mesh(['sphere', 28, 14, 10], '#ffffff', { o: 0.18, basic: true });
          glow.position.y = 18;
          g.add(glow);
        }
        o.baseY = CX.waterH(L, it.y) + (it.type === 'fan' ? 4 : 16);
        g.position.set(it.x, o.baseY, it.y);
        if (it.type !== 'fan') outline(g, 1.12);
        G.add(g);
        return o;
      });
    }

    buildMarkers() {
      const L = this.L, G = this.G;
      this.flags = L.checkpoints.map((cy) => {
        const rv = CX.riverAt(L, cy);
        const wh = CX.waterH(L, cy);
        const lineMat = this.keep(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false }));
        const line = new T.Mesh(geo(['box', 1, 1.5, 6]), lineMat);
        line.scale.x = rv.w;
        line.position.set(rv.cx, wh + 1, cy);
        const px = rv.cx - rv.w / 2 - 18;
        const pole = mesh(['cyl', 1.6, 1.6, 64, 6], '#5b4026');
        pole.position.set(px, wh + 30, cy);
        const flagMat = this.keep(lit({ color: '#ff5a5a', side: T.DoubleSide }));
        const shape = new T.Shape();
        shape.moveTo(0, 0); shape.lineTo(-30, -9); shape.lineTo(0, -18); shape.closePath();
        const flag = new T.Mesh(this.keep(new T.ShapeGeometry(shape)), flagMat);
        flag.position.set(px, wh + 62, cy);
        flag.rotation.y = PI;
        G.add(line, shadows(outline(pole), true, false), flag);
        return { lineMat, flagMat, flag, done: false };
      });

      const fy = L.finishY;
      const rv = CX.riverAt(L, fy);
      const wh = CX.waterH(L, fy);
      for (const s of [-1, 1]) {
        const p = mesh(['box', 14, 120, 14], '#ffffff');
        p.position.set(rv.cx + s * (rv.w / 2 + 14), wh + 50, fy);
        G.add(shadows(outline(p), true, false));
      }
      const tex = this.keep(TEX.checker.clone());
      tex.needsUpdate = true;
      tex.repeat.set(Math.round((rv.w + 50) / 64), 1);
      const banner = new T.Mesh(geo(['box', 1, 26, 6]), this.keep(new T.MeshBasicMaterial({ map: tex })));
      banner.scale.x = rv.w + 50;
      banner.position.set(rv.cx, wh + 104, fy);
      const tex2 = this.keep(TEX.checker.clone());
      tex2.needsUpdate = true;
      tex2.repeat.set(Math.round(rv.w / 32), 1);
      const strip = new T.Mesh(this.keep(new T.PlaneGeometry(rv.w, 16)), this.keep(new T.MeshBasicMaterial({ map: tex2 })));
      strip.rotation.x = -PI / 2;
      strip.position.set(rv.cx, wh + 1.2, fy);
      G.add(banner, strip);
    }

    buildFlow() {
      const shape = new T.Shape();
      shape.moveTo(-8, -11); shape.lineTo(-3, -11); shape.lineTo(9, 0); shape.lineTo(-3, 11); shape.lineTo(-8, 11); shape.lineTo(4, 0);
      shape.closePath();
      const g = this.keep(new T.ShapeGeometry(shape));
      this.flowCur = new T.InstancedMesh(g, this.keep(new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false })), 400);
      this.flowWind = new T.InstancedMesh(g, this.keep(new T.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.6, depthWrite: false })), 300);
      this.flowCur.frustumCulled = this.flowWind.frustumCulled = false;
      this.G.add(this.flowCur, this.flowWind);
    }

    updateFlow(ry, now) {
      const L = this.L;
      const d = this._d || (this._d = new T.Object3D());
      d.rotation.order = 'YXZ';
      const fill = (im, zones, cap, height, scale) => {
        let n = 0;
        for (const z of zones) {
          const sp = Math.hypot(z.x, z.y);
          if (sp < 1) continue;
          const a0 = Math.max(z.y1, ry - 1100), b0 = Math.min(z.y0, ry + 500);
          if (a0 > b0) continue;
          const dx = z.x / sp, dy = z.y / sp;
          const off = (now * sp * 0.6) % 80;
          for (let y = Math.ceil(a0 / 80) * 80; y <= b0 && n < cap; y += 80) {
            const rv = CX.riverAt(L, y);
            for (let x = rv.cx - rv.w / 2 + 40; x < rv.cx + rv.w / 2 - 20 && n < cap; x += 80) {
              const px = x + dx * off, py = y + dy * off;
              if (py < z.y1 || py > z.y0) continue;
              const rr = CX.riverAt(L, py);
              if (Math.abs(px - rr.cx) > rr.w / 2 - 15) continue;
              d.position.set(px, CX.waterH(L, py) + height, py);
              d.rotation.set(-PI / 2, -Math.atan2(dy, dx), 0);
              d.scale.setScalar(scale);
              d.updateMatrix();
              im.setMatrixAt(n++, d.matrix);
            }
          }
        }
        im.count = n;
        im.instanceMatrix.needsUpdate = true;
      };
      fill(this.flowCur, L.currents, 400, 2.5, 1);
      fill(this.flowWind, L.winds, 300, 26, 1.4);
    }

    // ---------- Événements de la simulation ----------
    handle(events, sim) {
      const L = this.L;
      const P = this.parts;
      for (const e of events) {
        const wh = e.y !== undefined ? CX.waterH(L, e.y) : 0;
        switch (e.type) {
          case 'pop':
            this.shake = 12;
            for (let i = 0; i < 46; i++) {
              const a = rand(0, TAU), sp = rand(80, 320);
              P.add(e.x, wh + 10, e.y, Math.cos(a) * sp, rand(80, 300), Math.sin(a) * sp,
                { life: rand(0.6, 1.2), size: rand(5, 10), color: i % 3 ? '#ff7b2e' : '#ffffff', grav: 600, drag: 1 });
            }
            break;
          case 'bump':
            this.shake = Math.max(this.shake, Math.min(6, e.s / 50));
            if (e.s > 50) this.squash = Math.max(this.squash || 0, Math.min(1, e.s / 220));
            for (let i = 0; i < 8; i++) {
              P.add(e.x, wh + 4, e.y, rand(-60, 60), rand(60, 160), rand(-60, 60), { life: 0.5, size: 5, color: '#e8f6ff', grav: 500, drag: 1 });
            }
            break;
          case 'pickup': {
            this.ripple(e.x, e.y, 10, 0.8);
            const col = e.kind === 'lotus' ? '#ffd84a' : e.kind === 'shield' ? '#7fe0ff' : '#fff7a8';
            for (let i = 0; i < 18; i++) {
              const a = rand(0, TAU);
              P.add(e.x, wh + 16, e.y, Math.cos(a) * 90, rand(40, 140), Math.sin(a) * 90, { life: 0.6, size: 5, color: col, grav: 200 });
            }
            break;
          }
          case 'burst': {
            this.shake = Math.max(this.shake, 4);
            this.fovKick = 7;
            this.squash = 0.7;
            this.ripple(sim.raft.x, sim.raft.y, CFG.R, 1.6);
            const r = sim.raft;
            const wy = CX.waterH(L, r.y);
            for (let i = 0; i < 30; i++) {
              const a = e.a + rand(-0.5, 0.5), sp = rand(200, 380);
              P.add(r.x + Math.cos(e.a) * CFG.R, wy + 14, r.y + Math.sin(e.a) * CFG.R, Math.cos(a) * sp, rand(-10, 40), Math.sin(a) * sp,
                { life: 0.6, size: rand(6, 11), color: '#ffffff', drag: 3 });
            }
            break;
          }
          case 'geyser':
          case 'land':
            this.ripple(e.x, e.y, CFG.R, 2);
            if (e.type === 'land') this.squash = 1;
            for (let i = 0; i < (e.type === 'geyser' ? 40 : 18); i++) {
              const a = rand(0, TAU), sp = rand(40, 140);
              P.add(e.x, wh + 4, e.y, Math.cos(a) * sp, rand(120, e.type === 'geyser' ? 420 : 200), Math.sin(a) * sp,
                { life: 0.8, size: rand(4, 8), color: '#e8f6ff', grav: 700, drag: 0.8 });
            }
            break;
          case 'shieldPop':
            for (let i = 0; i < 26; i++) {
              const a = rand(0, TAU);
              P.add(e.x, wh + 16, e.y, Math.cos(a) * 160, rand(0, 120), Math.sin(a) * 160, { life: 0.6, size: 6, color: '#7fe0ff' });
            }
            break;
          case 'checkpoint': {
            const f = this.flags[sim.cpIndex];
            if (f) {
              const p = f.flag.position;
              for (let i = 0; i < 24; i++) P.add(p.x, p.y, p.z, rand(-80, 80), rand(40, 160), rand(-80, 80), { life: 0.9, size: 5, color: '#ffd84a', grav: 200 });
            }
            break;
          }
          case 'finish': {
            const r = sim.raft;
            this.cheer = 1;
            for (let i = 0; i < 120; i++) {
              const a = rand(0, TAU), sp = rand(60, 300);
              P.add(r.x, CX.waterH(L, r.y) + 20, r.y, Math.cos(a) * sp, rand(100, 400), Math.sin(a) * sp,
                { life: rand(1, 2), size: rand(5, 9), rainbow: true, grav: 300, drag: 1 });
            }
            break;
          }
          case 'bounce': {
            const b = this.bouncers[e.idx];
            if (b) b.t = 1;
            break;
          }
          case 'respawn':
            this.snap = true;
            break;
          default:
        }
      }
    }

    // ---------- Image par image ----------
    update(sim, dt, now) {
      const L = this.L, r = sim.raft, P = this.parts;
      const wh = CX.waterH(L, r.y);
      const R = CFG.R;

      const bob = Math.sin(now * 3) * 1.2;
      this.raft.visible = sim.popped <= 0;
      this.raft.position.set(r.x, wh + r.h + bob, r.y);
      this.raftSpin.rotation.y = -r.rot;
      this.raft.rotation.z = clamp(r.vx * 0.0012, -0.15, 0.15);
      this.raft.rotation.x = clamp(r.vy * 0.0012, -0.15, 0.15);
      this.shadow.visible = this.raft.visible;
      this.shadow.position.set(r.x, wh + 0.8, r.y);
      const ss = 1 / (1 + r.h / 80);
      this.shadow.scale.setScalar(ss);
      this.shadow.material.opacity = 0.25 * ss;

      const rim = this.rimR;
      if (sim.hop > 0) {
        const t = 1 - sim.hop / CFG.hopTime;
        const a0 = r.rot + sim.hopFrom, a1 = r.rot + sim.hopTo;
        this.frog.position.set(lerp(Math.cos(a0), Math.cos(a1), t) * rim, 13 + Math.sin(PI * t) * 30, lerp(Math.sin(a0), Math.sin(a1), t) * rim);
        this.frog.rotation.set(0, -(a0 + PI * t), 0);
      } else {
        const a = r.rot + sim.frogA;
        this.frog.position.set(Math.cos(a) * rim, 13, Math.sin(a) * rim);
        this.frog.rotation.set(0, -a, 0);
      }
      const fu = this.frog.userData;
      const ch = fu.cheek;
      ch.scale.setScalar(lerp(ch.scale.x, sim.blowing ? 1 : 0.01, Math.min(1, dt * 18)));
      // clignement des yeux de temps en temps
      this.blinkT = (this.blinkT === undefined ? 2 : this.blinkT) - dt;
      if (this.blinkT < -0.13) this.blinkT = 1.8 + Math.random() * 3.2;
      const lid = this.blinkT < 0 ? 0.12 : 1;
      fu.eyes.forEach((e) => { e.scale.y = lid; });
      // le corps se gonfle quand elle souffle, et rebondit doucement le reste du temps
      const puff = sim.blowing ? 1 + Math.sin(now * 30) * 0.03 : 1;
      const breathe = 1 + Math.sin(now * 3.2) * 0.025;
      // petit saut de joie (menus, garde-robe, arrivée)
      if (this.cheer > 0) this.cheer = Math.max(0, this.cheer - dt * 1.6);
      const cj = this.cheer > 0 ? Math.sin((1 - this.cheer) * PI) : 0;
      fu.inner.scale.set(puff * (1 - cj * 0.1), breathe * (1 + cj * 0.18) / puff, puff * (1 - cj * 0.1));
      fu.inner.position.y = cj * 22;
      fu.inner.rotation.y = this.cheer > 0 ? (1 - this.cheer) * TAU : 0;
      if (fu.tail) fu.tail.rotation.x = Math.sin(now * (sim.blowing ? 22 : 12)) * 0.55;
      if (this.camMode !== 'play' && dt > 0) {
        this.idleCheer = (this.idleCheer || 3) - dt;
        if (this.idleCheer <= 0) { this.cheer = 1; this.idleCheer = 4 + Math.random() * 4; if (this.onCheer) this.onCheer(); }
      }

      // à bout de souffle : gouttes de sueur au-dessus de la tête
      if (sim.wheeze && this.raft.visible && dt > 0 && Math.random() < dt * 9) {
        const fp = this.frog.getWorldPosition(this._fp || (this._fp = new T.Vector3()));
        P.add(fp.x + rand(-6, 6), fp.y + 30, fp.z + rand(-6, 6), rand(-40, 40), rand(40, 90), rand(-40, 40),
          { life: 0.6, size: rand(4, 6), color: '#8fd6ff', grav: 380, drag: 0.5 });
      }

      // flèche d'aide : opposée à la grenouille, plus visible quand elle souffle
      const showAim = !!this.aimHint && this.raft.visible && sim.hop <= 0;
      this.aimArrow.visible = showAim;
      if (showAim) {
        const pa = r.rot + sim.frogA + PI;
        const pulse = 0.5 + 0.5 * Math.sin(now * 6);
        const k = sim.blowing ? 1.1 : 0.95;
        this.aimArrow.position.set(r.x + Math.cos(pa) * (R + 16), wh + r.h + 4, r.y + Math.sin(pa) * (R + 16));
        this.aimArrow.rotation.set(0, -pa, 0);
        this.aimArrow.scale.setScalar(k * (1 + (sim.blowing ? 0.08 * pulse : 0)));
        this.aimFill.opacity = sim.blowing ? 1 : 0.7 + 0.25 * pulse;
        this.aimEdge.opacity = sim.blowing ? 0.85 : 0.6;
      }

      // la bouée s'écrase un peu aux chocs
      this.squash = Math.max(0, (this.squash || 0) - dt * 4);
      const sq = Math.sin(this.squash * PI * 2.5) * this.squash * 0.18;
      this.raftSpin.scale.set(1 + sq, 1 - sq, 1 + sq);

      // sillage d'écume et ronds dans l'eau
      const speed = Math.hypot(r.vx, r.vy);
      if (this.raft.visible && r.h < 2 && dt > 0) {
        const n = speed * dt * 0.22;
        for (let i = 0; i < Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i++) {
          const a = Math.atan2(-r.vy, -r.vx) + rand(-0.9, 0.9);
          P.add(r.x + Math.cos(a) * (R + 2), wh + 2, r.y + Math.sin(a) * (R + 2),
            Math.cos(a) * rand(10, 40), 0, Math.sin(a) * rand(10, 40),
            { life: rand(0.7, 1.2), size: rand(5, 9), color: '#ffffff', a: 0.75, drag: 1.5 });
        }
        this.rippleT = (this.rippleT || 0) - dt * (0.8 + speed / 120);
        if (this.rippleT <= 0) { this.rippleT = 0.55; this.ripple(r.x, r.y, R + 2); }
      }
      this.updateRipples(dt);

      this.fan.visible = sim.fanPlaced;
      if (sim.fanPlaced) {
        const fa = r.rot + sim.fanA;
        this.fan.position.set(Math.cos(fa) * (rim + 2), 12, Math.sin(fa) * (rim + 2));
        this.fan.rotation.set(0, -fa, 0);
        const on = sim.fanOn && sim.battery > 0;
        this.fan.userData.blades.rotation.x += (on ? 32 : 0) * dt;
        this.fanGlow.visible = on;
        if (sim.sync) this.fanGlowMat.color.setHSL((now * 1.5) % 1, 0.9, 0.6);
        else this.fanGlowMat.color.set('#9fd8ff');
      }

      this.shieldMesh.visible = sim.shield > 0 || (sim.invul > 0 && Math.floor(now * 12) % 2 === 0);
      this.shieldMesh.scale.setScalar(1 + Math.sin(now * 4) * 0.03);

      this.raftLight.position.set(r.x, wh + 150, r.y - 60);

      // le soleil (et son ombre) suit la bouée
      this.sun.target.position.set(r.x, wh, r.y - 200);
      this.sun.position.set(r.x - 400, wh + 1000, r.y - 200 + 350);

      if (sim.blowing && sim.popped <= 0) {
        const a = r.rot + sim.frogA;
        for (let i = 0; i < 2; i++) {
          const sp = rand(140, 200), da = rand(-0.3, 0.3);
          P.add(r.x + Math.cos(a) * (R + 6), wh + 20, r.y + Math.sin(a) * (R + 6),
            Math.cos(a + da) * sp + r.vx, rand(-10, 20), Math.sin(a + da) * sp + r.vy,
            { life: 0.45, size: rand(4, 7), color: '#ffffff', rainbow: sim.sync });
        }
      }
      if (sim.fanPlaced && sim.fanOn && sim.battery > 0 && sim.popped <= 0 && Math.random() < 0.7) {
        const a = r.rot + sim.fanA;
        P.add(r.x + Math.cos(a) * (R + 10), wh + 26, r.y + Math.sin(a) * (R + 10),
          Math.cos(a) * 160 + r.vx, rand(-5, 10), Math.sin(a) * 160 + r.vy,
          { life: 0.35, size: 3.5, color: '#bfe6ff', rainbow: sim.sync });
      }

      sim.items.forEach((it, i) => {
        const o = this.items[i];
        o.g.visible = !it.taken;
        if (it.taken) return;
        o.g.position.y = o.baseY + Math.sin(now * 3 + it.x * 0.1) * 3;
        if (o.type === 'fly') {
          o.wings.forEach((w) => { w.w.rotation.x = PI / 2 + w.s * (0.4 + Math.abs(Math.sin(now * 30 + it.y)) * 0.9); });
          o.g.rotation.y = now * 1.5;
        } else {
          o.g.rotation.y = now * (o.type === 'lotus' ? 0.8 : 1.6);
        }
      });

      L.movers.forEach((m, i) => {
        const p = CX.moverPos(m, sim.time);
        this.movers[i].position.set(p.x, CX.waterH(L, p.y) + Math.sin(now * 2 + i) * 1, p.y);
        this.movers[i].rotation.z = Math.sin(now * 1.7 + i) * 0.03;
      });
      this.whirls.forEach((c, i) => { c.rotation.y = -now * (1.8 + i * 0.1); });
      this.mines.forEach((m) => {
        m.lm.color.set(Math.sin(now * 4 + m.seed) > -0.7 ? '#ffe066' : '#8a3fd6');
        const p = CX.minePos(m.m, sim.time);
        m.g.position.set(p.x, CX.waterH(L, p.y) + 2 + Math.sin(now * 2 + m.seed) * 1.5, p.y);
        m.g.rotation.y = Math.sin(now * 0.9 + m.seed) * 1.2 + m.seed;
      });
      this.spinners.forEach((s) => { s.arm.rotation.y = -CX.spinnerAngle(s.sp, sim.time); });
      this.kelps.forEach((k, i) => { k.rotation.y = Math.sin(now * 0.8 + i) * 0.15; });
      this.bouncers.forEach((b) => {
        b.t = Math.max(0, b.t - dt * 3);
        const s = 1 + Math.sin(b.t * PI * 3) * 0.25 * b.t;
        b.g.scale.set(s, 2 - s, s);
      });
      if (this.lavaMat) this.lavaMat.color.setHSL(0.045 + Math.sin(now * 2) * 0.01, 1, 0.5 + Math.sin(now * 3) * 0.05);

      let flash = 0;
      L.geysers.forEach((gy, i) => {
        const o = this.geysers[i];
        const st = CX.geyserState(gy, sim.time);
        const near = Math.abs(gy.y - r.y) < 1400;
        if (o.kind === 'drop') {
          const warn = st.s === 'warn', active = st.s === 'active';
          o.shadowMat.opacity = warn ? 0.1 + st.k * 0.45 : active ? 0.55 : 0;
          o.ringMat.opacity = warn ? 0.35 + Math.abs(Math.sin(now * 12)) * 0.55 : active ? 0.9 : 0;
          o.obj.visible = warn || active;
          if (warn) {
            o.obj.position.y = 10 + 300 * (1 - st.k * st.k);
            o.splashed = false;
          } else if (active) {
            o.obj.position.y = 8 - st.k * 16;
            if (!o.splashed) {
              o.splashed = true;
              const wy = CX.waterH(L, gy.y);
              for (let k = 0; k < 26; k++) {
                const a = rand(0, TAU), sp = rand(60, 180);
                P.add(gy.x, wy + 4, gy.y, Math.cos(a) * sp, rand(120, 300), Math.sin(a) * sp, { life: 0.7, size: rand(4, 8), color: '#e8f6ff', grav: 700, drag: 0.8 });
              }
              if (Math.abs(gy.y - r.y) < 500) this.shake = Math.max(this.shake, 3);
            }
          }
          o.obj.rotation.y += dt * 2;
          return;
        }
        if (o.kind === 'jet') {
          const active = st.s === 'active';
          o.beam.visible = active;
          o.pipeMat.color.set(st.s === 'warn' && Math.sin(now * 16) > 0 ? '#e8262b' : '#7a8088');
          const wy = CX.waterH(L, gy.y);
          if (active) {
            const grow = Math.min(1, st.k * 6) * (st.k > 0.85 ? (1 - st.k) / 0.15 : 1);
            o.beam.scale.x = o.len * grow;
            o.beam.position.x = (gy.dir * o.len * grow) / 2;
            if (near) {
              for (let k = 0; k < 3; k++) {
                const t = Math.random() * grow;
                P.add(gy.x + gy.dir * o.len * t, wy + 12, gy.y + rand(-gy.r, gy.r) * 0.6, gy.dir * rand(200, 320), rand(0, 60), rand(-20, 20),
                  { life: 0.4, size: rand(4, 7), color: '#e8f6ff', grav: 300 });
              }
            }
          } else if (st.s === 'warn' && near && Math.random() < 0.4) {
            P.add(gy.x + gy.dir * 12, wy + 10, gy.y, gy.dir * 40, -20, 0, { life: 0.5, size: 4, color: '#cfefff', grav: 200 });
          }
          return;
        }
        if (o.kind === 'bolt') {
          o.shadowMat.opacity = st.s === 'warn' ? 0.15 + st.k * 0.4 : st.s === 'active' ? 0.6 : 0;
          o.bolt.visible = st.s === 'active' && Math.floor(now * 30) % 3 !== 0;
          if (st.s === 'active' && near) flash = Math.max(flash, 1 - st.k);
        } else {
          const active = st.s === 'active';
          const hgt = active ? (gy.kind === 'fire' ? 90 : 140) * Math.min(1, st.k * 6) * (1 - Math.max(0, st.k - 0.8) * 5) : 0;
          o.col.visible = hgt > 1;
          o.col.scale.y = Math.max(1, hgt);
          o.col.position.y = hgt / 2;
          o.coreMat.opacity = st.s === 'warn' ? 0.3 + Math.abs(Math.sin(now * 14)) * 0.6 : active ? 0.9 : 0.25;
          if (near && st.s === 'warn' && Math.random() < 0.5) {
            P.add(gy.x + rand(-gy.r, gy.r) * 0.6, CX.waterH(L, gy.y) + 2, gy.y + rand(-gy.r, gy.r) * 0.6, 0, rand(40, 90), 0,
              { life: 0.4, size: 4, color: gy.kind === 'fire' ? '#ffb02e' : '#ffffff' });
          }
          if (near && active && Math.random() < 0.9) {
            P.add(gy.x + rand(-10, 10), CX.waterH(L, gy.y) + hgt, gy.y + rand(-10, 10), rand(-60, 60), rand(20, 120), rand(-60, 60),
              { life: 0.6, size: rand(5, 9), color: gy.kind === 'fire' ? '#ffd23a' : '#ffffff', grav: gy.kind === 'fire' ? 0 : 400 });
          }
        }
      });
      this.flash = clamp(Math.max(flash, this.flash - Math.max(0, dt) * 4), 0, 1);
      this.hemi.intensity = this.hemiBase + this.flash * 1.2;

      this.flags.forEach((f, i) => {
        const done = i <= sim.cpIndex;
        if (done !== f.done) {
          f.done = done;
          f.flagMat.color.set(done ? '#ffd84a' : '#ff5a5a');
          f.lineMat.color.set(done ? '#ffd84a' : '#ffffff');
        }
        f.flag.rotation.y = PI + Math.sin(now * 3 + i) * 0.2;
      });

      if (this.ambient && dt > 0) {
        const A = this.ambient;
        const n = A.rate * dt;
        for (let i = 0; i < Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i++) {
          const x = r.x + rand(-A.spread, A.spread), z = r.y + rand(-A.spread * 1.4, A.spread * 0.4);
          const y = CX.waterH(L, z) + (A.vy < 0 ? rand(150, 320) : rand(5, 120));
          P.add(x, y, z, rand(-15, 15) + (L.theme === 'desert' ? 120 : 0), A.vy + rand(-5, 5), rand(-15, 15),
            { life: A.life, size: A.size, color: A.color, drag: 0, a: 0.8 });
        }
      }

      P.update(dt, now);
      this.updateFoam(sim, dt, now);
      this.updateFlow(r.y, now);
      this.waterMat.uniforms.time.value = now;

      this.updateCamera(sim, dt);
      this.sky.position.copy(this.camera.position);
      this.gl.render(this.scene, this.camera);
    }

    // Ronds dans l'eau qui s'agrandissent et s'effacent
    ripple(x, y, r0, strength) {
      let rp = this.ripples.find((o) => o.t <= 0);
      if (!rp) rp = this.ripples.reduce((a, b) => (a.t < b.t ? a : b));
      rp.t = 1;
      rp.r0 = r0;
      rp.k = strength || 1;
      rp.m.position.set(x, CX.waterH(this.L, y) + 1.4, y);
      rp.m.visible = true;
    }
    updateRipples(dt) {
      for (const rp of this.ripples) {
        if (rp.t <= 0) { rp.m.visible = false; continue; }
        rp.t -= dt * 0.8;
        const k = 1 - rp.t;
        rp.m.scale.setScalar(rp.r0 + k * 46 * rp.k);
        rp.m.material.opacity = Math.max(0, rp.t) * 0.5;
      }
    }

    updateFoam(sim, dt, now) {
      const L = this.L, r = sim.raft;
      const F = this.foamList;
      while (F.length < 200) F.push({ x: 0, y: 0, z: 0, life: -1, max: 1, size: 4, r: 1, g: 1, b: 1, a: 0.55 });
      for (const f of F) {
        const c = CX.currentAt(L, f.z);
        f.x += c.x * dt;
        f.z += c.y * dt;
        f.life -= dt;
        const rv = CX.riverAt(L, f.z);
        if (f.life <= 0 || f.z < r.y - 1100 || f.z > r.y + 450 || Math.abs(f.x - rv.cx) > rv.w / 2 - 8) {
          f.z = r.y + rand(-1100, 450);
          const r2 = CX.riverAt(L, f.z);
          f.x = r2.cx + rand(-0.5, 0.5) * (r2.w - 20);
          f.life = f.max = rand(1.5, 4);
          f.size = rand(3, 5);
        }
        f.y = CX.waterH(L, f.z) + 3;
      }
      this.foam.write(F, now);
    }

    snapCamera(sim) {
      this.snap = true;
      this.updateCamera(sim, 0);
    }

    // Cadrage selon l'écran : en portrait la caméra monte et recule pour voir toute la
    // largeur du fleuve ; dans les menus elle se rapproche de la grenouille.
    camRig(sim) {
      const L = this.L, r = sim.raft;
      const wh = CX.waterH(L, r.y);
      const asp = this.camera.aspect;
      const portrait = asp < 0.9;
      const mode = this.camMode || 'play';
      const fov = portrait ? 58 : asp < 1.3 ? 54 : 50;
      const tanH = Math.tan(T.MathUtils.degToRad(fov / 2)) * asp;
      let dist, pitch, ahead, lx, lift = 0;
      if (mode === 'play') {
        const rv = CX.riverAt(L, r.y);
        // demi-largeur de fleuve qu'on veut voir autour de la bouée
        const W = portrait ? clamp(rv.w / 2 + 40, 230, 300) : 360;
        dist = clamp(W / tanH, 470, 1150);
        pitch = portrait ? 0.98 : 0.66;
        ahead = portrait ? 175 : asp > 1.9 ? 95 : 140;
        // on suit la bouée, un peu ramenée vers le milieu du fleuve, et on anticipe sa vitesse
        lx = r.x * 0.7 + rv.cx * 0.3 + clamp(r.vx * 0.18, -60, 60);
        ahead += clamp(-r.vy * 0.25, -40, 90);
      } else if (mode === 'wardrobe') {
        dist = portrait ? 330 : 230;
        pitch = 0.5;
        ahead = portrait ? -95 : 0;
        lx = r.x + (portrait ? 0 : -80 * Math.min(1.6, asp / 1.4));
        lift = 10;
      } else {
        // écran titre : grenouille en gros plan, entre le logo et les boutons
        dist = portrait ? 420 : 290;
        pitch = portrait ? 0.62 : 0.5;
        ahead = portrait ? -30 : -10;
        lx = r.x;
        lift = 8;
      }
      const look = new T.Vector3(lx, wh + lift, r.y - ahead);
      const pos = new T.Vector3(lx, wh + lift + Math.sin(pitch) * dist, r.y - ahead + Math.cos(pitch) * dist);
      return { pos, look, fov };
    }

    // Position à l'écran (en px CSS) d'un point du monde, ou null s'il est derrière la caméra.
    project(x, y, h) {
      if (!this.L) return null;
      const v = new T.Vector3(x, CX.waterH(this.L, y) + (h || 0), y).project(this.camera);
      if (v.z > 1) return null;
      return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight };
    }

    updateCamera(sim, dt) {
      const rig = this.camRig(sim);
      if (this.snap || dt === 0) {
        if (dt === 0 && !this.snap) return;
        this.camPos.copy(rig.pos);
        this.camLook.copy(rig.look);
        this.camFov = rig.fov;
        this.snap = false;
      } else {
        const k = 1 - Math.exp(-(this.camMode === 'play' ? 4 : 2.5) * dt);
        this.camPos.lerp(rig.pos, k);
        this.camLook.lerp(rig.look, k);
        this.camFov = lerp(this.camFov || rig.fov, rig.fov, k);
      }
      this.fovKick = Math.max(0, (this.fovKick || 0) - dt * 14);
      // sensation de vitesse : l'angle de vue s'ouvre un peu quand la bouée file
      const speed = this.camMode === 'play' ? Math.hypot(sim.raft.vx, sim.raft.vy) : 0;
      this.speedFov = lerp(this.speedFov || 0, clamp((speed - 150) / 35, 0, 5), Math.min(1, dt * 3));
      const fov = this.camFov + this.fovKick + this.speedFov + (sim.sync ? 3 : 0);
      if (Math.abs(this.camera.fov - fov) > 0.01) {
        this.camera.fov = fov;
        this.camera.updateProjectionMatrix();
        this.updatePointScale();
      }
      // le brouillard est réglé pour la caméra en paysage : quand elle recule (portrait),
      // on le repousse d'autant, sinon les niveaux brumeux cacheraient la bouée
      if (this.scene.fog && this.th) {
        const extra = Math.max(0, this.camPos.distanceTo(this.camLook) - 520);
        this.scene.fog.near = this.th.fog[1] + extra;
        this.scene.fog.far = this.th.fog[2] + extra;
      }
      this.shake = Math.max(0, this.shake - dt * 25);
      this.camera.position.copy(this.camPos);
      if (this.shake > 0.2) this.camera.position.add(new T.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(this.shake));
      this.camera.lookAt(this.camLook);
    }
  }

  CX.Renderer = Renderer;
  CX.STYLES = [
    { id: 'lowpoly', name: 'Low-poly' },
    { id: 'doux', name: 'Doux + ombres' },
    { id: 'cartoon', name: 'Cartoon' },
  ];
})(window.CX);
