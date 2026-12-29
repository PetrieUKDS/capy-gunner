# CrazyGames store listing: Capybara with a Gun

Draft text for the CrazyGames Developer Portal. Each section matches a submission field. The covers are in this folder.

## Title

Capybara with a Gun

## Short description (one line)

The ants never stop coming. Your capybara's gun never stops firing. Survive.

## Description

Ant monsters are pouring out of the ground, and there's only one capybara standing in their way. Your gun fires by itself at the nearest ant. Your job is to keep moving, grab the seeds, level up and stay alive.

Every level-up gives you a choice. Pick a weapon path at your first level: Gunner, Pistolier, Shotgunner, Sniper, Pyro or Bombardier. Each path has its own upgrades, and maxing one out evolves your gun into something much bigger. From the second area you get a heavy weapon too, firing alongside your gun: a Tesla Coil, Missile Pod, Saw Launcher or Frost Cannon. At level 10 a sidekick joins in.

Every two minutes, something big shows up. There are 15 bosses across three areas, each with its own entrance and attacks:

- **The Meadow:** the Queen, Big Chompy, Talon, Slithers and the ANT-1000.
- **The Scorched Dunes:** the Pharaoh, a giant scorpion, a sandworm, an armadillo and the Iron Sphinx.
- **The Midnight Swamp:** Mother Leech, the Bog King, Mama Skeeter, King Fungus and Octo-Tron.

Clear all three areas to reach the Gauntlet, an endless run of laps mixing every area's creatures and bosses.

**Features**

- Six weapon paths, each with its own evolution, plus four heavy weapons and two sidekicks
- 15 bosses that scale with your build and get angry at half health
- Elite ants that drop treasure chests, map power-ups (seed magnet, freeze bomb, rage chilli) and hazards
- Easy, Normal and Nightmare difficulty
- A daily challenge and a weekly challenge, each with its own twist
- Rerolls and banishes on the level-up screen, with more to buy in the shop using coins you earn in runs
- 16 hats, each with its own special power, from orange bombs and a war horn to a once-a-run revive
- A second tier of upgrades that opens up in the Midnight Swamp
- Capybara skins to unlock, a bestiary, achievements and lifetime stats
- Plays with keyboard, touch or controller
- Progress saves to your CrazyGames account

## Controls

| Action | Keyboard | Touch | Controller |
|---|---|---|---|
| Move | WASD or arrow keys | Drag anywhere, or use the stick bottom-left | Left stick or d-pad |
| Airstrike | Space | Round button bottom-right, or tap with a second finger | A, RB or RT |
| Reroll / banish an upgrade | R / B on the level-up screen | Buttons under the choices | |
| Pause | P or Esc | Pause button | Start |
| Heat-vision camera | C | | |
| Sound on/off | M | Sound button | |

Your gun aims and fires automatically.

## Category and tags

- **Category:** Shooting (or Action, if Shooting isn't offered)
- **Tags:** survival, roguelike, auto shooter, bullet hell, upgrades, boss fights, animals, top-down, mouse-free, controller

## Orientation

Landscape and portrait both work. The layout fits the screen it's given.

## Submission settings to remember

- Turn on **Progress Save**, so saves go through the SDK data module.
- **Exclusivity:** leave it off. The game is also on petrieuk.co.uk.
- **PEGI:** cartoon violence against fantasy creatures (ants, bugs, robots). No blood, people or real-world weapons in close-up. This should sit within PEGI 7–12. Don't market it at children, because CrazyGames rejects games aimed at kids.
- **Languages:** English only.
- **Ads:** for Basic Launch the build requests only a midgame ad, on "Play again" after a game over. The rewarded revive is off (`REWARDED_ADS = false` in `crazygames.js`), because ads are disabled in Basic Launch and a button that does nothing gets a game rejected. For Full Launch, set it to `true`, rebuild, and test with the SDK's test ads.

## Tools used (submission form)

Paste this into the "tools you used" field:

> Built from scratch in plain HTML5 canvas and JavaScript, with no game engine. Code written with Claude (Anthropic) as an AI coding assistant. Art made with Pixa (Pixelcut) AI image generation, using the Muse Image, Qwen Image and Recraft models, then edited, cut out and assembled by hand; the minigun on the covers was upscaled with Pixa. Sound effects and music are synthesised in code with the Web Audio API (no audio files). Fonts: Lilita One, Rubik and Caprasimo (SIL Open Font License). CrazyGames SDK v3. Covers and preview videos put together with Python (Pillow) and ffmpeg.

If the field is short, use: *Plain HTML5/JavaScript (no engine). Code: Claude (AI assistant). Art: Pixa AI (Muse Image, Qwen Image, Recraft). Audio: synthesised with Web Audio. Fonts: SIL OFL. CrazyGames SDK v3.*

## Covers

| File | Size |
|---|---|
| `cover-landscape-1920x1080.png` | 1920×1080 (16:9) |
| `cover-portrait-800x1200.png` | 800×1200 (2:3) |
| `cover-square-800x800.png` | 800×800 (1:1) |

These are key art: a big capybara firing its minigun at the Ant Queen, put together from the game's own sprites, with a high-resolution redraw of the capybara and its minigun (made with Pixa from the game sprites, in `../covers/hd/`), by `../covers/keyart.py` (run it from the repo root to rebuild them). The first covers were gameplay frames, but at thumbnail size the capybara was a speck in a field of grass, and the click-through rate during Basic Launch was 0.55%, below the bottom 20% of shooting games. The capybara, the title and the queen keep clear of the top-left label zone, where CrazyGames puts its badges, and the script warns if anything strays into it. The only text on them is the title, as CrazyGames requires. The game's art was made with Pixa. CrazyGames publishes no AI-art policy, but say so if they ask.


## Gameplay videos

`preview-landscape-1920x1080.mp4` and `preview-portrait-1080x1620.mp4`: recorded from version 65 on 29 December 2026, about eight minutes into a run, with three animal friends walking behind the capybara the Rainbow trail from the shop and the Tesla Coil heavy weapon. 18.3 s each, 30 fps, H.264, no audio track, about 29 MB (landscape) and 32 MB (portrait), so under the 50 MB limit. As CrazyGames asks, each opens on its static cover, which holds for 0.6 s and cross-fades into real-time gameplay (no fast-forward): the swarm, a freeze bomb, an airstrike, and a fight with the Queen. Boss entrances and deaths are letterboxed cut-scenes, so they're cut out, because CrazyGames rejects black bars. The videos aren't committed (too big for git). To re-make them: `python platform/crazygames/covers/mkcovers.py`, run `../covers/receive.mjs` and serve `dist/covers` on port 5261, then `../covers/record.mjs` and `../covers/encode.mjs` for each shape, then `node platform/crazygames/covers/coverintro.mjs` to put the cover in front.
