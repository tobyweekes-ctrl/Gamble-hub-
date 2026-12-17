/* Added Time: NFL, second batch (added 17 December 2026). Same format as categories.js.
   Every list was read in full from the source page named on it, on 17 Dec 2026, and taken whole from that page's table or
   list (nothing added from memory). Nicknames and other spellings are accepted as aliases only.
   "Big" and "rare" flags are judgement, not sourced. */
(function (root) {
  const C = '2026-12-17';
  const LIST = [
  {
    id: 'nfl-dpoy', sport: 'nfl', kind: 'winners', difficulty: 2, people: true,
    title: "NFL Defensive Players of the Year", hint: "AP award, since 1971",
    source: "Wikipedia: AP NFL Defensive Player of the Year (winners table, read 17 Dec 2026; 2025: Myles Garrett)", checked: C,
    answers: ["Lawrence Taylor|LT|!big", "J. J. Watt|JJ Watt|!big", "Aaron Donald|!big", "Reggie White|Minister of Defense|!big", "Ray Lewis|!big", "T. J. Watt|TJ Watt",
      "Myles Garrett", "Deion Sanders|Prime Time|Neon Deion", "Ed Reed", "Troy Polamalu", "Michael Strahan", "Bruce Smith", "Mike Singletary|Samurai Mike",
      "Joe Greene|Mean Joe Greene", "Jack Lambert", "Mel Blount", "Derrick Brooks", "Brian Urlacher", "Warren Sapp", "Charles Woodson", "Khalil Mack",
      "Luke Kuechly", "Nick Bosa", "Stephon Gilmore", "Patrick Surtain II|Patrick Surtain", "Terrell Suggs", "James Harrison", "Jason Taylor", "Bob Sanders",
      "Rod Woodson", "Cortez Kennedy", "Alan Page", "Lee Roy Selmon", "Kenny Easley", "Lester Hayes", "Randy Gradishar", "Harvey Martin", "Bryce Paup",
      "Dana Stubblefield", "Pat Swilling", "Keith Millard|!rare", "Doug Betters|!rare", "Dick Anderson|!rare"],
    decoys: ["Von Miller|Never won it.", "Julius Peppers|Never won it.", "Micah Parsons|Never won it.", "Derrick Thomas|Never won it.", "Dick Butkus|The award started in 1971."]
  },
  {
    id: 'nfl-oroy', sport: 'nfl', kind: 'winners', difficulty: 3, people: true,
    title: "NFL Offensive Rookies of the Year", hint: "AP award, since 1957",
    source: "Wikipedia: AP NFL Rookie of the Year (offensive table, read 17 Dec 2026; 2025: Tetairoa McMillan)", checked: C,
    answers: ["Jim Brown|!big", "Barry Sanders|!big", "Randy Moss|!big", "Dak Prescott|!big", "Justin Herbert|!big", "Ja'Marr Chase|Jamarr Chase|!big", "Saquon Barkley|!big",
      "Odell Beckham Jr.|Odell Beckham|OBJ", "Cam Newton|Superman", "Adrian Peterson|All Day|AP", "Ben Roethlisberger|Big Ben", "Matt Ryan|Matty Ice",
      "Robert Griffin III|RG3|RGIII", "Kyler Murray", "C. J. Stroud|CJ Stroud", "Jayden Daniels", "Garrett Wilson", "Alvin Kamara", "Todd Gurley", "Eddie Lacy",
      "Sam Bradford", "Percy Harvin", "Vince Young", "Cadillac Williams|Carnell Williams", "Anquan Boldin", "Clinton Portis", "Anthony Thomas", "Mike Anderson",
      "Edgerrin James|Edge", "Warrick Dunn", "Eddie George", "Curtis Martin", "Marshall Faulk", "Jerome Bettis|The Bus", "Emmitt Smith", "Eric Dickerson",
      "Marcus Allen", "Earl Campbell|Tyler Rose", "Tony Dorsett", "Franco Harris", "Gale Sayers|Kansas Comet", "Mike Ditka|Iron Mike", "Charley Taylor",
      "Billy Sims", "George Rogers", "Ottis Anderson|O.J. Anderson", "Tetairoa McMillan", "Carl Pickens", "Calvin Hill", "Chuck Foreman", "John Brockington",
      "Louis Lipps", "Eddie Brown", "Rueben Mayes", "Troy Stradford|!rare", "John Stephens|!rare", "Leonard Russell|!rare", "Sammy White|!rare",
      "Mike Thomas|!rare", "Don Woods|!rare", "Dennis Shaw|!rare", "Earl McCullouch|!rare", "Mel Farr|!rare", "Johnny Roland|!rare", "Paul Flatley|!rare",
      "Ron Bull|!rare", "Gail Cogdill|!rare", "Boyd Dowler|!rare", "Jimmy Orr|!rare"],
    decoys: ["Peyton Manning|Never won it.", "Patrick Mahomes|Never won it.", "Justin Jefferson|Never won it.", "Joe Burrow|Never won it.", "LaDainian Tomlinson|Never won it."]
  },
  {
    id: 'nfl-droy', sport: 'nfl', kind: 'winners', difficulty: 3, people: true,
    title: "NFL Defensive Rookies of the Year", hint: "AP award, since 1967",
    source: "Wikipedia: AP NFL Rookie of the Year (defensive table, read 17 Dec 2026; 2025: Carson Schwesinger)", checked: C,
    answers: ["Lawrence Taylor|LT|!big", "Aaron Donald|!big", "Micah Parsons|!big", "Von Miller|!big", "Nick Bosa", "Joey Bosa", "Julius Peppers", "Brian Urlacher",
      "Charles Woodson", "Luke Kuechly", "Ndamukong Suh", "Patrick Willis", "Derrick Thomas", "Joe Greene|Mean Joe Greene", "Jack Lambert", "Mike Haynes",
      "Terrell Suggs", "Shawne Merriman|Lights Out", "Sauce Gardner|Ahmad Gardner", "Chase Young", "Will Anderson Jr.|Will Anderson", "Jared Verse",
      "Carson Schwesinger", "Marshon Lattimore", "Shaquille Leonard|Darius Leonard", "Marcus Peters", "Sheldon Richardson", "Brian Cushing", "Jerod Mayo",
      "DeMeco Ryans", "Jonathan Vilma", "Kendrell Bell", "Jevon Kearse|The Freak", "Peter Boulware", "Simeon Rice", "Hugh Douglas", "Dana Stubblefield",
      "Mark Carrier", "Dale Carter", "Shane Conlan", "Leslie O'Neal", "Lem Barney", "Claude Humphrey", "Isiah Robertson", "Robert Brazile",
      "Erik McMillan|!rare", "Mike Croel|!rare", "Tim Bowens|!rare", "Duane Bickett|!rare", "Bill Maas|!rare", "Vernon Maxwell|!rare", "Chip Banks|!rare",
      "Buddy Curry|!rare", "Jim Haslett|!rare", "Al Baker|!rare", "A. J. Duhe|AJ Duhe|!rare", "Wally Chambers|!rare", "Willie Buchanon|!rare", "Bruce Taylor|!rare"],
    decoys: ["J. J. Watt|Never won it.", "Ray Lewis|Never won it.", "Reggie White|Never won it.", "T. J. Watt|Never won it.", "Myles Garrett|Never won it."]
  },
  {
    id: 'nfl-coy', sport: 'nfl', kind: 'winners', difficulty: 3, people: true,
    title: "NFL Coaches of the Year", hint: "AP award, since 1957",
    source: "Wikipedia: AP NFL Coach of the Year (winners table, read 17 Dec 2026; 2025: Mike Vrabel)", checked: C,
    answers: ["Bill Belichick|Hoodie|!big", "Vince Lombardi|!big", "Don Shula|!big", "Andy Reid|Big Red|!big", "Sean McVay|!big", "Bill Walsh|The Genius", "Joe Gibbs",
      "Bill Parcells|The Big Tuna", "Mike Ditka|Iron Mike", "Tom Landry", "George Halas|Papa Bear", "Paul Brown", "Jimmy Johnson", "Bill Cowher", "Sean Payton",
      "John Harbaugh", "Jim Harbaugh", "Bruce Arians", "Ron Rivera", "Kevin Stefanski", "Mike Vrabel", "Brian Daboll", "Kevin O'Connell", "Matt Nagy",
      "Jason Garrett", "Lovie Smith", "Marvin Lewis", "Mike Smith", "Marty Schottenheimer", "Dick Vermeil", "Dan Reeves", "Jim Mora", "Bud Grant",
      "George Allen", "Weeb Ewbank", "Don Coryell", "Chuck Knox", "Jim Fassel", "Dom Capers", "Ray Rhodes", "Wayne Fontes", "Lindy Infante", "Jack Pardee",
      "Dick Jauron", "Jim Haslett", "Forrest Gregg", "Red Miller", "Ted Marchibroda", "Allie Sherman", "George Wilson|!rare", "Buck Shaw|!rare", "Jack Patera|!rare"],
    decoys: ["Tom Coughlin|Never won it.", "Mike Tomlin|Never won it.", "Tony Dungy|Never won it.", "Pete Carroll|Never won it.", "Kyle Shanahan|Never won it."]
  },
  {
    id: 'nfl-moty', sport: 'nfl', kind: 'winners', difficulty: 3, people: true,
    title: "Walter Payton Men of the Year", hint: "NFL award for work off the field, since 1970",
    source: "Wikipedia: Walter Payton NFL Man of the Year (winners table, read 17 Dec 2026; 2025: Bobby Wagner)", checked: C,
    answers: ["Walter Payton|Sweetness|!big", "Peyton Manning|!big", "Drew Brees|!big", "Dan Marino|!big", "John Elway|!big", "Johnny Unitas", "Roger Staubach",
      "Troy Aikman", "Eli Manning", "Russell Wilson", "Dak Prescott", "J. J. Watt|JJ Watt", "Larry Fitzgerald", "Jason Witten", "LaDainian Tomlinson|LT",
      "Kurt Warner", "Warrick Dunn", "Jerome Bettis|The Bus", "Junior Seau", "Warren Moon", "Mike Singletary", "Franco Harris", "Joe Greene|Mean Joe Greene",
      "Lynn Swann", "Steve Largent", "Cris Carter", "Derrick Brooks", "Darrell Green", "Boomer Esiason", "Anthony Munoz", "Derrick Thomas", "Jason Taylor",
      "Joe Theismann", "Len Dawson", "George Blanda", "Ken Anderson", "Anquan Boldin", "Charles Tillman|Peanut Tillman", "Thomas Davis", "Chris Long",
      "Calais Campbell", "Andrew Whitworth", "Cameron Heyward|Cam Heyward", "Arik Armstead", "Bobby Wagner", "Matt Birk", "Troy Vincent", "Will Shields",
      "Brian Waters", "Madieu Williams", "Jim Flanigan", "Dave Duerson", "Reggie Williams", "Dwight Stephenson", "Marty Lyons", "Rolf Benirschke",
      "Harold Carmichael", "Willie Lanier", "John Hadl"],
    decoys: ["Tom Brady|Never won it.", "Aaron Rodgers|Never won it.", "Jerry Rice|Never won it.", "Brett Favre|Never won it.", "Joe Montana|Never won it."]
  },
  {
    id: 'nfl-comeback', sport: 'nfl', kind: 'winners', difficulty: 3, people: true,
    title: "NFL Comeback Players of the Year", hint: "AP award, since 1998",
    source: "Wikipedia: AP NFL Comeback Player of the Year (winners table since 1998, read 17 Dec 2026; 2025: Christian McCaffrey)", checked: C,
    answers: ["Tom Brady|TB12|!big", "Peyton Manning|!big", "Drew Brees|!big", "Michael Vick|!big", "Joe Burrow|!big", "Christian McCaffrey|CMC", "Andrew Luck",
      "Rob Gronkowski|Gronk", "Matthew Stafford", "Philip Rivers", "Alex Smith", "Ryan Tannehill", "Geno Smith", "Joe Flacco", "Keenan Allen", "Eric Berry",
      "Jordy Nelson", "Tedy Bruschi", "Steve Smith|Steve Smith Sr.", "Chad Pennington", "Greg Ellis", "Doug Flutie", "Jon Kitna", "Tommy Maddox",
      "Garrison Hearst", "Bryant Young|!rare", "Joe Johnson|!rare"],
    decoys: ["Aaron Rodgers|Never won it.", "Damar Hamlin|Never won it.", "Tua Tagovailoa|Never won it.", "Adrian Peterson", "Dak Prescott"]
  },
  {
    id: 'nfl-receivers', sport: 'nfl', kind: 'people', difficulty: 2, people: true,
    title: "NFL's top 25 career receivers", hint: "By receiving yards",
    source: "Wikipedia: List of NFL career receiving yards leaders (table, read 17 Dec 2026)", checked: C,
    answers: ["Jerry Rice|!big", "Randy Moss|!big", "Terrell Owens|T.O.|TO|!big", "Larry Fitzgerald|Fitz|!big", "Travis Kelce|!big", "Tony Gonzalez", "Marvin Harrison",
      "Isaac Bruce", "Tim Brown", "Steve Smith|Steve Smith Sr.", "Reggie Wayne", "Andre Johnson", "Cris Carter", "James Lofton", "Anquan Boldin", "Henry Ellard",
      "Julio Jones", "Mike Evans", "Torry Holt", "DeAndre Hopkins|Nuk", "Andre Reed", "Davante Adams", "Steve Largent", "Jason Witten", "Irving Fryar|!rare"],
    decoys: ["Calvin Johnson|Megatron. Not in the top 25.", "Art Monk|Just outside, 26th.", "Keenan Allen|27th.", "Antonio Brown", "Rob Gronkowski"]
  },
  {
    id: 'nfl-td-passers', sport: 'nfl', kind: 'people', difficulty: 2, people: true,
    title: "NFL's top 25 for touchdown passes", hint: "Career, regular season",
    source: "Wikipedia: List of NFL career passing touchdowns leaders (regular season table, read 17 Dec 2026)", checked: C,
    answers: ["Tom Brady|TB12|!big", "Drew Brees|!big", "Peyton Manning|!big", "Aaron Rodgers|!big", "Brett Favre|!big", "Patrick Mahomes|!big", "Dan Marino",
      "Matthew Stafford", "Philip Rivers", "Ben Roethlisberger|Big Ben", "Matt Ryan|Matty Ice", "Eli Manning", "Russell Wilson", "Fran Tarkenton",
      "Kirk Cousins", "John Elway", "Carson Palmer", "Warren Moon", "Johnny Unitas", "Jared Goff", "Vinny Testaverde", "Joe Montana", "Joe Flacco",
      "Dak Prescott", "Dave Krieg|!rare"],
    decoys: ["Derek Carr|Just outside, 26th.", "Sonny Jurgensen|28th.", "Dan Fouts|29th.", "Troy Aikman", "Terry Bradshaw"]
  },
  {
    id: 'nfl-sacks', sport: 'nfl', kind: 'people', difficulty: 3, people: true,
    title: "NFL's top 25 for career sacks", hint: "Official sacks, since 1982",
    source: "Wikipedia: List of NFL career sacks leaders (official table, read 17 Dec 2026; ties at 11th and 15th included)", checked: C,
    answers: ["Bruce Smith|!big", "Reggie White|Minister of Defense|!big", "Lawrence Taylor|LT|!big", "Michael Strahan|!big", "Von Miller|!big", "Julius Peppers", "Kevin Greene",
      "Chris Doleman", "Jason Taylor", "Terrell Suggs", "DeMarcus Ware", "Richard Dent", "John Randle", "Jared Allen", "John Abraham", "Leslie O'Neal",
      "Cameron Jordan", "Myles Garrett", "Rickey Jackson", "Derrick Thomas", "Dwight Freeney", "T. J. Watt|TJ Watt", "Robert Mathis", "Simeon Rice",
      "Clyde Simmons|!rare"],
    decoys: ["Danielle Hunter|Just outside, 26th.", "Calais Campbell|27th.", "Khalil Mack|28th.", "J. J. Watt|29th.", "Deacon Jones|Played before sacks were official."]
  },
  {
    id: 'nfl-hof-qbs', sport: 'nfl', kind: 'people', difficulty: 2, people: true,
    title: "Quarterbacks in the Hall of Fame", hint: "Pro Football Hall of Fame",
    source: "Wikipedia: List of Pro Football Hall of Fame inductees (players table, position Quarterback, read 17 Dec 2026)", checked: C,
    answers: ["Joe Montana|Joe Cool|!big", "Peyton Manning|!big", "Dan Marino|!big", "John Elway|!big", "Brett Favre|!big", "Drew Brees|!big", "Johnny Unitas|Johnny U",
      "Terry Bradshaw", "Troy Aikman", "Steve Young", "Jim Kelly", "Kurt Warner", "Joe Namath|Broadway Joe", "Roger Staubach|Roger the Dodger", "Bart Starr",
      "Fran Tarkenton", "Warren Moon", "Dan Fouts", "Ken Stabler|The Snake", "Bob Griese", "Len Dawson", "Sonny Jurgensen", "Otto Graham", "Sammy Baugh|Slingin' Sammy",
      "George Blanda", "Bobby Layne", "Sid Luckman", "Y. A. Tittle|YA Tittle", "Norm Van Brocklin", "Bob Waterfield", "Benny Friedman|!rare", "Arnie Herber|!rare",
      "Ace Parker|!rare", "Paddy Driscoll|John Driscoll|!rare", "Jimmy Conzelman|!rare"],
    decoys: ["Tom Brady|Not in yet.", "Ken Anderson|Not in.", "Phil Simms|Not in.", "Jim Plunkett|Not in.", "Boomer Esiason|Not in."]
  },
  {
    id: 'nfl-defunct', sport: 'nfl', kind: 'teams', difficulty: 3,
    title: "NFL teams that folded", hint: "Defunct franchises, from 1920 on",
    source: "Wikipedia: List of defunct NFL franchises (table, read 17 Dec 2026). The 1921 New York Giants and 1950 Baltimore Colts are left out, as the names belong to other teams", checked: C,
    answers: ["Canton Bulldogs|!big", "Pottsville Maroons|Boston Bulldogs|!big", "Frankford Yellow Jackets", "Duluth Eskimos|Duluth Kelleys", "Oorang Indians",
      "Dallas Texans", "Boston Yanks", "Brooklyn Dodgers|Brooklyn Tigers", "New York Yankees", "New York Bulldogs|New York Yanks", "Providence Steam Roller",
      "Dayton Triangles", "Akron Pros|Akron Indians", "Rock Island Independents", "Columbus Panhandles|Columbus Tigers", "Cleveland Indians", "Cleveland Tigers",
      "Cleveland Bulldogs", "Detroit Tigers", "Detroit Wolverines", "Detroit Panthers", "Detroit Heralds", "Buffalo All-Americans|Buffalo Bisons|Buffalo Rangers",
      "Rochester Jeffersons", "Hammond Pros", "Milwaukee Badgers", "Racine Legion|Racine Tornadoes", "Kenosha Maroons", "Toledo Maroons",
      "Louisville Brecks|Louisville Colonels", "Minneapolis Marines|Minneapolis Red Jackets", "Kansas City Blues|Kansas City Cowboys", "Los Angeles Buccaneers",
      "Hartford Blues", "Staten Island Stapletons|Stapletons|Stapes", "Orange Tornadoes|Newark Tornadoes", "Cincinnati Reds", "Cincinnati Celts",
      "Chicago Tigers", "St. Louis Gunners|St Louis Gunners", "St. Louis All-Stars|St Louis All-Stars", "Washington Senators", "Brooklyn Lions",
      "Evansville Crimson Giants|!rare", "Muncie Flyers|!rare", "Tonawanda Kardex|!rare"],
    decoys: ["Houston Oilers", "St. Louis Cardinals", "Los Angeles Raiders", "Decatur Staleys", "Portsmouth Spartans"]
  },
  {
    id: 'nfl-madden', sport: 'nfl', kind: 'people', difficulty: 2, people: true,
    title: "Madden cover stars", hint: "Anyone on the front of a Madden NFL game",
    source: "Wikipedia: Madden NFL (games table, 'On the cover', read 17 Dec 2026; players named only as in the background are left out)", checked: C,
    answers: ["John Madden|!big", "Tom Brady|TB12|!big", "Patrick Mahomes|!big", "Michael Vick|!big", "Calvin Johnson|Megatron|!big", "Barry Sanders|!big",
      "Ray Lewis", "Brett Favre", "Drew Brees", "Rob Gronkowski|Gronk", "Odell Beckham Jr.|Odell Beckham|OBJ", "Lamar Jackson", "Josh Allen", "Christian McCaffrey|CMC",
      "Saquon Barkley", "Caleb Williams", "Marshall Faulk", "Eddie George", "Daunte Culpepper", "Donovan McNabb", "Shaun Alexander", "Vince Young",
      "Troy Polamalu", "Larry Fitzgerald", "Peyton Hillis", "Adrian Peterson", "Richard Sherman", "Antonio Brown", "Terrell Owens|T.O.",
      "Garrison Hearst|!rare", "Dorsey Levens|!rare", "Ricky Watters|!rare"],
    decoys: ["Peyton Manning|Never on the cover.", "Aaron Rodgers|Never on the cover.", "Jerry Rice|Never on the cover.", "Joe Burrow|Never on the cover.", "Travis Kelce|Never on the cover."]
  }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LIST;
  else root.AT_DATA.CATEGORIES.push(...LIST);
})(typeof window !== 'undefined' ? window : globalThis);
