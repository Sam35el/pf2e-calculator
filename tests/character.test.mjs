import assert from "node:assert/strict";
import {
  createCharacter,
  proficiency,
  checkTotal,
  armorClass,
  focusCapacity,
  derive
} from "../src/character.mjs";

assert.equal(proficiency(5, "untrained"), 0);
assert.equal(proficiency(5, "trained"), 7);
assert.equal(proficiency(5, "expert"), 9);
assert.equal(proficiency(5, "master"), 11);
assert.equal(proficiency(5, "legendary"), 13);
assert.equal(checkTotal(5, 3, "trained", 1, 2), 9);
assert.equal(armorClass(5, 4, { rank: "trained", item: 2, dexCap: 2 }), 21);
assert.equal(armorClass(5, -1, { rank: "trained", item: 2, dexCap: 2 }), 18);
assert.equal(focusCapacity(0), 0);
assert.equal(focusCapacity(5), 3);
assert.throws(() => proficiency(0, "trained"));
assert.throws(() => proficiency(5, "unknown"));
assert.throws(() => checkTotal(5, null, "trained"));

const character = createCharacter();
character.identity.level = 5;
Object.keys(character.abilities).forEach(key => { character.abilities[key] = 0; });
character.abilities.str = 3;
character.health.current = 7;

const result = derive(character);
assert.equal(result.cantripCircle, 3);
assert.equal(result.maximumBulk, 13);
assert.equal(character.health.current, 7);
assert.equal(result.classDC, null);
assert.equal(result.spellDC, null);

console.log("Проверки character.mjs завершены");
