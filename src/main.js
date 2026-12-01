// Boucle de jeu, menus, sauvegarde, sons.
(function (CX) {
  'use strict';

  // Le SDK CrazyGames (s'il est présent) doit être prêt avant de lire la sauvegarde.
  CX.Platform.init().catch(() => {}).then(() => CX.Assets.load()).then(start, start);

  function start() {
    const P = CX.Platform;
    P.loadingStart();
    const $ = (id) => document.getElementById(id);
    const $$ = (sel) => document.querySelectorAll(sel);
    const I = CX.Input;
    const A = CX.Audio;
    const MEDAL_COLORS = ['#888', '#d99a5b', '#dfe6ee', '#ffd23a'];
    const THEME_EMOJI = {
      prairie: '🌿', swamp: '🌫️', bamboo: '🎋', ice: '❄️', canal: '🏮', mushroom: '🍄',
      desert: '🌵', cave: '💎', volcano: '🌋', sky: '☁️', sunset: '🌸', quartier: '🐾',
    };

    // ---------- Sauvegarde ----------
    const SAVE_KEY = 'croa-chats-chiens-save-v1';
    const debug = /[?&]debug/.test(location.search);
    let save = { unlocked: 1, levels: {} };
    try {
      const s = JSON.parse(P.load(SAVE_KEY));
      if (s && s.levels) save = s;
    } catch (e) { /* sauvegarde illisible : on repart de zéro */ }
    // Sur CrazyGames : langue du joueur donnée par le SDK, anglais par défaut (exigence de la plateforme).
    // Ailleurs : langue du navigateur.
    const crazyLang = P.locale && /^fr/i.test(P.locale) ? 'fr' : 'en';
    save.settings = Object.assign({ style: 'cartoon', music: true, sfx: true, lang: P.crazy ? crazyLang : CX.lang }, save.settings || {});
    delete save.settings.controls; // réglage d'un essai de contrôles abandonné
    const langParam = (location.search.match(/[?&]lang=(fr|en)/) || [])[1];
    if (langParam) save.settings.lang = langParam;
    CX.setLang(save.settings.lang);
    const styleParam = (location.search.match(/[?&]style=(\w+)/) || [])[1];
    if (styleParam && CX.STYLES.some((s) => s.id === styleParam)) save.settings.style = styleParam;
    save.cosmetics = Object.assign({}, CX.DEFAULT_COSMETICS, save.cosmetics || {});
    const MAIN_COUNT = CX.LEVELS.filter((L) => !L.bonus).length;
    function writeSave() {
      P.save(SAVE_KEY, JSON.stringify(save));
    }
    function rec(id) { return save.levels[id] || null; }
    // Lotus dorés : meilleur score de chaque niveau, additionnés
    function totalLotus() {
      return Object.values(save.levels).reduce((n, r) => n + (r.lotus || 0), 0);
    }
    function maxLotus() {
      return CX.LEVELS.reduce((n, L) => n + L.items.filter((it) => it.type === 'lotus').length, 0);
    }
    // ?debug débloque tout pour la session, sans toucher à la sauvegarde
    function isUnlocked(i) {
      const L = CX.LEVELS[i];
      if (!L) return false;
      if (L.bonus) return debug || totalLotus() >= L.requiresLotus;
      return debug || i < save.unlocked;
    }
    function cosUnlocked(c) { return debug || totalLotus() >= c.need; }
    // Niveau proposé par le bouton JOUER : le premier niveau débloqué pas encore terminé
    function nextLevelToPlay() {
      for (let i = 0; i < CX.LEVELS.length; i++) {
        const L = CX.LEVELS[i];
        if (!L.bonus && isUnlocked(i) && !rec(L.id)) return i;
      }
      const bonus = CX.LEVELS.findIndex((L, i) => L.bonus && isUnlocked(i) && !rec(L.id));
      return bonus >= 0 ? bonus : Math.min(sel, CX.LEVELS.length - 1);
    }

    // ---------- Initialisation ----------
    if (P.deviceType) I.isTouch = P.deviceType !== 'desktop';
    I.init();
    CX.applyI18n();
    const renderer = new CX.Renderer($('game'), save.settings.style);
    renderer.applyCosmetics(save.cosmetics);
    // la grenouille saute de joie dans les menus ; elle coasse une fois sur trois environ
    renderer.onCheer = () => { if ((mode === 'title' || mode === 'wardrobe') && Math.random() < 0.35) A.play('croak'); };
    A.set({ music: save.settings.music, sfx: save.settings.sfx });
    let adPlaying = false;
    function applyMute() { A.setMuted(adPlaying || P.muted); }
    applyMute();
    P.onSettingsChange(applyMute);
    let song = 'menu';
    function music(name) { song = name; A.playMusic(name); }
    I.onFirstGesture(() => {
      A.init();
      A.resume();
      A.playMusic(song);
      if (I.isTouch && !P.crazy && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    });

    let mode = 'title';
    let sim = null;
    let levelIdx = 0;
    let sel = 0;
    let countdown = 0;
    let msgT = 0;
    let now = 0;
    let geyserPrev = [];
    let settingsFrom = 'title';

    const SCREENS = ['screen-title', 'screen-levels', 'screen-settings', 'screen-pause', 'screen-finish', 'screen-wardrobe'];
    function showScreen(id) {
      for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id);
      $('touch').classList.toggle('hidden', !(I.isTouch && id === null));
    }

    function loadPreview(i) {
      levelIdx = i;
      sim = new CX.Sim(CX.LEVELS[i]);
      renderer.loadLevel(CX.LEVELS[i]);
      renderer.snapCamera(sim);
    }

    let hintText = '', hintT = 0;
    function startLevel(i, opts) {
      hideTuto();
      P.gameplayStop();
      levelIdx = i;
      sel = i;
      const L = CX.LEVELS[i];
      sim = new CX.Sim(L);
      if (opts && opts.shield) sim.shield = 1;
      geyserPrev = L.geysers.map(() => 'idle');
      renderer.camMode = 'play';
      // flèche sur l'eau montrant où part la bouée : au niveau 1, pour apprendre la mécanique
      renderer.aimHint = L.id === 1;
      renderer.loadLevel(L);
      renderer.snapCamera(sim);
      mode = 'count';
      countdown = 3;
      tuto.step = 0; tuto.t = 0;
      hintText = ''; hintT = 0;
      lastLotus = 0;
      showScreen(null);
      $('hud').classList.remove('hidden');
      $('hud-intro').innerHTML = '<div class="n">' + (L.bonus ? CX.t('intro.bonus') : CX.t('intro.level', L.id)) + '</div><div class="t">' + CX.tr(L.name) + '</div><div class="d">' + CX.tr(L.desc) + '</div>';
      $('hud-intro').style.opacity = 1;
      $('hud-count').textContent = '';
      $('hud-hint').textContent = '';
      $('floaters').innerHTML = '';
      buildProgressMarks(L);
      buildLotusRow();
      $('hud-msg').style.opacity = 0;
      if (opts && opts.shield) { $('hud-msg').textContent = CX.t('msg.rewardShield'); msgT = 2.5; }
      music(L.theme);
    }

    function setMenuCamera(m) {
      renderer.camMode = m;
      renderer.aimHint = false;
    }

    function goTitle() {
      P.gameplayStop();
      mode = 'title';
      $('hud').classList.add('hidden');
      updateTitle();
      showScreen('screen-title');
      setMenuCamera('title');
      loadPreview(sel);
      music('menu');
    }

    function updateTitle() {
      const n = nextLevelToPlay();
      const L = CX.LEVELS[n];
      const played = Object.keys(save.levels).length > 0;
      $('btn-play').innerHTML = '▶ ' + (played ? (L.bonus ? CX.t('title.play') + ' · ' + CX.t('card.bonus') : CX.t('title.continue', L.id)) : CX.t('title.play'));
      $('btn-levels').innerHTML = CX.t('title.levels');
      $('btn-wardrobe').innerHTML = CX.t('wd.btn');
      updateSoundIcon();
    }

    function openLevels() {
      mode = 'levels';
      buildGrid();
      showScreen('screen-levels');
      setMenuCamera('title');
    }

    // ---------- Réglages ----------
    function seg(boxSel, items, current, onPick) {
      $$(boxSel).forEach((box) => {
        box.innerHTML = '';
        items.forEach(([id, label]) => {
          const b = document.createElement('button');
          b.textContent = label;
          b.className = id === current ? 'on' : '';
          b.addEventListener('click', () => { A.play('click'); onPick(id); });
          box.appendChild(b);
        });
      });
    }
    function buildSettings() {
      seg('.opt-lang', [['fr', 'FR'], ['en', 'EN']], CX.lang, (id) => {
        save.settings.lang = id;
        writeSave();
        CX.setLang(id);
        refreshTexts();
      });
      seg('.opt-style', CX.STYLES.map((st) => [st.id, CX.t('style.' + st.id)]), save.settings.style, (id) => {
        save.settings.style = id;
        writeSave();
        renderer.setStyle(id);
        renderer.snapCamera(sim);
        buildSettings();
      });
      $$('.opt-music').forEach((b) => {
        b.textContent = save.settings.music ? 'ON' : 'OFF';
        b.classList.toggle('on', save.settings.music);
      });
      $$('.opt-sfx').forEach((b) => {
        b.textContent = save.settings.sfx ? 'ON' : 'OFF';
        b.classList.toggle('on', save.settings.sfx);
      });
      updateSoundIcon();
    }
    function refreshTexts() {
      CX.applyI18n();
      buildSettings();
      updateTitle();
      if (mode === 'levels') buildGrid();
      if (mode === 'wardrobe') buildWardrobe();
    }
    function updateSoundIcon() {
      const on = save.settings.music || save.settings.sfx;
      const svg = '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/>' + (on
        ? '<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>'
        : '<path d="M16 9l6 6M22 9l-6 6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>') + '</svg>';
      $$('.opt-sound').forEach((b) => { b.innerHTML = svg; });
    }
    $$('.opt-music').forEach((b) => b.addEventListener('click', () => {
      save.settings.music = !save.settings.music;
      A.set({ music: save.settings.music });
      writeSave();
      buildSettings();
    }));
    $$('.opt-sfx').forEach((b) => b.addEventListener('click', () => {
      save.settings.sfx = !save.settings.sfx;
      A.set({ sfx: save.settings.sfx });
      A.play('click');
      writeSave();
      buildSettings();
    }));
    $$('.opt-sound').forEach((b) => b.addEventListener('click', () => {
      const on = !(save.settings.music || save.settings.sfx);
      save.settings.music = save.settings.sfx = on;
      A.set({ music: on, sfx: on });
      A.play('click');
      writeSave();
      buildSettings();
    }));
    function openSettings() {
      settingsFrom = mode;
      mode = 'settings';
      buildSettings();
      showScreen('screen-settings');
    }
    function closeSettings() {
      mode = settingsFrom === 'levels' ? 'levels' : 'title';
      showScreen(mode === 'levels' ? 'screen-levels' : 'screen-title');
      updateTitle();
    }

    // ---------- Menu des niveaux ----------
    function lotusDots(got, total) {
      let h = '';
      for (let k = 0; k < total; k++) h += '<span class="' + (k < got ? 'on' : 'off') + '">🦴</span>';
      return h;
    }
    let hoverTimer = 0;
    function buildGrid() {
      const grid = $('level-grid');
      grid.innerHTML = '';
      CX.LEVELS.forEach((L, i) => {
        const th = CX.THEMES[L.theme];
        const r = rec(L.id);
        const locked = !isUnlocked(i);
        const card = document.createElement('div');
        card.className = 'card' + (L.bonus ? ' bonus' : '') + (locked ? ' locked' : '') + (i === sel ? ' sel' : '');
        const total = L.items.filter((it) => it.type === 'lotus').length;
        const swatch = '<div class="swatch" style="background:linear-gradient(160deg,' + th.sky + ' 0%,' + th.fog[0] + ' 35%,' + th.water + ' 62%,' + th.ground + ' 100%)">' +
          '<span class="emo">' + (THEME_EMOJI[L.theme] || '🌊') + '</span>' +
          (L.bonus ? '' : '<div class="num">' + L.id + '</div>') +
          (r && r.medal ? '<div class="medal-dot" style="background:' + MEDAL_COLORS[r.medal] + '">★</div>' : '') +
          (locked ? '<div class="lock">🔒</div>' : '') +
          (!locked && !r ? '<div class="new">' + CX.t('card.new') + '</div>' : '') + '</div>';
        const info = '<div class="info"><span>' + (r ? '⏱ ' + CX.fmtTime(r.best) : '') + '</span><span class="lt">' + lotusDots(r ? r.lotus : 0, total) + '</span></div>';
        if (L.bonus) {
          card.innerHTML = swatch + '<div class="body"><div class="name">★ ' + CX.tr(L.name) + '</div>' +
            (locked ? '<div class="lock">🔒 ' + CX.t('card.needLotus', totalLotus(), L.requiresLotus) + '</div>' : info) + '</div>';
        } else {
          card.innerHTML = swatch + '<div class="name">' + CX.tr(L.name) + '</div>' + info;
        }
        card.addEventListener('click', () => {
          if (locked) { A.play('bump', { s: 80 }); return; }
          A.play('click');
          startLevel(i);
        });
        card.addEventListener('mouseenter', () => {
          if (!locked && sel !== i && !I.isTouch) {
            sel = i;
            grid.querySelectorAll('.card').forEach((c, k) => c.classList.toggle('sel', k === i));
            // on attend un peu : charger un niveau à chaque carte survolée ferait saccader
            clearTimeout(hoverTimer);
            hoverTimer = setTimeout(() => { if (mode === 'levels' && sel === i) loadPreview(i); }, 180);
          }
        });
        grid.appendChild(card);
      });
      $('lv-total').textContent = '🦴 ' + totalLotus() + ' / ' + maxLotus();
    }

    // ---------- Garde-robe ----------
    function buildWardrobe() {
      $('wd-total').textContent = CX.t('wd.total', totalLotus(), maxLotus());
      for (const kind of ['raft', 'hat', 'frog']) {
        const box = $('wd-' + kind);
        box.innerHTML = '';
        CX.COSMETICS[kind].forEach((c) => {
          const open = cosUnlocked(c);
          const el = document.createElement('div');
          el.className = 'wd-item' + (save.cosmetics[kind] === c.id ? ' on' : '') + (open ? '' : ' locked');
          let icon;
          if (kind === 'raft') {
            const st = Array.isArray(c.stripe) ? c.stripe : [c.stripe];
            icon = '<div class="ring" style="border-color:' + c.base + ' ' + st[0] + ' ' + c.base + ' ' + st[st.length > 1 ? 2 : 0] + '"></div>';
          } else if (kind === 'frog') {
            icon = '<div class="dot" style="background:' + c.body + '"></div>';
          } else {
            icon = c.icon;
          }
          el.innerHTML = '<div class="ic">' + icon + '</div><div>' + CX.cosName(c) + '</div>' +
            (open ? '' : '<div class="need">🔒 🦴 ' + c.need + '</div>');
          el.addEventListener('click', () => {
            if (!open) { A.play('bump', { s: 80 }); return; }
            A.play('click');
            save.cosmetics[kind] = c.id;
            writeSave();
            renderer.applyCosmetics(save.cosmetics);
            renderer.cheer = 1;
            A.play('croak');
            buildWardrobe();
          });
          box.appendChild(el);
        });
      }
    }
    function openWardrobe() {
      mode = 'wardrobe';
      buildWardrobe();
      showScreen('screen-wardrobe');
      setMenuCamera('wardrobe');
    }
    function closeWardrobe() {
      mode = 'title';
      updateTitle();
      showScreen('screen-title');
      setMenuCamera('title');
    }

    $('btn-play').addEventListener('click', () => { A.play('click'); startLevel(nextLevelToPlay()); });
    $('btn-levels').addEventListener('click', () => { A.play('click'); openLevels(); });
    $('btn-wardrobe').addEventListener('click', () => { A.play('click'); openWardrobe(); });
    $('btn-settings').addEventListener('click', () => { A.play('click'); openSettings(); });
    $('btn-pause').addEventListener('click', () => { if (mode === 'play' || mode === 'count') { A.play('click'); pause(); } });

    function buildProgressMarks(L) {
      const marks = $('prog-marks');
      marks.innerHTML = '';
      const total = L.start.y - L.finishY;
      L.checkpoints.forEach((cy) => {
        const m = document.createElement('div');
        m.className = 'mark';
        m.style.left = ((L.start.y - cy) / total) * 100 + '%';
        marks.appendChild(m);
      });
    }
    let lastLotus = 0;
    function buildLotusRow() {
      const total = sim.lotusTotal();
      let h = '';
      for (let k = 0; k < total; k++) h += '<span class="' + (k < sim.lotus ? 'on' : 'off') + (k === sim.lotus - 1 && sim.lotus > lastLotus ? ' pop' : '') + '">🦴</span>';
      $('hud-lotus').innerHTML = h;
      lastLotus = sim.lotus;
    }

    // ---------- Fin de niveau ----------
    function onFinish() {
      hideTuto();
      const L = CX.LEVELS[levelIdx];
      const t = sim.time;
      const medal = t <= L.medals.gold ? 3 : t <= L.medals.silver ? 2 : 1;
      const prev = rec(L.id);
      const isBest = !!prev && t < prev.best;
      const lotusBefore = totalLotus();
      save.levels[L.id] = {
        best: prev ? Math.min(prev.best, t) : t,
        medal: Math.max(prev ? prev.medal : 0, medal),
        lotus: Math.max(prev ? prev.lotus : 0, sim.lotus),
      };
      if (!L.bonus) save.unlocked = Math.max(save.unlocked, Math.min(MAIN_COUNT, levelIdx + 2));
      writeSave();
      mode = 'finish';
      P.gameplayStop();
      reportProgress();
      $('fin-medal').className = 'medal-badge m' + medal;
      $('fin-medal').textContent = '★';
      $('fin-medal-name').textContent = CX.t('fin.medalName', CX.t('medal.' + medal));
      $('fin-medal-name').style.color = MEDAL_COLORS[medal];
      $('fin-time').textContent = '⏱ ' + CX.fmtTime(t);
      $('fin-record').classList.toggle('hidden', !isBest);
      let lh = '';
      for (let k = 0; k < sim.lotusTotal(); k++) {
        lh += k < sim.lotus ? '<span class="on" style="animation-delay:' + (0.4 + k * 0.18) + 's">🦴</span>' : '<span class="off">🦴</span>';
      }
      $('fin-lotus').innerHTML = lh;
      $('fin-stats').innerHTML = CX.t('fin.stats', sim.flies, sim.deaths, CX.fmtTime(L.medals.gold), CX.fmtTime(L.medals.silver));
      // nouveaux cosmétiques / niveau bonus débloqués par ce run
      const lotusAfter = totalLotus();
      const news = [];
      for (const kind of ['raft', 'hat', 'frog']) {
        CX.COSMETICS[kind].forEach((c) => { if (c.need > lotusBefore && c.need <= lotusAfter) news.push(CX.cosName(c)); });
      }
      const bonusNow = CX.LEVELS.some((B) => B.bonus && B.requiresLotus > lotusBefore && B.requiresLotus <= lotusAfter);
      $('fin-unlock').innerHTML = (news.length ? CX.t('fin.unlocked', news.join(', ')) : '') +
        (bonusNow ? (news.length ? '<br>' : '') + CX.t('fin.bonusUnlocked') : '');
      // célébration seulement pour les grands moments
      const allLotusFirstTime = sim.lotus === sim.lotusTotal() && sim.lotusTotal() > 0 && (!prev || prev.lotus < sim.lotus);
      if (bonusNow || L.bonus || allLotusFirstTime) P.happytime();
      const last = !isUnlocked(levelIdx + 1);
      const rb = $('btn-reward');
      rewardOffered = rewardAvailable();
      rb.classList.toggle('hidden', !rewardOffered);
      rb.textContent = CX.t(last ? 'ad.rewardReplay' : 'ad.rewardNext');
      $('btn-next').innerHTML = CX.t(last ? 'fin.back' : 'fin.next');
      // laisse une seconde pour voir la bouée passer la ligne et les confettis
      setTimeout(() => { if (mode === 'finish') { showScreen('screen-finish'); A.play('lotus'); } }, 900);
    }

    $$('[data-act]').forEach((b) => {
      b.addEventListener('click', () => { A.play('click'); act(b.dataset.act); });
    });
    function act(a) {
      if (a === 'resume') {
        // une pause prise pendant le compte à rebours reprend le compte à rebours
        mode = pausedFrom === 'count' ? 'count' : 'play';
        showScreen(null);
        if (mode === 'play') P.gameplayStart();
      }
      else if (a === 'restart') {
        // pub « entre deux niveaux » seulement depuis l'écran d'arrivée
        if (mode === 'finish') midgameThen(() => startLevel(levelIdx));
        else startLevel(levelIdx);
      }
      else if (a === 'menu') goTitle();
      else if (a === 'levels') { goTitle(); openLevels(); }
      else if (a === 'backTitle') { mode = 'title'; updateTitle(); showScreen('screen-title'); }
      else if (a === 'next') {
        if (isUnlocked(levelIdx + 1)) { sel = levelIdx + 1; midgameThen(() => startLevel(levelIdx + 1)); } else { goTitle(); openLevels(); }
      } else if (a === 'reward') {
        watchRewarded();
      } else if (a === 'closeWardrobe') {
        closeWardrobe();
      } else if (a === 'closeSettings') {
        closeSettings();
      }
    }
    // ---------- Publicités (actives seulement sur CrazyGames) ----------
    const REWARD_COOLDOWN = 180; // secondes entre deux pubs récompensées
    let lastReward = -Infinity;
    function rewardAvailable() {
      // bouton visible seulement si les pubs marchent vraiment (jamais un bouton qui ne fait rien)
      return P.crazy && P.adsWorking && !P.adblock && now - lastReward > REWARD_COOLDOWN;
    }
    // Affiche une pub puis continue. Le jeu est bloqué et muet pendant la pub.
    function runAd(type, then) {
      if (!P.crazy) { then(false); return; }
      mode = 'ad';
      P.gameplayStop();
      $('ad-overlay').classList.remove('hidden');
      let over = false;
      const finish = (ok) => {
        if (over) return;
        over = true;
        clearTimeout(guard);
        adPlaying = false;
        applyMute();
        $('ad-overlay').classList.add('hidden');
        then(ok);
      };
      // si le SDK ignore la demande (pub trop rapprochée), on ne reste pas bloqué
      let started = false;
      const guard = setTimeout(() => { if (!started) finish(false); }, 4000);
      P.requestAd(type, {
        started: () => { started = true; adPlaying = true; applyMute(); },
        done: (ok) => finish(ok),
      });
    }
    // Règle CrazyGames : pas de pub « entre deux niveaux » combinée à une offre de vidéo récompensée.
    // Si l'écran d'arrivée propose la vidéo (bouclier), on passe au niveau suivant sans autre pub.
    let rewardOffered = false;
    function midgameThen(next) {
      if (rewardOffered) { rewardOffered = false; next(); return; }
      runAd('midgame', () => next());
    }
    function watchRewarded() {
      if (!rewardAvailable()) return;
      runAd('rewarded', (ok) => {
        if (ok) {
          lastReward = now;
          const target = isUnlocked(levelIdx + 1) ? levelIdx + 1 : levelIdx;
          sel = target;
          startLevel(target, { shield: true });
        } else {
          // pas de récompense si la pub n'a pas été vue en entier
          mode = 'finish';
          $('btn-reward').classList.add('hidden');
          $('fin-unlock').textContent = CX.t('ad.none');
        }
      });
    }
    // Avancement global pour la plateforme : 10 niveaux = 90 %, niveau bonus = 10 %
    function reportProgress() {
      const main = CX.LEVELS.filter((L) => !L.bonus && rec(L.id)).length;
      const bonus = CX.LEVELS.some((L) => L.bonus && rec(L.id)) ? 10 : 0;
      P.progress((main / MAIN_COUNT) * 90 + bonus);
    }

    let pausedFrom = 'play';
    function pause() {
      hideTuto();
      pausedFrom = mode;
      mode = 'pause';
      P.gameplayStop();
      showScreen('screen-pause');
      buildSettings();
    }
    // On met en pause si le joueur change d'onglet ou d'application
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && (mode === 'play' || mode === 'count')) pause();
    });

    // ---------- Tutoriel visuel du niveau 1 (s'efface dès que le geste est fait) ----------
    // Au clavier : touches dessinées qui s'enfoncent toutes seules + icône du geste.
    // Sur écran tactile : le vrai bouton (ou le joystick) clignote avec un doigt animé dessus.
    // Pas de phrase à lire : le guide de CrazyGames conseille de privilégier les visuels.
    const ICONS = {
      blow: '<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7" fill="none" stroke="#2a78d0" stroke-width="2.6" stroke-linecap="round"/>',
      turn: '<path d="M19 12a7 7 0 1 1-2.05-4.95" fill="none" stroke="#2f9a35" stroke-width="2.8" stroke-linecap="round"/><path d="M18.5 3.5v4.5h-4.5" fill="none" stroke="#2f9a35" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
      hop: '<path d="M3 18c2-9 16-9 18 0" fill="none" stroke="#e39a00" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="3 3.5"/><path d="M17 15l4 3 1-5" fill="none" stroke="#e39a00" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
      burst: '<path d="M2 7h11a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M2 17h9" fill="none" stroke="#e8262b" stroke-width="3" stroke-linecap="round"/><path d="M20 4l2-2M21 8h2" stroke="#e8262b" stroke-width="2.4" stroke-linecap="round"/>',
    };
    // keys : touches à montrer · anim : façon de les « appuyer » · target : contrôle tactile à montrer
    const TUTO_STEPS = [
      { icon: 'blow', keys: () => [CX.t('key.space')], anim: 'hold', target: '.tb[data-t="blow"]', touch: 'hold' },
      { icon: 'turn', keys: () => ['←', '→'], anim: 'alt', target: '#t-stick', touch: 'drag' },
      { icon: 'hop', keys: () => ['↓'], anim: 'tap', target: '.tb[data-t="hop"]', touch: 'tap' },
      { icon: 'burst', keys: () => [CX.t('key.shift')], anim: 'tap', target: '.tb[data-t="burst"]', touch: 'tap' },
    ];
    const tuto = { step: 0, t: 0, shown: -1 };
    function hideTuto() {
      tuto.shown = -1;
      document.querySelectorAll('.tuto-focus').forEach((el) => el.classList.remove('tuto-focus', 'hold', 'drag', 'tap'));
      $('tuto').classList.add('hidden');
      document.body.classList.remove('tuto-on');
    }
    function showTutoStep(i) {
      tuto.shown = i;
      document.querySelectorAll('.tuto-focus').forEach((el) => el.classList.remove('tuto-focus', 'hold', 'drag', 'tap'));
      const box = $('tuto');
      if (i >= TUTO_STEPS.length) { hideTuto(); return; }
      const st = TUTO_STEPS[i];
      const icon = '<svg viewBox="0 0 24 24" class="tuto-ico">' + ICONS[st.icon] + '</svg>';
      if (I.isTouch) {
        // l'icône seule au-dessus de la bouée, le geste est montré sur le contrôle lui-même
        $('tuto-card').innerHTML = icon;
        const el = document.querySelector(st.target);
        if (el) el.classList.add('tuto-focus', st.touch);
      } else {
        $('tuto-card').innerHTML = st.keys().map((k, n) => '<span class="kc ' + st.anim + (n ? ' k2' : '') + '">' + k + '</span>').join('') + icon;
      }
      box.classList.remove('hidden');
      document.body.classList.add('tuto-on');
    }
    function updateTuto(dt, inp) {
      const active = sim.L.id === 1 && !save.tutoDone && mode === 'play';
      if (!active) {
        if (tuto.shown !== -1) hideTuto();
        return;
      }
      if (tuto.step === 0 && sim.blowing) tuto.t += dt;
      if (tuto.step === 1 && (inp.left || inp.right || typeof inp.aim === 'number')) tuto.t += dt;
      if (tuto.step === 2 && sim.hop > 0) tuto.t = 1;
      if (tuto.step === 3 && inp.burst) tuto.t = 1;
      if (tuto.t > (tuto.step === 0 ? 1.0 : 0.5)) {
        tuto.step++;
        tuto.t = 0;
        A.play('checkpoint');
        if (tuto.step >= TUTO_STEPS.length) { save.tutoDone = true; writeSave(); }
      }
      if (tuto.shown !== tuto.step) showTutoStep(tuto.step);
    }

    // ---------- HUD ----------
    function updateHUD(dt) {
      const L = sim.L;
      const r = rec(L.id);
      $('hud-time').textContent = CX.fmtTime(sim.time);
      $('hud-best').textContent = r ? '★ ' + CX.fmtTime(r.best) : '';
      const p = sim.progress() * 100;
      $('prog-fill').style.width = p + '%';
      $('prog-frog').style.left = 'calc((100% - 22px) * ' + (p / 100) + ')';
      const marks = $('prog-marks').children;
      for (let i = 0; i < marks.length; i++) marks[i].classList.toggle('done', i <= sim.cpIndex);
      if (sim.lotus !== lastLotus) buildLotusRow();
      $('hud-deaths').textContent = sim.deaths ? '✖' + sim.deaths : '';

      const air = $('bar-air');
      air.style.width = (sim.air / CX.CFG.airMax) * 100 + '%';
      air.className = 'fill air' + (sim.wheeze ? ' wheeze' : sim.air < CX.CFG.burstCost ? ' low' : '');
      $('bar-air-label').textContent = CX.t(sim.wheeze ? 'hud.wheeze' : 'hud.air');
      $('burst-mark').style.left = (CX.CFG.burstCost / CX.CFG.airMax) * 100 + '%';
      document.body.classList.toggle('no-fan', !sim.hasFan);
      const fanOn = sim.fanPlaced && sim.fanOn && sim.battery > 0;
      $('bar-fan').style.width = sim.battery + '%';
      $('bar-fan').className = 'fill fan' + (fanOn ? ' on' : '');
      $('fan-ico').classList.toggle('on', fanOn);
      $('bar-fan-label').textContent = CX.t('hud.fan', fanOn ? 'ON' : (sim.fanPlaced ? 'OFF' : CX.t('hud.fanInstall')));
      $$('.tb[data-t="toggle"]').forEach((b) => b.classList.toggle('on', fanOn));
      $('hud-shield').classList.toggle('hidden', sim.shield <= 0);
      $('hud-turbo').classList.toggle('hidden', !sim.sync);

      // aide du tronçon : affichée 6 s puis effacée (elle revient au tronçon suivant)
      const h = mode === 'play' && sim.time > 1.2 && $('tuto').classList.contains('hidden') ? CX.tr(sim.hint()) : '';
      if (h !== hintText) {
        hintText = h;
        hintT = h ? 6.5 : 0;
        $('hud-hint').innerHTML = h; // textes du jeu uniquement ; <b> = touche dessinée
      }
      hintT -= dt;
      $('hud-hint').classList.toggle('gone', hintT <= 0);
      $('hud-msg').style.opacity = msgT > 0 ? Math.min(1, msgT * 3) : 0;
    }

    // Petits textes qui s'envolent depuis la bouée (+souffle, lotus…)
    function floater(x, y, text, cls) {
      const p = renderer.project(x, y, 30);
      if (!p) return;
      const el = document.createElement('div');
      el.className = 'floater ' + (cls || '');
      el.textContent = text;
      el.style.left = p.x + 'px';
      el.style.top = p.y + 'px';
      $('floaters').appendChild(el);
      setTimeout(() => el.remove(), 950);
    }
    function flash(color, strength) {
      const f = $('flash');
      f.style.transition = 'none';
      f.style.background = color;
      f.style.opacity = strength;
      requestAnimationFrame(() => { f.style.transition = 'opacity 0.45s ease-out'; f.style.opacity = 0; });
    }

    const PICKUP_SFX = { fly: 'fly', battery: 'battery', lotus: 'lotus', shield: 'shield', fan: 'lotus' };
    const PICKUP_TXT = { fly: ['+💨', 'blue'], battery: ['+🔋', 'green'], lotus: ['🦴', 'gold'], shield: ['◈', 'blue'], fan: ['🌀', 'gold'] };
    function handleEvents() {
      for (const e of sim.events) {
        switch (e.type) {
          case 'msg':
            $('hud-msg').textContent = e.text;
            msgT = e.t;
            break;
          case 'finish': A.play('finish'); A.play('croak'); flash('#ffffff', 0.5); onFinish(); break;
          case 'pickup': {
            A.play(PICKUP_SFX[e.kind] || 'fly');
            const pt = PICKUP_TXT[e.kind];
            if (pt) floater(e.x, e.y, pt[0], pt[1]);
            break;
          }
          case 'land': A.play('splash'); break;
          case 'hop': A.play('hop'); break;
          case 'wheeze': A.play('wheeze'); break;
          case 'fan': A.play('fan'); break;
          case 'pop': flash('#ff4040', 0.35); A.play('pop', e); break;
          case 'checkpoint': floater(sim.raft.x, sim.raft.y, '✔', 'green'); A.play('checkpoint', e); break;
          case 'bump': case 'burst': case 'geyser': case 'shieldPop':
          case 'bounce': case 'respawn':
            A.play(e.type, e);
            break;
          default:
        }
      }
      renderer.handle(sim.events, sim);
      sim.events.length = 0;
    }

    // Bruit des geysers de feu et des éclairs proches quand ils se déclenchent
    function geyserSounds() {
      const L = sim.L;
      L.geysers.forEach((g, i) => {
        const st = CX.geyserState(g, sim.time).s;
        if (st === 'active' && geyserPrev[i] !== 'active' && Math.abs(g.y - sim.raft.y) < 700) {
          if (g.kind === 'fire') A.play('fire');
          else if (g.kind === 'bolt') A.play('bolt');
          else if (g.kind === 'drop') { A.play('splash'); A.play('bump', { s: 300 }); }
          else if (g.kind === 'jet') A.play('geyser');
        }
        geyserPrev[i] = st;
      });
    }

    // ---------- Boucle ----------
    const NONE = {};
    let last = performance.now();
    function driftPreview(dt) {
      sim.step(dt, NONE);
      if (sim.popped > 0 || sim.finished || sim.raft.y < sim.L.finishY + 400) loadPreview(sel);
      sim.events.length = 0;
    }
    function frame(t) {
      // le navigateur peut donner un instant légèrement passé : jamais de pas de temps négatif
      const dt = Math.max(0, Math.min(0.05, (t - last) / 1000));
      last = t;
      now += dt;
      msgT -= dt;

      if (mode === 'wardrobe') {
        if (I.hit('Backspace')) closeWardrobe();
        driftPreview(dt);
      } else if (mode === 'settings') {
        if (I.hit('Backspace')) closeSettings();
        driftPreview(dt);
      } else if (mode === 'title') {
        const pad = I.pad();
        if (I.hit('Enter', 'Space') || pad.confirm) startLevel(nextLevelToPlay());
        else if (I.hit('KeyL')) openLevels();
        else driftPreview(dt);
      } else if (mode === 'levels') {
        const n = CX.LEVELS.length;
        const cols = getComputedStyle($('level-grid')).gridTemplateColumns.split(' ').length || 5;
        let ns = sel;
        if (I.hit('ArrowRight', 'KeyD')) ns = Math.min(n - 1, sel + 1);
        if (I.hit('ArrowLeft', 'KeyA')) ns = Math.max(0, sel - 1);
        if (I.hit('ArrowDown', 'KeyS')) ns = Math.min(n - 1, sel + cols);
        if (I.hit('ArrowUp', 'KeyW')) ns = Math.max(0, sel - cols);
        if (ns !== sel && isUnlocked(ns)) { sel = ns; buildGrid(); loadPreview(sel); A.play('click'); }
        if (I.hit('Enter', 'Space') && isUnlocked(sel)) startLevel(sel);
        else if (I.hit('Backspace')) act('backTitle');
        else driftPreview(dt);
      } else if (mode === 'count') {
        const before = Math.ceil(countdown);
        countdown -= dt * 1.6;
        const c = Math.ceil(countdown);
        const hc = $('hud-count');
        if (c !== before && countdown > 0) {
          hc.textContent = String(c);
          hc.className = '';
          void hc.offsetWidth;
          hc.className = 'tick';
          A.play('count');
        }
        if (countdown <= 0) {
          mode = 'play';
          P.gameplayStart();
          A.play('go');
          hc.textContent = 'GO !';
          hc.className = 'tick go';
          setTimeout(() => { if (hc.textContent === 'GO !') hc.textContent = ''; }, 650);
          $('hud-intro').style.opacity = 0;
        }
        if (I.hit('KeyP')) pause();
        updateHUD(dt);
      } else if (mode === 'play') {
        const inp = I.game();
        if (I.hit('KeyP') || inp.pausePad) pause();
        else {
          sim.step(dt, inp);
          handleEvents();
          geyserSounds();
          updateTuto(dt, inp);
        }
        updateHUD(dt);
      } else if (mode === 'pause') {
        const pad = I.pad();
        if (I.hit('KeyP', 'Enter') || pad.pause) act('resume');
        else if (I.hit('KeyR')) act('restart');
        else if (I.hit('KeyM')) act('levels');
      } else if (mode === 'finish') {
        const pad = I.pad();
        if (I.hit('Enter', 'Space') || pad.confirm) act('next');
        else if (I.hit('KeyR')) act('restart');
        else if (I.hit('KeyM')) act('levels');
      }

      A.updateLoops(sim, mode === 'play');
      renderer.update(sim, mode === 'pause' ? 0 : dt, now);
      I.endFrame();
      requestAnimationFrame(frame);
    }

    // Accès de test, seulement avec ?debug dans l'adresse.
    if (debug) {
      window.__game = {
        get sim() { return sim; }, get mode() { return mode; }, renderer,
        start: (i) => startLevel(i), act, openLevels, openSettings, openWardrobe,
        tutoStep: (n) => { tuto.step = n; tuto.t = 0; },
        preview: (i) => { sel = i; loadPreview(i); },
        finishNow: () => { sim.raft.y = sim.L.finishY - 5; },
      };
    }

    buildSettings();
    goTitle();
    requestAnimationFrame(frame);
    P.loadingStop();
    reportProgress();
  }
})(window.CX);
