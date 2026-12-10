# Courtside GM — NBA General Manager sim

A browser game where you run a real NBA franchise for the 2026-27 season and beyond.
No install or build step: open `index.html` in Chrome/Edge/Firefox/Safari (or serve the folder with
`python3 -m http.server`). Progress autosaves to the browser, and you can export/import saves from Settings.

## What's in it
- **Real league data**: all 30 teams and all 529 players on current NBA rosters (stars, two-ways and deep-bench guys),
  with real contracts, injuries, and 2025-26 + 2026-27 stats. Ratings (0–99, 15 attributes) come from those real stats.
- **Front office**: trades (salary matching, picks, AI valuation, "what would you give?"), scouting with fog of war,
  draft lottery and a two-round draft, re-signing, free agency, releases, payroll/tax tracking, and multi-season progression and retirements.
- **Coaching**: starters, minute targets for every player, auto/assistant rotation, plus pace, offensive focus, defensive scheme and double-teams.
- **Season**: a full 82-game schedule on a calendar. Sim a day, a week, a month, to the trade deadline or the playoffs,
  or click any date/game and sim to it. The play-in, a 16-team bracket, awards and history are included.
- **Live matches**: a 2D animated court with commentary and live box scores. Speeds are 1×/2×/4×, Highlights-only or Timelapse.
  You get team talks before the game and at every break, can talk to individual players, change tactics, make subs and call 7 timeouts.
  Touchline prompts appear for opponent runs, cold shooters, hot stars, foul trouble and blowouts.
- **3 clutch moments per game**: pick a shooter and shot type, then release inside the green window.
  The window gets smaller for harder shots (rim → mid → three), later in the game and in closer games, and bigger for better shooters.

## Rebuilding the data
`tools/build_data.py` regenerates `js/data.js` from ESPN roster JSON and Basketball-Reference stats/contract pages
(see the docstring for the input files).
