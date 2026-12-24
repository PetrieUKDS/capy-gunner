/* Bot players. They only use what a person has: the enemies on screen, the movement keys, Space and the buttons
   on the cards. Skill sets how often they re-think, how far ahead they look, how late they react and how often
   they do something daft. */
import { createGame, rng } from './sim.mjs';

export const SKILL = {
  novice:  { think: 0.40, delay: 0.30, ahead: 0.45, slip: 0.22, greed: 1.6, strikeAt: 0.35, pick: 'random' },
  average: { think: 0.25, delay: 0.20, ahead: 0.75, slip: 0.09, greed: 1.0, strikeAt: 0.6,  pick: 'mixed' },
  good:    { think: 0.14, delay: 0.12, ahead: 1.0,  slip: 0.03, greed: 0.8, strikeAt: 0.8,  pick: 'smart' },
  expert:  { think: 0.08, delay: 0.05, ahead: 1.2,  slip: 0,    greed: 0.7, strikeAt: 0.9,  pick: 'smart' }
};
const DIRS = [[0, 0]]; for (let i = 0; i < 8; i++) DIRS.push([Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
const KEYS = d => { const [x, y] = DIRS[d], k = []; if (x > 0.3) k.push('d'); if (x < -0.3) k.push('a'); if (y > 0.3) k.push('s'); if (y < -0.3) k.push('w'); return k; };

function steer(T, S, R, was = 0) {
  const G = T.G, p = G.p, hw = T.VW / 2, hh = T.VH / 2, spd = p.speed * (p.slowed ? 0.5 : 1);
  if (R() < S.slip) return Math.floor(R() * 9);
  const foes = []; for (const a of G.ants) { if (a.dead) continue; const dx = a.x - p.x, dy = a.y - p.y; if (Math.abs(dx) > hw || Math.abs(dy) > hh) continue; foes.push([dx, dy, a]); }
  const shots = G.spit.filter(s => Math.abs(s.x - p.x) < hw && Math.abs(s.y - p.y) < hh && Math.hypot(s.x - p.x, s.y - p.y) < 330);
  const goals = []; const want = (x, y, w) => { const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (Math.abs(dx) < hw && Math.abs(dy) < hh) goals.push([dx, dy, w, d]); };
  const hurt = 1 - p.hp / p.maxHp;
  for (const m of G.melons) want(m.x, m.y, 2 + 14 * hurt); for (const c of G.chests) want(c.x, c.y, 9); for (const u of G.pickups) want(u.x, u.y, 4); for (const f of G.fdrops) want(f.x, f.y, 6);
  if (G.xmark && Number.isFinite(G.xmark.x)) want(G.xmark.x, G.xmark.y, 5);
  let gx = 0, gy = 0, gw = 0; for (const g of G.gems) { const dx = g.x - p.x, dy = g.y - p.y, d = Math.hypot(dx, dy); if (d > 330 || d < 30) continue; const w = Math.min(6, g.v) / (d + 60); gx += dx / d * w; gy += dy / d * w; gw += w; }
  // how crowded each way out looks, further off: people run for the gap rather than just dodging the nearest ant
  const crowd = DIRS.map(([ux, uy], i) => { if (!i) return 0; let c = 0; for (const [dx, dy, a] of foes) { const d = Math.hypot(dx, dy) || 1; if (d > 480) continue; const cos = (dx * ux + dy * uy) / d; if (cos > 0.6) c += (cos - 0.6) * 2.5 * Math.min(1, 160 / d) * (a.boss ? 6 : 1); } return c; });
  const b = G.boss; let best = 0, bs = -1e9;
  for (let i = 0; i < 9; i++) {
    const [ux, uy] = DIRS[i]; let s = i ? 0.4 - S.ahead * 1.1 * crowd[i] : -S.ahead * Math.min(6, foes.length * 0.15); if (i && was) s += S.ahead * 1.5 * (ux * DIRS[was][0] + uy * DIRS[was][1]);
    for (const t of [0.15, 0.4, S.ahead]) {
      const x = ux * spd * t, y = uy * spd * t;
      for (const [dx, dy, a] of foes) {
        const d0 = Math.hypot(dx, dy) || 1; if (d0 > 420) continue;
        const v = (a.spd || 60) * (a.frozen > 0 ? 0 : 1) * t, k = Math.max(0, 1 - v / d0), ex = dx * k, ey = dy * k;
        const gap = Math.hypot(ex - x, ey - y) - (a.r || 14) - p.r, big = a.boss ? 6 : a.elite ? 2.5 : 1;
        if (gap < 0) s -= 9 * big; else if (gap < 95) s -= big * 3.2 * (1 - gap / 95) ** 2;
      }
      for (const q of shots) { const d = Math.hypot(q.x + q.vx * t - p.x - x, q.y + q.vy * t - p.y - y); if (d < p.r + q.r + 16) s -= 14; }
      for (const c of G.clouds) if (Math.hypot(c.x - p.x - x, c.y - p.y - y) < c.r + 14) s -= 10;
      for (const c of G.puddles) if (Math.hypot(c.x - p.x - x, (c.y - p.y - y) / 0.72) < c.r) s -= 4;
    }
    if (b && b.mx !== undefined && ['warn', 'aim', 'mark'].includes(b.st)) { const d = Math.hypot(b.mx - p.x - ux * spd * 0.6, b.my - p.y - uy * spd * 0.6); if (d < 120) s -= 22 * (1 - d / 120); }
    if (b && b.lunA !== undefined && ['aim', 'lunge'].includes(b.st)) { const px = p.x - b.x, py = p.y - b.y, side = Math.sign(px * -Math.sin(b.lunA) + py * Math.cos(b.lunA)) || 1; s += 9 * (ux * -Math.sin(b.lunA) + uy * Math.cos(b.lunA)) * side; }
    if (gw) s += S.greed * 5 * (gx * ux + gy * uy) / gw;
    for (const [dx, dy, w, d] of goals) s += S.greed * w * (dx * ux + dy * uy) / (d + 40) * Math.max(0.15, 1 - d / 500);
    if (b) { const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1, reach = p.weapon === 'pyro' ? 130 : p.weapon === 'shotgun' ? 220 : 330; if (d > reach) s += 1.2 * (dx * ux + dy * uy) / d; }
    if (s > bs) { bs = s; best = i; }
  }
  return best;
}

const GOOD = /Hair Trigger|Heavy Rounds|Overdrive|Twin Barrel|Full Metal|Akimbo|Quick Draw|Hollow|Lucky|Extra Pellets|Buckshot|Pump|High Caliber|Slick Bolt|Headhunter|Double Tap|Hotter Fuel|Napalm|Bigger Tank|More Powder|Quick Loader|Extra Tube|Cluster/;
function pick(g, S, R, opt) {
  const T = g.T, bs = [...g.$('picks').children]; if (!bs.length) return;
  const name = b => (b.querySelector('strong') || {}).textContent || '';
  if (opt.path && /path/.test(g.$('luTitle').textContent)) { const b = bs.find(x => name(x) === T.PATHS[opt.path].name); if (b) return b.click(); }
  if (opt.heavy) { const b = bs.find(x => name(x) === T.SUPERS[opt.heavy].name); if (b) return b.click(); }
  const smart = S.pick === 'smart' || (S.pick === 'mixed' && R() < 0.5); if (!smart) return bs[Math.floor(R() * bs.length)].click();
  const p = T.G.p, E = T.EVOS[p.weapon], key = E && T.PATHS[p.weapon].upg.find(u => u.id === E.key).name, gen = E && T.GENERAL.find(u => u.id === E.gen).name;
  const val = b => { const n = name(b); if (/^Evolve/.test(n)) return 100; if (n === key) return 50; if (n === gen && !p.upg[E.gen]) return 45; if (GOOD.test(n)) return 40; if (/Thick Fur|Hot Spring/.test(n)) return p.hp < p.maxHp * 0.6 ? 44 : 34; if (/Zoomies/.test(n)) return 36; if (/Warheads|Voltage|Sharper|Colder|Long Arc|Extra Tubes|Rebound|Wider/.test(n)) return 38; return 20 + R() * 5; };
  bs.map(b => [val(b), b]).sort((a, b) => b[0] - a[0])[0][1].click();
}

/* Plays one run on a game and returns what happened.
   opt: mode, skill, path, heavy, god (damage lands but never kills), maxT (seconds of game time), drawEvery (0 = never draw),
   onTick(g, i) for extra checks, skipScenes (default true) */
export function playRun(g, opt = {}) {
  const T = g.T, S = SKILL[opt.skill || 'average'], R = rng((opt.seed || 1) * 7919 + 13), maxT = opt.maxT || 3600, dt = opt.dt || 1 / 60;
  const coins0 = T.prog.coins, earned0 = T.prog.coinsEarned; if (opt.mode !== undefined || T.state !== 'play') T.start(opt.mode || 'normal');
  g.win.__god = !!opt.god;
  const G = T.G, hurtBy = {}, curve = []; let think = 0, queue = [], dir = 0, hp = G.p.hp, i = 0, hitLv = 0, stuck = 0, lastT = 0, minute = 0, lowest = 1;
  while (i++ < 60 * 60 * 90) {
    const st = T.state; if (st === 'over' || st === 'menu') break;
    if (st === 'play') {
      if (G.t >= maxT) break;
      think -= dt; if (think <= 0) { think = S.think * (0.7 + R() * 0.6); dir = steer(T, S, R, dir); queue.push([g.now + S.delay * 1000, dir]); }
      if (queue.length && queue[0][0] <= g.now) { const k = KEYS(queue.shift()[1]); T.keys.clear(); k.forEach(x => T.keys.add(x)); }
      const p = G.p; if (p.strike >= p.strikeNeed && p.strikeCd <= 0) { const n = G.ants.filter(a => !a.dead && Math.abs(a.x - p.x) < T.VW / 2 && Math.abs(a.y - p.y) < T.VH / 2).length; if ((n > 25 || G.boss || p.hp < p.maxHp * 0.4) && R() < S.strikeAt * dt * 3) T.callStrike(); }
    } else if (st === 'levelup') { if (i % 12 === 0) { hitLv++; pick(g, S, R, opt); } }
    else if (opt.skipScenes !== false && st === 'intro') T.skipIntro(); else if (opt.skipScenes !== false && st === 'bossdeath') T.skipDeath();
    else if (st === 'spring') g.click('springBtn'); else if (st === 'revive') g.click(opt.revive || 'reviveNo'); else if (st === 'paused') T.pause(false);
    g.tick(dt, !!opt.drawEvery && i % opt.drawEvery === 0);
    const p = G.p; if (p.hp < hp - 0.001) { const k = G.stats.killer; hurtBy[k] = (hurtBy[k] || 0) + hp - p.hp; }
    if (opt.god && T.state === 'play') p.hp = p.maxHp; if (opt.god) p.safeT = 0; hp = p.hp; lowest = Math.min(lowest, p.hp / p.maxHp);
    if (opt.onTick) opt.onTick(g, i); if (i % 30 === 0) g.check();
    if (G.t >= minute * 60) { curve.push({ m: minute++, lv: p.level, hp: Math.round(p.hp), maxHp: Math.round(p.maxHp), dps: Math.round(T.estDps(p)), foes: G.ants.length, kills: G.kills }); }
    if (T.state === 'play' && G.t === lastT) { if (++stuck > 600) { g.err('stuck', 'play state but the clock is not moving'); break; } } else if (G.t !== lastT) { stuck = 0; lastT = G.t; } else if (++stuck > 60 * 60) { g.err('stuck', 'nothing happened for a minute in state ' + T.state); break; }
  }
  T.keys.clear(); for (let k = 0; k < 60; k++) g.tick(dt, false);
  const p = G.p, tot = Object.values(hurtBy).reduce((a, b) => a + b, 0) || 1;
  return { mode: G.mode, skill: opt.skill || 'average', seed: opt.seed || 1, path: p.weapon, heavy: p.sw, t: +G.t.toFixed(1), died: T.state === 'over', killer: G.stats.killer, kills: G.kills, level: p.level, lap: G.lap, evo: p.evo,
    bosses: G.stats.bosses.map(b => [b.name, Math.round(b.secs)]), bossAlive: G.boss ? G.boss.kind : null, elites: G.stats.elites, chests: G.chestsOpened, friends: G.friends.length, coins: G.coins, coinsAll: T.prog.coins - coins0, coinsEarned: T.prog.coinsEarned - earned0,
    hurtBy: Object.fromEntries(Object.entries(hurtBy).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => [k, Math.round(v / tot * 100)])), dmg: G.stats.dmg, curve };
}
export async function run(opt = {}) { const g = await createGame({ seed: opt.seed || 1, prog: { runs: 5, ...(opt.prog || {}) }, ...(opt.game || {}) }); try { const r = playRun(g, opt); r.errors = g.errors; return r; } finally { g.close(); } }
