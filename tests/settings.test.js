const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function settingsPage(saved) {
  const controls = new Map();
  function element() {
    return {
      children: [],
      dataset: {},
      checked: false,
      value: '',
      append(...children) { this.children.push(...children); },
      addEventListener() {},
      querySelectorAll(selector) {
        const matches = [];
        function visit(node) {
          for (const child of node.children || []) {
            if (selector === 'input[data-sport]' && child.dataset?.sport) matches.push(child);
            visit(child);
          }
        }
        visit(this);
        return matches;
      }
    };
  }
  const document = {
    createElement: element,
    createTextNode: (text) => ({ text }),
    querySelector(selector) {
      if (!controls.has(selector)) controls.set(selector, element());
      return controls.get(selector);
    }
  };
  const context = {
    URL,
    document,
    chrome: { storage: { local: { get: async () => saved, set() {} } } }
  };
  vm.runInNewContext(fs.readFileSync('matcher.js', 'utf8'), context);
  vm.runInNewContext(fs.readFileSync('popup.js', 'utf8'), context);
  return { controls };
}

test('settings start with every filter off, ignoring the retired enabled flag', async () => {
  const { controls } = settingsPage({ enabled: true });
  await new Promise(setImmediate);
  assert.equal(controls.get('#hide-men').checked, false);
  assert.equal(controls.get('#hide-women').checked, false);
  assert.equal(controls.get('#hide-custom').checked, false);
  assert.equal(controls.get('#sports-list').querySelectorAll('input[data-sport]').length, 31);
  assert(controls.get('#sports-list').querySelectorAll('input[data-sport]').every((input) => !input.checked));
});

test('explicit saved filter choices remain selected', async () => {
  const { controls } = settingsPage({ hideWomen: true, hiddenSports: ['rugby'] });
  await new Promise(setImmediate);
  assert.equal(controls.get('#hide-women').checked, true);
  const sports = controls.get('#sports-list').querySelectorAll('input[data-sport]');
  assert.equal(sports.filter((input) => input.checked).length, 1);
  assert.equal(sports.find((input) => input.checked).dataset.sport, 'rugby');
});

test('settings open only for a fresh install', () => {
  const listeners = {};
  let opened = 0;
  vm.runInNewContext(fs.readFileSync('background.js', 'utf8'), {
    chrome: { runtime: {
      onInstalled: { addListener: (fn) => { listeners.installed = fn; } },
      onStartup: { addListener: (fn) => { listeners.startup = fn; } },
      openOptionsPage: () => { opened++; }
    } }
  });
  listeners.installed({ reason: 'install' });
  listeners.installed({ reason: 'update' });
  listeners.installed({ reason: 'chrome_update' });
  assert.equal(listeners.startup, undefined);
  assert.equal(opened, 1);

  const manifest = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
  assert.equal(manifest.options_ui.page, 'popup.html');
  assert.equal(manifest.options_ui.open_in_tab, true);
  assert.equal(manifest.background.service_worker, 'background.js');
  for (const icon of [...Object.values(manifest.icons), ...Object.values(manifest.action.default_icon)]) {
    assert(fs.existsSync(icon), `missing icon: ${icon}`);
  }
});

test('men appear before women in the settings markup', () => {
  const html = fs.readFileSync('popup.html', 'utf8');
  assert(html.indexOf('id="hide-men"') < html.indexOf('id="hide-women"'));
});
