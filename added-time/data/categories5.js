/* Added Time: more football (added 17 December 2026). Same format as categories.js.
   Every list was read from the source page named on it, on 17 Dec 2026, and taken whole from that page's table or list
   (nothing added from memory). Nicknames and other spellings are accepted as aliases only. */
(function (root) {
  const C = '2026-12-17';
  const LIST = [
  {
    id: 'fb-wc-boot', sport: 'football', kind: 'winners', difficulty: 3, people: true,
    title: "World Cup Golden Boot winners", hint: "Top scorer at a men's World Cup, 1930 to 2026",
    source: "Wikipedia: FIFA World Cup awards (Top goalscorer table, read 17 Dec 2026; 2026: Kylian Mbappé)", checked: C,
    answers: ["Kylian Mbappe|Mbappe|!big", "Harry Kane|!big", "Ronaldo|Ronaldo Nazario|R9|!big", "Gary Lineker|!big", "Miroslav Klose", "Thomas Muller",
      "James Rodriguez", "Davor Suker", "Gerd Muller|Der Bomber", "Eusebio", "Paolo Rossi", "Mario Kempes", "Salvatore Schillaci|Toto Schillaci",
      "Hristo Stoichkov", "Oleg Salenko|!rare", "Just Fontaine", "Garrincha", "Grzegorz Lato|!rare", "Sandor Kocsis|!rare", "Leonidas|!rare",
      "Ademir|!rare", "Guillermo Stabile|!rare", "Oldrich Nejedly|!rare", "Florian Albert|!rare", "Valentin Ivanov|!rare", "Vava|!rare",
      "Drazan Jerkovic|!rare", "Leonel Sanchez|!rare"],
    decoys: ["Lionel Messi|Seven in 2022, eight in 2026. Second both times.", "Pele|Never top scorer.", "Diego Maradona|Never top scorer.", "David Villa", "Erling Haaland"]
  },
  {
    id: 'fb-pl-bosses', sport: 'football', kind: 'people', difficulty: 2, people: true,
    title: "Managers who've won the Premier League", hint: "Since 1992-93",
    source: "Wikipedia: List of Premier League managers (title-winning managers table, read 17 Dec 2026; 2025-26: Mikel Arteta)", checked: C,
    answers: ["Alex Ferguson|Sir Alex|Fergie|!big", "Pep Guardiola|Pep|!big", "Jose Mourinho|The Special One|!big", "Arsene Wenger|!big", "Jurgen Klopp",
      "Arne Slot", "Mikel Arteta", "Carlo Ancelotti", "Antonio Conte", "Roberto Mancini", "Manuel Pellegrini", "Claudio Ranieri|Tinkerman",
      "Kenny Dalglish|King Kenny|!rare"],
    decoys: ["Rafael Benitez|Never won it.", "Harry Redknapp|Never won it.", "Mauricio Pochettino|Close, never won it.", "Kevin Keegan|Famously didn't.", "Ruud Gullit"]
  },
  {
    id: 'fb-pfa', sport: 'football', kind: 'winners', difficulty: 3, people: true,
    title: "PFA Players' Player of the Year winners", hint: "Men's award, since 1973-74",
    source: "Wikipedia: PFA Players' Player of the Year (winners table, read 17 Dec 2026; 2025-26: Bruno Fernandes)", checked: C,
    answers: ["Cristiano Ronaldo|!big", "Thierry Henry|!big", "Mohamed Salah|Mo Salah|!big", "Steven Gerrard|Stevie G", "Wayne Rooney", "Alan Shearer",
      "Eric Cantona|King Eric", "Kevin De Bruyne|KDB", "Virgil van Dijk", "Erling Haaland", "Phil Foden", "Bruno Fernandes", "Gareth Bale",
      "Luis Suarez", "Eden Hazard", "Riyad Mahrez", "N'Golo Kante|Ngolo Kante", "Robin van Persie|RVP", "Ryan Giggs", "John Terry",
      "Ruud van Nistelrooy", "Roy Keane", "Dennis Bergkamp", "David Ginola", "Teddy Sheringham", "Les Ferdinand|Sir Les", "Gary Lineker",
      "Ian Rush", "Kenny Dalglish", "Kevin Keegan", "John Barnes", "Mark Hughes|Sparky", "David Platt", "Paul McGrath", "Gary Pallister|!rare",
      "Peter Reid|!rare", "Clive Allen|!rare", "John Wark|!rare", "Terry McDermott|!rare", "Liam Brady|!rare", "Peter Shilton",
      "Andy Gray|!rare", "Pat Jennings|!rare", "Colin Todd|!rare", "Norman Hunter|!rare"],
    decoys: ["Frank Lampard|Never won the players' vote.", "Paul Scholes|Never won it.", "Sergio Aguero|Never won it.", "Didier Drogba|Never won it.", "Harry Kane|Never won it."]
  },
  {
    id: 'fb-star-clubs', sport: 'football', kind: 'teams', difficulty: 2,
    title: "Clubs that Ronaldo, Beckham or Zlatan played for", hint: "Cristiano Ronaldo, David Beckham or Zlatan Ibrahimovic. Senior clubs, loans count",
    source: "Wikipedia: Cristiano Ronaldo, David Beckham and Zlatan Ibrahimovic (infobox senior careers, read 17 Dec 2026)", checked: C,
    answers: ["Manchester United|Man United|Man Utd|!big", "Real Madrid|!big", "Juventus|Juve", "AC Milan|Milan", "Paris Saint-Germain|PSG|Paris SG",
      "LA Galaxy|Los Angeles Galaxy", "Sporting CP|Sporting Lisbon|Sporting", "Al Nassr|Al-Nassr", "Barcelona|Barca", "Inter Milan|Inter|Internazionale",
      "Ajax", "Malmo|Malmo FF|!rare", "Preston North End|Preston|!rare"],
    decoys: ["Chelsea|Not one of them.", "Bayern Munich|None of the three.", "Manchester City", "Arsenal", "Inter Miami"]
  },
  {
    id: 'fb-pl-100', sport: 'football', kind: 'people', difficulty: 2, people: true,
    title: "Players with 100 Premier League goals", hint: "As of 17 Dec 2026",
    source: "Wikipedia: List of footballers with 100 or more Premier League goals (35 players, read 17 Dec 2026)", checked: C,
    answers: ["Alan Shearer|!big", "Harry Kane|!big", "Wayne Rooney|!big", "Mohamed Salah|Mo Salah", "Thierry Henry", "Sergio Aguero", "Frank Lampard",
      "Andy Cole|Andrew Cole", "Robbie Fowler", "Jermain Defoe", "Michael Owen", "Les Ferdinand", "Teddy Sheringham", "Jamie Vardy",
      "Robin van Persie|RVP", "Jimmy Floyd Hasselbaink", "Son Heung-min|Sonny|Heung-min Son", "Robbie Keane", "Erling Haaland", "Nicolas Anelka",
      "Dwight Yorke", "Raheem Sterling", "Romelu Lukaku", "Steven Gerrard", "Ian Wright|Wrighty", "Sadio Mane", "Dion Dublin|!rare",
      "Emile Heskey|!rare", "Ryan Giggs", "Peter Crouch", "Paul Scholes", "Darren Bent|!rare", "Didier Drogba", "Cristiano Ronaldo",
      "Matt Le Tissier|Le God|!rare"],
    decoys: ["Dimitar Berbatov", "Olivier Giroud", "Gary Speed", "Eric Cantona"]
  },
  {
    id: 'fb-wsl', sport: 'football', kind: 'teams', difficulty: 2,
    title: "Clubs that have played in the Women's Super League", hint: "Any season since 2011, including 2026-27",
    source: "Wikipedia: List of Women's Super League clubs (21 clubs, read 17 Dec 2026)", checked: C,
    answers: ["Arsenal|!big", "Chelsea|!big", "Manchester City|Man City|!big", "Manchester United|Man United|Man Utd", "Liverpool", "Everton",
      "Tottenham Hotspur|Tottenham|Spurs", "Aston Villa|Villa", "West Ham United|West Ham", "Brighton and Hove Albion|Brighton", "Birmingham City|Birmingham",
      "Bristol City", "Reading", "Leicester City|Leicester", "London City Lionesses|London City", "Crystal Palace|Palace", "Charlton Athletic|Charlton",
      "Notts County|Lincoln Ladies|Lincoln|!rare", "Doncaster Rovers Belles|Doncaster Belles|Doncaster|!rare", "Sunderland|!rare", "Yeovil Town|Yeovil|!rare"],
    decoys: ["Newcastle United|Not yet.", "Southampton|Not in the WSL.", "Durham", "Sheffield United", "Lewes|Not in the WSL."]
  },
  {
    id: 'fb-wc-bosses', sport: 'football', kind: 'people', difficulty: 3, people: true,
    title: "World Cup-winning managers", hint: "Men's World Cup, 1930 to 2026",
    source: "Wikipedia: List of FIFA World Cup winning managers (read 17 Dec 2026; 2026: Luis de la Fuente)", checked: C,
    answers: ["Alf Ramsey|Sir Alf|!big", "Didier Deschamps|!big", "Lionel Scaloni|!big", "Vicente del Bosque", "Joachim Low|Jogi Low", "Franz Beckenbauer|Der Kaiser",
      "Luiz Felipe Scolari|Big Phil|Felipao", "Marcello Lippi", "Aime Jacquet", "Carlos Alberto Parreira", "Carlos Bilardo", "Enzo Bearzot",
      "Cesar Luis Menotti", "Helmut Schon", "Mario Zagallo|Zagallo", "Luis de la Fuente", "Vittorio Pozzo|!rare", "Sepp Herberger|!rare",
      "Vicente Feola|!rare", "Aymore Moreira|!rare", "Alberto Suppici|!rare", "Juan Lopez Fontana|!rare"],
    decoys: ["Pep Guardiola", "Gareth Southgate|Never won it.", "Louis van Gaal", "Johan Cruyff", "Tite"]
  },
  {
    id: 'fb-slang', sport: 'football', kind: 'slang', difficulty: 1,
    title: "Football slang", hint: "The colourful stuff, not the rules",
    source: "Wikipedia: Glossary of association football terms (headwords, read 17 Dec 2026). Only the slang entries are used", checked: C,
    answers: ["Nutmeg|Megs|!big", "Hat-trick|Hat trick|!big", "Screamer|!big", "Sitter|!big", "Howler", "Worldy|Worldie", "Rabona", "Panenka", "Parking the bus|Park the bus",
      "Route one", "Row Z", "Top corner|Top bins", "Back of the net", "Hairdryer treatment|Hairdryer", "Squeaky-bum time|Squeaky bum time", "Fergie time",
      "Tiki-taka|Tiki taka", "Total Football", "Catenaccio", "False nine|False 9", "Fox in the box", "Goal hanger|Goalhanger", "Target man",
      "Hollywood ball", "Hospital ball", "Magic sponge", "Handbags", "Reducer", "Group of death", "Six-pointer|Six pointer", "Yo-yo club|Yo yo club",
      "Giant-killing|Giant killing|Giant killers", "Cupset", "Jumpers for goalposts", "Keepie-uppie|Keepy uppy|Keepie uppie", "Early doors",
      "Under the cosh", "Corridor of uncertainty", "Roy of the Rovers stuff|Roy of the Rovers", "Bottler|Bottle it|Bottled it", "Journeyman", "Mazy run",
      "Stunner", "Scorpion kick", "Bicycle kick", "Cruyff turn", "Step over|Stepover", "Clean sheet", "Own goal", "Game of two halves", "Perfect hat-trick",
      "Golden goal", "Lost the dressing room|Losing the dressing room", "Doing a Leeds|!rare", "Cold, rainy night in Stoke|Cold rainy night in Stoke|Wet Tuesday night in Stoke|!rare",
      "Too good to go down|!rare", "Olympic goal|!rare", "Hand of God", "Man on|Man on!", "Knuckleball|!rare", "Goalmouth scramble", "Big game player|!rare"],
    decoys: ["Offside|That's a rule.", "Brace|Real slang, not on our list.", "Tekkers|Not on our list.", "Hoof|Not on our list.", "Bags of pace", "Wonder goal"]
  },
  {
    id: 'fb-derbies', sport: 'football', kind: 'events', difficulty: 2,
    title: "Named football derbies in Britain", hint: "Between Football League, Premier League or Scottish league clubs",
    source: "Wikipedia: List of association football rivalries in the United Kingdom (derbies with their own article, league clubs only, read 17 Dec 2026)", checked: C,
    answers: ["Merseyside derby|Merseyside|!big", "Manchester derby|Manchester|!big", "North London derby|North London|!big", "Old Firm|Old Firm derby|!big",
      "Tyne-Wear derby|Tyne Wear derby|Tyne-Wear", "Steel City derby|Steel City|Sheffield derby", "Second City derby|Second City|Birmingham derby",
      "Black Country derby|Black Country", "South Coast derby|South Coast", "East Anglian derby|East Anglian|Old Farm derby|Old Farm", "M23 derby|M23",
      "West London derby|West London", "South London derby|South London", "East London derby|East London", "Dockers derby|Dockers",
      "Edinburgh derby|Edinburgh", "Dundee derby|Dundee", "South Wales derby|South Wales", "Bristol derby|Bristol", "Severnside derby|Severnside",
      "Tees-Wear derby|Tees Wear derby|Wear-Tees derby", "Tyne-Tees derby|Tyne Tees derby", "East Lancashire derby|East Lancashire|Cotton Mills derby",
      "West Lancashire derby|West Lancashire", "Potteries derby|Potteries", "M1 derby", "M69 derby|!rare", "A420 derby|!rare", "Nottingham derby",
      "West Yorkshire derby|West Yorkshire", "Humber derby|Humber", "War of the Roses derby|Roses derby|War of the Roses", "Dons derby|!rare",
      "Cross-border derby|Cross border derby|!rare", "Fylde Coast derby|Fylde Coast|!rare", "Nene derby|!rare", "Cambridgeshire derby|!rare",
      "Nottinghamshire derby|!rare", "Miners' strike derby|Miners strike derby|!rare", "Highland derby|!rare", "Ayrshire derby|!rare",
      "Renfrewshire derby|!rare", "Fife derby|!rare", "Lanarkshire derby|!rare", "Tayside derby|!rare", "North derby|!rare", "Angus derby|!rare",
      "Essex derby|!rare", "East Midlands derby|East Midlands"],
    decoys: ["El Clasico|Spain.", "Derby della Madonnina|Milan.", "Der Klassiker|Germany.", "Le Classique|France.", "Wirral derby"]
  },
  {
    id: 'fb-pl-grounds', sport: 'football', kind: 'venues', difficulty: 3,
    title: "Grounds that have hosted Premier League football", hint: "Home grounds, any season since 1992. Old names count",
    source: "Wikipedia: List of Premier League stadiums (63 grounds, read 17 Dec 2026). Later sponsor names added as aliases", checked: C,
    answers: ["Old Trafford|!big", "Anfield|!big", "Stamford Bridge|!big", "Emirates Stadium|Emirates|!big", "Etihad Stadium|Etihad|City of Manchester Stadium",
      "Tottenham Hotspur Stadium", "White Hart Lane", "Arsenal Stadium|Highbury", "Goodison Park|Goodison", "Hill Dickinson Stadium|Bramley-Moore Dock",
      "Villa Park", "St James' Park|St James Park", "Maine Road", "Boleyn Ground|Upton Park", "London Stadium|Olympic Stadium", "Craven Cottage",
      "Selhurst Park", "Elland Road", "Ewood Park", "Molineux Stadium|Molineux", "The Hawthorns|Hawthorns", "Carrow Road", "Portman Road", "City Ground",
      "Turf Moor", "Bramall Lane", "Hillsborough Stadium|Hillsborough", "Fratton Park", "St Mary's Stadium|St Marys", "The Dell", "Filbert Street",
      "King Power Stadium|Walkers Stadium", "Stadium of Light", "Roker Park", "Riverside Stadium|Riverside", "Ayresome Park", "Pride Park Stadium|Pride Park",
      "Baseball Ground", "bet365 Stadium|Britannia Stadium|Bet365", "Loftus Road", "Vicarage Road", "Dean Court|Vitality Stadium", "Falmer Stadium|Amex|Amex Stadium",
      "Brentford Community Stadium|Gtech Community Stadium|Gtech", "Kenilworth Road", "Kirklees Stadium|John Smith's Stadium|John Smiths Stadium",
      "Swansea.com Stadium|Liberty Stadium", "Cardiff City Stadium", "MKM Stadium|KCOM Stadium", "DW Stadium|JJB Stadium|Brick Community Stadium",
      "Toughsheet Community Stadium|Reebok Stadium|University of Bolton Stadium|Macron Stadium", "Burnden Park|!rare", "Madejski Stadium|Select Car Leasing Stadium",
      "St Andrew's|St Andrews", "Highfield Road|!rare", "Coventry Building Society Arena|Ricoh Arena|!rare", "The Valley", "Oakwell|!rare", "Valley Parade|!rare",
      "Boundary Park|!rare", "County Ground|!rare", "Bloomfield Road|!rare", "Wembley Stadium|Wembley"],
    decoys: ["Hampden Park|Scotland's national stadium.", "Millennium Stadium|Never a Premier League home ground.", "The Den", "Priestfield", "Home Park"]
  }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LIST;
  else root.AT_DATA.CATEGORIES.push(...LIST);
})(typeof window !== 'undefined' ? window : globalThis);
