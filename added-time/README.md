# Added Time

A pass-the-bomb sports knowledge game, played around a clockwork tabletop toy.
It runs on Cloudflare, and every game runs on the server: today's game, online tables, and pass-the-phone and practice
too. No phone ever holds the answers, the checking or the clock. A phone gets a round's topic and hint, then accepted
or rejected for each answer, and the round's full list only once that round is over.

```
added-time/
  index.html            page shell
  css/style.css         toy-box print styling
  fonts/                Alfa Slab One + Archivo Narrow (OFL), self-hosted
  data/categories*.js   ALL category data (10 files): answers, aliases, flags, decoys, sources (server only, never served)
  data/public.js        sports, names, topic counts and seat limits for the page, no answers (made by tools/public-data.js)
  data/characters.js    ten computer players, the Sub, and their lines
  js/logic/             the rules: timer, answer lists, answer checking. No DOM, runs on the server
    matcher.js ai.js engine.js room.js     server only
    schedule.js minigames.js               also on the page (the calendar, the swipe games)
  js/view/              SCREEN SIDE: everything you see and hear
    ui.js               the screen: it sends a seat's actions and shows what the server sends
    render.js figures.js themes.js audio.js store.js swipe.js
  server/core.js        ONE TABLE: online (lobby, the Sub, reactions, rematch, kicking), daily, or local (pass-the-phone)
  server/names.js       cleaning names and typed answers, and the offensive-word filter
  img/                  share picture and icons (made by tools/make-images.js); robots.txt, sitemap.xml
  tools/                public-data.js, make-images.js, check-no-answers.js (scans the built site for answers)
  server/server.js      the same tables on Node, for your own network and the tests
  cloud/                Cloudflare: worker.js (Worker + Durable Objects), wrangler.jsonc, build.js
  tests/                logic, room, minigames, server (Node or Cloudflare) and browsers.js (real browsers)
```

## Online, on Cloudflare

- **The address**: the Worker is called `play`, so the game is at `play.addedtime.workers.dev`.
- **How it runs**: static files for the page; `/api/*` and `/ws/*` go to the Worker. Each table is its own Durable
  Object (`TableDO`) running `server/core.js`; one more (`HubDO`) keeps the room list and hands out codes. A table
  only keeps its clock running while the game is on and someone is connected. In the lobby, or with nobody there,
  it sleeps (WebSocket hibernation: no cost), and it wipes itself once nobody is coming back:
  an unused code after 2 minutes, an empty lobby straight away (a dropped seat is held 20 seconds for a refresh),
  a game nobody is connected to after 3 minutes (clock stopped meanwhile), a finished game 3 minutes after full time,
  and a paused daily after 26 hours.
- **Free allowance** (Workers Free): 13,000 GB-s of Durable Object time a day is about 29 hours of tables actively
  ticking, so roughly 170 ten-minute online games or 350 five-minute daily games a day; 100,000 requests a day.
- **Live**: https://play.addedtime.workers.dev (deployed 18 December 2026).
- **Deploy**: `cd cloud && npm install && node build.js && node pack.js && npx wrangler deploy -c wrangler.packed.jsonc`.
  This version builds the page files into the Worker, so the whole deploy is one upload. The plain
  `npx wrangler deploy` serves them as Cloudflare static files instead, which also works from a normal computer. `npm run check`
  builds without deploying. Local: `npm run dev` (add `--var FAST:4` to run everything four times quicker for testing).
- **Node instead**: `cd server && npm install && npm start` serves the page and runs tables on one machine (port 8080).

API: `GET /api/rooms`, `POST /api/quick {size}`, `POST /api/create {max, open}`, `POST /api/daily`, `POST /api/local`,
then a WebSocket to `/ws/<code>` and `join` / `daily` / `local` / `rejoin`. Every message is listed at the top of
`server/core.js`.

- **Answers stay on the server**: the page loads only `data/public.js` (sports and counts), the characters, the
  calendar and the swipe games. The answer files and the engine, matcher, computer-player and room code are never
  served (`cloud/build.js` copies only what the page needs; `tools/check-no-answers.js` scans the built site).
  When a round ends (the next topic goes up, or full time) every seat is sent its whole list (`ev.reveal`), shown
  under **Answers** during the game and **See the answers** at full time, with the ones named at the table marked.
  Still sent mid-round, by design: the answers already given, the choices after an ambiguous guess (which only name
  what you typed), and a power-up hint (first letters, to the person who used it).
- **Pass-the-phone and practice**: a private table (`kind: 'local'`). The phone says who sits where (names, looks,
  computer players) and the sports; the server picks the topics, checks the answers and keeps the clock. One
  connection plays every person's seat, and each message says which seat it's for. Close the page and the clock
  stops; open it again within 30 minutes and you carry on.
- **Sports picker**: a toy box of tiles, one per sport with its topic count, with Surprise me, Niche only, All and
  Clear, and Football, NBA and NFL as quick picks on top (from everything, one tap plays just that sport; after that
  they add and take away). Used for pass-the-phone and by the host of a room; the others see the host's choice.
  Quick play always uses every sport.
- **Public safety**: names are cleaned (no control, invisible or direction characters, 16 at most) and offensive
  ones turned away, including look-alike letters from other alphabets and l33t spellings. A typed answer that's
  offensive is shown only to whoever typed it; the rest of the table sees "(not shown)". Each address gets 200 API
  calls and 100 new connections a minute (Cloudflare's Rate Limiting binding); each connection 40 messages a second
  and 16 KB a message (bigger closes it); each seat 6 game actions a second; reactions one every 1.5 seconds;
  30 connections a table, 10 seats, 400 open rooms. Every table handler is guarded, so a fault is logged and the
  table carries on.
- **Search and sharing**: a proper title and description, a canonical address, share tags with a 1200 x 630 picture
  drawn by the game (`img/share.jpg`), icons, `robots.txt` (keeps `/api` and `/ws` out) and `sitemap.xml`.
  The Google Search Console verification tag goes in `index.html`, at the comment that says so.

What's in it:
- **Quick play**: 1 v 1, 3 to 5 or 6 to 10; you're seated at the next open listed table that size. It kicks off 30
  seconds after a second person sits down, or as soon as it's full. Real people only.
- **Host a room**: 2 to 10 seats, listed or code only. The host picks the sports, can remove someone from the lobby
  (they can't walk back in from the same connection), and kicks off. Copy invite link gives a `?join=CODE` link.
- **Computer players**: a code-only room has a host toggle, "Fill empty seats with computer players", off by
  default. Quick play and listed rooms are always real people only.
- **The Sub**: drop out (closed tab, lost signal) and the Sub plays your turns; open the game again and you're back
  in your seat. If everyone drops, the clock stops until someone is back.
- **Reactions**: eight presets (Get in!, Ooh!, Bottled it, ...) as a bubble over your figure on every phone, one
  every 1.5 seconds.
- **Names**: cleaned (no control, invisible or direction characters, 16 letters) and offensive ones turned away,
  including l33t spellings, spaced-out letters and repeats, without catching Scunthorpe, Dickie Bird or Nigel.
- **Rematch**: at full time, Rematch opens the same table again as a lobby; whoever taps it first hosts. Anyone who
  hasn't joined when it kicks off is let go.
- **Today's game** runs on the server too. Leave the page (or lock the phone) and its clock stops; come back and carry
  on where you left off.

Second-chance games, reworked:
- **Darts**: the dart lands where you lift your finger, as drawn on the board. Only a very soft flick dips, and a
  bowed one drifts a little. Bright pub: wallpaper, bunting, neon, a crowd that jumps when it goes in.
- **Snooker**: seen from above, on a short table that fits the screen. You're snookered (a colour sits in the way),
  so it's a cushion shot. Drag to aim: the line shows the white off the cushion (at the angle it really comes off)
  to the next ball, a ghost ball where it meets the red, and the red's path from there. Let go to lock the aim, then
  tap as the power meter swings. Line the red's path up with the glowing pocket at medium power and it goes in about
  9 times in 10.
  Hit the colour first: foul. 10 seconds for this one.
- Confetti on every hit; the penalty has floodlights and a night sky.

Rules for tables of people: 10 seconds a turn (7 in Quick Feet), topped up on every pass; a wrong answer is a card
(yellow, then red) and the ball moves on with the same topic, unless VAR is called and the rest of the table votes it in. The topic changes when the ball gets back to someone who got it wrong, after two wrong answers, or when the answers run out.
After a wrong answer the player gets 5 seconds and two buttons: Call VAR (the others vote) or Fair enough (take the card
now). On your own turn the answer box sweats and trembles in the last 3 seconds, since your own figure sits behind the
keyboard. The sports picker starts with nothing picked: tap the sports you want.


- **Seats.** A table has 2 to 10 seats. Each is a person (`human`) or a computer player (`bot`). A person can drop out
  (`away`): the Sub plays their turns until they come back. Nobody is assumed to be seat 0.
- **Every action names its seat:** `submit(seat, text)`, `chooseAmbiguous(seat, k)`, `chooseNutmeg(seat, target)`,
  `useVar(seat)`, `useDummy(seat)`, `setStatus(seat, 'away'|'here')`. Only the seat holding the ball can answer,
  and only a person who is present. Every event carries the seat it is about.
- **The split.** `js/logic/` plus `data/` is the server: the rules, the hidden timer, the answer lists and the checking.
  `room.js` runs one game at a fixed 30 steps a second and logs every action as `{step, seat, action, args}`.
  The same config and log rebuild the game exactly (`Room.restore`), which is how a table carries on after the server restarts.
- **What a screen gets.** Each seat gets its own JSON messages: `sync` (full state), `ev` (an event and the new state)
  and `tension` (0 to 1 in steps of 0.1, for the rattles and ticking). There are no answers, no decoys, no time left,
  nothing the computer players know or plan, and no seed. Ambiguity choices, nutmeg targets, VAR and Dummies go
  only to the seat concerned. Answers already given are shown, because everyone at the table heard them.
  `tests/room.test.js` checks every message at every seat for those keys.
- **Where the room runs.** Online and today's game: on the server (`server/core.js`), which sends each phone only its
  own seat's messages and marks a seat away when its socket closes. Pass-the-phone: locally (`host` in ui.js), through
  a link that turns every message into JSON text and back, as a network would.
- **Endings.** One person against the computer: clear the table and a tougher one is set up (as before). Two or more
  people: one table, last one standing; the game also ends once every person is out.
- **Lengths** (scripted people, a mix of casual, fan and expert; `node tests/party.js 8`; 10-second turns, a card for
  a wrong answer with the topic carrying on, and the hidden topic fuse):

  | Table | Typical length | Middle half | Rounds |
  |---|---|---|---|
  | 2 seats, 2 people | 6 min 30 s | 5:29 to 7:22 | 7 |
  | 6 seats, 3 people + 3 computer | 8 min | 6:39 to 8:56 | 10 |
  | 6 seats, 6 people | 12 min 15 s | 10:57 to 12:42 | 13 |
  | 10 seats, 4 people + 6 computer | 14 min 55 s | 13:24 to 16:08 | 18 |
  | 10 seats, 10 people | 21 min 30 s | 21:07 to 21:55 | 24 |

- **Hidden topic fuse** (tables with two or more people): each topic gets a secret 30 to 60 seconds of play. When it
  runs out, whoever holds the ball is booked and a new topic starts. Nothing on screen gives it away.

## Practice table and sports picker

Practice opens a set-up screen: 2 to 10 players (you and computer players) and a toy box of sports, each block showing
how many categories it has and whether it's niche. "Surprise me" picks three to five sports, "Niche only" picks the
seven niche ones. A full game needs 2 × (players − 1) + 3 categories without repeating; the button stays off until the
picked sports have that many. The last choice is remembered. The daily game is unchanged: you and the same five, the
same categories for everyone.

## Rules as built

- Hidden timer of 8–22 s per whistle, shared as the ball moves. If too little is left on a pass, it is topped up to a
  floor that starts at 7 s and drops by a second every three passes, down to 4 s, so long runs of quick passing still
  end. Quick Feet uses 6–12 s with a floor of 5 down to 3. The clock pauses while the ball is in the air (0.6 s) and
  while you pick a nutmeg target. Opponents also slow down as a period drags on.
- Holding the ball at the whistle: yellow. Second yellow: off. Last one standing clears the table; on your own against the
  computer, they come back wound up tighter (faster, know more, fewer slips) until you're sent off.
- The daily is saved as it goes (config plus every action). Refreshing or closing the page carries on from the same point;
  it can't be restarted for a better draw.
- A new category after every card, or sooner if fewer than three answers are left.
  If nothing is left, the whistle goes almost at once.
- Score: 1 per successful pass, plus a bonus for a rare answer. Rare answers in a row are "deep cuts": +2, +3, +4,
  then +5 each. A common answer or a card ends the run. Rare answers also give a NUTMEG: choose who gets it (a person has
  8 seconds to pick; computer players pick at random).
- DUMMY: every two rare answers earn one (you can hold one). On your ball, press Dummy to step over it: it runs on to the
  next player, scores nothing, and the clock is NOT topped up, so they inherit whatever time is left.
- VAR: once a game, after a rejected answer (not a repeat or a ban), press VAR. It counts, and goes on a check list
  saved on the device. Export it from the end screen as JSON.
- POWER-UP: the first rare answer in each round by a person earns one (hold one; computer players never get it). On
  your ball, press Power: a HINT shows the first letter of each word of an answer still to be had, a dot for every
  other letter ("K···· D·····"), only to you, for that round; or PICK THE NEXT CATEGORY from three, each from a
  different sport, any sport at all (not just the ones picked for the game). The clock stops while you choose (8 s,
  then the first is taken), and the pick won't come up again later. No picking in the daily, so it stays the same
  for everyone; the hint works there.
- START WITH POWER-UPS (set-up screen, practice and party only): every person starts with a power-up and a second
  chance. A house rule, and the quick way to try both without playing for them.
- SECOND CHANCE: a person's first rare answer earns one (once a game; computer players never get it). When that person
  would be sent off, they get one swipe at a mini-game picked from the sport (football → penalty, darts → darts,
  snooker → snooker, anything else at random). About 6 s with a lit fuse and no countdown. Hit it and they stay on with
  one yellow; miss and they're off. The whole table watches the same shot, with slow motion on close ones and a short
  replay. "Try the second chance" on the home screen has all three, with a running score.
  - PENALTY: swipe up from the ball. Direction aims, speed sets power (soft = low, hard = high, too hard = over),
    a curved swipe bends it. The keeper starts somewhere different each time, guesses a side, then reads the strike
    and dives. Post, bar, in off the post, over, wide, scuffed and saved are all possible.
  - DARTS: flick up. The dart flies a real arc: too soft drops low, too hard goes high, sideways aims. The target is
    three neighbouring segments or the bull ring, different each time. It thuds in and wobbles.
  - SNOOKER: drag back from the white (sideways aims, further = harder) and let go. Ball-to-ball collisions, cushions,
    jaws and pockets; the red can rattle in the jaws and stay out. It has to go in the lit pocket, and the white must
    stay up. Layouts are random but always have a pot on.
  - The result is worked out in `js/logic/minigames.js`, not the drawing: the swipe is sent as whole-number points on a
    1000 × 1333 pad and simulated with fixed time steps using only + − × ÷ and square roots, so the same swipe gives the
    same frames on every phone. The server logs the swipe and replays it.
- Spelling: accents, punctuation, spaces and case are ignored; small typos are forgiven (more for longer names);
  nicknames and aliases are listed per answer; surnames work for people. If a surname fits more than one unused answer
  ("Hill", "Higgins", "Anderson", "Williams", "Barcelona", "Los Angeles"), you are asked which.
- Opponents see what a person at the table sees: the category, what's been said, bans, how many passes, their own cards.
  They are never given the time left. Tension effects (rattle, sweat, the ref raising his whistle) are driven by the real clock
  but only the view sees them.

## Polish round (before online)

- Screens: home leads with Today's game and Party; Practice, the second chance and How it works sit in one row.
  Set-up keeps the category count and Wind it up pinned at the bottom. Every sport icon sits on a dark wooden token.
- Table: a running order strip across the top (who has it, who's next, then the rest in the order the ball goes),
  extra rows of crowd fill a tall phone, and name plates never drop below about 10 px on screen (12.5 px for the
  holder and whoever is next, who also gets a red "next" tab). Plates are drawn over the figures.
- Looks: each person picks hair, hat, kit, colour and skin on the set-up screen (saved on the phone). The room keeps
  a look as five small numbers and drops anything else.
- Names: no two players at a table share a name. Set-up blocks a clash; a computer player never shares a person's
  name; and the room numbers any clash that gets through ("Sam", "Sam 2").
- Characters: each has their own panic (Reg paces, Dilys fans herself, Baz windmills, Yuki shrinks...), celebration
  (Reg bows, Kev beats his chest, Gordon jigs...) and exit (Mo spins out, Pam and Gordon sulk off...).
- Crowd and referee: a Mexican wave and a nod for a rare answer; a gasp and the whistle lowered for a near miss (a
  pass with under a second left, never for a Dummy, which doesn't top the clock up); jeers, boards and a pointing
  referee for a red card.
- Tension now grows with how long the current period has run, not with the time left, so nothing on screen (rattle,
  sweat, the lights going down around the holder, the heartbeat, the throbbing name plate) can give the clock away.
- Best of three: a table of 2 or 3 (not solo against the computer) plays legs. Each leg is last one standing; everyone
  comes back on with cards wiped, and whoever went off first kicks off the next. First to 2 legs wins (with 3 players and
  three different leg winners, a fourth leg decides it). Legs show as pips in the running order. With scripted players,
  2 people average 4 minutes and 3 people about 8.

## Daily schedule

`#1` is 1 December 2026. Each day: 6 categories from 6 different sports, at most one sudden-death list, starting with an
approachable one (not a hard list).

**Days already played are frozen.** `data/daily-played.js` holds the exact picks for days 1 to 19 (the six rounds and the
next 30), written by `node tools/freeze-daily.js <last day> <git ref>` from the version that served them. Adding
categories never changes those days. Before adding more categories, run it again with the published commit so every day
that has already started anywhere in the world (UTC+14 is a day ahead) stays as it was.

**From day 20** each day:
- opens with a different sport from the day before (the sport that opened longest ago, among those with an easy list free);
- has at least 2 of football, NBA and NFL, and at least 2 niche sports;
- never repeats a headline category within 21 days. The only exception is the first week after the frozen days: those days
  used up to 3 niche lists a day, so 14 repeats in days 20 to 26 come back after 14 to 20 days instead.

A bigger table can outlast the six. Rounds 7 to 10 are picked to sit as far as possible from any recent or coming use.
Beyond round 10 the rest of the pool follows in a fixed order, the same for everyone.

## Topic memory (Practice and Party)

Each phone remembers the order it played topics in (`played` in local storage, last 600). A new Practice or Party game
takes topics it has never seen first, in a random order, then the ones seen longest ago. A topic only comes back once
every other topic of the chosen sports has been used. The opening topic is never the same topic or the same sport as the
last game's opener, and is never a hard list. The memory goes into the game's config, so a replay still rebuilds the game
exactly. The pick-the-next-category power-up still offers any sport, but only topics this phone hasn't had (the oldest
ones once fewer than three are left).

Round types: Classic, Switch (30% chance per pass that
direction flips), Quick Feet (only on easy lists). No answers are banned any more (the old No Big Ones rounds,
kept in past dailies, now play as Classic). Never the same type twice in a row, including into the overflow.

## Category data and sources

All lists were checked on 16 December 2026 against Wikipedia pages fetched that day (the page names are in each
category's `source` field). Corrections that checking made to my first drafts:

- Snooker world champions: added Wu Yize (2026).
- F1 champions: added Kimi Antonelli (2026, clinched in Mexico City).
- Wimbledon: added Martina Hingis (1997) and Linda Nosková (2026).
- Darts: Chris Landman removed (2023 WDF runner-up, not champion); added Shane McGuirk, Jimmy van Schie, Franko Giuliani.
- Davis Cup: added Argentina (2016).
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

### Added 17 December 2026 (15 categories)

Premier League clubs, Ballon d'Or winners, F1 constructors' champions, Test-playing nations, ATP world No. 1s, Masters
champions since 1980, Rugby World Cup nations, NFL teams, boxers who beat Muhammad Ali, Summer Olympic host countries,
Winter Olympic host cities, yokozuna since 1950, World's Strongest Man winners, men's Royal Rumble winners, and players
with an official 147. Each was checked against Wikipedia on 17 December 2026. Those pages were too long to read whole,
so parts were read from a summary of the page rather than its text:

- **147 makers.** Names before 2021 came from the summary. Five names I couldn't confirm myself were left out
  (Alfie Burden, David McLellan, Karl Burrows, Rory McLeod, and a "Jamie Jones" that may be Jak Jones).
- **Ballon d'Or** 1956–2000, **Masters** 1986–2026, **World's Strongest Man**, **Royal Rumble** from 2004, and
  **yokozuna** from 1973 rest on the summary; they agree with what I know up to mid-2026. The newest entries
  (Harry Kane 2026, Rory McIlroy 2026, Mitchell Hooper 2026, Roman Reigns 2026, Alexander Zverev as No. 1) are taken
  from the pages as they stood and couldn't be cross-checked.
- **F1 constructors.** The page shows the 2026 season as still in progress. The category only asks for teams that have won,
  so it doesn't depend on 2026.
- **Rugby World Cup nations.** The page contradicts itself on the count (25 or 26); the 26 here match its results table.

### Added 17 December 2026, second batch (102 categories, now 145)

Every sport now has at least 8 categories (UFC has 9). The thinnest went first: UFC, NBA, strongman, boxing and odd British
(`data/categories2.js`), then everything else (`categories3.js`, `categories4.js`). Lists were read from Wikipedia on
17 December 2026. Each category's `source` line says where any part came from a page summary or from memory.

**Lists that were written from memory have now been checked (polish round, 17 December 2026).** Each answer was checked
against a Wikipedia page (a winners table, a glossary, or the person's own article), and anything that couldn't be confirmed
was taken out:
- **Snooker terms**: dropped Cannon, Plant, Kiss, Double, Screw, Stun, Side, Miss, Respotted black, Re-rack and Deciding
  frame (either not labelled as snooker or in the part of the glossary the reader couldn't reach). Added glossary terms
  labelled snooker: colour ball, black ball, black spot, half-butt, in-hand, forced shot, flat-back pack, cocked-hat
  double, in-or-over shot.
- **Snooker nicknames**: all confirmed from each player's infobox except Ken Doherty, now "The Darlin' of Dublin" or
  "Crafty Ken". Added "Romford Slim" for Steve Davis.
- **F1 nicknames**: dropped Schumacher, Verstappen, Alonso, Sainz, Montoya and Moss (not found in the article text read),
  and Russell, Lauda, Webber, Vettel and Maldonado (found only in a summary). Mansell keeps "Il Leone" only. 12 drivers left.
- **Golf nicknames**: all confirmed except Palmer's "Arnie". Added The Great White Shark, Mr Fitness, The Slammer, The
  Bison and Txema.
- **Snowboarding**: dropped Ollie, Nollie, Grab, Method, Mute, Melon, Stalefish, Nose grab, Japan, McTwist, Double cork,
  Butter, Boardslide and Haakon flip. Added Tindy, back and front flip, snowboard cross, freeride, freestyle, terrain park,
  splitboard and Snurfer. 27 left.
- **Sumo countries**: Samoa moved from decoy to answer (Nankairyu reached maegashira 2); Canada is the new decoy.
  **Ozeki since 2000**: all confirmed; Kotomitsuki added (he was missing).
- **WrestleMania cities**: all confirmed from the events table or each early edition's own page; Inglewood added.
  Riyadh's decoy note now says "Not until 2027".
- **Stables**: all confirmed from each stable's own article. Demolition dropped as a decoy (a third member joined).
- Confirmed in full, no change: 500 Test wickets, US Open women's champions, PGA and Open champions (every year), WWE
  Champions, British Olympic athletics champions (each athlete's own article), British Winter Olympic champions including
  both curling line-ups.
- **Halftime headliners**: dropped Sting, Britney Spears and Missy Elliott (guests, not headliners). **Tag teams**: dropped
  MNM (its article calls it a stable) and The New Day (a trio for most of its run).
- Every sport still has at least 8 categories; none was removed whole.
- Decoy reasons ("Lost the 1997 final" and so on) are still mine.

**Read only from a summary of the page, not its text:** later UFC champions (after Cormier at heavyweight; lightweight and
welterweight lists), NBA MVPs and Slam Dunk winners after 2013, first draft picks from 1990, later Britain's and Europe's
Strongest Man winners, World's Strongest Man hosts, heavyweight champions, Olympic 100 m champions after 1932, decathlon
champions after 1976, World final losers after 1980, England Test captains Root, Stokes and Pope, Ryder Cup captains,
the last eight sumo stables, and the Super Bowl LX MVP and quarterback.

**Pages that contradicted themselves:** the televised nine-darters page says 49 players, but its table lists 54 names
(all 54 are in). The Champions Cup page says 13 winners in one place and lists 14 clubs.

**Left out because they couldn't be checked:** Ryder Cup venues, Challenge Cup winners, F1 one-win drivers and the
golf club list.

### Added 17 December 2026, third batch (30 categories, now 175)

Football, NBA and NFL from 8 categories each to 18. Every list was read in full from the Wikipedia page named in the
category's `source` line on 17 December 2026 (raw page text, not a summary); nothing was filled in from memory. Aliases
are common short names and spellings. Lists marked "selection" are a chosen part of the page, every entry still on it.

Football (`data/categories5.js`): World Cup Golden Boot winners, Premier League title-winning managers, PFA Players'
Player of the Year, clubs Ronaldo, Beckham or Ibrahimović played for, 100 Premier League goals, Women's Super League clubs,
World Cup-winning managers, football slang (selection of the glossary), named British derbies (league clubs only),
grounds that have hosted Premier League football.

NBA (`data/categories6.js`): Finals MVPs, Rookies of the Year, All-Star Game MVPs, Three-Point Contest winners, the 1992
Dream Team, title-winning coaches, Celtics in the Hall of Fame, old names of relocated teams, players by nickname
(selection), 60-point games.

NFL (`data/categories7.js`): AP MVPs, No. 1 draft picks since 1990, Heisman winners, Super Bowl host cities, Super
Bowl-winning coaches, top 32 career rushers, team mascots, nicknamed games and plays, Big Ten and SEC schools, teams that
have never won a Super Bowl.

Decoy notes in this batch were kept only when the same page confirms them; the rest are plain wrong answers.
Left out: the Golden Ball and Golden Glove (fewer than 12 winners), old NFL team names and NFL player nicknames (no page
found).

### Added 17 December 2026, fourth batch (36 categories, now 211)

Football, NBA and NFL from 18 categories each to 30. Same rules as the third batch: every list read in full from the
named Wikipedia page on 17 December 2026, nothing from memory, aliases only for common short names and spellings.
Decoy notes are kept only where the same page shows them (runners-up, a rank just outside a top 25, a nominee).

Football (`data/categories8.js`): managers who've won the European Cup or Champions League, Africa Cup of Nations
winners, the Premier League Hall of Fame, the 12 founder members of the Football League, the 42 SPFL clubs for 2026-27,
England's Euro 2022 squad, the 48 teams at the 2026 World Cup, UEFA Cup and Europa League winners, the 50 most expensive
transfers, countries that have hosted Euros games, England's top ten for caps or goals, World Cup hat-trick scorers.

NBA (`data/categories9.js`): Defensive Players of the Year, Sixth Men of the Year, Most Improved Players, Coaches of the
Year, top 25 career assists, top 25 career rebounders, mascots, teams that folded, the 75th Anniversary Team, the 72-10
Bulls, basketball terms H to Z (selection of the glossary), the 15 WNBA teams.

NFL (`data/categories10.js`): Defensive Players of the Year, Offensive Rookies of the Year, Defensive Rookies of the Year,
Coaches of the Year, Walter Payton Men of the Year, Comeback Players of the Year (since 1998), top 25 career receivers,
top 25 for touchdown passes, top 25 for sacks, Hall of Fame quarterbacks, teams that folded, Madden cover stars.

Choices made: the 2025 Africa Cup of Nations was awarded to Morocco on appeal and Senegal are appealing (the page says
so); both were already winners, so the list is the same either way. Two defunct BAA teams listed only by city, and the
1921 New York Giants and 1950 Baltimore Colts in the defunct NFL list, are left out because their names belong to other
teams. Madden covers leave out players only shown in the background. The London games idea was dropped (every franchise
has played there, so it's the same answers as current NFL teams), as were teams Brady beat in Super Bowls (7) and the
Euros winners (10), both under 12.

## Testing done

Answers on the server, picker, safety, search (18 December 2026, evening):
- `node tests/server.test.js`: 118 checks on Node; 114 against the Cloudflare build (`wrangler dev --var FAST:12`,
  rate limits on). New: no answer file or server-only code served; every message on every table scanned for any
  answer of the round in play (only answers already given, or ambiguous choices, may appear) and each round's list
  arriving only after it; a pass-the-phone game from set-up to full time, dropped and picked up again; bad set-ups
  turned away; junk of every kind in the lobby and mid-game (no faults); a flood of 800 messages from one phone
  (mostly dropped, the game carries on for everyone else); an oversized message; an offensive typed answer hidden
  from the table; look-alike letters in names; no real answer mistaken for an offensive one.
- Browsers on the Cloudflare build: 2 players (one drops out), 6 (2 slow, 2 drop out), 10 (3 slow, 3 drop out):
  all passed, the host's sports picks reaching every phone. A pass-the-phone game (3 people, 3 computer players) and
  today's game: no answer file fetched, round lists shown after each round, no page errors.
- `tools/check-no-answers.js` on the built site: 7,336 answer names checked, no list anywhere; the only hits are
  everyday words (sport names, "Georgia" the font).
- Found and fixed: one oversized message could take the whole Node server down.
- Known gap left: anyone can open quick-play seats with fake players (the rate limits slow it, but don't stop it).

Online on Cloudflare (18 December 2026):
- `node tests/server.test.js` (Node, 73 checks) and `BASE=http://127.0.0.1:8787 node tests/server.test.js` against the
  Cloudflare build in `wrangler dev --var FAST:12` (70 checks): rooms by code, the list, quick play, kicking, computer
  players, the rude-name filter, a whole game, dropping out and back, reactions, rematch, today's game on the
  server (pauses when you leave), every kind of table closing, and no answers, decoys, time left or seed on the wire.
- `node tests/browsers.js` with real browsers (Chromium), `wrangler dev --var FAST:2`: 2 players (quick play 1 v 1,
  one drops out), 6 players (2 on a slow 400 ms / 40 KB/s connection, 2 drop out) and 10 players (3 slow, 3 drop out).
  One dropout closes the tab and opens the game again; the others lose the signal for ten seconds. All passed: same
  table and same winner on every phone, everyone back in their seat mid-game, reactions reaching everyone,
  rematch, no page errors, nothing secret in any message.
- Snooker set-up for the second chance: about 20 ms on average (was 300 ms), 90 ms at worst (was 930 ms), so one
  table's snooker no longer holds up anything else. Hit rates now: first-timer 39%, practised 80%.
- Security review: seats come only from the connection; every action, reaction and name is checked on the
  server; actions are limited to 6 a second per seat (the game log can't be flooded) and messages to 40 a second per
  connection; request bodies over 2 KB are never read; sockets and room creation only from the game's own page;
  addresses are only kept hashed, salted per table, and wiped with it; the page gets a strict Content-Security-Policy.
  Known gaps: the answer files are still downloadable for pass-the-phone (by choice), so a determined online player
  could look answers up in another tab; and anyone can open quick-play seats with fake players, which the host can't
  remove (only rooms you host have Remove).


- Power-ups: room tests cover earning (once a round), the hint going only to its user and fitting a real answer,
  the clock stopping during a pick, three options from three sports kept private, the pick becoming the next round
  and not repeating, the slow-pick default, no pick in the daily, a pick replaying the same, and the start-with
  rule. Scripted people used 49 picks in 20 six-seat games with no leaks.

- Second chance: `node tests/minigames.test.js` checks determinism, varied set-ups, junk/tap/empty swipes missing, and
  hit rates for a simulated first-timer and a practised player (aim: about 1 in 3 and 2 in 3). Measured with a swipe
  model that adds human-sized wobble to direction, speed and curl (not real people): penalty 30% / 68%, darts 26% / 73%,
  snooker 40% / 65%; computer stand-ins at skill 0 / 1: 31/68, 30/68, 25/70. Room tests cover a good shot (stays on),
  a bad shot (off), only the sent-off seat can shoot, junk swipes refused, and replay giving the same result. In a phone-
  size browser: touch swipes on all three games played without the page scrolling; doing nothing burns the fuse out.

- `node tests/logic.test.js`: 15,000+ checks: every answer in all 211 categories resolves to itself, no decoy leaks into a
  real answer, typo and accent cases, surname ambiguity, number words, 120 days of schedule rules, determinism.
- `node tests/room.test.js`: seat limits, actions from the wrong seat refused, no secret keys in any message at any seat,
  private options only to their seat, replay rebuilding a game exactly (same hidden clock), a daily restored mid-game,
  someone dropping out and coming back, and 16 full games at 2, 6 and 10 seats with 2 to 10 people.
- A fuzz run of 1,500 random tables (2 to 10 seats, random people and computers, random sports, random drop-outs):
  no errors, none stuck, nothing leaked.
- `node tests/sim.js 200`: on your own against five, scripted players (casual / fan / expert) clear the first table
  about 20% / 63% / 94% of the time.
- Browser, phone-sized: the set-up rules (nothing picked, too few, niche only, 10 players, surprise), tables at 2, 6 and 10
  seats, a 10-seat game with three people (two on their own JSON links) and one dropping out, and a daily refreshed
  mid-game that carried on with the same category, cards and score. No page errors.
- Earlier: performance with the CPU throttled 4×, keyboard focus, storage blocked, reduced motion, all six exits.

`?speed=4` on the URL speeds the clock up. It's for testing.
