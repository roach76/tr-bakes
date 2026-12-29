// Run: npm test  (Node 18+, no installs needed)
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');

class El {
  constructor(tag) { this.tag = tag; this.children = []; this._v = ''; this._t = ''; this.hidden = false; this.open = false; this.selectedIndex = 0;
    this.dataset = new Proxy({}, { set: (o, k, v) => { o[k] = String(v); return true; } }); }
  get value() { return this._v; } set value(v) { this._v = String(v); }
  get textContent() { return this._t + this.children.map(c => typeof c === 'string' ? c : c.textContent).join(''); }
  set textContent(v) { this._t = String(v); this.children = []; }
  append(...c) { this.children.push(...c); for (const x of c) if (x.tag === 'opt' && !this._v) this._v = x._v; }
  replaceChildren(...c) { this.children = []; this.append(...c); }
  querySelector() { return this.children.find(c => c.className === 'mine'); }
  setAttribute() {} scrollIntoView() {}
}

function load() {
  const els = {}, $ = id => els[id] || (els[id] = new El(id));
  $('pan').selectedIndex = 3; $('pan').value = 0; $('size').value = 'm';
  const Option = function (name, value) { const o = new El('opt'); o.textContent = name; o.value = value; return o; };
  const ctx = vm.createContext({ Option, document: { getElementById: $, createElement: t => new El(t), querySelectorAll: () => [] } });
  vm.runInContext(read('data.js') + read('app.js') + ';globalThis.api={cards,items,recipes,cats,trending,trendCat,fill,calc}', ctx);
  return { $, ...ctx.api };
}

function open(app, i) { const d = app.cards().find(c => c.dataset.i === String(i)); d.open = true; d.ontoggle(); return d; }

test('every recipe has a card that shows its oven setting', () => {
  const app = load();
  assert.strictEqual(app.cards().length, Object.keys(app.recipes).length);
  for (const d of app.cards()) { open(app, d.dataset.i); assert.match(d.querySelector().textContent, /\d+°C/); }
});

test('butter cake: 175 top and bottom gives 155°C fan', () => {
  const app = load(); open(app, 0);
  assert.strictEqual(app.$('fan').textContent, '155°C');
});

test('chiffon shows the fan-off figure first', () => {
  const app = load(); open(app, 1);
  assert.strictEqual(app.$('fan').textContent, '180°C');
});

test('pizza weights bottom heat 65%', () => {
  const app = load(); open(app, 9);
  app.$('top').value = 170; app.$('bot').value = 210; app.calc();
  assert.strictEqual(app.$('fan').textContent, '175°C');
});

const unit = (app, u) => app.$(u === 'F' ? 'uf' : 'uc').onclick();

test('°F presets match the source figures, also after switching units', () => {
  const app = load();
  for (const [i, f] of [[0, '350'], [12, '325'], [13, '225'], [16, '425'], [9, '425']]) {
    open(app, i); unit(app, 'F');
    assert.strictEqual(app.$('top').value, f);
    unit(app, 'C');
    assert.strictEqual(app.$('top').value, String(app.items[i][1]));
  }
});

test('cookies show the fan figure the source states', () => {
  const app = load(); open(app, 6);
  assert.strictEqual(app.$('fan').textContent, '175°C');
  unit(app, 'F');
  assert.strictEqual(app.$('fan').textContent, '350°F');
});

test('no start-checking tip when there is no time', () => {
  const app = load(); app.$('item').value = 14; app.fill();
  assert.doesNotMatch(app.$('tips').textContent, /Start checking/);
});

test('data lists stay in step', () => {
  const app = load(), recipes = Object.keys(app.recipes).map(Number);
  assert.deepStrictEqual([...app.cats.flatMap(c => [...c[2]])].sort((a, b) => a - b), recipes);
  for (const i of recipes) assert.ok(app.items[i], 'no preset for recipe ' + i);
  assert.strictEqual(app.trendCat.length, app.trending.length);
});

// app.js refers to items by index, so their positions must not move
test('items keep their positions', () => {
  const names = load().items.map(x => x[0]);
  const fixed = { 4: 'Muffins', 6: 'Cookies', 8: 'Sandwich loaf', 9: 'Pizza', 11: 'Egg tarts', 13: 'Meringue', 14: 'Other (my own recipe)', 16: 'Focaccia', 17: 'Ciabatta', 18: 'Baguette', 19: 'Sourdough loaf', 23: 'Banana cake' };
  for (const [i, n] of Object.entries(fixed)) assert.strictEqual(names[i], n);
});
