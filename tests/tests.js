// Тесты чистого движка engine.js. Запуск: открыть tests/tests.html в браузере.
'use strict';

let passed = 0, failed = 0;
const results = document.getElementById('results');

function check(name, cond) {
  const li = document.createElement('li');
  li.className = cond ? 'ok' : 'fail';
  li.textContent = (cond ? '\u2713 ' : '\u2717 ') + name;
  results.appendChild(li);
  cond ? passed++ : failed++;
}
function eq(name, actual, expected) {
  check(`${name} \u2014 \u043e\u0436\u0438\u0434\u0430\u043b\u043e\u0441\u044c ${JSON.stringify(expected)}, \u043f\u043e\u043b\u0443\u0447\u0435\u043d\u043e ${JSON.stringify(actual)}`, actual === expected);
}

// TEMPORARY minimal suite until full restore - engine smoke tests
eq('scoreToMod(18)', scoreToMod(18), 4);
eq('scoreToMod(10)', scoreToMod(10), 0);
eq('scoreToMod(9)', scoreToMod(9), -1);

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

{
  const r = computeCharacter(baseInput());
  check('computeCharacter(baseInput) returns scores', !!r.scores);
  check('computeCharacter(baseInput) returns hp', typeof r.hp === 'number');
}

// ===== Итог =====
const summary = document.getElementById('summary');
if (summary) {
  summary.textContent = `Пройдено: ${passed} · Провалено: ${failed}`;
  summary.className = failed ? 'fail' : 'ok';
}
console.log(`Tests: ${passed} passed, ${failed} failed`);
