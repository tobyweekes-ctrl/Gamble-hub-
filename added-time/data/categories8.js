/* Added Time: football, second batch (added 17 December 2026). Same format as categories.js.
   Every list was read in full from the source page named on it, on 17 Dec 2026, and taken whole from that page's table or
   list (nothing added from memory). Nicknames and other spellings are accepted as aliases only.
   "Big" and "rare" flags are judgement, not sourced. */
(function (root) {
  const C = '2026-12-17';
  const LIST = [
  {
    id: 'fb-ucl-bosses', sport: 'football', kind: 'people', difficulty: 3, people: true,
    title: "Managers who've won the European Cup", hint: "Or the Champions League, 1956 to 2026",
    source: "Wikipedia: List of European Cup and UEFA Champions League winning managers (finals table, read 17 Dec 2026; 2026: Luis Enrique, PSG)", checked: C,
    answers: ["Carlo Ancelotti|!big", "Pep Guardiola|Pep|!big", "Alex Ferguson|Sir Alex|Fergie|!big", "Jose Mourinho|The Special One|!big", "Zinedine Zidane|Zizou|!big",
      "Jurgen Klopp", "Bob Paisley", "Brian Clough", "Rafael Benitez|Rafa Benitez", "Luis Enrique", "Thomas Tuchel", "Roberto Di Matteo", "Hansi Flick",
      "Jupp Heynckes", "Ottmar Hitzfeld", "Louis van Gaal", "Johan Cruyff", "Frank Rijkaard", "Vicente del Bosque", "Fabio Capello", "Marcello Lippi",
      "Arrigo Sacchi", "Matt Busby", "Jock Stein", "Rinus Michels", "Joe Fagan", "Giovanni Trapattoni|Trap", "Guus Hiddink", "Ernst Happel",
      "Miguel Munoz", "Bela Guttmann", "Helenio Herrera", "Nereo Rocco", "Udo Lattek", "Dettmar Cramer", "Tony Barton|!rare", "Stefan Kovacs|!rare",
      "Jose Villalonga|!rare", "Luis Carniglia|!rare", "Emerich Jenei|!rare", "Artur Jorge|!rare", "Ljupko Petrovic|!rare", "Raymond Goethals|!rare"],
    decoys: ["Arsene Wenger|Never won it.", "Antonio Conte|Never won it.", "Mauricio Pochettino|Never won it.", "Diego Simeone|Never won it.", "Arne Slot|Never won it."]
  },
  {
    id: 'fb-afcon', sport: 'football', kind: 'countries', difficulty: 2,
    title: "Africa Cup of Nations winners", hint: "Countries, since 1957",
    source: "Wikipedia: Africa Cup of Nations (results by team table, read 17 Dec 2026; the 2025 final was awarded to Morocco on appeal, Senegal are appealing, so both count)", checked: C,
    answers: ["Egypt|!big", "Cameroon|!big", "Ghana|!big", "Nigeria|!big", "Ivory Coast|Cote d'Ivoire|!big", "Senegal", "Algeria", "DR Congo|Congo DR|Zaire|Democratic Republic of the Congo",
      "Zambia", "Tunisia", "Morocco", "South Africa", "Sudan|!rare", "Ethiopia|!rare", "Congo|Republic of the Congo|Congo-Brazzaville|!rare"],
    decoys: ["Mali|Runners-up in 1972, never won it.", "Burkina Faso|Runners-up in 2013, never won it.", "Guinea|Runners-up in 1976, never won it.", "Uganda|Runners-up in 1978, never won it.", "Libya|Runners-up in 1982, never won it."]
  },
  {
    id: 'fb-pl-hof', sport: 'football', kind: 'people', difficulty: 2, people: true,
    title: "The Premier League Hall of Fame", hint: "Players and managers inducted since 2021",
    source: "Wikipedia: Premier League Hall of Fame (players and managers tables, read 17 Dec 2026; latest: Sol Campbell, December 2026)", checked: C,
    answers: ["Alan Shearer|!big", "Thierry Henry|!big", "Eric Cantona|King Eric|!big", "Wayne Rooney|!big", "David Beckham|Becks|!big", "Steven Gerrard|Stevie G",
      "Frank Lampard|Lamps", "Roy Keane", "Dennis Bergkamp", "Patrick Vieira", "Sergio Aguero|Kun Aguero", "Didier Drogba", "Vincent Kompany", "Peter Schmeichel",
      "Paul Scholes", "Ian Wright|Wrighty", "Tony Adams", "Petr Cech", "Rio Ferdinand", "Ashley Cole", "Andy Cole|Andrew Cole", "John Terry", "Gary Neville",
      "Eden Hazard", "Sol Campbell", "Cesc Fabregas", "Alex Ferguson|Sir Alex|Fergie", "Arsene Wenger"],
    decoys: ["Robbie Fowler|Nominated, not in yet.", "Michael Owen|Nominated, not in yet.", "Yaya Toure|Nominated, not in yet.", "Nemanja Vidic|Nominated, not in yet.", "Jose Mourinho"]
  },
  {
    id: 'fb-1888', sport: 'football', kind: 'teams', difficulty: 3,
    title: "The 12 founder members of the Football League", hint: "The first season, 1888-89",
    source: "Wikipedia: 1888–89 Football League (opening section listing the 12 member clubs, read 17 Dec 2026)", checked: C,
    answers: ["Preston North End|Preston|!big", "Aston Villa|Villa|!big", "Everton|!big", "Blackburn Rovers|Blackburn", "Bolton Wanderers|Bolton", "Burnley",
      "Derby County|Derby", "Notts County", "Stoke|Stoke City", "West Bromwich Albion|West Brom|WBA", "Wolverhampton Wanderers|Wolves", "Accrington|!rare"],
    decoys: ["Sheffield Wednesday", "Nottingham Forest", "Manchester United", "Liverpool", "Accrington Stanley"]
  },
  {
    id: 'fb-spfl', sport: 'football', kind: 'teams', difficulty: 2,
    title: "Scottish league clubs", hint: "The 42 SPFL clubs in 2026-27",
    source: "Wikipedia: Scottish Professional Football League (member clubs table, read 17 Dec 2026)", checked: C,
    answers: ["Celtic|!big", "Rangers|!big", "Aberdeen|The Dons", "Heart of Midlothian|Hearts", "Hibernian|Hibs", "Dundee", "Dundee United", "Motherwell", "Kilmarnock|Killie",
      "St Mirren", "St Johnstone|Saints", "Ross County", "Livingston", "Partick Thistle|Partick", "Inverness Caledonian Thistle|Inverness|Caley Thistle|ICT",
      "Falkirk", "Raith Rovers|Raith", "Ayr United|Ayr", "Hamilton Academical|Hamilton|Accies", "Greenock Morton|Morton", "Dunfermline Athletic|Dunfermline",
      "Queen's Park|Queens Park", "Queen of the South", "Airdrieonians|Airdrie", "Arbroath", "Alloa Athletic|Alloa", "Montrose", "Peterhead", "Cove Rangers|Cove",
      "Kelty Hearts|Kelty", "Stenhousemuir", "Stirling Albion", "East Fife", "Annan Athletic|Annan", "Dumbarton", "Clyde", "Forfar Athletic|Forfar",
      "Elgin City|Elgin", "Stranraer", "Edinburgh City|!rare", "East Kilbride|!rare", "The Spartans|Spartans|!rare"],
    decoys: ["Gretna", "Third Lanark", "Berwick Rangers|Lost their place in 2019.", "Brechin City|Lost their place in 2021.", "Albion Rovers|Lost their place in 2023."]
  },
  {
    id: 'fb-lionesses-22', sport: 'football', kind: 'people', difficulty: 2, people: true,
    title: "England's Euro 2022 winning squad", hint: "The Lionesses' 23",
    source: "Wikipedia: UEFA Women's Euro 2022 squads (England, read 17 Dec 2026)", checked: C,
    answers: ["Beth Mead|!big", "Chloe Kelly|!big", "Leah Williamson|!big", "Lucy Bronze|!big", "Mary Earps|!big", "Alessia Russo", "Ella Toone", "Georgia Stanway",
      "Lauren Hemp", "Keira Walsh", "Millie Bright", "Ellen White", "Fran Kirby", "Jill Scott", "Rachel Daly", "Alex Greenwood", "Jess Carter", "Demi Stokes",
      "Nikita Parris", "Bethany England|Beth England", "Hannah Hampton", "Ellie Roebuck|!rare", "Lotte Wubben-Moy|!rare"],
    decoys: ["Steph Houghton", "Lauren James", "Fara Williams", "Toni Duggan", "Karen Carney"]
  },
  {
    id: 'fb-wc26-teams', sport: 'football', kind: 'countries', difficulty: 1,
    title: "Teams at the 2026 World Cup", hint: "All 48",
    source: "Wikipedia: 2026 FIFA World Cup (qualified teams list, read 17 Dec 2026)", checked: C,
    answers: ["England|!big", "France|!big", "Brazil|!big", "Argentina|!big", "Spain|!big", "Germany|!big", "Portugal|!big", "Netherlands|Holland",
      "Belgium", "Croatia", "Scotland", "United States|USA|US|America", "Mexico", "Canada", "Japan", "South Korea|Korea Republic|Korea", "Australia",
      "Iran", "Iraq", "Saudi Arabia", "Qatar", "Jordan", "Uzbekistan", "Morocco", "Senegal", "Egypt", "Algeria", "Tunisia", "Ghana", "Ivory Coast|Cote d'Ivoire",
      "South Africa", "DR Congo|Congo DR", "Cape Verde|Cabo Verde", "Uruguay", "Colombia", "Ecuador", "Paraguay", "Panama", "Haiti", "Curacao|!rare",
      "New Zealand", "Austria", "Norway", "Switzerland", "Sweden", "Turkey|Turkiye", "Czech Republic|Czechia", "Bosnia and Herzegovina|Bosnia|!rare"],
    decoys: ["Italy|Didn't qualify.", "Wales", "Nigeria", "Denmark", "Serbia"]
  },
  {
    id: 'fb-uefa-cup', sport: 'football', kind: 'teams', difficulty: 3,
    title: "UEFA Cup and Europa League winners", hint: "Clubs, since 1972",
    source: "Wikipedia: List of UEFA Cup and Europa League finals (finals table, read 17 Dec 2026; 2025-26: Aston Villa)", checked: C,
    answers: ["Sevilla|!big", "Liverpool|!big", "Manchester United|Man United|Man Utd|!big", "Chelsea|!big", "Tottenham Hotspur|Tottenham|Spurs", "Aston Villa|Villa",
      "Inter Milan|Inter|Internazionale", "Juventus|Juve", "Atletico Madrid|Atletico", "Real Madrid", "Porto", "Ajax", "Feyenoord", "PSV Eindhoven|PSV",
      "Borussia Monchengladbach|Gladbach", "Eintracht Frankfurt|Frankfurt", "Bayer Leverkusen|Leverkusen", "Bayern Munich|Bayern", "Schalke 04|Schalke",
      "Napoli", "Parma", "Valencia", "Villarreal", "Atalanta", "Galatasaray", "Ipswich Town|Ipswich", "IFK Goteborg|Gothenburg|Goteborg", "Anderlecht",
      "CSKA Moscow|CSKA", "Zenit Saint Petersburg|Zenit", "Shakhtar Donetsk|Shakhtar"],
    decoys: ["Arsenal|Lost the 2000 and 2019 finals.", "Rangers|Lost the 2008 and 2022 finals.", "Fulham|Lost the 2010 final.", "Middlesbrough|Lost the 2006 final.", "Celtic|Lost the 2003 final."]
  },
  {
    id: 'fb-big-fees', sport: 'football', kind: 'people', difficulty: 2, people: true,
    title: "The 50 most expensive transfers", hint: "Name a player in the top 50",
    source: "Wikipedia: List of most expensive association football transfers (top 50 table, read 17 Dec 2026)", checked: C,
    answers: ["Neymar|!big", "Kylian Mbappe|Mbappe|!big", "Cristiano Ronaldo|Ronaldo|CR7|!big", "Jack Grealish|!big", "Declan Rice|!big", "Jude Bellingham|!big",
      "Harry Kane", "Gareth Bale", "Paul Pogba", "Eden Hazard", "Philippe Coutinho", "Antoine Griezmann", "Ousmane Dembele", "Joao Felix", "Enzo Fernandez",
      "Moises Caicedo", "Alexander Isak", "Florian Wirtz", "Romelu Lukaku", "Virgil van Dijk|VVD", "Harry Maguire", "Jadon Sancho", "Luis Suarez",
      "Zinedine Zidane|Zizou", "James Rodriguez", "Gonzalo Higuain", "Antony", "Josko Gvardiol", "Bruno Guimaraes", "Sandro Tonali", "Wesley Fofana",
      "Kepa Arrizabalaga|Kepa", "Lucas Hernandez", "Aurelien Tchouameni", "Nicolas Pepe", "Hugo Ekitike", "Benjamin Sesko", "Bradley Barcola",
      "Morgan Rogers|!rare", "Elliot Anderson|!rare", "Yan Diomande|!rare", "Mateus Fernandes|!rare", "Ayyoub Bouaddi|!rare", "Savio|!rare", "Jhon Duran|!rare"],
    decoys: ["Erling Haaland", "Lionel Messi", "Kevin De Bruyne", "Mohamed Salah", "Rio Ferdinand"]
  },
  {
    id: 'fb-euro-hosts', sport: 'football', kind: 'countries', difficulty: 2,
    title: "Countries that have hosted Euros games", hint: "Men's Euros, 1960 to 2024, including the 11 hosts of Euro 2020",
    source: "Wikipedia: UEFA European Championship (results table and its note on the 2020 hosts, read 17 Dec 2026)", checked: C,
    answers: ["England|!big", "Germany|West Germany|!big", "France|!big", "Spain", "Italy", "Portugal", "Netherlands|Holland", "Belgium", "Sweden", "Austria",
      "Switzerland", "Poland", "Ukraine", "Scotland", "Denmark", "Hungary", "Romania", "Russia", "Yugoslavia|!rare", "Azerbaijan|!rare"],
    decoys: ["Wales|Euro 2028.", "Republic of Ireland|Euro 2028.", "Turkey|Euro 2032.", "Greece", "Czech Republic"]
  },
  {
    id: 'fb-eng-top10', sport: 'football', kind: 'people', difficulty: 2, people: true,
    title: "England's top ten for caps or goals", hint: "Men. Either list counts",
    source: "Wikipedia: England national football team records and statistics (most capped and top scorers tables, read 17 Dec 2026)", checked: C,
    answers: ["Harry Kane|!big", "Wayne Rooney|!big", "David Beckham|!big", "Bobby Charlton|!big", "Gary Lineker|!big", "Peter Shilton", "Steven Gerrard",
      "Bobby Moore", "Ashley Cole", "Frank Lampard", "Billy Wright", "Jimmy Greaves", "Michael Owen", "Alan Shearer", "Nat Lofthouse", "Tom Finney",
      "Vivian Woodward|!rare"],
    decoys: ["Raheem Sterling", "Jordan Henderson", "Kyle Walker", "Geoff Hurst", "Gareth Southgate"]
  },
  {
    id: 'fb-wc-hattricks', sport: 'football', kind: 'people', difficulty: 3, people: true,
    title: "World Cup hat-trick scorers", hint: "Men's World Cup, 1930 to 2026",
    source: "Wikipedia: List of FIFA World Cup hat-tricks (table, read 17 Dec 2026)", checked: C,
    answers: ["Geoff Hurst|!big", "Pele|!big", "Kylian Mbappe|Mbappe|!big", "Cristiano Ronaldo|Ronaldo|!big", "Harry Kane|!big", "Lionel Messi|Messi|!big", "Gary Lineker",
      "Gabriel Batistuta|Batigol", "Miroslav Klose", "Thomas Muller", "Gerd Muller", "Eusebio", "Just Fontaine", "Paolo Rossi", "Oleg Salenko", "Bukayo Saka",
      "Ousmane Dembele", "Goncalo Ramos", "Gonzalo Higuain", "Xherdan Shaqiri", "Emilio Butragueno", "Karl-Heinz Rummenigge", "Zbigniew Boniek", "Pauleta",
      "Jonathan David", "Sandor Kocsis", "Leonidas", "Ademir", "Igor Belanov", "Preben Elkjaer", "Tomas Skuhravy", "Michel", "Rob Rensenbrink",
      "Teofilo Cubillas", "Andrzej Szarmach", "Dusan Bajevic|!rare", "Laszlo Kiss|!rare", "Florian Albert|!rare",
      "Max Morlock|!rare", "Burhan Sargin|!rare", "Theodor Wagner|!rare", "Josef Hugi|!rare", "Erich Probst|!rare", "Carlos Borges|!rare", "Oscar Miguez|!rare",
      "Gustav Wetterstrom|!rare", "Harry Andersson|!rare", "Ernst Wilimowski|!rare", "Oldrich Nejedly|!rare", "Edmund Conen|!rare", "Angelo Schiavio|!rare",
      "Pedro Cea|!rare", "Guillermo Stabile|!rare", "Bert Patenaude|!rare"],
    decoys: ["Diego Maradona", "Erling Haaland", "Wayne Rooney", "Johan Cruyff"]
  }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LIST;
  else root.AT_DATA.CATEGORIES.push(...LIST);
})(typeof window !== 'undefined' ? window : globalThis);
