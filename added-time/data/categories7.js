/* Added Time: more NFL (added 17 December 2026). Same format as categories.js.
   Every list was read from the source page named on it, on 17 Dec 2026, and taken whole from that page's table or list
   (nothing added from memory). Nicknames and other spellings are accepted as aliases only. */
(function (root) {
  const C = '2026-12-17';
  const LIST = [
  {
    id: 'nfl-mvp', sport: 'nfl', kind: 'winners', difficulty: 3, people: true,
    title: "NFL MVPs", hint: "The AP award, since 1957",
    source: "Wikipedia: List of NFL Most Valuable Player awards (AP column, read 17 Dec 2026; 2025 season: Matthew Stafford)", checked: C,
    answers: ["Tom Brady|TB12|!big", "Peyton Manning|!big", "Patrick Mahomes|!big", "Aaron Rodgers|!big", "Brett Favre", "Lamar Jackson", "Josh Allen",
      "Matthew Stafford", "Joe Montana", "Steve Young", "Dan Marino", "John Elway", "Kurt Warner", "Cam Newton", "Matt Ryan|Matty Ice",
      "Adrian Peterson|AP|All Day", "LaDainian Tomlinson|LT", "Shaun Alexander", "Marshall Faulk", "Barry Sanders", "Emmitt Smith", "Terrell Davis",
      "Walter Payton|Sweetness", "Jim Brown", "Johnny Unitas", "O. J. Simpson|OJ Simpson|The Juice", "Lawrence Taylor|LT", "Earl Campbell",
      "Marcus Allen", "Terry Bradshaw", "Steve McNair|Air McNair", "Rich Gannon", "Bart Starr", "Fran Tarkenton", "Ken Stabler|The Snake",
      "Thurman Thomas", "Boomer Esiason", "Joe Theismann", "Ken Anderson", "Brian Sipe|!rare", "Mark Moseley|!rare", "Bert Jones|!rare",
      "Alan Page|!rare", "Larry Brown|!rare", "John Brodie|!rare", "Roman Gabriel|!rare", "Earl Morrall|!rare", "Y. A. Tittle|YA Tittle|!rare",
      "Jim Taylor|!rare", "Paul Hornung|The Golden Boy|!rare", "Norm Van Brocklin|!rare"],
    decoys: ["Drew Brees|Never MVP.", "Jerry Rice|Never MVP.", "Joe Burrow", "Eli Manning|Never MVP.", "Russell Wilson|Never MVP."]
  },
  {
    id: 'nfl-no1', sport: 'nfl', kind: 'winners', difficulty: 3, people: true,
    title: "No. 1 NFL draft picks since 1990", hint: "First overall, 1990 to 2026",
    source: "Wikipedia: List of first overall NFL draft picks (read 17 Dec 2026; 2026: Fernando Mendoza)", checked: C,
    answers: ["Peyton Manning|!big", "Eli Manning|!big", "Joe Burrow|!big", "Cam Newton", "Andrew Luck", "Trevor Lawrence", "Caleb Williams", "Michael Vick",
      "Baker Mayfield", "Kyler Murray", "Jared Goff", "Matthew Stafford", "Carson Palmer", "Myles Garrett", "Jameis Winston", "Alex Smith", "Bryce Young",
      "Cam Ward", "Fernando Mendoza", "Sam Bradford", "Drew Bledsoe", "JaMarcus Russell", "Jadeveon Clowney", "David Carr", "Mario Williams",
      "Tim Couch", "Keyshawn Johnson", "Orlando Pace", "Travon Walker", "Jake Long", "Eric Fisher|!rare", "Courtney Brown|!rare", "Ki-Jana Carter|!rare",
      "Dan Wilkinson|Big Daddy|!rare", "Steve Emtman|!rare", "Russell Maryland|!rare", "Jeff George|!rare"],
    decoys: ["Tom Brady|Not first.", "Patrick Mahomes|Not first.", "Aaron Rodgers|Not first.", "Josh Allen|Not first.", "Ryan Leaf|Not first."]
  },
  {
    id: 'nfl-heisman', sport: 'nfl', kind: 'winners', difficulty: 3, people: true,
    title: "Heisman Trophy winners", hint: "College football's top player, since 1935",
    source: "Wikipedia: List of Heisman Trophy winners (read 17 Dec 2026; 2026: Jeremiah Smith)", checked: C,
    answers: ["Tim Tebow|!big", "Barry Sanders|!big", "Bo Jackson|!big", "Reggie Bush|!big", "Cam Newton", "Lamar Jackson", "Joe Burrow", "Baker Mayfield",
      "Kyler Murray", "Johnny Manziel|Johnny Football", "Robert Griffin III|RG3|RGIII", "Derrick Henry", "Marcus Mariota", "Jameis Winston", "Caleb Williams",
      "Bryce Young", "Jayden Daniels", "Travis Hunter", "Fernando Mendoza", "Jeremiah Smith", "DeVonta Smith", "Sam Bradford", "Mark Ingram II|Mark Ingram",
      "Troy Smith", "Matt Leinart", "Jason White", "Carson Palmer", "Eric Crouch", "Chris Weinke", "Ron Dayne", "Ricky Williams", "Charles Woodson",
      "Danny Wuerffel", "Eddie George", "Rashaan Salaam", "Charlie Ward", "Gino Torretta", "Desmond Howard", "Ty Detmer", "Andre Ware", "Tim Brown",
      "Vinny Testaverde", "Doug Flutie", "Mike Rozier", "Herschel Walker", "Marcus Allen", "George Rogers", "Charles White", "Billy Sims", "Earl Campbell",
      "Tony Dorsett", "Archie Griffin", "John Cappelletti|!rare", "Johnny Rodgers|!rare", "Pat Sullivan|!rare", "Jim Plunkett", "Steve Owens|!rare",
      "O. J. Simpson|OJ Simpson", "Gary Beban|!rare", "Steve Spurrier", "Mike Garrett|!rare", "John Huarte|!rare", "Roger Staubach", "Terry Baker|!rare",
      "Ernie Davis|!rare", "Joe Bellino|!rare", "Billy Cannon|!rare", "Pete Dawkins|!rare", "John David Crow|!rare", "Paul Hornung", "Howard Cassady|Hopalong Cassady|!rare",
      "Alan Ameche|!rare", "Johnny Lattner|!rare", "Billy Vessels|!rare", "Dick Kazmaier|!rare", "Vic Janowicz|!rare", "Leon Hart|!rare", "Doak Walker|!rare",
      "Johnny Lujack|!rare", "Glenn Davis|!rare", "Doc Blanchard|!rare", "Les Horvath|!rare", "Angelo Bertelli|!rare", "Frank Sinkwich|!rare", "Bruce Smith|!rare",
      "Tom Harmon|!rare", "Nile Kinnick|!rare", "Davey O'Brien|!rare", "Clint Frank|!rare", "Larry Kelley|!rare", "Jay Berwanger|!rare"],
    decoys: ["Peyton Manning|Never won it.", "Andrew Luck|Never won it.", "Tom Brady", "Patrick Mahomes", "Deshaun Watson|Never won it."]
  },
  {
    id: 'nfl-sb-hosts', sport: 'nfl', kind: 'places', difficulty: 2,
    title: "Super Bowl host cities", hint: "Where the stadium is, Super Bowl I to LX",
    source: "Wikipedia: List of Super Bowl champions (City column, games I to LX, read 17 Dec 2026)", checked: C,
    answers: ["New Orleans|!big", "Miami|!big", "Los Angeles|LA", "Pasadena", "Tampa", "Houston", "Atlanta", "Minneapolis", "Detroit", "Indianapolis",
      "Jacksonville", "San Diego", "Santa Clara|San Francisco Bay Area|Bay Area", "Inglewood", "Glendale|Phoenix", "Tempe|Phoenix", "Arlington|Dallas",
      "East Rutherford|New York|New Jersey", "Miami Gardens", "Pontiac|!rare", "Stanford|Palo Alto|!rare", "Paradise|Las Vegas|Vegas"],
    decoys: ["Chicago|Never hosted.", "Seattle|Never hosted.", "Boston|Never hosted.", "London|Not yet.", "Green Bay|Never hosted."]
  },
  {
    id: 'nfl-sb-coaches', sport: 'nfl', kind: 'people', difficulty: 2, people: true,
    title: "Super Bowl-winning head coaches", hint: "Super Bowl I to LX",
    source: "Wikipedia: List of Super Bowl head coaches (read 17 Dec 2026; LX: Mike Macdonald)", checked: C,
    answers: ["Bill Belichick|The Hoodie|!big", "Vince Lombardi|!big", "Andy Reid|Big Red|!big", "Chuck Noll", "Bill Walsh|The Genius", "Joe Gibbs", "Tom Landry",
      "Don Shula", "Bill Parcells|The Big Tuna", "Jimmy Johnson", "Mike Tomlin", "Sean Payton", "Pete Carroll", "John Harbaugh", "Sean McVay",
      "Bruce Arians", "Nick Sirianni", "Mike Macdonald", "Doug Pederson", "Gary Kubiak", "Mike McCarthy", "Tom Coughlin", "Tony Dungy",
      "Bill Cowher", "Jon Gruden|Chucky", "Brian Billick", "Dick Vermeil", "Mike Shanahan", "Mike Holmgren", "Barry Switzer", "George Seifert",
      "Mike Ditka|Da Coach", "Tom Flores", "John Madden", "Hank Stram|!rare", "Weeb Ewbank|!rare", "Don McCafferty|!rare"],
    decoys: ["Marv Levy|Never won one.", "Bud Grant|Never won one.", "Marty Schottenheimer|Never won one.", "Kyle Shanahan|Never won one.", "Sean McDermott"]
  },
  {
    id: 'nfl-rushers', sport: 'nfl', kind: 'winners', difficulty: 3, people: true,
    title: "NFL's top 32 career rushers", hint: "Most rushing yards, regular season, as of Dec 2026",
    source: "Wikipedia: List of NFL career rushing yards leaders (top 32, through week 14 of 2026, read 17 Dec 2026)", checked: C,
    answers: ["Emmitt Smith|!big", "Walter Payton|Sweetness|!big", "Barry Sanders|!big", "Frank Gore", "Adrian Peterson|AP|All Day", "LaDainian Tomlinson|LT",
      "Derrick Henry|King Henry", "Curtis Martin", "Jerome Bettis|The Bus", "Eric Dickerson", "Tony Dorsett", "Jim Brown", "Marshall Faulk",
      "Edgerrin James|Edge", "Marcus Allen", "Franco Harris", "Thurman Thomas", "Fred Taylor", "Steven Jackson", "John Riggins|The Diesel",
      "Corey Dillon", "O. J. Simpson|OJ Simpson|The Juice", "LeSean McCoy|Shady", "Warrick Dunn", "Ricky Watters", "Jamal Lewis", "Thomas Jones",
      "Tiki Barber", "Eddie George", "Ricky Williams", "Marshawn Lynch|Beast Mode", "Ottis Anderson|O.J. Anderson|!rare"],
    decoys: ["Terrell Davis|Not in the top 32.", "Earl Campbell|Not in the top 32.", "Saquon Barkley|Not in the top 32 yet.", "Christian McCaffrey", "Bo Jackson"]
  },
  {
    id: 'nfl-mascots', sport: 'nfl', kind: 'nicknames', difficulty: 3,
    title: "NFL mascots", hint: "The costumed (or live) ones, current teams",
    source: "Wikipedia: List of NFL mascots (read 17 Dec 2026)", checked: C,
    answers: ["Sir Purr|!big", "Swoop|Air Swoop|!big", "Staley Da Bear|Staley the Bear|Staley", "Billy Buffalo", "Who Dey", "Chomps", "Brownie the Elf|Brownie",
      "Miles", "Thunder|Thunder II", "Toro", "Blue", "Jaxson de Ville|Jaxson de ville", "K. C. Wolf|KC Wolf", "Raider Rusher", "T. D.|TD",
      "Pat Patriot", "Steely McBeam", "T-Rac|T Rac", "Big Red", "Freddie Falcon", "Rowdy", "Roary", "Rampage", "Viktor|Viktor the Viking",
      "Gumbo", "Sir Saint", "Sourdough Sam", "Blitz", "Boom", "Taima|!rare", "Captain Fear", "Major Tuddy|!rare",
      "Edgar, Allen and Poe|Edgar|Allen|Poe|Edgar Allan Poe"],
    decoys: ["Benny the Bull|NBA. Bulls.", "Bernie Brewer|Baseball.", "Lambeau Leaper|The Packers have no mascot.", "Big Blue", "Jet Man"]
  },
  {
    id: 'nfl-nicknamed', sport: 'nfl', kind: 'events', difficulty: 3,
    title: "Nicknamed NFL games and plays", hint: "Games and plays famous enough to have a name",
    source: "Wikipedia: List of nicknamed NFL games and plays (both tables, read 17 Dec 2026)", checked: C,
    answers: ["The Immaculate Reception|Immaculate Reception|!big", "The Catch|!big", "Hail Mary|!big", "Butt Fumble|!big", "Philly Special|!big",
      "Ice Bowl|The Ice Bowl", "Music City Miracle", "The Helmet Catch|Helmet Catch", "Minneapolis Miracle", "Tuck Rule Game|Tuck Rule", "Double Doink",
      "Wide Right", "The Drive", "The Fumble", "28-3|28–3", "Heidi Game", "Fog Bowl", "Mud Bowl", "Freezer Bowl", "Snowplow Game", "Beast Quake|Beastquake",
      "Kick Six", "Fail Mary", "Holy Roller", "Miracle at the Meadowlands", "The Catch II", "The Catch III", "Ghost to the Post", "Sea of Hands|The Sea of Hands",
      "Red Right 88", "River City Relay", "4th and 26|Fourth and 26", "Miracle in Miami", "NOLA No-Call|Nola No Call", "Hail Murray", "Butt Punt",
      "Mile High Miracle", "Emerald City Miracle", "Miracle in Motown", "Dez Caught It", "The Greatest Game Ever Played", "The Comeback",
      "Epic in Miami", "Monday Night Miracle", "Bottlegate", "Snow Globe Game", "Blizzard Bowl", "Snow Bowl", "Tom and Jerry", "Hail Larry",
      "The Guarantee", "Iron Man Game|!rare", "The Sneakers Game|Sneakers Game|!rare", "73-0|73–0|!rare", "The Santa Claus Game|Santa Claus Game|!rare",
      "The Longest Game Ever|!rare", "The Flu Game|!rare", "Chester Marcol Game|!rare", "Announcerless Game|!rare", "Duel in Dixie|!rare",
      "Snowball Game|!rare", "Instant Replay Game|!rare", "Bounty Bowl|!rare", "Body Bag Game|!rare", "No Punt Game|!rare", "Ambush at Mile High|!rare",
      "Bert Emanuel Catch Game|!rare", "Pickle Juice Game|!rare", "T.O. Star Game|TO Star Game|!rare", "Quadrafecta Game|!rare",
      "The Controversial Comeback|!rare", "Favre's Dad Game|Favres Dad Game|!rare", "We want the ball and we're going to score|We want the ball|!rare",
      "The Night Courage Wore Orange|!rare", "Futbol Americano|!rare", "Monday Night Massacre|!rare", "Manning Bowl|!rare", "Rebirth|!rare",
      "Monday Night Meltdown|!rare", "The Queen City Comeback|!rare", "Monday Night Mud Bowl|!rare", "The Smith Guarantee|!rare",
      "A Preview to History|!rare", "Torn ACL Game|!rare", "Steel City Scorefest|!rare", "Snafu in the Superdome|!rare",
      "Miracle at the New Meadowlands|!rare", "Tsunami Bowl|!rare", "Matt Flynn Game|!rare", "3:16 game|3 16 game|!rare", "Letterman Jacket Game|!rare",
      "Comeback in a Flash|!rare", "Andrew Luck's Masterpiece|!rare", "You like that|You like that?!|!rare", "Superdome Duel|!rare",
      "Odell & Norman Brawl Game|Odell and Norman Brawl Game|!rare", "The Frostbite Fight|!rare", "Jesse James caught that ball|!rare",
      "Index Card Game|!rare", "The Return|!rare", "Take the Tie|!rare", "13 Seconds|Thirteen Seconds|!rare", "Minneapolis Miracle II|!rare",
      "Mile High Meltdown|!rare", "8 Seconds|Eight Seconds|!rare", "Miracle at JerryLand|!rare", "First NFL Championship Game|!rare",
      "The Hit|!rare", "The Wrong Way Run|Wrong Way Run|!rare", "65 Toss Power Trap|!rare", "Garo's Gaffe|Garos Gaffe|!rare",
      "Miracle at the Met|!rare", "Leon Lett Thanksgiving Blunder|!rare", "Clock Play|!rare", "The Immaculate Deflection|!rare", "The Helicopter|!rare",
      "The Phantom Touchdown|!rare", "The Tackle|!rare", "He did what|!rare", "The Hit That Changed History|!rare", "The Helmet Toss|!rare",
      "A disgusting act by Randy Moss|!rare", "The Immaculate Redemption|!rare", "The Orlovsky|!rare", "The Immaculate Interception|!rare",
      "The Tampa Toe Tap|Tampa Toe Tap|!rare", "4th and 2|Fourth and 2|!rare", "Ambush|!rare", "The Pick at the Stick|!rare", "4th and 8|Fourth and 8|!rare",
      "The Tip|!rare", "Colts Catastrophe|!rare", "The Immaculate Extension|!rare", "Jet Chip Wasp|!rare", "Lunatic Lateral|!rare",
      "The Fumble in the Jungle|!rare", "Corn Dog|!rare", "Hell Mary|!rare", "Wide Right II|!rare", "Hail Maryland|!rare", "The Dagger|!rare",
      "Zachwards Pass|!rare", "Trio in Rio|!rare"],
    decoys: ["The Hand of God|Football. The other one.", "Miracle on Ice|Ice hockey.", "The Shot|Basketball.", "Deflategate|A scandal, not a game or play on our list.", "Spygate"]
  },
  {
    id: 'nfl-colleges', sport: 'nfl', kind: 'teams', difficulty: 2,
    title: "Big Ten and SEC schools", hint: "College football's two biggest conferences, 2026 members",
    source: "Wikipedia: Big Ten Conference and Southeastern Conference (member tables, read 17 Dec 2026)", checked: C,
    answers: ["Alabama|Crimson Tide|!big", "Ohio State|Buckeyes|!big", "Michigan|Wolverines|!big", "Georgia|!big", "Texas|Longhorns", "LSU|Louisiana State",
      "Florida|Gators", "Tennessee|Volunteers|Vols", "Auburn", "Oklahoma|Sooners", "Texas A&M|Aggies|Texas A and M", "Ole Miss|Mississippi|Rebels",
      "Mississippi State", "Arkansas|Razorbacks", "Missouri|Mizzou", "Kentucky", "South Carolina|Gamecocks", "Vanderbilt|Commodores|Vandy",
      "Penn State|Nittany Lions", "Oregon|Ducks", "USC|Southern California|Trojans", "UCLA|Bruins", "Washington|Huskies", "Wisconsin|Badgers",
      "Iowa|Hawkeyes", "Nebraska|Cornhuskers|Huskers", "Michigan State|Spartans", "Minnesota|Golden Gophers|Gophers", "Illinois|Fighting Illini|Illini",
      "Indiana|Hoosiers", "Purdue|Boilermakers", "Northwestern", "Maryland|Terrapins|Terps", "Rutgers|Scarlet Knights"],
    decoys: ["Notre Dame|In neither.", "Clemson|In neither.", "Florida State|In neither.", "Miami|In neither.", "Colorado|In neither."]
  },
  {
    id: 'nfl-no-sb', sport: 'nfl', kind: 'teams', difficulty: 2,
    title: "NFL teams that have never won the Super Bowl", hint: "As of Super Bowl LX. Nickname or city",
    source: "Wikipedia: List of Super Bowl champions (appearances by franchise, read 17 Dec 2026)", checked: C,
    answers: ["Buffalo Bills|Bills|Buffalo|!big", "Minnesota Vikings|Vikings|Minnesota|!big", "Detroit Lions|Lions|Detroit", "Cleveland Browns|Browns|Cleveland",
      "Cincinnati Bengals|Bengals|Cincinnati", "Atlanta Falcons|Falcons|Atlanta", "Carolina Panthers|Panthers|Carolina", "Los Angeles Chargers|Chargers|San Diego Chargers",
      "Arizona Cardinals|Cardinals|Arizona", "Tennessee Titans|Titans|Tennessee|Houston Oilers", "Houston Texans|Texans", "Jacksonville Jaguars|Jaguars|Jags|Jacksonville"],
    decoys: ["New York Jets|Won one.", "New Orleans Saints|Won one.", "Seattle Seahawks|Won two.", "Philadelphia Eagles|Won two.", "Chicago Bears|Won one."]
  }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LIST;
  else root.AT_DATA.CATEGORIES.push(...LIST);
})(typeof window !== 'undefined' ? window : globalThis);
