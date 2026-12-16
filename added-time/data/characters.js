/* Added Time — opponent definitions. Pure data: no game logic here.
   knowledge: 0..1 per sport (default used when a sport is missing)
   speed: seconds of typical thinking time before an answer
   nerves: how much pressure (passes this whistle, own yellow card) slows them
   blunder: chance per attempt of a wrong answer (decoy or repeat)
   memory: chance they avoid repeating an answer already said */
(function (root) {
  const CHARACTERS = [
    {
      id: 'reg', name: 'Reg', full: 'Grandad Reg',
      blurb: 'Seventy-nine. Has seen every Crucible final. Remembers none of his grandchildren.',
      strong: 'Snooker, darts, cricket, golf', weak: 'Esports, NBA, UFC',
      knowledge: { snooker: 0.97, darts: 0.85, cricket: 0.85, golf: 0.75, football: 0.6, boxing: 0.65, rugby: 0.6, athletics: 0.55, tennis: 0.6, oddball: 0.7,
        f1: 0.5, cycling: 0.4, winter: 0.35, sumo: 0.2, strongman: 0.45, wrestling: 0.5, nfl: 0.15, nba: 0.12, ufc: 0.12, esports: 0.03, _: 0.4 },
      speed: 3.6, nerves: 0.15, blunder: 0.07, memory: 0.8,
      paint: { body: '#5d6b3a', trim: '#8a5a2b', skin: '#e2b48f', hair: '#e8e4d8', base: '#6b2f23', accent: '#c9a13b' },
      look: 'grandad'
    },
    {
      id: 'dilys', name: 'Dilys', full: 'Dr Dilys Marsh',
      blurb: 'Knows everything. Has said so. Goes to pieces the moment anyone is watching.',
      strong: 'Tennis, athletics, cycling, winter sports', weak: 'Wrestling, strongman, NFL',
      knowledge: { tennis: 0.9, athletics: 0.9, cycling: 0.85, winter: 0.85, golf: 0.75, cricket: 0.75, football: 0.7, f1: 0.75, rugby: 0.7, snooker: 0.65, darts: 0.55,
        sumo: 0.6, boxing: 0.6, oddball: 0.7, nba: 0.5, esports: 0.35, ufc: 0.4, nfl: 0.3, strongman: 0.3, wrestling: 0.2, _: 0.6 },
      speed: 2.2, nerves: 1.0, blunder: 0.06, memory: 0.95,
      paint: { body: '#7b2d2a', trim: '#d9c9a3', skin: '#f0c9a8', hair: '#3b2a1e', base: '#24384a', accent: '#d9c9a3' },
      look: 'prof'
    },
    {
      id: 'kev', name: 'Kev', full: 'Kev "Tank" Doyle',
      blurb: 'Answers first, thinks later. Has never thought later.',
      strong: 'Strongman, UFC, boxing, wrestling, NFL', weak: 'Tennis, golf, winter sports',
      knowledge: { strongman: 0.95, ufc: 0.9, boxing: 0.85, wrestling: 0.9, nfl: 0.7, football: 0.7, rugby: 0.65, nba: 0.55, darts: 0.5, f1: 0.45, sumo: 0.5,
        cricket: 0.3, snooker: 0.3, cycling: 0.25, athletics: 0.45, esports: 0.45, oddball: 0.5, tennis: 0.2, golf: 0.15, winter: 0.15, _: 0.4 },
      speed: 1.85, nerves: 0.3, blunder: 0.22, memory: 0.6,
      paint: { body: '#b8862f', trim: '#2b2b2b', skin: '#c98f68', hair: '#2b1d14', base: '#3e4a2e', accent: '#a3302b' },
      look: 'kev'
    },
    {
      id: 'nadia', name: 'Nadia', full: 'Nadia "Lag" Kowal',
      blurb: 'Fifteen. Plays everything on a screen. Thinks cricket is a lifestyle choice.',
      strong: 'Esports, NBA, F1, football', weak: 'Cricket, snooker, darts, golf',
      knowledge: { esports: 0.97, nba: 0.85, f1: 0.85, football: 0.8, nfl: 0.6, ufc: 0.6, tennis: 0.55, athletics: 0.5, winter: 0.45, cycling: 0.4, wrestling: 0.55,
        boxing: 0.5, sumo: 0.45, strongman: 0.35, rugby: 0.3, oddball: 0.35, golf: 0.15, darts: 0.2, snooker: 0.12, cricket: 0.08, _: 0.4 },
      speed: 1.9, nerves: 0.45, blunder: 0.12, memory: 0.85,
      paint: { body: '#2f5e4e', trim: '#e3d3b0', skin: '#e9c4a0', hair: '#b3462e', base: '#5a2f4a', accent: '#e3d3b0' },
      look: 'nadia'
    },
    {
      id: 'thelma', name: 'Thelma', full: 'Thelma from the Feathers',
      blurb: 'Landlady. Runs the darts league, the quiz and most of the village. Forgets what she just said.',
      strong: 'Darts, odd British sports, golf, rugby', weak: 'F1, NFL, esports',
      knowledge: { darts: 0.92, oddball: 0.95, golf: 0.7, rugby: 0.75, football: 0.65, snooker: 0.7, cricket: 0.6, boxing: 0.6, tennis: 0.65, strongman: 0.55, athletics: 0.5,
        cycling: 0.45, winter: 0.45, sumo: 0.3, wrestling: 0.45, ufc: 0.3, nba: 0.2, f1: 0.25, nfl: 0.15, esports: 0.08, _: 0.45 },
      speed: 2.8, nerves: 0.35, blunder: 0.08, memory: 0.55,
      paint: { body: '#6a3b5c', trim: '#e8dcc0', skin: '#efc2a4', hair: '#c7b07a', base: '#2f4a3c', accent: '#d8b44a' },
      look: 'thelma'
    }
  ];

  /* Reactions. Short and dry. Picked without repeating until a pool runs dry. */
  const LINES = {
    reg: {
      pass: ['Steady.', 'Lovely.', 'There you go, son.', 'Easy as that.', 'Done it before.', 'Next.'],
      wrong: ['That was a joke.', 'Ignore me.', 'Was that wrong? Well.', 'My mistake. Your problem.'],
      yellow: ['I was resting my eyes.', 'Rubbish whistle.', 'Bit harsh.'],
      red: ['Fetch my coat.', 'I was leaving anyway.', 'Robbed.'],
      think: ['Now then...', 'Hang about...', 'In my day...', 'Mmm.'],
      gloat: ['Ha.', 'Unlucky.', 'Shame.']
    },
    dilys: {
      pass: ['Obviously.', 'Elementary.', 'As I said.', 'Do keep up.', 'Textbook.', 'Correct, naturally.'],
      wrong: ['That is... no.', 'A slip.', 'I meant the other one.', 'Don\'t write that down.'],
      yellow: ['I knew it. I knew it!', 'Unfair. Procedurally.', 'I had it on the tip of—'],
      red: ['I shall be writing to someone.', 'This is not over.', 'Appalling.'],
      think: ['Hm. Hm. Hmmm.', 'It\'s... it\'s...', 'Don\'t look at me.', 'Give me a second.'],
      gloat: ['Predictable.', 'As forecast.', 'Statistically inevitable.']
    },
    kev: {
      pass: ['Get in.', 'Boom.', 'Easy.', 'Too strong.', 'Have that.', 'Lightweight.'],
      wrong: ['Worth a go.', 'Close enough?', 'That counts.', 'Ref!'],
      yellow: ['Never.', 'Joke.', 'Wasn\'t even holding it.'],
      red: ['I\'ll see you outside.', 'Bottled it.', 'Rigged.'],
      think: ['Er...', 'Hang on, hang on.', 'It\'s the one with...', 'Thingy.'],
      gloat: ['Unlucky, mate.', 'Get off.', 'Ta-ra.']
    },
    nadia: {
      pass: ['GG.', 'Easy.', 'Lol.', 'Next.', 'Skill issue.', 'Sorted.'],
      wrong: ['Lag.', 'Autocorrect.', 'That was ironic.', 'Typo.'],
      yellow: ['Literally lag.', 'Not fair.', 'Okay boomer.'],
      red: ['Rage quit.', 'Uninstalling.', 'Whatever.'],
      think: ['Wait wait wait.', 'Um.', 'Buffering...', 'One sec.'],
      gloat: ['Unlucky.', 'Rip.', 'L.']
    },
    thelma: {
      pass: ['There you are, love.', 'On the house.', 'Lovely jubbly.', 'Ta.', 'Next round.', 'Easy, petal.'],
      wrong: ['Has someone said that?', 'Oh, was it?', 'I\'m thinking of my ex.', 'Don\'t tell the regulars.'],
      yellow: ['Well I never.', 'Cheeky beggar.', 'I\'ll remember that.'],
      red: ['Last orders for me.', 'You\'re all barred.', 'Charming.'],
      think: ['Ooh, now...', 'It\'s on the tip...', 'Let me think, love.', 'Ooh.'],
      gloat: ['Aww.', 'Bless.', 'Shame, that.']
    }
  };

  const api = { CHARACTERS, LINES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AT_CHARACTERS = api;
})(typeof window !== 'undefined' ? window : globalThis);
