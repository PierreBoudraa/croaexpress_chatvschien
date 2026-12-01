// Plateforme d'hébergement : CrazyGames (SDK v3) ou web simple (itch.io, local).
// Sans le SDK CrazyGames, tout fonctionne : pas de pub, sauvegarde dans le navigateur.
(function (CX) {
  'use strict';

  const sdk = () => window.CrazyGames && window.CrazyGames.SDK;

  const P = {
    crazy: false, // true si le SDK CrazyGames est actif
    deviceType: null, // 'desktop' | 'tablet' | 'mobile' (donné par le SDK)
    adblock: false,
    // devient vrai dès qu'une pub a réellement démarré (les pubs sont coupées en « Basic Launch »)
    adsWorking: false,
    playing: false,
    settingsListener: null,

    async init() {
      const s = sdk();
      if (!s) return;
      try {
        await s.init();
        // 'disabled' = hors de CrazyGames : toutes les méthodes du SDK lèvent une erreur
        if (s.environment !== 'crazygames' && s.environment !== 'local') return;
        this.crazy = true;
        try {
          const info = s.user && s.user.systemInfo;
          this.deviceType = (info && info.device && info.device.type) || null;
          // langue du joueur selon CrazyGames (ex. « fr-FR ») ; le jeu retombe sur l'anglais sinon
          this.locale = (info && (info.locale || info.language)) || null;
        } catch (e) { /* info indisponible */ }
        try { this.adblock = await s.ad.hasAdblock(); } catch (e) { this.adblock = false; }
        try {
          s.game.addSettingsChangeListener(() => { if (this.settingsListener) this.settingsListener(); });
        } catch (e) { /* pas d'écouteur */ }
      } catch (e) {
        console.warn('SDK CrazyGames indisponible :', e);
        this.crazy = false;
      }
    },

    call(fn) {
      if (!this.crazy) return;
      try { fn(sdk()); } catch (e) { console.warn('SDK CrazyGames :', e); }
    },

    loadingStart() { this.call((s) => s.game.loadingStart()); },
    loadingStop() { this.call((s) => s.game.loadingStop()); },
    gameplayStart() {
      if (this.playing) return;
      this.playing = true;
      this.call((s) => s.game.gameplayStart());
    },
    gameplayStop() {
      if (!this.playing) return;
      this.playing = false;
      this.call((s) => s.game.gameplayStop());
    },
    happytime() { this.call((s) => s.game.happytime()); },
    progress(pct) { this.call((s) => s.game.reportGameCompletedPercentage(Math.round(Math.max(0, Math.min(100, pct))))); },

    // Son coupé par la plateforme (réglage CrazyGames prioritaire sur nos boutons)
    get muted() {
      if (!this.crazy) return false;
      try { return !!sdk().game.settings.muteAudio; } catch (e) { return false; }
    },
    onSettingsChange(cb) { this.settingsListener = cb; },

    // ---------- Sauvegarde ----------
    // CrazyGames : module Data (compte du joueur, synchronisé entre appareils ;
    // pour les invités, le SDK garde les données dans le navigateur).
    // Ailleurs : localStorage. Une ancienne sauvegarde locale est reprise si le cloud est vide.
    load(key) {
      let v = null;
      if (this.crazy) {
        try { v = sdk().data.getItem(key); } catch (e) { console.warn('Sauvegarde cloud illisible :', e); }
      }
      if (v === null || v === undefined) {
        try { v = localStorage.getItem(key); } catch (e) { v = null; }
      }
      return v;
    },
    save(key, value) {
      if (this.crazy) {
        try { sdk().data.setItem(key, value); } catch (e) { console.warn('Sauvegarde cloud impossible :', e); }
      }
      try { localStorage.setItem(key, value); } catch (e) { /* stockage indisponible */ }
    },

    // ---------- Publicités ----------
    // cb.started() quand la pub démarre vraiment, cb.done(ok) à la fin (ok = pub vue en entier).
    requestAd(type, cb) {
      if (!this.crazy) { cb.done(false); return; }
      let finished = false;
      const done = (ok, err) => {
        if (finished) return;
        finished = true;
        cb.done(ok, err);
      };
      try {
        sdk().ad.requestAd(type, {
          adStarted: () => { this.adsWorking = true; if (cb.started) cb.started(); },
          adFinished: () => done(true),
          adError: (err) => done(false, err),
        });
      } catch (e) {
        done(false, e);
      }
      return done;
    },
  };

  CX.Platform = P;
})(window.CX);
