/* Added Time: more categories, part 4 (added 17 December 2026). Same format as categories.js.
   NFL, rugby, golf, winter sports, sumo and wrestling.
   Sources were read on 17 Dec 2026. Where part of a list came from a page summary or from memory, the source line says so;
   README.md lists what could not be verified. */
(function (root) {
  const C = '2026-12-17';
  const LIST = [
  /* ---------------- NFL ---------------- */
  {
    id: 'sb-mvp', sport: 'nfl', kind: 'winners', difficulty: 3, people: true,
    title: "Super Bowl MVPs", hint: "Since Super Bowl I",
    source: "Wikipedia: Super Bowl Most Valuable Player Award (partly from the page summary; LX Kenneth Walker III)", checked: C,
    answers: ["Tom Brady|!big", "Patrick Mahomes|!big", "Joe Montana|!big", "Peyton Manning", "Eli Manning", "Terry Bradshaw", "Bart Starr", "Joe Namath", "John Elway",
      "Jerry Rice", "Emmitt Smith", "Troy Aikman", "Steve Young", "Kurt Warner", "Ray Lewis", "Drew Brees", "Aaron Rodgers", "Joe Flacco", "Von Miller", "Nick Foles",
      "Julian Edelman", "Cooper Kupp", "Jalen Hurts", "Kenneth Walker III|Kenneth Walker", "Hines Ward", "Deion Branch", "Santonio Holmes", "Malcolm Smith",
      "Desmond Howard", "Terrell Davis", "Roger Staubach", "Franco Harris", "Lynn Swann", "John Riggins", "Marcus Allen", "Richard Dent", "Phil Simms",
      "Doug Williams", "Jim Plunkett", "Larry Csonka", "Len Dawson", "Mark Rypien", "Ottis Anderson", "Dexter Jackson", "Fred Biletnikoff", "Larry Brown|!rare",
      "Chuck Howley|!rare", "Jake Scott|!rare", "Harvey Martin|!rare", "Randy White|!rare"],
    decoys: ["Dan Marino|Never won a Super Bowl.", "Travis Kelce|Never the MVP.", "Jerry Jones|Owner.", "Lawrence Taylor|Never the MVP."]
  },
  {
    id: 'halftime', sport: 'nfl', kind: 'people', difficulty: 2, people: true,
    title: "Super Bowl halftime show headliners", hint: "Top billing, any year",
    source: "Wikipedia: List of Super Bowl halftime shows (headliners)", checked: C,
    answers: ["Michael Jackson|!big", "Beyonce|Beyoncé|!big", "Rihanna|!big", "Prince", "Madonna", "U2", "Paul McCartney", "The Rolling Stones|Rolling Stones",
      "Bruce Springsteen|The Boss", "The Who", "Tom Petty", "Bruno Mars", "Katy Perry", "Coldplay", "Lady Gaga", "Justin Timberlake", "Janet Jackson",
      "Shakira", "Jennifer Lopez|J.Lo", "The Weeknd", "Dr. Dre|Dr Dre", "Usher", "Kendrick Lamar", "Bad Bunny", "Black Eyed Peas", "Maroon 5", "Aerosmith",
      "Diana Ross", "Gloria Estefan", "Stevie Wonder", "Shania Twain", "No Doubt", "Sting", "Christina Aguilera", "Britney Spears", "NSYNC|*NSYNC",
      "Snoop Dogg", "Eminem", "Mary J. Blige", "Phil Collins", "Kid Rock", "Smokey Robinson", "Boyz II Men", "Missy Elliott"],
    decoys: ["Taylor Swift|Never headlined.", "Adele|Never.", "Elton John|Never.", "Drake|Never."]
  },
  {
    id: 'sb-qbs', sport: 'nfl', kind: 'people', difficulty: 2, people: true,
    title: "Super Bowl-winning quarterbacks", hint: "The starter on the day",
    source: "Wikipedia: List of Super Bowl starting quarterbacks (LX Sam Darnold from the page summary)", checked: C,
    answers: ["Tom Brady|!big", "Patrick Mahomes|!big", "Joe Montana|!big", "Peyton Manning", "Eli Manning", "Terry Bradshaw", "John Elway", "Troy Aikman", "Steve Young",
      "Brett Favre", "Kurt Warner", "Drew Brees", "Aaron Rodgers", "Russell Wilson", "Ben Roethlisberger|Big Ben", "Joe Flacco", "Nick Foles", "Matthew Stafford",
      "Jalen Hurts", "Sam Darnold", "Roger Staubach", "Bart Starr", "Joe Namath", "Len Dawson", "Johnny Unitas", "Bob Griese", "Ken Stabler|The Snake",
      "Jim Plunkett", "Joe Theismann", "Jim McMahon", "Phil Simms", "Doug Williams", "Jeff Hostetler", "Mark Rypien", "Trent Dilfer", "Brad Johnson",
      "Earl Morrall|!rare"],
    decoys: ["Dan Marino|Lost his only Super Bowl.", "Jim Kelly|Lost four.", "Fran Tarkenton|Lost three.", "Josh Allen|Not yet.", "Cam Newton|Lost Super Bowl 50."]
  },
  {
    id: 'nfl-stadiums', sport: 'nfl', kind: 'places', difficulty: 3,
    title: "Current NFL stadiums", hint: "Old names accepted",
    source: "Wikipedia: List of current NFL stadiums", checked: C,
    answers: ["Lambeau Field|!big", "Arrowhead Stadium|GEHA Field at Arrowhead|Arrowhead|!big", "Soldier Field|!big", "AT&T Stadium|Cowboys Stadium", "SoFi Stadium",
      "MetLife Stadium", "Allegiant Stadium", "Caesars Superdome|Superdome|Louisiana Superdome", "Mercedes-Benz Stadium", "Lincoln Financial Field|The Linc",
      "Gillette Stadium", "Highmark Stadium|Ralph Wilson Stadium", "Hard Rock Stadium", "M&T Bank Stadium", "Acrisure Stadium|Heinz Field",
      "Paycor Stadium|Paul Brown Stadium", "Huntington Bank Field|Cleveland Browns Stadium|FirstEnergy Stadium", "NRG Stadium|Reliant Stadium", "Lucas Oil Stadium",
      "EverBank Stadium|TIAA Bank Field", "Nissan Stadium", "Empower Field at Mile High|Mile High|Broncos Stadium at Mile High", "Ford Field", "U.S. Bank Stadium|US Bank Stadium",
      "Bank of America Stadium", "Raymond James Stadium", "Levi's Stadium|Levis Stadium", "Lumen Field|CenturyLink Field", "State Farm Stadium|University of Phoenix Stadium",
      "Northwest Stadium|FedExField|FedEx Field|!rare"],
    decoys: ["Wembley|Hosts games, not a home.", "Candlestick Park|Demolished.", "Giants Stadium|Demolished.", "Rose Bowl|College."]
  },
  {
    id: 'nfl-positions', sport: 'nfl', kind: 'positions', difficulty: 1,
    title: "American football positions", hint: "Offence, defence or special teams",
    source: "Wikipedia: American football positions", checked: C,
    answers: ["Quarterback|QB|!big", "Running back|RB|!big", "Wide receiver|WR|!big", "Tight end|TE", "Fullback", "Halfback", "Center|centre", "Guard", "Tackle",
      "Offensive lineman|offensive line", "Defensive end", "Defensive tackle", "Nose tackle", "Linebacker", "Middle linebacker", "Outside linebacker", "Cornerback|CB",
      "Safety", "Free safety", "Strong safety", "Nickelback", "Dime back|dimeback", "Kicker", "Punter", "Long snapper", "Holder", "Kick returner", "Punt returner",
      "Slot receiver", "Edge rusher|edge", "Gunner|!rare"],
    decoys: ["Goalkeeper|Wrong football.", "Fly-half|Wrong code.", "Shortstop|Baseball.", "Point guard|Basketball."]
  },
  {
    id: 'nfl-terms', sport: 'nfl', kind: 'terms', difficulty: 1,
    title: "NFL jargon", hint: "Things a commentator shouts",
    source: "Wikipedia: Glossary of American football", checked: C,
    answers: ["Touchdown|TD|!big", "Field goal|!big", "Interception|pick|!big", "Sack", "Fumble", "First down", "Extra point|PAT", "Two-point conversion", "Blitz",
      "Hail Mary", "Audible", "Snap", "Huddle", "Line of scrimmage", "Red zone", "End zone", "Onside kick", "Punt", "Touchback", "Fair catch", "Pick six",
      "Play action", "Shotgun", "Pocket", "Scramble", "Spike", "Kneel|victory formation|take a knee", "Holding", "False start", "Offside", "Pass interference",
      "Roughing the passer", "Delay of game", "Two-minute warning", "Turnover", "Flea flicker", "Bootleg", "Screen pass", "Tush push|QB sneak", "Pylon|!rare",
      "Coffin corner|!rare"],
    decoys: ["Try|Rugby.", "Scrum|Rugby.", "Home run|Baseball.", "Slam dunk|Basketball."]
  },
  /* ---------------- Rugby ---------------- */
  {
    id: 'rugby-terms', sport: 'rugby', kind: 'terms', difficulty: 1,
    title: "Rugby union terms", hint: "Words the referee uses",
    source: "Wikipedia: Glossary of rugby union terms", checked: C,
    answers: ["Try|!big", "Scrum|!big", "Lineout|line-out|!big", "Ruck", "Maul", "Conversion", "Drop goal", "Penalty", "Knock-on|knock on", "Forward pass", "Offside",
      "Sin bin|yellow card", "Tackle", "Advantage", "Garryowen|up and under", "Grubber|grubber kick", "Box kick", "Breakdown", "Jackal|jackaling", "Turnover",
      "Mark", "Twenty-two|22", "Try line", "Dead ball line", "Touch", "Touch judge", "TMO", "Phase", "Dummy", "Sidestep", "Hand-off", "Crash ball", "Penalty try",
      "Bonus point", "Hospital pass", "Truck and trailer|!rare", "Choke tackle|!rare", "Gain line|!rare", "Captain's run|!rare"],
    decoys: ["Touchdown|Wrong football.", "Field goal|Wrong football.", "Play the ball|Rugby league.", "Six again|Rugby league."]
  },
  {
    id: 'champions-cup', sport: 'rugby', kind: 'winners', difficulty: 2,
    title: "European Champions Cup winners", hint: "Heineken Cup days count",
    source: "Wikipedia: European Rugby Champions Cup (winners; Bordeaux Begles 2025 and 2026)", checked: C,
    answers: ["Toulouse|Stade Toulousain|!big", "Leinster|!big", "Saracens|Sarries|!big", "Toulon", "Munster", "Leicester Tigers|Leicester", "Wasps|London Wasps",
      "La Rochelle", "Exeter Chiefs|Exeter", "Northampton Saints|Northampton", "Bath", "Ulster", "Bordeaux Begles|Bordeaux Bègles|Bordeaux|UBB", "Brive|!rare"],
    decoys: ["Clermont|Lost three finals.", "Harlequins|Never won it.", "Racing 92|Lost three finals.", "Glasgow Warriors|Never won it.", "Gloucester|Never won it."]
  },
  {
    id: 'super-league-clubs', sport: 'rugby', kind: 'teams', difficulty: 3,
    title: "Rugby league Super League clubs, ever", hint: "Any season since 1996",
    source: "Wikipedia: Super League (list of clubs)", checked: C,
    answers: ["Wigan Warriors|Wigan|!big", "St Helens|Saints|!big", "Leeds Rhinos|Leeds|!big", "Warrington Wolves|Warrington", "Hull FC", "Hull Kingston Rovers|Hull KR",
      "Castleford Tigers|Castleford|Cas", "Bradford Bulls|Bradford", "Catalans Dragons|Catalans", "Huddersfield Giants|Huddersfield", "Wakefield Trinity|Wakefield",
      "Salford Red Devils|Salford", "Widnes Vikings|Widnes", "London Broncos", "Leigh Leopards|Leigh Centurions|Leigh", "Halifax", "Toronto Wolfpack",
      "Toulouse Olympique", "Celtic Crusaders|Crusaders", "Harlequins RL", "Oldham", "Sheffield Eagles", "Paris Saint-Germain|PSG", "Workington Town|!rare",
      "Gateshead Thunder|!rare"],
    decoys: ["Featherstone Rovers|Never in Super League.", "York Knights|Not yet.", "Batley|Never.", "Dewsbury|Never."]
  },
  {
    id: 'urc-teams', sport: 'rugby', kind: 'teams', difficulty: 2,
    title: "United Rugby Championship teams", hint: "All sixteen",
    source: "Wikipedia: United Rugby Championship (teams)", checked: C,
    answers: ["Leinster|!big", "Munster|!big", "Ulster", "Connacht", "Glasgow Warriors|Glasgow", "Edinburgh", "Cardiff|Cardiff Rugby|Cardiff Blues", "Ospreys",
      "Scarlets", "Dragons", "Benetton|Treviso", "Zebre|Zebre Parma", "Bulls|Blue Bulls", "Stormers", "Sharks", "Lions"],
    decoys: ["Cheetahs|Left in 2020.", "Southern Kings|Gone.", "Border Reivers|Gone.", "Celtic Warriors|Gone.", "Saracens|English."]
  },
  {
    id: 'rwc-hosts', sport: 'rugby', kind: 'places', difficulty: 2, short: true,
    title: "Rugby World Cup host nations", hint: "Sudden death: main hosts, men's",
    source: "Wikipedia: Rugby World Cup (hosts)", checked: C,
    answers: ["New Zealand|!big", "England|!big", "France", "Australia", "South Africa", "Wales", "Japan"],
    decoys: ["Argentina|Not yet.", "Ireland|Bid for 2023, lost.", "Italy|Never.", "United States|Not until 2031.", "Scotland|Co-host games only."]
  },
  {
    id: 'premiership-winners', sport: 'rugby', kind: 'winners', difficulty: 2, short: true,
    title: "English Premiership champions", hint: "Sudden death: since 1997",
    source: "Wikipedia: Premiership Rugby (champions)", checked: C,
    answers: ["Leicester Tigers|Leicester|!big", "Saracens|Sarries|!big", "Wasps|London Wasps", "Bath", "Exeter Chiefs|Exeter", "Harlequins|Quins",
      "Northampton Saints|Northampton", "Sale Sharks|Sale", "Newcastle Falcons|Newcastle|!rare"],
    decoys: ["Bristol|Topped the table, lost the semi.", "Gloucester|Never champions.", "London Irish|Never champions.", "Worcester|Never."]
  },
  /* ---------------- Golf ---------------- */
  {
    id: 'golf-terms', sport: 'golf', kind: 'terms', difficulty: 1,
    title: "Golf terms", hint: "Fore!",
    source: "Wikipedia: Glossary of golf", checked: C,
    answers: ["Birdie|!big", "Eagle|!big", "Bogey|!big", "Albatross|double eagle", "Condor", "Par", "Double bogey", "Hole in one|ace", "Fore", "Mulligan", "Gimme",
      "Links", "Fairway", "Rough", "Bunker|sand trap", "Green", "Tee", "Dogleg", "Divot", "Chip", "Putt", "Fade", "Draw", "Slice", "Hook", "Shank", "Yips",
      "Caddie", "Handicap", "Stableford", "Matchplay|match play", "Strokeplay|stroke play", "Flagstick|pin", "Back nine", "Front nine", "Nineteenth hole|19th hole",
      "Lip out", "Up and down", "Sweet spot", "Pitch mark|ball mark", "Snowman|!rare", "Texas wedge|!rare"],
    decoys: ["Ace in the hole|Poker.", "Deuce|Tennis.", "Maximum|Snooker.", "Checkout|Darts."]
  },
  {
    id: 'us-open-golf', sport: 'golf', kind: 'winners', difficulty: 2, people: true,
    title: "US Open golf champions", hint: "Since 1990",
    source: "Wikipedia: U.S. Open (golf), winners table (2024 to 2026 checked)", checked: C,
    answers: ["Tiger Woods|!big", "Rory McIlroy|!big", "Bryson DeChambeau|!big", "Brooks Koepka", "Jon Rahm", "Dustin Johnson", "Jordan Spieth", "Justin Rose",
      "Matt Fitzpatrick", "Wyndham Clark", "Ernie Els", "Retief Goosen", "Jim Furyk", "Graeme McDowell", "Martin Kaymer", "Webb Simpson", "Gary Woodland",
      "Lucas Glover", "Angel Cabrera|Ángel Cabrera", "Geoff Ogilvy", "Michael Campbell", "Payne Stewart", "Corey Pavin", "Lee Janzen", "Tom Kite", "Hale Irwin",
      "J.J. Spaun|JJ Spaun", "Steve Jones|!rare"],
    decoys: ["Phil Mickelson|Second six times.", "Colin Montgomerie|Never won a major.", "Sergio Garcia|Not this one.", "Scottie Scheffler|Not yet."]
  },
  {
    id: 'pga-champs', sport: 'golf', kind: 'winners', difficulty: 3, people: true,
    title: "PGA Championship winners", hint: "Since 2000",
    source: "Wikipedia: PGA Championship, winners table (every year 2000 to 2026 checked, Dec 2026)", checked: C,
    answers: ["Tiger Woods|!big", "Rory McIlroy|!big", "Brooks Koepka", "Phil Mickelson|Lefty", "Justin Thomas", "Scottie Scheffler", "Xander Schauffele",
      "Collin Morikawa", "Jason Day", "Padraig Harrington|Pádraig Harrington", "Martin Kaymer", "Vijay Singh", "Keegan Bradley", "Jason Dufner", "Jimmy Walker",
      "Y.E. Yang|YE Yang", "Aaron Rai", "David Toms", "Rich Beem", "Shaun Micheel|!rare"],
    decoys: ["Jordan Spieth|The one he hasn't won.", "Jon Rahm|Not this one.", "Sergio Garcia|Lost to Tiger in 1999.", "Tommy Fleetwood|Not yet."]
  },
  {
    id: 'open-champs', sport: 'golf', kind: 'winners', difficulty: 2, people: true,
    title: "Open champions since 1980", hint: "The Claret Jug",
    source: "Wikipedia: The Open Championship, winners table (every year 1980 to 2026 checked, Dec 2026)", checked: C,
    answers: ["Tiger Woods|!big", "Nick Faldo|!big", "Seve Ballesteros|Seve|!big", "Rory McIlroy", "Tom Watson", "Greg Norman|The Shark", "Ernie Els|Big Easy",
      "Padraig Harrington|Pádraig Harrington", "Phil Mickelson", "Jordan Spieth", "Darren Clarke", "Sandy Lyle", "Paul Lawrie", "Henrik Stenson",
      "Francesco Molinari", "Shane Lowry", "Collin Morikawa", "Cameron Smith", "Brian Harman", "Xander Schauffele", "Scottie Scheffler", "Ryan Fox",
      "Louis Oosthuizen", "Stewart Cink", "Zach Johnson", "John Daly", "Nick Price", "Ian Baker-Finch", "Mark Calcavecchia", "Justin Leonard", "Tom Lehman",
      "Mark O'Meara", "David Duval", "Ben Curtis|!rare", "Todd Hamilton|!rare", "Bill Rogers|!rare"],
    decoys: ["Colin Montgomerie|Never won a major.", "Lee Westwood|Never won a major.", "Jean van de Velde|Carnoustie, 1999.", "Tommy Fleetwood|Second in 2019."]
  },
  {
    id: 'ryder-captains', sport: 'golf', kind: 'people', difficulty: 2, people: true,
    title: "European Ryder Cup captains", hint: "Since 1979",
    source: "Wikipedia: Ryder Cup, editions table (from the page summary)", checked: C,
    answers: ["Seve Ballesteros|Seve|!big", "Nick Faldo|!big", "Luke Donald", "Tony Jacklin", "Bernard Gallacher", "Mark James", "Sam Torrance", "Bernhard Langer",
      "Ian Woosnam|Woosie", "Colin Montgomerie|Monty", "Jose Maria Olazabal|José María Olazábal|Ollie", "Paul McGinley", "Darren Clarke", "Thomas Bjorn|Thomas Bjørn",
      "Padraig Harrington|Pádraig Harrington", "John Jacobs|!rare"],
    decoys: ["Henrik Stenson|Appointed, then removed.", "Lee Westwood|Never captain.", "Sergio Garcia|Never captain.", "Rory McIlroy|Not yet."]
  },
  {
    id: 'golf-nicknames', sport: 'golf', kind: 'nicknames', difficulty: 2, people: true,
    title: "Golfers by nickname", hint: "Name the golfer or the nickname",
    source: "Wikipedia: each golfer's own article (infobox nicknames), checked Dec 2026", checked: C,
    answers: ["Tiger Woods|Tiger|!big", "Jack Nicklaus|The Golden Bear|Golden Bear|!big", "Arnold Palmer|The King", "Greg Norman|The Shark|Shark|The Great White Shark|Great White Shark",
      "Ernie Els|The Big Easy|Big Easy", "Phil Mickelson|Lefty", "Lee Trevino|Supermex|Merry Mex", "Gary Player|The Black Knight|Black Knight|Mr Fitness",
      "Sergio Garcia|El Nino|El Niño", "Fred Couples|Boom Boom", "Colin Montgomerie|Monty", "Craig Stadler|The Walrus|Walrus", "John Daly|Long John|Wild Thing",
      "Ben Hogan|The Hawk|Bantam Ben", "Sam Snead|Slammin' Sammy|Slammin Sammy|The Slammer", "Byron Nelson|Lord Byron", "Andrew Johnston|Beef", "Bryson DeChambeau|The Scientist|The Bison",
      "Ian Woosnam|Woosie", "Jose Maria Olazabal|Ollie|Txema", "Miguel Angel Jimenez|The Mechanic|!rare"],
    decoys: ["The Rocket|Snooker.", "The Power|Darts.", "Iron Mike|Boxing.", "Iceman|Kimi, F1."]
  },
  /* ---------------- Winter sports ---------------- */
  {
    id: 'curling-terms', sport: 'winter', kind: 'terms', difficulty: 2,
    title: "Curling terms", hint: "Hurry hard",
    source: "Wikipedia: Glossary of curling", checked: C,
    answers: ["Hammer|!big", "Skip|!big", "House|!big", "Button", "Stone|rock", "Broom|brush", "Sweeping|sweep", "Guard", "Draw", "Takeout|take-out", "Hit and roll",
      "Raise", "Double takeout", "End", "Blank end", "Steal", "Free guard zone", "Sheet", "Pebble", "Hack", "Hog line", "Tee line", "Back line", "Vice-skip|vice|third",
      "Lead", "Second", "Freeze", "Peel", "Wick", "In-turn", "Out-turn", "Port", "Biter", "Shot rock", "Bonspiel", "Extra end", "Power play", "Twelve-foot|12-foot",
      "Hurry hard|!rare", "Burned stone|!rare"],
    decoys: ["Puck|Ice hockey.", "Axel|Skating.", "Bobsleigh|Different sport.", "Mallet|Croquet."]
  },
  {
    id: 'nhl-teams', sport: 'winter', kind: 'teams', difficulty: 2,
    title: "NHL teams", hint: "All thirty-two",
    source: "Wikipedia: National Hockey League (teams, Utah Mammoth)", checked: C,
    answers: ["Toronto Maple Leafs|Maple Leafs|!big", "Montreal Canadiens|Canadiens|Habs|!big", "Boston Bruins|Bruins", "Chicago Blackhawks|Blackhawks",
      "Detroit Red Wings|Red Wings", "New York Rangers|Rangers", "New York Islanders|Islanders", "New Jersey Devils|Devils", "Philadelphia Flyers|Flyers",
      "Pittsburgh Penguins|Penguins", "Washington Capitals|Capitals|Caps", "Buffalo Sabres|Sabres", "Ottawa Senators|Senators", "Tampa Bay Lightning|Lightning",
      "Florida Panthers|Panthers", "Carolina Hurricanes|Hurricanes", "Columbus Blue Jackets|Blue Jackets", "Nashville Predators|Predators", "St. Louis Blues|Blues",
      "Dallas Stars|Stars", "Minnesota Wild|Wild", "Winnipeg Jets|Jets", "Colorado Avalanche|Avalanche", "Calgary Flames|Flames", "Edmonton Oilers|Oilers",
      "Vancouver Canucks|Canucks", "Seattle Kraken|Kraken", "Vegas Golden Knights|Golden Knights", "Los Angeles Kings|LA Kings|Kings", "Anaheim Ducks|Ducks",
      "San Jose Sharks|Sharks", "Utah Mammoth|Mammoth|!rare"],
    decoys: ["Quebec Nordiques|Moved to Colorado.", "Hartford Whalers|Moved to Carolina.", "Arizona Coyotes|Gone to Utah.", "Atlanta Thrashers|Moved to Winnipeg."]
  },
  {
    id: 'gb-winter-golds', sport: 'winter', kind: 'people', difficulty: 3, people: true,
    title: "British Winter Olympic champions", hint: "Team-mates count",
    source: "Wikipedia: Great Britain at the Winter Olympics (2026 page and the 2002 and 2022 curling line-ups, checked Dec 2026)", checked: C,
    answers: ["Jayne Torvill|Torvill|!big", "Christopher Dean|Dean|!big", "Lizzy Yarnold|!big", "Amy Williams", "John Curry", "Robin Cousins", "Rhona Martin",
      "Eve Muirhead", "Matt Weston", "Charlotte Bankes", "Huw Nightingale", "Tabitha Stoecker", "Jeannette Altwegg", "Tony Nash", "Robin Dixon",
      "Vicky Wright|!rare", "Jennifer Dodds|!rare", "Hailey Duff|!rare", "Mili Smith|!rare", "Debbie Knox|Deborah Knox|!rare", "Fiona MacDonald|!rare", "Janice Rankin|!rare",
      "Margaret Morton|!rare"],
    decoys: ["Eddie the Eagle|Came last. Loved for it.", "Shelley Rudman|Silver.", "Jenny Jones|Bronze.", "Alain Baxter|Bronze, then stripped."]
  },
  {
    id: 'ski-events', sport: 'winter', kind: 'events', difficulty: 2,
    title: "Olympic skiing events", hint: "Alpine or freestyle",
    source: "Wikipedia: Alpine skiing and Freestyle skiing at the 2026 Winter Olympics", checked: C,
    answers: ["Downhill|!big", "Slalom|!big", "Giant slalom|GS", "Super-G|super giant slalom", "Combined|alpine combined|team combined", "Moguls", "Dual moguls",
      "Aerials", "Ski cross", "Halfpipe|half-pipe", "Slopestyle", "Big air", "Team event|!rare", "Parallel slalom|!rare"],
    decoys: ["Biathlon|Separate sport.", "Ski jumping|Separate sport.", "Nordic combined|Separate sport.", "Snowboard cross|Snowboarding."]
  },
  {
    id: 'snowboard-terms', sport: 'winter', kind: 'terms', difficulty: 2,
    title: "Snowboarding tricks and terms", hint: "Stomp it",
    source: "Wikipedia: Snowboarding, and Glossary of skiing and snowboarding terms (checked Dec 2026; unconfirmed tricks removed)", checked: C,
    answers: ["Halfpipe|half-pipe|!big", "Big air|!big", "Slopestyle|!big", "Indy|indy grab", "Tail grab", "Tindy", "Rodeo", "Cork", "Backside", "Frontside",
      "Switch|switch stance", "Goofy|goofy stance", "Regular|regular stance", "50-50|fifty-fifty", "Rail", "Jib|jibbing", "Carve|carving", "Back flip|backflip",
      "Front flip|frontflip", "Snowboard cross|boardercross", "Freeride|freeriding", "Freestyle", "Terrain park|park", "Splitboard", "Snurfer|!rare",
      "Tamedog|!rare", "Wildcat|!rare"],
    decoys: ["Kickflip|Skateboarding.", "Telemark|Skiing.", "Axel|Skating.", "Snowplough|Skiing, and not cool."]
  },
  /* ---------------- Sumo ---------------- */
  {
    id: 'sumo-terms', sport: 'sumo', kind: 'terms', difficulty: 2,
    title: "Sumo words", hint: "Heard at the basho",
    source: "Wikipedia: Glossary of sumo terms", checked: C,
    answers: ["Dohyo|!big", "Mawashi|!big", "Rikishi|!big", "Yokozuna", "Basho", "Heya|stable", "Gyoji|referee", "Chanko|chanko nabe", "Shiko", "Tachiai", "Banzuke",
      "Kachi-koshi|kachikoshi", "Make-koshi|makekoshi", "Yusho", "Kinboshi", "Oyakata", "Shikona", "Chonmage|topknot", "Oicho-mage|oichomage", "Makuuchi",
      "Juryo", "Makushita", "Ozeki|ōzeki", "Sekiwake", "Komusubi", "Maegashira", "Sanyaku", "Dohyo-iri|ring entering", "Kensho", "Gunbai", "Tegata",
      "Shikiri", "Matta", "Mono-ii|monoii", "Kimarite", "Keiko", "Danpatsu-shiki|!rare", "Yobidashi|!rare", "Tsuna|!rare", "Sagari|!rare"],
    decoys: ["Kata|Karate.", "Dojo|Martial arts.", "Tatami|A mat.", "Ippon|Judo."]
  },
  {
    id: 'ozeki', sport: 'sumo', kind: 'people', difficulty: 3, people: true,
    title: "Sumo wrestlers promoted to ozeki since 2000", hint: "Even if they went higher",
    source: "Wikipedia: List of ozeki, and each yokozuna's own article (checked Dec 2026)", checked: C,
    answers: ["Hakuho|!big", "Asashoryu|!big", "Terunofuji", "Kisenosato", "Harumafuji", "Kakuryu", "Kotooshu", "Baruto", "Kaio", "Tochiazuma", "Kotoshogiku",
      "Goeido", "Takayasu", "Tochinoshin", "Takakeisho", "Asanoyama", "Shodai", "Mitakeumi", "Kirishima|Kiribayama", "Hoshoryu", "Kotozakura|Kotonowaka",
      "Onosato", "Aonishiki", "Kotomitsuki|!rare", "Musoyama|!rare", "Miyabiyama|!rare"],
    decoys: ["Ura|Never above komusubi.", "Endo|Never above komusubi.", "Takanohana|Before 2000.", "Akebono|Before 2000.", "Tobizaru|Never."]
  },
  {
    id: 'kinjite', sport: 'sumo', kind: 'rules', difficulty: 3, short: true,
    title: "Fouls in sumo", hint: "Sudden death: the kinjite",
    source: "Wikipedia: Sumo (rules, kinjite)", checked: C,
    answers: ["Hair pulling|pulling hair|!big", "Punching|closed fist|!big", "Eye gouging|poking eyes|gouging", "Slapping both ears|both ears",
      "Grabbing the crotch|groin", "Choking|grabbing the throat|throat", "Kicking|kicking the chest", "Bending fingers back|bending fingers|!rare"],
    decoys: ["Slapping|Allowed with an open hand.", "Tripping|Allowed.", "Pushing|The whole point.", "Stepping out|That's losing, not a foul."]
  },
  {
    id: 'sumo-countries', sport: 'sumo', kind: 'places', difficulty: 3, short: true,
    title: "Countries with a top-division sumo wrestler", hint: "Sudden death: not Japan",
    source: "Wikipedia: List of non-Japanese sumo wrestlers (makuuchi ranks, checked Dec 2026)", checked: C,
    answers: ["Mongolia|!big", "United States|USA|America|Hawaii|!big", "Bulgaria", "Georgia", "Estonia", "Russia", "Egypt", "Brazil", "China", "Kazakhstan",
      "Czech Republic|Czechia", "South Korea|Korea", "Ukraine", "Samoa|!rare"],
    decoys: ["Canada|Never above makushita.", "Germany|Not yet.", "England|Not yet.", "Argentina|Got to juryo, no further."]
  },
  {
    id: 'heya', sport: 'sumo', kind: 'teams', difficulty: 3,
    title: "Sumo stables", hint: "Active heya, 2026",
    source: "Wikipedia: List of sumo stables (45 as of May 2026; last eight from the page summary)", checked: C,
    answers: ["Isegahama|!big", "Sadogatake|!big", "Dewanoumi", "Kasugano", "Tokitsukaze", "Takasago", "Nishonoseki", "Futagoyama", "Kokonoe", "Hakkaku",
      "Tatsunami", "Oitekaze", "Kise", "Arashio", "Ajigawa", "Tamanoi", "Takadagawa", "Sakaigawa", "Tagonoura", "Musashigawa", "Shikoroyama", "Minato",
      "Isenoumi", "Kataonami", "Asakayama", "Nishikido", "Oshima|Ōshima", "Otake|Ōtake", "Onomatsu|Ōnomatsu", "Oshiogawa", "Onoe", "Nakamura", "Naruto",
      "Hanaregoma", "Ikazuchi", "Fujishima", "Asahiyama", "Hidenoyama", "Minatogawa", "Nishiiwa", "Otowayama", "Shibatayama", "Shikihide", "Takekuma",
      "Yamahibiki"],
    decoys: ["Miyagino|Closed in 2024.", "Michinoku|Closed in 2024.", "Tomozuna|Merged away.", "Takanohana|Closed in 2018."]
  },
  /* ---------------- Wrestling ---------------- */
  {
    id: 'wrestling-slang', sport: 'wrestling', kind: 'terms', difficulty: 2,
    title: "Wrestling backstage slang", hint: "Strictly kayfabe",
    source: "Wikipedia: Professional wrestling slang", checked: C,
    answers: ["Kayfabe|!big", "Heel|!big", "Face|babyface|!big", "Turn|heel turn|face turn", "Work", "Shoot", "Worked shoot", "Botch", "Spot", "Finisher", "Run-in",
      "Jobber", "Job", "Squash|squash match", "Push", "Bump", "Blade|blading", "Juice", "Pop", "Heat", "Cheap heat", "X-Pac heat", "Promo", "Angle", "Feud",
      "Gimmick", "Mark", "Smart|smark", "No-sell", "Hulk up", "Receipt", "Potato", "Stiff", "Sell", "Dark match", "House show", "Main event", "Curtain jerker",
      "Near fall|false finish", "Burial|bury", "Rib", "Go home|!rare", "Hope spot|!rare"],
    decoys: ["Knock-on|Rugby.", "Ippon|Judo.", "Nutmeg|Football.", "Sudden death|Not slang."]
  },
  {
    id: 'wrestlemania-cities', sport: 'wrestling', kind: 'places', difficulty: 3,
    title: "WrestleMania host cities", hint: "Any WrestleMania, 1985 to 2026",
    source: "Wikipedia: WrestleMania (events table) and each early edition's own article (checked Dec 2026)", checked: C,
    answers: ["New York|New York City|!big", "Las Vegas|Paradise|!big", "Los Angeles", "Inglewood", "Chicago|Rosemont", "Toronto", "Detroit", "Pontiac", "Philadelphia",
      "Houston", "Orlando", "New Orleans", "Atlantic City", "Anaheim", "Indianapolis", "Seattle", "Miami|Miami Gardens", "Atlanta", "Arlington|Dallas",
      "Santa Clara", "Tampa", "East Rutherford", "Glendale|Phoenix", "Boston", "Hartford", "Uniondale|!rare"],
    decoys: ["London|Never.", "Riyadh|Not until 2027.", "Cardiff|Clash at the Castle.", "Montreal|Never."]
  },
  {
    id: 'wwe-champs', sport: 'wrestling', kind: 'winners', difficulty: 2, people: true,
    title: "WWE Champions", hint: "The WWE (or WWF) title itself",
    source: "Wikipedia: List of WWE Champions (title lineage checked Dec 2026; Sami Zayn current)", checked: C,
    answers: ["Hulk Hogan|Hogan|!big", "The Rock|Rock|!big", "Stone Cold Steve Austin|Steve Austin|Stone Cold|!big", "John Cena|Cena|!big", "Triple H|HHH",
      "The Undertaker|Undertaker", "Randy Orton|Orton", "Bret Hart|The Hitman", "Shawn Michaels|HBK", "Ric Flair|Nature Boy", "Randy Savage|Macho Man",
      "Ultimate Warrior|Warrior", "Brock Lesnar|Lesnar", "Roman Reigns|Reigns", "Cody Rhodes|Cody", "Seth Rollins|Rollins", "CM Punk|Punk", "Edge", "Kurt Angle",
      "Chris Jericho|Y2J", "Bruno Sammartino", "Bob Backlund", "Andre the Giant|André the Giant", "Iron Sheik", "Superstar Billy Graham", "Yokozuna", "Diesel|Kevin Nash",
      "Sycho Sid|Sid", "Kane", "Mankind|Mick Foley", "Big Show", "Batista", "Eddie Guerrero", "JBL|John Bradshaw Layfield", "Jeff Hardy", "Rob Van Dam|RVD",
      "Sheamus", "The Miz|Miz", "Alberto Del Rio", "Rey Mysterio", "Daniel Bryan|Bryan Danielson", "Dean Ambrose|Jon Moxley", "AJ Styles", "Jinder Mahal",
      "Bray Wyatt", "Kofi Kingston", "Drew McIntyre", "Bobby Lashley", "Big E", "Sami Zayn", "Sgt. Slaughter|Sgt Slaughter", "Pedro Morales", "Buddy Rogers",
      "Vince McMahon|Mr. McMahon|!rare", "Ivan Koloff|!rare", "Stan Stasiak|!rare"],
    decoys: ["Kevin Owens|Universal title, not this one.", "Dolph Ziggler|World Heavyweight only.", "Roddy Piper|Never.", "Jake Roberts|Never.", "Mr. Perfect|Never."]
  },
  {
    id: 'tag-teams', sport: 'wrestling', kind: 'teams', difficulty: 2,
    title: "Famous wrestling tag teams", hint: "Pairs, not stables",
    source: "Wikipedia: List of professional wrestling tag teams (well-known teams)", checked: C,
    answers: ["The Hardy Boyz|Hardy Boyz|Hardys|!big", "The Dudley Boyz|Dudley Boyz|Dudleys|!big", "Legion of Doom|Road Warriors|LOD|!big", "Hart Foundation",
      "The New Day|New Day", "The Usos|Usos", "Edge and Christian", "The Bushwhackers|Bushwhackers", "The Rockers|Rockers", "British Bulldogs", "Demolition",
      "Natural Disasters", "Headshrinkers", "Nasty Boys", "Steiner Brothers|Steiners", "The Outsiders", "New Age Outlaws", "Brothers of Destruction",
      "APA|Acolytes", "Too Cool", "Money Inc", "Strike Force", "Killer Bees", "Brain Busters", "Rated-RKO", "MNM", "Team Hell No", "The Bar", "FTR|The Revival",
      "Young Bucks", "Lucha Brothers|Lucha Bros", "Street Profits", "American Alpha", "The Good Brothers|Gallows and Anderson", "Cryme Tyme", "The Wild Samoans|!rare",
      "Powers of Pain|!rare", "Islanders|!rare"],
    decoys: ["The Shield|A trio.", "nWo|A stable.", "Evolution|A stable.", "The Four Horsemen|A stable."]
  },
  {
    id: 'stables', sport: 'wrestling', kind: 'teams', difficulty: 2,
    title: "Wrestling stables", hint: "Three or more",
    source: "Wikipedia: each stable's own article (described as a stable), checked Dec 2026", checked: C,
    answers: ["nWo|New World Order|!big", "D-Generation X|DX|!big", "Four Horsemen|The Four Horsemen|!big", "Evolution", "The Shield|Shield", "Nation of Domination",
      "Ministry of Darkness", "The Corporation|Corporation", "Wyatt Family", "Bullet Club", "Judgment Day", "The Bloodline|Bloodline", "Spirit Squad",
      "Straight Edge Society", "Legacy", "The Nexus|Nexus", "Heenan Family", "Dungeon of Doom", "The Kliq|Kliq", "Right to Censor", "The Brood|Brood",
      "Undisputed Era", "Imperium", "The Elite|Elite", "Inner Circle", "Blackpool Combat Club|Death Riders", "Hurt Business|Hurt Syndicate", "Retribution", "Mean Street Posse|!rare",
      "The Oddities|!rare"],
    decoys: ["Hardy Boyz|A pair.", "Legion of Doom|A pair.", "The Usos|A pair."]
  },
  {
    id: 'womens-rumble', sport: 'wrestling', kind: 'winners', difficulty: 3, short: true, people: true,
    title: "Women's Royal Rumble winners", hint: "Sudden death: since 2018",
    source: "Wikipedia: Royal Rumble (women's winners to 2026)", checked: C,
    answers: ["Charlotte Flair|Charlotte|!big", "Becky Lynch|The Man|!big", "Rhea Ripley", "Asuka", "Bianca Belair", "Ronda Rousey", "Bayley", "Liv Morgan|!rare"],
    decoys: ["Trish Stratus|Before it existed.", "Lita|Before it existed.", "Sasha Banks|Never won it.", "Alexa Bliss|Never won it."]
  }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LIST;
  else root.AT_DATA.CATEGORIES.push(...LIST);
})(typeof window !== 'undefined' ? window : globalThis);
