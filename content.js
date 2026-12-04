(() => {
  const hidden = new Map();
  const gridOverrides = new Map();
  const headingSelector = 'h1, h2, h3, h4';
  const storySelector = `${headingSelector}, a[href]`;
  let hideWomen = false;
  let hideMen = false;
  let hiddenSports = new Set();
  let hideCustom = false;
  let customTerm = '';
  let scanTimer;

  function hasActiveFilter() {
    return hideWomen || hideMen || hiddenSports.size > 0 || (hideCustom && !!customTerm);
  }

  function storyText(card) {
    // textContent joins neighboring elements without spaces on sites like BBC.
    // Add each headline and link separately so category words retain boundaries.
    const labels = [...card.querySelectorAll('h1, h2, h3, h4, a[href], p')]
      .map((element) => element.textContent.trim())
      .filter(Boolean);
    return [card.textContent, ...labels].join(' ');
  }

  // Climb past a category's nested list item to the largest container that
  // holds one story. Stop before a section that holds multiple headlines.
  function storyCard(element) {
    // BBC Sport uses paragraph headlines inside promos instead of heading tags.
    const promo = element.closest('[data-testid="promo"]');
    if (promo) return promo.closest('li') || promo;

    // These sites put a story's image, headline and metadata in one tile.
    const tile = element.closest('.sdc-site-carousel__rail-item, .PagePromo');
    if (tile) return tile;

    let card;
    for (let parent = element; parent && parent !== document.body; parent = parent.parentElement) {
      const headingCount = parent.querySelectorAll(headingSelector).length;
      if (headingCount > 1) break;
      if (headingCount === 1 && parent.querySelectorAll('a[href]').length <= 6) {
        card = parent;
      }
    }
    return card || element.closest('a[href]') || element;
  }

  function hide(element) {
    if (hidden.has(element)) return;
    hidden.set(element, {
      value: element.style.getPropertyValue('display'),
      priority: element.style.getPropertyPriority('display')
    });
    element.style.setProperty('display', 'none', 'important');
  }

  function show(element) {
    const previous = hidden.get(element);
    if (!previous) return;
    if (previous.value) {
      element.style.setProperty('display', previous.value, previous.priority);
    } else {
      element.style.removeProperty('display');
    }
    hidden.delete(element);
  }

  function restoreGridArea(element) {
    const previous = gridOverrides.get(element);
    if (!previous) return;
    if (previous.value) {
      element.style.setProperty('grid-area', previous.value, previous.priority);
    } else {
      element.style.removeProperty('grid-area');
    }
    gridOverrides.delete(element);
  }

  function reflowBbcGrid(grid) {
    if (!grid || typeof getComputedStyle !== 'function') return;
    const slots = [...new Set(getComputedStyle(grid).gridTemplateAreas.match(/\bp\d+\b/g) || [])]
      .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
    if (slots[0] !== 'p1') return;
    const items = [...grid.children].filter((item) => {
      const originalArea = gridOverrides.get(item)?.originalArea ||
        getComputedStyle(item).gridArea;
      return /^p\d+\b/.test(originalArea);
    });
    if (!items.some((item) => hidden.has(item))) {
      for (const item of items) restoreGridArea(item);
      return;
    }

    let position = 0;
    for (const item of items) {
      if (hidden.has(item)) {
        restoreGridArea(item);
        continue;
      }
      const slot = slots[position++];
      if (!slot) {
        restoreGridArea(item);
        continue;
      }
      if (!gridOverrides.has(item)) {
        gridOverrides.set(item, {
          value: item.style.getPropertyValue('grid-area'),
          priority: item.style.getPropertyPriority('grid-area'),
          originalArea: getComputedStyle(item).gridArea
        });
      }
      item.style.setProperty('grid-area', slot, 'important');
    }
  }

  function scan() {
    const matches = new Set();
    if (hasActiveFilter()) {
      for (const element of document.querySelectorAll(storySelector)) {
        if (element.closest('nav, header, footer, .quicklinks')) continue;
        if (element.matches('a[href]') && element.closest(headingSelector)) continue;
        const card = storyCard(element);
        if (matches.has(card)) continue;
        const heading = card.querySelector(headingSelector);
        const articleLink = heading?.querySelector('a[href]') ||
          heading?.closest('a[href]') || card.querySelector('a[href]');
        const category = sportsFilterMatcher.classify(
          storyText(card), articleLink?.href, customTerm
        );
        if ((hideWomen && category.women) ||
            (hideMen && category.men) ||
            (hideCustom && category.custom) ||
            category.sports.some((sport) => hiddenSports.has(sport))) {
          matches.add(card);
        }
      }
    }

    const affectedGrids = new Set([...matches, ...hidden.keys()]
      .map((element) => element.parentElement).filter(Boolean));
    for (const element of hidden.keys()) {
      if (!matches.has(element)) show(element);
    }
    for (const element of matches) hide(element);
    for (const grid of affectedGrids) reflowBbcGrid(grid);
  }

  function scheduleScan() {
    if (!hasActiveFilter() || scanTimer) return;
    scanTimer = setTimeout(() => {
      scanTimer = undefined;
      scan();
    }, 100);
  }

  const observer = new MutationObserver(scheduleScan);
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true
  });

  async function loadPreferences() {
    const settings = await chrome.storage.local.get([
      'hideWomen', 'hideMen', 'hiddenSports', 'hideCustom', 'customTerm'
    ]);
    hideWomen = settings.hideWomen ?? false;
    hideMen = settings.hideMen ?? false;
    hiddenSports = new Set(settings.hiddenSports || []);
    hideCustom = settings.hideCustom ?? false;
    customTerm = (settings.customTerm || '').trim();
    scan();
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' &&
        (changes.hideWomen || changes.hideMen ||
         changes.hiddenSports || changes.hideCustom || changes.customTerm)) {
      loadPreferences();
    }
  });
  loadPreferences();
})();
