# Added Time

A pass-the-bomb sports knowledge game, played around a clockwork tabletop toy.
Open `index.html` (it runs from a plain folder or any static host; no build, no login, no network calls).

```
added-time/
  index.html            page shell
  css/style.css         toy-box print styling
  fonts/                Alfa Slab One + Archivo Narrow (OFL), self-hosted
  data/categories.js    ALL category data: answers, aliases, flags, decoys, sources
  data/characters.js    the five opponents and their lines
  js/logic/             pure game logic, no DOM (runs in Node too)
    matcher.js          forgiving answer matching
    schedule.js         daily categories / round types from the date
    ai.js               opponents' thinking
    engine.js           rules, timer, cards, scoring; emits events
  js/view/              everything you see and hear
    render.js figures.js themes.js audio.js ui.js store.js
  tests/logic.test.js   matcher, schedule, data and engine checks  (node tests/logic.test.js)
  tests/sim.js          balance simulation                         (node tests/sim.js 300)
```

The engine never touches the page. Each seat is either the human, the AI, or (later) a network player:
the view calls `tick(dt)`, `submit(text)`, `chooseAmbiguous`, `chooseNutmeg`, `useVar`, and listens to events.
A server could run the same engine and broadcast the events.

## Rules as built

- Hidden timer of 8–22 s per whistle, shared as the ball moves. If too little is left on a pass, it is topped up to a
  floor that starts at 7 s and drops by a second every three passes, down to 4 s, so long runs of quick passing still
  end. Quick Feet uses 6–12 s with a floor of 5 down to 3. The clock pauses while the ball is in the air (0.6 s) and
  while you pick a nutmeg target. Opponents also slow down as a period drags on.
- Holding the ball at the whistle: yellow. Second yellow: off. Last one standing clears the table; the five come back wound up
  tighter (faster, know more, fewer slips) until you're sent off.
- A new category after every card, or sooner if fewer than three answers are left.
  If nothing is left, the whistle goes almost at once.
- Score: 1 per successful pass, +2 for a rare answer. Rare answers also give you a NUTMEG: choose who gets it.
- VAR: once a game, after a rejected answer (not a repeat or a ban), press VAR. It counts, and goes on a check list
  saved on the device. Export it from the end screen as JSON.
- Spelling: accents, punctuation, spaces and case are ignored; small typos are forgiven (more for longer names);
  nicknames and aliases are listed per answer; surnames work for people. If a surname fits more than one unused answer
  ("Hill", "Higgins", "Anderson", "Williams", "Barcelona", "Los Angeles"), you are asked which.
- Opponents see what a person at the table sees: the category, what's been said, bans, how many passes, their own cards.
  They are never given the time left. Tension effects (rattle, sweat, the ref raising his whistle) are driven by the real clock
  but only the view sees them.

## Daily schedule

`#1` is 1 December 2026. Each day: 6 categories, from 6 different sports, at least 3 niche, at most one sudden-death list,
starting with an approachable one. Categories are chosen least-recently-used, with a 30-day cooldown that only applies once
there are enough categories to honour it. With 29 categories and 6 a day, a category comes back after 3–6 days.
The 30-day rule starts working at about 190 categories. If a game outlasts the 6, it carries on with the rest of the pool
in a fixed order, so everyone still gets the same sequence.

Round types: Classic, No Big Ones (only on lists with enough left after the ban), Switch (30% chance per pass that
direction flips), Quick Feet (only on easy lists). Never the same type twice in a row, including into the overflow.

## Category data and sources

All lists were checked on 16 December 2026 against Wikipedia pages fetched that day (the page names are in each
category's `source` field). Corrections that checking made to my first drafts:

- Snooker world champions: added Wu Yize (2026).
- F1 champions: added Kimi Antonelli (2026, clinched in Mexico City).
- Wimbledon: added Martina Hingis (1997) and Linda Nosková (2026).
- Darts: Chris Landman removed (2023 WDF runner-up, not champion); added Shane McGuirk, Jimmy van Schie, Franko Giuliani.
- Davis Cup: added Argentina (2016).
- League of Legends: added Bilibili Gaming (2026); Samsung White/Galaxy and Gen.G treated as one organisation.
- World's Strongest Man: list rewritten to the event names on the page (e.g. "Vehicle pull", "Loading medley");
  tyre flip, axle press, Dinnie stones and others removed because the page doesn't list them.
- Pro wrestling: 619, Tombstone piledriver and "flying crossbody" removed (not found as move names); "Crossbody" kept.
- Odd British contests: coal carrying removed (its page returned 404); tar barrel rolling, nettle eating, pea shooting and
  snail racing removed (not checked). The 19 kept were each confirmed on their own page.
- Football national-team nicknames: the whole category was dropped because the source page returned 404.

Lists I could not fully verify, or that rest on partly summarised pages:

- **F1 circuits (78).** Rows after Interlagos came from a summarised read of the page, not the table text. Names are right,
  but aliases (town names) are mine.
- **Cricket fielding positions.** Long leg and long off weren't found in the text that was read; they are standard names and kept.
- **Sumo kimarite.** All 35 names are among the 82 on the page; that page doesn't label official status per name.
- **Boxing weight classes.** The table's names-to-bodies mapping was flattened in the fetch; the class names themselves are confirmed.
- **Rugby positions.** Numbers for forwards are convention, not stated in the page text read.
- **Darts: one-dart scores** are computed from the board, not looked up.
- "Rare" and "big" flags are my judgement, not sourced.

## Testing done

- `node tests/logic.test.js`: 2,257 checks: every answer resolves to itself, no decoy leaks into a real answer, typo and accent
  cases, surname ambiguity, number words, 120 days of schedule rules, determinism.
- `node tests/sim.js 300`: simulated players (casual / fan / expert) clear the first table about 20% / 55% / 91% of the time. Whistles come about every 26 s; the first table takes about 5 minutes.
- Performance: with the CPU throttled 4× (Chrome devtools), the page is ready in about 0.35 s. Drawing the table, crowd
  and background from cached images, and dropping the pixel ratio automatically when frames run slow, keeps it at
  60 fps.
- Browser: 10 full games played by a bot through the real input box on a phone viewport (typos, surnames, repeats,
  bans, nonsense, VAR, nutmeg, ambiguity), plus targeted checks for keyboard focus, storage blocked, reduced motion,
  and frame-by-frame captures of all six exits.

`?speed=4` on the URL speeds the clock up. It's for testing.
