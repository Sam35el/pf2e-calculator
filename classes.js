// Данные классов PF2e Remaster (числа/владения на 1 уровне)
// Владения: 2 = изучено (+2), 4 = эксперт (+4), 0 = не изучено
const CLASSES = {
  // ===== Player Core =====
  bard: {
    name: 'Бард', book: 'Player Core', hp: 8, keyStat: 'cha',
    acProf: 2, fort: 2, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 4,
    focusStart: 1, armorProfs: ['none', 'leather', 'studded'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['muse'],
    spellSlots1: 2, spellTrad: 'occult',
    progression: {
      perception: { 1: 4, 11: 6 },
      fort:       { 1: 2, 9: 4 },
      ref:        { 1: 2, 3: 4 },
      will:       { 1: 4, 9: 6, 17: 8 },
      weapon:     { 1: 2, 11: 4, 13: 6 },
      ac:         { 1: 2, 13: 4 },
      spell:      { 1: 2, 7: 4, 15: 6, 19: 8 }
    },
    notes: [
      'Ключевая характеристика: Харизма',
      'Владения: Внимание Э (+4), Стойкость И (+2), Реакция И (+2), Воля Э (+4)',
      'Навыки: Оккультизм и Исполнение (авто) + доп. изученные = 4 + мод. Интеллекта',
      'Оружие: простое, особое, безоружные — И (+2)',
      'Броня: лёгкая, без брони — И (+2)',
      'СЛ класса: И (+2); заклинания (атака и СЛ): И (оккультная традиция)',
      'Особенности 1 ур.: Заклинания барда, Репертуар заклинаний (2 заклинания 1 круга + 5 кантрипов), Заклинания-композиции, Муза',
      'Фокусы: 1 ФП (максимум 3); фокусы-композиции (контрисполнение, песнь отваги)'
    ]
  },
  cleric: {
    name: 'Жрец', book: 'Player Core', hp: 8, keyStat: 'wis',
    acProf: 2, fort: 2, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 1, armorProfs: ['none'],
    featSlots: { class: 1, skill: 1, ancestry: 1, general: 0 }, choiceKeys: ['doctrine', 'domain'],
    spellSlots1: 2, spellTrad: 'divine',
    notes: [
      'Ключевая характеристика: Мудрость',
      'Доктрина на 1 ур.: Жрец-затворник (только без брони) / Капеллан (лёгкая+средняя броня, Стойкость Э)',
      'Фокусы: 1 ФП; 5 фокусов/доменных заклинаний',
      'Божественный источник: 4 доп. ячейки 1 круга (излечение/повреждение)'
    ]
  },
  druid: {
    name: 'Друид', book: 'Player Core', hp: 8, keyStat: 'wis',
    acProf: 2, fort: 2, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 1, armorProfs: ['none', 'leather', 'studded', 'chain', 'scale'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['order'],
    spellSlots1: 2, spellTrad: 'primal',
    notes: [
      'Ключевая характеристика: Мудрость',
      'Владения: Воля Э (+4); лёгкая/средняя броня И (+2)',
      'Фокусы: 1 ФП (заклинание ордена); 5 фокусов',
      'Особенности 1 ур.: Блок щитом, Дикая песнь, Зов природы, Орден'
    ]
  },
  fighter: {
    name: 'Воин', book: 'Player Core', hp: 10, keyStat: 'str',
    acProf: 2, fort: 4, ref: 4, will: 2, weapon: 4, dcProf: 2, percProf: 4,
    focusStart: 0, armorProfs: ['none','leather','studded','chain','scale','breastplate','chainmail','halfplate','fullplate'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: [],
    spellSlots1: 0, spellTrad: null,
    progression: {
      perception: { 1: 4, 7: 6 },
      fort:       { 1: 4, 9: 6 },
      ref:        { 1: 4, 15: 6 },
      will:       { 1: 2, 3: 4 },
      weapon:     { 11: 6, 19: 8 },
      ac:         { 1: 2, 11: 4, 17: 6 },
      classDC:    { 1: 2, 11: 4, 19: 6 }
    },
    notes: [
      'Ключевая характеристика: Сила или Ловкость',
      'ПЗ: 10 + мод. Выносливости',
      'Владения: Внимание Э (+4), Стойкость Э (+4), Реакция Э (+4), Воля И (+2)',
      'Навыки: Акробатика или Атлетика (выбор) + доп. изученные = 3 + мод. Интеллекта',
      'Оружие: простое, особое, безоружные — Э (+4); экзотическое — И (+2)',
      'Броня: все типы (без брони, лёгкая, средняя, тяжёлая) — И (+2)',
      'Классовая СЛ: И (+2)',
      'Ключевые понятия: «усилие» — не более 1 такого действия за ход; «напор» — можно использовать только при действующем штрафе за последовательные атаки (нельзя вне своего хода); «стойка» — сохраняется до конца сцены или смены стойки',
      'Внеочередная атака (реакция 5): Удар по спровоцировавшему (движение/манипуляция/дистанционная атака/выход из клетки); крит по «манипуляции» срывает действие; не учитывается в штрафе за последовательные атаки',
      'Блок щитом: общая черта — ответное действие',
      'Воинское оружейное мастерство (5 ур.): выбранная группа оружия — простое/особое/безоружные М, экзотическое Э; доступ к критическим эффектам',
      'Боевая наблюдательность (7 ур.): Внимание М; +2 к инициативе',
      'Привычное оружие (7 ур.): +2 урона (3 — мастер, 4 — легенда); улучшенное (15 ур.): 4/6/8',
      'Джаггернаут (9 ур.): Стойкость М; успех в Стойкости = крит',
      'Храбрость (3 ур.): Воля Э; успех против «ужаса» = крит; испуг −1',
      'Уклонение (15 ур.): Реакция М; успех в Реакции = крит',
      'Эксперт брони (11 ур.): броня Э + привычная броня; Мастер брони (17 ур.): броня М',
      'Особенности 1 ур.: Народ и происхождение, начальные умения, повышения характеристик, Блок щитом, Внеочередная атака, черта воина',
      'Фокусы: нет'
    ]
  },
  ranger: {
    name: 'Следопыт', book: 'Player Core', hp: 10, keyStat: 'str',
    acProf: 2, fort: 4, ref: 4, will: 2, weapon: 2, dcProf: 2, percProf: 4,
    focusStart: 0, armorProfs: ['none','leather','studded','chain','scale'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: [],
    spellSlots1: 0, spellTrad: 'primal',
    notes: [
      'Ключевая характеристика: Сила или Ловкость',
      'Владения: Внимание Э (+4), Стойкость Э (+4), Реакция Э (+4), Воля И (+2)',
      'Особенности 1 ур.: Охота на добычу, Преимущество охотника (Меткость/Хитрость/Шквал)',
      'Заклинания заступника: 0 ФП (1 с чертой «Начальное заклинание заступника», Мудрость)'
    ]
  },
  rogue: {
    name: 'Плут', book: 'Player Core', hp: 8, keyStat: 'dex',
    acProf: 2, fort: 2, ref: 4, will: 4, weapon: 2, dcProf: 2, percProf: 4,
    focusStart: 0, armorProfs: ['none','leather','studded'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['style'],
    spellSlots1: 0, spellTrad: null,
    notes: [
      'Ключевая характеристика: Ловкость (или стиль: Сил/Инт/Хар)',
      'Владения: Внимание Э (+4), Реакция Э (+4), Воля Э (+4)',
      'Особенности 1 ур.: Плутовской стиль (6), Атака исподтишка 1d6, Внезапная атака',
      'Фокусы: нет'
    ]
  },
  witch: {
    name: 'Ведьма', book: 'Player Core', hp: 6, keyStat: 'int',
    acProf: 2, fort: 2, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 1, armorProfs: ['none'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['patron'],
    spellSlots1: 2, spellTrad: 'varies',
    progression: {
      perception: { 1: 2, 11: 4 },
      fort:       { 1: 2, 5: 4 },
      ref:        { 1: 2, 9: 4 },
      will:       { 1: 4, 17: 6 },
      weapon:     { 1: 2, 11: 4 },
      ac:         { 1: 2, 13: 4 },
      classDC:    { 1: 2 },
      spell:      { 1: 2, 7: 4, 15: 6, 19: 8 }
    },
    notes: [
      'Ключевая характеристика: Интеллект',
      'ПЗ: 6 + мод. Выносливости',
      'Владения: Внимание И (+2), Стойкость И (+2), Реакция И (+2), Воля Э (+4)',
      'Навыки: навык покровителя (авто) + доп. изученные = 3 + мод. Интеллекта',
      'Оружие: простое, безоружные — И (+2); особое не изучено',
      'Броня: не изучена; защита без брони — И (+2)',
      'Классовая СЛ: И (+2); заклинания (атака и СЛ): И (+2), ключевая — Интеллект',
      'Наговор: заклинание покровителя; можно сотворить только один наговор в ход',
      'Метамагия: действие с дескриптором «метамагия» совершается перед Сотворением заклинания; любое другое действие отменяет её преимущества',
      'Покровитель: определяет магическую традицию, навык, начальный урок и особую способность фамильяра',
      'Заклинания ведьмы: подготовка 2 заклинаний 1 круга и 5 фокусов из числа известных фамильяру; традиция покровителя',
      'Фамильяр: 2 дополнительные способности (одна обычная — ежедневно выбираемая, одна особая — от покровителя); ещё по одной на 6, 12 и 18 уровнях',
      'Фамильяр знает 10 фокусов, 5 заклинаний 1 круга и 1 доп. заклинание начального урока; при повышении уровня изучает 2 новых заклинания',
      'Наговоры: фокальные заклинания, 1 ФП; запас ФП = 1; восстанавливаются при подготовке или за 10 минут Фокусировки; максимум 3 ФП',
      'Фокусы-наговоры: не тратят ФП и применяются неограниченно (но не более одного наговора в ход); не учитываются в числе подготовленных фокусов; даются покровителем',
      'Классовая особенность «Дар покровителя» (19 ур.): одна ячейка 10 круга',
      'Особенности 1 ур.: Народ и происхождение, начальные умения, повышения характеристик, Покровитель, Фамильяр, Заклинания ведьмы, Наговоры'
    ]
  },
  wizard: {
    name: 'Волшебник', book: 'Player Core', hp: 6, keyStat: 'int',
    acProf: 2, fort: 2, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 1, armorProfs: ['none'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['school'],
    spellSlots1: 2, spellTrad: 'arcane',
    notes: [
      'Ключевая характеристика: Интеллект',
      'Владения: Воля Э (+4); броня НЕ изучена (только без брони)',
      'Фокусы: 1 ФП (школа магии); 5 фокусов + 1 школы',
      'Заклинания: 2 ячейки 1 круга + 1 школы (мистическая традиция)'
    ]
  },

  // ===== Player Core 2 =====
  alchemist: {
    name: 'Алхимик', book: 'Player Core 2', hp: 8, keyStat: 'int',
    acProf: 2, fort: 4, ref: 4, will: 2, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 0, armorProfs: ['none','leather','studded','chain','scale'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['researchField'],
    spellSlots1: 0, spellTrad: null,
    progression: {
      perception: { 1: 2, 9: 4 },
      fort:       { 1: 4, 11: 6 },
      ref:        { 1: 4, 15: 6 },
      will:       { 1: 2, 7: 4 },
      classDC:    { 1: 2, 9: 4, 17: 6 },
      weapon:     { 1: 2, 7: 4, 15: 6 },
      ac:         { 1: 2, 13: 4, 19: 6 }
    },
    notes: [
      'Ключевая характеристика: Интеллект',
      'Владения: Внимание И (+2), Стойкость Э (+4), Реакция Э (+4), Воля И (+2)',
      'Навыки: Ремесло (автоматически) + дополнительные изученные = 3 + мод. Интеллекта',
      'Оружие: простое, алхимические бомбы, безоружные атаки — И (+2)',
      'Броня: лёгкая, средняя, без брони — И (+2)',
      'Особенности 1 ур.: Алхимия, Книга формул, Область исследований, Продвинутая алхимия, Универсальные пробирки, Быстрая алхимия, черта алхимика',
      'Фокусы: нет'
    ]
  },
  barbarian: {
    rageDamage: 2,
    name: 'Варвар', book: 'Player Core 2', hp: 12, keyStat: 'str',
    acProf: 2, fort: 4, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 4,
    focusStart: 0, armorProfs: ['none','leather','studded','chain','scale'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['instinct'],
    spellSlots1: 0, spellTrad: null,
    progression: {
      perception: { 1: 4, 17: 6 },
      fort:       { 1: 4, 7: 6, 13: 8 },
      ref:        { 1: 2, 9: 4 },
      will:       { 1: 4, 15: 6 },
      weapon:     { 1: 2, 5: 4, 13: 6 },
      ac:         { 1: 2, 13: 4, 19: 6 },
      classDC:    { 1: 2, 11: 4, 19: 6 }
    },
    notes: [
      'Ключевая характеристика: Сила',
      'ПЗ: 12 + мод. Выносливости',
      'Владения: Внимание Э (+4), Стойкость Э (+4), Реакция И (+2), Воля Э (+4)',
      'Навыки: Атлетика (авто) + доп. изученные = 3 + мод. Интеллекта',
      'Оружие: простое, особое, безоружные — И (+2); экзотическое не изучено',
      'Броня: лёгкая, средняя, без брони — И (+2); тяжёлая не изучена',
      'Классовая СЛ: И (+2)',
      'Ключевые понятия: «усилие» — не более 1 такого действия за ход; «ярость» — требуется для способностей с этим дескриптором',
      'Ярость (1 действ.): вр. ПЗ = уровень + мод. Выносливости; +2 урона ближним Ударам (½ при «быстром» оружии); во время ярости нельзя действия с «концентрацией» без «ярости»; длится 1 мин / до конца сцены; после — 1 мин без вр. ПЗ',
      'Вспыльчивость (своб. действ.): при проверке инициативы, если не нагружен и без тяжёлой брони — войти в Ярость',
      'Инстинкт: инстинктивная способность (1 ур.), привычная способность (7 ур.), яростная устойчивость (9 ур.)',
      'Особенности 1 ур.: Народ и происхождение, начальные умения, повышения характеристик, Ярость, Вспыльчивость, Инстинкт, черта варвара',
      'Фокусы: нет'
    ]
  },
  champion: {
    name: 'Поборник', book: 'Player Core 2', hp: 10, keyStat: 'str',
    acProf: 2, fort: 4, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 1, armorProfs: ['none','leather','studded','chain','scale','breastplate','chainmail','halfplate','fullplate'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['sanctification', 'cause'],
    spellSlots1: 0, spellTrad: 'divine',
    notes: [
      'Ключевая характеристика: Сила или Ловкость',
      'Владения: Стойкость Э (+4), Воля Э (+4); броня всех типов И (+2)',
      'Особенности 1 ур.: Освящение, Призвание (7), Заклинания преданности (1 ФП, Харизма)',
      'Фокусы: 1 ФП'
    ]
  },
  investigator: {
    name: 'Следователь', book: 'Player Core 2', hp: 8, keyStat: 'int',
    acProf: 2, fort: 2, ref: 4, will: 4, weapon: 2, dcProf: 2, percProf: 4,
    focusStart: 0, armorProfs: ['none','leather','studded'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['methodology'],
    spellSlots1: 0, spellTrad: null,
    notes: [
      'Ключевая характеристика: Интеллект',
      'Владения: Внимание Э (+4), Реакция Э (+4), Воля Э (+4)',
      'Особенности 1 ур.: Расследование дела, Выработка стратагемы, Методология, Стратегический удар 1d6',
      'Фокусы: нет (кроме методологии «Эзотерика» — 2 врождённых фокуса)'
    ]
  },
  monk: {
    unarmedDie: '1d6',
    name: 'Монах', book: 'Player Core 2', hp: 10, keyStat: 'str',
    acProf: 4, fort: 4, ref: 4, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 0, armorProfs: ['none'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: [],
    spellSlots1: 0, spellTrad: 'occult',
    notes: [
      'Ключевая характеристика: Сила или Ловкость',
      'Владения: Внимание И (+2), Стойкость Э (+4), Реакция Э (+4), Воля Э (+4)',
      'Защита без брони: ЭКСПЕРТ (+4); броня не изучена',
      'Особенности 1 ур.: Град ударов, Могучий кулак (1d6)',
      'Заклинания ци: 0 ФП (1 с чертой «Заклинания ци», Мудрость)'
    ]
  },
  oracle: {
    name: 'Оракул', book: 'Player Core 2', hp: 8, keyStat: 'cha',
    acProf: 2, fort: 2, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 1, armorProfs: ['none','leather','studded'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['mystery'],
    spellSlots1: 3, spellTrad: 'divine',
    notes: [
      'Ключевая характеристика: Харизма',
      'Владения: Воля Э (+4); лёгкая броня И (+2)',
      'Особенности 1 ур.: Тайна оракула (11), Проклятие оракула, Заклинание откровения (1 ФП)',
      'Заклинания: 3 ячейки 1 круга (сакральная традиция)'
    ]
  },
  sorcerer: {
    name: 'Чародей', book: 'Player Core 2', hp: 6, keyStat: 'cha',
    acProf: 2, fort: 2, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 1, armorProfs: ['none'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['bloodline'],
    spellSlots1: 3, spellTrad: 'varies',
    notes: [
      'Ключевая характеристика: Харизма',
      'Владения: Воля Э (+4); броня НЕ изучена (только без брони)',
      'Особенности 1 ур.: Наследие (11), Заклинания наследия (1 ФП), Магия крови, Могущество чародея',
      'Заклинания: 3 ячейки 1 круга (традиция наследия)'
    ]
  },
  swashbuckler: {
    name: 'Сорвиголова', book: 'Player Core 2', hp: 10, keyStat: 'dex',
    acProf: 2, fort: 2, ref: 4, will: 4, weapon: 2, dcProf: 2, percProf: 4,
    focusStart: 0, armorProfs: ['none','leather','studded'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['style'],
    spellSlots1: 0, spellTrad: null,
    notes: [
      'Ключевая характеристика: Ловкость',
      'Владения: Внимание Э (+4), Реакция Э (+4), Воля Э (+4)',
      'Особенности 1 ур.: Кураж, Точный удар (+2/2d6), Уверенный решающий удар, Стиль сорвиголовы (6)',
      'Фокусы: нет'
    ]
  },

  // ===== Расширения =====
  animist: {
    name: 'Анимист', book: 'War of Immortals', hp: 8, keyStat: 'wis',
    acProf: 2, fort: 2, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 1, armorProfs: ['none','leather','studded','chain','scale'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['practice'],
    spellSlots1: 1, spellTrad: 'divine',
    progression: {
      perception: { 1: 2, 9: 4 },
      fort:       { 1: 2, 3: 4 },
      ref:        { 1: 2, 11: 4 },
      will:       { 1: 4, 13: 6 },
      weapon:     { 1: 2, 11: 4 },
      ac:         { 1: 2, 11: 4 },
      spell:      { 1: 2, 7: 4, 15: 6, 19: 8 }
    },
    notes: [
      'Ключевая характеристика: Мудрость',
      'Владения: Внимание И (+2), Стойкость И (+2), Реакция И (+2), Воля Э (+4)',
      'Навыки: Религия (авто); Природа или Оккультизм (выбор); доп. изученные = 2 + мод. Интеллекта',
      'Оружие: простое, безоружные — И (+2)',
      'Броня: лёгкая, средняя, без брони — И (+2)',
      'СЛ класса: И (+2); заклинания (атака и СЛ): И (сакральная традиция)',
      'Особенности 1 ур.: Синергия с сущностями (2, одна основная), Заклинания анимиста и сущности, Практика анимиста, заклинание сосуда',
      'Фокусы: 1 ФП (максимум 3); ячейки 1 круга: 1+1 (анимист + сущность)'
    ]
  },
  commander: {
    name: 'Командор', book: 'Battlecry!', hp: 8, keyStat: 'int',
    acProf: 2, fort: 2, ref: 4, will: 4, weapon: 2, dcProf: 2, percProf: 4,
    focusStart: 0, armorProfs: ['none','leather','studded','chain','scale','breastplate','chainmail','halfplate','fullplate'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['tactics'],
    spellSlots1: 0, spellTrad: null,
    notes: [
      'Ключевая характеристика: Интеллект',
      'Владения: Внимание Э (+4), Реакция Э (+4), Воля Э (+4); броня всех типов И (+2)',
      'Особенности 1 ур.: Знамя (аура 30 фт), Тактики (3 из 5), Отработанные реакции, Блок щитом',
      'Товарищи по команде: 2 + мод. Интеллекта',
      'Фокусы: нет'
    ]
  },
  exemplar: {
    name: 'Экземплар', book: 'War of Immortals', hp: 10, keyStat: 'str',
    acProf: 2, fort: 4, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 0, armorProfs: ['none','leather','studded','chain','scale'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['ikon', 'epithet'],
    spellSlots1: 0, spellTrad: null,
    notes: [
      'Ключевая характеристика: Сила или Ловкость',
      'Владения: Стойкость Э (+4), Воля Э (+4); лёгкая/средняя броня И (+2)',
      'Особенности 1 ур.: Божественная искра и 3 иконы, Смиренные удары, Блок щитом',
      'Фокусы: нет'
    ]
  },
  guardian: {
    name: 'Защитник', book: 'Battlecry!', hp: 12, keyStat: 'str',
    acProf: 2, fort: 4, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 0, armorProfs: ['none','leather','studded','chain','scale','breastplate','chainmail','halfplate','fullplate'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: [],
    spellSlots1: 0, spellTrad: null,
    notes: [
      'Ключевая характеристика: Сила',
      'Владения: Стойкость Э (+4), Воля Э (+4); броня всех типов И (+2)',
      'Броня защитника: устойчивость к физ. урону 1 (1 + ½ ур.) в средней/тяжёлой броне',
      'Особенности 1 ур.: Блок щитом, Провокация, Перехват атаки, Всегда готов',
      'Фокусы: нет'
    ]
  },
  gunslinger: {
    name: 'Стрелок', book: 'Guns & Gears', hp: 8, keyStat: 'dex',
    acProf: 2, fort: 4, ref: 4, will: 2, weapon: 4, dcProf: 2, percProf: 4,
    focusStart: 0, armorProfs: ['none','leather','studded','chain','scale'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['path'],
    spellSlots1: 0, spellTrad: null,
    notes: [
      'Ключевая характеристика: Ловкость',
      'Владения: Внимание Э (+4), Стойкость Э (+4), Реакция Э (+4)',
      'Огнестрельное/арбалеты: ЭКСПЕРТ (+4); ближний бой И (+2)',
      'Особенности 1 ур.: Путь стрелка (5), Начальный приём, Перезарядка стрелка, Меткость стрелка',
      'Фокусы: нет'
    ]
  },
  inventor: {
    name: 'Изобретатель', book: 'Guns & Gears', hp: 8, keyStat: 'int',
    acProf: 2, fort: 4, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 0, armorProfs: ['none','leather','studded','chain','scale'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['innovation'],
    spellSlots1: 0, spellTrad: null,
    notes: [
      'Ключевая характеристика: Интеллект',
      'Владения: Стойкость Э (+4), Воля Э (+4); лёгкая/средняя броня И (+2)',
      'Особенности 1 ур.: Перегрузка, Инновация (Броня/Конструкт/Оружие), Взрыв (2d6), Блок щитом',
      'Фокусы: нет'
    ]
  },
  kineticist: {
    name: 'Кинетик', book: 'Rage of Elements', hp: 8, keyStat: 'con',
    acProf: 2, fort: 4, ref: 4, will: 2, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 0, armorProfs: ['none','leather'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['element'],
    spellSlots1: 0, spellTrad: null,
    notes: [
      'Ключевая характеристика: Выносливость',
      'Владения: Стойкость Э (+4), Реакция Э (+4); лёгкая броня И (+2)',
      'Особенности 1 ур.: Кинетические врата (1-2 стихии), Аура, Импульсы: Стихийный удар + Базовый кинез',
      'Фокусы: нет (использует импульсы)'
    ]
  },
  magus: {
    spellKeyStat: 'int',
    name: 'Колдун', book: 'Secrets of Magic', hp: 8, keyStat: 'str',
    acProf: 2, fort: 4, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 1, armorProfs: ['none','leather','studded','chain','scale'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['hybrid'],
    spellSlots1: 1, spellTrad: 'arcane',
    notes: [
      'Ключевая характеристика: Сила или Ловкость; для заклинаний — Интеллект',
      'Владения: Стойкость Э (+4), Воля Э (+4); лёгкая/средняя броня И (+2)',
      'Особенности 1 ур.: Зачарованный удар, Мистический каскад, Гибридное обучение',
      'Заклинания слияния: 1 ФП; заклинаний: 1 ячейка 1 круга'
    ]
  },
  necromancer: {
    name: 'Некромант', book: 'Impossible Magic', hp: 8, keyStat: 'int',
    acProf: 2, fort: 4, ref: 2, will: 2, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 2, armorProfs: ['none','leather'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['method', 'interest'],
    spellSlots1: 1, spellTrad: 'occult',
    notes: [
      'Ключевая характеристика: Интеллект',
      'Владения: Стойкость Э (+4); лёгкая броня И (+2)',
      'Особенности 1 ур.: Загробные заклинания (2 ФП), Фатальный метод (Жнец/Кукольник), Мрачный интерес (4)',
      'Фокусы: 5 в панихиде + загробные фокусы'
    ]
  },
  runesmith: {
    name: 'Рунотворец', book: 'Impossible Magic', hp: 8, keyStat: 'int',
    acProf: 2, fort: 4, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 0, armorProfs: ['none','leather','studded','chain','scale'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: [],
    spellSlots1: 0, spellTrad: null,
    notes: [
      'Ключевая характеристика: Интеллект',
      'Владения: Стойкость Э (+4), Воля Э (+4); лёгкая/средняя броня И (+2)',
      'Особенности 1 ур.: Руны (4 в репертуаре), Воззвание к руне, Блок щитом',
      'Нанесение рун: вырезанные (макс. 2) — долговременные; начертанные — до конца следующего хода',
      'Фокусы: нет'
    ]
  },
  summoner: {
    name: 'Призыватель', book: 'Impossible Magic', hp: 10, keyStat: 'cha',
    acProf: 2, fort: 4, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 2,
    focusStart: 1, armorProfs: ['none'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['eidolon'],
    spellSlots1: 1, spellTrad: 'varies',
    notes: [
      'Ключевая характеристика: Харизма',
      'Владения: Стойкость Э (+4), Воля Э (+4); броня НЕ изучена (только без брони)',
      'Особенности 1 ур.: Эйдолон (15 типов), Заклинания связки (1 ФП), Черта эволюции',
      'Общий запас ПЗ и действий с эйдолоном',
      'Фокусы: 1 ФП'
    ]
  },
  thaumaturge: {
    name: 'Тауматург', book: 'Dark Archive', hp: 8, keyStat: 'cha',
    acProf: 2, fort: 4, ref: 2, will: 4, weapon: 2, dcProf: 2, percProf: 4,
    focusStart: 0, armorProfs: ['none','leather','studded','chain','scale'],
    featSlots: { class: 1, skill: 1, ancestry: 1 }, choiceKeys: ['implement'],
    spellSlots1: 0, spellTrad: null,
    notes: [
      'Ключевая характеристика: Харизма',
      'Владения: Внимание Э (+4), Стойкость Э (+4), Воля Э (+4)',
      'Особенности 1 ур.: Знание эзотерики (Харизма), Первое орудие (10 типов), Выявление уязвимостей, Сила орудия',
      'Фокусы: нет'
    ]
  }
};
