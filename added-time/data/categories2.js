/* Added Time: more categories (added 17 December 2026). Same format as categories.js.
   Sources were read on 17 Dec 2026. Where a long page was read partly from a summary, the source line says so;
   README.md lists what could not be verified. */
(function (root) {
  const C = '2026-12-17';
  const LIST = [
  /* ---------------- UFC ---------------- */
  {
    id: 'ufc-hw', sport: 'ufc', kind: 'winners', difficulty: 2, people: true,
    title: "UFC heavyweight champions", hint: "Interim counts",
    source: "Wikipedia: List of UFC champions (after Cormier from the page summary)", checked: C,
    answers: ["Jon Jones|Bones|!big", "Brock Lesnar|!big", "Francis Ngannou|The Predator|!big", "Stipe Miocic", "Daniel Cormier|DC", "Cain Velasquez",
      "Junior dos Santos|Cigano", "Fabricio Werdum", "Randy Couture|The Natural", "Tim Sylvia", "Frank Mir", "Andrei Arlovski|Pit Bull", "Tom Aspinall",
      "Ciryl Gane", "Shane Carwin", "Antonio Rodrigo Nogueira|Minotauro|Big Nog", "Josh Barnett|!rare", "Ricco Rodriguez|!rare", "Kevin Randleman|!rare",
      "Bas Rutten|!rare", "Maurice Smith|!rare", "Mark Coleman|!rare"],
    decoys: ["Alistair Overeem|Never held it.", "Derrick Lewis|Lost his title shot.", "Mark Hunt|Never champion.", "Fedor Emelianenko|Never fought in the UFC.", "Roy Nelson|Never champion."]
  },
  {
    id: 'ufc-lw', sport: 'ufc', kind: 'winners', difficulty: 2, people: true,
    title: "UFC lightweight champions", hint: "Interim counts",
    source: "Wikipedia: List of UFC champions (from the page summary; current champion checked)", checked: C,
    answers: ["Conor McGregor|Notorious|!big", "Khabib Nurmagomedov|Khabib|The Eagle|!big", "Islam Makhachev", "Charles Oliveira|Do Bronx", "Dustin Poirier|Diamond",
      "Justin Gaethje", "Tony Ferguson|El Cucuy", "Ilia Topuria|El Matador", "B.J. Penn|BJ Penn|The Prodigy", "Frankie Edgar|The Answer", "Benson Henderson|Smooth",
      "Anthony Pettis|Showtime", "Rafael dos Anjos|RDA", "Eddie Alvarez", "Sean Sherk|!rare", "Jens Pulver|!rare"],
    decoys: ["Nate Diaz|Never champion.", "Donald Cerrone|Cowboy never won it.", "Michael Chandler|Bellator, not UFC.", "Gray Maynard|Drew with Edgar.", "Arman Tsarukyan|Not yet."]
  },
  {
    id: 'ufc-ww', sport: 'ufc', kind: 'winners', difficulty: 2, people: true,
    title: "UFC welterweight champions", hint: "Interim counts",
    source: "Wikipedia: List of UFC champions (from the page summary; current champion checked)", checked: C,
    answers: ["Georges St-Pierre|GSP|!big", "Kamaru Usman|Nigerian Nightmare|!big", "Leon Edwards|Rocky", "Matt Hughes", "Robbie Lawler|Ruthless",
      "Tyron Woodley|The Chosen One", "Johny Hendricks|Bigg Rigg", "Belal Muhammad|Remember the Name", "Jack Della Maddalena|JDM", "Islam Makhachev",
      "Colby Covington|Chaos", "Matt Serra|The Terror", "Carlos Condit|Natural Born Killer", "B.J. Penn|BJ Penn", "Carlos Newton|!rare", "Pat Miletich|!rare"],
    decoys: ["Nick Diaz|Strikeforce, not UFC.", "Stephen Thompson|Wonderboy lost both shots.", "Jorge Masvidal|Never champion.", "Nate Diaz|No.", "Gilbert Burns|Lost to Usman."]
  },
  {
    id: 'ufc-women', sport: 'ufc', kind: 'winners', difficulty: 2, people: true,
    title: "UFC women's champions", hint: "Any division",
    source: "Wikipedia: List of UFC champions (women's tables)", checked: C,
    answers: ["Ronda Rousey|Rowdy|!big", "Amanda Nunes|The Lioness|!big", "Valentina Shevchenko|Bullet", "Holly Holm|Preacher's Daughter", "Miesha Tate|Cupcake",
      "Zhang Weili", "Rose Namajunas|Thug Rose", "Joanna Jedrzejczyk|Joanna Champion", "Alexa Grasso", "Julianna Pena|Venezuelan Vixen", "Cris Cyborg|Cyborg",
      "Kayla Harrison", "Raquel Pennington|Rocky", "Jessica Andrade|Bate Estaca", "Carla Esparza|Cookie Monster", "Germaine de Randamie|Iron Lady",
      "Natalia Silva", "Mackenzie Dern", "Nicco Montano|!rare"],
    decoys: ["Paige VanZant|Never champion.", "Gina Carano|Never in the UFC.", "Cat Zingano|Lost her shot.", "Molly McCann|Never champion.", "Ronda Rousey's sister|No."]
  },
  {
    id: 'ufc-two-div', sport: 'ufc', kind: 'winners', difficulty: 3, short: true, people: true,
    title: "UFC champions in two divisions", hint: "Sudden death: only eleven",
    source: "Wikipedia: List of UFC champions (multi-division champions, from the page summary)", checked: C,
    answers: ["Conor McGregor|Notorious|!big", "Jon Jones|Bones|!big", "Georges St-Pierre|GSP", "Amanda Nunes", "Daniel Cormier|DC", "Henry Cejudo|Triple C",
      "Randy Couture", "B.J. Penn|BJ Penn", "Alex Pereira|Poatan", "Ilia Topuria", "Islam Makhachev|!rare"],
    decoys: ["Israel Adesanya|Lost at light heavyweight.", "Alexander Volkanovski|Lost to Makhachev.", "Khabib Nurmagomedov|One division.", "Demetrious Johnson|One UFC division."]
  },
  {
    id: 'mma-endings', sport: 'ufc', kind: 'rules', difficulty: 2,
    title: "Ways an MMA fight can end", hint: "Results under the Unified Rules",
    source: "Wikipedia: Mixed martial arts rules (Unified Rules section)", checked: C,
    answers: ["Knockout|KO|!big", "Technical knockout|TKO|referee stoppage|doctor stoppage|!big", "Submission|tap out|tapout|!big", "Unanimous decision",
      "Split decision", "Majority decision", "Technical decision", "Unanimous draw", "Majority draw", "Split draw", "Technical draw|!rare",
      "Disqualification|DQ", "No contest|NC"],
    decoys: ["Points|There are no points, only judges.", "Forfeit|Not under the Unified Rules.", "Golden point|Wrong sport.", "Penalty shootout|No."]
  },
  {
    id: 'mma-fouls', sport: 'ufc', kind: 'rules', difficulty: 2,
    title: "Fouls in MMA", hint: "The Unified Rules list",
    source: "Wikipedia: Mixed martial arts rules (fouls listed by the Association of Boxing Commissions)", checked: C,
    answers: ["Head-butting|headbutt|headbutting|!big", "Eye gouging|eye gouge|!big", "Groin attacks|groin strike|low blow|!big", "Biting|bite", "Spitting",
      "Hair pulling", "Fish-hooking|fishhook|fish hook", "Small joint manipulation|finger lock|finger manipulation", "Strikes to the back of the head|rabbit punch",
      "Strikes to the spine", "Throat strikes|grabbing the trachea|throat grab", "Clawing|pinching|twisting the flesh", "Soccer kick|kicking a grounded opponent|kicking the head of a grounded opponent",
      "Kneeing a grounded opponent|knee to the head of a grounded opponent", "Stomping|stomp", "Spiking|piledriver", "Grabbing the fence|fence grab|holding the fence",
      "Holding shorts|holding gloves|grabbing shorts", "Eye poke|fingers in the eyes|outstretched fingers", "Timidity|faking injury|dropping the mouthpiece",
      "Throwing an opponent out of the cage|out of the ring", "Attacking after the bell", "Attacking during a break", "Swearing|abusive language",
      "Interference by the corner|cornerman interference|!rare", "Ignoring the referee|disregarding the referee|!rare", "Attacking an opponent in the referee's care|!rare"],
    decoys: ["Elbows|Legal, mostly.", "Leg kicks|Legal.", "Slamming|Legal, unless it's a spike.", "Trash talk|Sadly legal."]
  },
  {
    id: 'grappling-positions', sport: 'ufc', kind: 'moves', difficulty: 2,
    title: "Grappling positions", hint: "Mount, guards and the rest",
    source: "Wikipedia: Grappling position; Guard (grappling)", checked: C,
    answers: ["Mount|full mount|!big", "Back mount|rear mount|back control|!big", "Side control|side mount|!big", "Closed guard|full guard", "Half guard", "Open guard",
      "Butterfly guard", "X-guard|X guard", "Spider guard", "De La Riva guard|De la Riva|DLR", "Rubber guard", "50-50 guard|fifty-fifty|50/50",
      "Deep half guard", "Z-guard|Z guard", "Reverse De La Riva|RDLR|!rare", "Knee-on-belly|knee on belly|knee on stomach|knee ride", "North-south|north south",
      "Turtle", "Crucifix", "Clinch", "Double collar tie|Thai clinch|plum", "Double underhooks", "Over-under|over under", "Collar-and-elbow|collar and elbow|!rare",
      "Bear hug", "Cradle|!rare"],
    decoys: ["Full nelson|Wrestling hold, not a position here.", "Downward dog|Yoga.", "Sprawl|A defence, not a position.", "Guillotine|A submission."]
  },

  /* ---------------- NBA ---------------- */
  {
    id: 'nba-champs', sport: 'nba', kind: 'teams', difficulty: 2,
    title: "Teams that have won the NBA title", hint: "Old names count",
    source: "Wikipedia: List of NBA champions (to 2026; franchise list from the page summary, finals 1947-96 checked)", checked: C,
    answers: ["Boston Celtics|Celtics|Boston|!big", "Los Angeles Lakers|Lakers|Minneapolis Lakers|!big", "Chicago Bulls|Bulls|Chicago|!big",
      "Golden State Warriors|Warriors|Philadelphia Warriors|Golden State", "San Antonio Spurs|Spurs", "Philadelphia 76ers|76ers|Sixers|Syracuse Nationals",
      "New York Knicks|Knicks", "Detroit Pistons|Pistons", "Miami Heat|Heat", "Oklahoma City Thunder|Thunder|OKC|Seattle SuperSonics|Sonics",
      "Houston Rockets|Rockets", "Milwaukee Bucks|Bucks", "Cleveland Cavaliers|Cavaliers|Cavs", "Dallas Mavericks|Mavericks|Mavs", "Toronto Raptors|Raptors",
      "Denver Nuggets|Nuggets", "Atlanta Hawks|Hawks|St. Louis Hawks", "Washington Wizards|Wizards|Washington Bullets", "Portland Trail Blazers|Trail Blazers|Blazers",
      "Sacramento Kings|Kings|Rochester Royals|!rare", "Baltimore Bullets (1948)|Baltimore Bullets|!rare"],
    decoys: ["Phoenix Suns|Lost in the Finals.", "Utah Jazz|Lost to the Bulls, twice.", "Orlando Magic|Never.", "Brooklyn Nets|Never in the NBA.", "Indiana Pacers|ABA titles only."]
  },
  {
    id: 'nba-mvp', sport: 'nba', kind: 'winners', difficulty: 2, people: true,
    title: "NBA MVPs", hint: "Regular season",
    source: "Wikipedia: NBA Most Valuable Player Award (to 2026; names from the page summary)", checked: C,
    answers: ["Michael Jordan|MJ|!big", "LeBron James|King James|!big", "Stephen Curry|Steph Curry|!big", "Kobe Bryant|!big", "Magic Johnson", "Larry Bird",
      "Kareem Abdul-Jabbar|Kareem", "Shaquille O'Neal|Shaq", "Tim Duncan", "Nikola Jokic|Joker", "Giannis Antetokounmpo|Greek Freak", "Kevin Durant|KD",
      "Shai Gilgeous-Alexander|SGA", "Joel Embiid", "James Harden", "Russell Westbrook", "Derrick Rose", "Dirk Nowitzki", "Steve Nash", "Kevin Garnett",
      "Allen Iverson", "Karl Malone|The Mailman", "Charles Barkley", "Hakeem Olajuwon|The Dream", "David Robinson|The Admiral", "Moses Malone",
      "Julius Erving|Dr. J", "Bill Russell", "Wilt Chamberlain", "Oscar Robertson|Big O", "Bob Pettit|!rare", "Bob Cousy|!rare", "Wes Unseld|!rare",
      "Willis Reed|!rare", "Dave Cowens|!rare", "Bob McAdoo|!rare", "Bill Walton|!rare"],
    decoys: ["Kawhi Leonard|Finals MVP, never this one.", "Dwyane Wade|Never.", "Chris Paul|Never.", "Jerry West|Never won it.", "Patrick Ewing|Never."]
  },
  {
    id: 'nba-points', sport: 'nba', kind: 'winners', difficulty: 2, people: true,
    title: "NBA's top 30 career points scorers", hint: "Regular season, as of Dec 2026",
    source: "Wikipedia: List of NBA career scoring leaders (as of 14 Dec 2026)", checked: C,
    answers: ["LeBron James|!big", "Kareem Abdul-Jabbar|Kareem|!big", "Michael Jordan|!big", "Kobe Bryant|!big", "Karl Malone", "Kevin Durant", "Dirk Nowitzki",
      "Wilt Chamberlain", "James Harden", "Shaquille O'Neal|Shaq", "Carmelo Anthony|Melo", "Moses Malone", "Elvin Hayes|!rare", "Russell Westbrook",
      "Hakeem Olajuwon", "Stephen Curry", "DeMar DeRozan", "Oscar Robertson", "Dominique Wilkins|Human Highlight Film", "Tim Duncan", "Paul Pierce",
      "John Havlicek|!rare", "Kevin Garnett", "Vince Carter", "Alex English|!rare", "Reggie Miller", "Jerry West", "Patrick Ewing", "Ray Allen", "Allen Iverson"],
    decoys: ["Larry Bird|Just outside.", "Charles Barkley|Just outside.", "Kevin McHale|No.", "Giannis Antetokounmpo|Not yet.", "Magic Johnson|Assists, not points."]
  },
  {
    id: 'nba-dunk', sport: 'nba', kind: 'winners', difficulty: 3, people: true,
    title: "Slam Dunk Contest winners", hint: "All-Star weekend",
    source: "Wikipedia: NBA Slam Dunk Contest (to 2026; post-2013 from the page summary)", checked: C,
    answers: ["Michael Jordan|!big", "Vince Carter|Vinsanity|!big", "Kobe Bryant|!big", "Dominique Wilkins", "Spud Webb", "Zach LaVine", "Nate Robinson",
      "Blake Griffin", "Dwight Howard|Superman", "Jason Richardson", "Mac McClung", "Dee Brown", "Donovan Mitchell", "Julius Erving|Dr. J", "Larry Nance",
      "Josh Smith", "John Wall", "Harold Miner|Baby Jordan|!rare", "Isaiah Rider|J.R. Rider|!rare", "Cedric Ceballos|!rare",
      "Brent Barry|!rare", "Kenny Walker|Sky Walker|!rare", "Desmond Mason|!rare", "Fred Jones|!rare", "Gerald Green|!rare", "Jeremy Evans|!rare",
      "Terrence Ross|!rare", "Glenn Robinson III|!rare", "Hamidou Diallo|!rare", "Derrick Jones Jr.|!rare", "Anfernee Simons|!rare", "Obi Toppin|!rare",
      "Keshad Johnson|!rare", "Darnell Hillman|!rare"],
    decoys: ["Aaron Gordon|Famously robbed. Twice.", "LeBron James|Never entered.", "Shaquille O'Neal|Never.", "Ja Morant|Never."]
  },
  {
    id: 'nba-terms', sport: 'nba', kind: 'slang', difficulty: 2,
    title: "Basketball terms, A to G", hint: "Only words starting A to G",
    source: "Wikipedia: Glossary of basketball terms (A to G)", checked: C,
    answers: ["Alley-oop|alley oop|!big", "Air ball|airball|!big", "Dunk|slam dunk|!big", "Fast break|!big", "And-one|and one|and 1", "Assist", "Backboard",
      "Backcourt", "Bank shot", "Block|blocked shot", "Block out|box out", "Ball hog", "Baseline", "Bench", "Bonus", "Brick", "Bubble|!rare", "Buzzer beater",
      "Charge", "Cherry picking", "Chest pass", "Crossover", "Dagger", "Dribble", "Double dribble", "Double-double|double double", "Double nickel|!rare",
      "Downtown", "Elam Ending|!rare", "Euro step|eurostep", "Fadeaway", "Field goal", "Finger roll", "Flagrant foul", "Floater", "Flop", "Four-point play",
      "Free throw", "Full-court press|full court press", "Goaltending"],
    decoys: ["Triple-double|Starts with T.", "Travelling|Starts with T.", "Pick and roll|Starts with P.", "Shot clock|Starts with S.", "Rebound|Starts with R."]
  },
  {
    id: 'nba-arenas', sport: 'nba', kind: 'venues', difficulty: 3,
    title: "Current NBA arenas", hint: "Old names count",
    source: "Wikipedia: List of NBA arenas (current arenas table)", checked: C,
    answers: ["Madison Square Garden|MSG|!big", "TD Garden|Boston Garden|!big", "United Center|!big", "Crypto.com Arena|Staples Center|!big", "Chase Center",
      "Barclays Center", "American Airlines Center", "Ball Arena|Pepsi Center", "Capital One Arena|Verizon Center", "Delta Center|Vivint Arena", "FedExForum|FedEx Forum",
      "Fiserv Forum", "Frost Bank Center|AT&T Center", "Gainbridge Fieldhouse|Bankers Life Fieldhouse", "Golden 1 Center", "Intuit Dome", "Kaseya Center|American Airlines Arena|FTX Arena",
      "Kia Center|Amway Center", "Little Caesars Arena", "Moda Center|Rose Garden", "Mortgage Matchup Center|Footprint Center|!rare", "Paycom Center|Chesapeake Energy Arena",
      "Rocket Arena|Rocket Mortgage FieldHouse|Quicken Loans Arena", "Scotiabank Arena|Air Canada Centre", "Smoothie King Center", "Spectrum Center",
      "State Farm Arena|Philips Arena", "Target Center", "Toyota Center", "Xfinity Mobile Arena|Wells Fargo Center|!rare"],
    decoys: ["The Forum|Lakers left in 1999.", "Oracle Arena|Warriors left in 2019.", "KeyArena|Sonics are gone.", "Palace of Auburn Hills|Pistons left in 2017.", "O2 Arena|Wrong country."]
  },
  {
    id: 'nba-no1', sport: 'nba', kind: 'winners', difficulty: 3, people: true,
    title: "No. 1 NBA draft picks since 1990", hint: "First overall",
    source: "Wikipedia: List of first overall NBA draft picks (1990 on from the page summary)", checked: C,
    answers: ["LeBron James|!big", "Shaquille O'Neal|Shaq|!big", "Tim Duncan|!big", "Victor Wembanyama|Wemby", "Allen Iverson", "Yao Ming", "Kyrie Irving",
      "Anthony Davis", "Derrick Rose", "Zion Williamson", "Dwight Howard", "Blake Griffin", "John Wall", "Karl-Anthony Towns", "Anthony Edwards",
      "Cade Cunningham", "Paolo Banchero", "Cooper Flagg", "Chris Webber", "Larry Johnson", "Ben Simmons", "Andrew Wiggins", "Deandre Ayton", "Elton Brand",
      "Kenyon Martin", "Greg Oden", "Andrew Bogut", "Markelle Fultz", "Zaccharie Risacher", "AJ Dybantsa|!rare", "Derrick Coleman|!rare", "Glenn Robinson|!rare",
      "Joe Smith|!rare", "Michael Olowokandi|!rare", "Kwame Brown|!rare", "Andrea Bargnani|!rare", "Anthony Bennett|!rare"],
    decoys: ["Kevin Durant|Picked second.", "Luka Doncic|Picked third.", "Darko Milicic|Picked second.", "Carmelo Anthony|Picked third.", "Kobe Bryant|Picked 13th."]
  },

  /* ---------------- STRONGMAN ---------------- */
  {
    id: 'britains-strongest', sport: 'strongman', kind: 'winners', difficulty: 3, people: true,
    title: "Britain's Strongest Man winners", hint: "Since 1979",
    source: "Wikipedia: Britain's Strongest Man (1979-2008 checked; later winners from the page summary)", checked: C,
    answers: ["Eddie Hall|The Beast|!big", "Geoff Capes|!big", "Tom Stoltman|Albatross|!big", "Luke Stoltman", "Terry Hollands", "Laurence Shahlaei|Big Loz",
      "Jamie Reeves", "Gary Taylor", "Graham Hicks", "Adam Bishop", "Mark Felix|!rare", "Glenn Ross|!rare", "Mick Gosling|!rare", "Rich Gosling|!rare", "Oli Thompson|!rare",
      "Jimmy Marku|!rare", "Marc Iliffe|!rare", "Russ Bradley|!rare", "Rob Dixon|!rare", "Forbes Cowan|!rare", "Bill Pittuck|!rare", "Adrian Smith|!rare",
      "Pete Tancred|!rare", "Allan Crossley|!rare", "Richard Slaney|!rare"],
    decoys: ["Hafthor Bjornsson|Icelandic.", "Brian Shaw|American.", "Mariusz Pudzianowski|Polish.", "Arnold Schwarzenegger|No."]
  },
  {
    id: 'wsw-winners', sport: 'strongman', kind: 'winners', difficulty: 3, short: true, people: true,
    title: "World's Strongest Woman winners", hint: "Sudden death: only eleven",
    source: "Wikipedia: World's Strongest Woman (results table, to 2026)", checked: C,
    answers: ["Donna Moore|!big", "Andrea Thompson", "Rebecca Roberts", "Aneta Florczyk", "Jill Mills", "Kristin Rhodes", "Olga Liashchuk", "Sarah Rainbow",
      "Kati Luoto|!rare", "Nina Geria|!rare", "Michelle Sorensen|!rare"],
    decoys: ["Jammie Booker|Disqualified in 2025.", "Rhianon Lovelace|Never won it.", "Lucy Underdown|Never won it.", "Brittany Diamond|No."]
  },
  {
    id: 'europes-strongest', sport: 'strongman', kind: 'winners', difficulty: 3, people: true,
    title: "Europe's Strongest Man winners", hint: "Since 1980",
    source: "Wikipedia: Europe's Strongest Man (1980-2003 checked; later winners from the page summary)", checked: C,
    answers: ["Mariusz Pudzianowski|Pudzian|!big", "Hafthor Bjornsson|Thor|The Mountain|!big", "Zydrunas Savickas|Big Z|!big", "Jon Pall Sigmarsson",
      "Magnus Ver Magnusson", "Geoff Capes", "Luke Stoltman", "Oleksii Novikov", "Laurence Shahlaei", "Jouko Ahola", "Svend Karlsen", "Jamie Reeves",
      "Gary Taylor", "Ted van der Parre", "Riku Kiri|!rare", "Manfred Hoeberl|!rare", "Forbes Cowan|!rare", "Henning Thorsen|!rare", "Ab Wolders|!rare",
      "Simon Wulfse|!rare", "Lars Hedlund|!rare", "Laszlo Fekete|!rare", "Berend Veneberg|!rare", "Jarek Dymek|!rare", "Luke Richardson|!rare",
      "Pavlo Kordiyaka|!rare", "Ondrej Fojtu|!rare"],
    decoys: ["Eddie Hall|Never won this one.", "Brian Shaw|American.", "Tom Stoltman|Not this one.", "Mitchell Hooper|Canadian."]
  },
  {
    id: 'arnold-classic', sport: 'strongman', kind: 'winners', difficulty: 3, short: true, people: true,
    title: "Arnold Strongman Classic winners", hint: "Sudden death: only nine",
    source: "Wikipedia: Arnold Strongman Classic (2002-2022 checked; Hooper from the lead and infobox)", checked: C,
    answers: ["Zydrunas Savickas|Big Z|!big", "Brian Shaw|!big", "Hafthor Bjornsson|Thor", "Mitchell Hooper", "Martins Licis", "Derek Poundstone",
      "Mark Henry|!rare", "Mike Jenkins|!rare", "Vytautas Lalas|!rare"],
    decoys: ["Eddie Hall|Never won it.", "Arnold Schwarzenegger|He hosts it.", "Mariusz Pudzianowski|Never.", "Tom Stoltman|Not yet."]
  },
  {
    id: 'lifting-stones', sport: 'strongman', kind: 'equipment', difficulty: 3,
    title: "Famous lifting stones", hint: "Named stones",
    source: "Wikipedia: Lifting stone (names from the page text read)", checked: C,
    answers: ["Dinnie Stones|Dinnie|!big", "Husafell Stone|Husafell|!big", "Atlas Stones|Atlas stone|McGlashen Stones|!big", "Inver Stone|Inver", "Manhood Stones|Manhood Stone",
      "Barevan Stone", "Menzies Stone|Chieftain's stone", "Wallace Stone", "Saddlin' Mare|Saddling Mare|!rare", "Fianna Stone|!rare", "Nicol Stones|!rare",
      "Ardblair Stones|!rare", "Puterach|!rare", "Dritvik Stones|Dritvik|!rare", "Judas Stone|!rare", "Latra Stones|!rare", "Brynjolfstak|!rare",
      "Leggstein|!rare", "Fludir Stones|!rare", "Horse Stone|!rare", "Bessasteinn|!rare", "Monachyle stone|!rare", "Ardvorlich stone|!rare", "Leper's stone|!rare",
      "Auldgirth stone|!rare", "MacLeod's stone|!rare"],
    decoys: ["Blarney Stone|You kiss it.", "Stone of Destiny|Coronation stone. Don't lift it.", "Rosetta Stone|Wrong museum.", "Kidney stone|Ouch."]
  },
  {
    id: 'wsm-hosts', sport: 'strongman', kind: 'countries', difficulty: 3,
    title: "Countries that have hosted World's Strongest Man", hint: "The final, since 1977",
    source: "Wikipedia: World's Strongest Man (host table, from the page summary)", checked: C,
    answers: ["United States|USA|America|!big", "South Africa|Sun City", "China", "Malta", "Bahamas", "Botswana", "Philippines", "Zambia", "Iceland", "Finland",
      "Sweden", "France", "Spain", "Portugal", "Hungary", "New Zealand", "Mauritius|!rare", "Morocco|!rare", "Malaysia|!rare"],
    decoys: ["United Kingdom|Never hosted the final.", "Canada|Never.", "Poland|Never.", "Lithuania|Never.", "Zimbabwe|Close: Victoria Falls was the Zambian side."]
  },

  /* ---------------- BOXING ---------------- */
  {
    id: 'hw-champs', sport: 'boxing', kind: 'winners', difficulty: 2, people: true,
    title: "World heavyweight champions since 1990", hint: "WBA, WBC, IBF or WBO, full title",
    source: "Wikipedia: List of world heavyweight boxing champions (from the page summary and current-status table)", checked: C,
    answers: ["Mike Tyson|Iron Mike|!big", "Lennox Lewis|!big", "Tyson Fury|Gypsy King|!big", "Anthony Joshua|AJ|!big", "Evander Holyfield|The Real Deal",
      "Oleksandr Usyk", "Wladimir Klitschko|Dr Steelhammer", "Vitali Klitschko|Dr Ironfist", "Deontay Wilder|Bronze Bomber", "George Foreman|Big George",
      "Frank Bruno", "David Haye|Hayemaker", "Riddick Bowe|Big Daddy", "Buster Douglas|James Douglas", "Andy Ruiz Jr.|Andy Ruiz", "Joseph Parker", "Daniel Dubois",
      "Hasim Rahman", "Michael Moorer", "Oliver McCall|Atomic Bull", "Herbie Hide", "Roy Jones Jr.|Roy Jones", "Nikolai Valuev|Beast from the East",
      "Chris Byrd", "John Ruiz", "Shannon Briggs", "Lamon Brewster", "Corrie Sanders", "Samuel Peter", "Ruslan Chagaev", "Sultan Ibragimov", "Oleg Maskaev",
      "Siarhei Liakhovich", "Bermane Stiverne", "Charles Martin", "Filip Hrgovic", "Agit Kabayel", "Tommy Morrison", "Ray Mercer", "Bruce Seldon",
      "Henry Akinwande", "Michael Bentt|!rare", "Francesco Damiani|!rare"],
    decoys: ["Dillian Whyte|Interim only.", "Derek Chisora|Never won a world title.", "Audley Harrison|Never won a pro world title.", "Dereck Chisora|No.", "Fabio Wardley|Interim only."]
  },
  {
    id: 'tyson-losses', sport: 'boxing', kind: 'winners', difficulty: 2, short: true, people: true,
    title: "Boxers who beat Mike Tyson", hint: "Sudden death: only six",
    source: "Wikipedia: Mike Tyson (professional record)", checked: C,
    answers: ["Buster Douglas|James Douglas|!big", "Evander Holyfield|!big", "Lennox Lewis", "Jake Paul", "Danny Williams|!rare", "Kevin McBride|!rare"],
    decoys: ["Frank Bruno|Lost to Tyson, twice.", "Larry Holmes|Lost to Tyson.", "Michael Spinks|Lasted 91 seconds.", "Peter McNeeley|Lasted 89 seconds."]
  },
  {
    id: 'undisputed-4', sport: 'boxing', kind: 'winners', difficulty: 3, short: true, people: true,
    title: "Undisputed champions, four-belt era", hint: "Sudden death: men, all four belts at once",
    source: "Wikipedia: List of undisputed world boxing champions (2007 on; some divisions from the page summary)", checked: C,
    answers: ["Oleksandr Usyk|!big", "Canelo Alvarez|Canelo|Saul Alvarez|!big", "Terence Crawford|Bud", "Naoya Inoue|The Monster", "Josh Taylor", "Devin Haney",
      "Jermell Charlo", "Artur Beterbiev", "Dmitry Bivol|!rare"],
    decoys: ["Tyson Fury|Never held all four.", "Anthony Joshua|Never had the WBC.", "Floyd Mayweather|Not all four at once.", "Gennady Golovkin|Never had the WBO."]
  },
  {
    id: 'punches', sport: 'boxing', kind: 'moves', difficulty: 1,
    title: "Types of punch", hint: "Any discipline",
    source: "Wikipedia: Punch (combat)", checked: C,
    answers: ["Jab|!big", "Hook|!big", "Uppercut|!big", "Cross|straight|!big", "Haymaker", "Overhand|overhand punch|overhand right", "Backfist", "Spinning backfist",
      "Hammer fist|hammerfist", "Superman punch|diving punch", "Bolo punch|bolo", "Shovel hook", "Sucker punch", "Rabbit punch", "Counterpunch|counter punch",
      "Cross-counter|cross counter", "One-inch punch", "Liver shot", "Russian hook|!rare", "Lunge punch|!rare", "Reverse punch|!rare", "Chain punch|!rare",
      "Casting punch|!rare", "Double axe handle|!rare", "Upset punch|!rare", "Leopard blow|!rare"],
    decoys: ["Roundhouse kick|That's a kick.", "Headbutt|Not a punch.", "Elbow|Not a punch.", "Slap|Pub rules only."]
  },
  {
    id: 'boxing-terms', sport: 'boxing', kind: 'slang', difficulty: 2,
    title: "Boxing words", hint: "Stances, styles, rules and kit",
    source: "Wikipedia: Boxing (terms named in the article; partly from the page summary)", checked: C,
    answers: ["Southpaw|!big", "Knockout|KO|!big", "Technical knockout|TKO", "Orthodox", "Knockdown", "Standing eight count|eight count", "Clinch", "Cutman|cut man",
      "Haymaker", "Below the belt|low blow", "Counter puncher|counterpuncher", "Slugger", "Brawler", "Swarmer|in-fighter|infighter", "Out-fighter|outfighter",
      "Boxer-puncher", "Bob and weave|bob-and-weave", "Slipping|slip", "Shoulder roll|Philly shell", "Parry", "Chin", "Go the distance", "Sweet science",
      "Speed bag", "Heavy bag", "Focus mitts|pads", "Three-knockdown rule|!rare", "Crouching stance|!rare", "Cross block|!rare", "Inside the distance|!rare"],
    decoys: ["Glass jaw|Common, but not on the page we checked.", "Tap out|That's MMA.", "Hat-trick|Wrong sport.", "Love|Tennis."]
  },
  {
    id: 'gb-olympic-boxing', sport: 'boxing', kind: 'winners', difficulty: 3, people: true,
    title: "British Olympic boxing champions", hint: "Gold medals, any year",
    source: "Wikipedia: List of Olympic medalists in boxing (current events checked; some older weights not read)", checked: C,
    answers: ["Anthony Joshua|AJ|!big", "Nicola Adams|!big", "Audley Harrison|!big", "James DeGale", "Luke Campbell", "Lauren Price", "Galal Yafai",
      "Chris Finnegan", "Dick McTaggart", "Terry Spinks", "Harry Mallin|!rare", "Ronald Rawson|!rare", "Richard Gunn|!rare", "Frederick Grace|!rare",
      "John Douglas|Johnny Douglas|!rare", "Albert Oldman|!rare"],
    decoys: ["Amir Khan|Silver in 2004.", "Frank Bruno|Never went to the Olympics.", "Joe Joyce|Silver in 2016.", "Tyson Fury|Never went."]
  },

  /* ---------------- ODD BRITISH ---------------- */
  {
    id: 'pub-games', sport: 'oddball', kind: 'rules', difficulty: 1,
    title: "Pub games", hint: "Played down the local",
    source: "Wikipedia: Pub game", checked: C,
    answers: ["Darts|!big", "Pool|!big", "Skittles|!big", "Dominoes|!big", "Shove ha'penny|shove halfpenny", "Bar billiards", "Aunt Sally", "Quoits", "Cribbage|crib",
      "Bat and trap", "Toad in the hole", "Devil among the tailors|table skittles", "Ringing the bull", "Bagatelle", "Table football|foosball", "Bowls",
      "Whist", "Brag", "Poker", "Euchre|!rare", "Phat|!rare", "Bar dice|!rare", "Pitch penny|!rare", "Yard of ale|!rare", "Table shuffleboard|shuffleboard|!rare"],
    decoys: ["Snooker|Needs a hall, not a pub.", "Karaoke|Not a game. Whatever they tell you.", "Bingo|The hall up the road.", "Fruit machine|Gambling, not a game."]
  },
  {
    id: 'highland-games', sport: 'oddball', kind: 'rules', difficulty: 2,
    title: "Events at a Highland games", hint: "Heavy events, music and dance",
    source: "Wikipedia: Highland games", checked: C,
    answers: ["Caber toss|tossing the caber|caber|!big", "Tug of war|!big", "Highland dancing|!big", "Stone put|putting the stone", "Scottish hammer throw|hammer throw|hammer",
      "Weight for distance|weight throw", "Weight over the bar|weight over bar|weight for height", "Sheaf toss", "Keg toss", "Pipe bands|massed bands|pipe band competition",
      "Solo piping|bagpipes", "Drumming", "Fiddling|fiddle", "Hill race|hill running", "Maide-leisg|maide leisg|!rare", "Harp|!rare"],
    decoys: ["Haggis hurling|A joke that became an event, but not on our list.", "Curling|Winter, indoors.", "Shot put|Close: it's the stone put.", "Javelin|No."]
  },
  {
    id: 'mob-football', sport: 'oddball', kind: 'venues', difficulty: 3,
    title: "Towns with a traditional mob football game", hint: "Shrovetide, Ba' and hurling games",
    source: "Wikipedia: Medieval football (surviving games; later entries from the page summary)", checked: C,
    answers: ["Ashbourne|Royal Shrovetide|!big", "Kirkwall|Kirkwall Ba'", "Jedburgh", "Workington|Uppies and Downies", "Atherstone", "Alnwick|Scoring the Hales",
      "Sedgefield", "Hallaton|bottle kicking", "Haxey|Haxey Hood", "St Columb Major|St Columb|hurling the silver ball", "St Ives", "Corfe Castle|!rare",
      "Duns|!rare", "Hobkirk|!rare", "Scone|!rare"],
    decoys: ["Wembley|Proper football.", "Eton|The wall game, not mob football.", "Rugby|The school, not a mob game.", "Gloucester|Cheese, not football."]
  },
  {
    id: 'bowls-terms', sport: 'oddball', kind: 'slang', difficulty: 2,
    title: "Lawn bowls terms", hint: "From the glossary",
    source: "Wikipedia: Glossary of bowls terms", checked: C,
    answers: ["Jack|kitty|!big", "End|!big", "Bowl|wood|!big", "Rink", "Bias", "Skip", "Head", "Shot", "Green", "Ditch", "Draw", "Drive", "Lead", "Mat", "Line",
      "Length", "Delivery", "Forehand", "Backhand", "Grip", "Kiss", "Kill", "Crossover", "Count", "Dead end|!rare", "Drawn end|!rare", "Dead bowl|!rare",
      "Live bowl|!rare", "Bank|!rare", "Toucher|!rare"],
    decoys: ["Strike|Ten-pin.", "Spare|Ten-pin.", "Gutter|Ten-pin.", "Hammer|That's curling."]
  },
  {
    id: 'gladiators', sport: 'oddball', kind: 'nicknames', difficulty: 2,
    title: "Gladiators (the TV show)", hint: "Their names, either series",
    source: "Wikipedia: Gladiators (1992 British TV series); Gladiators (2024 British TV series)", checked: C,
    answers: ["Wolf|!big", "Jet|!big", "Lightning|!big", "Shadow|!big", "Hunter", "Saracen", "Rhino", "Ace", "Trojan", "Cobra", "Warrior", "Panther", "Flame",
      "Amazon", "Nightshade", "Zodiac", "Rebel", "Vogue", "Fox", "Khan", "Raider", "Rocket", "Hawk", "Diesel", "Vulcan", "Laser", "Gold", "Siren", "Rio",
      "Blaze", "Falcon", "Phoenix", "Scorpio", "Bullit", "Apollo", "Bionic", "Giant", "Legend", "Nitro", "Phantom", "Steel", "Viper", "Athena", "Comet",
      "Diamond", "Dynamite", "Electro", "Fire", "Fury", "Sabre", "Cyclone", "Hammer|!rare", "Mauler|!rare"],
    decoys: ["Ulrika|She presented it.", "John Anderson|The referee. Awooga.", "Thor|Wrong show.", "Tank|Not a Gladiator."]
  },
  {
    id: 'gladiators-events', sport: 'oddball', kind: 'rules', difficulty: 2,
    title: "Gladiators events", hint: "Either series",
    source: "Wikipedia: Gladiators (1992 and 2024 British TV series)", checked: C,
    answers: ["The Wall|Wall|!big", "Eliminator|The Eliminator|!big", "Duel|!big", "Atlaspheres|!big", "Hang Tough", "Powerball", "Gauntlet", "Joust", "Pyramid",
      "Tilt", "Suspension Bridge", "Pursuit", "Sumo Ball", "Breakthrough and Conquer", "Hit and Run|Cannonball Run", "Collision|!rare", "The Edge|!rare",
      "The Ring|!rare", "Unleash|!rare", "Destruction|!rare", "Everest|!rare", "Crash Course|!rare"],
    decoys: ["Travelator|Part of the Eliminator, not its own event.", "Pendulum|Planned, never played.", "Dodgeball|Wrong show.", "It's a Knockout|Wrong show."]
  },
  {
    id: 'spoty', sport: 'oddball', kind: 'winners', difficulty: 2, people: true,
    title: "BBC Sports Personality of the Year winners", hint: "The main award, since 1954",
    source: "Wikipedia: BBC Sports Personality of the Year Award (1979 on from the page summary; 2026 from the lead)", checked: C,
    answers: ["Andy Murray|!big", "David Beckham|!big", "Lewis Hamilton|!big", "Mo Farah|!big", "Ben Stokes", "Andrew Flintoff|Freddie Flintoff", "Bradley Wiggins|Wiggo",
      "Chris Hoy", "Mark Cavendish|Cav", "Geraint Thomas", "Emma Raducanu", "Beth Mead", "Mary Earps", "Keely Hodgkinson", "Rory McIlroy", "Harry Kane",
      "Kelly Holmes", "Jonny Wilkinson", "Paula Radcliffe", "Steve Redgrave", "Lennox Lewis", "Michael Owen", "Greg Rusedski", "Jonathan Edwards", "Damon Hill",
      "Linford Christie", "Liz McColgan", "Paul Gascoigne|Gazza", "Nick Faldo", "Steve Davis", "Fatima Whitbread", "Nigel Mansell", "Barry McGuigan",
      "Torvill and Dean|Torvill|Dean", "Steve Cram", "Daley Thompson", "Ian Botham|Beefy", "Robin Cousins", "Sebastian Coe|Seb Coe", "Steve Ovett",
      "Virginia Wade", "John Curry", "David Steele", "Brendan Foster", "Jackie Stewart", "Mary Peters", "Princess Anne", "Ann Jones", "David Hemery",
      "Henry Cooper", "Bobby Moore", "Tom Simpson", "Mary Rand", "Dorothy Hyman", "Anita Lonsbrough", "Stirling Moss", "David Broome", "John Surtees",
      "Joe Calzaghe", "Zara Phillips", "Ryan Giggs", "Tony McCoy|AP McCoy", "Ian Black|!rare", "Dai Rees|!rare", "Jim Laker|!rare", "Gordon Pirie|!rare",
      "Christopher Chataway|Chris Chataway|!rare"],
    decoys: ["Wayne Rooney|Never won it.", "Tim Henman|Never.", "Jessica Ennis-Hill|Second, twice.", "Tom Daley|Never.", "Jenson Button|Never."]
  }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LIST;
  else root.AT_DATA.CATEGORIES.push(...LIST);
})(typeof window !== 'undefined' ? window : globalThis);
