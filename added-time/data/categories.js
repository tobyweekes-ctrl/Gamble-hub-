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
    cycling:   { name: 'Cycling',       niche: true  },
    athletics: { name: 'Athletics',     niche: false },
    winter:    { name: 'Winter sports', niche: true  },
    sumo:      { name: 'Sumo',          niche: true  },
    wrestling: { name: 'Wrestling',     niche: true  },
    esports:   { name: 'Esports',       niche: true  },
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

  /* ---------------- CYCLING ---------------- */
  {
    id: 'tdf-winners', sport: 'cycling', kind: 'winners', difficulty: 2, people: true,
    title: 'Tour de France winners since 1986', hint: 'Official winners only',
    source: 'Wikipedia: List of Tour de France general classification winners (through 2026)', checked: CHECKED,
    answers: ['Tadej Pogacar|Pogi|!big', 'Chris Froome|!big', 'Miguel Indurain|Big Mig|!big', 'Bradley Wiggins|Wiggo', 'Geraint Thomas|G', 'Jonas Vingegaard',
      'Alberto Contador', 'Greg LeMond', 'Vincenzo Nibali|The Shark', 'Cadel Evans', 'Egan Bernal', 'Marco Pantani|Il Pirata', 'Jan Ullrich',
      'Bjarne Riis|!rare', 'Carlos Sastre|!rare', 'Andy Schleck|!rare', 'Oscar Pereiro|!rare', 'Stephen Roche|!rare', 'Pedro Delgado|Perico|!rare'],
    decoys: ['Lance Armstrong|Stripped.', 'Floyd Landis|Disqualified.', 'Mark Cavendish|Sprinter. Never the yellow at the end.', 'Remco Evenepoel|Second in 2026.', 'Fränk Schleck|Wrong Schleck.']
  },
  {
    id: 'monuments', sport: 'cycling', kind: 'venues', difficulty: 3, short: true,
    title: 'Cycling\'s five Monuments', hint: 'Sudden death: just five',
    source: 'Wikipedia: Cycling monument', checked: CHECKED,
    answers: ['Paris-Roubaix|Roubaix|Hell of the North|!big', 'Tour of Flanders|Ronde van Vlaanderen|Flanders|Ronde', 'Milan-San Remo|Milano-Sanremo|San Remo|Sanremo',
      'Liege-Bastogne-Liege|Liege|La Doyenne', 'Il Lombardia|Giro di Lombardia|Lombardia|Tour of Lombardy|!rare'],
    decoys: ['Strade Bianche|Some want it to be the sixth. It isn\'t.', 'Amstel Gold', 'Gent-Wevelgem', 'Fleche Wallonne']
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

  /* ---------------- ESPORTS ---------------- */
  {
    id: 'lol-worlds', sport: 'esports', kind: 'teams', difficulty: 3, short: true,
    title: 'League of Legends world champion teams', hint: 'Sudden death: only ten',
    source: 'Wikipedia: League of Legends World Championship (through 2026)', checked: CHECKED,
    answers: ['T1|SK Telecom T1|SKT|!big', 'Gen.G|Samsung Galaxy|Samsung White|Samsung|Gen G', 'Fnatic', 'Invictus Gaming|IG', 'FunPlus Phoenix|FPX',
      'Damwon Gaming|DWG|DWG KIA|Dplus KIA|Damwon', 'Edward Gaming|EDG', 'DRX|Kiwoom DRX', 'Bilibili Gaming|BLG|Bilibili', 'Taipei Assassins|TPA|!rare'],
    decoys: ['G2 Esports|Runner-up 2019.', 'Royal Never Give Up', 'KT Rolster|Runner-up 2025.', 'Cloud9', 'Team Liquid']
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
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AT_DATA = api;
})(typeof window !== 'undefined' ? window : globalThis);
