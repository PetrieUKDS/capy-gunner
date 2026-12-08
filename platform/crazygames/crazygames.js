// CrazyGames adapter for Capybara with a Gun. Only the CrazyGames build loads this file; the
// petrieuk.co.uk build never sees it. It starts the CrazyGames SDK, then loads game.js, and
// talks to the game through the small hook the build adds at the end of the game's closure.
(() => {
  'use strict';
  let sdk = null, game = null;
  const log = (...a) => { try { console.info('[crazygames]', ...a); } catch (e) {} };
  const call = (fn) => { if (!sdk) return; try { fn(sdk); } catch (e) { log('sdk call failed', e); } };

  // Saves: route the game's capy-* localStorage keys through the SDK data module, so progress
  // follows a signed-in CrazyGames account. Guests still end up in localStorage (the SDK does
  // that itself). If the data module is switched off or throws, fall back to plain localStorage.
  function routeSaves() {
    const P = Storage.prototype, get = P.getItem, set = P.setItem, del = P.removeItem;
    let inside = false; // the SDK may use localStorage itself; never route its own calls back to it
    const ours = (store, k) => !inside && store === window.localStorage && typeof k === 'string' && k.startsWith('capy-');
    const via = (fn, fallback) => { inside = true; try { return fn(); } catch (e) { return fallback(); } finally { inside = false; } };
    P.getItem = function (k) {
      if (!ours(this, k)) return get.call(this, k);
      return via(() => { const v = sdk.data.getItem(k); return v === null || v === undefined ? get.call(this, k) : String(v); }, () => get.call(this, k));
    };
    P.setItem = function (k, v) {
      if (!ours(this, k)) return set.call(this, k, v);
      via(() => sdk.data.setItem(k, String(v)), () => set.call(this, k, v));
    };
    P.removeItem = function (k) {
      if (!ours(this, k)) return del.call(this, k);
      via(() => sdk.data.removeItem(k), () => del.call(this, k));
    };
  }

  // Called by the game (from the hook the build adds) once the game has set itself up.
  window.__capyHook = (g) => {
    game = g;
    call(s => s.game.loadingStop());
    const PLAYING = ['play', 'intro', 'bossdeath'];
    let was = g.state, playing = false, sdkMute = false, forcedMute = false, adBusy = false, blurPause = false;

    // the platform's mute setting wins over the in-game sound button; when it is switched back off, sound
    // comes back only if it was this setting that silenced it
    const applySettings = (st) => {
      sdkMute = !!(st && st.muteAudio);
      if (!sdkMute && forcedMute) { g.muted = false; forcedMute = false; }
    };
    call(s => { applySettings(s.game.settings); s.game.addSettingsChangeListener(applySettings); });

    // A midgame ad between runs, only when the player presses "Play again" on the results screen: a natural
    // break after a death. Never on the way to the menu (CrazyGames: no ads on navigation buttons). The new
    // run is paused from the moment the ad is requested until it finishes or fails, and the sound is cut only
    // while an ad is really playing.
    function midgame() {
      if (!sdk || adBusy) return;
      let paused = false;
      const hold = () => { if (g.state === 'play') { g.pause(true); paused = true; } };
      const done = () => {
        adBusy = false;
        if (g.AC && g.AC.state === 'suspended') g.AC.resume().catch(() => {});
        if (paused && g.state === 'paused') g.pause(false);
      };
      adBusy = true; hold();
      call(s => s.ad.requestAd('midgame', {
        adStarted: () => { hold(); if (g.AC) g.AC.suspend().catch(() => {}); },
        adFinished: done,
        adError: (e) => { log('ad not shown', e && e.code); done(); },
      }));
      if (!sdk) done();
    }

    setInterval(() => {
      const now = g.state;
      if (sdkMute && !g.muted) { g.muted = true; forcedMute = true; }
      const changed = now !== was;
      if (changed && was === 'over' && now === 'play') midgame(); // the ad goes before the next run is reported
      if (changed && now === 'bossdeath') call(s => s.game.happytime());
      // The game pauses itself when the window loses focus. CrazyGames handles focus changes itself and asks
      // not to be sent gameplayStop for them, so a pause that began without focus still counts as playing.
      if (changed) blurPause = now === 'paused' && PLAYING.includes(was) && (document.hidden || !document.hasFocus());
      was = now;
      if (adBusy) return; // no gameplay events while an ad is up; the run is reported once it ends
      const nowPlaying = PLAYING.includes(now) || (now === 'paused' && blurPause);
      if (nowPlaying !== playing) { playing = nowPlaying; call(s => nowPlaying ? s.game.gameplayStart() : s.game.gameplayStop()); }
    }, 150);
  };

  // The game's "Not done yet?" revive asks the page for this. It plays a CrazyGames rewarded ad, with the
  // game's sound suspended while the ad is really playing, and reports true only when the ad finished. If no
  // ad plays (adError: unfilled, adblock, ads disabled...) it reports false: CrazyGames' rule is that a failed
  // ad must never be rewarded. The game then says no ad is available and leaves its other choices open.
  //
  // OFF for Basic Launch. Ads are disabled there, so every request would fail, and CrazyGames rejects games
  // whose rewarded buttons do nothing. Set this to true for the Full Launch build, when ads are switched on.
  const REWARDED_ADS = false;
  if (REWARDED_ADS) window.__capyReviveAd = (done) => {
    if (!sdk) { done(false); return; }
    let ac = null, settled = false;
    const finish = (ok) => { if (settled) return; settled = true; if (ac && ac.state === 'suspended') ac.resume().catch(() => {}); done(ok); };
    try {
      sdk.ad.requestAd('rewarded', {
        adStarted: () => { ac = game && game.AC; if (ac) ac.suspend().catch(() => {}); },
        adFinished: () => finish(true),
        adError: (e) => { log('rewarded ad not shown', e && e.code); finish(false); },
      });
    } catch (e) { log('rewarded ad request failed', e); finish(false); }
  };

  function loadGame() {
    const s = document.createElement('script');
    s.src = 'game.js';
    document.body.appendChild(s);
  }

  async function boot() {
    try {
      if (window.CrazyGames && window.CrazyGames.SDK) {
        const S = window.CrazyGames.SDK;
        await Promise.race([S.init(), new Promise((_, no) => setTimeout(() => no(new Error('init timeout')), 5000))]);
        if (S.environment === 'crazygames' || S.environment === 'local') sdk = S;
        log('environment', S.environment);
      }
    } catch (e) { log('SDK unavailable, running without it', e && e.message); sdk = null; }
    if (sdk) {
      routeSaves(); call(s => s.game.loadingStart());
      // CrazyGames asks games to take the device type from the SDK, not from touch detection
      try { const t = sdk.user.systemInfo.device.type; if (t) window.__cgTouch = t !== 'desktop'; } catch (e) { log('no device type from the SDK', e && e.message); }
    }
    loadGame();
  }
  boot();
})();
