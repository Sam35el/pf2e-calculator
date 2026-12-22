// ======================================================
// engine.js — чистая логика расчёта PF2e (без DOM).
// Данные подключаются глобально из data/*.js ДО этого файла.
// Поддерживаются уровни 1–20: ранги владения берутся из progression
// класса по брейкпоинтам. Если таблицы прогрессии у класса нет,
// владения считаются как на 1 уровне (с предупреждением).
// ======================================================
'use strict';

const MIN_LEVEL = 1;
const MAX_LEVEL = 20;
const clampLevel = (l) => {
  const n = Number(l);
  if (!Number.isFinite(n)) return MIN_LEVEL;
  return Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, Math.round(n)));
};

// Классы без таблицы прогрессии корректно считаются только на 1 уровне:
// интерфейс берёт этот предел, чтобы не показывать неверные числа.
function characterLevelLimit(clsKey) {
  return (CLASSES[clsKey] && CLASSES[clsKey].progression) ? MAX_LEVEL : MIN_LEVEL;
}

// Ранг владения по уровню: ближайший брейкпоинт ≤ level.
// table — объект вида { 1: 2, 7: 4, 15: 6 }.
function rankAt(table, key, level) {
  const map = table && table[key];
  if (!map) return null;
  let best = null;
  Object.keys(map).map(Number).sort((a, b) => a - b).forEach(lv => {
    if (lv <= level) best = map[lv];
  });
  return best;
}

const STAT_IDS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
const STAT_NAMES = {
  str: 'Сила', dex: 'Ловкость', con: 'Выносливость',
  int: 'Интеллект', wis: 'Мудрость', cha: 'Харизма'
};
const TRAD_NAMES = {
  occult: 'оккультная', divine: 'сакральная',
  arcane: 'мистическая', primal: 'первобытная',
  varies: 'зависит от выбора'
};

const SKILLS = [
  { id: 'acrobatics',   name: 'Акробатика',   attr: 'dex' },
  { id: 'arcana',       name: 'Аркана',       attr: 'int' },
  { id: 'athletics',    name: 'Атлетика',     attr: 'str' },
  { id: 'crafting',     name: 'Ремесло',      attr: 'int' },
  { id: 'deception',    name: 'Обман',        attr: 'cha' },
  { id: 'diplomacy',    name: 'Дипломатия',   attr: 'cha' },
  { id: 'intimidation', name: 'Запугивание',  attr: 'cha' },
  { id: 'medicine',     name: 'Медицина',     attr: 'wis' },
  { id: 'nature',       name: 'Природа',      attr: 'wis' },
  { id: 'occultism',    name: 'Оккультизм',   attr: 'int' },
  { id: 'performance',  name: 'Исполнение',   attr: 'cha' },
  { id: 'religion',     name: 'Религия',      attr: 'wis' },
  { id: 'society',      name: 'Общество',     attr: 'int' },
  { id: 'stealth',      name: 'Скрытность',   attr: 'dex' },
  { id: 'survival',     name: 'Выживание',    attr: 'wis' },
  { id: 'thievery',     name: 'Воровство',    attr: 'dex' }
];

const fmt = (n) => (n >= 0 ? `+${n}` : `${n}`);
const scoreToMod = (score) => Math.floor((score - 10) / 2);
const abilityMods = (scores) => {
  const m = {};
  STAT_IDS.forEach(id => { m[id] = scoreToMod(scores[id]); });
  return m;
};

// ======================================================
// Характеристики: пулы повышений 1 уровня
// ======================================================
// Порядок применения (правило частичных повышений: +2 ниже 18, +1 при 18+):
// народ (фикс. + свободные) → фон (выбранный + свободный) → класс → 4 свободных.
function computeScores(input) {
  const scores = {};
  const sources = {};
  STAT_IDS.forEach(id => { scores[id] = 10; sources[id] = []; });

  const apply = (stat, source) => {
    if (!STAT_IDS.includes(stat)) return;
    scores[stat] += scores[stat] < 18 ? 2 : 1;
    sources[stat].push(source);
  };

  const ancRule = BOOST_RULES.ancestryBoosts[input.anc] || { boosts: [], flaws: [] };
  // Альтернативные повышения: вместо перечисленных у народа — два универсальных.
  const ancBoosts = input.altAncestry ? ['any', 'any'] : (ancRule.boosts || []);
  let ancestryFreeCount = 0;
  const ancestryFixed = [];
  ancBoosts.forEach(b => {
    if (b === 'any') ancestryFreeCount++;
    else { apply(b, 'ancestry'); ancestryFixed.push(b); }
  });

  // Изъяны народа: есть у всех народов, кроме людей и орков.
  // При альтернативных повышениях народа изъян не применяется
  // (правило альтернативных повышений: два свободных вместо перечисленных).
  const ancestryFlaws = input.altAncestry ? [] : (ancRule.flaws || []);
  ancestryFlaws.forEach(f => {
    if (STAT_IDS.includes(f)) { scores[f] -= 2; sources[f].push('ancestryFlaw'); }
  });

  // Правило одного шага: повышения, полученные одновременно, должны идти
  // в разные характеристики. Свободное повышение народа нельзя применить
  // к характеристике, уже получившей фиксированное повышение народа
  // (например, дварф: свободное — кроме Выносливости и Мудрости).
  const ancestryFree = Object.entries(input.ancestryFree || {})
    .filter(([stat, on]) => on && STAT_IDS.includes(stat) && !ancestryFixed.includes(stat))
    .slice(0, ancestryFreeCount);
  ancestryFree.forEach(([stat]) => apply(stat, 'ancestry'));

  // Добровольные понижения (шаг народа): −1 к модификатору, исключительно
  // для отыгрыша, без дополнительных повышений. Не более одного понижения
  // на характеристику (независимо от изъянов народа).
  // Изъян народа и добровольное понижение не складываются: понижение нельзя
  // взять на характеристику, у которой уже есть изъян народа (иначе значение
  // уходит ниже предела модификатора −1). Такие записи отклоняются.
  const voluntaryApplied = [];
  const voluntaryRejected = [];
  Object.entries(input.voluntaryFlaws || {})
    .filter(([stat, on]) => on && STAT_IDS.includes(stat))
    .forEach(([stat]) => {
      if (ancestryFlaws.includes(stat)) { voluntaryRejected.push(stat); return; }
      scores[stat] -= 2; sources[stat].push('flaw'); voluntaryApplied.push(stat);
    });

  // Фон: одно из пары + одно свободное (не та же характеристика).
  const bgPair = BOOST_RULES.backgroundBoosts[input.bg] || [];
  const bgFixed = bgPair.includes(input.bgBoostChoice) ? input.bgBoostChoice : null;
  if (bgFixed) apply(bgFixed, 'background');
  if (input.bgFree && STAT_IDS.includes(input.bgFree) && input.bgFree !== bgFixed) {
    apply(input.bgFree, 'background');
  }

  // Класс.
  if (input.classBoostStat) apply(input.classBoostStat, 'class');

  // 4 свободных: не более одного на характеристику.
  Object.entries(input.freeBoosts || {})
    .filter(([stat, on]) => on && STAT_IDS.includes(stat))
    .slice(0, BOOST_RULES.freeBoostCount)
    .forEach(([stat]) => apply(stat, 'free'));

  // На 1 уровне модификаторы не могут быть меньше −1 и больше +4.
  // Лимиты пулов это гарантируют; кламп — защита от некорректного ввода.
  STAT_IDS.forEach(id => { scores[id] = Math.min(18, Math.max(8, scores[id])); });

  return { scores, sources, ancestryFreeCount, ancestryFixed, bgPair, voluntaryApplied, voluntaryRejected };
}

// Ключевая характеристика класса с учётом выбора игрока и стиля плута.
function resolveClassBoostStat(clsKey, choices, classKeyAbility) {
  const mods = getChoiceModifiers(clsKey, choices);
  if (mods.keyStat) return mods.keyStat;
  const options = BOOST_RULES.classBoost[clsKey] || [];
  if (options.includes(classKeyAbility)) return classKeyAbility;
  return options[0] || null;
}

// ======================================================
// Выборы класса: активность с учётом условий (when)
// ======================================================
// Выбор может зависеть от другого выбора: { when: { choiceId, value } }.
// value — строка или массив допустимых значений. Под-выборы (дракон,
// стихия, животное) включаются только при соответствующем инстинкте.
function isChoiceActive(ch, choiceValues) {
  if (!ch.when) return true;
  const v = (choiceValues || {})[ch.when.choiceId];
  return Array.isArray(ch.when.value) ? ch.when.value.includes(v) : v === ch.when.value;
}

function activeChoices(clsKey, choiceValues) {
  return (CLASS_CHOICES[clsKey] || []).filter(ch => isChoiceActive(ch, choiceValues));
}

// ======================================================
// Модификаторы выборов класса (чистая версия)
// ======================================================
function getChoiceModifiers(clsKey, choiceValues) {
  const mods = {
    armorProfs: null, acProf: null, fort: null, ref: null, will: null,
    keyStat: null, focusStart: null, dexToDamage: false, spellTrad: null,
    notes: [], active: [],
    rageBonusDamage: 0, hpBonus: 0, acBonus: 0,
    saveBonus: { fort: 0, ref: 0, will: 0 },
    speedBonus: 0, focusBonus: 0,
    resistances: [], extraSlots1: 0, extraFeat: 0,
    traits: []
  };

  const choices = activeChoices(clsKey, choiceValues);
  const table = CHOICE_MODIFIERS[clsKey] || {};

  choices.forEach(ch => {
    const value = (choiceValues || {})[ch.id];
    if (!value) return;
    const m = table[ch.id] && table[ch.id][value];
    if (!m) return;

    if (m.armorProfs) mods.armorProfs = m.armorProfs;
    if (m.acProf != null) mods.acProf = m.acProf;
    if (m.fort != null) mods.fort = m.fort;
    if (m.ref != null) mods.ref = m.ref;
    if (m.will != null) mods.will = m.will;
    if (m.keyStat) mods.keyStat = m.keyStat;
    if (m.spellTrad) mods.spellTrad = m.spellTrad;
    if (m.focusStart != null) mods.focusStart = m.focusStart;
    if (m.dexToDamage) mods.dexToDamage = true;
    if (m.notes) mods.notes.push(...m.notes);

    if (m.rageBonusDamage) mods.rageBonusDamage += m.rageBonusDamage;
    if (m.hpBonus) mods.hpBonus += m.hpBonus;
    if (m.acBonus) mods.acBonus += m.acBonus;
    if (m.speedBonus) mods.speedBonus += m.speedBonus;
    if (m.focusBonus) mods.focusBonus += m.focusBonus;
    if (m.extraSlots1) mods.extraSlots1 += m.extraSlots1;
    if (m.extraFeat) mods.extraFeat += m.extraFeat;
    if (m.saveBonus) {
      mods.saveBonus.fort += m.saveBonus.fort || 0;
      mods.saveBonus.ref += m.saveBonus.ref || 0;
      mods.saveBonus.will += m.saveBonus.will || 0;
    }
    if (m.resistances) mods.resistances.push(...m.resistances);
    if (m.traits) mods.traits.push(...m.traits);

    // Источник модификатора — название выбранной опции (например, «Инстинкт великана»),
    // чтобы в листе и в панели модификаторов было видно, откуда взялся эффект (в т.ч. штраф).
    const opt = (ch.options || []).find(o => o.id === value);
    const src = opt ? opt.name : ch.label;
    const addActive = (text) => mods.active.push(`${src}: ${text}`);
    if (m.rageBonusDamage) addActive(`Ярость +${m.rageBonusDamage} урона ближним/метательным Ударам`);
    if (m.hpBonus) addActive(`ПЗ +${m.hpBonus}`);
    if (m.acBonus) addActive(`КБ ${fmt(m.acBonus)}`);
    if (m.speedBonus) addActive(`Скорость +${m.speedBonus} фт`);
    if (m.focusBonus) addActive(`Фокусы +${m.focusBonus} ФП`);
    if (m.extraSlots1) addActive(`Ячейки 1 круга +${m.extraSlots1}`);
    if (m.extraFeat) addActive(`Черты 1 ур. +${m.extraFeat}`);
    if (m.saveBonus) {
      if (m.saveBonus.fort) addActive(`Стойкость +${m.saveBonus.fort}`);
      if (m.saveBonus.ref) addActive(`Реакция +${m.saveBonus.ref}`);
      if (m.saveBonus.will) addActive(`Воля +${m.saveBonus.will}`);
    }
    if (m.resistances) m.resistances.forEach(r => addActive(`Устойчивость: ${r.type} ${r.value}`));
    if (m.traits) addActive(`Дескрипторы: ${m.traits.join(', ')}`);
  });

  return mods;
}

// Навыки, обученные от выборов класса (орден, наследие, стиль…).
function choiceSkills(clsKey, choiceValues) {
  const table = CHOICE_SKILLS[clsKey] || {};
  const result = [];
  Object.entries(table).forEach(([choiceId, options]) => {
    const value = (choiceValues || {})[choiceId];
    if (value && options[value]) result.push(...options[value]);
  });
  return result;
}

// ======================================================
// Черты: тип, доступность, эффекты, лимиты слотов
// ======================================================
function featType(f, clsKey) {
  if (f.class === clsKey) return 'class';
  if (f.class === 'skill') return 'skill';
  if (f.class === 'ancestry') return 'ancestry';
  return 'general';
}

function availableFeats(clsKey, ancKey, level = MIN_LEVEL) {
  return FEATS.filter(f =>
    f.level <= level &&
    (f.class === clsKey || f.class === 'skill' || f.class === 'general' ||
      (f.class === 'ancestry' && (!f.ancestry || f.ancestry === ancKey)))
  );
}

// Сумма механических эффектов выбранных черт (data-driven, без хардкода id).
function featEffects(featIds, level = MIN_LEVEL) {
  const effects = {
    hpPerLevel: 0, speed: 0, focus: 0, initiative: 0,
    armorSpeedRelief: false, extraClassFeats: 0, extraGeneralFeats: 0,
    trainedSkills: [], active: []
  };
  (featIds || []).forEach(id => {
    const f = FEATS.find(x => x.id === id);
    if (!f || !f.effects) return;
    const e = f.effects;
    if (e.hpPerLevel) { effects.hpPerLevel += e.hpPerLevel; effects.active.push(`${f.name}: ПЗ +${e.hpPerLevel * level}`); }
    if (e.speed) { effects.speed += e.speed; effects.active.push(`${f.name}: Скорость +${e.speed} фт`); }
    if (e.focus) { effects.focus += e.focus; effects.active.push(`${f.name}: +${e.focus} ФП`); }
    if (e.initiative) { effects.initiative += e.initiative; effects.active.push(`${f.name}: инициатива +${e.initiative}`); }
    if (e.armorSpeedRelief) { effects.armorSpeedRelief = true; effects.active.push(`${f.name}: штраф Скорости от брони снижен`); }
    if (e.extraClassFeats) { effects.extraClassFeats += e.extraClassFeats; effects.active.push(`${f.name}: +${e.extraClassFeats} слот классовых черт`); }
    if (e.extraGeneralFeats) { effects.extraGeneralFeats += e.extraGeneralFeats; effects.active.push(`${f.name}: +${e.extraGeneralFeats} слот общих черт`); }
    if (e.trainedSkills) {
      effects.trainedSkills.push(...e.trainedSkills);
      const names = e.trainedSkills.map(s => (SKILLS.find(x => x.id === s) || {}).name || s);
      effects.active.push(`${f.name}: обученность ${names.join(', ')}`);
    }
  });
  return effects;
}

function featSlotLimits(clsKey, effects, versatileHeritage, choiceExtraClassFeats = 0) {
  const slots = (CLASSES[clsKey] || {}).featSlots || { class: 1, skill: 1, ancestry: 1 };
  return {
    class: (slots.class || 0) + effects.extraClassFeats + choiceExtraClassFeats,
    skill: slots.skill || 0,
    ancestry: slots.ancestry || 0,
    general: (slots.general || 0) + (versatileHeritage ? 1 : 0) + effects.extraGeneralFeats
  };
}

// ======================================================
// Опции народа: доступность альтернативных повышений
// народа и универсальной родословной в зависимости от народа.
// ======================================================
// Альтернативные повышения доступны только народам с изъяном (у которых
// в data/ancestries.js есть поле altBoosts). Универсальная родословная —
// только человеку. Используется интерфейсом для показа/скрытия опций.
function ancestryOptionAvailability(ancKey) {
  const anc = ANCESTRIES[ancKey] || {};
  return {
    altBoosts: !!(anc.altBoosts && anc.altBoosts.length),
    versatileHeritage: ancKey === 'human'
  };
}

// ======================================================
// Оружие: владение и атака
// ======================================================
function weaponProficiency(clsKey, weapon, level = MIN_LEVEL) {
  const profs = WEAPON_PROFS[clsKey] || WEAPON_PROFS.default;
  let prof = profs[weapon.category] || 0;
  if ((profs.specific || []).includes(weapon.id)) prof = Math.max(prof, 2);
  if (profs.rangedExpert && weapon.flags && weapon.flags.ranged) prof = Math.max(prof, 4);
  // Прогрессия класса: обученные категории растут по уровням (напр. алхимик).
  if (prof > 0) {
    const cls = CLASSES[clsKey] || {};
    const adv = rankAt(cls.progression, 'weapon', level);
    if (adv != null) prof = Math.max(prof, adv);
  }
  return prof;
}

// Атака: ближний бой — Сила (Ловкость для finesse, если выгоднее);
// дальнобойное — Ловкость без мод. урона (propulsive: +½ Силы);
// метательный режим — атака Ловкостью, урон с Силой.
// Ярость варвара добавляется к урону ближних/метательных Ударов.
function computeAttack(clsKey, weaponId, scores, mods, level = MIN_LEVEL, opts = {}) {
  if (!weaponId) return null;
  const w = WEAPONS.find(x => x.id === weaponId);
  if (!w) return null;
  const cls = CLASSES[clsKey] || {};

  const m = abilityMods(scores);
  const f = w.flags || {};
  const prof = weaponProficiency(clsKey, w, level);
  const isRanged = !!f.ranged;

  let attackStat, dmgMod = 0, damageStat = null;
  if (isRanged) {
    attackStat = 'dex';
    if (f.propulsive) {
      // Тяговое: +½ Силы, но при отрицательной Силе вычитается полный модификатор.
      dmgMod = m.str >= 0 ? Math.floor(m.str / 2) : m.str;
      damageStat = m.str >= 0 ? '½ Силы' : 'Сила';
    }
  } else {
    attackStat = (f.finesse && m.dex > m.str) ? 'dex' : 'str';
    dmgMod = m.str;
    damageStat = 'Сила';
    // Стиль «Вор»: Ловкость к урону фехтовальным/безоружным оружием.
    if (mods.dexToDamage && (f.finesse || w.category === 'unarmed') && m.dex > m.str) {
      dmgMod = m.dex;
      damageStat = 'Ловкость (Вор)';
    }
  }

  // Монах: Могучий кулак увеличивает кость кулака до d6.
  const dmgDie = (w.id === 'fist' && cls.unarmedDie) ? cls.unarmedDie : w.dmg;

  // Ярость — состояние, а не постоянный эффект. Старые сохранения без поля
  // raging считаются в ярости (совместимость), интерфейс передаёт флажок явно.
  const raging = opts.raging !== false;
  const rage = (clsKey === 'barbarian' && !isRanged && raging)
    ? (mods.rageBonusDamage || cls.rageDamage || 2) : 0;
  // Уровень добавляется к броску только при владении оружием (правило Remaster).
  const profBonus = prof > 0 ? level + prof : 0;
  const bonus = m[attackStat] + profBonus;
  const damage = `${dmgDie}${dmgMod ? ' ' + fmt(dmgMod) : ''}${rage ? ` (ярость +${rage})` : ''}`;

  const result = {
    weapon: w, prof, proficient: prof > 0,
    attackStat, bonus, damage, dmgMod, damageStat, rage,
    thrown: null
  };

  // Метательный режим для оружия ближнего боя с флагов thrown.
  if (f.thrown && !isRanged) {
    const throwDmg = m.str + rage;
    result.thrown = {
      bonus: m.dex + profBonus,
      damage: `${dmgDie}${throwDmg ? ' ' + fmt(throwDmg) : ''}`
    };
  }
  return result;
}

// ======================================================
// Навыки и языки
// ======================================================
function skillRules(clsKey) {
  return SKILL_RULES[clsKey] || { fixed: [], choice: null, additional: 2 };
}

// Обученность навыков: источники, повторная обученность, квота выбора.
// Правило (этап 7): если навык становится изученным повторно (например,
// классом после происхождения), вместо этого изучается любой другой навык
// по выбору — каждый повтор даёт +1 к квоте навыков «на выбор».
function skillTrainingInfo(clsKey, bgKey, choices, effects, userSkills, intMod) {
  const rules = skillRules(clsKey);
  const autoList = [...rules.fixed, ...choiceSkills(clsKey, choices)];
  const bg = BACKGROUNDS[bgKey];
  if (bg && bg.skill) autoList.push(bg.skill);
  autoList.push(...(effects.trainedSkills || []));
  const auto = new Set(autoList);
  let duplicates = autoList.length - auto.size;

  // Обязательный выбор класса (воин/монах): выбор всегда делается игроком.
  // Выбор уже обученного навыка — повторная обученность → +1 навык на выбор.
  const choiceFrom = rules.choice ? rules.choice.from : [];
  const choiceLimit = rules.choice ? (rules.choice.count || 1) : 0;
  // Обязательный выбор класса: сверх квоты (например, воин выбрал оба навыка
  // из пары) переносится в обычные навыки и списывается из квоты «N + Инт».
  const choiceAll = (userSkills || []).filter(s => choiceFrom.includes(s));
  const choicePicks = choiceAll.slice(0, choiceLimit);
  const extraChoicePicks = choiceAll.slice(choiceLimit);
  choicePicks.forEach(s => { if (auto.has(s)) duplicates++; });

  const otherPicks = (userSkills || []).filter(s => !choiceFrom.includes(s) && !auto.has(s));
  extraChoicePicks.forEach(s => { if (!auto.has(s)) otherPicks.push(s); });
  const quota = rules.additional + Math.max(0, intMod) + duplicates;

  return { rules, auto, duplicates, choiceFrom, choicePicks, otherPicks, quota };
}

function computeSkills(scores, trainedSet, level = MIN_LEVEL) {
  const m = abilityMods(scores);
  return SKILLS.map(skill => {
    const trained = trainedSet.has(skill.id);
    const prof = trained ? 2 : 0;
    return {
      id: skill.id, name: skill.name, attr: skill.attr,
      mod: m[skill.attr], prof,
      total: m[skill.attr] + (trained ? level + prof : 0)
    };
  });
}

function getLanguages(ancKey, intMod) {
  const anc = ANCESTRIES[ancKey] || {};
  const base = anc.languages ? [...anc.languages] : ['всеобщий'];
  // Базовое число дополнительных языков берётся из данных народа
  // (у человека это 1 + мод. Интеллекта, у остальных — только мод. Интеллекта).
  const extra = (anc.extraLanguages || 0) + Math.max(0, intMod);
  return { base, extra, total: base.length + extra };
}

// ======================================================
// Броня: штраф скорости
// ======================================================
function armorSpeedPenalty(armor, strScore, relief) {
  const penalty = armor.speedPenalty || 0;
  if (!penalty) return 0;
  const strengthMet = relief || strScore >= (armor.strength || 0);
  const reduced = penalty - (strengthMet ? 5 : 0) - (relief ? 5 : 0);
  return Math.max(0, reduced);
}

// ======================================================
// Полный расчёт персонажа
// ======================================================
// Всегда возвращает полную структуру результата. errors — список
// незаполненных обязательных выборов; при errors.length > 0 эффекты
// незаполненных выборов не применяются, но расчёт не прерывается.
function computeCharacter(input) {
  const clsKey = input.cls, ancKey = input.anc, bgKey = input.bg;
  const cls = CLASSES[clsKey] || {};
  const anc = ANCESTRIES[ancKey] || {};
  const armor = ARMORS[input.armor] || ARMORS.none;
  const shield = SHIELDS[input.shield] || SHIELDS.none;

  // Обязательные выборы класса (только активные с учётом условий when).
  // Незаполненные выборы не прерывают расчёт: их эффекты не применяются,
  // а сообщения накапливаются в errors (возвращается в конце).
  const errors = [];
  activeChoices(clsKey, input.choices).forEach(ch => {
    if (!(input.choices || {})[ch.id]) errors.push(`Выберите: ${ch.label}`);
  });

  const level = clampLevel(input.level);
  const mods = getChoiceModifiers(clsKey, input.choices);
  const effects = featEffects(input.feats, level);
  const classBoostStat = resolveClassBoostStat(clsKey, input.choices, input.classKeyAbility);
  const scoresInfo = computeScores({ ...input, classBoostStat });
  const { scores, sources } = scoresInfo;
  const m = abilityMods(scores);

  const warnings = [];

  // Ранг владения по прогрессии класса; при отсутствии таблицы — значение 1 уровня.
  const rank = (key, fallback) => {
    const r = rankAt(cls.progression, key, level);
    return r != null ? r : (fallback ?? 2);
  };
  if (level > 1 && !cls.progression) {
    warnings.push(`Прогрессия класса «${cls.name}» не загружена: владения рассчитаны как на 1 уровне.`);
  }
  (scoresInfo.voluntaryRejected || []).forEach(stat => {
    warnings.push(`Добровольное понижение «${STAT_NAMES[stat]}» не применено: у народа уже есть изъян по этой характеристике.`);
  });

  // ПЗ.
  const hp = (anc.hp || 0) + ((cls.hp || 0) + m.con) * level
    + (mods.hpBonus || 0) + effects.hpPerLevel * level;

  // КБ.
  const allowedArmors = mods.armorProfs || cls.armorProfs || ['none'];
  const armorKey = input.armor || 'none';
  // Владение бронёй можно задавать категориями ('light'/'medium'/'heavy'),
  // так и конкретными id доспехов — поддержаны оба вида.
  const armorCategory = armor.category || 'none';
  const armorProficient = armorKey === 'none' || armorCategory === 'none'
    || allowedArmors.includes(armorKey) || allowedArmors.includes(armorCategory);
  if (!armorProficient) warnings.push('Нет владения выбранной бронёй: бонус владения к КБ не добавлен.');
  const dexForAC = Math.min(m.dex, armor.dexCap ?? 99);
  // Выбор класса может поднять ранг владения, но не отменяет прогрессию.
  const over = (v, fallback) => (v != null ? Math.max(v, fallback) : fallback);
  const acProf = over(mods.acProf, rank('ac', cls.acProf ?? 2));
  const shieldBonus = input.raiseShield ? (shield.bonus || 0) : 0;
  const ac = 10 + dexForAC + (armor.bonus || 0) + shieldBonus + (mods.acBonus || 0)
    + (armorProficient ? level + acProf : 0);

  // Спасброски и Внимание.
  const fortRank = over(mods.fort, rank('fort', cls.fort ?? 2));
  const refRank = over(mods.ref, rank('ref', cls.ref ?? 2));
  const willRank = over(mods.will, rank('will', cls.will ?? 2));
  const fort = m.con + level + fortRank + (mods.saveBonus.fort || 0);
  const ref = m.dex + level + refRank + (mods.saveBonus.ref || 0);
  const will = m.wis + level + willRank + (mods.saveBonus.will || 0);
  const perception = m.wis + level + rank('perception', cls.percProf ?? 2);

  // Скорость с учётом штрафа брони.
  const speedPenalty = armorSpeedPenalty(armor, scores.str, effects.armorSpeedRelief);
  const speed = (anc.speed || 25) + (mods.speedBonus || 0) + effects.speed - speedPenalty;
  if (speedPenalty > 0) warnings.push(`Штраф Скорости от брони: −${speedPenalty} фт.`);

  // Атака.
  const attack = computeAttack(clsKey, input.weapon, scores, mods, level, { raging: input.raging });
  if (attack && !attack.proficient) warnings.push(`Нет владения оружием «${attack.weapon.name}»: бонус владения к атаке не добавлен.`);

  // СЛ класса и заклинаний.
  const keyStat = mods.keyStat || classBoostStat || cls.keyStat || 'str';
  const keyMod = m[keyStat];
  const dcRank = rank('classDC', cls.dcProf ?? 2);
  const classDC = 10 + level + dcRank + keyMod;
  const castType = CLASS_SPELL_TYPE[clsKey] || null;
  // У Колдуна СЛ заклинаний от Интеллекта, а не от ключевой Силы/Ловкости.
  const spellKeyStat = cls.spellKeyStat || keyStat;
  // Отдельная прогрессия владения заклинаниями (напр. анимист), иначе — ранг классовой СЛ.
  const spellRank = rank('spell', dcRank);
  const spellAttack = castType ? level + spellRank + m[spellKeyStat] : null;
  const spellDC = castType ? 10 + level + spellRank + m[spellKeyStat] : null;

  // Фокусы (максимум пула — 3).
  const focus = Math.min(
    (mods.focusStart != null ? mods.focusStart : (cls.focusStart || 0))
    + (mods.focusBonus || 0) + effects.focus, 3);

  // Ячейки заклинаний (1 уровень).
  const progTable = castType ? SPELL_PROGRESSION[castType] : null;
  const slots = (progTable && progTable[level]) ? progTable[level].slice() : [];
  if (slots.length && mods.extraSlots1) slots[0] += mods.extraSlots1;

  // Навыки: автоматические источники + выбор игрока + повторная обученность.
  const skillInfo = skillTrainingInfo(clsKey, bgKey, input.choices, effects, input.trainedSkills, m.int);
  if (skillInfo.rules.choice && skillInfo.choicePicks.length < skillInfo.rules.choice.count) {
    const names = skillInfo.choiceFrom.map(s => (SKILLS.find(x => x.id === s) || {}).name || s);
    warnings.push(`Выберите навык класса: ${names.join(' или ')}.`);
  }
  if (skillInfo.otherPicks.length > skillInfo.quota) {
    warnings.push(`Выбрано лишних навыков: ${skillInfo.otherPicks.length} при лимите ${skillInfo.quota}.`);
  }
  const trained = new Set([...skillInfo.auto, ...skillInfo.choicePicks, ...skillInfo.otherPicks]);
  const skills = computeSkills(scores, trained, level);

  // Языки.
  const languages = getLanguages(ancKey, m.int);

  // Проверка лимита фокусов среди выбранных заклинаний.
  // Фокусы-наговоры (free) не тратят ФП и не учитываются в пуле.
  const selectedFocus = (input.spells || []).filter(id => {
    const s = SPELLS.find(x => x.id === id);
    return s && s.type === 'focus' && !s.free;
  }).length;
  if (selectedFocus > focus) warnings.push(`Выбрано фокусов больше пула: ${selectedFocus} > ${focus}.`);

  return {
    errors, warnings, level,
    cls, anc, bg: BACKGROUNDS[bgKey] || {}, armor, shield,
    scores, sources, abilityMods: m, classBoostStat, keyStat,
    hp, ac, armorProficient,
    saves: { fort, ref, will }, perception, speed, speedPenalty,
    attack, classDC, spellAttack, spellDC, focus, slots, castType,
    raging: input.raging !== false,
    tradition: (mods.spellTrad || cls.spellTrad)
      ? (TRAD_NAMES[mods.spellTrad || cls.spellTrad] || (mods.spellTrad || cls.spellTrad))
      : null,
    skills, autoTrained: [...skillInfo.auto],
    skillQuota: skillInfo.quota, skillDuplicates: skillInfo.duplicates,
    languages,
    // Вес: без штрафа до 5 + мод. Силы, максимум 10 + мод. Силы.
    bulk: { limit: 5 + m.str, max: 10 + m.str },
    featEffects: effects,
    notes: [...(cls.notes || []), ...mods.notes],
    active: [...mods.active, ...effects.active],
    mods
  };
}
