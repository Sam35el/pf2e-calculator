// ======================================================
// storage.js — совместимость сохранений персонажа.
// Версионирование схемы, валидация, миграция, ревизии.
// Чистые функции без DOM и localStorage: их удобно тестировать
// и переиспользовать в calc.js. Подключается ДО calc.js.
// ======================================================
'use strict';

// Текущая версия схемы документа персонажа.
// 0 — старый формат cc_characters_v1 (поля schemaVersion ещё нет).
// 1 — добавлены schemaVersion и rev (ревизия сохранения).
const CHARACTER_SCHEMA_VERSION = 1;

// Ожидаемые типы обязательных полей документа персонажа.
// 'object' — обычный объект (не массив, не null); 'array' — массив.
// Массив вариантов означает «любой из перечисленных типов».
// Необязательные (schemaVersion, rev) здесь отсутствуют: они дополняются миграцией.
const CHARACTER_FIELDS = {
  id: 'string',
  name: 'string',
  level: 'number',
  cls: 'string',
  anc: 'string',
  bg: 'string',
  armor: 'string',
  shield: 'string',
  raiseShield: 'boolean',
  altAncestry: 'boolean',
  ancestryFree: 'object',
  voluntaryFlaws: 'object',
  bgBoostChoice: ['string', 'null'],
  bgFree: ['string', 'null'],
  freeBoosts: 'object',
  classKeyAbility: ['string', 'null'],
  choices: 'object',
  feats: 'array',
  spells: 'array',
  trainedSkills: 'array',
  versatileHeritage: 'boolean',
  hpCurrent: ['number', 'null'],
  conditions: 'array',
  buffs: 'array',
  weapons: 'array',
  gear: 'array',
  currency: 'object',
  pets: 'array',
  rituals: 'array',
  notes: 'string',
  spellSlotsUsed: 'object'
};

// ======================================================
// Проверка типов
// ======================================================
function isTypeOf(value, type) {
  if (Array.isArray(type)) return type.some(t => isTypeOf(value, t));
  switch (type) {
    case 'null': return value === null;
    case 'array': return Array.isArray(value);
    case 'object': return value !== null && typeof value === 'object' && !Array.isArray(value);
    case 'number': return typeof value === 'number' && Number.isFinite(value);
    case 'string': return typeof value === 'string';
    case 'boolean': return typeof value === 'boolean';
    default: return typeof value === type;
  }
}

// Глубокая копия через JSON (документ персонажа — только сериализуемые данные).
function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

// ======================================================
// Валидация и версии схемы
// ======================================================
// Проверяет структуру документа. Возвращает { valid, errors }.
// Лишние поля допускаются (совместимость вперёд), обязательные — строго.
function validateCharacter(doc) {
  if (!isTypeOf(doc, 'object')) {
    return { valid: false, errors: ['Документ персонажа должен быть объектом.'] };
  }
  const errors = [];
  Object.keys(CHARACTER_FIELDS).forEach(key => {
    if (!(key in doc)) { errors.push(`Отсутствует поле «${key}».`); return; }
    if (!isTypeOf(doc[key], CHARACTER_FIELDS[key])) {
      errors.push(`Поле «${key}» имеет неверный тип.`);
    }
  });
  if (typeof doc.id === 'string' && !doc.id.trim()) errors.push('Пустой id персонажа.');
  return { valid: errors.length === 0, errors };
}

// Версия схемы документа (0 — до появления поля schemaVersion).
function schemaVersionOf(doc) {
  if (doc && typeof doc.schemaVersion === 'number' && Number.isFinite(doc.schemaVersion)) {
    return doc.schemaVersion;
  }
  return 0;
}

// Ревизия сохранения (0 — ревизия неизвестна/не проставлена).
function revisionOf(doc) {
  if (doc && typeof doc.rev === 'number' && Number.isFinite(doc.rev)) return doc.rev;
  return 0;
}

function nextRevision(doc) {
  return revisionOf(doc) + 1;
}

// Приводит документ к текущей схеме. Не бросает исключений;
// вызывается после validateCharacter. Возвращает новый объект.
function migrateCharacter(doc) {
  const out = deepClone(doc);
  if (revisionOf(out) < 1) out.rev = 1;
  out.schemaVersion = CHARACTER_SCHEMA_VERSION;
  return out;
}

// ======================================================
// Копия и конфликты ревизий
// ======================================================
// Создаёт отдельную запись персонажа с новым id и сброшенной ревизией.
// Оригинал не изменяется. makeSubId (необязательно) — генератор id
// для вложенных сущностей (оружие, снаряжение, питомцы и т.п.).
function copyCharacter(doc, newId, makeSubId) {
  const clone = deepClone(doc);
  clone.id = newId;
  clone.rev = 1;
  clone.schemaVersion = CHARACTER_SCHEMA_VERSION;
  if (typeof makeSubId === 'function') {
    ['weapons', 'gear', 'pets', 'rituals', 'conditions', 'buffs'].forEach(key => {
      if (Array.isArray(clone[key])) {
        clone[key] = clone[key].map(item => Object.assign({}, item, { id: makeSubId() }));
      }
    });
  }
  return clone;
}

// Конфликт: в хранилище лежит более новая ревизия, чем та,
// на которой основан текущий документ (baseRevision).
function hasRevisionConflict(baseRevision, storedDoc) {
  return revisionOf(storedDoc) > (Number(baseRevision) || 0);
}

// ======================================================
// Текущие ПЗ: инвариант и нормализация
// ======================================================
// Инвариант: hpCurrent === null означает «полное здоровье» и всегда
// следует за максимумом. Конкретное число — явный урон, заданный игроком.
//
// normalizeHpCurrent(hpCurrent, maxHp, prevMaxHp?):
//   1) клампит снизу к 0 и сверху к maxHp;
//   2) если cur >= maxHp → null (полное);
//   3) если передан prevMaxHp и cur >= prevMaxHp → null
//      (было полным при старом максимуме; иначе при росте max
//      значение «застревает», например 17/18).
//
// Источники изменения maxHp, при которых UI вызывает reset (null):
//   state.cls, state.level, state.anc, state.bg,
//   freeBoosts / ancestryFree / class-boost по Con,
//   choices и feats с hpBonus / hpPerLevel.
function normalizeHpCurrent(hpCurrent, maxHp, prevMaxHp) {
  if (hpCurrent == null) return null;
  const max = Number(maxHp);
  if (!Number.isFinite(max)) return hpCurrent;
  let cur = Number(hpCurrent);
  if (!Number.isFinite(cur)) return null;
  if (cur < 0) cur = 0;
  const prev = prevMaxHp == null ? null : Number(prevMaxHp);
  if (prev != null && Number.isFinite(prev) && cur >= prev) return null;
  if (cur > max) cur = max;
  if (cur >= max) return null;
  return cur;
}

// Отображаемое текущее HP: null → максимум, иначе зафиксированное значение.
function displayHpCurrent(hpCurrent, maxHp) {
  const normalized = normalizeHpCurrent(hpCurrent, maxHp);
  return normalized != null ? normalized : maxHp;
}

// ======================================================
// Разбор хранилища cc_characters_v1
// ======================================================
// Принимает содержимое localStorage (объект id → документ).
// Возвращает { characters, errors }. Нечитаемые записи в результат не попадают.
function parseCharactersStore(raw) {
  let data;
  try {
    data = JSON.parse(raw == null || raw === '' ? '{}' : raw);
  } catch (e) {
    return { characters: {}, errors: ['Хранилище повреждено: не удалось разобрать JSON.'] };
  }
  if (!isTypeOf(data, 'object')) {
    return { characters: {}, errors: ['Хранилище повреждено: ожидался объект персонажей.'] };
  }
  const characters = {};
  const errors = [];
  Object.keys(data).forEach(id => {
    const check = validateCharacter(data[id]);
    if (!check.valid) {
      errors.push(`Персонаж «${id}» пропущен: ${check.errors.join(' ')}`);
      return;
    }
    const migrated = migrateCharacter(data[id]);
    migrated.id = id; // ключ хранилища — источник истины для id
    characters[id] = migrated;
  });
  return { characters, errors };
}
