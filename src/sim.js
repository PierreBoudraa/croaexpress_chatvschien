// Simulation du gameplay : aucune dépendance au rendu.
(function (CX) {
  'use strict';

  const CFG = CX.CFG;
  const { clamp, angDiff } = CX;

  class Sim {
    constructor(L) {
      this.L = L;
      this.events = [];
      this.time = 0;
      this.raft = { x: L.start.x, y: L.start.y, vx: 0, vy: 0, rot: 0, av: 0, h: 0, hv: 0 };
      this.frogA = Math.PI / 2; // en bas de la bouée => pousse vers le haut
      this.air = CFG.airMax;
      this.wheeze = false;
      this.airIdle = 0;
      this.blowing = false;
      this.hop = 0; this.hopFrom = 0; this.hopTo = 0;
      this.install = 0;
      this.hasFan = !!L.startFan;
      this.fanPlaced = !!L.startFan;
      this.fanA = Math.PI / 2;
      this.fanOn = false;
      this.battery = 100;
      this.shield = 0;
      this.invul = 0;
      this.deaths = 0;
      this.flies = 0;
      this.lotus = 0;
      this.cp = { x: L.start.x, y: L.start.y };
      this.cpIndex = -1;
      this.popped = 0;
      this.sync = false;
      this.finished = false;
      this.items = L.items.map((it) => Object.assign({}, it, { taken: false }));
      this.gCycle = L.geysers.map(() => -1);
    }

    emit(type, data) { this.events.push(Object.assign({ type }, data || {})); }
    msg(text, t) { this.emit('msg', { text, t: t || 2 }); }

    step(dt, inp) {
      const n = dt > 1 / 60 ? 2 : 1;
      for (let i = 0; i < n; i++) this._step(dt / n, inp, i === 0);
    }

    hurt(text) {
      if (this.invul > 0) return false;
      if (this.shield > 0) {
        this.shield = 0;
        this.invul = CFG.invulTime;
        this.msg(CX.t('msg.shieldLost'), 1.2);
        this.emit('shieldPop', { x: this.raft.x, y: this.raft.y });
        return false;
      }
      this.pop(text);
      return true;
    }

    pop(text) {
      const r = this.raft;
      this.popped = 1.0;
      this.deaths++;
      this.fanOn = false;
      this.msg(text, 1.6);
      this.emit('pop', { x: r.x, y: r.y });
    }

    respawn() {
      const r = this.raft;
      r.x = this.cp.x; r.y = this.cp.y;
      r.vx = r.vy = r.av = 0;
      r.rot = 0; r.h = 0; r.hv = 0;
      this.frogA = Math.PI / 2;
      this.hop = this.install = 0;
      this.air = CFG.airMax;
      this.wheeze = false;
      this.battery = Math.max(this.battery, 40);
      this.fanOn = false;
      this.popped = 0;
      this.invul = 1.0;
      this.emit('respawn');
    }

    circleBounce(x, y, rad, ovx, ovy, rest, minOut) {
      const r = this.raft;
      const dx = r.x - x, dy = r.y - y;
      const d = Math.hypot(dx, dy);
      const min = rad + CFG.R;
      if (d >= min || d < 0.001) return false;
      const nx = dx / d, ny = dy / d;
      r.x = x + nx * min;
      r.y = y + ny * min;
      const rvx = r.vx - ovx, rvy = r.vy - ovy;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        r.vx -= (1 + rest) * vn * nx;
        r.vy -= (1 + rest) * vn * ny;
        if (minOut) {
          const out = (r.vx - ovx) * nx + (r.vy - ovy) * ny;
          if (out < minOut) { r.vx += (minOut - out) * nx; r.vy += (minOut - out) * ny; }
        }
        const vt = rvx * -ny + rvy * nx;
        r.av += vt * 0.012;
        this.emit('bump', { x: x + nx * rad, y: y + ny * rad, s: -vn });
      }
      return true;
    }

    _step(dt, inp, first) {
      const r = this.raft, L = this.L;
      if (this.finished) return;
      if (this.popped > 0) {
        this.popped -= dt;
        if (this.popped <= 0) this.respawn();
        return;
      }
      this.time += dt;
      if (this.invul > 0) this.invul -= dt;
      const pressed = (k) => first && inp[k];

      if (pressed('respawn')) { this.respawn(); this.msg(CX.t('msg.respawn'), 1.2); return; }

      // --- Déplacement de la grenouille ---
      if (this.install > 0) {
        this.install -= dt;
      } else if (this.hop > 0) {
        this.hop -= dt;
        if (this.hop <= 0) { this.hop = 0; this.frogA = this.hopTo; }
      } else {
        let autoHop = false;
        if (inp.left) this.frogA -= CFG.walkSpeed * dt;
        if (inp.right) this.frogA += CFG.walkSpeed * dt;
        if (!inp.left && !inp.right && typeof inp.aim === 'number') {
          // Visée (joystick tactile ou manette) : la grenouille court se placer à l'opposé
          // de la direction voulue, ou saute si c'est de l'autre côté.
          const target = inp.aim + Math.PI - r.rot;
          const d = Math.atan2(Math.sin(target - this.frogA), Math.cos(target - this.frogA));
          if (Math.abs(d) > 2.4) autoHop = true;
          else this.frogA += clamp(d, -CFG.walkSpeed * dt, CFG.walkSpeed * dt);
        }
        if (pressed('hop') || autoHop) {
          this.emit('hop');
          this.hop = CFG.hopTime;
          this.hopFrom = this.frogA;
          this.hopTo = this.frogA + Math.PI;
        } else if (pressed('install')) {
          if (this.hasFan) {
            this.fanPlaced = true;
            this.fanA = this.frogA;
            this.install = CFG.installTime;
            this.msg(CX.t('msg.fanInstalled'), 1.5);
          } else {
            this.msg(CX.t('msg.noFan'), 1.2);
          }
        }
      }
      if (pressed('toggle')) {
        if (!this.hasFan) this.msg(CX.t('msg.noFan'), 1.2);
        else if (!this.fanPlaced) this.msg(CX.t('msg.placeFirst'), 1.4);
        else if (this.battery <= 0) this.msg(CX.t('msg.batteryEmpty'), 1.4);
        else { this.fanOn = !this.fanOn; this.emit('fan', { on: this.fanOn }); }
      }

      // --- Souffle et ventilo ---
      const frogW = r.rot + this.frogA;
      const fanW = r.rot + this.fanA;
      const busy = this.hop > 0 || this.install > 0;
      this.blowing = !!inp.blow && !busy && !this.wheeze && this.air > 0;
      const fanActive = this.fanPlaced && this.fanOn && this.battery > 0;
      this.sync = this.blowing && fanActive && angDiff(this.frogA, this.fanA) < CFG.syncAngle;
      const mult = this.sync ? CFG.syncMult : 1;
      let ax = 0, ay = 0;

      if (this.blowing) {
        ax -= Math.cos(frogW) * CFG.blowForce * mult;
        ay -= Math.sin(frogW) * CFG.blowForce * mult;
        this.air -= CFG.airDrain * dt;
        this.airIdle = 0;
        if (this.air <= 0) {
          this.air = 0;
          this.wheeze = true;
          // le message n'apparaît que de temps en temps : la jauge rouge suffit ensuite
          if (this.time - (this.wheezeMsgAt || -99) > 30) { this.wheezeMsgAt = this.time; this.msg(CX.t('msg.wheeze'), 1.6); }
          this.emit('wheeze');
        }
      } else {
        this.airIdle += dt;
        if (this.airIdle > CFG.airRegenDelay) this.air = Math.min(CFG.airMax, this.air + CFG.airRegen * dt);
        if (this.wheeze && this.air >= CFG.airWheezeUntil) this.wheeze = false;
      }

      if (this.fanPlaced && this.fanOn) {
        if (this.battery > 0) {
          ax -= Math.cos(fanW) * CFG.fanForce * mult;
          ay -= Math.sin(fanW) * CFG.fanForce * mult;
          this.battery = Math.max(0, this.battery - CFG.fanDrain * dt);
        } else {
          this.fanOn = false;
          this.msg(CX.t('msg.fanDead'), 1.6);
        }
      }

      if (pressed('burst') && !busy) {
        if (this.air >= CFG.burstCost) {
          this.air -= CFG.burstCost;
          this.airIdle = 0;
          r.vx -= Math.cos(frogW) * CFG.burstImpulse;
          r.vy -= Math.sin(frogW) * CFG.burstImpulse;
          this.emit('burst', { a: frogW });
        } else {
          this.msg(CX.t('msg.noAir'), 1.2);
        }
      }

      // --- Environnement ---
      const airborne = r.h > 0 || r.hv > 0;
      if (!airborne) {
        const c = CX.currentAt(L, r.y);
        const k = Math.min(1, L.drag * dt);
        r.vx += (c.x - r.vx) * k;
        r.vy += (c.y - r.vy) * k;
      }
      r.vx += ax * dt;
      r.vy += ay * dt;
      const wind = CX.windAt(L, r.y);
      if (wind) { r.vx += wind.x * dt; r.vy += wind.y * dt; }

      if (!airborne) {
        for (const kp of L.kelp) {
          if (Math.hypot(r.x - kp.x, r.y - kp.y) < kp.r + CFG.R * 0.5) {
            const f = Math.exp(-CFG.kelpDrag * dt);
            r.vx *= f;
            r.vy *= f;
            break;
          }
        }
        for (const wp of L.whirlpools) {
          const dx = wp.x - r.x, dy = wp.y - r.y;
          const d = Math.hypot(dx, dy);
          if (d < wp.r && d > 1) {
            const s = (1 - d / wp.r) * wp.power;
            r.vx += (dx / d * CFG.whirlPull + dy / d * CFG.whirlSpin) * s * dt;
            r.vy += (dy / d * CFG.whirlPull - dx / d * CFG.whirlSpin) * s * dt;
            r.av += 3.0 * s * dt;
          }
        }
      } else {
        r.hv -= CFG.gravity * dt;
        r.h += r.hv * dt;
        if (r.h <= 0) {
          r.h = 0;
          r.hv = 0;
          this.emit('land', { x: r.x, y: r.y });
        }
      }

      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.av *= Math.exp(-CFG.angDamp * dt);
      r.rot += r.av * dt;

      // --- Berges ---
      const rv = CX.riverAt(L, r.y);
      const bl = rv.cx - rv.w / 2, br = rv.cx + rv.w / 2;
      const deathText = L.bankDeathText ? CX.tr(L.bankDeathText) : CX.t('msg.spikes');
      if (r.x - CFG.R < bl) {
        if (CX.spikyAt(L, r.y, 'left') && this.hurt(deathText)) return;
        r.x = bl + CFG.R;
        if (r.vx < 0) { this.emit('bump', { x: bl, y: r.y, s: -r.vx }); r.av += r.vy * 0.01; r.vx = -r.vx * 0.5; }
      }
      if (r.x + CFG.R > br) {
        if (CX.spikyAt(L, r.y, 'right') && this.hurt(deathText)) return;
        r.x = br - CFG.R;
        if (r.vx > 0) { this.emit('bump', { x: br, y: r.y, s: r.vx }); r.av -= r.vy * 0.01; r.vx = -r.vx * 0.5; }
      }
      const bottom = L.river[0].y - CFG.R;
      if (r.y > bottom) {
        r.y = bottom;
        if (r.vy > 0) r.vy = -r.vy * 0.5;
      }

      // --- Obstacles (survolés si la bouée est en l'air) ---
      const low = r.h < 20;
      if (low) {
        for (const rk of L.rocks) this.circleBounce(rk.x, rk.y, rk.r, 0, 0, 0.5, 0);
        L.bouncers.forEach((b, i) => {
          if (this.circleBounce(b.x, b.y, b.r, 0, 0, 1.0, 190)) this.emit('bounce', { idx: i });
        });
        for (const m of L.movers) {
          const p = CX.moverPos(m, this.time);
          let px = p.x, py = p.y;
          if (m.axis === 'y') py = clamp(r.y, p.y - m.len / 2, p.y + m.len / 2);
          else px = clamp(r.x, p.x - m.len / 2, p.x + m.len / 2);
          this.circleBounce(px, py, m.thick, p.vx, p.vy, 0.5, 0);
        }
        for (const m of L.mines) {
          const p = CX.minePos(m, this.time);
          if (Math.hypot(r.x - p.x, r.y - p.y) < CFG.R + 14) {
            if (this.hurt(CX.t('msg.mine'))) return;
            this.circleBounce(p.x, p.y, 14, 0, 0, 1, 150);
          }
        }
        for (const sp of L.spinners) {
          const a = CX.spinnerAngle(sp, this.time);
          const cx = Math.cos(a), cy = Math.sin(a), half = sp.len / 2;
          if (sp.spiked) {
            for (const s of [-1, 1]) {
              if (Math.hypot(r.x - (sp.x + cx * half * s), r.y - (sp.y + cy * half * s)) < CFG.R + 12) {
                if (this.hurt(CX.t('msg.spinner'))) return;
              }
            }
          }
          // point de la barre le plus proche, et sa vitesse due à la rotation
          const t = clamp((r.x - sp.x) * cx + (r.y - sp.y) * cy, -half, half);
          this.circleBounce(sp.x + cx * t, sp.y + cy * t, sp.thick, -cy * t * sp.speed, cx * t * sp.speed, 0.6, 60);
          this.circleBounce(sp.x, sp.y, 12, 0, 0, 0.5, 0);
        }
      }

      // --- Geysers, éclairs, chutes d'objets, canons à eau ---
      for (let i = 0; i < L.geysers.length; i++) {
        const g = L.geysers[i];
        const st = CX.geyserState(g, this.time);
        if (st.s !== 'active') continue;
        if (g.kind === 'jet') {
          // le jet traverse toute la rivière à la hauteur du canon
          if (Math.abs(r.y - g.y) < g.r + CFG.R * 0.5) r.vx += g.dir * CFG.jetForce * dt;
          continue;
        }
        const dx = r.x - g.x, dy = r.y - g.y;
        const d = Math.hypot(dx, dy);
        if (d > g.r + CFG.R * 0.6) continue;
        if (g.kind === 'push') {
          if (this.gCycle[i] !== st.cycle && r.h < 5) {
            this.gCycle[i] = st.cycle;
            const nx = d > 1 ? dx / d : 0, ny = d > 1 ? dy / d : -1;
            r.hv = CFG.geyserLaunch;
            r.h = 0.01;
            r.vx += nx * 160;
            r.vy += ny * 160;
            this.emit('geyser', { x: g.x, y: g.y });
          }
        } else if (low) {
          const text = g.kind === 'fire' ? CX.t('msg.fire')
            : g.kind === 'drop' ? (L.dropName ? CX.t('msg.drop', CX.tr(L.dropName)) : CX.t('msg.dropAny'))
              : CX.t('msg.bolt');
          if (this.hurt(text)) return;
        }
      }

      // --- Objets ---
      for (const it of this.items) {
        if (it.taken) continue;
        const near = Math.hypot(r.x - it.x, r.y - it.y) < CFG.R + 22;
        if (!(it.type === 'fan' ? near || r.y < it.y : near)) continue;
        it.taken = true;
        if (it.type === 'fly') {
          this.flies++;
          this.air = Math.min(CFG.airMax, this.air + 30);
          this.wheeze = false;
        } else if (it.type === 'battery') {
          this.battery = Math.min(100, this.battery + 50);
          this.msg(CX.t('msg.battery'), 1.2);
        } else if (it.type === 'lotus') {
          this.lotus++;
          this.msg(CX.t('msg.lotus', this.lotus, this.lotusTotal()), 1.8);
        } else if (it.type === 'shield') {
          this.shield = 1;
          this.msg(CX.t('msg.shield'), 1.8);
        } else if (it.type === 'fan') {
          this.hasFan = true;
          this.msg(CX.t('msg.fanFound'), 2.2);
        }
        this.emit('pickup', { x: it.x, y: it.y, kind: it.type });
      }

      // --- Drapeaux et arrivée ---
      for (let i = this.cpIndex + 1; i < L.checkpoints.length; i++) {
        const cy = L.checkpoints[i];
        if (r.y < cy) {
          this.cpIndex = i;
          this.cp = { x: CX.riverAt(L, cy - 30).cx, y: cy - 30 };
          this.msg(CX.t('msg.checkpoint'), 1.2);
          this.emit('checkpoint');
        }
      }
      if (r.y < L.finishY) {
        this.finished = true;
        this.emit('finish');
      }
    }

    lotusTotal() { return this.items.filter((i) => i.type === 'lotus').length; }

    progress() {
      return clamp((this.L.start.y - this.raft.y) / (this.L.start.y - this.L.finishY), 0, 1);
    }

    hint() {
      const y = this.raft.y;
      const h = this.L.hints.find((z) => y <= z.y0 && y >= z.y1);
      return h ? h.text : '';
    }
  }

  CX.Sim = Sim;
})(window.CX);
