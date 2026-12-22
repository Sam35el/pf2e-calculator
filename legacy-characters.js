// ======================================================
// Регрессионные фикстуры формата cc_characters_v1.
// Обезличенные примеры сохранений, зафиксированные ДО введения
// версионирования. Используются тестами storage.js.
// ======================================================
'use strict';

// Старый документ персонажа: полей schemaVersion и rev ещё нет.
// Человек-варвар 1 уровня — сборка, важная для первой поставки.
const LEGACY_BARBARIAN = {
  id: 'legacy-barbarian-001',
  name: 'Тестовый Варвар',
  level: 1,
  cls: 'barbarian',
  anc: 'human',
  bg: 'warrior',
  armor: 'scale',
  shield: 'steel',
  raiseShield: true,
  altAncestry: false,
  ancestryFree: { str: true, con: true },
  voluntaryFlaws: {},
  bgBoostChoice: 'str',
  bgFree: 'con',
  freeBoosts: { str: true },
  classKeyAbility: 'str',
  choices: { instinct: 'giant' },
  feats: ['gen-toughness'],
  spells: [],
  trainedSkills: ['athletics', 'intimidation'],
  versatileHeritage: false,
  hpCurrent: 20,
  conditions: [],
  buffs: [],
  weapons: [{ id: 'w1', wid: 'greataxe', name: 'Секира', custom: false, attackBonus: '', damage: '', notes: '', active: true }],
  gear: [{ id: 'g1', name: 'Рюкзак', kind: 'gear', bulk: 1, qty: 1, container: false, notes: '' }],
  currency: { pp: 0, gp: 5, sp: 0, cp: 0 },
  pets: [],
  rituals: [],
  notes: 'Обезличенный пример старого сохранения.',
  spellSlotsUsed: {}
};

const STORAGE_FIXTURES = {
  // Один корректный старый персонаж под ключом cc_characters_v1.
  legacyBarbarian: LEGACY_BARBARIAN,
  legacyStoreJson: JSON.stringify({ 'legacy-barbarian-001': LEGACY_BARBARIAN }),

  // Полностью повреждённое хранилище (не JSON).
  corruptStoreJson: '{ "legacy-barbarian-001": [ не закрыто',

  // Хранилище — не объект (массив вместо карты id → документ).
  nonObjectStoreJson: JSON.stringify([1, 2, 3]),

  // Карта корректна, но запись внутри структурно невалидна (нет обязательных полей).
  invalidRecordStoreJson: JSON.stringify({
    'broken-1': { id: 'broken-1', name: 'Сломанный', level: 'один' }
  })
};
