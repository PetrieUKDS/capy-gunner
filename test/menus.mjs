/* Regression checks for the screens around a run: settings over a pause, losing focus, quitting, revives, dates, saves. Run: node menus.mjs */
import assert from 'node:assert';
import { createGame } from './sim.mjs';
const game = (prog = {}, o = {}) => createGame({ prog: { runs: 5, ...prog }, ...o });
const tap = (g, k) => { g.key(k); g.key(k, true); }, ev = (g, n) => g.win.dispatchEvent(new g.win.Event(n)), run = (g, s) => { for (let i = 0; i < s * 60; i++) { if (g.T.G) g.T.G.p.hp = g.T.G.p.maxHp; g.tick(); } };
let g = await game(), T = g.T;
T.start('normal'); run(g, 1); tap(g, 'p'); g.click('pauseSettings'); tap(g, 'p'); assert.equal(T.state, 'paused'); assert(g.$('settings').hidden && !g.$('paused').hidden);
g.click('resumeBtn'); assert.equal(T.state, 'play');
T.state = 'levelup'; ev(g, 'blur'); T.state = 'play'; g.tick(); assert.equal(T.state, 'paused', 'play must not carry on without focus'); T.pause(false); run(g, 0.1); assert.equal(T.state, 'play');
T.G.t = 605; T.G.kills = 2000; T.G.bossKills = 4; tap(g, 'p'); let c = T.prog.coins, r = T.prog.runs; g.click('quitBtn'); assert.equal(T.prog.coins - c, 240); assert.equal(T.prog.runs, r + 1); assert(T.prog.best >= 600);
for (const ad of [() => {}, () => { throw new Error('no'); }, cb => cb(false)]) { g = await game(); T = g.T; g.win.__capyReviveAd = ad; T.start('normal'); T.G.t = 60; T.G.p.safeT = 0; T.G.p.hp = 1; T.damagePlayer(9999, 'x'); assert.equal(T.state, 'revive'); g.click('reviveBtn'); for (let i = 0; i < 95; i++) g.tick(1); assert(g.click('reviveNo')); assert.equal(T.state, 'over'); }
g = await game({ streak: { last: 20261025, n: 4 } }, { date: '2026-10-26T00:10:00' }); g.T.start('normal'); assert.equal(g.T.prog.streak.n, 5);
g = await game({}, { date: '2026-12-31T23:59:00' }); T = g.T; T.start('daily'); const day = T.G.day; T.G.t = 200; for (let i = 0; i < 80; i++) { T.G.p.hp = 1e4; g.tick(1); if (T.state === 'levelup') g.click('pick0'); } T.state = 'play'; T.gameOver(); assert.equal(JSON.parse(g.store.get('capy-best-daily')).day, day); assert.equal(day, 20261231);
for (const bad of [{ shop: null }, { ach: null }, { diff: 'silly' }, { coins: 'x' }, { jobs: { day: 20261224, list: [{ id: 'gone', n: 1 }], c: {} } }, { guns: null, bag: 3 }]) { g = await game(bad, { storage: { 'capy-best': '{"time":5}' } }); g.T.start('normal'); run(g, 0.2); assert.deepEqual(g.errors, [], JSON.stringify(bad)); }
console.log('menu checks passed'); process.exit();
