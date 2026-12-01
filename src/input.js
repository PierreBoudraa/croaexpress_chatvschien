// Entrées : clavier, manette et contrôles tactiles (joystick de visée et boutons).
// Clavier : Q / D (A / D en QWERTY) ou ← → font marcher la grenouille autour de la bouée,
// ESPACE souffle, MAJ gros souffle, S ou ↓ saute, E installe le ventilo, F l'allume.
(function (CX) {
  'use strict';

  const keys = {}, pressed = {};
  const tPressed = {};
  const touch = { aim: null, blow: false };
  const gestureCbs = [];
  let gestured = false;
  const pad = { prev: {} };

  function firstGesture() {
    if (gestured) return;
    gestured = true;
    gestureCbs.forEach((cb) => cb());
  }

  const BLOCK = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  window.addEventListener('keydown', (e) => {
    firstGesture();
    if (!keys[e.code]) pressed[e.code] = true;
    keys[e.code] = true;
    if (BLOCK.includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });
  window.addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    touch.blow = false;
    touch.aim = null;
  });
  window.addEventListener('pointerdown', firstGesture);

  const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window || /[?&]touch/.test(location.search);

  // ---------- Contrôles tactiles ----------
  function setupTouch() {
    const root = document.getElementById('touch');
    if (!root) return;
    document.body.classList.add('is-touch');

    // Joystick flottant : il apparaît là où le doigt se pose
    const zone = document.getElementById('t-stick-zone');
    const base = document.getElementById('t-stick');
    const knob = document.getElementById('t-knob');
    let stickId = null, ox = 0, oy = 0;
    const R = 56;
    zone.addEventListener('pointerdown', (e) => {
      if (stickId !== null) return;
      stickId = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      ox = e.clientX; oy = e.clientY;
      base.style.left = ox + 'px';
      base.style.top = oy + 'px';
      base.classList.add('on');
      knob.style.transform = 'translate(-50%,-50%)';
      e.preventDefault();
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stickId) return;
      let dx = e.clientX - ox, dy = e.clientY - oy;
      const d = Math.hypot(dx, dy);
      // le joystick suit le doigt s'il part trop loin : pas besoin de revenir au centre
      if (d > R * 1.6) {
        ox += (dx / d) * (d - R * 1.6);
        oy += (dy / d) * (d - R * 1.6);
        base.style.left = ox + 'px';
        base.style.top = oy + 'px';
        dx = e.clientX - ox; dy = e.clientY - oy;
      }
      const dd = Math.hypot(dx, dy);
      const k = dd > R ? R / dd : 1;
      knob.style.transform = 'translate(calc(-50% + ' + dx * k + 'px), calc(-50% + ' + dy * k + 'px))';
      // l'écran est aligné avec le monde : droite = +x, bas = +y
      touch.aim = dd > 14 ? Math.atan2(dy, dx) : null;
    });
    const endStick = (e) => {
      if (e.pointerId !== stickId) return;
      stickId = null;
      touch.aim = null;
      base.classList.remove('on');
    };
    zone.addEventListener('pointerup', endStick);
    zone.addEventListener('pointercancel', endStick);

    // Boutons
    root.querySelectorAll('[data-t]').forEach((btn) => {
      const name = btn.dataset.t;
      const press = (e) => {
        e.preventDefault();
        btn.classList.add('down');
        try { btn.setPointerCapture(e.pointerId); } catch (err) { /* déjà relâché */ }
        if (name === 'blow') touch.blow = true;
        else tPressed[name] = true;
        if (navigator.vibrate) { try { navigator.vibrate(12); } catch (err) { /* refusé */ } }
      };
      const release = () => {
        btn.classList.remove('down');
        if (name === 'blow') touch.blow = false;
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
    });
  }

  // ---------- Manette ----------
  // Stick gauche : choisir la direction (comme le joystick tactile) · A : souffler (maintenir)
  // X : gros souffle · B : sauter · LB : installer le ventilo · RB : l'allumer · Y : dernier drapeau
  function readPad() {
    const out = { aim: null, blow: false, burst: false, hop: false, install: false, toggle: false, respawn: false, pause: false, confirm: false, any: false };
    if (!navigator.getGamepads) return out;
    let gp = null;
    try { gp = Array.from(navigator.getGamepads()).find((g) => g && g.connected); } catch (e) { return out; }
    if (!gp) return out;
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
    let dx = Math.abs(ax) > 0.3 ? ax : 0, dy = Math.abs(ay) > 0.3 ? ay : 0;
    const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
    if (b(12)) dy = -1; if (b(13)) dy = 1; if (b(14)) dx = -1; if (b(15)) dx = 1;
    if (dx || dy) out.aim = Math.atan2(dy, dx);
    const edge = (name, v) => { const r = v && !pad.prev[name]; pad.prev[name] = v; return r; };
    out.blow = b(0) || b(7);
    out.confirm = edge('confirm', b(0));
    out.burst = edge('burst', b(2));
    out.hop = edge('hop', b(1));
    out.install = edge('install', b(4));
    out.toggle = edge('toggle', b(5));
    out.respawn = edge('respawn', b(3));
    out.pause = edge('pause', b(9));
    out.any = !!out.aim || out.blow || out.burst || out.pause;
    return out;
  }

  CX.Input = {
    isTouch,
    down: (...c) => c.some((k) => keys[k]),
    hit: (...c) => c.some((k) => pressed[k]),
    tap: (name) => !!tPressed[name],
    onFirstGesture(cb) { if (gestured) cb(); else gestureCbs.push(cb); },
    // this.isTouch peut avoir été corrigé par l'info d'appareil du SDK CrazyGames (main.js)
    init() { if (this.isTouch) setupTouch(); },
    pad: readPad,
    // Entrées de jeu combinées clavier + tactile + manette
    game() {
      const d = this.down, h = this.hit, t = this.tap;
      const p = readPad();
      return {
        left: d('KeyA', 'ArrowLeft'),
        right: d('KeyD', 'ArrowRight'),
        blow: d('Space') || touch.blow || p.blow,
        burst: h('ShiftLeft', 'ShiftRight') || t('burst') || p.burst,
        hop: h('KeyS', 'ArrowDown') || t('hop') || p.hop,
        install: h('KeyE') || t('install') || p.install,
        toggle: h('KeyF') || t('toggle') || p.toggle,
        respawn: h('KeyR') || t('respawn') || p.respawn,
        aim: touch.aim !== null ? touch.aim : p.aim,
        pausePad: p.pause,
      };
    },
    endFrame() {
      for (const k in pressed) delete pressed[k];
      for (const k in tPressed) delete tPressed[k];
    },
  };
})(window.CX);
