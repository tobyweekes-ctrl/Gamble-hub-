/* Added Time — category data. No game logic in this file.

   Answer syntax:  "Canonical name | alias | alias | !big | !rare"
     !big  = an obvious answer (banned in NO BIG ONES rounds)
     !rare = an unusual answer (bonus points, triggers a NUTMEG)
   people: true  -> surnames are accepted automatically (and ambiguous ones are queried)
   numeric: true -> answers are numbers; number words are accepted too
   decoys: plausible wrong answers (used by opponents' mistakes, and for a dry rejection line)
   difficulty: 1 easy (QUICK FEET eligible), 2 medium, 3 hard
   source / checked: where the list was verified and when.  */
(function (root) {
  const CHECKED = '2026-12-16';
  const CHECKED2 = '2026-12-17';

  const SPORTS = {
    football:  { name: 'Football',      niche: false },
    f1:        { name: 'F1',            niche: false },
    darts:     { name: 'Darts',         niche: true  },
    snooker:   { name: 'Snooker',       niche: true  },
    cricket:   { name: 'Cricket',       niche: false },
    tennis:    { name: 'Tennis',        niche: false },
    boxing:    { name: 'Boxing',        niche: false },
    ufc:       { name: 'UFC',           niche: false },
    nba:       { name: 'NBA',           niche: false },
    nfl:       { name: 'NFL',           niche: false },
    rugby:     { name: 'Rugby',         niche: false },
    golf:      { name: 'Golf',          niche: false },
    athletics: { name: 'Athletics',     niche: false },
    winter:    { name: 'Winter sports', niche: true  },
    sumo:      { name: 'Sumo',          niche: true  },
    wrestling: { name: 'Wrestling',     niche: true  },
    strongman: { name: 'Strongman',     niche: true  },
    oddball:   { name: 'Odd British',   niche: true  }
  };

  const CATEGORIES = [
  /* ---------------- DARTS ---------------- */
  {
    id: 'darts-champs', sport: 'darts', kind: 'winners', difficulty: 2, people: true,
    title: 'Men\'s world darts champions', hint: 'BDO, PDC or WDF',
    source: 'Wikipedia: PDC World Darts Championship; BDO World Darts Championship; WDF World Darts Championship', checked: CHECKED,
    answers: [
      'Phil Taylor|The Power|!big', 'Michael van Gerwen|MVG|Mighty Mike|!big', 'Luke Littler|The Nuke|!big', 'Eric Bristow|The Crafty Cockney|!big',
      'Raymond van Barneveld|Barney', 'Gary Anderson|The Flying Scotsman', 'Peter Wright|Snakebite', 'Luke Humphries|Cool Hand Luke',
      'Michael Smith|Bully Boy', 'Gerwyn Price|The Iceman', 'Rob Cross|Voltage', 'Adrian Lewis|Jackpot', 'John Part|Darth Maple',
      'Dennis Priestley|The Menace', 'John Lowe|Old Stoneface', 'Jocky Wilson', 'Bob Anderson|The Limestone Cowboy',
      'Keith Deller|!rare', 'Leighton Rees|!rare', 'Martin Adams|Wolfie', 'Glen Durrant|Duzza', 'Ted Hankey|The Count',
      'Stephen Bunting|The Bullet', 'Scott Waites|Scotty 2 Hotty|!rare', 'Jelle Klaasen|!rare', 'Mark Webster|!rare',
      'Christian Kist|!rare', 'Scott Mitchell|!rare', 'Wayne Warren|!rare', 'Andy Fordham|The Viking|!rare', 'Tony David|!rare',
      'John Walton|!rare', 'Les Wallace|!rare', 'Steve Beaton|The Bronzed Adonis|!rare', 'Richie Burnett|!rare',
      'Neil Duff|!rare', 'Andy Baetens|!rare', 'Shane McGuirk|!rare', 'Jimmy van Schie|!rare', 'Franko Giuliani|!rare'
    ],
    decoys: ['Jimmy White|Wrong game, wrong decade.', 'Paul Lim|Famous nine-darter. Never champion.', 'Chris Landman|Runner-up. So close.', 'Gian van Veen', 'Nathan Aspinall', 'James Wade', 'Fallon Sherrock']
  },
  {
    id: 'darts-scores', sport: 'darts', kind: 'rules', difficulty: 1, numeric: true,
    title: 'Scores possible with one dart', hint: 'Just the number',
    source: 'Dartboard layout per WDF/PDC rules (singles 1–20, doubles, trebles, 25 and 50); computed', checked: CHECKED,
    answers: (function () {
      const ok = new Set([25, 50]);
      for (let i = 1; i <= 20; i++) { ok.add(i); ok.add(i * 2); ok.add(i * 3); }
      const big = new Set([60, 50, 25, 20, 180]);
      const rare = new Set([21, 27, 33, 39, 42, 45, 48, 51, 54, 57, 34, 38, 22]);
      return [...ok].sort((a, b) => a - b).map(n => String(n) + (big.has(n) ? '|!big' : '') + (rare.has(n) ? '|!rare' : ''));
    })(),
    decoys: ['23|Not with one dart.', '29|Not with one dart.', '31|Not with one dart.', '35|Not with one dart.', '41|Not with one dart.', '44|Not with one dart.', '47|Not with one dart.', '53|Not with one dart.', '58|Not with one dart.', '180|That\'s three darts.']
  },
  {
    id: 'darts-slang', sport: 'darts', kind: 'slang', difficulty: 2,
    title: 'Darts slang', hint: 'Terms from the oche',
    source: 'Wikipedia: Glossary of darts', checked: CHECKED,
    answers: [
      'Ton|!big', 'Ton-eighty|Ton 80|One hundred and eighty|Maximum|!big', 'Double top|Tops|!big', 'Bust|!big', 'Oche', 'Arrows|Arraz',
      'Bed and breakfast|Breakfast|Bed n breakfast', 'Bag of nuts|Bag o nuts', 'Madhouse|Mad house', 'Shanghai', 'Basement',
      'Robin Hood', 'Bullseye|Bull', 'Three in a bed', 'Fish and chips', 'Mugs away', 'Leg', 'Checkout', 'Wire', 'Bounce out',
      'Lipstick|!rare', 'Bed', 'Fish|!rare', 'Whale|!rare', 'Bucket of nails|Bag of nails|!rare', 'Big Fish|!rare', 'Devil|!rare',
      'Goldilocks|!rare', 'Hat-trick|Hat trick', 'Diddle for the middle|!rare', 'Cork|!rare', 'High ton|!rare', 'Champagne breakfast|!rare',
      'Outer bull|Single bull', 'Double bull'
    ],
    decoys: ['Bombs', 'Chalk', 'Wiring', 'Arrowhead', 'Treble top']
  },

  /* ---------------- SNOOKER ---------------- */
  {
    id: 'snooker-colours', sport: 'snooker', kind: 'equipment', difficulty: 1, short: true,
    title: 'Snooker ball colours', hint: 'Sudden death: there are only eight',
    source: 'Wikipedia: Snooker (white cue ball, reds, six colours)', checked: CHECKED,
    answers: ['Red|Reds|!big', 'Black|!big', 'Pink', 'Blue', 'Brown', 'Green', 'Yellow', 'White|Cue ball|!rare'],
    decoys: ['Orange|That\'s pool, love.', 'Purple', 'Grey']
  },
  {
    id: 'snooker-champs', sport: 'snooker', kind: 'winners', difficulty: 2, people: true,
    title: 'World snooker champions', hint: 'Any era',
    source: 'Wikipedia: World Snooker Championship (winners table, 1927–2026)', checked: CHECKED,
    answers: [
      'Ronnie O\'Sullivan|The Rocket|Ronnie|!big', 'Stephen Hendry|!big', 'Steve Davis|The Nugget|!big', 'John Higgins|The Wizard of Wishaw',
      'Mark Selby|The Jester from Leicester', 'Judd Trump|The Ace in the Pack', 'Mark Williams|The Welsh Potting Machine', 'Alex Higgins|Hurricane|The Hurricane',
      'Ray Reardon|Dracula', 'Dennis Taylor', 'Neil Robertson|Thunder from Down Under', 'Shaun Murphy|The Magician', 'John Parrott',
      'Ken Doherty|Darlin\' Dub|!rare', 'Peter Ebdon|!rare', 'Graeme Dott|!rare', 'Stuart Bingham|Ball-run|!rare', 'Cliff Thorburn|The Grinder|!rare',
      'Terry Griffiths|!rare', 'Joe Johnson|!rare', 'John Spencer|!rare', 'Luca Brecel|The Belgian Bullet', 'Kyren Wilson|The Warrior',
      'Zhao Xintong|Zhao|!rare', 'Wu Yize|Wu|!rare', 'Joe Davis|!rare', 'Fred Davis|!rare', 'John Pulman|!rare', 'Walter Donaldson|!rare', 'Horace Lindrum|!rare'
    ],
    decoys: ['Jimmy White|Six finals. Not one win.', 'Ding Junhui|Not yet.', 'Jak Jones|Runner-up.', 'Ali Carter|Runner-up, twice.', 'Matthew Stevens']
  },

  /* ---------------- FOOTBALL ---------------- */
  {
    id: 'wc-winners', sport: 'football', kind: 'countries', difficulty: 1, short: true,
    title: 'Countries that have won the men\'s World Cup', hint: 'Sudden death: only eight',
    source: 'Wikipedia: FIFA World Cup (results through 2026)', checked: CHECKED,
    answers: ['Brazil|!big', 'Germany|West Germany|!big', 'Italy', 'Argentina|!big', 'France', 'Spain', 'Uruguay|!rare', 'England'],
    decoys: ['Netherlands|Three finals. No cup.', 'Portugal', 'Hungary|1954 still hurts.', 'Croatia']
  },
  {
    id: 'ucl-clubs', sport: 'football', kind: 'teams', difficulty: 2,
    title: 'Clubs that have won the European Cup or Champions League', hint: 'Any year',
    source: 'Wikipedia: List of European Cup and UEFA Champions League finals (through 2026)', checked: CHECKED,
    answers: [
      'Real Madrid|Madrid|!big', 'AC Milan|Milan|!big', 'Bayern Munich|Bayern|Bayern Munchen|!big', 'Liverpool|!big', 'Barcelona|Barca',
      'Ajax', 'Inter Milan|Inter|Internazionale', 'Manchester United|Man United|Man Utd|Man U', 'Juventus|Juve', 'Benfica', 'Chelsea',
      'Paris Saint-Germain|PSG|Paris St Germain', 'Nottingham Forest|Forest|!rare', 'Porto|FC Porto', 'Borussia Dortmund|Dortmund|!rare',
      'Celtic|!rare', 'Hamburg|Hamburger SV|!rare', 'Steaua Bucharest|Steaua Bucuresti|FCSB|Steaua|!rare', 'Marseille|Olympique de Marseille|!rare',
      'Manchester City|Man City', 'Feyenoord|!rare', 'Aston Villa|Villa|!rare', 'PSV Eindhoven|PSV|!rare', 'Red Star Belgrade|Crvena Zvezda|Red Star|!rare'
    ],
    decoys: ['Arsenal|Lost on penalties in 2026.', 'Atletico Madrid|Three finals. No luck.', 'Tottenham', 'Leeds United', 'Valencia']
  },

  /* ---------------- F1 ---------------- */
  {
    id: 'f1-champs', sport: 'f1', kind: 'winners', difficulty: 2, people: true,
    title: 'F1 drivers\' world champions', hint: '1950 to now',
    source: 'Wikipedia: List of Formula One World Drivers\' Champions (through 2026)', checked: CHECKED,
    answers: [
      'Lewis Hamilton|!big', 'Michael Schumacher|Schumi|!big', 'Ayrton Senna|!big', 'Max Verstappen|!big', 'Sebastian Vettel', 'Alain Prost|The Professor',
      'Niki Lauda', 'Fernando Alonso', 'Nigel Mansell|Our Nige', 'Jackie Stewart', 'Jim Clark', 'Juan Manuel Fangio', 'Lando Norris',
      'Kimi Antonelli|Andrea Kimi Antonelli', 'Kimi Raikkonen|Iceman', 'Damon Hill', 'Graham Hill', 'Jenson Button', 'Nico Rosberg', 'Keke Rosberg|!rare',
      'Mika Hakkinen', 'James Hunt', 'Jacques Villeneuve', 'Nelson Piquet', 'Jack Brabham', 'Emerson Fittipaldi', 'John Surtees|!rare',
      'Alberto Ascari|!rare', 'Giuseppe Farina|Nino Farina|!rare', 'Mike Hawthorn|!rare', 'Phil Hill|!rare', 'Denny Hulme|!rare',
      'Jochen Rindt|!rare', 'Mario Andretti', 'Jody Scheckter|!rare', 'Alan Jones|!rare'
    ],
    decoys: ['Stirling Moss|Best never to win it.', 'Gilles Villeneuve|Wrong Villeneuve.', 'David Coulthard', 'Ralf Schumacher|Wrong Schumacher.', 'Mark Webber', 'Oscar Piastri']
  },
  {
    id: 'f1-circuits', sport: 'f1', kind: 'venues', difficulty: 3,
    title: 'Circuits that have hosted an F1 world championship Grand Prix', hint: 'Track or town',
    source: 'Wikipedia: List of Formula One circuits (78 circuits, incl. Madring 2026)', checked: CHECKED,
    answers: [
      'Monaco|Circuit de Monaco|Monte Carlo|!big', 'Silverstone|!big', 'Monza|!big', 'Spa-Francorchamps|Spa|!big', 'Interlagos|Sao Paulo|Jose Carlos Pace',
      'Suzuka', 'Imola|Enzo e Dino Ferrari', 'Hungaroring|Budapest', 'Nurburgring|Nurburg', 'Hockenheim|Hockenheimring', 'Zandvoort',
      'Circuit Gilles Villeneuve|Montreal', 'Barcelona-Catalunya|Catalunya|Montmelo|Barcelona', 'Albert Park|Melbourne', 'Red Bull Ring|Spielberg|A1-Ring|Osterreichring',
      'Bahrain|Sakhir', 'Yas Marina|Abu Dhabi', 'Marina Bay|Singapore', 'Circuit of the Americas|COTA|Austin', 'Mexico City|Hermanos Rodriguez',
      'Baku', 'Jeddah', 'Lusail|Qatar|Losail', 'Miami', 'Las Vegas Strip|Las Vegas', 'Shanghai', 'Sepang|Malaysia', 'Paul Ricard|Le Castellet',
      'Magny-Cours|!rare', 'Estoril|!rare', 'Portimao|Algarve|!rare', 'Adelaide|!rare', 'Kyalami|!rare', 'Brands Hatch|!rare', 'Aintree|!rare',
      'Donington Park|Donington|!rare', 'Watkins Glen|!rare', 'Indianapolis|Indy|!rare', 'Long Beach|!rare', 'Detroit|!rare', 'Phoenix|!rare',
      'Dallas|Fair Park|!rare', 'Caesars Palace|Las Vegas|!rare', 'Buenos Aires|Oscar y Juan Galvez|!rare', 'Jacarepagua|Rio de Janeiro|Nelson Piquet|!rare',
      'Istanbul Park|Istanbul|!rare', 'Valencia Street Circuit|Valencia|!rare', 'Buddh|Greater Noida|India|!rare', 'Yeongam|Korea|!rare', 'Sochi|!rare',
      'Fuji|Fuji Speedway|!rare', 'Aida|TI Circuit|!rare', 'Mugello|!rare', 'Jerez|!rare', 'Jarama|!rare', 'Montjuic|Barcelona|!rare',
      'Pedralbes|Barcelona|!rare', 'Reims|Reims-Gueux|!rare', 'Rouen|Rouen-Les-Essarts|!rare', 'Clermont-Ferrand|Charade|!rare', 'Dijon|Dijon-Prenois|!rare',
      'Le Mans|Bugatti Circuit|!rare', 'Zolder|!rare', 'Nivelles|Nivelles-Baulers|!rare', 'Bremgarten|Bern|!rare', 'AVUS|Berlin|!rare',
      'Pescara|!rare', 'Zeltweg|!rare', 'Anderstorp|Scandinavian Raceway|!rare', 'Mosport|!rare', 'Mont-Tremblant|!rare', 'Riverside|!rare',
      'Sebring|!rare', 'Boavista|Porto|!rare', 'Monsanto|Lisbon|!rare', 'Ain-Diab|Casablanca|!rare', 'Prince George|East London|!rare', 'Madring|Madrid|!rare'
    ],
    decoys: ['Brooklands|Pre-war. Never a world championship round.', 'Snetterton', 'Knockhill', 'Thruxton', 'Goodwood', 'Daytona']
  },

  /* ---------------- CRICKET ---------------- */
  {
    id: 'cricket-out', sport: 'cricket', kind: 'rules', difficulty: 1, short: true,
    title: 'Ways to be out in cricket', hint: 'Sudden death: there are only ten or so',
    source: 'Wikipedia: Dismissal (cricket), MCC Laws 32–40 and 25.4; Handled the ball accepted as historical', checked: CHECKED,
    answers: ['Bowled|!big', 'Caught|!big', 'LBW|Leg before wicket|Leg before|!big', 'Run out', 'Stumped', 'Hit wicket',
      'Hit the ball twice|!rare', 'Obstructing the field|Obstruction|!rare', 'Timed out|!rare', 'Retired out|Retired|!rare', 'Handled the ball|!rare'],
    decoys: ['Mankad|That\'s a run out, technically.', 'Caught behind|That\'s just caught.', 'Bad light']
  },
  {
    id: 'cricket-fielding', sport: 'cricket', kind: 'rules', difficulty: 2,
    title: 'Cricket fielding positions', hint: 'Any named position',
    source: 'Wikipedia: Fielding (cricket)', checked: CHECKED,
    answers: ['Slip|First slip|Second slip|Third slip|!big', 'Gully|!big', 'Wicket-keeper|Keeper|Wicketkeeper|!big', 'Point', 'Cover', 'Extra cover',
      'Mid-off|Mid off', 'Mid-on|Mid on', 'Midwicket|Mid-wicket', 'Square leg', 'Fine leg', 'Third man', 'Long on', 'Long off', 'Deep square leg|Deep square',
      'Silly point', 'Silly mid-on', 'Silly mid-off', 'Short leg|Forward short leg|Bat pad', 'Leg slip', 'Leg gully|!rare', 'Cow corner', 'Fly slip|!rare',
      'Sweeper', 'Long stop|!rare', 'Backward point', 'Short fine leg|!rare', 'Deep midwicket', 'Deep cover', 'Deep extra cover|!rare',
      'Backward square leg', 'Backward short leg|!rare', 'Silly mid-wicket|!rare', 'Bowler'],
    decoys: ['Silly billy', 'Deep fine slip', 'Short third']
  },

  /* ---------------- TENNIS ---------------- */
  {
    id: 'wimbledon', sport: 'tennis', kind: 'winners', difficulty: 2, people: true,
    title: 'Wimbledon singles champions since 1980', hint: 'Men or women',
    source: 'Wikipedia: List of Wimbledon gentlemen\'s / ladies\' singles champions (through 2026)', checked: CHECKED,
    answers: ['Roger Federer|!big', 'Novak Djokovic|Nole|!big', 'Serena Williams|!big', 'Andy Murray|!big', 'Pete Sampras', 'Martina Navratilova', 'Steffi Graf',
      'Venus Williams', 'Rafael Nadal|Rafa', 'Carlos Alcaraz', 'Jannik Sinner', 'Bjorn Borg', 'John McEnroe', 'Jimmy Connors', 'Boris Becker',
      'Stefan Edberg', 'Andre Agassi', 'Goran Ivanisevic', 'Lleyton Hewitt', 'Pat Cash|!rare', 'Michael Stich|!rare', 'Richard Krajicek|!rare',
      'Evonne Goolagong|Evonne Goolagong Cawley|!rare', 'Chris Evert', 'Conchita Martinez|!rare', 'Martina Hingis', 'Jana Novotna', 'Lindsay Davenport',
      'Maria Sharapova', 'Amelie Mauresmo|!rare', 'Petra Kvitova', 'Marion Bartoli|!rare', 'Garbine Muguruza', 'Angelique Kerber', 'Simona Halep',
      'Ash Barty|Ashleigh Barty', 'Elena Rybakina', 'Marketa Vondrousova|!rare', 'Barbora Krejcikova|!rare', 'Iga Swiatek', 'Linda Noskova|!rare'],
    decoys: ['Tim Henman|Four semi-finals.', 'Ivan Lendl|Never won Wimbledon.', 'Monica Seles|Never won Wimbledon.', 'Alexander Zverev|Runner-up 2026.', 'Andy Roddick']
  },
  {
    id: 'davis-cup', sport: 'tennis', kind: 'countries', difficulty: 3,
    title: 'Nations that have won the Davis Cup', hint: 'Any year',
    source: 'Wikipedia: Davis Cup (through 2026)', checked: CHECKED,
    answers: ['United States|USA|America|!big', 'Australia|Australasia|!big', 'Great Britain|GB|Britain|British Isles|!big', 'France', 'Sweden', 'Spain', 'Italy',
      'Germany|West Germany', 'Czech Republic|Czechoslovakia|Czechia', 'Russia', 'Croatia', 'Argentina', 'Serbia', 'Switzerland', 'Canada',
      'South Africa|!rare'],
    decoys: ['Netherlands', 'Belgium|Runners-up 2015.', 'India|Refused to travel in 1974.', 'Japan', 'Chile']
  },

  /* ---------------- BOXING ---------------- */
  {
    id: 'boxing-weights', sport: 'boxing', kind: 'rules', difficulty: 2,
    title: 'Professional boxing weight classes', hint: 'Any recognised name',
    source: 'Wikipedia: Weight class (boxing), professional table', checked: CHECKED,
    answers: ['Heavyweight|!big', 'Middleweight|!big', 'Welterweight|!big', 'Lightweight', 'Featherweight', 'Bantamweight', 'Flyweight',
      'Cruiserweight|Junior heavyweight', 'Light heavyweight', 'Super middleweight', 'Light middleweight|Super welterweight|Junior middleweight',
      'Light welterweight|Super lightweight|Junior welterweight', 'Super featherweight|Junior lightweight', 'Super bantamweight|Junior featherweight',
      'Super flyweight|Junior bantamweight', 'Light flyweight|Junior flyweight', 'Minimumweight|Strawweight|Mini flyweight|!rare',
      'Bridgerweight|Super cruiserweight|!rare', 'Light minimumweight|Atomweight|!rare'],
    decoys: ['Paperweight', 'Super heavyweight|Amateur only.', 'Catchweight|Agreed per fight, not a class.']
  },

  /* ---------------- UFC ---------------- */
  {
    id: 'ufc-subs', sport: 'ufc', kind: 'moves', difficulty: 2,
    title: 'Submission holds', hint: 'Chokes and locks',
    source: 'Wikipedia: Chokehold; Armlock; Leglock; Spinal lock; Submission (combat sports)', checked: CHECKED,
    answers: ['Rear-naked choke|Rear naked choke|RNC|!big', 'Armbar|Arm bar|!big', 'Guillotine|Guillotine choke|!big', 'Triangle choke|Triangle',
      'Kimura', 'Americana', 'Heel hook', 'Kneebar|Knee bar', 'D\'Arce choke|Darce|Brabo choke', 'Anaconda choke|Anaconda', 'Arm-triangle choke|Arm triangle',
      'Ezekiel choke|Ezekiel', 'Gogoplata|!rare', 'Omoplata', 'Twister|!rare', 'Calf slicer|Calf crusher|!rare', 'Peruvian necktie|!rare',
      'Von Flue choke|!rare', 'North-south choke|!rare', 'Neck crank', 'Ankle lock', 'Toe hold', 'Bulldog choke|!rare', 'Suloev stretch|!rare',
      'Can opener|!rare'],
    decoys: ['Sleeper hold|That\'s wrestling.', 'Full nelson', 'Headlock']
  },

  /* ---------------- NBA ---------------- */
  {
    id: 'nba-teams', sport: 'nba', kind: 'teams', difficulty: 1,
    title: 'Current NBA teams', hint: 'Nickname or city',
    source: 'Wikipedia: National Basketball Association (teams table)', checked: CHECKED,
    answers: ['Los Angeles Lakers|Lakers|LA Lakers|Los Angeles|!big', 'Boston Celtics|Celtics|Boston|!big', 'Chicago Bulls|Bulls|Chicago|!big',
      'Golden State Warriors|Warriors|Golden State|!big', 'Brooklyn Nets|Nets|Brooklyn', 'New York Knicks|Knicks|New York', 'Philadelphia 76ers|76ers|Sixers|Philadelphia',
      'Toronto Raptors|Raptors|Toronto', 'Cleveland Cavaliers|Cavaliers|Cavs|Cleveland', 'Detroit Pistons|Pistons|Detroit', 'Indiana Pacers|Pacers|Indiana',
      'Milwaukee Bucks|Bucks|Milwaukee', 'Atlanta Hawks|Hawks|Atlanta', 'Charlotte Hornets|Hornets|Charlotte', 'Miami Heat|Heat|Miami',
      'Orlando Magic|Magic|Orlando', 'Washington Wizards|Wizards|Washington', 'Denver Nuggets|Nuggets|Denver', 'Minnesota Timberwolves|Timberwolves|Wolves|Minnesota',
      'Oklahoma City Thunder|Thunder|OKC|Oklahoma City', 'Portland Trail Blazers|Trail Blazers|Blazers|Portland', 'Utah Jazz|Jazz|Utah',
      'LA Clippers|Clippers|Los Angeles', 'Phoenix Suns|Suns|Phoenix', 'Sacramento Kings|Kings|Sacramento', 'Dallas Mavericks|Mavericks|Mavs|Dallas',
      'Houston Rockets|Rockets|Houston', 'Memphis Grizzlies|Grizzlies|Memphis|!rare', 'New Orleans Pelicans|Pelicans|New Orleans|!rare',
      'San Antonio Spurs|Spurs|San Antonio'],
    decoys: ['Seattle SuperSonics|Moved to Oklahoma in 2008.', 'Vancouver Grizzlies|Long gone to Memphis.', 'New Jersey Nets|Brooklyn now.', 'Harlem Globetrotters|Not in the NBA.', 'Charlotte Bobcats|Hornets again since 2014.']
  },

  /* ---------------- NFL ---------------- */
  {
    id: 'nfl-sb', sport: 'nfl', kind: 'teams', difficulty: 2,
    title: 'Teams that have won the Super Bowl', hint: 'Nickname or city',
    source: 'Wikipedia: List of Super Bowl champions (through Super Bowl LX)', checked: CHECKED,
    answers: ['New England Patriots|Patriots|Pats|New England|!big', 'Pittsburgh Steelers|Steelers|Pittsburgh|!big', 'Kansas City Chiefs|Chiefs|Kansas City|!big',
      'San Francisco 49ers|49ers|Niners|San Francisco', 'Dallas Cowboys|Cowboys|Dallas', 'Green Bay Packers|Packers|Green Bay', 'New York Giants|Giants',
      'Denver Broncos|Broncos|Denver', 'Las Vegas Raiders|Raiders|Oakland Raiders|LA Raiders', 'Washington Commanders|Commanders|Redskins|Washington',
      'Indianapolis Colts|Colts|Baltimore Colts', 'Miami Dolphins|Dolphins|Miami', 'Baltimore Ravens|Ravens', 'Tampa Bay Buccaneers|Buccaneers|Bucs|Tampa Bay',
      'Los Angeles Rams|Rams|St Louis Rams', 'Seattle Seahawks|Seahawks|Seattle', 'New Orleans Saints|Saints|New Orleans|!rare', 'New York Jets|Jets|!rare',
      'Chicago Bears|Bears|Chicago|!rare', 'Philadelphia Eagles|Eagles|Philadelphia'],
    decoys: ['Buffalo Bills|Four finals in a row. Lost all four.', 'Minnesota Vikings|Four finals. None won.', 'Cincinnati Bengals', 'Atlanta Falcons|28–3. Lost.', 'Carolina Panthers', 'Detroit Lions']
  },

  /* ---------------- RUGBY ---------------- */
  {
    id: 'rugby-positions', sport: 'rugby', kind: 'rules', difficulty: 2,
    title: 'Rugby union positions', hint: 'Any name for any shirt',
    source: 'Wikipedia: Rugby union positions', checked: CHECKED,
    answers: ['Hooker|!big', 'Scrum-half|Scrum half|Half-back|!big', 'Fly-half|Fly half|Stand-off|Outside-half|Out-half|First five-eighth|!big',
      'Loosehead prop|Loosehead', 'Tighthead prop|Tighthead', 'Lock|Second row', 'Blindside flanker|Blindside', 'Openside flanker|Openside',
      'Number eight|Number 8|No 8|Eighthman', 'Inside centre|Second five-eighth', 'Outside centre', 'Wing|Winger|Left wing|Right wing', 'Full-back|Fullback'],
    decoys: ['Quarterback|Wrong sport.', 'Sweeper', 'Stand-in']
  },

  /* ---------------- GOLF ---------------- */
  {
    id: 'open-venues', sport: 'golf', kind: 'venues', difficulty: 3,
    title: 'Courses that have hosted The Open', hint: 'All fourteen count',
    source: 'Wikipedia: The Open Championship (venues; 14 courses)', checked: CHECKED,
    answers: ['St Andrews|Old Course|!big', 'Carnoustie', 'Royal Birkdale|Birkdale', 'Muirfield', 'Royal Troon|Troon', 'Royal St George\'s|Sandwich|St Georges',
      'Royal Liverpool|Hoylake', 'Royal Lytham & St Annes|Royal Lytham|Lytham', 'Turnberry', 'Royal Portrush|Portrush', 'Prestwick|!rare',
      'Musselburgh|!rare', 'Royal Cinque Ports|Deal|!rare', 'Prince\'s|Princes|!rare'],
    decoys: ['Gleneagles|Ryder Cup, not The Open.', 'Wentworth', 'The Belfry|Ryder Cup venue.', 'Augusta|Wrong side of the Atlantic.', 'Royal County Down']
  },

  /* ---------------- STRONGMAN ---------------- */
  {
    id: 'wsm-events', sport: 'strongman', kind: 'moves', difficulty: 2,
    title: 'World\'s Strongest Man events', hint: 'Commonly contested ones',
    source: 'Wikipedia: World\'s Strongest Man (competition format and commonly contested events)', checked: CHECKED,
    answers: ['Atlas Stones|Atlas stone|!big', 'Deadlift|Dead lift|!big', 'Farmer\'s Walk|Farmers walk|!big', 'Super Yoke|Yoke', 'Vehicle pull|Truck pull|Bus pull|Plane pull',
      'Loading medley|Loading race', 'Overhead press|Log press|Axle press', 'Fingal\'s Fingers|!rare', 'Power Stairs', 'Squat', 'Keg toss', 'Weight over bar|!rare',
      'Bar bending|!rare', 'Car carry|Car walk', 'Hercules Hold', 'Carry and drag', 'Husafell Stone', 'Duck walk|!rare', 'Caber toss|Log throw|Caber',
      'Tug of war|!rare', 'Pole pushing|!rare', 'Crucifix|!rare', 'Giant dumbbell press|Dumbbell press', 'Conan\'s Wheel|Basque circle|Stone circle|!rare',
      'Norse Hammers|!rare', 'Circus barbell|!rare'],
    decoys: ['Tyre flip|Big in gyms, not listed at WSM.', 'Bench press', 'Arm wrestling']
  },

  /* ---------------- ATHLETICS / OLYMPICS ---------------- */
  {
    id: 'decathlon', sport: 'athletics', kind: 'rules', difficulty: 1, short: true,
    title: 'Events in a decathlon', hint: 'Sudden death: there are ten',
    source: 'Wikipedia: Decathlon (men\'s order of events)', checked: CHECKED,
    answers: ['100 metres|100m|100 m|100|Hundred metres|!big', 'Long jump', 'Shot put|Shot', 'High jump', '400 metres|400m|400 m|400', '110 metres hurdles|110m hurdles|Hurdles|110 hurdles',
      'Discus|Discus throw', 'Pole vault|!rare', 'Javelin|Javelin throw', '1500 metres|1500m|1500 m|1500|!rare'],
    decoys: ['Triple jump|Not in the ten.', 'Hammer|Not in the ten.', '200 metres', 'Marathon']
  },
  {
    id: 'olympic-ball', sport: 'athletics', kind: 'rules', difficulty: 1,
    title: 'Olympic sports played with a ball', hint: 'Paris 2024 or LA 2028',
    source: 'Wikipedia: 2024 Summer Olympics; 2028 Summer Olympics (sports programme)', checked: CHECKED,
    answers: ['Football|Soccer|!big', 'Basketball|3x3 basketball|!big', 'Tennis|!big', 'Volleyball', 'Beach volleyball', 'Handball', 'Water polo', 'Table tennis|Ping pong',
      'Golf', 'Hockey|Field hockey', 'Rugby sevens|Rugby|Sevens', 'Baseball', 'Softball', 'Cricket', 'Lacrosse|!rare', 'Squash|!rare', 'Flag football|!rare',
      'Rhythmic gymnastics|!rare'],
    decoys: ['Badminton|Shuttlecock. Not a ball.', 'Polo|Not on the programme.', 'Bowls', 'Snooker', 'Netball']
  },

  /* ---------------- WINTER ---------------- */
  {
    id: 'winter-olympics', sport: 'winter', kind: 'rules', difficulty: 1,
    title: 'Winter Olympic sports', hint: 'As at Milano Cortina 2026',
    source: 'Wikipedia: 2026 Winter Olympics (16 disciplines)', checked: CHECKED,
    answers: ['Ice hockey|Hockey|!big', 'Curling|!big', 'Figure skating|Skating|!big', 'Alpine skiing|Downhill|Slalom|Skiing', 'Biathlon', 'Bobsleigh|Bobsled|Bob',
      'Cross-country skiing|Cross country', 'Freestyle skiing|Freestyle|Moguls', 'Luge', 'Nordic combined|!rare', 'Short track|Short-track speed skating',
      'Skeleton', 'Ski jumping', 'Ski mountaineering|Skimo|!rare', 'Snowboarding|Snowboard', 'Speed skating'],
    decoys: ['Bandy|Not on the programme.', 'Snowball fighting', 'Ice climbing|Demonstrated, not medalled.', 'Sled dog racing']
  },
  {
    id: 'skate-jumps', sport: 'winter', kind: 'moves', difficulty: 3, short: true,
    title: 'Figure skating jumps', hint: 'Sudden death: very few',
    source: 'Wikipedia: Figure skating jumps', checked: CHECKED,
    answers: ['Axel|!big', 'Lutz', 'Salchow', 'Toe loop|Toeloop', 'Flip', 'Loop|Rittberger', 'Euler|Half loop|Thoren|!rare', 'Waltz jump|Waltz|!rare'],
    decoys: ['Triple twist|Pairs lift.', 'Biellmann|That\'s a spin.', 'Camel|That\'s a spin.']
  },

  /* ---------------- SUMO ---------------- */
  {
    id: 'sumo-ranks', sport: 'sumo', kind: 'rules', difficulty: 3, short: true,
    title: 'Sumo ranks and divisions', hint: 'Sudden death: top to bottom',
    source: 'Wikipedia: Professional sumo divisions', checked: CHECKED,
    answers: ['Yokozuna|!big', 'Ozeki', 'Sekiwake', 'Komusubi', 'Maegashira', 'Makuuchi', 'Juryo', 'Makushita', 'Sandanme|!rare', 'Jonidan|!rare', 'Jonokuchi|!rare'],
    decoys: ['Rikishi|That\'s every wrestler.', 'Gyoji|That\'s the referee.', 'Mawashi|That\'s the belt.']
  },
  {
    id: 'kimarite', sport: 'sumo', kind: 'moves', difficulty: 3,
    title: 'Sumo winning techniques', hint: 'Official kimarite',
    source: 'Wikipedia: Kimarite (82 recognised techniques)', checked: CHECKED,
    answers: ['Yorikiri|!big', 'Oshidashi|!big', 'Hatakikomi', 'Tsukiotoshi', 'Uwatenage', 'Shitatenage', 'Yoritaoshi', 'Okuridashi', 'Hikiotoshi', 'Tsukidashi',
      'Sukuinage', 'Kotenage', 'Uchigake', 'Sotogake', 'Kirikaeshi|!rare', 'Ashitori|!rare', 'Izori|!rare', 'Tottari|!rare', 'Utchari', 'Kubinage', 'Katasukashi',
      'Okuritaoshi', 'Uwatedashinage', 'Shitatedashinage', 'Abisetaoshi|!rare', 'Oshitaoshi', 'Tsuridashi', 'Kimedashi', 'Komatasukui|!rare', 'Susoharai|!rare',
      'Ipponzeoi|!rare', 'Tasukizori|!rare', 'Sabaori|!rare', 'Harimanage|!rare', 'Nichonage|!rare'],
    decoys: ['Hakkeyoi|That\'s the shout.', 'Chanko|That\'s the stew.', 'Shiko|That\'s the stamp.', 'Tachiai|That\'s the charge.']
  },

  /* ---------------- WRESTLING ---------------- */
  {
    id: 'wrestling-moves', sport: 'wrestling', kind: 'moves', difficulty: 2,
    title: 'Pro wrestling moves', hint: 'Generic names, not finishers\' nicknames',
    source: 'Wikipedia: Professional wrestling throws / holds / strikes / aerial techniques; Suplex', checked: CHECKED,
    answers: ['Suplex|!big', 'Piledriver|!big', 'Body slam|Bodyslam|!big', 'German suplex', 'DDT', 'Powerbomb', 'Clothesline', 'Lariat', 'Dropkick', 'Moonsault',
      'Chokeslam', 'Spear', 'Figure-four leglock|Figure four|Figure-four', 'Sharpshooter', 'Boston crab', 'Sleeper hold|Sleeper', 'Shooting star press',
      'Frog splash', 'Elbow drop', 'Leg drop', 'Hurricanrana|Huracanrana', 'Cutter', 'Neckbreaker', 'Backbreaker', 'Bulldog', 'Crossface', 'Camel clutch',
      'Irish whip', 'Superkick', 'Enzuigiri|Enzuigeri|!rare', 'Senton', 'Stunner', 'Samoan drop|!rare', 'Atomic drop|!rare', 'Crossbody|Diving crossbody'],
    decoys: ['Rear-naked choke|That\'s MMA.', 'Haymaker', 'Uppercut']
  },

  /* ---------------- ADDED 17 DECEMBER 2026 ---------------- */
  {
    id: 'pl-clubs', sport: 'football', kind: 'teams', difficulty: 1,
    title: 'Clubs that have played in the Premier League', hint: 'Any season since 1992',
    source: 'Wikipedia: List of Premier League clubs (to 2025-26)', checked: CHECKED2,
    answers: ['Arsenal|Gunners|!big', 'Chelsea|!big', 'Liverpool|!big', 'Manchester United|Man United|Man Utd|!big', 'Manchester City|Man City|!big',
      'Tottenham Hotspur|Tottenham|Spurs|!big', 'Everton', 'Newcastle United|Newcastle', 'Aston Villa|Villa', 'West Ham United|West Ham',
      'Leeds United|Leeds', 'Southampton', 'Leicester City|Leicester', 'Crystal Palace|Palace', 'Fulham', 'Brentford', 'Brighton & Hove Albion|Brighton',
      'Wolverhampton Wanderers|Wolves|Wolverhampton', 'Nottingham Forest|Forest', 'Bournemouth|AFC Bournemouth', 'Burnley', 'Sunderland', 'Middlesbrough|Boro',
      'Blackburn Rovers|Blackburn', 'Bolton Wanderers|Bolton', 'Norwich City|Norwich', 'Watford', 'Stoke City|Stoke', 'West Bromwich Albion|West Brom|WBA',
      'Ipswich Town|Ipswich', 'Sheffield United|Sheff Utd', 'Sheffield Wednesday|Sheff Wed', 'Coventry City|Coventry', 'Derby County|Derby',
      'Birmingham City|Birmingham', 'Charlton Athletic|Charlton', 'Portsmouth|Pompey', 'Queens Park Rangers|QPR', 'Reading', 'Wigan Athletic|Wigan',
      'Wimbledon|Crazy Gang', 'Hull City|Hull', 'Swansea City|Swansea', 'Luton Town|Luton|!rare', 'Cardiff City|Cardiff|!rare',
      'Huddersfield Town|Huddersfield|!rare', 'Bradford City|Bradford|!rare', 'Oldham Athletic|Oldham|!rare', 'Barnsley|!rare', 'Blackpool|!rare',
      'Swindon Town|Swindon|!rare'],
    decoys: ['Leyton Orient|Never made it.', 'Millwall|Never in the Premier League.', 'Preston North End|Not since it began.', 'Glasgow Rangers|Wrong league entirely.',
      'Bristol City|Not yet.', 'MK Dons|No.']
  },
  {
    id: 'ballon-dor', sport: 'football', kind: 'winners', difficulty: 2, people: true,
    title: 'Men\'s Ballon d\'Or winners', hint: '1956 to now',
    source: 'Wikipedia: Ballon d\'Or (to 2026; older years from the page summary)', checked: CHECKED2,
    answers: ['Lionel Messi|Leo Messi|!big', 'Cristiano Ronaldo|CR7|!big', 'Zinedine Zidane|Zizou|!big', 'Ronaldo|R9|Ronaldo Nazario|Brazilian Ronaldo',
      'Ronaldinho', 'Kaka', 'Luka Modric', 'Karim Benzema', 'Rodri|Rodrigo Hernandez', 'Ousmane Dembele', 'Harry Kane', 'Michael Owen', 'Luis Figo',
      'Rivaldo', 'Andriy Shevchenko|Sheva', 'Pavel Nedved', 'Fabio Cannavaro', 'Johan Cruyff|Cruijff', 'Franz Beckenbauer|Der Kaiser',
      'Michel Platini', 'Marco van Basten', 'Ruud Gullit', 'Kevin Keegan', 'George Best', 'Bobby Charlton', 'Denis Law', 'Stanley Matthews',
      'Eusebio', 'Alfredo Di Stefano', 'Gerd Muller', 'Paolo Rossi', 'Roberto Baggio', 'George Weah', 'Lothar Matthaus', 'Karl-Heinz Rummenigge',
      'Hristo Stoichkov', 'Jean-Pierre Papin|JPP', 'Matthias Sammer|!rare', 'Igor Belanov|!rare', 'Oleg Blokhin|!rare', 'Allan Simonsen|!rare',
      'Lev Yashin|!rare', 'Josef Masopust|!rare', 'Omar Sivori|!rare', 'Florian Albert|!rare', 'Gianni Rivera|!rare', 'Raymond Kopa|!rare',
      'Luis Suarez Miramontes|Luis Suarez|!rare'],
    decoys: ['Thierry Henry|Never won it.', 'Xavi|Third, twice.', 'Andres Iniesta|Second in 2010.', 'Paolo Maldini|Never.', 'Diego Maradona|Not eligible in his prime.',
      'Pele|Not eligible at the time.', 'Mohamed Salah|Not yet.', 'Kylian Mbappe|Not yet.', 'Erling Haaland|Not yet.']
  },
  {
    id: 'f1-constructors', sport: 'f1', kind: 'teams', difficulty: 2,
    title: 'F1 Constructors\' champions', hint: 'Teams, since 1958',
    source: 'Wikipedia: List of Formula One World Constructors\' Champions', checked: CHECKED2,
    answers: ['Ferrari|Scuderia Ferrari|!big', 'McLaren|!big', 'Mercedes|!big', 'Red Bull|Red Bull Racing|!big', 'Williams', 'Lotus|Team Lotus',
      'Brabham', 'Renault', 'Benetton', 'Brawn|Brawn GP', 'Cooper', 'Tyrrell', 'Vanwall|!rare', 'BRM|British Racing Motors|!rare', 'Matra|!rare'],
    decoys: ['Aston Martin|Not yet.', 'Jordan|Never.', 'Sauber|Never.', 'Ligier|Never.', 'Alpine|Not as Alpine.', 'Toyota|Never.', 'Honda|Engines, not a title as a team.']
  },
  {
    id: 'test-nations', sport: 'cricket', kind: 'countries', difficulty: 1, short: true,
    title: 'Test-playing nations', hint: 'Sudden death: just twelve',
    source: 'Wikipedia: Test cricket (full members)', checked: CHECKED2,
    answers: ['England|!big', 'Australia|!big', 'India|!big', 'South Africa', 'New Zealand', 'Pakistan', 'West Indies|Windies', 'Sri Lanka',
      'Bangladesh', 'Zimbabwe', 'Ireland|!rare', 'Afghanistan|!rare'],
    decoys: ['Scotland|Not a Test nation.', 'Netherlands|ODIs only.', 'Kenya|Never had Test status.', 'Nepal', 'USA|Not Test status.', 'Wales|Plays as England.']
  },
  {
    id: 'masters', sport: 'golf', kind: 'winners', difficulty: 2, people: true,
    title: 'Masters champions since 1980', hint: 'Green jackets',
    source: 'Wikipedia: List of Masters Tournament champions (to 2026)', checked: CHECKED2,
    answers: ['Tiger Woods|Tiger|!big', 'Rory McIlroy|Rory|!big', 'Phil Mickelson|Lefty', 'Scottie Scheffler', 'Jack Nicklaus|Golden Bear', 'Nick Faldo',
      'Seve Ballesteros|Seve', 'Jon Rahm', 'Jordan Spieth', 'Hideki Matsuyama', 'Dustin Johnson|DJ', 'Sergio Garcia', 'Adam Scott', 'Bubba Watson',
      'Patrick Reed', 'Danny Willett', 'Bernhard Langer', 'Jose Maria Olazabal|Ollie', 'Ben Crenshaw', 'Fred Couples|Boom Boom', 'Ian Woosnam|Woosie',
      'Sandy Lyle', 'Vijay Singh', 'Tom Watson', 'Mark O\'Meara', 'Zach Johnson', 'Angel Cabrera', 'Charl Schwartzel', 'Trevor Immelman|!rare',
      'Mike Weir|!rare', 'Larry Mize|!rare', 'Craig Stadler|The Walrus|!rare'],
    decoys: ['Greg Norman|Close, many times. Never.', 'Colin Montgomerie|Never won a major.', 'Ernie Els|Never won the Masters.', 'Justin Rose|Runner-up.',
      'Lee Westwood|Never.', 'Arnold Palmer|Before 1980.', 'Brooks Koepka|Not the Masters.']
  },
  {
    id: 'rwc-nations', sport: 'rugby', kind: 'countries', difficulty: 2,
    title: 'Nations that have played at a Rugby World Cup', hint: 'Men\'s finals, 1987 to 2023',
    source: 'Wikipedia: Rugby World Cup (qualification results table)', checked: CHECKED2,
    answers: ['New Zealand|All Blacks|!big', 'South Africa|Springboks|!big', 'England|!big', 'Australia|Wallabies|!big', 'France', 'Wales', 'Ireland',
      'Scotland', 'Argentina|Pumas', 'Italy', 'Fiji', 'Samoa|Western Samoa', 'Tonga', 'Japan|Brave Blossoms', 'Georgia', 'Canada', 'United States|USA|USA Eagles',
      'Romania', 'Uruguay', 'Namibia', 'Portugal|!rare', 'Russia|!rare', 'Chile|!rare', 'Spain|!rare', 'Ivory Coast|Cote d\'Ivoire|!rare', 'Zimbabwe|!rare'],
    decoys: ['Germany|Never qualified.', 'Hong Kong|Not before 2027.', 'Kenya|Sevens, not the World Cup.', 'Netherlands|Never.', 'Belgium|Never.']
  },
  {
    id: 'nfl-teams', sport: 'nfl', kind: 'teams', difficulty: 1,
    title: 'Current NFL teams', hint: 'Nickname or city',
    source: 'Wikipedia: National Football League (teams)', checked: CHECKED2,
    answers: ['Dallas Cowboys|Cowboys|Dallas|!big', 'Kansas City Chiefs|Chiefs|Kansas City|!big', 'New England Patriots|Patriots|Pats|New England|!big',
      'Green Bay Packers|Packers|Green Bay|!big', 'Buffalo Bills|Bills|Buffalo', 'Miami Dolphins|Dolphins|Miami', 'New York Jets|Jets', 'Baltimore Ravens|Ravens|Baltimore',
      'Cincinnati Bengals|Bengals|Cincinnati', 'Cleveland Browns|Browns|Cleveland', 'Pittsburgh Steelers|Steelers|Pittsburgh', 'Houston Texans|Texans|Houston',
      'Indianapolis Colts|Colts|Indianapolis', 'Jacksonville Jaguars|Jaguars|Jags|Jacksonville', 'Tennessee Titans|Titans|Tennessee',
      'Denver Broncos|Broncos|Denver', 'Las Vegas Raiders|Raiders|Las Vegas', 'Los Angeles Chargers|Chargers', 'New York Giants|Giants',
      'Philadelphia Eagles|Eagles|Philadelphia', 'Washington Commanders|Commanders|Washington', 'Chicago Bears|Bears|Chicago', 'Detroit Lions|Lions|Detroit',
      'Minnesota Vikings|Vikings|Minnesota', 'Atlanta Falcons|Falcons|Atlanta', 'Carolina Panthers|Panthers|Carolina', 'New Orleans Saints|Saints|New Orleans',
      'Tampa Bay Buccaneers|Buccaneers|Bucs|Tampa Bay', 'Arizona Cardinals|Cardinals|Arizona', 'Los Angeles Rams|Rams', 'San Francisco 49ers|49ers|Niners|San Francisco',
      'Seattle Seahawks|Seahawks|Seattle'],
    decoys: ['Oakland Raiders|Las Vegas now.', 'St. Louis Rams|Back in LA.', 'Washington Redskins|Renamed.', 'Houston Oilers|Now the Titans.', 'London Monarchs|Wrong league.']
  },
  {
    id: 'ali-losses', sport: 'boxing', kind: 'winners', difficulty: 3, short: true, people: true,
    title: 'Boxers who beat Muhammad Ali', hint: 'Sudden death: only five',
    source: 'Wikipedia: Muhammad Ali (professional record: 56 wins, 5 losses)', checked: CHECKED2,
    answers: ['Joe Frazier|Smokin Joe|!big', 'Ken Norton', 'Leon Spinks', 'Larry Holmes', 'Trevor Berbick|!rare'],
    decoys: ['George Foreman|Lost to Ali in Zaire.', 'Sonny Liston|Lost to Ali. Twice.', 'Henry Cooper|Put him down, but lost.', 'Michael Spinks|Wrong Spinks.',
      'Jimmy Ellis|Lost to Ali.', 'Ernie Terrell|Lost to Ali.']
  },
  {
    id: 'summer-hosts', sport: 'athletics', kind: 'countries', difficulty: 2,
    title: 'Countries that have hosted the Summer Olympics', hint: 'Up to 2024',
    source: 'Wikipedia: List of Olympic Games host cities', checked: CHECKED2,
    answers: ['United States|USA|America|!big', 'United Kingdom|Great Britain|UK|Britain|England|!big', 'France|!big', 'Greece', 'Australia', 'Germany|West Germany',
      'Japan', 'China', 'Spain', 'Italy', 'Canada', 'Mexico', 'Brazil', 'South Korea|Korea', 'Soviet Union|USSR|Russia', 'Sweden', 'Belgium|!rare',
      'Netherlands|Holland|!rare', 'Finland|!rare'],
    decoys: ['Argentina|Bid, never hosted.', 'South Africa|Never.', 'Turkey|Bid five times.', 'India|Not yet.', 'Qatar|Not yet.', 'Norway|Winter only.']
  },
  {
    id: 'winter-hosts', sport: 'winter', kind: 'venues', difficulty: 2,
    title: 'Winter Olympic host cities', hint: '1924 to 2026',
    source: 'Wikipedia: List of Olympic Games host cities', checked: CHECKED2,
    answers: ['Vancouver|!big', 'Sochi|!big', 'Beijing', 'Turin|Torino', 'Salt Lake City|Salt Lake', 'Nagano', 'Lillehammer', 'Calgary', 'Sarajevo',
      'Lake Placid', 'Innsbruck', 'Grenoble', 'Sapporo', 'Albertville', 'Oslo', 'PyeongChang|Pyeongchang', 'Milan|Milano', 'Cortina d\'Ampezzo|Cortina',
      'St. Moritz|St Moritz|Saint Moritz|!rare', 'Chamonix|!rare', 'Squaw Valley|Olympic Valley|!rare', 'Garmisch-Partenkirchen|Garmisch|!rare'],
    decoys: ['Aspen|Never.', 'Zermatt|Never.', 'Davos|Never.', 'Whistler|Hosted events for Vancouver.', 'Val d\'Isere|Events, not the host city.', 'Lahti|Bid many times.']
  },
  {
    id: 'yokozuna', sport: 'sumo', kind: 'winners', difficulty: 3, people: true,
    title: 'Yokozuna since 1950', hint: 'Grand champions, by ring name',
    source: 'Wikipedia: List of yokozuna (to 2025; later names from the page summary)', checked: CHECKED2,
    answers: ['Hakuho|!big', 'Akebono|!big', 'Chiyonofuji|The Wolf|!big', 'Asashoryu', 'Takanohana', 'Musashimaru', 'Taiho', 'Kitanoumi', 'Wakanohana',
      'Terunofuji', 'Kakuryu', 'Harumafuji', 'Kisenosato', 'Hoshoryu', 'Onosato', 'Hokutoumi', 'Asahifuji', 'Onokuni', 'Wajima', 'Kashiwado',
      'Tochinishiki', 'Tamanoumi', 'Kitanofuji', 'Kotozakura', 'Futahaguro|!rare', 'Takanosato|!rare', 'Mienoumi|!rare', 'Sadanoyama|!rare',
      'Tochinoumi|!rare', 'Asashio|!rare', 'Yoshibayama|!rare', 'Kagamisato|!rare', 'Chiyonoyama|!rare'],
    decoys: ['Konishiki|Reached ozeki, never yokozuna.', 'Kotooshu|Ozeki only.', 'Baruto|Ozeki only.', 'Takakeisho|Ozeki only.', 'Kaio|Ozeki only.']
  },
  {
    id: 'wsm-winners', sport: 'strongman', kind: 'winners', difficulty: 2, people: true,
    title: 'World\'s Strongest Man winners', hint: '1977 to 2026',
    source: 'Wikipedia: World\'s Strongest Man (winners; later years from the page summary)', checked: CHECKED2,
    answers: ['Eddie Hall|The Beast|!big', 'Hafthor Bjornsson|Thor|The Mountain|Hafthor Julius Bjornsson|!big', 'Mariusz Pudzianowski|Pudzian|!big',
      'Brian Shaw', 'Zydrunas Savickas|Big Z', 'Tom Stoltman|Albatross', 'Mitchell Hooper', 'Geoff Capes', 'Jon Pall Sigmarsson', 'Magnus Ver Magnusson',
      'Bill Kazmaier', 'Martins Licis', 'Oleksii Novikov', 'Rayno Nel', 'Phil Pfister', 'Gary Taylor', 'Jamie Reeves', 'Jouko Ahola',
      'Magnus Samuelsson', 'Bruce Wilhelm|!rare', 'Don Reinhoudt|!rare', 'Ted van der Parre|!rare', 'Janne Virtanen|!rare', 'Svend Karlsen|!rare',
      'Vasyl Virastyuk|!rare'],
    decoys: ['Luke Stoltman|Wrong Stoltman.', 'Brian Bostwick|No.', 'Terry Hollands|Third, twice.', 'Laurence Shahlaei|Never won.', 'Arnold Schwarzenegger|Bodybuilding.']
  },
  {
    id: 'royal-rumble', sport: 'wrestling', kind: 'winners', difficulty: 2, people: true,
    title: 'Men\'s Royal Rumble winners', hint: 'Over the top rope, 1988 to 2026',
    source: 'Wikipedia: Royal Rumble (winners; 2004 on from the page summary)', checked: CHECKED2,
    answers: ['Stone Cold Steve Austin|Stone Cold|Steve Austin|!big', 'Hulk Hogan|Hogan|!big', 'The Rock|Rock|Dwayne Johnson|!big', 'John Cena|!big',
      'Shawn Michaels|HBK', 'Triple H|HHH', 'Brock Lesnar', 'Batista', 'Randy Orton', 'Edge', 'Roman Reigns', 'Cody Rhodes', 'The Undertaker|Undertaker',
      'Rey Mysterio', 'Ric Flair', 'Bret Hart', 'Lex Luger', 'Seth Rollins', 'Drew McIntyre', 'Sheamus', 'Yokozuna', 'Jey Uso', 'Shinsuke Nakamura',
      'Alberto Del Rio', 'Mr. McMahon|Vince McMahon|Mr McMahon', 'Chris Benoit', 'Jim Duggan|Hacksaw Jim Duggan|Hacksaw|!rare', 'Big John Studd|John Studd|!rare'],
    decoys: ['Kane|Most eliminations, never won.', 'The Ultimate Warrior|Never won.', 'Andre the Giant|Never won.', 'Daniel Bryan|Never won it.', 'CM Punk|Not yet.']
  },
  {
    id: 'snooker-147', sport: 'snooker', kind: 'winners', difficulty: 3, people: true,
    title: 'Players who\'ve made an official 147', hint: 'Maximum breaks in professional events',
    source: 'Wikipedia: List of maximum breaks (to 19 Nov 2026; pre-2021 names from the page summary)', checked: CHECKED2,
    answers: ['Ronnie O\'Sullivan|The Rocket|!big', 'Stephen Hendry|!big', 'John Higgins|!big', 'Judd Trump|!big', 'Steve Davis|Interesting', 'Mark Selby|Jester from Leicester',
      'Neil Robertson', 'Shaun Murphy', 'Ding Junhui|Ding', 'Stuart Bingham|Ball-Run', 'Mark Williams', 'Mark Allen', 'Kyren Wilson', 'Jimmy White|Whirlwind',
      'Ali Carter|Captain', 'Luca Brecel', 'Barry Hawkins', 'Jack Lisowski', 'Thepchaiya Un-Nooh', 'Ken Doherty', 'Graeme Dott', 'Stephen Maguire',
      'Marco Fu', 'Peter Ebdon', 'Ryan Day', 'Gary Wilson', 'Tom Ford', 'Zhao Xintong', 'Wu Yize', 'Si Jiahui', 'Zhang Anda', 'Hossein Vafaei',
      'Jak Jones', 'Chris Wakelin', 'Matthew Selt', 'Robert Milkins', 'Ricky Walden', 'Liang Wenbo', 'Xiao Guodong', 'Matthew Stevens', 'David Gilbert',
      'Joe O\'Connor', 'Martin Gould', 'Michael Holt', 'Jackson Page', 'Zhou Yuelong', 'Fan Zhengyi', 'Noppon Saengkham',
      'Cliff Thorburn|Grinder|!rare', 'Kirk Stevens|!rare', 'Willie Thorne|!rare', 'Tony Meo|!rare', 'Tony Drago|!rare', 'John Parrott|!rare',
      'James Wattana|!rare', 'Alain Robidoux|!rare', 'John Rea|!rare', 'Mink Nutcharut|!rare', 'Liam Pullen|!rare', 'Sean O\'Sullivan|!rare',
      'Fergal O\'Brien|!rare', 'Andy Hicks|!rare', 'Jamie Cope|!rare', 'Barry Pinches|!rare', 'Mike Dunn|!rare', 'Kurt Maflin|!rare',
      'Dechawat Poomjaeng|!rare', 'Cao Yupeng|!rare', 'Aditya Mehta|!rare', 'Ben Woollaston|!rare', 'Mark Davis|!rare', 'Zak Surety|!rare',
      'Liam Highfield|!rare', 'Chang Bingyu|!rare', 'Aaron Hill|!rare', 'Xu Si|!rare', 'Marcus Campbell|!rare', 'Andrew Higginson|!rare'],
    decoys: ['Alex Higgins|Never made one in competition.', 'Dennis Taylor|Never.', 'Joe Davis|Exhibition only, 1955.', 'John Spencer|Not ratified.', 'Ray Reardon|Never.']
  },
  {
    id: 'atp-no1', sport: 'tennis', kind: 'winners', difficulty: 2, people: true,
    title: 'Men who\'ve been ATP world No. 1', hint: 'Singles, since 1973',
    source: 'Wikipedia: List of ATP number 1 ranked singles tennis players (to 14 Dec 2026)', checked: CHECKED2,
    answers: ['Roger Federer|Fed|!big', 'Rafael Nadal|Rafa|!big', 'Novak Djokovic|Nole|!big', 'Andy Murray|!big', 'Carlos Alcaraz', 'Jannik Sinner',
      'Pete Sampras|Pistol Pete', 'Andre Agassi', 'Bjorn Borg', 'John McEnroe|Mac|Superbrat', 'Jimmy Connors', 'Ivan Lendl', 'Boris Becker|Boom Boom',
      'Stefan Edberg', 'Lleyton Hewitt|Rusty', 'Andy Roddick|A-Rod', 'Daniil Medvedev', 'Alexander Zverev|Sascha Zverev', 'Mats Wilander', 'Jim Courier',
      'Marat Safin', 'Gustavo Kuerten|Guga', 'Juan Carlos Ferrero', 'Ilie Nastase|Nasty|!rare', 'John Newcombe|!rare', 'Thomas Muster|!rare',
      'Marcelo Rios|!rare', 'Carlos Moya|!rare', 'Yevgeny Kafelnikov|!rare', 'Patrick Rafter|Pat Rafter|!rare'],
    decoys: ['Goran Ivanisevic|Reached No. 2.', 'Tim Henman|Reached No. 4.', 'Stan Wawrinka|Reached No. 3.', 'Michael Chang|Reached No. 2.',
      'Juan Martin del Potro|Reached No. 3.', 'Arthur Ashe|Before the rankings counted.', 'Rod Laver|Before the rankings.']
  },

  /* ---------------- ODD BRITISH ---------------- */
  {
    id: 'odd-british', sport: 'oddball', kind: 'venues', difficulty: 2,
    title: 'Odd British contests', hint: 'Name the event',
    source: 'Wikipedia: Cooper\'s Hill Cheese-Rolling; Bog snorkelling; Worm charming; Gurn; Toe wrestling; Shin-kicking; Conkers; Black pudding; Wife-carrying; Stone skipping; Bottle-kicking; Pancake race; Royal Shrovetide Football; Haxey Hood; Man versus Horse Marathon; Poohsticks; Lawn mower racing; Dwile flonking; Cornish hurling', checked: CHECKED,
    answers: ['Cheese rolling|Cheese-rolling|Coopers Hill|!big', 'Bog snorkelling|Bog snorkeling|!big', 'Worm charming|!big', 'Gurning', 'Toe wrestling',
      'Shin kicking|Shin-kicking', 'Conkers|World Conker Championships|Conker', 'Black pudding throwing|Black pudding', 'Wife carrying', 'Stone skimming|Stone skipping',
      'Bottle kicking|Hallaton bottle kicking', 'Pancake race|Pancake racing', 'Shrovetide football|Royal Shrovetide|Ashbourne',
      'Haxey Hood|!rare', 'Man versus Horse|Man vs Horse|Man v Horse', 'Poohsticks|Pooh sticks', 'Lawnmower racing|Lawn mower racing', 'Dwile flonking|!rare',
      'Hurling the Silver Ball|Silver ball|!rare'],
    decoys: ['Morris dancing|Not a contest.', 'Bog standard', 'Welly wanging|Real, but not on our list. Yet.', 'Caber toss|That\'s a Highland Games event.']
  }
  ];

  const api = { SPORTS, CATEGORIES, CHECKED };
  if (typeof module !== 'undefined' && module.exports) {
    // written out one by one, so a bundler (the Cloudflare build) can follow them
    CATEGORIES.push(...require('./categories2.js'), ...require('./categories3.js'), ...require('./categories4.js'), ...require('./categories5.js'), ...require('./categories6.js'),
      ...require('./categories7.js'), ...require('./categories8.js'), ...require('./categories9.js'), ...require('./categories10.js'));
    module.exports = api;
  }
  else root.AT_DATA = api;
})(typeof window !== 'undefined' ? window : globalThis);
