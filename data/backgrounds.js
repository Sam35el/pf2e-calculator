// Происхождения PF2e Remaster.
// boosts — пара: игрок выбирает одно, второе повышение свободное (см. BOOST_RULES).
// skill — id навыка (см. SKILLS в engine.js), обучен автоматически.
// lore — навык Знания, который даёт происхождение (учитывается как запись).
const BACKGROUNDS = {
  acolyte:      { name: 'Послушник',          boosts: ['int','wis'], skill: 'religion',    lore: 'Знание религии',   feat: 'Student of the Canon' },
  criminal:     { name: 'Преступник',         boosts: ['dex','int'], skill: 'stealth',     lore: 'Знание подполья',  feat: 'Experienced Smuggler' },
  warrior:      { name: 'Воин',               boosts: ['str','con'], skill: 'athletics',   lore: 'Знание войны',     feat: 'Intimidating Glare' },
  scholar:      { name: 'Учёный',             boosts: ['int','wis'], skill: 'arcana',      lore: 'Знание академии',  feat: 'Dubious Knowledge' },
  streetUrchin: { name: 'Беспризорник',       boosts: ['dex','int'], skill: 'thievery',    lore: 'Знание города',    feat: 'Pickpocket' },
  bountyHunter: { name: 'Охотник за головами',boosts: ['str','wis'], skill: 'survival',    lore: 'Знание права',     feat: 'Forensic Acumen' },
  noble:        { name: 'Аристократ',         boosts: ['int','cha'], skill: 'society',     lore: 'Знание геральдики',feat: 'Courtly Graces' },
  entertainer:  { name: 'Артист',             boosts: ['dex','cha'], skill: 'performance', lore: 'Знание театра',    feat: 'Virtuosic Performer' },
  hermit:       { name: 'Отшельник',          boosts: ['con','int'], skill: 'nature',      lore: 'Знание пустошей',  feat: 'Natural Medicine' },
  merchant:     { name: 'Купец',              boosts: ['int','cha'], skill: 'society',     lore: 'Знание торговли',  feat: 'Bargain Hunter' },
  sailor:       { name: 'Моряк',              boosts: ['str','dex'], skill: 'athletics',   lore: 'Знание моря',      feat: 'Underwater Marauder' },
  guard:        { name: 'Стражник',           boosts: ['str','cha'], skill: 'intimidation',lore: 'Знание права',     feat: 'Quick Coercion' }
};
