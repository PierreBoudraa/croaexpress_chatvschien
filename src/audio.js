// Sons et musiques : bruitages et musiques enregistrés (CC0, voir assets/CREDITS.md),
// avec en secours des sons et une musique générés par le code (Web Audio).
(function (CX) {
  'use strict';

  let ctx = null, master, sfxBus, musicBus, synthBus, noiseBuf;
  const samples = {}; // nom → liste de variantes décodées (ex. splash → splash1, splash2…)
  let riverSrc = null, riverGain = null;
  let blowSrc, blowFilter, blowGain, fanOsc, fanGain;
  const state = { music: true, sfx: true, muted: false };

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    sfxBus = ctx.createGain();
    sfxBus.connect(master);
    musicBus = ctx.createGain();
    musicBus.connect(master);
    // la musique générée par le code est plus forte que les morceaux enregistrés
    synthBus = ctx.createGain();
    synthBus.gain.value = 0.58;
    synthBus.connect(musicBus);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // Boucle du souffle : bruit filtré dont on monte le volume
    blowSrc = ctx.createBufferSource();
    blowSrc.buffer = noiseBuf;
    blowSrc.loop = true;
    blowFilter = ctx.createBiquadFilter();
    blowFilter.type = 'bandpass';
    blowFilter.frequency.value = 700;
    blowFilter.Q.value = 0.8;
    blowGain = ctx.createGain();
    blowGain.gain.value = 0;
    blowSrc.connect(blowFilter).connect(blowGain).connect(sfxBus);
    blowSrc.start();

    // Ronron du ventilo
    fanOsc = ctx.createOscillator();
    fanOsc.type = 'sawtooth';
    fanOsc.frequency.value = 95;
    const fanLp = ctx.createBiquadFilter();
    fanLp.type = 'lowpass';
    fanLp.frequency.value = 380;
    fanGain = ctx.createGain();
    fanGain.gain.value = 0;
    fanOsc.connect(fanLp).connect(fanGain).connect(sfxBus);
    fanOsc.start();

    // iOS peut suspendre l'audio (appel, autre appli) : on le relance au prochain toucher
    // (iOS n'accepte le démarrage du son que sur touchend / click : on relance aussi la musique)
    const wake = () => {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      if (player && track && player.paused && state.music) {
        const pr = player.play();
        if (pr && pr.catch) pr.catch(() => {});
      }
    };
    document.addEventListener('touchend', wake);
    document.addEventListener('click', wake);

    loadSamples();
    apply();
  }

  // Décode les bruitages embarqués. En attendant (ou en cas d'échec), les sons générés servent.
  function loadSamples() {
    if (!CX.Assets) return;
    for (const key of CX.Assets.keys('sfx/')) {
      const name = key.slice(4);
      const data = CX.Assets.bytes(key);
      const done = (buf) => {
        const base = name.replace(/\d+$/, '');
        (samples[base] = samples[base] || []).push(buf);
        if (name === 'river') startRiver(buf);
      };
      try {
        const pr = ctx.decodeAudioData(data.buffer, done, () => {});
        if (pr && pr.catch) pr.catch(() => {});
      } catch (e) { /* format non pris en charge : on garde les sons générés */ }
    }
  }

  // Joue un bruitage enregistré ; renvoie false s'il n'est pas (encore) disponible.
  function sample(name, vol, o) {
    if (!ctx || !state.sfx) return true;
    const list = samples[name];
    if (!list || !list.length) return false;
    o = o || {};
    const src = ctx.createBufferSource();
    src.buffer = list[Math.floor(Math.random() * list.length)];
    src.playbackRate.value = (o.rate || 1) * (1 + (Math.random() - 0.5) * (o.jitter === undefined ? 0.12 : o.jitter));
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(g).connect(sfxBus);
    src.start(ctx.currentTime + (o.delay || 0));
    return true;
  }

  // Bruit de la rivière, en boucle, plus présent pendant la partie
  function startRiver(buf) {
    if (riverSrc) return;
    riverSrc = ctx.createBufferSource();
    riverSrc.buffer = buf;
    riverSrc.loop = true;
    riverGain = ctx.createGain();
    riverGain.gain.value = 0;
    riverSrc.connect(riverGain).connect(sfxBus);
    riverSrc.start();
  }

  function apply() {
    if (!ctx) return;
    sfxBus.gain.value = state.sfx ? 1 : 0;
    musicBus.gain.value = state.music ? 0.55 : 0;
    // coupure totale : pendant une pub, ou si la plateforme demande le silence
    master.gain.value = state.muted ? 0 : 0.8;
  }

  // ---------- Briques de base ----------
  function tone(freq, dur, o) {
    if (!ctx || !state.sfx) return;
    o = o || {};
    const t0 = ctx.currentTime + (o.delay || 0);
    const osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + dur);
    const g = ctx.createGain();
    const v = o.vol === undefined ? 0.3 : o.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(o.bus || sfxBus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, o) {
    if (!ctx || !state.sfx) return;
    o = o || {};
    const t0 = ctx.currentTime + (o.delay || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = o.filter || 'lowpass';
    f.frequency.setValueAtTime(o.freq || 2000, t0);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    f.Q.value = o.q || 1;
    const g = ctx.createGain();
    const v = o.vol === undefined ? 0.4 : o.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(o.bus || sfxBus);
    src.start(t0, Math.random());
    src.stop(t0 + dur + 0.05);
  }

  // Chaque effet essaie d'abord le bruitage enregistré, sinon le son généré (SYNTH, plus bas).
  const SFX = {
    pop() { if (sample('pop', 1, { jitter: 0.05 })) sample('splash', 0.6); else SYNTH.pop(); },
    bump(e) { const v = Math.min(0.55, (e && e.s ? e.s : 100) / 300); if (!sample('bump', v)) SYNTH.bump(e); },
    splash() { if (!sample('splash', 0.75)) SYNTH.splash(); },
    fly() { if (!sample('fly', 0.55, { jitter: 0.25 })) SYNTH.fly(); },
    battery() { if (!sample('battery', 0.45)) SYNTH.battery(); },
    lotus() { if (!sample('lotus', 0.5, { jitter: 0 })) SYNTH.lotus(); },
    shield() { if (!sample('shield', 0.45)) SYNTH.shield(); },
    shieldPop() { if (!sample('shieldpop', 0.6)) SYNTH.shieldPop(); },
    fan() { if (!sample('toggle', 0.75)) SYNTH.fan(); },
    checkpoint() { if (!sample('checkpoint', 0.55, { jitter: 0 })) SYNTH.checkpoint(); },
    finish() { if (!sample('finish', 0.6, { jitter: 0 })) SYNTH.finish(); },
    burst() { if (sample('burst', 0.9)) SYNTH.thump(); else SYNTH.burst(); },
    bounce() { if (!sample('boing', 0.45)) SYNTH.bounce(); },
    geyser() { if (!sample('splash_big', 0.9)) SYNTH.geyser(); },
    click() { if (!sample('click', 0.5, { jitter: 0.05 })) SYNTH.click(); },
    croak() { if (!sample('ribbit', 0.6, { jitter: 0.08 })) SYNTH.croak(); },
    hop() { if (!sample('hop', 0.3)) SYNTH.hop(); },
    count() { SYNTH.count(); },
    go() { SYNTH.go(); },
    fire() { SYNTH.fire(); },
    bolt() { SYNTH.bolt(); },
    respawn() { SYNTH.respawn(); },
    wheeze() { SYNTH.wheeze(); },
  };

  // ---------- Effets sonores générés (secours) ----------
  const SYNTH = {
    pop() { noise(0.35, { freq: 4000, to: 250, vol: 0.9 }); tone(200, 0.25, { to: 50, type: 'square', vol: 0.15 }); },
    bump(e) { const v = Math.min(0.5, (e && e.s ? e.s : 100) / 300); tone(110, 0.15, { to: 55, vol: v }); noise(0.08, { freq: 900, vol: v * 0.6 }); },
    splash() { noise(0.45, { filter: 'bandpass', freq: 1400, to: 350, vol: 0.4 }); },
    fly() { tone(880, 0.09, { to: 1400, type: 'square', vol: 0.08 }); },
    battery() { tone(300, 0.22, { to: 1000, type: 'sawtooth', vol: 0.09 }); },
    lotus() { [660, 880, 1100, 1320, 1760].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.16, delay: i * 0.07 })); },
    shield() { tone(500, 0.35, { to: 1200, vol: 0.15 }); tone(1000, 0.35, { to: 2400, vol: 0.06, delay: 0.05 }); },
    shieldPop() { noise(0.2, { filter: 'highpass', freq: 2500, vol: 0.35 }); tone(1400, 0.3, { to: 250, vol: 0.15 }); },
    fan() { tone(240, 0.12, { to: 420, type: 'square', vol: 0.06 }); },
    checkpoint() { tone(523, 0.15, { type: 'triangle', vol: 0.2 }); tone(784, 0.3, { type: 'triangle', vol: 0.2, delay: 0.12 }); },
    finish() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i === 5 ? 0.6 : 0.18, { type: 'square', vol: 0.11, delay: i * 0.13 })); },
    count() { tone(440, 0.14, { type: 'square', vol: 0.12 }); },
    go() { tone(880, 0.4, { type: 'square', vol: 0.14 }); },
    burst() { noise(0.4, { filter: 'bandpass', freq: 500, to: 2200, vol: 0.6 }); tone(90, 0.25, { to: 45, vol: 0.35 }); },
    bounce() { tone(180, 0.28, { to: 620, vol: 0.28 }); tone(360, 0.2, { to: 900, vol: 0.06, type: 'triangle', delay: 0.04 }); },
    geyser() { noise(0.7, { filter: 'bandpass', freq: 300, to: 1800, vol: 0.45, attack: 0.05 }); },
    fire() { noise(0.6, { freq: 400, to: 1500, vol: 0.35, attack: 0.08 }); },
    bolt() { noise(0.12, { filter: 'highpass', freq: 3000, vol: 0.5 }); noise(0.9, { freq: 200, to: 60, vol: 0.6, delay: 0.05 }); },
    respawn() { tone(330, 0.12, { type: 'triangle', vol: 0.12 }); tone(495, 0.18, { type: 'triangle', vol: 0.12, delay: 0.1 }); },
    click() { tone(660, 0.05, { type: 'square', vol: 0.06 }); },
    // « Croâ ! » : deux coassements graves et râpeux
    croak() {
      [0, 0.16].forEach((d, i) => {
        tone(i ? 150 : 175, 0.13, { to: i ? 95 : 120, type: 'sawtooth', vol: 0.13, delay: d });
        noise(0.12, { filter: 'bandpass', freq: 700, q: 4, vol: 0.12, delay: d });
      });
    },
    hop() { tone(300, 0.14, { to: 700, type: 'triangle', vol: 0.1 }); },
    thump() { tone(90, 0.25, { to: 45, vol: 0.3 }); },
    wheeze() { noise(0.5, { filter: 'bandpass', freq: 900, to: 400, q: 3, vol: 0.2 }); },
  };

  // Sons continus, mis à jour à chaque image.
  function updateLoops(sim, active) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const blowing = active && sim && sim.blowing && sim.popped <= 0;
    blowGain.gain.setTargetAtTime(blowing ? (sim.sync ? 0.32 : 0.22) : 0, t, 0.04);
    blowFilter.frequency.setTargetAtTime(sim && sim.sync ? 1300 : 700, t, 0.1);
    const fanOn = active && sim && sim.fanPlaced && sim.fanOn && sim.battery > 0 && sim.popped <= 0;
    fanGain.gain.setTargetAtTime(fanOn ? 0.05 : 0, t, 0.08);
    if (riverGain) riverGain.gain.setTargetAtTime(active ? 0.22 : 0.08, t, 0.5);
  }

  // ---------- Musique ----------
  // Petit séquenceur : basse, accords en arpège, mélodie et batterie,
  // générés de façon déterministe à partir des réglages de chaque univers.
  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11],
    minor: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
  };
  const SONGS = {
    menu: { root: 60, scale: 'major', bpm: 100, prog: [0, 5, 3, 4], lead: 'triangle', seed: 7, drums: 1 },
    prairie: { root: 60, scale: 'major', bpm: 112, prog: [0, 4, 5, 3], lead: 'square', seed: 1, drums: 1 },
    swamp: { root: 57, scale: 'dorian', bpm: 88, prog: [0, 3, 0, 4], lead: 'triangle', seed: 2, drums: 0.6 },
    bamboo: { root: 62, scale: 'major', bpm: 104, prog: [0, 5, 3, 4], lead: 'triangle', seed: 3, drums: 0.8, penta: true },
    ice: { root: 64, scale: 'major', bpm: 96, prog: [0, 3, 5, 4], lead: 'sine', seed: 4, drums: 0.5 },
    canal: { root: 58, scale: 'minor', bpm: 92, prog: [0, 5, 2, 6], lead: 'square', seed: 5, drums: 0.8 },
    mushroom: { root: 65, scale: 'lydian', bpm: 100, prog: [0, 1, 0, 4], lead: 'triangle', seed: 6, drums: 0.7 },
    desert: { root: 62, scale: 'phrygian', bpm: 108, prog: [0, 1, 0, 6], lead: 'sawtooth', seed: 8, drums: 1 },
    cave: { root: 55, scale: 'minor', bpm: 80, prog: [0, 5, 3, 4], lead: 'sine', seed: 9, drums: 0.4 },
    volcano: { root: 52, scale: 'minor', bpm: 132, prog: [0, 5, 6, 4], lead: 'sawtooth', seed: 10, drums: 1.2 },
    sky: { root: 67, scale: 'major', bpm: 120, prog: [0, 4, 5, 3], lead: 'square', seed: 11, drums: 1 },
    sunset: { root: 63, scale: 'lydian', bpm: 116, prog: [0, 5, 3, 4], lead: 'triangle', seed: 12, drums: 1 },
  };

  function rng(seed) {
    let a = seed * 9973 + 12345;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function compose(song) {
    const sc = SCALES[song.scale];
    const R = rng(song.seed);
    const note = (deg, oct) => song.root + sc[((deg % 7) + 7) % 7] + 12 * (Math.floor(deg / 7) + (oct || 0));
    // 8 mesures de 8 croches ; la mélodie suit les notes des accords
    const melody = [];
    let cur = 4;
    for (let bar = 0; bar < 8; bar++) {
      const chord = song.prog[bar % 4];
      for (let s = 0; s < 8; s++) {
        const r = R();
        if (bar % 4 === 3 && s >= 6) { melody.push(null); continue; }
        if (r < 0.28) { melody.push(null); continue; }
        const strong = s % 2 === 0;
        if (strong && R() < 0.6) {
          const tones = [chord, chord + 2, chord + 4].map((d) => d + 7);
          cur = tones.reduce((b, d) => (Math.abs(d - cur) < Math.abs(b - cur) ? d : b), tones[0]);
        } else {
          cur += R() < 0.5 ? -1 : 1;
          if (R() < 0.15) cur += R() < 0.5 ? -2 : 2;
        }
        cur = Math.max(2, Math.min(12, cur));
        let deg = cur;
        if (song.penta && [3, 6].includes(((deg % 7) + 7) % 7)) deg += 1;
        melody.push(note(deg));
      }
    }
    // la seconde moitié reprend la première avec une fin différente
    for (let i = 0; i < 24; i++) melody[32 + i] = melody[i];
    return { melody, note };
  }

  let song = null, songName = null, step = 0, nextTime = 0, timer = null;

  function scheduleStep(s, t) {
    const sp = 60 / song.bpm / 2; // durée d'une croche
    const bar = Math.floor(s / 8) % 8, beat = s % 8;
    const chord = song.prog[bar % 4];
    const bus = synthBus;
    const N = song.comp.note;
    const play = (f, dur, type, vol) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g).connect(bus);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    };
    // basse
    if (beat === 0 || beat === 4) play(midi(N(chord, -2)), sp * 3.5, 'triangle', 0.32);
    if (beat === 6 && bar % 2 === 1) play(midi(N(chord + 4, -2)), sp * 1.5, 'triangle', 0.22);
    // arpège
    const arp = [chord, chord + 2, chord + 4, chord + 2];
    play(midi(N(arp[beat % 4], -1)), sp * 0.9, 'square', 0.035);
    // mélodie
    const m = song.comp.melody[(s % 64)];
    if (m) play(midi(m), sp * 1.6, song.lead, song.lead === 'sawtooth' ? 0.05 : 0.08);
    // batterie
    const dv = song.drums;
    if (dv > 0) {
      if (beat === 0 || beat === 4) {
        const o = ctx.createOscillator();
        o.frequency.setValueAtTime(150, t);
        o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.5 * dv, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        o.connect(g).connect(bus);
        o.start(t); o.stop(t + 0.2);
      }
      const hat = (vol, dur, freq, type) => {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuf;
        const f = ctx.createBiquadFilter();
        f.type = type; f.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.setValueAtTime(vol * dv, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(f).connect(g).connect(bus);
        src.start(t, Math.random());
        src.stop(t + dur + 0.02);
      };
      hat(0.06, 0.04, 7000, 'highpass');
      if (beat === 2 || beat === 6) hat(0.22, 0.12, 1800, 'bandpass');
    }
  }

  function tick() {
    if (!ctx || !song) return;
    while (nextTime < ctx.currentTime + 0.2) {
      scheduleStep(step, nextTime);
      nextTime += 60 / song.bpm / 2;
      step++;
    }
  }

  // Morceau enregistré de chaque univers (assets/music)
  const TRACK_OF = {
    menu: 'menu',
    prairie: 'adventure', bamboo: 'adventure', sunset: 'adventure',
    swamp: 'calm', ice: 'calm', cave: 'calm', canal: 'calm',
    mushroom: 'clappy', desert: 'clappy', volcano: 'clappy', sky: 'clappy', quartier: 'clappy',
  };
  // Un seul lecteur <audio> pour tous les morceaux : sur iPhone, il reste « autorisé »
  // après le premier toucher, même quand on change de morceau.
  let player = null, playerGain = null, track = null;
  function recorded(name) {
    const key = 'music/' + (TRACK_OF[name] || 'menu');
    if (!CX.Assets || !CX.Assets.has(key)) return false;
    if (track === key) return true;
    if (!player) {
      try {
        player = new Audio();
        player.loop = true;
        player.preload = 'auto';
        playerGain = ctx.createGain();
        ctx.createMediaElementSource(player).connect(playerGain).connect(musicBus);
      } catch (e) { player = null; return false; }
    }
    track = key;
    // fondu : on baisse, on change de morceau, on remonte
    playerGain.gain.cancelScheduledValues(ctx.currentTime);
    playerGain.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    setTimeout(() => {
      if (track !== key) return;
      player.src = CX.Assets.url(key);
      const pr = player.play();
      if (pr && pr.catch) pr.catch(() => {});
      playerGain.gain.cancelScheduledValues(ctx.currentTime);
      playerGain.gain.setTargetAtTime(1, ctx.currentTime, 0.3);
    }, 250);
    return true;
  }

  function playMusic(name) {
    if (!ctx) return;
    if (songName === name) return;
    songName = name;
    if (recorded(name)) { song = null; return; }
    const base = SONGS[name] || SONGS.menu;
    song = Object.assign({}, base, { comp: compose(base) });
    step = 0;
    nextTime = ctx.currentTime + 0.1;
    if (!timer) timer = setInterval(tick, 40);
  }

  function stopMusic() {
    song = null;
    songName = null;
    track = null;
    if (player) player.pause();
  }

  CX.Audio = {
    init,
    play(name, e) { if (SFX[name]) SFX[name](e); },
    updateLoops,
    playMusic,
    stopMusic,
    get music() { return state.music; },
    get sfx() { return state.sfx; },
    set(opts) { Object.assign(state, opts); apply(); },
    setMuted(m) { state.muted = !!m; apply(); },
    resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
    // état pour les tests (?debug)
    debugState() {
      return {
        ctx: ctx ? ctx.state : null, samples: Object.keys(samples).length, track,
        playing: !!(player && !player.paused), time: player ? +player.currentTime.toFixed(1) : 0, river: !!riverSrc,
      };
    },
  };
})(window.CX);
