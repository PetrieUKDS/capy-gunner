/* Balance check for the challenges: plays every daily twist and every weekly pair, and reports how strong the build is
   on reaching the second area. node challenge.mjs --mode daily|weekly --skill good --shop max --n 2 [--maxT 720] [--file x.html] */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createGame } from './sim.mjs';
import { playRun } from './bots.mjs';
import { fmt, med } from './swarm.mjs';
if (!isMainThread && workerData === 2) parentPort.on('message', async j => {
  if (!j) process.exit(0);
  const g = await createGame({ seed: j.seed, date: j.date, file: j.file, prog: { runs: 5, best: 700, shop: j.shop } }), T = g.T, R = { area2: null, gunMax: null, evo: null };
  const built = () => { const p = T.G.p, P = T.PATHS[p.weapon], sum = o => Object.values(o).reduce((a, b) => a + b, 0), cap = u => u.reduce((a, x) => a + x.max, 0); if (!P.upg) return [0, 0];
    const gun = sum(p.wlv) / cap(P.upg), H = p.sw && T.SUPERS[p.sw], all = sum(p.wlv) + sum(p.swlv) + sum(p.upg), tot = cap(P.upg) + (H ? cap(H.upg) : 18) + cap(T.GENERAL.filter(u => !u.from && !u.side)) + 5; return [gun, all / tot]; };
  try {
    const r = playRun(g, { mode: j.mode, skill: j.skill, maxT: j.maxT, seed: j.seed, onTick: (_, i) => { if (i % 30) return; const G = T.G, b = built(); if (!R.evo && G.p.evo) R.evo = G.t; if (!R.gunMax && b[0] >= 0.95) R.gunMax = G.t; if (!R.area2 && G.lap >= 1) R.area2 = { t: G.t, gun: b[0], all: b[1], lv: G.p.level }; } });
    parentPort.postMessage({ ...R, end: built(), label: j.label, path: r.path, t: r.t, died: r.died, lap: r.lap, lv: r.level, chests: r.chests, killer: r.killer, errors: g.errors });
  } catch (e) { parentPort.postMessage({ label: j.label, t: 0, errors: [{ msg: String(e.stack) }] }); } g.close();
});
else if (isMainThread && process.argv[1].endsWith('challenge.mjs')) {
  const A = {}; process.argv.slice(2).forEach((a, i, v) => { if (a.startsWith('--')) A[a.slice(2)] = v[i + 1]; });
  const mode = A.mode || 'daily', shop = A.shop === 'max' ? { hp: 5, dmg: 5, speed: 5, magnet: 5, xp: 5, strike: 4, reroll: 3, banish: 3 } : {}, jobs = [], seen = {};
  const DAY = 864e5, g0 = await createGame({ seed: 1, file: A.file }); g0.close();
  for (let d = 0; d < 400; d++) { const date = Date.UTC(2026, 11, 29, 12) + d * DAY * (mode === 'weekly' ? 7 : 1), g = await createGame({ seed: 1, date, file: A.file }); const T = g.T;
    let label; if (mode === 'daily') label = T.dailyRules().mod.name; else if (mode === 'normal') label = 'normal'; else label = T.weeklyRules().mods.map(m => m.name).sort().join(' + '); g.close();
    if ((seen[label] = (seen[label] || 0) + 1) <= +(A.n || 2)) jobs.push({ label, date, mode, shop, file: A.file, skill: A.skill || 'good', maxT: +(A.maxT || 720), seed: d + 1 });
    if (Object.keys(seen).length === (mode === 'daily' ? 6 : mode === 'normal' ? 1 : 15) && Object.values(seen).every(x => x >= +(A.n || 2))) break; if (mode === 'weekly' && d > 80) break; }
  const out = []; let next = 0;
  await Promise.all(Array.from({ length: Math.min(+process.env.THREADS || 6, jobs.length) }, () => new Promise(done => { const w = new Worker(new URL(import.meta.url), { workerData: 2 }); const give = () => w.postMessage(next < jobs.length ? jobs[next++] : null); w.on('message', m => { out.push(m); give(); }); w.on('error', e => console.error(e)); w.on('exit', done); give(); })));
  const pc = x => Math.round(x * 100) + '%', row = (n, rs) => { const a = rs.filter(r => r.area2), m = f => a.length ? med(a.map(f)) : null; console.log(n.padEnd(30), `runs ${String(rs.length).padStart(2)} · median ${fmt(med(rs.map(r => r.t))).padStart(5)} · reached area 2 ${a.length}` + (a.length ? ` at ${fmt(m(r => r.area2.t))}, level ${m(r => r.area2.lv)}, gun ${pc(m(r => r.area2.gun))}, whole build ${pc(m(r => r.area2.all))}` : '') + ` · survived ${rs.filter(r => !r.died).length} · chests ${med(rs.map(r => r.chests || 0))}`); };
  for (const l of Object.keys(seen).sort()) row(l, out.filter(r => r.label === l)); row('ALL ' + mode, out);
  const e = out.flatMap(r => r.errors || []); console.log(e.length ? 'ERRORS ' + JSON.stringify(e.slice(0, 3)).slice(0, 900) : 'no errors');
}
