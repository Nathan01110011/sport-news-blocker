const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class Element {
  constructor(tagName, text = '', href = '') {
    this.tagName = tagName.toUpperCase();
    this.text = text;
    this.href = href;
    this.testId = '';
    this.type = '';
    this.className = '';
    this.children = [];
    this.parentElement = null;
    this.display = '';
    this.gridArea = '';
    this.style = {
      getPropertyValue: (name) => name === 'grid-area' ? this.gridArea : this.display,
      getPropertyPriority: () => '',
      setProperty: (name, value) => {
        if (name === 'grid-area') this.gridArea = value;
        else this.display = value;
      },
      removeProperty: (name) => {
        if (name === 'grid-area') this.gridArea = '';
        else this.display = '';
      }
    };
  }

  append(...children) {
    for (const child of children) {
      child.parentElement = this;
      this.children.push(child);
    }
    return this;
  }

  get textContent() {
    return this.text + this.children.map((child) => child.textContent).join('');
  }

  matches(selector) {
    return selector.split(',').some((part) => {
      if (part.trim() === '[data-testid="promo"]') return this.testId === 'promo';
      if (part.trim() === '[data-testid="promo"][type="article"]') {
        return this.testId === 'promo' && this.type === 'article';
      }
      if (part.trim().startsWith('.')) {
        return this.className.split(/\s+/).includes(part.trim().slice(1));
      }
      const name = part.trim().toUpperCase();
      return name === this.tagName || (name === 'A[HREF]' && this.tagName === 'A' && !!this.href);
    });
  }

  querySelectorAll(selector) {
    const result = [];
    const visit = (node) => {
      for (const child of node.children) {
        if (child.matches(selector)) result.push(child);
        visit(child);
      }
    };
    visit(this);
    return result;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }

  closest(selector) {
    for (let node = this; node; node = node.parentElement) {
      if (node.matches(selector)) return node;
    }
    return null;
  }
}

test('keeps navigation and quick-link panels intact', async () => {
  const nav = new Element('nav').append(new Element('a', 'WNBA', 'https://www.espn.com/wnba/'));
  const links = new Element('article');
  links.className = 'sub-module quicklinks';
  links.append(new Element('h3', 'Fantasy'),
    new Element('a', 'Baseball', 'https://www.espn.com/fantasy/baseball/'),
    new Element('a', "Women's Basketball", 'https://www.espn.com/fantasy/womens-basketball/'));
  const body = new Element('body').append(nav, links);
  const html = new Element('html').append(body);
  const context = {
    URL,
    document: { body, documentElement: html, querySelectorAll: (selector) => html.querySelectorAll(selector) },
    chrome: { storage: {
      local: { get: async () => ({ hideWomen: true }) },
      onChanged: { addListener() {} }
    } },
    MutationObserver: class { observe() {} },
    setTimeout
  };
  vm.runInNewContext(fs.readFileSync('matcher.js', 'utf8'), context);
  vm.runInNewContext(fs.readFileSync('content.js', 'utf8'), context);
  await new Promise(setImmediate);
  assert.equal(nav.display, '');
  assert.equal(nav.querySelector('a[href]').display, '');
  assert.equal(links.display, '');
  assert(links.querySelectorAll('a[href]').every((link) => link.display === ''));
});

test('hides complete Sky and NBC promo tiles', async () => {
  const sky = new Element('li');
  sky.className = 'sdc-site-carousel__rail-item';
  sky.append(new Element('a', "Women's Big Bash Challenger", 'https://www.skysports.com/cricket/video/123'));
  const nbc = new Element('div');
  nbc.className = 'PagePromo';
  nbc.append(new Element('a', '2026 WNBA Offseason Schedule', 'https://www.nbcsports.com/wnba/news/123'));
  const neutral = new Element('li').append(new Element('a', 'Premier League preview', 'https://www.skysports.com/football/news/123'));
  const body = new Element('body').append(new Element('section').append(sky, nbc, neutral));
  const html = new Element('html').append(body);
  const context = {
    URL,
    document: { body, documentElement: html, querySelectorAll: (selector) => html.querySelectorAll(selector) },
    chrome: { storage: {
      local: { get: async () => ({ hideWomen: true }) },
      onChanged: { addListener() {} }
    } },
    MutationObserver: class { observe() {} },
    setTimeout
  };
  vm.runInNewContext(fs.readFileSync('matcher.js', 'utf8'), context);
  vm.runInNewContext(fs.readFileSync('content.js', 'utf8'), context);
  await new Promise(setImmediate);
  assert.equal(sky.display, 'none');
  assert.equal(nbc.display, 'none');
  assert.equal(neutral.display, '');
});

function bbcPromoStory(title, category) {
  const card = new Element('li');
  const promo = new Element('div');
  promo.testId = 'promo';
  promo.type = 'article';
  promo.append(
    new Element('a', '', 'https://www.bbc.com/sport/football/articles/abc')
      .append(new Element('p', title)),
    new Element('ul').append(new Element('li').append(
      new Element('a', category, 'https://www.bbc.com/sport/football/womens')
    ))
  );
  card.append(promo);
  return { card, promo };
}

test('hides the full BBC promo card when its headline is a paragraph', async () => {
  const women = bbcPromoStory('England unthinkable without 150-cap Bronze', 'England Women');
  const men = bbcPromoStory('Fernandes needs to show calmness', 'Man Utd');
  const wsl = bbcPromoStory('Two WSL players apologise for racist language', 'Netherlands');
  const neutral = bbcPromoStory('The quickest FA Cup goal', 'FA Cup');
  const grid = new Element('ul').append(women.card, men.card, wsl.card, neutral.card);
  grid.children.forEach((card, index) => { card.originalGridArea = `p${index + 1}`; });
  const body = new Element('body').append(grid);
  const html = new Element('html').append(body);
  const settings = { hideWomen: true };
  let onChanged;
  const context = {
    URL,
    document: { body, documentElement: html, querySelectorAll: (selector) => html.querySelectorAll(selector) },
    chrome: { storage: {
      local: { get: async () => ({ ...settings }) },
      onChanged: { addListener(listener) { onChanged = listener; } }
    } },
    getComputedStyle: (element) => ({
      gridTemplateAreas: element === grid ? '"p1 p2 p3 p4"' : 'none',
      gridArea: element.originalGridArea || 'auto'
    }),
    MutationObserver: class { observe() {} },
    setTimeout
  };
  vm.runInNewContext(fs.readFileSync('matcher.js', 'utf8'), context);
  vm.runInNewContext(fs.readFileSync('content.js', 'utf8'), context);
  await new Promise(setImmediate);
  assert.equal(women.card.display, 'none');
  assert.equal(wsl.card.display, 'none');
  assert.equal(men.card.display, '');
  assert.equal(men.card.gridArea, 'p1');
  assert.equal(neutral.card.gridArea, '');

  settings.hideWomen = false;
  onChanged({ hideWomen: {} }, 'local');
  await new Promise(setImmediate);
  assert.equal(women.card.display, '');
  assert.equal(wsl.card.display, '');
  assert.equal(men.card.gridArea, '');
  assert.equal(neutral.card.gridArea, '');
});

test('BBC keeps later slots in place when the lead remains visible', async () => {
  const lead = bbcPromoStory('How Brighton-style data helped Swans hire new boss', 'Swansea');
  lead.promo.type = 'feature';
  const second = bbcPromoStory('BBC to show Dundee & Aberdeen ties', 'Scottish Cup');
  const women = bbcPromoStory('Two WSL players apologise', 'Netherlands');
  const fourth = bbcPromoStory('NI heading in the right direction', 'NI Men');
  const cards = [lead.card, second.card, women.card, fourth.card];
  cards.forEach((card, index) => { card.originalGridArea = `p${index + 1}`; });
  const advert = new Element('li');
  advert.originalGridArea = 'extra';
  const grid = new Element('ul').append(...cards.slice(0, 3), advert, fourth.card);
  const body = new Element('body').append(grid);
  const html = new Element('html').append(body);
  const context = {
    URL,
    document: { body, documentElement: html, querySelectorAll: (selector) => html.querySelectorAll(selector) },
    chrome: { storage: {
      local: { get: async () => ({ hideWomen: true }) },
      onChanged: { addListener() {} }
    } },
    getComputedStyle: (element) => ({
      gridTemplateAreas: element === grid ? '"p1 p2 p3 extra p4"' : 'none',
      gridArea: element.originalGridArea || 'auto'
    }),
    MutationObserver: class { observe() {} },
    setTimeout
  };
  vm.runInNewContext(fs.readFileSync('matcher.js', 'utf8'), context);
  vm.runInNewContext(fs.readFileSync('content.js', 'utf8'), context);
  await new Promise(setImmediate);
  assert.equal(women.card.display, 'none');
  assert.equal(lead.card.gridArea || lead.card.originalGridArea, 'p1');
  assert.equal(second.card.gridArea, '');
  assert.equal(fourth.card.gridArea, '');
  assert.equal(advert.gridArea, '');
});

function story(title, category) {
  const card = new Element('li');
  const headline = new Element('h3').append(new Element('a', title, 'https://www.bbc.com/sport/articles/abc'));
  const metadata = new Element('ul').append(
    new Element('li').append(new Element('a', category, 'https://www.bbc.com/sport/football'))
  );
  card.append(headline, metadata);
  return { card, metadataLink: metadata.querySelector('a[href]') };
}

test('hides the whole BBC story using its category and honors both switches', async () => {
  const women = story("London City's 'bravery' paying off in top three pursuit", "Women's Football");
  const men = story('Man Utd target Fulham player', 'Premier League');
  const neutral = story('Rugby League World Cup preview', 'Rugby League');
  const body = new Element('body').append(
    new Element('section').append(new Element('ul').append(women.card, men.card, neutral.card))
  );
  const html = new Element('html').append(body);
  const settings = {
    hideWomen: true,
    hideMen: false,
    hiddenSports: [],
    hideCustom: false,
    customTerm: ''
  };
  let onChanged;
  const context = {
    URL,
    document: { body, documentElement: html, querySelectorAll: (selector) => html.querySelectorAll(selector) },
    chrome: {
      storage: {
        local: { get: async () => ({ ...settings }) },
        onChanged: { addListener: (listener) => { onChanged = listener; } }
      }
    },
    MutationObserver: class { observe() {} },
    setTimeout
  };
  vm.runInNewContext(fs.readFileSync('matcher.js', 'utf8'), context);
  vm.runInNewContext(fs.readFileSync('content.js', 'utf8'), context);
  await new Promise(setImmediate);

  assert.equal(women.card.display, 'none');
  assert.equal(women.metadataLink.display, '');
  assert.equal(men.card.display, '');
  assert.equal(neutral.card.display, '');

  settings.hideWomen = false;
  settings.hideMen = true;
  onChanged({ hideWomen: {}, hideMen: {} }, 'local');
  await new Promise(setImmediate);
  assert.equal(women.card.display, '');
  assert.equal(men.card.display, 'none');
  assert.equal(neutral.card.display, '');

  settings.hideWomen = true;
  onChanged({ hideWomen: {} }, 'local');
  await new Promise(setImmediate);
  assert.equal(women.card.display, 'none');
  assert.equal(men.card.display, 'none');

  settings.hideWomen = false;
  settings.hideMen = false;
  onChanged({ hideWomen: {}, hideMen: {} }, 'local');
  await new Promise(setImmediate);
  assert.equal(women.card.display, '');
  assert.equal(men.card.display, '');

  settings.hiddenSports = ['rugby'];
  onChanged({ hiddenSports: {} }, 'local');
  await new Promise(setImmediate);
  assert.equal(women.card.display, '');
  assert.equal(men.card.display, '');
  assert.equal(neutral.card.display, 'none');

  settings.hiddenSports = [];
  settings.hideCustom = true;
  settings.customTerm = 'London City';
  onChanged({ hiddenSports: {}, hideCustom: {}, customTerm: {} }, 'local');
  await new Promise(setImmediate);
  assert.equal(women.card.display, 'none');
  assert.equal(men.card.display, '');
  assert.equal(neutral.card.display, '');

  delete settings.hideWomen;
  settings.enabled = true;
  settings.hideCustom = false;
  settings.customTerm = '';
  onChanged({ hideWomen: {}, hideCustom: {}, customTerm: {} }, 'local');
  await new Promise(setImmediate);
  assert.equal(women.card.display, '');
});

test('sport rules are distinct and keep similar sports separate', () => {
  const context = { URL, decodeURIComponent };
  vm.runInNewContext(fs.readFileSync('matcher.js', 'utf8'), context);
  const { sports, classify } = context.sportsFilterMatcher;
  assert.equal(new Set(sports.map((sport) => sport.id)).size, sports.length);
  assert(sports.length >= 25);
  assert(classify('NFL American football').sports.includes('americanFootball'));
  assert(!classify('NFL American football').sports.includes('soccer'));
  assert(classify('Field hockey final').sports.includes('fieldHockey'));
  assert(!classify('Field hockey final').sports.includes('iceHockey'));
  assert(classify('Wimbledon tennis final').sports.includes('tennis'));
  assert(classify('Pickleball tournament', '', 'pickleball').custom);
  assert(!classify('Tennis tournament', '', 'pickleball').custom);
});
