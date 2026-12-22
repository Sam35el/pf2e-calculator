export const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"];
export const RANKS = ["untrained", "trained", "expert", "master", "legendary"];

const RANK_BASE = { untrained: 0, trained: 2, expert: 4, master: 6, legendary: 8 };

const SKILLS = [
  ["acrobatics", "Акробатика", "dex", true],
  ["arcana", "Мистицизм", "int", false],
  ["athletics", "Атлетика", "str", true],
  ["crafting", "Ремесло", "int", false],
  ["deception", "Обман", "cha", false],
  ["diplomacy", "Дипломатия", "cha", false],
  ["intimidation", "Запугивание", "cha", false],
  ["lore1", "Знание", "int", false],
  ["lore2", "Знание", "int", false],
  ["medicine", "Медицина", "wis", false],
  ["nature", "Природа", "wis", false],
  ["occultism", "Оккультная", "int", false],
  ["performance", "Исполнение", "cha", false],
  ["religion", "Религия", "wis", false],
  ["society", "Общество", "int", false],
  ["stealth", "Скрытность", "dex", true],
  ["survival", "Выживание", "wis", false],
  ["thievery", "Воровство", "dex", true]
];

const component = () => ({ rank: "untrained", item: 0 });

export function createCharacter() {
  return {
    schemaVersion: 1,
    identity: {
      name: "", player: "", level: null, experience: null,
      ancestry: "", background: "", className: "", heritage: "",
      traits: [], size: "", languages: [], notes: ""
    },
    abilities: Object.fromEntries(ABILITIES.map(key => [key, null])),
    partialBoosts: Object.fromEntries(ABILITIES.map(key => [key, false])),
    movement: [],
    armor: { ...component(), dexCap: null, penalty: 0 },
    armorTraining: {
      unarmored: "untrained", light: "untrained",
      medium: "untrained", heavy: "untrained"
    },
    saves: { fortitude: component(), reflex: component(), will: component() },
    perception: component(),
    classDC: { ...component(), keyAbility: null },
    health: { maximum: null, current: null, temporary: 0, dying: 0, wounded: 0 },
    shield: { hardness: null, maximumHP: null, brokenThreshold: null, currentHP: null },
    heroPoints: 0,
    conditions: [],
    resistances: [],
    immunities: [],
    skills: SKILLS.map(([id, name, ability, armorPenalty]) => ({
      id, name, ability, armorPenalty, specialization: "", ...component()
    })),
    weaponTraining: {
      unarmed: "untrained", simple: "untrained",
      special: "untrained", exotic: "untrained", other: "untrained"
    },
    strikes: [],
    criticalEffects: "",
    progression: Array.from({ length: 20 }, (_, index) => ({
      level: index + 1,
      ancestryFeats: [],
      generalFeats: [],
      skillFeats: [],
      classFeats: [],
      classFeatures: [],
      boosts: []
    })),
    ancestryFeatures: [],
    backgroundSkillFeat: "",
    equipment: [],
    money: { copper: 0, silver: 0, gold: 0, platinum: 0 },
    valuables: [],
    biography: {
      portraitRef: "", ethnicity: "", nationality: "", age: "",
      genderPronouns: "", height: "", weight: "", birthplace: "",
      appearance: "", personality: "", attitude: "", deityPhilosophy: "",
      likes: "", dislikes: "", quotes: "", edicts: "", anathema: ""
    },
    campaign: { notes: "", allies: [], enemies: [], organizations: [] },
    actions: [],
    freeAndReactionActions: [],
    magic: {
      tradition: null,
      castingMode: null,
      keyAbility: null,
      rank: "untrained",
      slots: Array.from({ length: 10 }, (_, index) => ({
        circle: index + 1, perDay: 0, remaining: 0
      })),
      spells: [],
      cantrips: [],
      focusSpells: [],
      focusCurrent: 0,
      innateSpells: [],
      rituals: []
    },
    notes: ""
  };
}

function finite(value, label) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError("Требуется число: " + label);
  }
  return value;
}

function levelValue(level) {
  finite(level, "уровень");
  if (!Number.isInteger(level) || level < 1 || level > 20) {
    throw new RangeError("Уровень должен быть целым числом от 1 до 20");
  }
  return level;
}

export function proficiency(level, rank) {
  levelValue(level);
  if (!Object.hasOwn(RANK_BASE, rank)) throw new RangeError("Неизвестный ранг");
  return rank === "untrained" ? 0 : RANK_BASE[rank] + level;
}

export function checkTotal(level, ability, rank, item = 0, penalty = 0) {
  finite(ability, "характеристика");
  finite(item, "предмет");
  finite(penalty, "штраф");
  if (penalty < 0) throw new RangeError("Штраф вводится неотрицательным числом");
  return ability + proficiency(level, rank) + item - penalty;
}

export function armorClass(level, dexterity, armor) {
  finite(dexterity, "Ловкость");
  const dex = armor.dexCap === null ? dexterity :
    Math.min(dexterity, finite(armor.dexCap, "предел Ловкости"));
  return 10 + checkTotal(level, dex, armor.rank, armor.item);
}

export function focusCapacity(spellCount) {
  if (!Number.isInteger(spellCount) || spellCount < 0) {
    throw new RangeError("Количество заклинаний должно быть целым и неотрицательным");
  }
  return Math.min(spellCount, 3);
}

export function derive(character) {
  const level = levelValue(character.identity.level);
  const abilities = character.abilities;
  ABILITIES.forEach(key => finite(abilities[key], key));

  const total = (ability, part) =>
    checkTotal(level, abilities[ability], part.rank, part.item);

  const skills = Object.fromEntries(character.skills.map(skill => [
    skill.id,
    checkTotal(
      level,
      abilities[skill.ability],
      skill.rank,
      skill.item,
      skill.armorPenalty ? character.armor.penalty : 0
    )
  ]));

  const classDC = character.classDC.keyAbility === null ? null :
    10 + total(character.classDC.keyAbility, character.classDC);
  const magicBase = character.magic.keyAbility === null ? null :
    checkTotal(level, abilities[character.magic.keyAbility], character.magic.rank);

  return {
    armorClass: armorClass(level, abilities.dex, character.armor),
    fortitude: total("con", character.saves.fortitude),
    reflex: total("dex", character.saves.reflex),
    will: total("wis", character.saves.will),
    perception: total("wis", character.perception),
    classDC,
    skills,
    encumberedThreshold: 5 + abilities.str,
    maximumBulk: 10 + abilities.str,
    maximumInvested: 10,
    spellAttack: magicBase,
    spellDC: magicBase === null ? null : 10 + magicBase,
    cantripCircle: Math.ceil(level / 2),
    focusSpellCircle: Math.ceil(level / 2),
    focusMaximum: focusCapacity(character.magic.focusSpells.length)
  };
}
