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

// ===== Модификаторы характеристик =====
eq('scoreToMod(18)', scoreToMod(18), 4);
eq('scoreToMod(10)', scoreToMod(10), 0);
eq('scoreToMod(9)', scoreToMod(9), -1);

// ===== Пулы повышений =====
eq('Человек: 2 свободных повышения народа',
  computeScores({ anc: 'human' }).ancestryFreeCount, 2);
eq('Дварф: 1 свободное повышение народа',
  computeScores({ anc: 'dwarf' }).ancestryFreeCount, 1);

{
  const r = computeScores({ anc: 'dwarf' });
  eq('Дварф: Выносливость 12 (фикс.)', r.scores.con, 12);
  eq('Дварф: Харизма 8 (изъян народа −2)', r.scores.cha, 8);
  eq('Дварф: изъян помечен источником', r.sources.cha.includes('ancestryFlaw'), true);
}

// Правило одного шага: свободное повышение народа — не в фиксированные.
{
  const r = computeScores({ anc: 'dwarf', ancestryFree: { con: true, str: true } });
  eq('Дварф: свободное не применяется к Выносливости (фикс.)', r.scores.con, 12);
  eq('Дварф: одно повышение Выносливости, не два', r.sources.con.length, 1);
  eq('Дварф: свободное в Силу применено', r.scores.str, 12);
}
{
  const r = computeScores({ anc: 'dwarf', ancestryFree: { wis: true } });
  eq('Дварф: свободное не применяется к Мудрости (фикс.)', r.sources.wis.length, 1);
}
{
  // Человек: два свободных повышения — только в разные характеристики.
  const r = computeScores({ anc: 'human', ancestryFree: { str: true, dex: true } });
  eq('Человек: два свободных в разные характеристики (str)', r.scores.str, 12);
  eq('Человек: два свободных в разные характеристики (dex)', r.scores.dex, 12);
}

{
  // 4 повышения Силы: народ (своб.) + фон (выбор) + класс + свободное = 18.
  const r = computeCharacter(baseInput({
    ancestryFree: { str: true }, bgBoostChoice: 'str', freeBoosts: { str: true }
  }));
  eq('Максимум характеристики на 1 уровне = 18', r.scores.str, 18);
}

{
  // Свободное повышение фона не может совпадать с выбранным из пары.
  const r = computeScores({
    anc: 'human', bg: 'warrior', bgBoostChoice: 'str', bgFree: 'str', classBoostStat: 'str'
  });
  eq('bgFree совпал с bgFixed — применён только один', r.scores.str, 14);
}

{
  // Лимит свободных повышений народа: третий не применяется.
  const r = computeScores({
    anc: 'human', ancestryFree: { str: true, dex: true, con: true }
  });
  eq('Народ: максимум 2 свободных (str)', r.scores.str, 12);
  eq('Народ: максимум 2 свободных (dex)', r.scores.dex, 12);
  eq('Народ: третье свободное отброшено (con)', r.scores.con, 10);
}

// ===== Атака: характеристика и владение =====
{
  // Воин, Сила 18, длинный меч (особое, владение Э).
  const r = computeCharacter(baseInput({
    ancestryFree: { str: true }, freeBoosts: { str: true }, weapon: 'longsword'
  }));
  eq('Воин, длинный меч: атака = Сила(+4) + 1 + Э(+4)', r.attack.bonus, 9);
  eq('Воин, длинный меч: урон 1d8 +4', r.attack.damage, '1d8 +4');
  eq('Воин, длинный меч: атака от Силы', r.attack.attackStat, 'str');
}

{
  // Волшебник с длинным мечом: атака от Силы (не Интеллекта!), владения нет.
  const r = computeCharacter(baseInput({
    cls: 'wizard', bg: 'scholar', bgBoostChoice: 'int', classKeyAbility: 'int',
    ancestryFree: { int: true }, freeBoosts: { int: true },
    choices: { school: 'battle-magic' }, weapon: 'longsword', trainedSkills: []
  }));
  eq('Волшебник, длинный меч: атака от Силы', r.attack.attackStat, 'str');
  eq('Волшебник, длинный меч: бонус = Сила(0), уровень не добавлен', r.attack.bonus, 0);
  check('Волшебник, длинный меч: нет владения (предупреждение)',
    r.warnings.some(w => w.includes('Нет владения оружием')));
}

{
  // Плут-Вор: рапира — Ловкость к атаке и к урону.
  const r = computeCharacter(baseInput({
    cls: 'rogue', anc: 'elf', bg: 'criminal', bgBoostChoice: 'dex',
    ancestryFree: { dex: true }, freeBoosts: { dex: true },
    choices: { style: 'thief' }, weapon: 'rapier', trainedSkills: []
  }));
  eq('Вор, рапира: атака от Ловкости', r.attack.attackStat, 'dex');
  check('Вор, рапира: урон от Ловкости', r.attack.damageStat.includes('Вор'));
  eq('Вор, рапира: бонус = Лов(+4) + 1 + И(+2)', r.attack.bonus, 7);
}

{
  // Не-Вор: рапира — Ловкость к атаке (finesse), но урон от Силы.
  const r = computeCharacter(baseInput({
    cls: 'rogue', anc: 'elf', bg: 'criminal', bgBoostChoice: 'dex',
    ancestryFree: { dex: true }, freeBoosts: { dex: true },
    choices: { style: 'scoundrel' }, weapon: 'rapier', trainedSkills: []
  }));
  eq('Пройдоха, рапира: атака от Ловкости (finesse)', r.attack.attackStat, 'dex');
  eq('Пройдоха, рапира: урон без модификатора (Сила 10)', r.attack.damage, '1d6');
}

{
  // Копьё: метательный режим — атака Ловкостью, урон с Силой.
  const r = computeCharacter(baseInput({
    ancestryFree: { str: true }, freeBoosts: { str: true }, weapon: 'spear'
  }));
  eq('Копьё, ближний бой: атака от Силы', r.attack.bonus, 9);
  eq('Копьё, метание: атака Лов(0) + 1 + Э(4)', r.attack.thrown.bonus, 5);
  eq('Копьё, метание: урон с Силой', r.attack.thrown.damage, '1d6 +4');
}

{
  // Праща: дальнобойное, propulsive — +½ Силы к урону.
  const r = computeCharacter(baseInput({
    ancestryFree: { str: true }, freeBoosts: { str: true }, weapon: 'sling'
  }));
  eq('Праща: атака от Ловкости', r.attack.attackStat, 'dex');
  eq('Праща: урон 1d6 +2 (½ Силы +4)', r.attack.damage, '1d6 +2');
}

{
  // Варвар: ярость добавляется к урону ближнего боя.
  const r = computeCharacter(baseInput({
    cls: 'barbarian', choices: { instinct: 'giant' }, weapon: 'greataxe'
  }));
  check('Варвар (великан): урон содержит ярость +6', r.attack.damage.includes('ярость +6'));
}

eq('Владение: воин + бастард (особое) = Э',
  weaponProficiency('fighter', WEAPONS.find(w => w.id === 'bastard-sword')), 4);
eq('Владение: волшебник + бастард = 0',
  weaponProficiency('wizard', WEAPONS.find(w => w.id === 'bastard-sword')), 0);
eq('Владение: стрелок + арбалет = Э',
  weaponProficiency('gunslinger', WEAPONS.find(w => w.id === 'crossbow')), 4);
eq('Владение: плут + рапира (specific) = И',
  weaponProficiency('rogue', WEAPONS.find(w => w.id === 'rapier')), 2);

// ===== КБ и броня =====
{
  const r = computeCharacter(baseInput({
    classKeyAbility: 'dex', ancestryFree: { dex: true }, bgFree: 'dex',
    freeBoosts: { dex: true }, armor: 'leather'
  }));
  eq('КБ: кожа, Лов 18 → 10+4+1+1+2', r.ac, 18);
}
{
  const r = computeCharacter(baseInput({
    cls: 'wizard', choices: { school: 'battle-magic' }, armor: 'fullplate', trainedSkills: []
  }));
  eq('КБ без владения бронёй: 10+0+6 (без бонуса владения)', r.ac, 16);
  check('Предупреждение о невладении бронёй', r.warnings.some(w => w.includes('Нет владения выбранной бронёй')));
}
eq('Штраф скорости: латы, Сила 10 → 10 фт', armorSpeedPenalty(ARMORS.fullplate, 10, false), 10);
eq('Штраф скорости: латы, Сила 18 → 5 фт', armorSpeedPenalty(ARMORS.fullplate, 18, false), 5);
eq('Необременённое железо: латы, Сила 10 → 0 фт', armorSpeedPenalty(ARMORS.fullplate, 10, true), 0);

// ===== Эффекты черт =====
{
  const base = computeCharacter(baseInput());
  const tough = computeCharacter(baseInput({ feats: ['gen-toughness'] }));
  eq('Крепость: ПЗ +1 на 1 уровне', tough.hp, base.hp + 1);
  const fleet = computeCharacter(baseInput({ feats: ['gen-fleet'] }));
  eq('Быстроногость: Скорость +5', fleet.speed, base.speed + 5);
}

{
  // ПЗ уровня: ПЗ народа + (ПЗ класса + мод. Выносливости) × уровень.
  const orcFighter = computeCharacter(baseInput({
    anc: 'orc',
    ancestryFree: { con: true, str: true },
    freeBoosts: {}
  }));
  eq('Орк-воин 1 ур.: ПЗ = 10 народа + 10 класса + мод. Выносливости', orcFighter.hp,
    10 + (10 + orcFighter.abilityMods.con));
  eq('Воин 1 ур.: Стойкость учитывает уровень и экспертный ранг',
    orcFighter.saves.fort, orcFighter.abilityMods.con + 1 + 4);
  eq('Воин 1 ур.: Реакция учитывает уровень и экспертный ранг',
    orcFighter.saves.ref, orcFighter.abilityMods.dex + 1 + 4);
  eq('Воин 1 ур.: Воля учитывает уровень и изученный ранг',
    orcFighter.saves.will, orcFighter.abilityMods.wis + 1 + 2);
  eq('Воин 1 ур.: Восприятие учитывает уровень и экспертный ранг',
    orcFighter.perception, orcFighter.abilityMods.wis + 1 + 4);
}
{
  const r = computeCharacter(baseInput({
    cls: 'monk', feats: ['monk-qi-spells'], trainedSkills: ['athletics']
  }));
  eq('Заклинания ци: 1 ФП у монаха', r.focus, 1);
}
{
  const r = computeCharacter(baseInput({
    cls: 'cleric', choices: { doctrine: 'cloistered', domain: 'healing' },
    feats: ['cleric-domain-initiate'], trainedSkills: []
  }));
  eq('Жрец-затворник + домен: 2 ФП', r.focus, 2);
}

// ===== СЛ заклинаний =====
{
  const r = computeCharacter(baseInput({
    cls: 'magus', choices: { hybrid: 'laughing-shadow' },
    bg: 'scholar', bgBoostChoice: 'int', ancestryFree: { int: true },
    freeBoosts: { int: true }, trainedSkills: []
  }));
  eq('Колдун: СЛ заклинаний от Интеллекта (16)', r.spellDC, 16);
  eq('Смеющаяся тень: Скорость +5', r.speed, 30);
}

// ===== Навыки =====
{
  const r = computeCharacter(baseInput({
    ancestryFree: { str: true }, freeBoosts: { str: true }
  }));
  const athletics = r.skills.find(s => s.id === 'athletics');
  eq('Атлетика обучена: Сила(+4) + 1 + 2', athletics.total, 7);
  const arcana = r.skills.find(s => s.id === 'arcana');
  eq('Аркана не обучена: только модификатор', arcana.total, 0);
}
{
  const r = computeCharacter(baseInput({ bg: 'guard', bgBoostChoice: 'str' }));
  check('Стражник: Запугивание обучено автоматически', r.autoTrained.includes('intimidation'));
}
{
  const r = computeCharacter(baseInput({
    cls: 'druid', choices: { order: 'storm' }, trainedSkills: []
  }));
  check('Орден бури: Акробатика обучена автоматически', r.autoTrained.includes('acrobatics'));
}
{
  const r = computeCharacter(baseInput({
    cls: 'fighter', bg: 'scholar', bgBoostChoice: 'int', trainedSkills: []
  }));
  check('Воин: предупреждение о невыбранном навыке класса',
    r.warnings.some(w => w.includes('Выберите навык класса')));
}
{
  // Фон «Воин» даёт Атлетику; выбор класса всё равно обязателен.
  const r = computeCharacter(baseInput({ cls: 'fighter', trainedSkills: [] }));
  check('Воин + фон Воин: выбор класса всё равно требуется',
    r.warnings.some(w => w.includes('Выберите навык класса')));
}
{
  // Повторная обученность: фон «Воин» уже даёт Атлетику, а Атлетика — ещё и
  // обязательный выбор воина. Вместо повторного обучения даётся +1 навык на выбор.
  const plain = computeCharacter(baseInput({ cls: 'fighter', bg: 'warrior', trainedSkills: ['arcana'] }));
  const dup = computeCharacter(baseInput({ cls: 'fighter', bg: 'warrior', trainedSkills: ['athletics'] }));
  eq('Повторная обученность: дубль засчитан', dup.skillDuplicates, 1);
  eq('Повторная обученность повышает квоту навыков', dup.skillQuota, plain.skillQuota + 1);
  check('Повторная обученность: навык засчитан как выбор класса',
    !dup.warnings.some(w => w.includes('Выберите навык класса')));
}
{
  // Квота навыков воина: 3 + мод. Интеллекта; фон «Воин» даёт Атлетику автоматически.
  const r = computeCharacter(baseInput({
    trainedSkills: ['arcana', 'crafting', 'deception', 'diplomacy']
  }));
  eq('Квота навыков воина на 1 уровне: 3', r.skillQuota, 3);
  check('Превышение квоты навыков → предупреждение',
    r.warnings.some(w => w.includes('лишних навыков')));
}
{
  const r = computeCharacter(baseInput({ cls: 'rogue', anc: 'elf', choices: { style: 'thief' }, feats: ['elven-lore'], trainedSkills: [] }));
  check('Знания эльфов: Природа обучена', r.autoTrained.includes('nature'));
  check('Знания эльфов: Аркана обучена', r.autoTrained.includes('arcana'));
}

// ===== Языки =====
eq('Языки: эльф + Инт +2 → 4 языка', getLanguages('elf', 2).total, 4);
eq('Языки: человек, Инт −1 → 1 базовый доп. язык', getLanguages('human', -1).extra, 1);
eq('Языки: человек, Инт +2 → 3 доп. языка', getLanguages('human', 2).extra, 3);
eq('Языки: человек, Инт +2 → 4 языка всего', getLanguages('human', 2).total, 4);

// ===== Валидация выборов =====
{
  const r = computeCharacter(baseInput({ cls: 'cleric', choices: {} }));
  check('Жрец без выборов: ошибки обязательных выборов', r.errors.length === 2);
}

// ===== Контракт computeCharacter: полная структура при незаполненных выборах =====
{
  // Полностью пустой ввод не должен бросать исключение и обязан вернуть
  // полную структуру результата (контракт: расчёт не прерывается).
  let r, threw = false;
  try { r = computeCharacter({}); } catch (e) { threw = true; }
  check('computeCharacter({}) не бросает исключение', !threw);
  if (r) {
    check('computeCharacter({}): errors — массив', Array.isArray(r.errors));
    check('computeCharacter({}): структура содержит scores', !!r.scores);
    check('computeCharacter({}): структура содержит abilityMods', !!r.abilityMods);
    check('computeCharacter({}): структура содержит saves', !!r.saves);
    check('computeCharacter({}): структура содержит bulk {limit, max}',
      !!r.bulk && typeof r.bulk.limit === 'number' && typeof r.bulk.max === 'number');
    check('computeCharacter({}): структура содержит skills (массив)', Array.isArray(r.skills));
  }
}
{
  // Варвар без выбора инстинкта: расчёт не прерывается, ошибка указана,
  // полная структура присутствует (в т.ч. вложенные поля для UI/PDF).
  let r, threw = false;
  try { r = computeCharacter(baseInput({ cls: 'barbarian', choices: {} })); } catch (e) { threw = true; }
  check('Варвар без инстинкта: не бросает исключение', !threw);
  check('Варвар без инстинкта: errors содержит «Инстинкт»',
    r.errors.some(e => e.includes('Инстинкт')));
  check('Варвар без инстинкта: abilityMods.wis доступен',
    !!r.abilityMods && typeof r.abilityMods.wis === 'number');
  check('Варвар без инстинкта: saves.fort доступен',
    !!r.saves && typeof r.saves.fort === 'number');
  check('Варвар без инстинкта: bulk.limit доступен',
    !!r.bulk && typeof r.bulk.limit === 'number');
}
{
  // Заполненный варвар: обязательных ошибок нет.
  const r = computeCharacter(baseInput({ cls: 'barbarian', choices: { instinct: 'giant' } }));
  eq('Варвар с инстинктом: нет ошибок обязательных выборов', r.errors.length, 0);
}
{
  // Воин: обязательных выборов класса нет — ошибок нет.
  const r = computeCharacter(baseInput({ cls: 'fighter' }));
  eq('Воин: нет ошибок обязательных выборов', r.errors.length, 0);
}
{
  // Смена класса на лету не бросает исключение и обновляет список ошибок.
  let ok = true;
  const errCounts = [];
  try {
    ['fighter', 'barbarian', 'cleric'].forEach(cls => {
      errCounts.push(computeCharacter(baseInput({ cls, choices: {} })).errors.length);
    });
  } catch (e) { ok = false; }
  check('Смена класса без исключений', ok);
  eq('Смена класса: ошибки обновляются (воин/варвар/жрец)',
    JSON.stringify(errCounts), JSON.stringify([0, 1, 2]));
}

// ===== Альтернативные повышения народа =====
{
  // Дварф с альтернативными повышениями: 2 универсальных вместо Вын/Мудр.
  const r = computeScores({ anc: 'dwarf', altAncestry: true });
  eq('Альт. повышения: Выносливость 10 (без фикс. повышения)', r.scores.con, 10);
  eq('Альт. повышения: два свободных', r.ancestryFreeCount, 2);
  const r2 = computeScores({ anc: 'dwarf', altAncestry: true, ancestryFree: { str: true, dex: true } });
  eq('Альт. повышения: свободные в Силу/Ловкость применены', r2.scores.str, 12);
  eq('Альт. повышения: Ловкость 12', r2.scores.dex, 12);
}

// ===== Доступность опций народа: альт. повышения / универсальная родословная =====
{
  // Народы с изъяном — альтернативные повышения доступны, универсальная
  // родословная — нет.
  ['dwarf', 'elf', 'gnome', 'goblin', 'halfling', 'leshy'].forEach(anc => {
    const a = ancestryOptionAvailability(anc);
    eq(`Опции народа ${anc}: альт. повышения доступны`, a.altBoosts, true);
    eq(`Опции народа ${anc}: универсальная родословная недоступна`, a.versatileHeritage, false);
  });
  // Человек: универсальная родословная доступна, альт. повышения — нет
  // (у человека уже два свободных повышения и нет изъяна).
  const human = ancestryOptionAvailability('human');
  eq('Опции народа human: альт. повышения недоступны', human.altBoosts, false);
  eq('Опции народа human: универсальная родословная доступна', human.versatileHeritage, true);
  // Орк: без изъяна — ни одна из опций не доступна.
  const orc = ancestryOptionAvailability('orc');
  eq('Опции народа orc: альт. повышения недоступны', orc.altBoosts, false);
  eq('Опции народа orc: универсальная родословная недоступна', orc.versatileHeritage, false);
  // Неизвестный народ: обе опции недоступны (защита от некорректного ключа).
  const unknown = ancestryOptionAvailability('nope');
  eq('Опции народа nope: альт. повышения недоступны', unknown.altBoosts, false);
  eq('Опции народа nope: универсальная родословная недоступна', unknown.versatileHeritage, false);
}

// ===== Добровольные понижения =====
{
  const r = computeScores({ anc: 'human', voluntaryFlaws: { str: true } });
  eq('Добровольное понижение: −1 к модификатору (значение 8)', r.scores.str, 8);
  eq('Добровольное понижение помечено источником', r.sources.str.includes('flaw'), true);
}
{
  // Предел модификатора −1: двойное понижение не опускает ниже 8.
  const r = computeScores({ anc: 'human', voluntaryFlaws: { str: true, dex: true, con: true } });
  eq('Понижение не опускает модификатор ниже −1', r.scores.str, 8);
}

// ===== Переносимый вес =====
{
  const r = computeCharacter(baseInput({
    ancestryFree: { str: true }, freeBoosts: { str: true }
  }));
  eq('Вес без штрафа: 5 + мод. Силы (+4)', r.bulk.limit, 9);
  eq('Максимальный вес: 10 + мод. Силы (+4)', r.bulk.max, 14);
}

// ===== Уровень и прогрессия =====
eq('clampLevel: 0 → 1', clampLevel(0), 1);
eq('clampLevel: 25 → 20', clampLevel(25), 20);
eq('clampLevel: не число → 1', clampLevel('abc'), 1);
{
  // Владение оружием по уровням (алхимик: простое И → Э(7) → М(15)).
  const club = WEAPONS.find(w => w.category === 'simple');
  eq('Алхимик: простое оружие 1 ур. = И', weaponProficiency('alchemist', club, 1), 2);
  eq('Алхимик: простое оружие 7 ур. = Э', weaponProficiency('alchemist', club, 7), 4);
  eq('Алхимик: простое оружие 15 ур. = М', weaponProficiency('alchemist', club, 15), 6);
}
{
  const c = (level) => computeCharacter(baseInput({
    cls: 'alchemist', classKeyAbility: 'int',
    choices: { researchField: 'bomber' }, trainedSkills: [], level
  }));
  const l1 = c(1), l9 = c(9), l11 = c(11), l15 = c(15), l17 = c(17);
  // Стойкость: Э(1) → М(11): +10 (уровень) +2 (ранг).
  eq('Алхимик: Стойкость 1→11 ур. (+12)', l11.saves.fort - l1.saves.fort, 12);
  // Реакция: Э(1) → М(15): +14 +2.
  eq('Алхимик: Реакция 1→15 ур. (+16)', l15.saves.ref - l1.saves.ref, 16);
  // Внимание: И(1) → Э(9): +8 +2.
  eq('Алхимик: Внимание 1→9 ур. (+10)', l9.perception - l1.perception, 10);
  // Классовая СЛ: И(1) → Э(9) → М(17).
  eq('Алхимик: СЛ класса 1→9 ур. (+10)', l9.classDC - l1.classDC, 10);
  eq('Алхимик: СЛ класса 9→17 ур. (+10)', l17.classDC - l9.classDC, 10);
}
{
  const noProg = computeCharacter(baseInput({ cls: 'ranger', level: 3 }));
  check('Класс без таблицы прогрессии: предупреждение',
    noProg.warnings.some(w => w.includes('Прогрессия класса')));
}

// ===== Анимист =====
{
  const club = WEAPONS.find(w => w.category === 'simple');
  eq('Анимист: простое оружие 1 ур. = И', weaponProficiency('animist', club, 1), 2);
  eq('Анимист: простое оружие 11 ур. = Э', weaponProficiency('animist', club, 11), 4);
}
{
  const c = (level) => computeCharacter(baseInput({
    cls: 'animist', choices: { practice: 'liturgist' }, trainedSkills: ['nature'], level
  }));
  const l1 = c(1);
  // Стойкость: И(1) → Э(3): +2 (уровень) +2 (ранг).
  eq('Анимист: Стойкость 1→3 ур. (+4)', c(3).saves.fort - l1.saves.fort, 4);
  // Воля: Э(1) → М(13): +12 +2.
  eq('Анимист: Воля 1→13 ур. (+14)', c(13).saves.will - l1.saves.will, 14);
  // Заклинания: И(1) → Э(7): +6 +2.
  eq('Анимист: СЛ заклинаний 1→7 ур. (+8)', c(7).spellDC - l1.spellDC, 8);
  // Заклинания: Э(7) → М(15): +8 +2.
  eq('Анимист: СЛ заклинаний 7→15 ур. (+10)', c(15).spellDC - c(7).spellDC, 10);
}
{
  const r = computeCharacter(baseInput({ cls: 'animist', choices: { practice: 'liturgist' }, trainedSkills: [] }));
  check('Анимист: обязателен выбор навыка класса',
    r.warnings.some(w => w.includes('Выберите навык класса')));
}

// ===== Бард =====
{
  const club = WEAPONS.find(w => w.category === 'simple');
  eq('Бард: простое оружие 1 ур. = И', weaponProficiency('bard', club, 1), 2);
  eq('Бард: простое оружие 11 ур. = Э', weaponProficiency('bard', club, 11), 4);
  eq('Бард: простое оружие 13 ур. = М', weaponProficiency('bard', club, 13), 6);
}
{
  const c = (level) => computeCharacter(baseInput({
    cls: 'bard', classKeyAbility: 'cha', choices: { muse: 'warrior' }, trainedSkills: [], level
  }));
  const l1 = c(1);
  // Стойкость: И(1) → Э(9): +8 (уровень) +2 (ранг).
  eq('Бард: Стойкость 1→9 ур. (+10)', c(9).saves.fort - l1.saves.fort, 10);
  // Реакция: И(1) → Э(3): +2 +2.
  eq('Бард: Реакция 1→3 ур. (+4)', c(3).saves.ref - l1.saves.ref, 4);
  // Воля: Э(1) → М(9): +8 +2.
  eq('Бард: Воля 1→9 ур. (+10)', c(9).saves.will - l1.saves.will, 10);
  // Воля: М(9) → Л(17): +8 +2.
  eq('Бард: Воля 9→17 ур. (+10)', c(17).saves.will - c(9).saves.will, 10);
  // Внимание: Э(1) → М(11): +10 +2.
  eq('Бард: Внимание 1→11 ур. (+12)', c(11).perception - l1.perception, 12);
  // Заклинания: И(1) → Э(7): +6 +2.
  eq('Бард: СЛ заклинаний 1→7 ур. (+8)', c(7).spellDC - l1.spellDC, 8);
  // Заклинания: Э(7) → М(15): +8 +2.
  eq('Бард: СЛ заклинаний 7→15 ур. (+10)', c(15).spellDC - c(7).spellDC, 10);
}

// ===== Совместимость сохранений (storage.js) =====
{
  const parsed = parseCharactersStore(STORAGE_FIXTURES.legacyStoreJson);
  eq('Старое сохранение: одна запись прочитана', Object.keys(parsed.characters).length, 1);
  const c = parsed.characters['legacy-barbarian-001'];
  check('Старое сохранение: персонаж найден по id', !!c);
  eq('Старое сохранение: класс сохранён', c.cls, 'barbarian');
  eq('Старое сохранение: народ сохранён', c.anc, 'human');
  eq('Старое сохранение: выбор инстинкта сохранён', c.choices.instinct, 'giant');
  eq('Старое сохранение: черты сохранены', c.feats.join(','), 'gen-toughness');
  eq('Старое сохранение: текущее ПЗ сохранено', c.hpCurrent, 20);
  eq('Старое сохранение: оружие сохранено', c.weapons.length, 1);
  eq('Старое сохранение: миграция проставила версию схемы', c.schemaVersion, CHARACTER_SCHEMA_VERSION);
  check('Старое сохранение: ревизия проставлена (>=1)', revisionOf(c) >= 1);
  eq('Старое сохранение: ошибок чтения нет', parsed.errors.length, 0);
}
{
  const parsed = parseCharactersStore(STORAGE_FIXTURES.corruptStoreJson);
  eq('Повреждённый JSON: записей нет', Object.keys(parsed.characters).length, 0);
  check('Повреждённый JSON: есть сообщение об ошибке', parsed.errors.length > 0);
}
{
  const parsed = parseCharactersStore(STORAGE_FIXTURES.nonObjectStoreJson);
  eq('Хранилище-массив: записей нет', Object.keys(parsed.characters).length, 0);
  check('Хранилище-массив: есть ошибка', parsed.errors.length > 0);
}
{
  const parsed = parseCharactersStore(STORAGE_FIXTURES.invalidRecordStoreJson);
  eq('Невалидная запись: пропущена', Object.keys(parsed.characters).length, 0);
  check('Невалидная запись: есть ошибка', parsed.errors.length > 0);
}
{
  eq('validate: корректный документ', validateCharacter(STORAGE_FIXTURES.legacyBarbarian).valid, true);
  eq('validate: пустой объект отклонён', validateCharacter({}).valid, false);
  eq('validate: не объект отклонён', validateCharacter(null).valid, false);
  eq('validate: неверный тип поля отклонён', validateCharacter({ id: 'x', name: 5 }).valid, false);
}
{
  const original = deepClone(STORAGE_FIXTURES.legacyBarbarian);
  const copy = copyCharacter(original, 'copy-1');
  eq('Копия: новый id', copy.id, 'copy-1');
  eq('Копия: ревизия сброшена', copy.rev, 1);
  eq('Копия: оригинал не изменён (id)', original.id, 'legacy-barbarian-001');
  copy.feats.push('x');
  eq('Копия: массивы независимы от оригинала', original.feats.length, 1);
}
{
  const stored = { rev: 6 };
  eq('Конфликт ревизий: хранилище свежее → конфликт', hasRevisionConflict(5, stored), true);
  eq('Конфликт ревизий: равные ревизии → нет конфликта', hasRevisionConflict(6, stored), false);
  eq('Конфликт ревизий: хранилище старше → нет конфликта', hasRevisionConflict(7, stored), false);
  eq('Конфликт ревизий: пустое хранилище → нет конфликта', hasRevisionConflict(5, undefined), false);
}
{
  eq('nextRevision: увеличивает на 1', nextRevision({ rev: 4 }), 5);
  eq('nextRevision: отсутствующая ревизия → 1', nextRevision({}), 1);
}


// ===== Исправления расчётов по правилам Remaster =====
{
  // Атака без владения оружием: уровень к броску не добавляется.
  const r = computeCharacter(baseInput({ cls: 'wizard', bg: 'scholar', bgBoostChoice: 'int',
    classKeyAbility: 'int', ancestryFree: { int: true }, freeBoosts: { int: true },
    weapon: 'longsword', trainedSkills: [] }));
  eq('Без владения: уровень не добавлен к атаке', r.attack.bonus, 0);
  eq('Без владения: ранг владения 0', r.attack.prof, 0);
}
{
  // Тяговое оружие: при нулевой/отрицательной Силе модификатор урона не добавляется.
  const r = computeCharacter(baseInput({ cls: 'wizard', bg: 'scholar', bgBoostChoice: 'int',
    classKeyAbility: 'int', trainedSkills: [], weapon: 'sling' }));
  eq('Праща при Силе 10: без модификатора урона', r.attack.damage, '1d6');
}
{
  // Ярость варвара — состояние, а не постоянный эффект.
  const on = computeCharacter(baseInput({ cls: 'barbarian', choices: { instinct: 'giant' }, weapon: 'greataxe' }));
  const off = computeCharacter(baseInput({ cls: 'barbarian', choices: { instinct: 'giant' }, weapon: 'greataxe', raging: false }));
  check('Ярость учтена в уроне', on.attack.damage.includes('ярость'));
  check('Ярость выключена флажком', !off.attack.damage.includes('ярость'));
  check('Старое сохранение без поля raging считается в ярости',
    computeCharacter(baseInput({ cls: 'barbarian', choices: { instinct: 'giant' }, weapon: 'greataxe', raging: undefined }))
      .attack.damage.includes('ярость'));
}
{
  // Изъян народа и добровольное понижение не складываются.
  const r = computeCharacter(baseInput({ anc: 'dwarf', ancestryFree: { str: true }, voluntaryFlaws: { cha: true } }));
  eq('Дварф: изъян и понижение не складываются (Харизма 8)', r.scores.cha, 8);
  check('Дварф: предупреждение о неприменённом понижении',
    r.warnings.some(w => w.includes('Добровольное понижение')));
}
{
  // Владение бронёй можно задавать категориями, а не только id доспехов.
  const saved = CLASSES.fighter.armorProfs;
  CLASSES.fighter.armorProfs = ['light'];
  const r = computeCharacter(baseInput({ armor: 'leather' }));
  CLASSES.fighter.armorProfs = saved;
  eq('Владение бронёй по категории «лёгкая»', r.armorProficient, true);
}
{
  // Классы без таблицы прогрессии корректно считаются только на 1 уровне.
  eq('Предел уровня: следопыт — 1', characterLevelLimit('ranger'), 1);
  eq('Предел уровня: воин — 20', characterLevelLimit('fighter'), 20);
}
{
  // Бастард — особое оружие; дротик — метательное (атака Ловкостью, урон с Силой).
  const j = computeCharacter(baseInput({ ancestryFree: { str: true }, freeBoosts: { str: true }, weapon: 'javelin' }));
  eq('Дротик: урон в метании с Силой', j.attack.thrown.damage, '1d6 +4');
  eq('Дротик: атака Ловкостью (0) + 1 + Э(4)', j.attack.thrown.bonus, 5);
  eq('Дротик: урон ближним концом тоже с Силой', j.attack.damage, '1d6 +4');
}


// ===== Леший: данные народа =====
{
  const anc = ANCESTRIES.leshy;
  eq('Леший: ПЗ 8', anc.hp, 8);
  eq('Леший: Скорость 25', anc.speed, 25);
  eq('Леший: изъян — Интеллект', (anc.flaws || []).join(','), 'int');
  eq('Леший: повышения совпадают с boosts.js',
    (BOOST_RULES.ancestryBoosts.leshy.boosts || []).join(','), (anc.boosts || []).join(','));
  eq('Леший: изъян совпадает с boosts.js',
    (BOOST_RULES.ancestryBoosts.leshy.flaws || []).join(','), (anc.flaws || []).join(','));
  check('Леший: есть описание народа', (anc.description || '').length > 500);
}
{
  const list = (HERITAGES.leshy || []);
  eq('Леший: 11 родословных', list.length, 11);
  eq('Леший: id родословных уникальны', new Set(list.map(h => h.id)).size, list.length);
  check('Леший: у каждой родословной есть название и описание',
    list.every(h => h.name && h.desc));
}
{
  const feats = FEATS.filter(x => x.class === 'ancestry' && x.ancestry === 'leshy');
  check('Леший: родовых черт не меньше 25', feats.length >= 25);
  eq('Леший: id родовых черт уникальны', new Set(feats.map(x => x.id)).size, feats.length);
  check('Леший: уровни черт только 1/5/9/13/17',
    feats.every(x => [1, 5, 9, 13, 17].includes(x.level)));
  check('Леший: есть черты каждого уровня',
    [1, 5, 9, 13, 17].every(lv => feats.some(x => x.level === lv)));
}
{
  const r = computeCharacter(baseInput({ anc: 'leshy', feats: ['leshy-lore'], trainedSkills: [] }));
  check('Знания леших: Природа обучена', r.autoTrained.includes('nature'));
  check('Знания леших: Скрытность обучена', r.autoTrained.includes('stealth'));
}


// ===== Человек: данные народа =====
{
  const anc = ANCESTRIES.human;
  eq('Человек: ПЗ 8', anc.hp, 8);
  eq('Человек: Скорость 25', anc.speed, 25);
  eq('Человек: два универсальных повышения', (anc.boosts || []).join(','), 'any,any');
  eq('Человек: изъянов нет', (anc.flaws || []).length, 0);
  eq('Человек: альтернативных повышений нет', !!anc.altBoosts, false);
  eq('Человек: базовый дополнительный язык', anc.extraLanguages, 1);
  check('Человек: есть описание народа', (anc.description || '').length > 500);
}
{
  const list = (HERITAGES.human || []);
  eq('Человек: 2 родословные', list.length, 2);
  eq('Человек: id родословных уникальны', new Set(list.map(h => h.id)).size, list.length);
  check('Человек: у каждой родословной есть название и описание', list.every(h => h.name && h.desc));
}
{
  const feats = FEATS.filter(x => x.class === 'ancestry' && x.ancestry === 'human');
  eq('Человек: 20 родовых черт', feats.length, 20);
  eq('Человек: id родовых черт уникальны', new Set(feats.map(x => x.id)).size, feats.length);
  check('Человек: уровни черт только 1/5/9/13/17', feats.every(x => [1, 5, 9, 13, 17].includes(x.level)));
  check('Человек: есть черты каждого уровня', [1, 5, 9, 13, 17].every(lv => feats.some(x => x.level === lv)));
}
{
  const eff = featEffects(['natural-ambition', 'general-training', 'human-advanced-general-training'], 13);
  eq('Природные амбиции: +1 слот классовых черт', eff.extraClassFeats, 1);
  eq('Общая и продвинутая подготовка: +2 слота общих черт', eff.extraGeneralFeats, 2);
}
{
  const r = computeCharacter(baseInput({ anc: 'human', trainedSkills: [] }));
  eq('Человек: 2 языка при Интеллекте 10', r.languages.total, 2);
}


// ===== Эльф: данные народа =====
{
  const anc = ANCESTRIES.elf;
  eq('Эльф: ПЗ 6', anc.hp, 6);
  eq('Эльф: Скорость 30', anc.speed, 30);
  eq('Эльф: повышения Ловкость/Интеллект/универсальное', (anc.boosts || []).join(','), 'dex,int,any');
  eq('Эльф: изъян — Выносливость', (anc.flaws || []).join(','), 'con');
  eq('Эльф: базового доп. языка нет', anc.extraLanguages || 0, 0);
  check('Эльф: есть описание народа', (anc.description || '').length > 500);
}
{
  const list = (HERITAGES.elf || []);
  eq('Эльф: 6 родословных', list.length, 6);
  eq('Эльф: id родословных уникальны', new Set(list.map(h => h.id)).size, list.length);
  check('Эльф: у каждой родословной есть название и описание', list.every(h => h.name && h.desc));
}
{
  const feats = FEATS.filter(x => x.class === 'ancestry' && x.ancestry === 'elf');
  eq('Эльф: 20 родовых черт', feats.length, 20);
  eq('Эльф: id родовых черт уникальны', new Set(feats.map(x => x.id)).size, feats.length);
  check('Эльф: уровни черт только 1/5/9/13/17', feats.every(x => [1, 5, 9, 13, 17].includes(x.level)));
  check('Эльф: есть черты каждого уровня', [1, 5, 9, 13, 17].every(lv => feats.some(x => x.level === lv)));
  const lv = id => (feats.find(x => x.id === id) || {}).level;
  eq('Эльф: «Месть за союзника» — 13 уровень', lv('avenge-ally'), 13);
  eq('Эльф: «Путеводная магия» — 17 уровень', lv('magic-rider'), 17);
  eq('Эльф: «Эльфийская отрешённость» — 1 уровень', lv('elven-aloofness'), 1);
  eq('Эльф: «Древолаз» — 9 уровень', lv('tree-climber'), 9);
}
{
  const r = computeCharacter(baseInput({ anc: 'elf', bg: 'warrior', feats: ['nimble-elf'], trainedSkills: [] }));
  eq('Быстроногий эльф: Скорость 35', r.speed, 35);
  const r2 = computeCharacter(baseInput({ anc: 'elf', bg: 'warrior', feats: ['elven-lore'], trainedSkills: [] }));
  check('Знания эльфов: Природа обучена', r2.autoTrained.includes('nature'));
  check('Знания эльфов: Аркана обучена', r2.autoTrained.includes('arcana'));
}

// ===== Итог =====
const summary = document.getElementById('summary');
summary.textContent = `Пройдено: ${passed} · Провалено: ${failed}`;
summary.className = failed ? 'fail' : 'ok';
console.log(`Tests: ${passed} passed, ${failed} failed`);
