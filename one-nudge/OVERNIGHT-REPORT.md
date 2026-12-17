# One Nudge: overnight report (17 Dec 2026)

## What changed

### 1. Supermarket balance

The supermarket's score was mostly secret bonuses (£9,000 of £14,191), and two of them were easy to stumble into. I made three changes:

* **Catch of the Day** now needs the fish counter to launch the salmon. Poking the salmon straight at Keith used to collect £5,000 on its own. Now it's about £50.
* **Clean-up on Aisle 3** now needs Nan to have slipped. Shoving the trolley straight into the ladder no longer counts.
* **The free samples stand** is properly heavy. Its weight setting had been silently ignored: Matter.js drops density on shapes made of several parts. A hard shove used to fling the cheese and tie the best score. Now the stand tops out at £1,573.

Results:

* Cheese still wins: £14,191 with cheese sample 2 at 293° and 92%. The best-found mark and tomorrow's answer are unchanged.
* The trolley, the wet-floor sign and the Aisle 3 sign now top out around £9,000. So cheese leads the next object by about 50%; last night the stand was only £61 behind.
* The top is harder to stumble into:
  * Only 0.19% of nudges reach £12,000. Last night, 1% of nudges reached £8,700. The 1% mark is now £8,600, but the chains that reach it are deliberate ones like the trolley and the signs.
  * Medal rates are bronze 6.5%, silver 3.3% and gold 0.22%. Gold needs Nan on the wet floor.
* The tin pyramid moved 6px left. Before that, a single tin could tie the best score. Now 12,959 of 12,960 tin nudges score under £3,000; one fluke tin shot reaches £13,600, still below the cheese.

### 2. Wedding routes

These are unchanged. The only genuinely different mechanism, chandelier into the champagne tower, tops out at about £4,500 (7%). A third high-scoring route that's actually different would mean changing the wedding's physics, so I left it. See Suggestions.

### 3. Aisle 3 hint

"Swing it left, about half strength" is now "Push it away from Dev, not too hard. It comes back." The trolley route's blurb now says plainly it's reliable but not the best.

### 4. Polish

* **Real poses** replace the sweat-drop overlay; only a small "!" remains.
  * Gerald and Dev windmill an arm to stay up when they wobble.
  * When Nan slips, her arms go everywhere and her handbag flies up.
  * Anyone who lands is drawn as a still, splayed heap rather than still flailing.
  * Nan raises her eyebrows when she spots the cheese.
* **New sounds:**
  * Nan: a quick, trembly "ooh!", plus a falling warble on "Whoops!".
  * Dev: three panicky rising "woah"s.
  * Keith: a low, put-upon grumble.
  * The wet floor: a squelch.
* **The secret banner** is smaller and higher, so it no longer covers the running score and the middle of the action.

### 5. Small-phone fixes (iPhone SE portrait)

* The five go scores are now equal boxes with short amounts (£9.3k, £14.2k); the full figure shows on hover. Before, they squashed unevenly and wrapped.
* The Back and Practise buttons on the practice sheet stay pinned at the bottom instead of sitting below the fold.

## Nudges tested tonight: about 236,000

| Check | Nudges |
|---|---|
| Supermarket full sweeps while tuning (4 × 38,016) | 152,064 |
| Final supermarket sweep (`sweep.js` determinism and medal rates) | 31,680 |
| Every tin in the pyramid | 12,960 |
| Fine grid around the cheese | 4,368 |
| Wedding full sweep (identical to last night: 0 of 32,832 changed) | 32,832 |
| Every hint followed (`hints.js`) | 2,353 |

Browser runs all passed with no errors:

* Both scenes on iPhone SE, iPhone 13 and Pixel 7.
* The whole daily flow, including reopening mid-go and the midnight change.
* Storage blocked.
* The no-scene day.
* Browser and Node give identical scores.

## Best per scene

* **Wedding:** £63,032. Vintage fizz, 45°, 80% (unchanged).
* **Supermarket:** £14,191. Cheese sample, 293°, 92% (unchanged).

## What's still weak

* **The supermarket went live at midnight, and I retuned it at 3am.** If anyone played between those times, their saved scores still stand. Replaying the same nudge could now give a different number.
* **Wedding routes overlap.** All three end in the same dog → Gerald → speakers chain.
* **Supermarket ceiling.** Its secondary routes all share the back half (Dev → shelf → salmon → Keith). Its top score is also much lower than the wedding's, so the % is on a different scale each day.
* **One tin shot is a fluke.** It reaches 96% of the best. I've left it as a lucky trick shot rather than a bug.
* **Some behaviour is still scripted**: the shelf hanging on as Dev grabs it, the salmon launch, and Nan stopping at her cheese.
* **Only two scenes exist.** From tomorrow, Friday 18 Dec, the game says "no new scene" every day.
* **Sounds are synthesised and short.** They suit the style, but they're not voices.

## Suggestions (not built)

1. **A truly different wedding route.** Let the chandelier, once it drops, cut the bunting line and release the speakers. That makes "chandelier → tower → speakers" a third way to bring the house down. It needs a physics change, so the bottle answer would have to be re-checked.
2. **Scale the % per scene.** Show the % next to a scene difficulty label so 60% on a nasty Sunday reads as good.
3. **"Near miss" lines.** When a chain stops one object short of a secret, say so (for example, "The salmon flew, but missed Keith by a whisker"), using the real distances from the sim.
4. **Build scene 3**, The Office Leaving Do (an easy Monday, see README), so Monday 21 Dec has something new.
5. **A short replay GIF or clip for sharing.** It would be built on the device, show no nudge details, and be opt-in.
6. **Version the scene data.** Store a version number in each saved day so a re-tuned scene can label old scores rather than silently mixing them.
