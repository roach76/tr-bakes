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
  vm.runInContext(read('data.js') + read('app.js') + ';globalThis.api={cards,items,recipes,fill,calc}', ctx);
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
