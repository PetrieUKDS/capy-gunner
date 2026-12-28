/* Runs the real game (../index.html, untouched) in Node: a fake clock, seeded randomness, a jsdom page and a
   canvas that draws nothing but complains about bad numbers. createGame() gives a handle with every internal
   the bots and tests need.

   const g = await createGame({ seed: 1, prog: { runs: 5 }, width: 1280, height: 720, touch: false });
   g.T.start('normal'); g.tick();            // one 60th of a second through the game's own frame()
   g.T.G, g.T.state, g.T.prog                // live run, screen, saved progress
   g.errors                                  // exceptions, NaNs and canvas misuse seen so far (deduplicated) */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const HERE = dirname(fileURLToPath(import.meta.url));
const cache = {};
export function source(file = join(HERE, '..', 'index.html')) {
  if (cache[file]) return cache[file];
  const html = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const a = html.indexOf('<script>\n(() => {'), b = html.lastIndexOf('</script>');
  let js = html.slice(a + 8, b);
  const tail = 'requestAnimationFrame(frame);\n})();'; const at = js.lastIndexOf(tail);
  if (a < 0 || at < 0) throw new Error('game script not found: has the end of index.html changed?');
  // hand the closure's internals out, just before the game starts its own loop
  const names = ['start', 'update', 'frame', 'draw', 'callStrike', 'openLevelUp', 'openSuperChoice', 'gameOver', 'pause', 'spawnBoss', 'spawnElite', 'spawnAnt', 'hitAnt', 'killAnt',
    'estDps', 'gunDps', 'damagePlayer', 'dropFriend', 'usePickup', 'shareCard', 'shareText', 'openShop', 'closeShop', 'buildShop', 'openWardrobe', 'closeWardrobe', 'openStats', 'closeStats', 'openBestiary',
    'closeBestiary', 'openAchievements', 'closeAchievements', 'openSettings', 'closeSettings', 'buildMenu', 'toMenu', 'biomeAt', 'biomeNow', 'rulesFor', 'dailyRules', 'weeklyRules', 'loadProg', 'saveProg', 'isUnlocked',
    'SHOP', 'PATHS', 'GENERAL', 'SUPERS', 'EVOS', 'BOSSES', 'SKINS', 'HATS', 'ACH', 'TYPES', 'DIFF', 'DAILY_MODS', 'JOB_POOL', 'ensureJobs', 'checkStreak', 'xpNeed', 'keys', 'joy', 'pad', 'SET', 'skipIntro', 'skipDeath', 'closeSpring', 'skipRevive', 'coinRevive', 'xpNeed'];
  const uniq = [...new Set(names)].map(n => `get ${n}() { return typeof ${n} === 'undefined' ? undefined : ${n}; }`).join(',\n');
  js = js.slice(0, at) + `__hook({ ${uniq},
    get G() { return G; }, get state() { return state; }, set state(v) { state = v; }, get prog() { return prog; }, set prog(v) { prog = v; }, get VW() { return VW; }, get VH() { return VH; }, get last() { return last; }, set last(v) { last = v; },
    peek: s => eval(s) });\n` + js.slice(at);
  const d = '  draw();\n  if (fpsMeter)'; if (!js.includes(d)) throw new Error('frame() has changed'); js = js.replace(d, '  if (!window.__skipDraw) draw();\n  if (fpsMeter)');
  const h = 'if (p.hp <= 0) { p.hp = 0; if (window.__capyReviveAd'; if (!js.includes(h)) throw new Error('damagePlayer() has changed'); js = js.replace(h, 'if (window.__god && p.hp < 1) p.hp = 1; ' + h);
  return cache[file] = { page: html.slice(0, a) + html.slice(b + 9), js };
}

export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export async function createGame(o = {}) {
  const { seed = 1, prog = null, storage = {}, width = 1280, height = 720, touch = false, date = null, file, revive = false } = o;
  const { page, js } = source(file);
  const errors = new Map(); let now = 1000, timers = [], tid = 1, rafs = [];
  const T = {};
  const err = (kind, msg) => { const k = kind + ': ' + msg, e = errors.get(k) || { kind, msg, n: 0, t: T.G ? +T.G.t.toFixed(1) : 0, state: T.state, lap: T.G && T.G.lap }; e.n++; errors.set(k, e); };
  const vc = new VirtualConsole(); // jsdom's own "not implemented" chatter is not a game bug
  const dom = new JSDOM(page.replace(/<style[\s\S]*?<\/style>/g, ''), { url: 'http://localhost/', pretendToBeVisual: false, virtualConsole: vc });
  const win = dom.window, doc = win.document;

  // a canvas context that checks its arguments and its save/restore balance
  const mkCtx = canvas => {
    let depth = 0; const state = {}; const grad = { addColorStop(p) { if (!(p >= 0 && p <= 1)) err('canvas', 'addColorStop ' + p); } };
    const site = () => (new Error().stack.split('\n').find(l => /<anonymous>|evalmachine|eval at/.test(l) && !/mkCtx|Object\.get/.test(l)) || '').trim().slice(0, 90);
    const fns = {
      save() { depth++; if (depth > 60) err('canvas', 'save() without restore()'); }, restore() { if (--depth < 0) { depth = 0; err('canvas', 'restore() without save()'); } },
      createRadialGradient(...a) { if (!a.every(Number.isFinite)) err('canvas', 'radial gradient with a bad number ' + site()); else if (a[2] < 0 || a[5] < 0) err('canvas', 'radial gradient with a negative radius ' + site()); return grad; },
      createLinearGradient(...a) { if (!a.every(Number.isFinite)) err('canvas', 'linear gradient with a bad number ' + site()); return grad; },
      createPattern() { return {}; }, measureText(t) { return { width: String(t).length * 8 }; }, getImageData(x, y, w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; }, putImageData() {}, getTransform() { return { a: 1, d: 1, e: 0, f: 0 }; },
      arc(x, y, r) { if (r < 0) err('canvas', 'arc with a negative radius ' + site()); }, ellipse(x, y, rx, ry) { if (rx < 0 || ry < 0) err('canvas', 'ellipse with a negative radius ' + site()); }, roundRect() {}, setLineDash() {}
    };
    return new Proxy(state, {
      get(s, k) {
        if (k === 'canvas') return canvas; if (k in s) return s[k];
        const f = fns[k]; if (typeof k !== 'string') return undefined;
        return s[k] = (...a) => { for (let i = 0; i < a.length; i++) if (typeof a[i] === 'number' && !Number.isFinite(a[i])) { err('canvas', `${k}() given ${a[i]} ${site()}`); break; } return f && f(...a); };
      },
      set(s, k, v) { if (typeof v === 'number' && !Number.isFinite(v)) err('canvas', `${String(k)} = ${v}`); s[k] = v; return true; }
    });
  };
  win.HTMLCanvasElement.prototype.getContext = function () { return this.__c || (this.__c = mkCtx(this)); };
  win.HTMLCanvasElement.prototype.toDataURL = () => 'data:,'; win.HTMLCanvasElement.prototype.toBlob = f => f({ size: 1 }); win.HTMLCanvasElement.prototype.setPointerCapture = () => {};
  class Img { constructor() { this.naturalWidth = this.naturalHeight = 100; this.complete = true; } decode() { return Promise.resolve(); } }

  const store = new Map(Object.entries(storage)); if (prog) store.set('capy-prog', JSON.stringify(prog));
  const localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const setT = (f, ms = 0) => { timers.push({ id: tid, at: now + ms, f }); return tid++; };
  const setI = (f, ms) => { timers.push({ id: tid, at: now + ms, f, every: ms }); return tid++; };
  const clr = id => { timers = timers.filter(t => t.id !== id); };
  const R = rng(seed), M = { random: R }; for (const k of Object.getOwnPropertyNames(Math)) if (k !== 'random') M[k] = Math[k];
  const epoch = date ? new Date(date).getTime() : new Date(2026, 11, 24, 12).getTime(); let dayShift = 0;
  class FakeDate extends Date { constructor(...a) { a.length ? super(...a) : super(epoch + now - 1000 + dayShift); } static now() { return epoch + now - 1000 + dayShift; } }
  const media = q => ({ matches: /coarse/.test(q) ? touch : false, addEventListener() {}, addListener() {} });
  const loc = { hostname: 'localhost', search: '', href: 'http://localhost/', pathname: '/' };
  const events = []; win.goatcounter = { count: e => events.push(e.path) };
  if (revive) win.__capyReviveAd = cb => setT(() => cb(true), 100);
  Object.defineProperty(win, 'devicePixelRatio', { value: 1 });
  let hook; const listen = (n, f, opt) => win.addEventListener(n, f, opt);
  const scope = { window: win, document: doc, localStorage, performance: { now: () => now }, setTimeout: setT, setInterval: setI, clearTimeout: clr, clearInterval: clr, Math: M, Date: FakeDate, matchMedia: media, location: loc,
    navigator: { userAgent: 'bot', getGamepads: () => [], clipboard: { writeText: async () => {} } }, Image: Img, requestAnimationFrame: f => { rafs.push(f); return 1; }, addEventListener: listen, scrollTo: () => {}, innerWidth: width, innerHeight: height, __hook: h => { hook = h; } };
  new Function(...Object.keys(scope), js)(...Object.values(scope));
  Object.defineProperties(T, Object.getOwnPropertyDescriptors(hook));
  await Promise.resolve();
  const runTimers = () => { for (let guard = 0; guard < 500; guard++) { let best = null; for (const t of timers) if (t.at <= now && (!best || t.at < best.at)) best = t; if (!best) return; if (best.every) best.at += best.every; else timers = timers.filter(t => t !== best); try { best.f(); } catch (e) { err('exception', (e.stack || String(e)).split('\n').slice(0, 3).join(' | ')); } } };
  const g = {
    T, win, doc, store, events, get now() { return now; }, get errors() { return [...errors.values()]; },
    $: id => doc.getElementById(id), click: id => { const b = typeof id === 'string' ? doc.getElementById(id) : id; if (!b || b.disabled) return false; b.click(); return true; },
    key(k, up) { win.dispatchEvent(new win.KeyboardEvent(up ? 'keyup' : 'keydown', { key: k, bubbles: true, cancelable: true })); },
    addDays(n) { dayShift += n * 864e5; },
    // moves the clock on and runs one frame of the game. drawEvery: 0 skips drawing (much faster), N draws every Nth frame
    tick(dt = 1 / 60, drawIt = true) {
      now += dt * 1000; runTimers(); const list = rafs; rafs = [];
      win.__skipDraw = !drawIt;
      for (const f of list) { try { f(now); } catch (e) { err('exception', (e.stack || String(e)).split('\n').slice(0, 3).join(' | ')); rafs = [f]; } }
      if (!rafs.length && list.length) rafs = list;
    },
    // looks over the live run for impossible values
    check() {
      const G = T.G, p = G && G.p; if (!p || T.state === 'menu') return;
      for (const k of ['x', 'y', 'hp', 'maxHp', 'xp', 'speed', 'dmgMul', 'rateMul', 'strike', 'level']) if (!Number.isFinite(p[k])) err('state', `player ${k} is ${p[k]}`);
      if (p.hp > p.maxHp + 0.01) err('state', `health ${p.hp} above the maximum ${p.maxHp}`);
      for (const a of G.ants) { if (!Number.isFinite(a.x + a.y) || (!a.proxy && !Number.isFinite(a.hp))) { err('state', `${a.kind || a.type || 'segment'} has a bad position or health`); break; } }
      for (const L of ['bullets', 'spit', 'gems', 'nades', 'rangs', 'parts', 'friends', 'saws', 'rockets', 'lobs']) for (const b of G[L] || []) if (b.x !== undefined && !Number.isFinite(b.x + b.y)) { err('state', `${L} has a bad position`); break; }
      if (G.ants.length > 420) err('state', 'more than 420 enemies'); if (G.parts.length > 1500) err('state', 'more than 1500 particles'); if (G.spit.length > 500) err('state', 'more than 500 enemy shots');
      if (!Number.isFinite(T.prog.coins) || T.prog.coins < 0) err('state', 'coins ' + T.prog.coins);
    },
    err, close() { win.close(); }
  };
  return g;
}
