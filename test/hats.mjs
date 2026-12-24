/* Hats that should do something particular, and pop-ups that should wait their turn. Run: node hats.mjs */
import assert from 'node:assert';
import { createGame } from './sim.mjs';
const all = { runs: 5, bosses: 99, ach: { flawless: 1, allpaths: 1, evolve: 1, nightmare: 1, sphinx: 1, octo: 1, allbosses: 1, gauntlet: 1, antlord: 1 } };
const go = async hat => { const g = await createGame({ prog: { ...all, hat } }); g.T.start('normal'); assert.equal(g.T.G.hat, hat); return g; };
const run = (g, s) => { for (let i = 0; i < s * 60; i++) { g.T.G.p.hp = Math.max(g.T.G.p.hp, 50); g.tick(); if (g.T.state === 'levelup') g.click('pick0'); } };
let g = await go('crown'); run(g, 21); assert(g.T.G.chests.length >= 1 && g.T.G.hatUsed);
g = await go('laurel'); let T = g.T; run(g, 1); T.G.p.hp = 50; T.spawnElite(); const e = T.G.ants.find(a => a.elite); T.killAnt(e); assert(T.G.p.hp > 70 && T.G.vicT >= 10);
g = await go('nemes'); T = g.T; run(g, 2); T.G.cursed = { x: T.G.p.x + 1500, y: T.G.p.y, hp: 9, r: 9 }; const far = T.G.cursed; run(g, 2); assert.notEqual(T.G.cursed, far);
g = await go('cowboy'); T = g.T; T.G.toast = null; T.prog.ach = {}; T.peek("award('flawless')"); T.peek("award('evolve')"); assert(T.G.toast && T.G.toastQ.length === 1); const second = T.G.toastQ[0]; run(g, 4.3); assert.equal(T.G.toast, second);
T.G.fdrops.push({ x: T.G.p.x + 2000, y: T.G.p.y, t: 0, kind: Object.keys(T.peek('FRIENDS'))[0] }); run(g, 0.2); assert.equal(T.G.fdrops.length, 0);
assert.deepEqual(g.errors, []); console.log('hat checks passed'); process.exit();
