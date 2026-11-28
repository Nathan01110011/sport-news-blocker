const womenInput = document.querySelector('#hide-women');
const menInput = document.querySelector('#hide-men');
const customInput = document.querySelector('#hide-custom');
const customTermInput = document.querySelector('#custom-term');
const sportsList = document.querySelector('#sports-list');
const sports = sportsFilterMatcher.sports;

for (const group of [...new Set(sports.map((sport) => sport.group))]) {
  const wrapper = document.createElement('div');
  wrapper.className = 'sport-group';
  const title = document.createElement('h3');
  title.textContent = group;
  const grid = document.createElement('div');
  grid.className = 'sport-grid';
  for (const sport of sports.filter((item) => item.group === group)) {
    const label = document.createElement('label');
    label.className = 'toggle';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.dataset.sport = sport.id;
    label.append(checkbox, document.createTextNode(sport.label));
    grid.append(label);
  }
  wrapper.append(title, grid);
  sportsList.append(wrapper);
}

const sportInputs = [...sportsList.querySelectorAll('input[data-sport]')];

function saveSports() {
  const hiddenSports = sportInputs.filter((input) => input.checked)
    .map((input) => input.dataset.sport);
  chrome.storage.local.set({ hiddenSports });
}

chrome.storage.local.get([
  'hideWomen', 'hideMen', 'hiddenSports', 'hideCustom', 'customTerm'
]).then((settings) => {
  womenInput.checked = settings.hideWomen ?? false;
  menInput.checked = settings.hideMen ?? false;
  customInput.checked = settings.hideCustom ?? false;
  customTermInput.value = settings.customTerm ?? '';
  const selected = new Set(settings.hiddenSports || []);
  for (const input of sportInputs) input.checked = selected.has(input.dataset.sport);
});

womenInput.addEventListener('change', () => {
  chrome.storage.local.set({ hideWomen: womenInput.checked });
});

menInput.addEventListener('change', () => {
  chrome.storage.local.set({ hideMen: menInput.checked });
});

sportsList.addEventListener('change', saveSports);

document.querySelector('#select-all').addEventListener('click', () => {
  for (const input of sportInputs) input.checked = true;
  saveSports();
});

document.querySelector('#clear-sports').addEventListener('click', () => {
  for (const input of sportInputs) input.checked = false;
  saveSports();
});

customInput.addEventListener('change', () => {
  chrome.storage.local.set({ hideCustom: customInput.checked });
});

customTermInput.addEventListener('input', () => {
  chrome.storage.local.set({ customTerm: customTermInput.value.trim() });
});
