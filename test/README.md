# Bot testing

Plays the real game (`../index.html`, never changed) in Node with no browser: a fake clock, seeded randomness and a canvas that draws nothing but reports bad numbers. A ten-minute run takes a few seconds.

```
npm install
node swarm.mjs --n 40 --skill average                   # 40 runs, all cores, with a summary
node swarm.mjs --n 20 --skill expert --god --maxT 2700 --draw 6   # every area and boss, drawing every 6th frame
```

Options: `--mode easy|normal|nightmare|daily|weekly`, `--path gunner|pistolier|shotgun|sniper|pyro|bomb`, `--heavy tesla|missiles|saw|frost`, `--hat <id>` (also unlocks everything), `--shop max`, `--touch`, `--file other.html` (compare a changed copy), `--out out/x.json` (every run in full, with a minute-by-minute curve). `THREADS=4` caps the cores.

- `sim.mjs`: `createGame()` loads the game and hands out its internals as `g.T`. `g.T.peek('anything')` evaluates code inside the game's own scope.
- `bots.mjs`: the players (`novice`, `average`, `good`, `expert`) and `playRun(g, options)`.
- `swarm.mjs`: runs many at once.

Quick checks to run before a release: `node shop.mjs`, `node menus.mjs`, `node hats.mjs`, `node status.mjs` (stuns and burns).

The bots are not people. Trust them for bugs and for comparing one version with another, not for exact survival times. The novice and average bots play worse than most people, and the expert about as well as a good one.
