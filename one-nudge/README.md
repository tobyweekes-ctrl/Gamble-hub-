# One Nudge — prototype

One cartoon scene. Nudge **one** object, then watch the chain reaction. Most damage wins.

**Play:** open `index.html` in a browser (it's a single self-contained file, no network needed).
Add `?fresh` to the URL to reset today's tries and saved secrets while testing.

## Files

| Path | What |
|---|---|
| `index.html` | The built game: one self-contained file (Matter.js 0.19, MIT, inlined) |
| `src/sim.js` | Data (object types, scene, secrets, medals) + deterministic simulation. No DOM, no clock, no `Math.random`. |
| `src/game.js` | Rendering, input, camera, audio synth, UI, storage, sharing |
| `src/style.css`, `src/template.html` | UI shell |
| `build.js` | `node build.js` → rebuilds `index.html` from `src/` |
| `tests/sweep.js` | `node tests/sweep.js` — stability, determinism, score landscape across every object × angle × power, medal rates |
| `tests/browser-check.js` | Plays the built file on phone sizes with real touch events (needs Playwright) |

## Making a new scene

Scenes are data in `SCENES` (in `src/sim.js`): a list of `{ id, type, x, b|y, … }` placements
using the shared `TYPES`, plus `links` (balloon strings, the chandelier rope, the waiter's tray),
`secrets` and `medals`. Rearrange or add placements to build a new scene; re-run
`tests/sweep.js` to check it is stable and to pick medal thresholds.

## Determinism

* Fixed 1/60 s physics step; slow motion only changes how many steps run per frame.
* Matter's id counter is reset on every build, and nothing in the sim reads time or unseeded randomness.
* Every body starts **asleep** and constraints only join the world once a body they hold is awake,
  so nothing can creep before the nudge.
* Nudge input is quantised (1° and 1 % power), so a nudge is exactly reproducible.
