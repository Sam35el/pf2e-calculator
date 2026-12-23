// Прогон тестов движка в Node — тот же набор, что открывается в tests/tests.html.
// Используется локально (node tests/run-node.mjs) и в CI (.github/workflows/tests.yml).
// Возвращает код 1, если есть провалы.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Порядок совпадает с tests/tests.html.
const files = [
  'data/classes.js', 'data/ancestries.js', 'data/heritages.js', 'data/backgrounds.js',
  'data/feats.js', 'data/spells.js', 'data/weapons.js', 'data/armor.js', 'data/choices.js',
  'data/boosts.js', 'data/choice-modifiers.js', 'data/spell-progression.js',
  'data/proficiencies.js', 'engine.js', 'storage.js',
  'tests/fixtures/legacy-characters.js', 'tests/tests.js',
  'tests/hp-regression.js'
];

// Минимальная заглушка DOM: tests.js пишет результаты в #results и #summary.
const results = { items: [], appendChild(el) { this.items.push(el); } };
const stub = { textContent: '', className: '', innerHTML: '', appendChild() {} };
globalThis.document = {
  getElementById: (id) => (id === 'results' ? results : stub),
  createElement: () => ({ className: '', textContent: '' }),
  querySelectorAll: () => [],
  addEventListener: () => {}
};
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k)
};
globalThis.window = { print() {}, addEventListener() {}, location: { href: '' }, localStorage: globalThis.localStorage };
globalThis.showToast = () => {};

let src = '';
for (const f of files) {
  src += '\n;\n' + fs.readFileSync(path.join(root, f), 'utf8').replace(/^'use strict';$/m, '');
}
(0, eval)(src);

const texts = results.items.map((i) => i.textContent);
const failed = texts.filter((t) => t.startsWith('\u2717'));
console.log(`Проверок: ${texts.length}, провалов: ${failed.length}`);
failed.forEach((t) => console.log(t));
process.exit(failed.length ? 1 : 0);
