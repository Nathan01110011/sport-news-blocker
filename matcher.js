// Shared by the popup and content script. Rules match story text or URL paths.
(() => {
  const sports = [
    { id: 'soccer', label: 'Soccer / football', group: 'Team sports', text: /\b(?:soccer|football|premier league|champions league|la liga|bundesliga|serie a|fifa|uefa|nwsl|mls|wsl)\b/i, path: /(?:\/|[-_])(?:soccer|football|premier-league|champions-league|nwsl|mls)(?:\/|[-_]|$)/i },
    { id: 'americanFootball', label: 'American football', group: 'Team sports', text: /\b(?:american football|nfl|super bowl|college football|ncaa football|quarterback)\b/i, path: /(?:\/|[-_])(?:nfl|ncaaf|american-football|college-football)(?:\/|[-_]|$)/i },
    { id: 'basketball', label: 'Basketball', group: 'Team sports', text: /\b(?:basketball|nba|wnba|ncaab|march madness)\b/i, path: /(?:\/|[-_])(?:basketball|nba|wnba|ncaab)(?:\/|[-_]|$)/i },
    { id: 'baseball', label: 'Baseball', group: 'Team sports', text: /\b(?:baseball|mlb|world series)\b/i, path: /(?:\/|[-_])(?:baseball|mlb)(?:\/|[-_]|$)/i },
    { id: 'iceHockey', label: 'Ice hockey', group: 'Team sports', text: /\b(?:ice hockey|hockey|nhl|pwhl|stanley cup)\b/i, path: /(?:\/|[-_])(?:ice-hockey|hockey|nhl|pwhl)(?:\/|[-_]|$)/i },
    { id: 'rugby', label: 'Rugby', group: 'Team sports', text: /\b(?:rugby|six nations|super rugby)\b/i, path: /(?:\/|[-_])rugby(?:\/|[-_]|$)/i },
    { id: 'cricket', label: 'Cricket', group: 'Team sports', text: /\b(?:cricket|ipl|wpl|ashes|test match)\b/i, path: /(?:\/|[-_])(?:cricket|ipl|wpl)(?:\/|[-_]|$)/i },
    { id: 'volleyball', label: 'Volleyball', group: 'Team sports', text: /\b(?:volleyball|beach volleyball)\b/i, path: /(?:\/|[-_])volleyball(?:\/|[-_]|$)/i },
    { id: 'fieldHockey', label: 'Field hockey', group: 'Team sports', text: /\bfield hockey\b/i, path: /(?:\/|[-_])field-hockey(?:\/|[-_]|$)/i },
    { id: 'lacrosse', label: 'Lacrosse', group: 'Team sports', text: /\blacrosse\b/i, path: /(?:\/|[-_])lacrosse(?:\/|[-_]|$)/i },
    { id: 'netball', label: 'Netball', group: 'Team sports', text: /\bnetball\b/i, path: /(?:\/|[-_])netball(?:\/|[-_]|$)/i },
    { id: 'handball', label: 'Handball', group: 'Team sports', text: /\bhandball\b/i, path: /(?:\/|[-_])handball(?:\/|[-_]|$)/i },
    { id: 'australianRules', label: 'Australian rules', group: 'Team sports', text: /\b(?:australian rules|afl|aussie rules)\b/i, path: /(?:\/|[-_])(?:australian-rules|afl)(?:\/|[-_]|$)/i },
    { id: 'tennis', label: 'Tennis', group: 'Individual sports', text: /\b(?:tennis|wta|atp|wimbledon|us open tennis)\b/i, path: /(?:\/|[-_])(?:tennis|wta|atp)(?:\/|[-_]|$)/i },
    { id: 'golf', label: 'Golf', group: 'Individual sports', text: /\b(?:golf|pga|lpga|ryder cup)\b/i, path: /(?:\/|[-_])(?:golf|pga|lpga)(?:\/|[-_]|$)/i },
    { id: 'athletics', label: 'Athletics / track', group: 'Individual sports', text: /\b(?:athletics|track and field|marathon|sprint(?:ing|er|ers)?)\b/i, path: /(?:\/|[-_])(?:athletics|track-and-field)(?:\/|[-_]|$)/i },
    { id: 'swimming', label: 'Swimming', group: 'Individual sports', text: /\b(?:swimming|swimmer|aquatics)\b/i, path: /(?:\/|[-_])(?:swimming|aquatics)(?:\/|[-_]|$)/i },
    { id: 'gymnastics', label: 'Gymnastics', group: 'Individual sports', text: /\b(?:gymnastics|gymnast)\b/i, path: /(?:\/|[-_])gymnastics(?:\/|[-_]|$)/i },
    { id: 'cycling', label: 'Cycling', group: 'Individual sports', text: /\b(?:cycling|cyclist|tour de france|giro d'italia|vuelta a españa)\b/i, path: /(?:\/|[-_])cycling(?:\/|[-_]|$)/i },
    { id: 'badminton', label: 'Badminton', group: 'Individual sports', text: /\bbadminton\b/i, path: /(?:\/|[-_])badminton(?:\/|[-_]|$)/i },
    { id: 'tableTennis', label: 'Table tennis', group: 'Individual sports', text: /\b(?:table tennis|ping pong)\b/i, path: /(?:\/|[-_])table-tennis(?:\/|[-_]|$)/i },
    { id: 'skiing', label: 'Skiing', group: 'Individual sports', text: /\b(?:skiing|skier|alpine ski|cross-country ski)\b/i, path: /(?:\/|[-_])skiing(?:\/|[-_]|$)/i },
    { id: 'snowboarding', label: 'Snowboarding', group: 'Individual sports', text: /\b(?:snowboarding|snowboarder)\b/i, path: /(?:\/|[-_])snowboarding(?:\/|[-_]|$)/i },
    { id: 'surfing', label: 'Surfing', group: 'Individual sports', text: /\b(?:surfing|surfer|world surf league)\b/i, path: /(?:\/|[-_])surfing(?:\/|[-_]|$)/i },
    { id: 'boxing', label: 'Boxing', group: 'Combat & racing', text: /\b(?:boxing|boxer|heavyweight title)\b/i, path: /(?:\/|[-_])boxing(?:\/|[-_]|$)/i },
    { id: 'mma', label: 'MMA', group: 'Combat & racing', text: /\b(?:mma|ufc|mixed martial arts)\b/i, path: /(?:\/|[-_])(?:mma|ufc|mixed-martial-arts)(?:\/|[-_]|$)/i },
    { id: 'wrestling', label: 'Wrestling', group: 'Combat & racing', text: /\b(?:wrestling|wrestler|wwe)\b/i, path: /(?:\/|[-_])wrestling(?:\/|[-_]|$)/i },
    { id: 'motorsport', label: 'Motorsport / F1', group: 'Combat & racing', text: /\b(?:motorsport|formula 1|formula one|f1|nascar|motogp|indycar|grand prix)\b/i, path: /(?:\/|[-_])(?:motorsport|formula-1|formula-one|f1|nascar|motogp|indycar)(?:\/|[-_]|$)/i },
    { id: 'horseRacing', label: 'Horse racing', group: 'Combat & racing', text: /\b(?:horse racing|grand national|kentucky derby)\b/i, path: /(?:\/|[-_])horse-racing(?:\/|[-_]|$)/i },
    { id: 'darts', label: 'Darts', group: 'Combat & racing', text: /\b(?:darts|pdc world championship)\b/i, path: /(?:\/|[-_])darts(?:\/|[-_]|$)/i },
    { id: 'snooker', label: 'Snooker', group: 'Combat & racing', text: /\bsnooker\b/i, path: /(?:\/|[-_])snooker(?:\/|[-_]|$)/i }
  ];

  const womenPattern = /\b(?:women(?:['’]s|s)?|female|girls|wnba|nwsl|wsl|pwhl|lpga|wta|uswnt|lionesses)\b/i;
  const menPattern = /\b(?:men(?:['’]s)?|male|boys)\b/i;
  const menLeaguePattern = /\b(?:nba|nfl|mlb|nhl|mls|atp|epl|premier league|la liga|bundesliga|serie a|pga tour)\b/i;
  const womenPathPattern = /(?:^|[\/_-])(?:women|womens|women-s|wnba|nwsl|wsl|pwhl|lpga|wta|uswnt)(?=$|[\/_-])/i;
  const menPathPattern = /(?:^|[\/_-])(?:men|mens|men-s|nba|nfl|mlb|nhl|mls|atp|epl)(?=$|[\/_-])/i;

  function pathFromUrl(url) {
    try {
      return new URL(url).pathname;
    } catch {
      return '';
    }
  }

  function customMatches(term, text, path) {
    const needle = term.trim().toLocaleLowerCase();
    if (!needle) return false;
    let readablePath = path;
    try {
      readablePath = decodeURIComponent(path);
    } catch {
      // Match the original path if it contains malformed escapes.
    }
    return text.toLocaleLowerCase().includes(needle) ||
      readablePath.toLocaleLowerCase().includes(needle);
  }

  function classify(text, url = '', customTerm = '') {
    const path = pathFromUrl(url);
    const women = womenPattern.test(text) || womenPathPattern.test(path);
    const men = menPattern.test(text) || menPathPattern.test(path) ||
      (!women && menLeaguePattern.test(text));
    const americanFootball = sports[1].text.test(text) || sports[1].path.test(path);
    const australianRules = sports[12].text.test(text) || sports[12].path.test(path);
    const fieldHockey = sports[8].text.test(text) || sports[8].path.test(path);
    const matchedSports = sports.filter((sport) => {
      if (!sport.text.test(text) && !sport.path.test(path)) return false;
      if (sport.id === 'soccer' && (americanFootball || australianRules) &&
          !/\b(?:soccer|premier league|champions league|la liga|bundesliga|serie a|fifa|uefa|nwsl|mls|wsl)\b/i.test(text)) return false;
      if (sport.id === 'iceHockey' && fieldHockey &&
          !/\b(?:ice hockey|nhl|pwhl|stanley cup)\b/i.test(text)) return false;
      return true;
    }).map((sport) => sport.id);

    return {
      women,
      men,
      sports: matchedSports,
      custom: customMatches(customTerm, text, path)
    };
  }

  globalThis.sportsFilterMatcher = { sports, classify };
})();
