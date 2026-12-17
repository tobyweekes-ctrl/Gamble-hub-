/* Added Time: NBA, second batch (added 17 December 2026). Same format as categories.js.
   Every list was read in full from the source page named on it, on 17 Dec 2026, and taken whole from that page's table or
   list (nothing added from memory). Nicknames and other spellings are accepted as aliases only.
   "Big" and "rare" flags are judgement, not sourced. */
(function (root) {
  const C = '2026-12-17';
  const LIST = [
  {
    id: 'nba-dpoy', sport: 'nba', kind: 'winners', difficulty: 2, people: true,
    title: "NBA Defensive Players of the Year", hint: "Since 1982-83",
    source: "Wikipedia: NBA Defensive Player of the Year (winners table, read 17 Dec 2026; 2025-26: Victor Wembanyama)", checked: C,
    answers: ["Dikembe Mutombo|Mutombo|!big", "Ben Wallace|Big Ben|!big", "Dwight Howard|Superman|!big", "Rudy Gobert|Stifle Tower|!big", "Hakeem Olajuwon|The Dream",
      "Dennis Rodman|The Worm", "David Robinson|The Admiral", "Michael Jordan|MJ", "Kawhi Leonard|The Claw", "Giannis Antetokounmpo|Greek Freak", "Draymond Green",
      "Kevin Garnett|KG", "Gary Payton|The Glove", "Alonzo Mourning|Zo", "Victor Wembanyama|Wemby", "Jaren Jackson Jr.|Jaren Jackson|JJJ", "Evan Mobley",
      "Marcus Smart", "Joakim Noah", "Marc Gasol", "Tyson Chandler", "Marcus Camby", "Ron Artest|Metta World Peace|Metta Sandiford-Artest",
      "Sidney Moncrief", "Mark Eaton", "Alvin Robertson", "Michael Cooper|!rare"],
    decoys: ["Bill Russell|The award started in 1983.", "Shaquille O'Neal|Never won it.", "Scottie Pippen|Never won it.", "Anthony Davis|Never won it.", "Tim Duncan|Never won it."]
  },
  {
    id: 'nba-6moy', sport: 'nba', kind: 'winners', difficulty: 3, people: true,
    title: "NBA Sixth Men of the Year", hint: "Best player off the bench, since 1982-83",
    source: "Wikipedia: NBA Sixth Man of the Year (winners table, read 17 Dec 2026; 2025-26: Keldon Johnson)", checked: C,
    answers: ["Manu Ginobili|Manu|!big", "James Harden|The Beard|!big", "Lou Williams|Sweet Lou|!big", "Jamal Crawford|!big", "Kevin McHale", "Bill Walton",
      "Toni Kukoc", "Detlef Schrempf", "Lamar Odom", "Jason Terry|JET", "Ben Gordon", "Eric Gordon", "Tyler Herro", "Jordan Clarkson", "Montrezl Harrell",
      "J. R. Smith|JR Smith", "Malcolm Brogdon", "Naz Reid", "Payton Pritchard", "Keldon Johnson", "Leandro Barbosa", "Mike Miller", "Antawn Jamison",
      "Dell Curry", "John Starks", "Danny Manning", "Anthony Mason", "Clifford Robinson|Cliff Robinson", "Ricky Pierce", "Eddie Johnson", "Bobby Jones",
      "Roy Tarpley|!rare", "Darrell Armstrong|!rare", "Rodney Rogers|!rare", "Aaron McKie|!rare", "Corliss Williamson|!rare", "Bobby Jackson|!rare"],
    decoys: ["Andre Iguodala|Never won it.", "Vinnie Johnson|Never won it.", "Robert Horry|Never won it.", "Michael Cooper|Never won it.", "Steve Kerr"]
  },
  {
    id: 'nba-mip', sport: 'nba', kind: 'winners', difficulty: 3, people: true,
    title: "NBA Most Improved Players", hint: "Since 1985-86",
    source: "Wikipedia: NBA Most Improved Player (winners table, read 17 Dec 2026; 2025-26: Nickeil Alexander-Walker)", checked: C,
    answers: ["Tracy McGrady|T-Mac|!big", "Giannis Antetokounmpo|Greek Freak|!big", "Jimmy Butler|Jimmy Buckets|!big", "Paul George|PG13|!big", "Ja Morant",
      "Kevin Love", "Pascal Siakam", "Julius Randle", "Brandon Ingram", "Tyrese Maxey", "Lauri Markkanen", "Victor Oladipo", "CJ McCollum", "Goran Dragic",
      "Jermaine O'Neal", "Gilbert Arenas|Agent Zero", "Zach Randolph|Z-Bo", "Monta Ellis", "Hedo Turkoglu", "Danny Granger", "Boris Diaw", "Jalen Rose",
      "Kevin Johnson|KJ", "Gheorghe Muresan", "Dyson Daniels", "Nickeil Alexander-Walker", "Ryan Anderson", "Aaron Brooks", "Bobby Simmons",
      "Alvin Robertson", "Dale Ellis", "Kevin Duckworth", "Rony Seikaly", "Scott Skiles", "Pervis Ellison", "Chris Jackson|Mahmoud Abdul-Rauf",
      "Don MacLean|!rare", "Dana Barros|!rare", "Isaac Austin|!rare", "Alan Henderson|!rare", "Darrell Armstrong|!rare"],
    decoys: ["Steve Nash|Never won it.", "Stephen Curry|Never won it.", "Jaylen Brown|Never won it.", "Shai Gilgeous-Alexander|Never won it.", "Kemba Walker"]
  },
  {
    id: 'nba-coy', sport: 'nba', kind: 'winners', difficulty: 3, people: true,
    title: "NBA Coaches of the Year", hint: "Since 1962-63",
    source: "Wikipedia: NBA Coach of the Year Award (winners table, read 17 Dec 2026; 2025-26: Joe Mazzulla)", checked: C,
    answers: ["Phil Jackson|Zen Master|!big", "Gregg Popovich|Pop|!big", "Pat Riley|!big", "Larry Bird|!big", "Steve Kerr|!big", "Red Auerbach", "Don Nelson|Nellie",
      "Tom Thibodeau|Thibs", "Doc Rivers", "Rick Carlisle", "Mike D'Antoni", "Larry Brown", "Mike Budenholzer|Bud", "Lenny Wilkens", "Hubie Brown",
      "George Karl", "Mike Brown", "Scott Brooks", "Nick Nurse", "Monty Williams", "Joe Mazzulla", "Kenny Atkinson", "Mark Daigneault", "Dwane Casey",
      "Avery Johnson", "Byron Scott", "Sam Mitchell", "Mike Dunleavy", "Del Harris", "Don Chaney", "Doug Moe", "Mike Schuler", "Mike Fratello",
      "Frank Layden", "Jack McKinney", "Cotton Fitzsimmons", "Bill Fitch", "Dick Motta", "Red Holzman", "Bill Sharman", "Tom Heinsohn", "Gene Shue",
      "Richie Guerin|!rare", "Johnny Kerr|!rare", "Dolph Schayes|!rare", "Alex Hannum|!rare", "Harry Gallatin|!rare", "Ray Scott|!rare",
      "Phil Johnson|!rare", "Tom Nissalke|!rare"],
    decoys: ["Erik Spoelstra|Never won it.", "Tyronn Lue|Never won it.", "Chuck Daly|Never won it.", "Jerry Sloan|Never won it.", "Billy Donovan|Never won it."]
  },
  {
    id: 'nba-assists', sport: 'nba', kind: 'people', difficulty: 2, people: true,
    title: "NBA's top 25 career assists", hint: "Regular season",
    source: "Wikipedia: List of NBA career assists leaders (table, read 17 Dec 2026)", checked: C,
    answers: ["John Stockton|!big", "Chris Paul|CP3|!big", "LeBron James|King James|!big", "Magic Johnson|Magic|!big", "Steve Nash|!big", "Jason Kidd", "Russell Westbrook|Russ",
      "Mark Jackson", "Oscar Robertson|The Big O", "Isiah Thomas|Zeke", "James Harden|The Beard", "Gary Payton|The Glove", "Andre Miller", "Rod Strickland",
      "Rajon Rondo", "Maurice Cheeks|Mo Cheeks", "Lenny Wilkens", "Terry Porter", "Kyle Lowry", "Tim Hardaway", "Tony Parker", "Bob Cousy|Cooz",
      "Jrue Holiday", "Deron Williams", "Guy Rodgers|!rare"],
    decoys: ["Stephen Curry|Just outside, 27th.", "Mike Conley|Just outside, 26th.", "Muggsy Bogues|28th.", "Michael Jordan", "Kobe Bryant"]
  },
  {
    id: 'nba-boards', sport: 'nba', kind: 'people', difficulty: 2, people: true,
    title: "NBA's top 25 career rebounders", hint: "Regular season",
    source: "Wikipedia: List of NBA career rebounding leaders (table, read 17 Dec 2026)", checked: C,
    answers: ["Wilt Chamberlain|Wilt|!big", "Bill Russell|!big", "Kareem Abdul-Jabbar|Kareem|!big", "Tim Duncan|!big", "Dennis Rodman|The Worm|!big", "Shaquille O'Neal|Shaq",
      "Karl Malone|The Mailman", "Moses Malone", "Elvin Hayes|The Big E", "Robert Parish|The Chief", "Kevin Garnett|KG", "Dwight Howard", "Hakeem Olajuwon|The Dream",
      "Charles Barkley|Sir Charles", "Dikembe Mutombo", "LeBron James", "Nate Thurmond", "Walt Bellamy", "Wes Unseld", "Buck Williams", "Jerry Lucas", "Bob Pettit",
      "Paul Silas", "Charles Oakley", "Kevin Willis|!rare"],
    decoys: ["Patrick Ewing|Just outside, 27th.", "Andre Drummond|Just outside, 26th.", "Dirk Nowitzki|28th.", "Nikola Jokic", "Ben Wallace"]
  },
  {
    id: 'nba-mascots', sport: 'nba', kind: 'teams', difficulty: 3,
    title: "NBA mascots", hint: "Name the mascot, not the team",
    source: "Wikipedia: List of NBA mascots (current mascots table, read 17 Dec 2026)", checked: C,
    answers: ["Benny the Bull|Benny|!big", "Rocky the Mountain Lion|Rocky|!big", "Hugo the Hornet|Hugo", "Harry the Hawk", "Lucky the Leprechaun|Lucky", "Moondog",
      "Champ", "Mavs Man", "Hooper", "Clutch the Bear|Clutch", "Boomer", "Chuck the Condor|Chuck", "Grizz", "Burnie", "Bango", "Crunch the Wolf|Crunch",
      "Pierre the Pelican|Pierre", "Rumble the Bison|Rumble", "Stuff the Magic Dragon|Stuff", "Franklin the Dog|Franklin", "The Gorilla|Go the Gorilla",
      "Blaze the Trail Cat|Blaze", "Slamson the Lion|Slamson", "The Coyote", "The Raptor", "Jazz Bear", "G-Wiz", "Sir CC|!rare", "Douglas Fur|!rare", "G-Man|!rare",
      "Super Hugo|!rare"],
    decoys: ["Squatch|A retired mascot.", "Sly the Silver Fox|A retired mascot.", "Phil the Phoenix", "Big Red", "Tommy the Turtle"]
  },
  {
    id: 'nba-defunct', sport: 'nba', kind: 'teams', difficulty: 3,
    title: "NBA teams that folded", hint: "Defunct, not moved",
    source: "Wikipedia: List of defunct NBA teams (table, read 17 Dec 2026). The two BAA teams listed only by city are left out", checked: C,
    answers: ["Baltimore Bullets|!big", "Washington Capitols", "Chicago Stags", "Providence Steamrollers|Providence Steam Roller", "St. Louis Bombers|St Louis Bombers",
      "Sheboygan Red Skins|Sheboygan Redskins", "Anderson Packers", "Waterloo Hawks", "Indianapolis Olympians", "Indianapolis Jets", "Toronto Huskies",
      "Pittsburgh Ironmen", "Cleveland Rebels", "Detroit Falcons", "Denver Nuggets|!rare"],
    decoys: ["Seattle SuperSonics|Moved, didn't fold.", "Vancouver Grizzlies|Moved, didn't fold.", "Kansas City Kings|Moved, didn't fold.", "New Jersey Nets|Moved, didn't fold.", "Buffalo Braves|Moved, didn't fold."]
  },
  {
    id: 'nba-75', sport: 'nba', kind: 'people', difficulty: 1, people: true,
    title: "The NBA 75th Anniversary Team", hint: "Players picked in 2021",
    source: "Wikipedia: NBA 75th Anniversary Team (players table, read 17 Dec 2026)", checked: C,
    answers: ["Michael Jordan|MJ|!big", "LeBron James|King James|!big", "Kobe Bryant|!big", "Shaquille O'Neal|Shaq|!big", "Stephen Curry|Steph Curry|!big", "Magic Johnson|Magic|!big",
      "Larry Bird", "Kareem Abdul-Jabbar|Kareem", "Kevin Durant|KD", "Tim Duncan", "Wilt Chamberlain|Wilt", "Bill Russell", "Hakeem Olajuwon|The Dream",
      "Giannis Antetokounmpo|Greek Freak", "Dirk Nowitzki", "Allen Iverson|AI|The Answer", "Dwyane Wade|D-Wade", "Kevin Garnett|KG", "Charles Barkley|Sir Charles",
      "Karl Malone|The Mailman", "Scottie Pippen", "Dennis Rodman|The Worm", "Steve Nash", "Jason Kidd", "Chris Paul|CP3", "Kawhi Leonard", "Anthony Davis|AD",
      "James Harden|The Beard", "Russell Westbrook|Russ", "Damian Lillard|Dame", "Carmelo Anthony|Melo", "Paul Pierce|The Truth", "Ray Allen", "Reggie Miller",
      "Patrick Ewing", "David Robinson|The Admiral", "Gary Payton|The Glove", "John Stockton", "Isiah Thomas|Zeke", "Clyde Drexler|Clyde the Glide",
      "Dominique Wilkins|Nique", "Julius Erving|Dr. J|Dr J", "George Gervin|Iceman", "Moses Malone", "Kevin McHale", "Robert Parish|The Chief",
      "James Worthy|Big Game James", "Jerry West|The Logo", "Oscar Robertson|The Big O", "Elgin Baylor", "Bob Cousy|Cooz", "John Havlicek|Hondo",
      "Pete Maravich|Pistol Pete", "Walt Frazier|Clyde", "Willis Reed", "Earl Monroe|The Pearl", "Bill Walton", "Wes Unseld", "Elvin Hayes|The Big E",
      "Rick Barry", "Bob McAdoo", "Dave Cowens", "Nate Archibald|Tiny Archibald", "Dave Bing", "Dave DeBusschere", "Billy Cunningham", "Hal Greer",
      "Sam Jones", "Jerry Lucas", "Bob Pettit", "Nate Thurmond", "Lenny Wilkens", "George Mikan", "Paul Arizin|!rare", "Dolph Schayes|!rare", "Bill Sharman|!rare"],
    decoys: ["Pau Gasol|Not picked.", "Tony Parker|Not picked.", "Vince Carter|Not picked.", "Tracy McGrady|Not picked.", "Dwight Howard|Not picked."]
  },
  {
    id: 'nba-72-10', sport: 'nba', kind: 'people', difficulty: 2, people: true,
    title: "The 72-10 Bulls", hint: "The 1995-96 Chicago Bulls roster",
    source: "Wikipedia: 1995–96 Chicago Bulls season (roster, read 17 Dec 2026)", checked: C,
    answers: ["Michael Jordan|MJ|!big", "Scottie Pippen|!big", "Dennis Rodman|The Worm|!big", "Steve Kerr", "Toni Kukoc", "Ron Harper", "Luc Longley", "Bill Wennington",
      "Randy Brown", "Jud Buechler", "Jason Caffey", "James Edwards", "Jack Haley|!rare", "John Salley", "Dickey Simpkins|!rare"],
    decoys: ["Horace Grant|Not on the 1995-96 roster.", "B. J. Armstrong|Not on the 1995-96 roster.", "John Paxson|Not on the 1995-96 roster.", "Phil Jackson|The coach, not on the roster.", "Bill Cartwright"]
  },
  {
    id: 'nba-terms-2', sport: 'nba', kind: 'slang', difficulty: 2,
    title: "Basketball terms, H to Z", hint: "Only words starting H to Z",
    source: "Wikipedia: Glossary of basketball terms (H to Z, selection, read 17 Dec 2026)", checked: C,
    answers: ["Triple-double|triple double|!big", "Travel|travelling|traveling|walk|!big", "Rebound|!big", "Three-pointer|three pointer|trey|!big", "Layup|lay-up|!big",
      "Pick and roll|pick-and-roll", "Shot clock", "Jump shot|jumper", "Jump ball", "Hook shot|hook", "Hang time", "Half-court|halftime", "Isolation|iso",
      "Key", "Lane", "Logo three", "Low post", "High post", "Man-to-man|man to man", "Mid-range|midrange", "Motion offense", "Offensive foul",
      "One-and-done", "Outlet pass", "Overtime|OT", "Paint", "Palming", "Pivot", "Point guard", "Power forward", "Post up", "Pump fake",
      "Putback", "Quadruple-double", "Rim", "Rejected|rejection", "Run and gun", "Screen", "Shooting guard", "Sixth man", "Small forward", "Splash",
      "Steal", "Step back|stepback", "Stretch four", "Swingman", "Swat", "Swish", "Technical foul|technical|tech", "Three-point play", "Triangle offense|triangle",
      "Turnover", "Tweener", "Zone defense|zone", "Wing", "Heating up", "Intentional foul", "Kickout", "Hockey assist|!rare", "Toilet bowl|!rare",
      "Wedgie|!rare", "Ledgie|!rare", "Trillion|!rare"],
    decoys: ["Alley-oop|Starts with A.", "Dunk|Starts with D.", "Free throw|Starts with F.", "Buzzer beater|Starts with B.", "Crossover|Starts with C."]
  },
  {
    id: 'nba-wnba', sport: 'nba', kind: 'teams', difficulty: 2,
    title: "WNBA teams", hint: "The 15 in 2026",
    source: "Wikipedia: Women's National Basketball Association (current teams table, read 17 Dec 2026)", checked: C,
    answers: ["Las Vegas Aces|Aces|!big", "New York Liberty|Liberty|!big", "Indiana Fever|Fever|!big", "Chicago Sky|Sky", "Seattle Storm|Storm", "Minnesota Lynx|Lynx",
      "Phoenix Mercury|Mercury", "Los Angeles Sparks|LA Sparks|Sparks", "Atlanta Dream|Dream", "Washington Mystics|Mystics", "Dallas Wings|Wings",
      "Golden State Valkyries|Valkyries", "Toronto Tempo|Tempo", "Portland Fire|Fire",
      "Houston Comets|Comets"],
    decoys: ["Cleveland Sirens|Joining in 2028.", "Connecticut Sun", "San Antonio Stars", "Detroit Shock", "Sacramento Monarchs"]
  }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LIST;
  else root.AT_DATA.CATEGORIES.push(...LIST);
})(typeof window !== 'undefined' ? window : globalThis);
