/* Plays lots of runs across all the CPU's cores and prints a summary.
   node swarm.mjs --n 40 --skill average --mode normal [--path gunner] [--maxT 1800] [--god] [--draw 6] [--shop max|none] [--file ../index.html] [--out out/x.json] */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { run } from './bots.mjs';
export function swarm(jobs, threads = Math.max(1, Math.min(+process.env.THREADS || 6, availableParallelism() - 2))) {
  return new Promise(done => { const out = []; let next = 0, live = 0; const n = Math.min(threads, jobs.length); if (!n) done(out);
    for (let i = 0; i < n; i++) { live++; const w = new Worker(new URL(import.meta.url), { workerData: 1 }); const give = () => next < jobs.length ? w.postMessage([next, jobs[next++]]) : w.postMessage(null);
      w.on('message', m => { if (m.i !== undefined) out[m.i] = m.r; give(); }); w.on('error', e => { console.error(e); }); w.on('exit', () => { if (!--live) done(out); }); } });
}
export const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
export const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const count = a => Object.entries(a.reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {})).sort((x, y) => y[1] - x[1]);
export function summary(rs) {
  const t = rs.map(r => r.t).sort((a, b) => a - b), q = f => fmt(t[Math.min(t.length - 1, Math.floor(f * t.length))]);
  const errs = new Map(); rs.forEach(r => (r.errors || []).forEach(e => { const k = e.kind + ': ' + e.msg, x = errs.get(k) || { ...e, runs: 0 }; x.runs++; errs.set(k, x); }));
  return `${rs.length} runs · survived p10 ${q(.1)} p25 ${q(.25)} median ${q(.5)} p75 ${q(.75)} p90 ${q(.9)} · cleared area 1: ${rs.filter(r => r.lap >= 1).length}, area 2: ${rs.filter(r => r.lap >= 2).length}, area 3: ${rs.filter(r => r.lap >= 3).length}\n` +
    `median level ${med(rs.map(r => r.level))} · kills ${med(rs.map(r => r.kills))} · bosses ${med(rs.map(r => r.bosses.length))} · coins from the run ${med(rs.map(r => r.coins))}\nkilled by: ${count(rs.filter(r => r.died).map(r => r.killer)).slice(0, 8).map(([k, n]) => `${k} ${n}`).join(', ')}\n` +
    (errs.size ? 'ERRORS\n' + [...errs.values()].map(e => `  [${e.runs} runs, ${e.n}x, first at ${e.t}s lap ${e.lap} ${e.state}] ${e.kind}: ${e.msg}`).join('\n') : 'no errors');
}
if (!isMainThread && workerData === 1) { parentPort.on('message', async m => { if (!m) process.exit(0); let r; try { r = await run(m[1]); } catch (e) { r = { t: 0, lap: 0, level: 0, kills: 0, bosses: [], coins: 0, errors: [{ kind: 'harness', msg: String(e.stack || e).slice(0, 400), n: 1 }] }; } parentPort.postMessage({ i: m[0], r }); }); parentPort.postMessage({}); }
else if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  const A = {}; process.argv.slice(2).forEach((a, i, v) => { if (a.startsWith('--')) A[a.slice(2)] = v[i + 1] && !v[i + 1].startsWith('--') ? v[i + 1] : true; });
  const shop = A.shop === 'max' ? { hp: 5, dmg: 5, speed: 5, magnet: 5, xp: 5, strike: 4, reroll: 3, banish: 3 } : {};
  const jobs = Array.from({ length: +(A.n || 20) }, (_, i) => ({ seed: +(A.seed || 1) + i, skill: A.skill || 'average', mode: A.mode || 'normal', path: A.path, heavy: A.heavy, god: !!A.god, maxT: +(A.maxT || 3600), drawEvery: +(A.draw || 0), prog: { shop, ...(A.hat ? { hat: A.hat, bosses: 99, ach: { flawless: 1, allpaths: 1, evolve: 1, nightmare: 1, sphinx: 1, octo: 1, allbosses: 1, gauntlet: 1, antlord: 1 } } : {}), ...(A.mode === 'nightmare' ? { best: 700 } : {}) }, game: { ...(A.file ? { file: A.file } : {}), ...(A.touch ? { touch: true, width: 390, height: 844 } : {}) } }));
  const t0 = Date.now(), rs = await swarm(jobs); console.log(summary(rs) + `\n(${((Date.now() - t0) / 1000).toFixed(0)}s)`); if (A.out) { mkdirSync(dirname(A.out), { recursive: true }); writeFileSync(A.out, JSON.stringify(rs)); }
}
