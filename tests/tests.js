// Тесты чистого движка engine.js. Запуск: открыть tests/tests.html в браузере.
'use strict';

let passed = 0, failed = 0;
const results = document.getElementById('results');

function check(name, cond) {
  const li = document.createElement('li');
  li.className = cond ? 'ok' : 'fail';
  li.textContent = (cond ? '✓ ' : '✗ ') + name;
  results.appendChild(li);
  cond ? passed++ : failed++;
}
function eq(name, actual, expected) {
  check(`${name} — ожидалось ${JSON.stringify(expected)}, получено ${JSON.stringify(actual)}`, actual === expected);
}

// Базовый ввод: воин-человек, происхождение «Воин», всё по умолчанию.
function baseInput(overrides = {}) {
  return {
    name: 'Тест', cls: 'fighter', anc: 'human', bg: 'warrior',
    armor: 'none', shield: 'none', raiseShield: true,
    bgBoostChoice: 'str', ancestryFree: {}, bgFree: null, freeBoosts: {},
    classKeyAbility: 'str', choices: {}, feats: [], spells: [], weapon: null,
    trainedSkills: ['athletics'], versatileHeritage: false,
    ...overrides
  };
}

// PLACEHOLDER - will fail intentionally if not replaced properly
eq('PLACEHOLDER_DO_NOT_COMMIT', 1, 0);
