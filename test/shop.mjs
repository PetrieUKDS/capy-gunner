/* Checks the coin side of the game: every shop item can be bought, does what it says and is saved; treats are used once;
   old saves still load. Run: node shop.mjs */
import assert from 'node:assert';
import { createGame } from './sim.mjs';
const click = (g, kind, id) => g.click(g.doc.querySelector(`#shopAll [data-kind="${kind}"][data-id="${id}"]`));
let g = await createGame({ prog: { runs: 5, coins: 1e6, shop: { hp: 5 }, streak: { last: 20261224, n: 1 } } }); let T = g.T;
g.click('shopBtn'); const P = T.prog;
for (const k of ['lunch', 'pilot', 'crate', 'wind']) assert(click(g, 'treat', k), k);
assert.equal(P.coins, 1e6 - 440); assert(!click(g, 'treat', 'lunch'), 'a packed treat cannot be bought twice');
const before = P.coins; for (let i = 0; i < 12; i++) click(g, 'gun', 'gunner'); assert.equal(P.guns.gunner, 10); assert.equal(before - P.coins, 11000);
for (const t of ['petals', 'bubbles', 'hearts', 'embers', 'rainbow', 'gold']) assert(click(g, 'trail', t)); assert.equal(P.trail, 'gold'); click(g, 'trail', 'gold'); assert.equal(P.trail, '');
let shopSpent = P.coins; for (let r = 0; r < 6; r++) for (const it of T.SHOP) click(g, 'shop', it.id); assert.equal(shopSpent - P.coins, 4640 - 600);
g.click('shopDone');
for (const m of ['daily', 'weekly', 'easy']) { P.bag = { lunch: 1, crate: 1 }; T.start(m); assert.deepEqual(P.bag, {}, m + ' uses the treats up'); assert.equal(T.G.chests.length, 1); }
P.bag = { lunch: 1, pilot: 1, crate: 1, wind: 1 };
T.start('normal'); assert.deepEqual(P.bag, {}); let p = T.G.p; assert.equal(p.maxHp, 180); assert.equal(p.strike, p.strikeNeed); assert.equal(T.G.chests.length, 1);
g.tick(); p.safeT = 0; p.hp = 1; T.damagePlayer(9999, 'x'); assert.equal(T.state, 'play'); assert.equal(p.hp, 90); p.safeT = 0; p.took = 0; p.hp = 1; T.damagePlayer(9999, 'x'); assert.equal(T.state, 'over'); g.tick(1); g.tick(1);
assert.match(g.$('rCoins').textContent, /^\+\d+ coins? · [\d,]+ to spend$/);
for (const t of T.peek('TRAILS')) { P.trail = t.id; T.start('normal'); T.keys.add('d'); for (let i = 0; i < 200; i++) { T.G.p.hp = 100; g.tick(); if (T.state === 'levelup') g.click('pick0'); } assert(T.G.steps.length > 5); T.keys.clear(); }
assert.deepEqual(g.errors, []);
const old = await createGame({ prog: { runs: 50, coins: 900, shop: { dmg: 5 } } }); old.click('shopBtn'); assert(click(old, 'gun', 'sniper')); assert.equal(old.T.prog.coins, 700);
const poor = await createGame({ prog: { runs: 1, coins: 0 } }); poor.click('shopBtn'); assert.equal([...poor.doc.querySelectorAll('#shopAll button:not([disabled])')].length, 0);
console.log('shop checks passed'); process.exit();
