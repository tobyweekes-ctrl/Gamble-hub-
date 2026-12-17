/* Added Time: more NBA (added 17 December 2026). Same format as categories.js.
   Every list was read from the source page named on it, on 17 Dec 2026, and taken whole from that page's table or list
   (nothing added from memory). Nicknames and other spellings are accepted as aliases only. */
(function (root) {
  const C = '2026-12-17';
  const LIST = [
  {
    id: 'nba-finals-mvp', sport: 'nba', kind: 'winners', difficulty: 2, people: true,
    title: "NBA Finals MVPs", hint: "Since 1969",
    source: "Wikipedia: NBA Finals Most Valuable Player (winners table, read 17 Dec 2026; 2026: Jalen Brunson)", checked: C,
    answers: ["Michael Jordan|MJ|!big", "LeBron James|King James|!big", "Magic Johnson|Magic|!big", "Kobe Bryant|!big", "Shaquille O'Neal|Shaq", "Tim Duncan",
      "Stephen Curry|Steph Curry", "Kevin Durant|KD", "Kawhi Leonard", "Larry Bird", "Kareem Abdul-Jabbar|Kareem|Lew Alcindor", "Hakeem Olajuwon|The Dream",
      "Giannis Antetokounmpo|Greek Freak", "Nikola Jokic|Joker", "Dirk Nowitzki", "Dwyane Wade|D-Wade", "Shai Gilgeous-Alexander|SGA", "Jaylen Brown",
      "Jalen Brunson", "Paul Pierce", "Tony Parker", "Chauncey Billups", "Andre Iguodala", "Isiah Thomas", "Joe Dumars", "James Worthy", "Moses Malone",
      "Wilt Chamberlain", "Jerry West", "Willis Reed", "Rick Barry", "Bill Walton", "John Havlicek|!rare", "Jo Jo White|!rare", "Wes Unseld|!rare",
      "Dennis Johnson|!rare", "Cedric Maxwell|!rare"],
    decoys: ["Scottie Pippen|Never Finals MVP.", "Kevin Garnett|Never Finals MVP.", "Bill Russell|The trophy's named after him; he never won it.", "Klay Thompson", "Draymond Green"]
  },
  {
    id: 'nba-roy', sport: 'nba', kind: 'winners', difficulty: 3, people: true,
    title: "NBA Rookies of the Year", hint: "Since 1952-53",
    source: "Wikipedia: NBA Rookie of the Year (winners table, read 17 Dec 2026; 2025-26: Cooper Flagg)", checked: C,
    answers: ["LeBron James|!big", "Michael Jordan|!big", "Victor Wembanyama|Wemby|!big", "Luka Doncic|!big", "Kareem Abdul-Jabbar|Lew Alcindor|Kareem", "Larry Bird",
      "Shaquille O'Neal|Shaq", "Tim Duncan", "Allen Iverson", "Kevin Durant", "Derrick Rose", "Kyrie Irving", "Damian Lillard", "Chris Paul|CP3",
      "Blake Griffin", "Ja Morant", "LaMelo Ball", "Paolo Banchero", "Karl-Anthony Towns|KAT", "Ben Simmons", "Andrew Wiggins", "Vince Carter",
      "Jason Kidd", "Grant Hill", "Chris Webber", "Pau Gasol", "Amare Stoudemire", "Cooper Flagg", "Stephon Castle", "Scottie Barnes",
      "Wilt Chamberlain", "Oscar Robertson", "Elgin Baylor", "Patrick Ewing", "David Robinson", "Willis Reed", "Rick Barry", "Wes Unseld",
      "Dave Cowens", "Bob McAdoo", "Bob Pettit", "Earl Monroe", "Dave Bing", "Jerry Lucas", "Brandon Roy", "Emeka Okafor", "Elton Brand",
      "Steve Francis", "Mike Miller", "Malcolm Brogdon", "Michael Carter-Williams", "Tyreke Evans", "Ralph Sampson", "Mitch Richmond",
      "Larry Johnson", "Derrick Coleman", "Damon Stoudamire", "Mark Jackson", "Chuck Person|!rare", "Buck Williams|!rare", "Terry Cummings|!rare",
      "Darrell Griffith|!rare", "Phil Ford|!rare", "Walter Davis|!rare", "Adrian Dantley|!rare", "Alvan Adams|!rare", "Jamaal Wilkes|!rare",
      "Ernie DiGregorio|!rare", "Sidney Wicks|!rare", "Geoff Petrie|!rare", "Terry Dischinger|!rare", "Walt Bellamy|!rare", "Woody Sauldsberry|!rare",
      "Tom Heinsohn|!rare", "Maurice Stokes|!rare", "Ray Felix|!rare", "Don Meineke|!rare"],
    decoys: ["Kobe Bryant|Never won it.", "Stephen Curry|Never won it.", "Dwyane Wade|Never won it.", "Magic Johnson|Never won it.", "Zion Williamson|Never won it."]
  },
  {
    id: 'nba-asg-mvp', sport: 'nba', kind: 'winners', difficulty: 3, people: true,
    title: "NBA All-Star Game MVPs", hint: "Since 1951",
    source: "Wikipedia: NBA All-Star Game Most Valuable Player (winners table, read 17 Dec 2026)", checked: C,
    answers: ["Kobe Bryant|!big", "LeBron James|!big", "Michael Jordan|!big", "Stephen Curry|Steph Curry", "Kevin Durant|KD", "Shaquille O'Neal|Shaq", "Tim Duncan",
      "Allen Iverson", "Magic Johnson", "Larry Bird", "Kevin Garnett", "Dwyane Wade", "Chris Paul|CP3", "Kyrie Irving", "Russell Westbrook",
      "Anthony Davis", "Kawhi Leonard", "Giannis Antetokounmpo|Greek Freak", "Jayson Tatum", "Damian Lillard|Dame", "Anthony Edwards|Ant",
      "Karl Malone", "John Stockton", "Scottie Pippen", "Charles Barkley", "Isiah Thomas", "Julius Erving|Dr J", "Wilt Chamberlain",
      "Bill Russell", "Oscar Robertson", "Jerry West", "Elgin Baylor", "Bob Cousy", "Bob Pettit", "George Mikan", "Rick Barry", "Willis Reed",
      "Walt Frazier", "George Gervin", "David Thompson", "Ralph Sampson", "Glen Rice", "Mitch Richmond", "Dave Cowens", "Dave Bing",
      "Lenny Wilkens", "Nate Archibald|Tiny Archibald", "Tom Chambers|!rare", "Bob Lanier|!rare", "Randy Smith|!rare", "Hal Greer|!rare",
      "Adrian Smith|!rare", "Jerry Lucas|!rare", "Bill Sharman|!rare", "Paul Arizin|!rare", "Ed Macauley|!rare"],
    decoys: ["Nikola Jokic|Never All-Star MVP.", "Dirk Nowitzki|Never All-Star MVP.", "Hakeem Olajuwon|Never All-Star MVP.", "James Harden", "Paul George"]
  },
  {
    id: 'nba-3pt', sport: 'nba', kind: 'winners', difficulty: 3, people: true,
    title: "Three-Point Contest winners", hint: "All-Star weekend, since 1986",
    source: "Wikipedia: Three-Point Contest (winners table, read 17 Dec 2026)", checked: C,
    answers: ["Stephen Curry|Steph Curry|!big", "Larry Bird|!big", "Klay Thompson", "Damian Lillard|Dame", "Ray Allen", "Dirk Nowitzki", "Kevin Love",
      "Kyrie Irving", "Devin Booker", "Paul Pierce", "Karl-Anthony Towns|KAT", "Tyler Herro", "Buddy Hield", "Craig Hodges", "Mark Price",
      "Glen Rice", "Steve Kerr", "Peja Stojakovic", "Jason Kapono|!rare", "Daequan Cook|!rare", "James Jones|!rare", "Marco Belinelli",
      "Eric Gordon", "Joe Harris|!rare", "Dale Ellis|!rare", "Tim Legler|!rare", "Jeff Hornacek", "Voshon Lenard|!rare", "Quentin Richardson|!rare"],
    decoys: ["Reggie Miller|Never won it.", "Kyle Korver|Never won it.", "Trae Young", "James Harden", "Michael Jordan"]
  },
  {
    id: 'nba-dream-team', sport: 'nba', kind: 'people', difficulty: 1, people: true,
    title: "The 1992 Dream Team", hint: "The twelve players, Barcelona Olympics",
    source: "Wikipedia: 1992 United States men's Olympic basketball team (roster, read 17 Dec 2026)", checked: C,
    answers: ["Michael Jordan|MJ|!big", "Magic Johnson|Magic|!big", "Larry Bird|!big", "Charles Barkley|Sir Charles", "Scottie Pippen", "Karl Malone|The Mailman",
      "John Stockton", "Patrick Ewing", "David Robinson|The Admiral", "Clyde Drexler|Clyde the Glide", "Chris Mullin", "Christian Laettner|!rare"],
    decoys: ["Isiah Thomas|Left out for Clyde Drexler.", "Shaquille O'Neal|Laettner got the college spot.", "Hakeem Olajuwon", "Dominique Wilkins", "Kobe Bryant"]
  },
  {
    id: 'nba-title-coaches', sport: 'nba', kind: 'people', difficulty: 3, people: true,
    title: "Coaches who've won the NBA title", hint: "Head coach, since 1947",
    source: "Wikipedia: List of NBA championship head coaches (read 17 Dec 2026; 2026: Mike Brown, Knicks)", checked: C,
    answers: ["Phil Jackson|Zen Master|!big", "Gregg Popovich|Pop|!big", "Red Auerbach|!big", "Pat Riley", "Steve Kerr", "Erik Spoelstra|Spo",
      "Chuck Daly", "Doc Rivers", "Rick Carlisle", "Tyronn Lue|Ty Lue", "Nick Nurse", "Mike Budenholzer|Coach Bud", "Michael Malone", "Joe Mazzulla",
      "Mark Daigneault", "Mike Brown", "Frank Vogel", "Larry Brown", "Rudy Tomjanovich|Rudy T", "Bill Russell", "K. C. Jones|KC Jones",
      "Tom Heinsohn", "Red Holzman", "Lenny Wilkens", "Bill Sharman", "Billy Cunningham", "Paul Westhead|!rare", "Jack Ramsay|Dr Jack|!rare",
      "Dick Motta|!rare", "Al Attles|!rare", "Bill Fitch|!rare", "Larry Costello|!rare", "Alex Hannum|!rare", "John Kundla|!rare",
      "George Senesky|!rare", "Al Cervi|!rare", "Edward Gottlieb|Eddie Gottlieb|!rare", "Les Harrison|!rare", "Buddy Jeannette|!rare"],
    decoys: ["Jerry Sloan|Never won it.", "Don Nelson|Never won it.", "George Karl|Never won it.", "Mike D'Antoni|Never won it.", "Jeff Van Gundy"]
  },
  {
    id: 'nba-celtics-hof', sport: 'nba', kind: 'people', difficulty: 3, people: true,
    title: "Celtics in the Hall of Fame", hint: "Inducted as players, any spell at Boston",
    source: "Wikipedia: Boston Celtics (Hall of Famers table, players: 38, read 17 Dec 2026)", checked: C,
    answers: ["Larry Bird|!big", "Bill Russell|!big", "Paul Pierce|!big", "Kevin Garnett|KG", "Ray Allen", "Kevin McHale", "Robert Parish|The Chief",
      "John Havlicek|Hondo", "Bob Cousy|Cooz", "Dave Cowens", "Shaquille O'Neal|Shaq", "Dennis Johnson|DJ", "Jo Jo White", "Tom Heinsohn",
      "Sam Jones", "K. C. Jones|KC Jones", "Bill Sharman", "Bill Walton", "Pete Maravich|Pistol Pete", "Dominique Wilkins", "Gary Payton|The Glove",
      "Chauncey Billups", "Nate Archibald|Tiny Archibald", "Bob McAdoo", "Dave Bing", "Ed Macauley", "Frank Ramsey", "Paul Westphal",
      "Charlie Scott|!rare", "Chuck Cooper|!rare", "Artis Gilmore|!rare", "Dino Radja|!rare", "Bailey Howell|!rare", "Clyde Lovellette|!rare",
      "Arnie Risen|!rare", "Andy Phillip|!rare", "Bob Houbregs|!rare", "Carl Braun|!rare"],
    decoys: ["Rajon Rondo|Not in yet.", "Antoine Walker", "Danny Ainge|Not in as a player.", "Red Auerbach|In as a coach.", "Isaiah Thomas"]
  },
  {
    id: 'nba-moved', sport: 'nba', kind: 'teams', difficulty: 3,
    title: "NBA teams that moved: the old names", hint: "Name the team as it was before it moved city",
    source: "Wikipedia: List of relocated NBA teams (relocations table, read 17 Dec 2026)", checked: C,
    answers: ["Seattle SuperSonics|SuperSonics|Sonics|!big", "Vancouver Grizzlies|!big", "New Jersey Nets", "Charlotte Hornets", "Minneapolis Lakers",
      "San Diego Clippers", "Buffalo Braves", "New Orleans Jazz", "Kansas City Kings", "Philadelphia Warriors", "Syracuse Nationals",
      "St. Louis Hawks|St Louis Hawks", "San Diego Rockets", "Baltimore Bullets", "Cincinnati Royals", "Rochester Royals", "Fort Wayne Pistons",
      "Milwaukee Hawks", "New York Nets", "Tri-Cities Blackhawks|!rare", "Chicago Zephyrs|!rare", "New Jersey Americans|!rare",
      "Kansas City-Omaha Kings|Kansas City Omaha Kings|!rare"],
    decoys: ["Washington Bullets|Renamed, not on the list of moves.", "Charlotte Bobcats|Renamed, not on the list of moves.", "New Orleans Hornets", "Seattle Storm|WNBA.", "Toronto Huskies"]
  },
  {
    id: 'nba-nicknames', sport: 'nba', kind: 'nicknames', difficulty: 2, people: true,
    title: "NBA players by nickname", hint: "Name the player or the nickname",
    source: "Wikipedia: List of nicknames in basketball (read 17 Dec 2026); a selection of its NBA entries", checked: C,
    answers: ["Michael Jordan|Air Jordan|His Airness|MJ|!big", "Kobe Bryant|Black Mamba|Vino|!big", "LeBron James|King James|The King|The Chosen One|LBJ|!big",
      "Shaquille O'Neal|Shaq|Diesel|The Big Aristotle|Shaq Daddy|!big", "Karl Malone|The Mailman", "Tim Duncan|The Big Fundamental",
      "Allen Iverson|The Answer|A.I.|AI|Bubba Chuck", "Giannis Antetokounmpo|Greek Freak|The Alphabet", "Nikola Jokic|Joker", "Magic Johnson|Magic",
      "Hakeem Olajuwon|The Dream", "David Robinson|The Admiral", "Dennis Rodman|The Worm", "Gary Payton|The Glove|GP",
      "Charles Barkley|Sir Charles|The Round Mound of Rebound|Chuck", "Julius Erving|Dr. J|Dr J", "Larry Bird|Larry Legend|The Hick from French Lick",
      "Kevin Garnett|The Big Ticket|Big Ticket|KG", "Paul Pierce|The Truth", "Kevin Durant|KD|Durantula|Slim Reaper", "Stephen Curry|Chef Curry|Baby-Faced Assassin",
      "Wilt Chamberlain|Wilt the Stilt|The Big Dipper", "Oscar Robertson|The Big O|Big O", "Pete Maravich|Pistol Pete", "Darryl Dawkins|Chocolate Thunder",
      "Earl Monroe|Earl the Pearl|Black Magic", "Walt Frazier|Clyde", "Jerry West|Mr. Clutch|Mr Clutch|The Logo", "Clyde Drexler|Clyde the Glide",
      "Anfernee Hardaway|Penny|Penny Hardaway", "Vince Carter|Vinsanity|Air Canada|Half Man Half Amazing", "Tracy McGrady|T-Mac|T Mac",
      "Luka Doncic|Luka Magic|The Don", "Moses Malone|Chairman of the Boards", "Chris Paul|CP3|The Point God", "James Harden|The Beard",
      "Kawhi Leonard|The Claw", "Anthony Davis|The Brow|Brow|AD", "George Gervin|The Iceman|Iceman", "Dominique Wilkins|The Human Highlight Film",
      "Glen Davis|Big Baby|!rare", "Robert Parish|The Chief", "John Havlicek|Hondo", "Joel Embiid|The Process", "Russell Westbrook|Brodie",
      "Kyrie Irving|Uncle Drew", "Victor Wembanyama|Wemby|Alien", "Jimmy Butler|Jimmy Buckets", "Yao Ming|Ming Dynasty|The Great Wall of China|Great Wall",
      "Dwight Howard|Superman", "Damian Lillard|Dame Time|Dame Dolla", "Jalen Brunson|Captain Clutch", "Anthony Edwards|Ant-Man|Ant", "Bob Cousy|Cooz|!rare",
      "Ray Allen|Jesus Shuttlesworth|Sugar Ray", "Manu Ginobili|The Magician|Manudona|!rare", "Nate Robinson|KryptoNate|!rare", "Toni Kukoc|The Croatian Sensation|!rare"],
    decoys: ["The Splash Brothers|That's two people.", "The Bad Boys|That's a team.", "The Mailwoman", "Melo|Not on our list.", "The Beast"]
  },
  {
    id: 'nba-60', sport: 'nba', kind: 'people', difficulty: 3, people: true,
    title: "NBA players who've scored 60 in a game", hint: "Regular season, as of 17 Dec 2026",
    source: "Wikipedia: List of NBA single-game scoring leaders (60-point games table, 40 players, read 17 Dec 2026)", checked: C,
    answers: ["Wilt Chamberlain|!big", "Kobe Bryant|!big", "Michael Jordan|!big", "LeBron James", "Luka Doncic", "Damian Lillard|Dame", "James Harden",
      "Devin Booker", "Joel Embiid", "Stephen Curry|Steph Curry", "Klay Thompson", "Karl-Anthony Towns|KAT", "Donovan Mitchell", "Giannis Antetokounmpo",
      "Nikola Jokic", "Jalen Brunson", "Jayson Tatum", "Kyrie Irving", "Bam Adebayo", "De'Aaron Fox|Deaaron Fox", "Bradley Beal", "Kemba Walker",
      "Carmelo Anthony|Melo", "Tracy McGrady|T-Mac", "Allen Iverson", "Gilbert Arenas|Agent Zero", "Shaquille O'Neal|Shaq", "Karl Malone",
      "Larry Bird", "David Robinson", "Elgin Baylor", "Jerry West", "Rick Barry", "Pete Maravich|Pistol Pete", "George Gervin", "David Thompson",
      "Bernard King|!rare", "Tom Chambers|!rare", "George Mikan|!rare", "Joe Fulks|!rare"],
    decoys: ["Kevin Durant|Never 60.", "Dirk Nowitzki|Never 60.", "Anthony Davis|Never 60.", "Russell Westbrook", "Dwyane Wade"]
  }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LIST;
  else root.AT_DATA.CATEGORIES.push(...LIST);
})(typeof window !== 'undefined' ? window : globalThis);
