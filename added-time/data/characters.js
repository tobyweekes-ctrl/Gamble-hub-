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
      strong: 'Snooker, darts, cricket, golf', weak: 'NBA, UFC, NFL',
      knowledge: { snooker: 0.97, darts: 0.85, cricket: 0.85, golf: 0.75, football: 0.6, boxing: 0.65, rugby: 0.6, athletics: 0.55, tennis: 0.6, oddball: 0.7,
        f1: 0.5, winter: 0.35, sumo: 0.2, strongman: 0.45, wrestling: 0.5, nfl: 0.15, nba: 0.12, ufc: 0.12, _: 0.4 },
      speed: 3.6, nerves: 0.15, blunder: 0.07, memory: 0.8,
      paint: { body: '#5d6b3a', trim: '#8a5a2b', skin: '#e2b48f', hair: '#e8e4d8', base: '#6b2f23', accent: '#c9a13b' },
      look: 'grandad',
      // how they panic holding it late, celebrate a deep cut, and leave when sent off
      style: { panic: 'pace', celebrate: 'bow', exit: 'topple' }
    },
    {
      id: 'dilys', name: 'Dilys', full: 'Dr Dilys Marsh',
      blurb: 'Knows everything. Has said so. Goes to pieces the moment anyone is watching.',
      strong: 'Tennis, athletics, golf, winter sports', weak: 'Wrestling, strongman, NFL',
      knowledge: { tennis: 0.9, athletics: 0.9, winter: 0.85, golf: 0.75, cricket: 0.75, football: 0.7, f1: 0.75, rugby: 0.7, snooker: 0.65, darts: 0.55,
        sumo: 0.6, boxing: 0.6, oddball: 0.7, nba: 0.5, ufc: 0.4, nfl: 0.3, strongman: 0.3, wrestling: 0.2, _: 0.6 },
      speed: 2.2, nerves: 1.0, blunder: 0.06, memory: 0.95,
      paint: { body: '#7b2d2a', trim: '#d9c9a3', skin: '#f0c9a8', hair: '#3b2a1e', base: '#24384a', accent: '#d9c9a3' },
      look: 'prof',
      // how they panic holding it late, celebrate a deep cut, and leave when sent off
      style: { panic: 'fan', celebrate: 'clap', exit: 'hook' }
    },
    {
      id: 'kev', name: 'Kev', full: 'Kev "Tank" Doyle',
      blurb: 'Answers first, thinks later. Has never thought later.',
      strong: 'Strongman, UFC, boxing, wrestling, NFL', weak: 'Tennis, golf, winter sports',
      knowledge: { strongman: 0.95, ufc: 0.9, boxing: 0.85, wrestling: 0.9, nfl: 0.7, football: 0.7, rugby: 0.65, nba: 0.55, darts: 0.5, f1: 0.45, sumo: 0.5,
        cricket: 0.3, snooker: 0.3, athletics: 0.45, oddball: 0.5, tennis: 0.2, golf: 0.15, winter: 0.15, _: 0.4 },
      speed: 1.85, nerves: 0.3, blunder: 0.22, memory: 0.6,
      paint: { body: '#b8862f', trim: '#2b2b2b', skin: '#c98f68', hair: '#2b1d14', base: '#3e4a2e', accent: '#a3302b' },
      look: 'kev',
      // how they panic holding it late, celebrate a deep cut, and leave when sent off
      style: { panic: 'bounce', celebrate: 'chest', exit: 'spring' }
    },
    {
      id: 'nadia', name: 'Nadia', full: 'Nadia "Lag" Kowal',
      blurb: 'Fifteen. Plays everything on a screen. Thinks cricket is a lifestyle choice.',
      strong: 'NBA, F1, football, UFC', weak: 'Cricket, snooker, darts, golf',
      knowledge: { nba: 0.9, f1: 0.88, football: 0.82, nfl: 0.65, ufc: 0.75, tennis: 0.55, athletics: 0.5, winter: 0.45, wrestling: 0.55,
        boxing: 0.5, sumo: 0.45, strongman: 0.35, rugby: 0.3, oddball: 0.35, golf: 0.15, darts: 0.2, snooker: 0.12, cricket: 0.08, _: 0.4 },
      speed: 1.9, nerves: 0.45, blunder: 0.12, memory: 0.85,
      paint: { body: '#2f5e4e', trim: '#e3d3b0', skin: '#e9c4a0', hair: '#b3462e', base: '#5a2f4a', accent: '#e3d3b0' },
      look: 'nadia',
      // how they panic holding it late, celebrate a deep cut, and leave when sent off
      style: { panic: 'freeze', celebrate: 'pump', exit: 'flip' }
    },
    {
      id: 'thelma', name: 'Thelma', full: 'Thelma from the Feathers',
      blurb: 'Landlady. Runs the darts league, the quiz and most of the village. Forgets what she just said.',
      strong: 'Darts, odd British sports, golf, rugby', weak: 'F1, NFL, NBA',
      knowledge: { darts: 0.92, oddball: 0.95, golf: 0.7, rugby: 0.75, football: 0.65, snooker: 0.7, cricket: 0.6, boxing: 0.6, tennis: 0.65, strongman: 0.55, athletics: 0.5,
        winter: 0.45, sumo: 0.3, wrestling: 0.45, ufc: 0.3, nba: 0.2, f1: 0.25, nfl: 0.15, _: 0.45 },
      speed: 2.8, nerves: 0.35, blunder: 0.08, memory: 0.55,
      paint: { body: '#6a3b5c', trim: '#e8dcc0', skin: '#efc2a4', hair: '#c7b07a', base: '#2f4a3c', accent: '#d8b44a' },
      look: 'thelma',
      // how they panic holding it late, celebrate a deep cut, and leave when sent off
      style: { panic: 'clutch', celebrate: 'wave', exit: 'claw' }
    },
    {
      id: 'mo', name: 'Mo', full: 'Mo from the cab rank',
      blurb: 'Drives nights. Rings the phone-in every night. Has been cut off by every presenter in the country.',
      strong: 'Football, boxing, cricket, darts', weak: 'Winter sports, sumo, NFL',
      knowledge: { football: 0.92, boxing: 0.85, cricket: 0.8, darts: 0.75, snooker: 0.65, rugby: 0.55, f1: 0.6, tennis: 0.5, golf: 0.45, athletics: 0.55,
        ufc: 0.55, wrestling: 0.45, oddball: 0.6, strongman: 0.4, nba: 0.3, nfl: 0.2, winter: 0.15, sumo: 0.15, _: 0.45 },
      speed: 2.0, nerves: 0.25, blunder: 0.14, memory: 0.7,
      paint: { body: '#3e5b7a', trim: '#d6a93a', skin: '#b67a52', hair: '#1f1813', base: '#7a4527', accent: '#d6a93a' },
      look: 'mo',
      // how they panic holding it late, celebrate a deep cut, and leave when sent off
      style: { panic: 'shake', celebrate: 'pump', exit: 'spinout' }
    },
    {
      id: 'pam', name: 'Pam', full: 'Auntie Pam, club secretary',
      blurb: 'Secretary of the golf club since 1987. Has a rule for everything, and a form for the rules.',
      strong: 'Golf, tennis, rugby, cricket', weak: 'UFC, wrestling, NBA',
      knowledge: { golf: 0.95, tennis: 0.88, rugby: 0.8, cricket: 0.75, athletics: 0.7, winter: 0.65, snooker: 0.6, football: 0.55, f1: 0.55, oddball: 0.75,
        darts: 0.45, boxing: 0.35, strongman: 0.3, sumo: 0.35, nfl: 0.25, nba: 0.2, wrestling: 0.12, ufc: 0.12, _: 0.5 },
      speed: 2.9, nerves: 0.6, blunder: 0.05, memory: 0.95,
      paint: { body: '#2f4a3c', trim: '#efe3c6', skin: '#efc6a8', hair: '#d8d2c4', base: '#a8342b', accent: '#efe3c6' },
      look: 'pam',
      // how they panic holding it late, celebrate a deep cut, and leave when sent off
      style: { panic: 'pearls', celebrate: 'clap', exit: 'sulk' }
    },
    {
      id: 'baz', name: 'Baz', full: 'Baz "The Bulldozer" Pike',
      blurb: 'Wrestled in the eighties as The Bulldozer. Now teaches PE. Still does the entrance.',
      strong: 'Wrestling, strongman, UFC, NFL', weak: 'Tennis, golf, snooker',
      knowledge: { wrestling: 0.97, strongman: 0.88, ufc: 0.75, nfl: 0.75, boxing: 0.7, rugby: 0.7, athletics: 0.6, football: 0.55, nba: 0.6, sumo: 0.55,
        oddball: 0.5, darts: 0.4, cricket: 0.3, f1: 0.35, winter: 0.3, snooker: 0.2, golf: 0.2, tennis: 0.2, _: 0.4 },
      speed: 2.3, nerves: 0.5, blunder: 0.16, memory: 0.65,
      paint: { body: '#a8342b', trim: '#efe3c6', skin: '#d9a47e', hair: '#5a3b22', base: '#25211d', accent: '#d6a93a' },
      look: 'baz',
      // how they panic holding it late, celebrate a deep cut, and leave when sent off
      style: { panic: 'windmill', celebrate: 'chest', exit: 'trapdoor' }
    },
    {
      id: 'yuki', name: 'Yuki', full: 'Yuki, on exchange',
      blurb: 'Here for a year to study. Studies the sport pages. Quietly better than all of you.',
      strong: 'Sumo, winter sports, athletics, tennis', weak: 'Darts, rugby league, odd British sports',
      knowledge: { sumo: 0.97, winter: 0.88, athletics: 0.82, tennis: 0.8, f1: 0.7, football: 0.65, nba: 0.6, golf: 0.55, wrestling: 0.6, ufc: 0.45,
        boxing: 0.45, nfl: 0.4, snooker: 0.35, strongman: 0.4, cricket: 0.25, rugby: 0.35, darts: 0.2, oddball: 0.12, _: 0.45 },
      speed: 2.4, nerves: 0.7, blunder: 0.04, memory: 0.98,
      paint: { body: '#efe3c6', trim: '#3e5b7a', skin: '#efcfae', hair: '#1f1813', base: '#3e5b7a', accent: '#a8342b' },
      look: 'yuki',
      // how they panic holding it late, celebrate a deep cut, and leave when sent off
      style: { panic: 'shrink', celebrate: 'jump', exit: 'flip' }
    },
    {
      id: 'gordon', name: 'Gordon', full: 'Gordon "The Stats" Bell',
      blurb: 'Keeps every score since 1979 in a ring binder. Knows the numbers. Unsure about the names.',
      strong: 'F1, cricket, athletics, NBA', weak: 'Wrestling, sumo, odd British sports',
      knowledge: { f1: 0.9, cricket: 0.9, athletics: 0.85, nba: 0.8, nfl: 0.7, football: 0.7, tennis: 0.7, golf: 0.65, snooker: 0.6, darts: 0.6,
        rugby: 0.55, boxing: 0.5, ufc: 0.45, winter: 0.55, strongman: 0.3, oddball: 0.3, sumo: 0.25, wrestling: 0.2, _: 0.5 },
      speed: 3.1, nerves: 0.4, blunder: 0.06, memory: 0.99,
      paint: { body: '#7a4527', trim: '#e8dcc0', skin: '#e9bf9c', hair: '#8a8478', base: '#2f4a3c', accent: '#d6a93a' },
      look: 'gordon',
      // how they panic holding it late, celebrate a deep cut, and leave when sent off
      style: { panic: 'wipe', celebrate: 'spin', exit: 'sulk' }
    }
  ];

  /* Plays for a person who has dropped out, until they come back. Average at everything, on purpose. */
  const SUB = {
    id: 'sub', name: 'Sub', full: 'The Sub', style: { panic: 'shake', celebrate: 'jump', exit: 'sulk' }, blurb: 'Warming up on the touchline since 1974.',
    knowledge: { _: 0.45 }, speed: 2.8, nerves: 0.4, blunder: 0.1, memory: 0.8,
    paint: { body: '#5a5248', trim: '#efe3c6', skin: '#e2b48f', hair: '#3a2c20', base: '#5a5248', accent: '#efe3c6' },
    look: 'punter'
  };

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
    },
    mo: {
      pass: ['First time caller.', 'Back of the net.', 'Long-time listener.', 'Told you.', 'Turn it up.', 'Sorted, boss.'],
      wrong: ['I\'ve lost the signal.', 'You\'re breaking up.', 'They cut me off.', 'Hold on, hold on.'],
      yellow: ['Disgraceful. I\'m ringing in.', 'Absolute shambles.', 'VAR, mate. VAR.'],
      red: ['I\'ll take it up with the gaffer.', 'Off the air.', 'Bring on the phone-in.'],
      think: ['It\'s on the tip of me...', 'Bear with.', 'Now listen...', 'I said this in 1996...'],
      gloat: ['Called it.', 'Lovely stuff.', 'Phones are open.']
    },
    pam: {
      pass: ['As per the minutes.', 'Quite.', 'Noted.', 'In order.', 'Proceed.', 'Splendid.'],
      wrong: ['I\'ll need to check the handbook.', 'Strike that.', 'Not minuted.', 'A clerical error.'],
      yellow: ['I shall be writing to the committee.', 'Most irregular.', 'Under protest.'],
      red: ['I resign. Again.', 'This will go to the AGM.', 'Disgraceful conduct.'],
      think: ['Now, let me see...', 'One moment, please.', 'Item four...', 'Mm, mm.'],
      gloat: ['Rules are rules.', 'Do sign out.', 'Dress code, dear.']
    },
    baz: {
      pass: ['Ohhh yeah.', 'Bulldozed.', 'Ring the bell.', 'One, two, three.', 'Feel it.', 'Laps, everyone.'],
      wrong: ['Scripted.', 'That\'s a work.', 'The ref missed it.', 'I botched it.'],
      yellow: ['Screwjob!', 'That\'s heat, that.', 'You\'ll get yours.'],
      red: ['I\'ll be back for the rematch.', 'To the back.', 'Get me a chair.'],
      think: ['Hold on, brother.', 'Three... two...', 'Kayfabe...', 'Hmm, brother.'],
      gloat: ['Pinned.', 'Ding ding.', 'Showers.']
    },
    yuki: {
      pass: ['Correct.', 'Simple.', 'Next, please.', 'Thank you.', 'Of course.', 'Easy one.'],
      wrong: ['Ah. Sorry.', 'Hm. No.', 'My mistake.', 'I translated badly.'],
      yellow: ['Very rude.', 'Not polite.', 'Hm.'],
      red: ['I will study more.', 'Next year.', 'Okay. Okay.'],
      think: ['Mm...', 'Let me think.', 'One moment.', 'Ah, I know this.'],
      gloat: ['Unlucky.', 'Sorry.', 'Oh dear.']
    },
    gordon: {
      pass: ['Statistically sound.', 'Recorded.', 'As the figures show.', 'Entered.', 'Correct to two places.', 'Tidy.'],
      wrong: ['Rounding error.', 'Wrong column.', 'Typo in the binder.', 'Revised figures.'],
      yellow: ['That\'s an outlier.', 'I dispute the sample.', 'Margin of error.'],
      red: ['I\'ll note that down.', 'Small sample size.', 'For the record: robbed.'],
      think: ['Checking the binder...', 'Page forty...', 'Let me cross-reference.', 'Hm. Hm.'],
      gloat: ['As predicted.', 'Regression to the mean.', 'Noted.']
    },
    sub: {
      pass: ['Keeping it warm.', 'Done.', 'There you go.'],
      wrong: ['Not my sport.', 'Fair enough.'],
      yellow: ['Not my fault.', 'I\'ve only just come on.'],
      red: ['Never even warmed up.', 'Typical.'],
      think: ['Er...', 'Bear with.'],
      gloat: ['Unlucky.']
    }
  };

  const api = { CHARACTERS, LINES, SUB };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AT_CHARACTERS = api;
})(typeof window !== 'undefined' ? window : globalThis);
