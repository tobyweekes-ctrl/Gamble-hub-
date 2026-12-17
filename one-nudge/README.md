# One Nudge

A daily cartoon physics puzzle. Somewhere in each scene is one nudge that wrecks the lot. Find it.

**Play:** open `index.html` in a browser. It's one self-contained file and needs no network.

Testing switches in the URL:

* `?fresh` wipes everything saved on this device.
* `?date=2026-12-17` pretends it's that UK date. Use it to preview the supermarket (`2026-12-17`), the evening do (`2026-12-18`) or a day with no new scene (`2026-12-19`).

## The daily flow

1. **Yesterday's answer.** The best nudge we found for the previous scene plays back. It shows the object, direction and strength, and the chain at the end. You can skip it. There isn't one on day one.
2. **Scouting go.** It plays out in full and shows the damage, but never counts.
3. **Five proper goes.** The best one counts, then the score locks for the day.
4. **Results.**
   * First you see the best damage, the % of the best found so far, the medal and Share.
   * Underneath are all five scores, the longest chain, secrets found, a style title and your streak.
   * Beating the best we found gets a celebration and a number over 100%.
5. **Practice** opens after the fifth go.
   * You choose one of three routes and reveal its hints one at a time: where, what, then which way.
   * Practice never touches the daily score, medal, streak or share line.
   * There's no exact answer on the day. It arrives the next day as yesterday's answer.
6. **A new scene at midnight UK time** (Europe/London).
   * The page checks every 15 seconds and whenever it comes back into view.
   * A go that's playing at midnight finishes first.

Other things worth knowing:

* Tapping an object shows its value and whether it's light, medium or heavy. This never uses a go.
* Objects you've already nudged today carry a small marker with the direction and the damage.
* After every go there's one true line about where the chain stopped, worked out from what actually happened in the simulation. For example: "Gerald wobbled but stayed up."
* If the page closes mid-go, the go is saved when it starts. It's replayed headless on the next visit. The same nudge gives the same result, so nothing is lost and nothing can be re-rolled.

Share text uses real scores only, and nothing in it gives the nudge away:

```
One Nudge #1 🥇 62%
£400 → £2,100 → £1,800 → £6,200 → £48,210
```

## Files

| Path | What |
|---|---|
| `index.html` | The built game, one file (Matter.js 0.19, MIT, inlined) |
| `src/sim.js` | Reusable object `TYPES` and the deterministic simulation. No DOM, no clock, no `Math.random`. |
| `src/scenes.js` | Scenes as pure data, plus `SCHEDULE` (which scene runs on which UK date) |
| `src/game.js` | Drawing, input, camera, sound, daily flow, storage, sharing |
| `src/style.css`, `src/template.html` | The screens around the canvas |
| `build.js` | `node build.js` rebuilds `index.html` from `src/` |
| `tests/explore.js` | `node tests/explore.js <scene> [angleStep]` tries every object × 72 angles × 12 powers on all cores and prints the best per object, percentiles and how often each secret fires |
| `tests/hints.js` | Follows every practice hint by sweeping the window the hints describe, and reports how well it scores |
| `tests/trace.js` | `node tests/trace.js <scene> <id> <angle> <power>` prints one nudge's event log, the "where it stopped" line, and an idle-drift check |
| `tests/sweep.js` | `node tests/sweep.js [scene]` checks stability, determinism (re-runs in reverse order) and medal rates |
| `tests/flow-check.js`, `tests/edge-check.js`, `tests/phones-check.js` | Playwright runs of the whole flow:<br>• reopening mid-go<br>• midnight, using both the test clock and a faked real clock<br>• storage blocked<br>• a day with no scene<br>• browser and Node giving identical results<br>• both scenes on phones |

## Scenes are data

A scene is made of:

* `objects`: placements of shared `TYPES`, such as a `trolley`, a `ladder` with a `stacker` on it, a hanging `sign`, or a `nan` who runs at free food.
* `links`: strings, ropes and held trays.
* `secrets`, each with `on` (a sim moment like `pop`, `trip`, `notice` or `pole`) and a `test`.
* `notes`: the true "where it stopped" lines. The first one that matches wins.
* `routes`, with three hints each and a `check` window that `tests/hints.js` verifies.
* `best` and `bestFound`, which come from the sweep.
* `medals` and `difficulty`.

The same types can be rearranged into new scenes. For example, the balloon from the wedding is tied to the samples stand in the supermarket.

To add a scene:

1. Place the objects.
2. Run `explore.js` and set `best`, `bestFound` and `medals` from its output.
3. Write the routes and run `hints.js`.
4. Append the scene's key to `SCHEDULE.order`.

When the list runs out, the game says plainly that there's no new scene today. It offers practice on every past scene, with their answers. It never passes an old scene off as new.

### Current scenes

Every scene so far is one tap away: the **All scenes** button under the scene name on the title screen (also "Other scenes" in practice). It lists each scene with your score from its day, your weak-point count, and buttons to practise it or watch its answer. Today's scene only offers "Play today's", so nothing gives today away.


| # | Scene | Best found | Best nudge (shown the next day) | Routes |
|---|---|---|---|---|
| 1 | The Wedding Reception | £63,032 | Vintage fizz, 45°, 80% | The fizz · Uncle Clive · The drinks table |
| 2 | The Supermarket | £14,191 | Cheese sample, 293°, 92% | Free cheese · The runaway trolley · Aisle 3 |
| 3 | The Evening Do | £14,124 | Middle kitchen pan, 320°, 60% | Fire drill · Reversing · Lights out |

In the supermarket:

* The tin pyramid is the obvious target. Almost every tin nudge scores under £1,600; one fluke tin shot in 12,960 reaches £13,600.
* The best route starts with a cheese sample. Gold (£11,000) needs Nan on the wet floor.
* The trolley and the Aisle 3 sign each reach about £9,000 (silver).
* Secret rules:
  * *Clean-up on Aisle 3* only counts if Nan slipped.
  * *Catch of the Day* only counts if the fish counter launched the salmon, not if you poke it at Keith.
  * The sample stand is genuinely heavy, so shoving it doesn't fling the cheese.

The Evening Do (Friday 18 Dec) is the first **wide scene**: three rooms side by side, 2,400 wide, so you explore it rather than see it all at once.

* **Looking around.** It opens zoomed out on the whole thing. Drag empty space to pan; pinch or use the mouse wheel to zoom; the room bar at the bottom jumps to the kitchen, function room or car park. In the overview a tap only zooms in, so you can't nudge by accident. To aim, start your drag on (or next to) the selected object.
* **Depth.** The hills and the old marquee behind move at half speed as you pan; silhouettes in front move faster. Once you nudge, the camera follows the newest link in the chain. Panning yourself pauses that for a couple of seconds.
* **Weak points.** Four hidden spots: a loose pin on the extinguisher, an overloaded extension lead, a frayed rope on the mirror ball and a car with the handbrake off. Zoom in and tap to find them. Tapping empty space says warmer or colder. Found ones go in the notebook (magnifier button) and are saved per scene. They only tell you things: the physics is identical whether you've found them or not.
* **New behaviours.**
  * The extinguisher goes off when something else knocks it, and skids along spraying until it runs out or hits something heavy.
  * A good knock to the extension lead cuts the power. The function room goes dark, the dog bolts and anyone asleep wakes up.
  * The frayed rope snaps on any real touch.
  * The wedding car and the barrel roll, and keep rolling.
* **Balance.** The best route is a hanging pan swung into the extinguisher. It's touchy: about 1 in 25 nudges in the hinted window gets gold. The barrel route ("Reversing") is the easy, reliable one at £5,136. The buffet gets silver (£8,580) almost every time.
* **Secrets.** *Fire Marshal*: the extinguisher makes it into the function room. *Ten-Pin Disco*: the mirror ball takes someone out. *Valet Parking*: the car rolls into the do.

### Difficulty through the week

The plan is for Monday to be easy and Sunday nasty.

| Day | Plan |
|---|---|
| Mon / Tue | One main chain with wide windows. Most sensible nudges find something. |
| Wed / Thu | Two or three routes, with one or two red herrings like the tin pyramid. |
| Fri / Sat | The best route needs a small, precise nudge, and the obvious big objects score badly. |
| Sun | A narrow window, a long chain, and at least one bit of timing (something must still be moving when the next thing arrives). |

The first scene launched on a Wednesday (16 Dec 2026), so the wedding (easy) and the supermarket (trickier) run Wednesday and Thursday. The cycle settles from the following Monday once there are seven scenes.

### Five more scenes (suggested, not built)

1. **The Office Leaving Do** (Monday, easy)
   * Chain: a wheeled chair rolls into the water cooler, which glugs onto the floor.
   * Then the printer guy slips and the tower of leaving-card envelopes goes up.
   * The cake trolley carries on into the glass meeting room.
   * Secret: the fire-door wedge.
2. **The School Nativity** (Tuesday, easy)
   * Chain: a donkey costume's tail catches on the cardboard star rig.
   * The star swings, and the shepherds domino along the stage risers.
   * The tinsel curtain comes down on the front row.
   * Secret: the headteacher's camcorder tripod.
3. **The Garden Centre Café** (Friday, tricky)
   * Chain: a hosepipe kinks and pops off its tap.
   * A water feature overflows, and the decking slope sends a pot of compost rolling.
   * The scone tower and the gnome display take the hit.
   * Best route: a single seed packet in a fan's draught.
4. **The Village Fête** (Saturday, tricky)
   * Chain: a tombola drum spins free.
   * The coconut shy balls roll down the field slope.
   * The bouncy castle's air pump unplugs and it sags onto the cake stall.
   * Secret: the vicar's bicycle bell scares the prize ferret.
5. **The Museum After Hours** (Sunday, nasty)
   * Chain: a security laser trips the shutter, and the shutter nudges a suit of armour.
   * The armour's lance tips the dinosaur's rope barrier, and the skeleton's tail sweeps the vase plinths.
   * It needs the night guard to be walking past at the right moment, so it's all about timing.

## Must stay true

* **Same nudge, same result on the same device.**
  * The physics runs at a fixed 1/60 s step, and Matter's id counter is reset on every build.
  * Nudges are rounded to 1° and 1% power.
  * The test suite re-runs nudges in a different order, and checks that browser and Node give identical scores.
* **Nothing moves before the nudge.**
  * Every body starts asleep, and constraints only join the world once something they hold is awake.
  * `trace.js` wakes everything for 300 steps and reports drift. Both scenes report none.
* **Works with storage blocked.**
  * Everything falls back to memory, so you can still play the day; it just isn't remembered.
  * `edge-check.js` runs with `localStorage` throwing on every call.
* **No accounts, no fake players, no invented statistics.**
  * "Best found so far" is the best our own automated sweep found, and it says so.
  * Nothing is sent anywhere.
