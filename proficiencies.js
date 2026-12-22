// Владения оружием и правила обученности навыков на 1 уровне.
// Значения владения: 0 = не обучен, 2 = обучен, 4 = эксперт.
// Числа обученности навыков — приближение к книжным (см. README, раздел «Упрощения»).

// ===== Владение оружием по категориям =====
// specific: id оружия, которое обучено дополнительно к категории.
// rangedExpert: эксперт во всём дальнобойном (Стрелок: огнестрел/арбалеты).
const WEAPON_PROFS = {
  default:      { unarmed: 2, simple: 2, martial: 0, advanced: 0 },
  bard:         { unarmed: 2, simple: 2, martial: 0, advanced: 0 },
  cleric:       { unarmed: 2, simple: 2, martial: 0, advanced: 0 },
  druid:        { unarmed: 2, simple: 2, martial: 0, advanced: 0 },
  fighter:      { unarmed: 4, simple: 4, martial: 4, advanced: 2 },
  ranger:       { unarmed: 2, simple: 2, martial: 2, advanced: 0 },
  rogue:        { unarmed: 2, simple: 2, martial: 0, advanced: 0, specific: ['rapier', 'shortsword', 'shortbow'] },
  witch:        { unarmed: 2, simple: 2, martial: 0, advanced: 0 },
  wizard:       { unarmed: 2, simple: 2, martial: 0, advanced: 0 },
  alchemist:    { unarmed: 2, simple: 2, martial: 0, advanced: 0 },
  barbarian:    { unarmed: 2, simple: 2, martial: 2, advanced: 0 },
  champion:     { unarmed: 2, simple: 2, martial: 2, advanced: 0 },
  investigator: { unarmed: 2, simple: 2, martial: 0, advanced: 0, specific: ['rapier', 'shortsword', 'shortbow'] },
  monk:         { unarmed: 2, simple: 2, martial: 0, advanced: 0 },
  oracle:       { unarmed: 2, simple: 2, martial: 0, advanced: 0 },
  sorcerer:     { unarmed: 2, simple: 2, martial: 0, advanced: 0 },
  swashbuckler: { unarmed: 2, simple: 2, martial: 2, advanced: 0 },
  animist:      { unarmed: 2, simple: 2, martial: 2, advanced: 0 },
  commander:    { unarmed: 2, simple: 2, martial: 2, advanced: 0 },
  exemplar:     { unarmed: 2, simple: 2, martial: 2, advanced: 0 },
  guardian:     { unarmed: 2, simple: 2, martial: 2, advanced: 0 },
  gunslinger:   { unarmed: 2, simple: 2, martial: 2, advanced: 0, rangedExpert: true },
  inventor:     { unarmed: 2, simple: 2, martial: 2, advanced: 0 },
  kineticist:   { unarmed: 2, simple: 2, martial: 0, advanced: 0 },
  magus:        { unarmed: 2, simple: 2, martial: 2, advanced: 0 },
  necromancer:  { unarmed: 2, simple: 2, martial: 0, advanced: 0 },
  runesmith:    { unarmed: 2, simple: 2, martial: 2, advanced: 0 },
  summoner:     { unarmed: 2, simple: 2, martial: 0, advanced: 0 },
  thaumaturge:  { unarmed: 2, simple: 2, martial: 2, advanced: 0 }
};

// ===== Обученность навыков на 1 уровне =====
// fixed: обучены автоматически; choice: выбрать count из from (не тратит квоту additional);
// additional: доп. навыков на выбор = additional + мод. Интеллекта (если > 0).
const SKILL_RULES = {
  bard:         { fixed: ['occultism', 'performance'], choice: null, additional: 4 },
  cleric:       { fixed: ['religion'],                 choice: null, additional: 2 },
  druid:        { fixed: ['nature'],                   choice: null, additional: 2 },
  fighter:      { fixed: [], choice: { from: ['athletics', 'acrobatics'], count: 1 }, additional: 3 },
  ranger:       { fixed: ['nature', 'survival'],       choice: null, additional: 4 },
  rogue:        { fixed: ['stealth'],                  choice: null, additional: 7 },
  witch:        { fixed: [],                           choice: null, additional: 3 },
  wizard:       { fixed: ['arcana'],                   choice: null, additional: 2 },
  alchemist:    { fixed: ['crafting'],                 choice: null, additional: 3 },
  barbarian:    { fixed: ['athletics'],                choice: null, additional: 3 },
  champion:     { fixed: ['religion'],                 choice: null, additional: 2 },
  investigator: { fixed: ['society'],                  choice: null, additional: 4 },
  monk:         { fixed: [], choice: { from: ['athletics', 'acrobatics'], count: 1 }, additional: 4 },
  oracle:       { fixed: ['religion'],                 choice: null, additional: 2 },
  sorcerer:     { fixed: [],                           choice: null, additional: 2 },
  swashbuckler: { fixed: ['acrobatics'],               choice: null, additional: 4 },
  animist:      { fixed: ['religion'],                 choice: { from: ['nature', 'occultism'], count: 1 }, additional: 2 },
  commander:    { fixed: ['intimidation', 'society'],  choice: null, additional: 2 },
  exemplar:     { fixed: ['religion'],                 choice: null, additional: 2 },
  guardian:     { fixed: ['athletics'],                choice: null, additional: 2 },
  gunslinger:   { fixed: [],                           choice: null, additional: 3 },
  inventor:     { fixed: ['crafting'],                 choice: null, additional: 3 },
  kineticist:   { fixed: ['nature'],                           choice: null, additional: 2 },
  magus:        { fixed: ['arcana'],                   choice: null, additional: 2 },
  necromancer:  { fixed: ['occultism'],                choice: null, additional: 2 },
  runesmith:    { fixed: ['crafting', 'arcana'],       choice: null, additional: 2 },
  summoner:     { fixed: [],                           choice: null, additional: 2 },
  thaumaturge:  { fixed: [],                           choice: null, additional: 3 }
};

// ===== Навыки, обученные от выборов класса =====
// clsKey → choiceId → optionId → [id навыков].
const CHOICE_SKILLS = {
  druid: {
    order: { wild: ['intimidation'], storm: ['acrobatics'], animal: ['athletics'], leaf: ['diplomacy'] }
  },
  rogue: {
    style: {
      thief: ['thievery'], ruffian: ['intimidation'], avenger: ['religion'],
      mastermind: ['society'], scoundrel: ['diplomacy', 'deception'], eldritch: []
    }
  },
  sorcerer: {
    bloodline: {
      angelic: ['diplomacy', 'religion'], demonic: ['intimidation', 'religion'],
      draconic: ['intimidation', 'arcana'], diabolic: ['deception', 'religion'],
      undead: ['intimidation', 'religion'], fey: ['deception', 'nature'],
      imperial: ['arcana', 'society'], hag: ['deception', 'occultism'],
      aberrant: ['intimidation', 'occultism'], elemental: ['intimidation', 'nature']
    }
  },
  witch: {
    patron: {
      'baba-yaga': ['occultism'], 'starless-shadow': ['occultism'], bitterness: ['occultism'],
      kobisarni: ['occultism'],
      'mosquito-witch': ['nature'], 'silence-of-snows': ['nature'], 'unseen-broker': ['occultism'],
      'script-bearer': ['arcana'], paradox: ['religion'], 'rot-eater': ['nature'],
      ripple: ['nature'], 'nature-servant': ['nature'], 'fate-weaver': ['occultism'],
      chorus: ['society'], 'faith-flame': ['religion'], 'wing-whisper': ['nature']
    }
  },
  swashbuckler: {
    style: {
      gymnast: ['athletics'], braggart: ['intimidation'], fencer: ['deception'],
      wit: ['diplomacy'], battledancer: ['performance'], rogue: ['thievery']
    }
  },
  investigator: {
    methodology: {
      alchemical: ['crafting'], interrogation: ['diplomacy'], forensic: ['medicine'], empiricism: []
    }
  },
  gunslinger: {
    path: {
      vanguard: ['athletics'], pistolero: ['deception'], drifter: ['acrobatics'],
      sniper: ['stealth'], spellshot: ['arcana']
    }
  },
  exemplar: {
    epithet: {
      brilliant: ['diplomacy'], proud: ['intimidation'], nimble: ['thievery'],
      mournful: ['diplomacy'], cunning: ['deception'], brave: ['athletics']
    }
  },
  summoner: {
    eidolon: {
      aberrant: ['athletics', 'occultism'], angel: ['diplomacy', 'religion'],
      demon: ['intimidation', 'religion'], dragon: ['intimidation'],
      fey: ['deception', 'nature'], psychopomp: ['intimidation', 'religion'],
      undead: ['intimidation', 'religion']
    }
  },
  // Алхимик: области исследований не дают автоматической обученности навыкам.
  // «Лекарь» позволяет использовать Ремесло вместо Медицины, а не обучает Медицине.
  alchemist: {}
};
