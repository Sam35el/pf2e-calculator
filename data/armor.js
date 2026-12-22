// Броня PF2e Remaster.
// dexCap — предел Ловкости к КБ; speedPenalty — штраф Скорости (фт);
// strength — требование Силы: при выполнении штраф Скорости снижается на 5 фт.
const ARMORS = {
  none:        { name: 'Без брони',         bonus: 0, dexCap: 99, category: 'none',   speedPenalty: 0,  strength: 0 },
  leather:     { name: 'Кожаный',           bonus: 1, dexCap: 4,  category: 'light',  speedPenalty: 0,  strength: 10 },
  studded:     { name: 'Клёпаный кожаный',  bonus: 2, dexCap: 3,  category: 'light',  speedPenalty: 0,  strength: 12 },
  chain:       { name: 'Кольчужная рубаха', bonus: 3, dexCap: 3,  category: 'light',  speedPenalty: 0,  strength: 12 },
  scale:       { name: 'Чешуйчатый',        bonus: 3, dexCap: 2,  category: 'medium', speedPenalty: 5,  strength: 14 },
  breastplate: { name: 'Кираса',            bonus: 4, dexCap: 1,  category: 'medium', speedPenalty: 5,  strength: 16 },
  chainmail:   { name: 'Кольчуга',          bonus: 4, dexCap: 1,  category: 'medium', speedPenalty: 5,  strength: 16 },
  halfplate:   { name: 'Полулаты',          bonus: 5, dexCap: 1,  category: 'heavy',  speedPenalty: 10, strength: 16 },
  fullplate:   { name: 'Полный латный',     bonus: 6, dexCap: 0,  category: 'heavy',  speedPenalty: 10, strength: 18 }
};

const SHIELDS = {
  none:    { name: 'Без щита',       bonus: 0 },
  buckler: { name: 'Баклер',         bonus: 1 },
  wood:    { name: 'Деревянный щит', bonus: 2 },
  steel:   { name: 'Стальной щит',   bonus: 2 }
};
