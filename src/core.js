// Noyau : espace de noms, réglages, outils et constructeur de niveaux.
window.CX = window.CX || {};

(function (CX) {
  'use strict';

  CX.TAU = Math.PI * 2;
  CX.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  CX.lerp = (a, b, t) => a + (b - a) * t;
  CX.smooth = (t) => t * t * (3 - 2 * t);
  CX.angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  CX.rand = (a, b) => a + Math.random() * (b - a);
  CX.hash = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  CX.fmtTime = (t) => {
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  };

  // Réglages du gameplay (unités : px du monde, secondes).
  CX.CFG = {
    R: 34, // rayon de la bouée
    walkSpeed: 3.4, // rad/s autour de la bouée
    blowForce: 190,
    burstImpulse: 230,
    burstCost: 35,
    airMax: 100,
    airDrain: 30,
    airRegen: 24,
    airRegenDelay: 0.5,
    airWheezeUntil: 35,
    fanForce: 135,
    fanDrain: 9,
    syncMult: 1.5,
    syncAngle: 0.45,
    angDamp: 1.6,
    hopTime: 0.3,
    installTime: 0.35,
    whirlPull: 150,
    whirlSpin: 120,
    kelpDrag: 2.2,
    gravity: 1100,
    geyserLaunch: 420,
    jetForce: 330,
    geyserWarn: 1.0,
    invulTime: 1.5,
  };

  CX.LEVELS = [];

  // ---------- Fonctions de terrain partagées (physique + rendu) ----------
  CX.riverAt = function (L, y) {
    const p = L.river;
    if (y >= p[0].y) return { cx: p[0].cx, w: p[0].w };
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i], b = p[i + 1];
      if (y <= a.y && y >= b.y) {
        const t = CX.smooth((a.y - y) / (a.y - b.y));
        return { cx: CX.lerp(a.cx, b.cx, t), w: CX.lerp(a.w, b.w, t) };
      }
    }
    const l = p[p.length - 1];
    return { cx: l.cx, w: l.w };
  };

  CX.waterH = function (L, y) {
    let h = 0;
    for (const f of L.falls) {
      if (y < f.y) h -= f.h * CX.smooth(CX.clamp((f.y - y) / 90, 0, 1));
    }
    return h;
  };

  CX.currentAt = function (L, y) {
    for (const z of L.currents) if (y <= z.y0 && y >= z.y1) return z;
    return L.baseCurrent;
  };

  CX.windAt = function (L, y) {
    for (const z of L.winds) if (y <= z.y0 && y >= z.y1) return z;
    return null;
  };

  CX.spikyAt = function (L, y, side) {
    if (L.allBanksDeadly) return true;
    return L.spikyBanks.some((s) => y <= s.y0 && y >= s.y1 && (s.side === 'both' || s.side === side));
  };

  CX.moverPos = function (m, t) {
    const ph = t * m.speed + m.phase;
    const off = m.amp * Math.sin(ph);
    const v = m.amp * m.speed * Math.cos(ph);
    return m.axis === 'y'
      ? { x: m.x, y: m.y + off, vx: 0, vy: v }
      : { x: m.x + off, y: m.y, vx: v, vy: 0 };
  };

  CX.minePos = function (m, t) {
    return m.amp ? CX.moverPos(m, t) : m;
  };

  CX.spinnerAngle = function (s, t) {
    return s.phase + t * s.speed;
  };

  CX.geyserState = function (g, t) {
    const tt = t + g.offset;
    const p = ((tt % g.period) + g.period) % g.period;
    const cycle = Math.floor(tt / g.period);
    const actStart = g.period - g.dur;
    if (p >= actStart) return { s: 'active', k: (p - actStart) / g.dur, cycle };
    if (p >= actStart - CX.CFG.geyserWarn) {
      return { s: 'warn', k: (p - (actStart - CX.CFG.geyserWarn)) / CX.CFG.geyserWarn, cycle };
    }
    return { s: 'idle', k: 0, cycle };
  };

  // ---------- Constructeur de niveaux ----------
  // Le fleuve est découpé en tronçons. Les objets se placent avec
  // u (-1 = berge gauche, 1 = berge droite) et v (0 = début du tronçon, 1 = fin).
  function Segment(builder, y0, y1) {
    this.b = builder;
    this.y0 = y0;
    this.y1 = y1;
  }
  Segment.prototype.at = function (u, v, fn) {
    const self = this;
    this.b.pending.push(() => {
      const y = self.y0 - v * (self.y0 - self.y1);
      const rv = CX.riverAt(self.b.d, y);
      fn(rv.cx + (u * rv.w) / 2, y);
    });
    return this;
  };
  Segment.prototype.item = function (type, u, v) {
    return this.at(u, v, (x, y) => this.b.d.items.push({ type, x, y }));
  };
  Segment.prototype.fly = function (u, v) { return this.item('fly', u, v); };
  Segment.prototype.battery = function (u, v) { return this.item('battery', u, v); };
  Segment.prototype.lotus = function (u, v) { return this.item('lotus', u, v); };
  Segment.prototype.shield = function (u, v) { return this.item('shield', u, v); };
  Segment.prototype.fan = function (u, v) { return this.item('fan', u, v); };
  Segment.prototype.rock = function (u, v, r) {
    return this.at(u, v, (x, y) => this.b.d.rocks.push({ x, y, r: r || 30 }));
  };
  Segment.prototype.bouncer = function (u, v, r) {
    return this.at(u, v, (x, y) => this.b.d.bouncers.push({ x, y, r: r || 34 }));
  };
  // Mine fixe, ou dérivante si on donne { amp, speed, phase, axis }.
  Segment.prototype.mine = function (u, v, o) {
    return this.at(u, v, (x, y) => this.b.d.mines.push(Object.assign({ x, y, amp: 0, speed: 1, phase: 0, axis: 'x' }, o || {})));
  };
  // Tourniquet : barre qui tourne autour d'un poteau (pointes mortelles si spiked).
  Segment.prototype.spinner = function (u, v, o) {
    return this.at(u, v, (x, y) => this.b.d.spinners.push(Object.assign({
      x, y, len: 140, thick: 9, speed: 1, phase: 0, spiked: false,
    }, o || {})));
  };
  // Objet qui tombe du ciel, annoncé par une ombre sur l'eau.
  Segment.prototype.drop = function (u, v, o) {
    return this.at(u, v, (x, y) => this.b.d.geysers.push(Object.assign({
      x, y, r: 42, period: 3.6, dur: 0.45, offset: 0, kind: 'drop',
    }, o || {})));
  };
  // Canon à eau sur une berge (side = -1 gauche, 1 droite) qui pousse en travers.
  Segment.prototype.jet = function (side, v, o) {
    return this.at(side, v, (x, y) => this.b.d.geysers.push(Object.assign({
      x, y, r: 40, period: 4.5, dur: 1.2, offset: 0, kind: 'jet', dir: -side,
    }, o || {})));
  };
  Segment.prototype.whirl = function (u, v, r, power) {
    return this.at(u, v, (x, y) => this.b.d.whirlpools.push({ x, y, r: r || 160, power: power || 1 }));
  };
  Segment.prototype.kelp = function (u, v, r) {
    return this.at(u, v, (x, y) => this.b.d.kelp.push({ x, y, r: r || 70 }));
  };
  Segment.prototype.mover = function (u, v, o) {
    return this.at(u, v, (x, y) => this.b.d.movers.push(Object.assign({
      x, y, len: 150, amp: 110, speed: 1.3, phase: 0, axis: 'x', thick: 11, kind: this.b.d.moverKind,
    }, o || {})));
  };
  Segment.prototype.geyser = function (u, v, o) {
    return this.at(u, v, (x, y) => this.b.d.geysers.push(Object.assign({
      x, y, r: 50, period: 4, dur: 1.2, offset: 0, kind: 'push',
    }, o || {})));
  };
  // Raccourcis pour poser plusieurs objets d'un coup.
  Segment.prototype.flies = function (list) { list.forEach((p) => this.fly(p[0], p[1])); return this; };
  Segment.prototype.rocks = function (list) { list.forEach((p) => this.rock(p[0], p[1], p[2])); return this; };
  Segment.prototype.mines = function (list) { list.forEach((p) => this.mine(p[0], p[1], p[2])); return this; };

  function Builder(meta) {
    this.d = Object.assign({
      drag: 1.2,
      baseCurrent: { x: 0, y: -45 },
      startFan: true,
      allBanksDeadly: false,
      moverKind: 'log',
      river: [], currents: [], winds: [], spikyBanks: [], checkpoints: [],
      rocks: [], bouncers: [], mines: [], whirlpools: [], kelp: [], movers: [], spinners: [],
      geysers: [], falls: [], items: [], hints: [],
    }, meta);
    this.pending = [];
    this.y = 100;
  }
  Builder.prototype.start = function (w) {
    this.d.river.push({ y: 400, cx: 0, w }, { y: 100, cx: 0, w });
    this.d.start = { x: 0, y: 230 };
    return this;
  };
  Builder.prototype.seg = function (len, o) {
    o = o || {};
    const prev = this.d.river[this.d.river.length - 1];
    const y0 = this.y, y1 = this.y - len;
    this.d.river.push({ y: y1, cx: o.cx !== undefined ? o.cx : prev.cx, w: o.w !== undefined ? o.w : prev.w });
    if (o.fall) {
      this.d.falls.push({ y: y0, h: o.fall });
      this.d.currents.unshift({ y0, y1: y0 - 110, x: 0, y: -170 });
    }
    if (o.current) this.d.currents.push({ y0, y1, x: o.current.x, y: o.current.y });
    if (o.wind) this.d.winds.push({ y0, y1, x: o.wind.x, y: o.wind.y });
    if (o.spiky) this.d.spikyBanks.push({ y0, y1, side: o.spiky });
    // la première aide couvre aussi la zone de départ
    if (o.hint) this.d.hints.push({ y0: this.d.river.length === 3 ? 400 : y0, y1, text: o.hint });
    if (o.checkpoint) this.d.checkpoints.push(y0);
    this.y = y1;
    return new Segment(this, y0, y1);
  };
  Builder.prototype.finish = function (o) {
    this.d.finishY = this.y - 120;
    this.seg(800, o);
    for (const fn of this.pending) fn();
    this.pending = [];
    return this.d;
  };

  CX.addLevel = function (meta, build) {
    const th = CX.THEMES && CX.THEMES[meta.theme];
    if (th && th.moverKind && !meta.moverKind) meta.moverKind = th.moverKind;
    if (th && th.drop && !meta.dropName) meta.dropName = th.drop.name;
    const b = new Builder(meta);
    build(b);
    CX.LEVELS.push(b.d);
  };
})(window.CX);
