// Правила повышений характеристик на 1 уровне (PF2e).
// Народ: фиксированные повышения + свободные ('any') и изъян.
// Изъяны есть у всех народов, кроме людей и орков.
// Происхождение: одно повышение из пары (выбор игрока) + одно свободное.
// Класс: ключевая характеристика (если вариантов несколько — выбирает игрок).
// Дополнительно: 4 свободных повышения (не более одного на характеристику).
const BOOST_RULES = {
  classBoost: {
    fighter: ['str','dex'], barbarian: ['str'], champion: ['str','dex'],
    monk: ['str','dex'], ranger: ['str','dex'], rogue: ['dex'],
    swashbuckler: ['dex'], exemplar: ['str','dex'], magus: ['str','dex'],
    investigator: ['int'], inventor: ['int'], alchemist: ['int'],
    wizard: ['int'], witch: ['int'], necromancer: ['int'], runesmith: ['int'],
    cleric: ['wis'], druid: ['wis'], oracle: ['cha'], sorcerer: ['cha'],
    bard: ['cha'], summoner: ['cha'], thaumaturge: ['cha'], commander: ['int'],
    gunslinger: ['dex'], kineticist: ['con'], guardian: ['str'], animist: ['wis']
  },
  ancestryBoosts: {
    human:    { boosts: ['any','any'], flaws: [] },
    dwarf:    { boosts: ['con','wis','any'], flaws: ['cha'] },
    elf:      { boosts: ['dex','int','any'], flaws: ['con'] },
    gnome:    { boosts: ['con','cha','any'], flaws: ['str'] },
    goblin:   { boosts: ['dex','cha','any'], flaws: ['wis'] },
    halfling: { boosts: ['dex','wis','any'], flaws: ['str'] },
    orc:      { boosts: ['any','any'], flaws: [] },
    leshy:    { boosts: ['con','wis','any'], flaws: ['int'] }
  },
  // Пара: игрок выбирает ОДНО из двух; второе повышение фона — свободное.
  backgroundBoosts: {
    acolyte: ['int','wis'], criminal: ['dex','int'], warrior: ['str','con'],
    scholar: ['int','wis'], streetUrchin: ['dex','int'], bountyHunter: ['str','wis'],
    noble: ['int','cha'], entertainer: ['dex','cha'], hermit: ['con','int'],
    merchant: ['int','cha'], sailor: ['str','dex'], guard: ['str','cha']
  },
  // 4 свободных повышения на 1 уровне (шаг «четырёх свободных»).
  freeBoostCount: 4,
  // Свободное повышение происхождения.
  backgroundFreeCount: 1
};
