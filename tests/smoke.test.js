// Run: npm test  (Node 18+, no installs needed)
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

class El {
  constructor(tag) { this.tag = tag; this.children = []; this._v = ''; this._t = ''; this.hidden = false; this.open = false; this.checked = false; this.selectedIndex = 0; this.dataset = {}; }
  get value() { return this._v; } set value(v) { this._v = String(v); }
  get textContent() { return this._t + this.children.map(c => typeof c === 'string' ? c : c.textContent).join(''); }
  set textContent(v) { this._t = String(v); this.children = []; }
  append(...c) { this.children.push(...c); for (const x of c) if (x.tag === 'opt' && !this._v) this._v = x._v; }
  replaceChildren(...c) { this.children = []; this.append(...c); }
  find(fn) { for (const c of this.children) { if (typeof c === 'string') continue; if (fn(c)) return c; const d = c.find(fn); if (d) return d; } }
  querySelector(s) { return this.find(c => c.className === s.slice(1)); }
  setAttribute() {} scrollIntoView() {}
}

function start({ hash = '', store = {} } = {}) {
  const els = {}, $ = id => els[id] || (els[id] = new El(id));
  $('pan').selectedIndex = 3; $('pan').value = 0; $('size').value = 'm';
  const Option = function (name, value) { const o = new El('opt'); o.textContent = name; o.value = value; return o; };
  const location = { hash, href: 'https://example.test/', pathname: '/', search: '', protocol: 'https:' };
  const ctx = vm.createContext({
    Option, location, navigator: {}, addEventListener() {},
    history: { replaceState: (a, b, url) => { location.hash = url.startsWith('#') ? url : ''; } },
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } },
    document: { getElementById: $, createElement: t => new El(t), querySelectorAll: () => [], addEventListener() {} },
  });
  vm.runInContext(read('js/data.js') + read('js/app.js') + ';globalThis.api={bakes,cats,trending,fill,calc,applyFilter,scaleText,cupGrams,cards:()=>Object.values(cardEls),card:i=>cardEls[i]||trendEls[i]}', ctx);
  return { $, location, store, ...ctx.api };
}

function open(app, id) { const d = app.card(id); d.open = true; d.ontoggle(); return d; }
const unit = (app, u) => app.$(u === 'F' ? 'uf' : 'uc').onclick();
const fan = app => app.$('fan').textContent;
const recipes = app => app.bakes.filter(b => b.ingredients);

test('every recipe has a card that shows its oven setting', () => {
  const app = start();
  assert.strictEqual(app.cards().length, recipes(app).length);
  for (const b of recipes(app)) assert.match(open(app, b.id).querySelector('.mine').textContent, /\d+°C/);
});

test('butter cake: 175 top and bottom gives 155°C fan', () => {
  const app = start(); open(app, 'butter-cake');
  assert.strictEqual(fan(app), '155°C');
});

test('chiffon shows the fan-off figure first', () => {
  const app = start(); open(app, 'chiffon-cake');
  assert.strictEqual(fan(app), '180°C');
});

test('pizza weights bottom heat 65%', () => {
  const app = start(); open(app, 'pizza');
  app.$('top').value = 170; app.$('bot').value = 210; app.calc();
  assert.strictEqual(fan(app), '175°C');
});

test('°F presets match the source figures, also after switching units', () => {
  const app = start();
  for (const [id, f, c] of [['butter-cake', '350', '175'], ['macarons', '325', '160'], ['meringue', '225', '105'], ['focaccia', '425', '220'], ['pizza', '425', '215']]) {
    open(app, id); unit(app, 'F');
    assert.strictEqual(app.$('top').value, f);
    unit(app, 'C');
    assert.strictEqual(app.$('top').value, c);
  }
});

test('cookies show the fan figure the source states', () => {
  const app = start(); open(app, 'cookies');
  assert.strictEqual(fan(app), '175°C');
  unit(app, 'F');
  assert.strictEqual(fan(app), '350°F');
});

test('no start-checking tip when there is no time', () => {
  const app = start(); app.$('item').value = 'other'; app.fill();
  assert.doesNotMatch(app.$('tips').textContent, /Start checking/);
});

test('every entry is complete and has its own link name', () => {
  const app = start(), ids = [...app.bakes, ...app.trending].map(x => x.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  const keys = app.cats.map(c => c[0]);
  for (const b of app.bakes) {
    assert.ok(keys.includes(b.cat) || b.cat === 'other', b.id + ' category');
    for (const k of ['top', 'bottom', 'min', 'max']) assert.strictEqual(typeof b[k], 'number', b.id + ' ' + k);
    if (b.cat !== 'other') for (const k of ['yield', 'ingredients', 'steps', 'url', 'site', 'rating', 'sourceOven']) assert.ok(b[k], b.id + ' ' + k);
  }
});

test('search finds recipes by name or ingredient', () => {
  const app = start(), shown = () => app.cards().filter(d => !d.hidden).map(d => d.dataset.id);
  app.$('search').value = 'banana'; app.applyFilter();
  assert.deepStrictEqual([...shown()], ['banana-cake']);
  app.$('search').value = 'cocoa'; app.applyFilter();
  assert.ok(shown().includes('brownies'));
  app.$('search').value = 'zzzz'; app.applyFilter();
  assert.strictEqual(app.$('nomatch').hidden, false);
});

test('a link opens its recipe, and opening a recipe sets the link', () => {
  const app = start({ hash: '#brownies' });
  assert.strictEqual(app.card('brownies').open, true);
  assert.strictEqual(app.$('item').value, 'brownies');
  open(app, 'scones');
  assert.strictEqual(app.location.hash, '#scones');
});

test('ticks are remembered', () => {
  const store = {}, box = app => app.card('cookies').find(x => x.tag === 'li').find(x => x.type === 'checkbox');
  const first = start({ store }), a = box(first);
  a.checked = true; a.onchange();
  assert.strictEqual(box(start({ store })).checked, true);
});

test('scaling changes amounts but not sizes or temperatures', () => {
  const { scaleText } = start();
  assert.strictEqual(scaleText('226 g (1 cup) unsalted butter', 2), '452 g (2 cups) unsalted butter');
  assert.strictEqual(scaleText('2 cups (12 oz) chips', 0.5), '1 cup (6 oz) chips');
  assert.strictEqual(scaleText('Egg wash: 1 egg + 1 tbsp milk', 2), 'Egg wash: 2 eggs + 2 tbsp milk');
  assert.strictEqual(scaleText('3 egg whites, room temperature', 2), '6 egg whites, room temperature');
  assert.strictEqual(scaleText('3 large eggs', 0.5), '1½ large eggs');
  assert.strictEqual(scaleText('80 g cold salted butter, 1 cm cubes', 2), '160 g cold salted butter, 1 cm cubes');
  assert.strictEqual(scaleText('425 g warm water (32°C / 90°F)', 2), '850 g warm water (32°C / 90°F)');
  assert.strictEqual(scaleText('10 ice cream cups (7 cm)', 2), '20 ice cream cups (7 cm)');
});

test('cup weights are added only where the source gives no weight', () => {
  const { cupGrams } = start();
  assert.strictEqual(cupGrams('3 cups all-purpose flour', 1), '≈ 360 g');
  assert.strictEqual(cupGrams('1 cup light brown sugar, packed', 1), '≈ 213 g');
  assert.strictEqual(cupGrams('226 g (1 cup) unsalted butter', 1), '');
  assert.strictEqual(cupGrams('½ cup evaporated milk', 1), '');
});

test('offline file list exists', () => {
  const files = JSON.parse(read('sw.js').match(/const FILES=(\[.*?\]);/)[1].replace(/'/g, '"'));
  for (const f of files) if (f !== './') assert.ok(fs.existsSync(path.join(root, f)), f);
});
