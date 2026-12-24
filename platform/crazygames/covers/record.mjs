// Records one preview clip start to finish in a headless Edge or Chrome, muted: run receive.mjs first
// and serve dist/covers on localhost:5261, then
//
//   node platform/crazygames/covers/record.mjs vlandscape
//   node platform/crazygames/covers/record.mjs vportrait      (both can run at once)
//
// and encode the frames with encode.mjs.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const shape = process.argv[2], port = shape === 'vportrait' ? 9382 : 9381;
const exe = [process.env.BROWSER_EXE, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => p && existsSync(p));
if (!/^v(landscape|portrait)$/.test(shape) || !exe) { console.error('usage: node record.mjs vlandscape|vportrait (needs Edge or Chrome)'); process.exit(1); }
const profile = mkdtempSync(join(tmpdir(), 'capyrec-'));
const b = spawn(exe, ['--headless=new', '--mute-audio', '--no-first-run', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `http://localhost:5261/covers.html?shape=${shape}`], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
let code = 1;
try {
  let tab;
  for (let i = 0; i < 40 && !tab; i++) { await wait(500); tab = await fetch(`http://127.0.0.1:${port}/json`).then(r => r.json()).then(l => l.find(x => x.type === 'page' && x.url.includes('covers.html'))).catch(() => null); }
  if (!tab) throw new Error('the browser did not start');
  await wait(2500);
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  const res = await new Promise((r, j) => {
    ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id === 1) r(d.result); }; ws.onclose = () => j(new Error('the browser closed'));
    ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'VIDEO.record()', awaitPromise: true, returnByValue: true } }));
  });
  if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
  console.log(shape + ': ' + res.result.value.join(', ')); code = 0;
} catch (e) { console.error(shape + ' failed: ' + e.message); }
spawnSync('taskkill', ['/PID', String(b.pid), '/T', '/F'], { stdio: 'ignore' });
await wait(500); try { rmSync(profile, { recursive: true, force: true }); } catch {}
process.exit(code);
