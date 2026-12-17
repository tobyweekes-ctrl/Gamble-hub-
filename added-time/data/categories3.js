/* Added Time: more categories, part 3 (added 17 December 2026). Same format as categories.js.
   Darts, snooker, football, F1, cricket, tennis and athletics.
   Sources were read on 17 Dec 2026. Where part of a list came from a page summary or from memory, the source line says so;
   README.md lists what could not be verified. */
(function (root) {
  const C = '2026-12-17';
  const LIST = [
  /* ---------------- Darts ---------------- */
  {
    id: 'matchplay', sport: 'darts', kind: 'winners', difficulty: 2, people: true,
    title: "World Matchplay winners", hint: "Blackpool, every July",
    source: "Wikipedia: World Matchplay (darts), finals table to 2026", checked: C,
    answers: ["Phil Taylor|The Power|!big", "Michael van Gerwen|MvG|Mighty Mike|!big", "Luke Littler|The Nuke|!big", "Gary Anderson|Flying Scotsman",
      "Peter Wright|Snakebite", "James Wade|The Machine", "Rob Cross|Voltage", "Luke Humphries|Cool Hand Luke", "Nathan Aspinall|The Asp",
      "Dimitri Van den Bergh|DreamMaker", "Rod Harrington|!rare", "Colin Lloyd|Jaws|!rare", "Peter Evison|!rare", "Larry Butler|!rare"],
    decoys: ["Raymond van Barneveld|Never won the Matchplay.", "Gerwyn Price|Not this one.", "Michael Smith|Not this one.", "Adrian Lewis|Not this one."]
  },
  {
    id: 'premier-league', sport: 'darts', kind: 'winners', difficulty: 2, short: true, people: true,
    title: "Premier League Darts winners", hint: "Sudden death: only nine",
    source: "Wikipedia: Premier League Darts, finals table 2005 to 2026", checked: C,
    answers: ["Phil Taylor|The Power|!big", "Michael van Gerwen|MvG|!big", "Luke Littler|The Nuke", "James Wade|The Machine", "Gary Anderson|Flying Scotsman",
      "Raymond van Barneveld|Barney|RvB", "Glen Durrant|Duzza", "Jonny Clayton|The Ferret", "Luke Humphries|Cool Hand Luke|!rare"],
    decoys: ["Peter Wright|Lost finals, never won.", "Gerwyn Price|Never won it.", "Michael Smith|Never won it.", "Adrian Lewis|Never won it."]
  },
  {
    id: 'uk-open', sport: 'darts', kind: 'winners', difficulty: 3, people: true,
    title: "UK Open darts winners", hint: "The FA Cup of darts, since 2003",
    source: "Wikipedia: UK Open, finals table 2003 to 2026", checked: C,
    answers: ["Phil Taylor|The Power|!big", "Michael van Gerwen|MvG|!big", "Luke Littler|The Nuke", "James Wade|The Machine", "Raymond van Barneveld|Barney",
      "Gary Anderson", "Peter Wright|Snakebite", "Adrian Lewis|Jackpot", "Nathan Aspinall|The Asp", "Dimitri Van den Bergh", "Danny Noppert|The Freeze",
      "Andrew Gilding|Goldfinger|!rare", "Robert Thornton|The Thorn|!rare", "Roland Scholten|!rare"],
    decoys: ["Gerwyn Price|Never won it.", "Rob Cross|Never won it.", "Luke Humphries|Never won it.", "Michael Smith|Never won it."]
  },
  {
    id: 'grand-slam', sport: 'darts', kind: 'winners', difficulty: 3, short: true, people: true,
    title: "Grand Slam of Darts winners", hint: "Sudden death: only nine",
    source: "Wikipedia: Grand Slam of Darts, finals table 2007 to 2026", checked: C,
    answers: ["Phil Taylor|The Power|!big", "Michael van Gerwen|MvG|!big", "Gerwyn Price|The Iceman", "Luke Littler|The Nuke", "Luke Humphries",
      "Raymond van Barneveld|Barney", "Michael Smith|Bully Boy", "José de Sousa|Jose de Sousa|The Special One", "Scott Waites|!rare"],
    decoys: ["Gary Anderson|Never won it.", "Peter Wright|Never won it.", "Rob Cross|Never won it.", "Gian van Veen|Lost the 2026 final."]
  },
  {
    id: 'nine-darters', sport: 'darts', kind: 'people', difficulty: 3, people: true,
    title: "Players with a televised nine-darter", hint: "On the telly, not the pub",
    source: "Wikipedia: Nine-dart finish, list of televised nine-dart finishes (rows 1 to 114, to 21 Nov 2026)", checked: C,
    answers: ["Phil Taylor|The Power|!big", "Michael van Gerwen|MvG|!big", "Luke Littler|The Nuke|!big", "Fallon Sherrock|Queen of the Palace", "Gary Anderson",
      "Kyle Anderson", "Raymond van Barneveld|Barney", "Adrian Lewis|Jackpot", "James Wade", "Peter Wright|Snakebite", "Gerwyn Price", "Michael Smith|Bully Boy",
      "Luke Humphries", "Rob Cross", "Dave Chisnall|Chizzy", "Jonny Clayton", "Simon Whitlock", "Mervyn King", "Terry Jenkins", "Robert Thornton", "John Part",
      "Paul Lim", "John Lowe", "Martin Adams|Wolfie", "Brendan Dolan", "Kim Huybrechts", "Dimitri Van den Bergh", "José de Sousa|Jose de Sousa", "Danny Noppert",
      "Gian van Veen", "Josh Rock", "Damon Heta", "Ryan Searle", "Wes Newton", "Colin Osborne", "Steve West", "Darius Labanauskas", "Christian Kist",
      "Sebastian Bialecki", "Tony O'Shea", "Alan Norris", "Dean Winstanley", "Luke Woodhouse", "John Walton", "Tom Sykes",
      "Richie Burnett|!rare", "Darryl Fitton|!rare", "Leonard Gates|!rare", "Shaun Greatbatch|!rare", "Andreas Harrysson|!rare", "Conor Heneghan|!rare",
      "Darryl Pilgrim|!rare", "Graham Usher|!rare", "William Borland|!rare"],
    decoys: ["Eric Bristow|Never on television.", "Jocky Wilson|Not on the list.", "Bobby George|Not on the list.", "Keith Deller|Not on the list."]
  },
  /* ---------------- Snooker ---------------- */
  {
    id: 'uk-champs', sport: 'snooker', kind: 'winners', difficulty: 2, people: true,
    title: "UK Championship winners", hint: "Since 1977",
    source: "Wikipedia: UK Championship, winners table 1977 to 2026", checked: C,
    answers: ["Ronnie O'Sullivan|The Rocket|!big", "Steve Davis|!big", "Stephen Hendry|!big", "Judd Trump", "John Higgins", "Mark Selby|Jester from Leicester",
      "Neil Robertson", "Ding Junhui|Ding", "Mark Williams", "Shaun Murphy", "Mark Allen", "Alex Higgins|Hurricane", "Jimmy White|Whirlwind", "John Parrott",
      "Matthew Stevens", "Stephen Maguire", "Peter Ebdon", "Terry Griffiths", "Zhao Xintong", "Doug Mountjoy|!rare", "John Virgo|!rare", "Patsy Fagan|!rare"],
    decoys: ["Kyren Wilson|Not this one.", "Ken Doherty|Never won it.", "Dennis Taylor|Never won it.", "Wu Yize|Lost the 2026 final."]
  },
  {
    id: 'masters-snooker', sport: 'snooker', kind: 'winners', difficulty: 2, people: true,
    title: "Masters snooker winners", hint: "Since 1975",
    source: "Wikipedia: The Masters (snooker), winners table 1975 to 2026", checked: C,
    answers: ["Ronnie O'Sullivan|The Rocket|!big", "Stephen Hendry|!big", "Steve Davis", "Judd Trump", "John Higgins", "Mark Selby", "Neil Robertson", "Ding Junhui|Ding",
      "Mark Williams", "Shaun Murphy", "Mark Allen", "Kyren Wilson", "Alex Higgins|Hurricane", "Jimmy White|Whirlwind", "Cliff Thorburn", "Dennis Taylor",
      "Terry Griffiths", "Ray Reardon", "Paul Hunter", "Matthew Stevens", "Stuart Bingham", "Yan Bingtao", "Alan McManus", "Doug Mountjoy|!rare",
      "John Spencer|!rare", "Perrie Mans|!rare"],
    decoys: ["Ken Doherty|Never won it.", "John Parrott|Never won it.", "Peter Ebdon|Never won it.", "Zhao Xintong|Not this one."]
  },
  {
    id: 'crucible-bridesmaids', sport: 'snooker', kind: 'people', difficulty: 3, short: true, people: true,
    title: "World final losers who never won it", hint: "Sudden death: since 1969",
    source: "Wikipedia: World Snooker Championship (1969 to 1980 finals from page text; 1981 on from the page summary)", checked: C,
    answers: ["Jimmy White|Whirlwind|!big", "Ding Junhui|Ding", "Ali Carter|The Captain", "Barry Hawkins|The Hawk", "Matthew Stevens", "Nigel Bond", "Jak Jones",
      "Doug Mountjoy", "Eddie Charlton|!rare", "Perrie Mans|!rare", "Graham Miles|!rare", "Gary Owen|!rare", "Warren Simpson|!rare"],
    decoys: ["Ken Doherty|Won it in 1997.", "Stuart Bingham|Won it in 2015.", "Graeme Dott|Won it in 2006.", "Shaun Murphy|Won it in 2005."]
  },
  {
    id: 'snooker-terms', sport: 'snooker', kind: 'terms', difficulty: 1,
    title: "Snooker terms", hint: "Words heard at the Crucible",
    source: "Wikipedia: Glossary of cue sports terms (A to I read in full); later entries from memory", checked: C,
    answers: ["Century|century break|!big", "Maximum|147|!big", "Foul|!big", "Snooker", "Break", "Baulk", "Baulk line", "Free ball", "Frame ball", "Fluke", "In-off",
      "Cannon", "Clearance", "Cushion", "Cue ball", "Plant", "Kiss", "Double", "Rest", "Spider", "Swan", "Extension", "Safety", "Containing safety", "Screw",
      "Stun", "Side", "Kick", "Miss", "Respotted black", "Re-rack", "Concession", "Dead frame", "Deciding frame|decider", "Half-century", "Hook rest",
      "Escape", "Touching ball", "Crucible curse|!rare", "Hold the spot|!rare", "Dump shot|!rare", "Snookers required"],
    decoys: ["Bullseye|Wrong sport.", "Ace|Wrong sport.", "Checkout|Darts.", "Birdie|Golf."]
  },
  {
    id: 'snooker-nicknames', sport: 'snooker', kind: 'nicknames', difficulty: 2, people: true,
    title: "Snooker players by nickname", hint: "Name the player or the nickname",
    source: "From memory: the nicknames page was not available (unverified, see README)", checked: C,
    answers: ["Ronnie O'Sullivan|The Rocket|Rocket|!big", "Jimmy White|The Whirlwind|Whirlwind|!big", "Alex Higgins|The Hurricane|Hurricane|!big",
      "Mark Selby|The Jester from Leicester|Jester", "Shaun Murphy|The Magician|Magician", "Neil Robertson|The Thunder from Down Under|Thunder from Down Under",
      "Judd Trump|The Ace in the Pack|Ace in the Pack", "John Higgins|The Wizard of Wishaw|Wizard of Wishaw", "Mark Williams|The Welsh Potting Machine",
      "Steve Davis|The Nugget|Nugget|Interesting", "Ray Reardon|Dracula", "Cliff Thorburn|The Grinder|Grinder", "Mark Allen|The Pistol|Pistol",
      "Kyren Wilson|The Warrior|Warrior", "Barry Hawkins|The Hawk|Hawk", "Ali Carter|The Captain|Captain", "Stuart Bingham|Ball-Run|Ballrun",
      "Joe Perry|The Gentleman|Gentleman", "Jack Lisowski|Jackpot", "Ken Doherty|Darlin' Dub|Darling Dub", "Willie Thorne|Mr Maximum|!rare",
      "Tony Drago|The Tornado|Tornado|!rare"],
    decoys: ["The Power|That's Phil Taylor, darts.", "Snakebite|Peter Wright, darts.", "The Nuke|Luke Littler, darts.", "The Iceman|Gerwyn Price, darts."]
  },
  /* ---------------- Football ---------------- */
  {
    id: 'golden-boot', sport: 'football', kind: 'winners', difficulty: 2, people: true,
    title: "Premier League Golden Boot winners", hint: "Shared ones count",
    source: "Wikipedia: Premier League Golden Boot (winners list)", checked: C,
    answers: ["Alan Shearer|!big", "Thierry Henry|!big", "Harry Kane|!big", "Mohamed Salah|Mo Salah|!big", "Erling Haaland|!big", "Cristiano Ronaldo|Ronaldo",
      "Ruud van Nistelrooy", "Didier Drogba", "Robin van Persie|RvP", "Luis Suarez|Luis Suárez", "Sergio Aguero|Sergio Agüero|Kun", "Andy Cole|Andrew Cole",
      "Michael Owen", "Jimmy Floyd Hasselbaink", "Kevin Phillips|Super Kev", "Jamie Vardy", "Son Heung-min|Son", "Sadio Mane|Sadio Mané",
      "Pierre-Emerick Aubameyang|Aubameyang", "Teddy Sheringham", "Nicolas Anelka", "Carlos Tevez", "Dimitar Berbatov", "Dwight Yorke",
      "Chris Sutton|!rare", "Dion Dublin|!rare"],
    decoys: ["Wayne Rooney|Never won it.", "Ian Wright|Never top in the Premier League.", "Robbie Fowler|Never won it.", "Frank Lampard|Never won it.", "Romelu Lukaku|Never won it."]
  },
  {
    id: 'fa-cup', sport: 'football', kind: 'winners', difficulty: 2,
    title: "FA Cup winners", hint: "Since 1872. Any club",
    source: "Wikipedia: List of FA Cup finals (45 different winners; Manchester City won in 2026)", checked: C,
    answers: ["Arsenal|Gunners|!big", "Manchester United|Man United|Man Utd|!big", "Chelsea|!big", "Liverpool|!big", "Tottenham Hotspur|Tottenham|Spurs", "Manchester City|Man City",
      "Aston Villa|Villa", "Newcastle United|Newcastle", "Everton", "Blackburn Rovers", "West Bromwich Albion|West Brom", "Wolverhampton Wanderers|Wolves",
      "Bolton Wanderers|Bolton", "Sheffield United", "Sheffield Wednesday", "West Ham United|West Ham", "Nottingham Forest|Forest", "Leeds United|Leeds",
      "Sunderland", "Portsmouth|Pompey", "Leicester City|Leicester", "Crystal Palace|Palace", "Wigan Athletic|Wigan", "Wimbledon|Crazy Gang", "Coventry City|Coventry",
      "Southampton", "Ipswich Town|Ipswich", "Derby County|Derby", "Preston North End|Preston", "Burnley", "Blackpool", "Charlton Athletic|Charlton",
      "Cardiff City|Cardiff", "Huddersfield Town|Huddersfield", "Bradford City", "Barnsley", "Bury", "Notts County", "Wanderers|The Wanderers|!rare",
      "Old Etonians|!rare", "Royal Engineers|!rare", "Oxford University|!rare", "Old Carthusians|!rare", "Clapham Rovers|!rare", "Blackburn Olympic|!rare"],
    decoys: ["Middlesbrough|Lost the 1997 final.", "Watford|Lost two finals.", "Brighton|Lost in 1983.", "Fulham|Lost in 1975.", "Stoke City|Lost in 2011."]
  },
  {
    id: 'wc-hosts', sport: 'football', kind: 'places', difficulty: 2,
    title: "Men's World Cup host countries", hint: "Up to and including 2026",
    source: "Wikipedia: FIFA World Cup hosts", checked: C,
    answers: ["England|!big", "Brazil|!big", "Qatar|!big", "Germany|West Germany", "France", "Italy", "Spain", "Mexico", "United States|USA|America", "Argentina",
      "Uruguay", "South Africa", "Russia", "Japan", "South Korea|Korea", "Switzerland", "Sweden", "Chile", "Canada"],
    decoys: ["Morocco|Not until 2030.", "Portugal|Not until 2030.", "Saudi Arabia|Not until 2034.", "Australia|Never.", "Netherlands|Never."]
  },
  {
    id: 'england-managers', sport: 'football', kind: 'people', difficulty: 2, people: true,
    title: "England men's managers", hint: "Caretakers count",
    source: "Wikipedia: England national football team manager", checked: C,
    answers: ["Alf Ramsey|!big", "Gareth Southgate|!big", "Sven-Goran Eriksson|Sven|Eriksson|!big", "Thomas Tuchel", "Bobby Robson", "Terry Venables|El Tel",
      "Glenn Hoddle", "Kevin Keegan", "Fabio Capello", "Roy Hodgson", "Steve McClaren|Wally with the Brolly", "Sam Allardyce|Big Sam", "Graham Taylor", "Don Revie",
      "Ron Greenwood", "Walter Winterbottom", "Lee Carsley", "Stuart Pearce|Psycho", "Peter Taylor|!rare", "Howard Wilkinson|!rare", "Joe Mercer|!rare"],
    decoys: ["Harry Redknapp|Nearly.", "Brian Clough|Interviewed, not appointed.", "Jose Mourinho|Never.", "Martin O'Neill|Never."]
  },
  /* ---------------- F1 ---------------- */
  {
    id: 'f1-british-winners', sport: 'f1', kind: 'people', difficulty: 2, people: true,
    title: "British F1 Grand Prix winners", hint: "Any race, not just Silverstone",
    source: "Wikipedia: List of Formula One Grand Prix winners (British drivers)", checked: C,
    answers: ["Lewis Hamilton|!big", "Nigel Mansell|Our Nige|!big", "Jenson Button|!big", "Damon Hill", "Jackie Stewart", "Jim Clark", "Graham Hill", "Stirling Moss",
      "James Hunt", "David Coulthard|DC", "George Russell", "Lando Norris", "Eddie Irvine", "Johnny Herbert", "John Surtees", "Mike Hawthorn", "Peter Collins",
      "Tony Brooks", "John Watson", "Innes Ireland|!rare", "Peter Gethin|!rare"],
    decoys: ["Martin Brundle|Never won a race.", "Derek Warwick|Never won.", "Mark Blundell|Never won.", "Paul di Resta|Never won."]
  },
  {
    id: 'f1-2026-teams', sport: 'f1', kind: 'teams', difficulty: 1, short: true,
    title: "F1 teams on the 2026 grid", hint: "Sudden death: eleven of them",
    source: "Wikipedia: 2026 Formula One World Championship (entries)", checked: C,
    answers: ["Ferrari|!big", "Mercedes|!big", "Red Bull Racing|Red Bull|!big", "McLaren", "Aston Martin", "Alpine", "Williams", "Haas", "Racing Bulls|VCARB",
      "Audi", "Cadillac|!rare"],
    decoys: ["Sauber|Now Audi.", "Renault|Now Alpine.", "AlphaTauri|Now Racing Bulls.", "Lotus|Long gone.", "Jordan|Long gone."]
  },
  {
    id: 'f1-flags', sport: 'f1', kind: 'rules', difficulty: 2,
    title: "Flags a marshal can wave in F1", hint: "Describe the colours",
    source: "Wikipedia: Racing flags", checked: C,
    answers: ["Chequered flag|chequered|checkered|!big", "Yellow flag|yellow|!big", "Red flag|red|!big", "Green flag|green", "Blue flag|blue", "Double yellow",
      "White flag|white", "Black flag|black", "Black and white flag|black and white", "Black with orange disc|meatball|orange disc",
      "Red and yellow striped|red and yellow|oil flag", "Black with white cross|white cross|!rare", "National flag|!rare"],
    decoys: ["Purple flag|Not a thing.", "Pink flag|Not a thing.", "Brown flag|Not a thing."]
  },
  {
    id: 'f1-terms', sport: 'f1', kind: 'terms', difficulty: 1,
    title: "F1 jargon", hint: "Box, box",
    source: "Wikipedia: Glossary of motorsport terms (partly from the page summary)", checked: C,
    answers: ["Pole position|pole|!big", "Pit stop|!big", "DRS|drag reduction system|!big", "Safety car", "Virtual safety car|VSC", "Apex", "Chicane", "Slipstream|tow",
      "Undercut", "Overcut", "Parc ferme|parc fermé", "Formation lap", "Marbles", "Downforce", "Dirty air", "Graining", "Blistering", "Understeer", "Oversteer",
      "Box|box box", "Lock-up|lock up", "Hairpin", "Kerb", "Gravel trap", "Backmarker", "Fastest lap", "Sprint", "Stint", "Intermediates|inters", "Slicks",
      "Porpoising", "Ground effect", "Diffuser", "Halo", "Monocoque", "DNF", "Grid penalty", "Track limits", "107% rule|107 percent rule|!rare", "Tear-off|!rare"],
    decoys: ["Nutmeg|Wrong sport.", "Birdie|Wrong sport.", "Pit lane fee|No.", "Turbo button|Not allowed."]
  },
  {
    id: 'f1-nicknames', sport: 'f1', kind: 'nicknames', difficulty: 2, people: true,
    title: "F1 drivers by nickname", hint: "Name the driver or the nickname",
    source: "From memory (common press nicknames; unverified, see README)", checked: C,
    answers: ["Alain Prost|The Professor|!big", "Kimi Raikkonen|Kimi Räikkönen|Iceman|!big", "Michael Schumacher|Schumi|!big", "Nigel Mansell|Il Leone|Red Five",
      "Max Verstappen|Mad Max|Super Max", "Fernando Alonso|El Nano", "Mika Hakkinen|Mika Häkkinen|Flying Finn", "Daniel Ricciardo|Honey Badger",
      "Carlos Sainz|Smooth Operator", "Nico Hulkenberg|Nico Hülkenberg|The Hulk", "Sergio Perez|Sergio Pérez|Checo", "George Russell|Mr Saturday",
      "Niki Lauda|The Rat", "Mark Webber|Aussie Grit", "James Hunt|Hunt the Shunt", "Jack Brabham|Black Jack", "Juan Manuel Fangio|The Maestro|El Chueco",
      "Rubens Barrichello|Rubinho", "Kevin Magnussen|K-Mag", "Sebastian Vettel|Baby Schumi", "Juan Pablo Montoya|JPM", "Pastor Maldonado|Crashtor|!rare",
      "Stirling Moss|Mr Motor Racing|!rare"],
    decoys: ["The Rocket|Ronnie O'Sullivan, snooker.", "The Power|Phil Taylor, darts.", "Iron Mike|Mike Tyson, boxing."]
  },
  /* ---------------- Cricket ---------------- */
  {
    id: 'counties', sport: 'cricket', kind: 'teams', difficulty: 1,
    title: "First-class cricket counties", hint: "All eighteen",
    source: "Wikipedia: County Championship (current counties)", checked: C,
    answers: ["Yorkshire|!big", "Lancashire|!big", "Surrey|!big", "Middlesex", "Kent", "Essex", "Sussex", "Hampshire", "Somerset", "Warwickshire", "Nottinghamshire|Notts",
      "Durham", "Gloucestershire", "Worcestershire", "Leicestershire", "Northamptonshire", "Derbyshire", "Glamorgan"],
    decoys: ["Devon|Minor county.", "Cumbria|Minor county.", "Norfolk|Minor county.", "Cheshire|Minor county.", "Wiltshire|Minor county.", "Staffordshire|Minor county."]
  },
  {
    id: 'deliveries', sport: 'cricket', kind: 'terms', difficulty: 2,
    title: "Types of cricket delivery", hint: "Pace or spin",
    source: "Wikipedia: Delivery (cricket), list of deliveries", checked: C,
    answers: ["Yorker|!big", "Bouncer|!big", "Googly|wrong'un|!big", "Doosra", "Leg break|leg spin", "Off break|off spin", "Inswinger", "Outswinger",
      "Reverse swing", "Leg cutter", "Off cutter", "Beamer", "Knuckleball", "Slower ball", "Arm ball", "Carrom ball", "Flipper", "Slider", "Teesra",
      "Topspinner|top spinner", "Flicker ball|!rare", "Underarm|!rare"],
    decoys: ["Curveball|Baseball.", "Spitball|Baseball.", "Knuckle duster|No.", "Chinaman|Old name for a bowler, not a ball."]
  },
  {
    id: 'ipl-teams', sport: 'cricket', kind: 'teams', difficulty: 2,
    title: "IPL teams, past and present", hint: "Defunct ones count",
    source: "Wikipedia: Indian Premier League (teams and former teams)", checked: C,
    answers: ["Mumbai Indians|Mumbai|!big", "Chennai Super Kings|Chennai|CSK|!big", "Royal Challengers Bengaluru|Royal Challengers Bangalore|RCB|Bangalore",
      "Kolkata Knight Riders|Kolkata|KKR", "Rajasthan Royals|Rajasthan", "Sunrisers Hyderabad|Sunrisers", "Delhi Capitals|Delhi Daredevils|Delhi",
      "Punjab Kings|Kings XI Punjab|Punjab", "Lucknow Super Giants|Lucknow", "Gujarat Titans", "Deccan Chargers", "Gujarat Lions", "Pune Warriors India|Pune Warriors",
      "Rising Pune Supergiant|Rising Pune|!rare", "Kochi Tuskers Kerala|Kochi Tuskers|!rare"],
    decoys: ["Bombay Bulls|Made up.", "Madras Lions|Made up.", "Goa Gladiators|Made up.", "Hyderabad Hawks|Made up."]
  },
  {
    id: 'wickets-500', sport: 'cricket', kind: 'people', difficulty: 3, short: true, people: true,
    title: "Bowlers with 500 Test wickets", hint: "Sudden death: only nine",
    source: "Wikipedia: List of Test cricket records (first five from page text; McGrath, Lyon, Ashwin and Walsh from memory)", checked: C,
    answers: ["Muttiah Muralitharan|Murali|!big", "Shane Warne|Warney|!big", "James Anderson|Jimmy Anderson|!big", "Stuart Broad", "Anil Kumble", "Glenn McGrath",
      "Nathan Lyon", "Ravichandran Ashwin|Ashwin", "Courtney Walsh|!rare"],
    decoys: ["Kapil Dev|Finished on 434.", "Richard Hadlee|431.", "Curtly Ambrose|405.", "Dale Steyn|439.", "Wasim Akram|414."]
  },
  {
    id: 'england-captains', sport: 'cricket', kind: 'people', difficulty: 2, people: true,
    title: "England Test captains since 1990", hint: "One Test is enough",
    source: "Wikipedia: List of England cricket captains (to Cook from the table; Root, Stokes and Pope from the page summary)", checked: C,
    answers: ["Ben Stokes|!big", "Joe Root|!big", "Alastair Cook|Cooky|!big", "Michael Vaughan", "Nasser Hussain", "Michael Atherton|Athers", "Andrew Strauss",
      "Andrew Flintoff|Freddie", "Kevin Pietersen|KP", "Alec Stewart", "Graham Gooch", "Marcus Trescothick|Tresco", "Ollie Pope", "Allan Lamb|!rare",
      "Mark Butcher|!rare"],
    decoys: ["Ian Botham|Before 1990.", "David Gower|Before 1990.", "Mike Gatting|Before 1990.", "Jos Buttler|White ball only.", "Eoin Morgan|White ball only."]
  },
  /* ---------------- Tennis ---------------- */
  {
    id: 'wta-no1', sport: 'tennis', kind: 'people', difficulty: 2, people: true,
    title: "Women who've been world No. 1", hint: "WTA singles rankings",
    source: "Wikipedia: List of WTA number 1 ranked singles tennis players (30 women; Rybakina from Sep 2026)", checked: C,
    answers: ["Serena Williams|!big", "Steffi Graf|!big", "Martina Navratilova|!big", "Chris Evert|!big", "Iga Swiatek|Iga Świątek", "Aryna Sabalenka", "Venus Williams",
      "Monica Seles", "Martina Hingis", "Lindsay Davenport", "Justine Henin", "Kim Clijsters", "Maria Sharapova", "Caroline Wozniacki", "Victoria Azarenka",
      "Simona Halep", "Ashleigh Barty|Ash Barty", "Naomi Osaka", "Angelique Kerber", "Karolina Pliskova|Karolína Plíšková", "Garbine Muguruza|Garbiñe Muguruza",
      "Amelie Mauresmo|Amélie Mauresmo", "Jennifer Capriati", "Arantxa Sanchez Vicario|Arantxa Sánchez Vicario", "Ana Ivanovic", "Jelena Jankovic",
      "Dinara Safina", "Elena Rybakina", "Evonne Goolagong|Evonne Goolagong Cawley|!rare", "Tracy Austin|!rare"],
    decoys: ["Coco Gauff|Peaked at two.", "Gabriela Sabatini|Peaked at three.", "Elena Dementieva|Peaked at three.", "Virginia Wade|Before the rankings mattered."]
  },
  {
    id: 'french-open', sport: 'tennis', kind: 'winners', difficulty: 2, people: true,
    title: "French Open men's champions", hint: "Open era, since 1968",
    source: "Wikipedia: List of French Open men's singles champions (Zverev 2026)", checked: C,
    answers: ["Rafael Nadal|Rafa|!big", "Bjorn Borg|Björn Borg|!big", "Novak Djokovic|Djokovic|!big", "Roger Federer", "Carlos Alcaraz", "Ivan Lendl", "Mats Wilander",
      "Gustavo Kuerten|Guga", "Jim Courier", "Andre Agassi", "Stan Wawrinka", "Alexander Zverev|Sascha Zverev", "Michael Chang", "Yannick Noah", "Thomas Muster",
      "Sergi Bruguera", "Yevgeny Kafelnikov", "Carlos Moya|Carlos Moyá", "Juan Carlos Ferrero", "Albert Costa", "Gaston Gaudio|Gastón Gaudio", "Guillermo Vilas",
      "Ilie Nastase|Ilie Năstase", "Adriano Panatta", "Jan Kodes|Jan Kodeš", "Ken Rosewall", "Rod Laver", "Andres Gomez|Andrés Gómez|!rare", "Andres Gimeno|Andrés Gimeno|!rare"],
    decoys: ["Pete Sampras|Never got past the semis.", "John McEnroe|Lost the 1984 final.", "Boris Becker|Never won on clay.", "Stefan Edberg|Lost the 1989 final.", "Andy Murray|Lost the 2016 final."]
  },
  {
    id: 'aus-open', sport: 'tennis', kind: 'winners', difficulty: 2, people: true,
    title: "Australian Open men's champions", hint: "Open era, since 1969",
    source: "Wikipedia: List of Australian Open men's singles champions (Alcaraz 2026)", checked: C,
    answers: ["Novak Djokovic|Djokovic|!big", "Roger Federer|!big", "Rafael Nadal|Rafa", "Andre Agassi", "Pete Sampras", "Jannik Sinner", "Carlos Alcaraz", "Ivan Lendl",
      "Mats Wilander", "Stefan Edberg", "Boris Becker", "Jim Courier", "Marat Safin", "Stan Wawrinka", "Yevgeny Kafelnikov", "Petr Korda", "Thomas Johansson",
      "Jimmy Connors", "John Newcombe", "Ken Rosewall", "Rod Laver", "Arthur Ashe", "Guillermo Vilas", "Johan Kriek", "Vitas Gerulaitis", "Roscoe Tanner",
      "Mark Edmondson|!rare", "Brian Teacher|!rare", "Bill Bowrey|!rare"],
    decoys: ["Andy Murray|Five finals, no wins.", "John McEnroe|Never won it.", "Bjorn Borg|Played it once.", "Lleyton Hewitt|Lost the 2005 final.", "Daniil Medvedev|Lost three finals."]
  },
  {
    id: 'us-open-women', sport: 'tennis', kind: 'winners', difficulty: 2, people: true,
    title: "US Open women's champions", hint: "Open era, since 1968",
    source: "Wikipedia: List of US Open women's singles champions (to 2018 from the page; 2019 on from memory and the infobox)", checked: C,
    answers: ["Serena Williams|!big", "Chris Evert|!big", "Steffi Graf|!big", "Emma Raducanu|!big", "Martina Navratilova", "Venus Williams", "Monica Seles",
      "Coco Gauff", "Aryna Sabalenka", "Iga Swiatek|Iga Świątek", "Naomi Osaka", "Kim Clijsters", "Justine Henin", "Maria Sharapova", "Billie Jean King",
      "Margaret Court", "Virginia Wade", "Tracy Austin", "Hana Mandlikova|Hana Mandlíková", "Gabriela Sabatini", "Arantxa Sanchez Vicario|Arantxa Sánchez Vicario",
      "Martina Hingis", "Lindsay Davenport", "Svetlana Kuznetsova", "Samantha Stosur|Sam Stosur", "Flavia Pennetta", "Angelique Kerber", "Sloane Stephens",
      "Bianca Andreescu", "Elena Rybakina|!rare"],
    decoys: ["Evonne Goolagong|Four finals, no wins.", "Caroline Wozniacki|Lost two finals.", "Leylah Fernandez|Lost the 2021 final.", "Jelena Jankovic|Lost the 2008 final."]
  },
  {
    id: 'tennis-terms', sport: 'tennis', kind: 'terms', difficulty: 1,
    title: "Tennis terms", hint: "Quiet please",
    source: "Wikipedia: Glossary of tennis terms", checked: C,
    answers: ["Ace|!big", "Deuce|!big", "Love|!big", "Advantage|ad", "Let", "Fault", "Double fault", "Break point", "Set point", "Match point", "Tiebreak|tie-break",
      "Baseline", "Volley", "Half volley", "Lob", "Drop shot", "Smash|overhead", "Slice", "Topspin", "Forehand", "Backhand", "Rally", "Hawk-Eye", "Foot fault",
      "Bagel", "Breadstick", "Approach shot", "Passing shot", "Serve and volley", "Unforced error", "Winner", "Tramlines|doubles alley", "Net cord", "Moonball",
      "Tweener", "Golden set|!rare", "Bagel and breadstick|!rare", "Grand Slam"],
    decoys: ["Birdie|Golf (and badminton).", "Shuttlecock|Badminton.", "Yorker|Cricket.", "Checkout|Darts."]
  },
  /* ---------------- Athletics ---------------- */
  {
    id: 'olympic-100m', sport: 'athletics', kind: 'winners', difficulty: 2, people: true,
    title: "Olympic men's 100 m champions", hint: "Since 1896",
    source: "Wikipedia: 100 metres at the Olympics (1896 to 1932 from the table; later from the page summary)", checked: C,
    answers: ["Usain Bolt|!big", "Carl Lewis|!big", "Linford Christie|!big", "Jesse Owens|!big", "Noah Lyles", "Marcell Jacobs", "Justin Gatlin", "Maurice Greene",
      "Donovan Bailey", "Allan Wells", "Harold Abrahams", "Hasely Crawford", "Valeriy Borzov|Valery Borzov", "Jim Hines", "Bob Hayes", "Armin Hary", "Bobby Morrow",
      "Lindy Remigino", "Harrison Dillard", "Eddie Tolan", "Percy Williams", "Charlie Paddock", "Ralph Craig", "Reggie Walker", "Archie Hahn",
      "Frank Jarvis|!rare", "Thomas Burke|Tom Burke|!rare"],
    decoys: ["Ben Johnson|Stripped in 1988.", "Asafa Powell|Never won it.", "Yohan Blake|Silver.", "Tyson Gay|Never won it.", "Michael Johnson|200 and 400."]
  },
  {
    id: 'decathlon-champs', sport: 'athletics', kind: 'winners', difficulty: 3, people: true,
    title: "Olympic decathlon champions", hint: "Since 1912",
    source: "Wikipedia: Combined events at the Olympics (1912 to 1976 from the table; later partly from the page summary)", checked: C,
    answers: ["Daley Thompson|!big", "Ashton Eaton|!big", "Bruce Jenner|Caitlyn Jenner", "Jim Thorpe", "Bob Mathias", "Rafer Johnson", "Dan O'Brien", "Bryan Clay",
      "Damian Warner", "Markus Rooth", "Roman Sebrle|Roman Šebrle", "Erki Nool", "Robert Zmelik|Robert Změlík", "Christian Schenk", "Mykola Avilov|Nikolay Avilov",
      "Bill Toomey", "Willi Holdorf", "Milt Campbell", "Glenn Morris", "Jim Bausch|!rare", "Paavo Yrjola|Paavo Yrjölä|!rare", "Harold Osborn|!rare",
      "Helge Lovland|Helge Løvland|!rare"],
    decoys: ["Kevin Mayer|Silver, twice.", "Jurgen Hingsen|Silver.", "Dean Macey|Fourth.", "Jessica Ennis|Heptathlon."]
  },
  {
    id: 'marathon-majors', sport: 'athletics', kind: 'places', difficulty: 2, short: true,
    title: "World Marathon Majors", hint: "Sudden death: the newest counts",
    source: "Wikipedia: World Marathon Majors (seven races; Cape Town confirmed June 2026, first race 2027)", checked: C,
    answers: ["London|!big", "New York|New York City|NYC|!big", "Boston", "Berlin", "Chicago", "Tokyo", "Sydney", "Cape Town|!rare"],
    decoys: ["Paris|Not a major.", "Shanghai|Still a candidate.", "Amsterdam|Not a major.", "Rotterdam|Not a major.", "Valencia|Fast, not a major."]
  },
  {
    id: 'olympic-events', sport: 'athletics', kind: 'events', difficulty: 1,
    title: "Athletics events at Paris 2024", hint: "Any distance or discipline",
    source: "Wikipedia: Athletics at the 2024 Summer Olympics (event list)", checked: C,
    answers: ["100 m|100m|100 metres|!big", "Marathon|!big", "Decathlon|!big", "200 m|200m|200 metres", "400 m|400m|400 metres", "800 m|800m|800 metres",
      "1500 m|1500m|1500 metres", "5000 m|5000m|5000 metres|5k", "10,000 m|10000m|10000 metres|10k", "100 m hurdles|100m hurdles", "110 m hurdles|110m hurdles",
      "400 m hurdles|400m hurdles", "3000 m steeplechase|steeplechase", "4 x 100 m relay|4x100", "4 x 400 m relay|4x400", "Mixed 4 x 400 m relay|mixed relay",
      "20 km walk|race walk|20k walk", "Marathon race walk mixed relay|!rare", "High jump", "Pole vault", "Long jump", "Triple jump", "Shot put", "Discus",
      "Hammer", "Javelin", "Heptathlon"],
    decoys: ["50 km walk|Dropped after 2021.", "Standing long jump|Dropped in 1912.", "Tug of war|Dropped in 1920.", "Pentathlon|Modern pentathlon is another sport."]
  },
  {
    id: 'gb-athletics-golds', sport: 'athletics', kind: 'people', difficulty: 2, people: true,
    title: "British Olympic athletics champions", hint: "Since 1960",
    source: "Wikipedia: Great Britain at the Olympics (to 1964 from the page summary); 1968 on from memory (unverified, see README)", checked: C,
    answers: ["Mo Farah|!big", "Jessica Ennis-Hill|Jessica Ennis|Jess Ennis|!big", "Kelly Holmes|!big", "Sebastian Coe|Seb Coe|!big", "Daley Thompson", "Linford Christie",
      "Sally Gunnell", "Jonathan Edwards", "Denise Lewis", "Greg Rutherford", "Christine Ohuruogu", "Steve Ovett", "Allan Wells", "Tessa Sanderson",
      "Keely Hodgkinson", "Mary Peters", "David Hemery", "Lynn Davies", "Mary Rand", "Ann Packer", "Ken Matthews", "Don Thompson", "Darren Campbell",
      "Jason Gardener", "Marlon Devonish", "Mark Lewis-Francis"],
    decoys: ["Paula Radcliffe|No Olympic medal.", "Colin Jackson|Silver in 1988.", "Steve Cram|Silver in 1984.", "Dina Asher-Smith|No Olympic gold.", "Fatima Whitbread|Silver."]
  }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LIST;
  else root.AT_DATA.CATEGORIES.push(...LIST);
})(typeof window !== 'undefined' ? window : globalThis);
