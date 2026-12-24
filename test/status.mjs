/* Stuns and burns: each stun keeps its own look and length, ice shatters, bosses never freeze. Run: node status.mjs */
import assert from 'node:assert';
import { createGame } from './sim.mjs';
const all = { runs: 5, bosses: 99, ach: { flawless: 1, allpaths: 1, evolve: 1, nightmare: 1, sphinx: 1, octo: 1, allbosses: 1, gauntlet: 1, antlord: 1 } };
const g = await createGame({ prog: all }); const T = g.T; T.start('normal'); g.tick();
const G = T.G, p = G.p, fresh = () => { G.ants.length = 0; G.parts.length = 0; T.spawnAnt('worker', p.x + 150, p.y); const a = G.ants[0]; a.hp = a.maxHp = 1e6; return a; };
const ticks = n => { for (let i = 0; i < n; i++) { p.hp = p.maxHp; g.tick(); } };
let a = fresh(); T.usePickup('freeze'); assert.equal(a.stunK, 'ice'); assert.equal(a.frozen, 4); const x = a.x; ticks(60); assert.equal(a.x, x);
T.peek('stun')(a, 1, 'zap'); assert.equal(a.stunK, 'ice'); // ice wins, and a shorter stun never cuts it short
assert(a.frozen > 2.9); a.frozen = 0.01; G.parts.length = 0; ticks(1); assert(G.parts.some(q => q.shard)); ticks(3); assert.notEqual(a.x, x);
T.peek('stun')(a, 1, 'daze'); assert.equal(a.stunK, 'daze');
a = fresh(); p.sw = 'tesla'; p.w2 = null; T.peek('stun')(a, 0.6, 'zap'); assert.equal(a.stunK, 'zap'); p.sw = null;
a = fresh(); a.burnT = 2; a.burnDps = 60; const hp = a.hp; ticks(60); assert(hp - a.hp > 40 && a.burnT > 0.9); a.hp = 1; ticks(5); assert(a.dead);
for (const kind of ['ice', 'zap', 'daze']) for (const low of [false, true]) { T.SET.low = low; a = fresh(); T.peek('stun')(a, 1, kind); a.burnT = a.chill = 1; ticks(90); }
T.SET.low = false; T.spawnBoss(); T.skipIntro(); G.boss.burnT = G.boss.chill = 3; T.usePickup('freeze'); assert(!(G.boss.frozen > 0)); ticks(60);
assert.deepEqual(g.errors, []); console.log('stun and burn checks passed'); process.exit();
