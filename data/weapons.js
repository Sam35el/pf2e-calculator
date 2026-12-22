// Оружие PF2e Remaster.
// category: unarmed | simple | martial | advanced — определяет владение (WEAPON_PROFS).
// flags — структурированные свойства для расчёта (не парсить строки traits!):
//   finesse    — можно использовать Ловкость для броска атаки в ближнем бою
//   thrown     — метательное: бросок атаки Ловкостью, урон с Силой (режим метания)
//   ranged     — дальнобойное: атака Ловкостью, без модификатора урона
//   propulsive — дальнобойное: +½ Силы к урону (только положительная)
//   agile      — штраф повторной атаки −4 вместо −5 (справочно)
const WEAPONS = [
  // Безоружное
  { id: 'fist', name: 'Кулак', dmg: '1d4', type: 'B', group: 'Безоружное', category: 'unarmed',
    flags: { agile: true, finesse: true }, traits: ['Быстрое','Фехтовальное','Несмертельное'] },

  // Простое
  { id: 'club', name: 'Дубина', dmg: '1d6', type: 'B', group: 'Дубины', category: 'simple',
    flags: { thrown: true }, traits: ['Метательное 10 фт'] },
  { id: 'dagger', name: 'Кинжал', dmg: '1d4', type: 'P', group: 'Кинжалы', category: 'simple',
    flags: { agile: true, finesse: true, thrown: true }, traits: ['Быстрое','Фехтовальное','Метательное 10 фт','Универсальное К'] },
  { id: 'staff', name: 'Посох', dmg: '1d4', type: 'B', group: 'Дубины', category: 'simple',
    flags: {}, traits: ['Двуручное d8'] },
  { id: 'mace', name: 'Булава', dmg: '1d6', type: 'B', group: 'Дубины', category: 'simple',
    flags: {}, traits: ['Толкающее'] },
  { id: 'sickle', name: 'Серп', dmg: '1d4', type: 'S', group: 'Ножи', category: 'simple',
    flags: { agile: true }, traits: ['Быстрое','Сбивающее'] },
  { id: 'spear', name: 'Копьё', dmg: '1d6', type: 'P', group: 'Копья', category: 'simple',
    flags: { thrown: true }, traits: ['Метательное 20 фт'] },
  { id: 'longspear', name: 'Длинное копьё', dmg: '1d8', type: 'P', group: 'Копья', category: 'simple',
    flags: {}, traits: ['Длинное'] },
  { id: 'javelin', name: 'Дротик', dmg: '1d6', type: 'P', group: 'Копья', category: 'simple',
    flags: { thrown: true }, traits: ['Метательное 30 фт'] },
  { id: 'crossbow', name: 'Арбалет', dmg: '1d8', type: 'P', group: 'Арбалеты', category: 'simple',
    flags: { ranged: true }, traits: ['Перезарядка 1'] },
  { id: 'sling', name: 'Праща', dmg: '1d6', type: 'B', group: 'Пращи', category: 'simple',
    flags: { ranged: true, propulsive: true }, traits: ['Перезарядка 1','Тяговое'] },

  // Особое (martial)
  { id: 'longsword', name: 'Длинный меч', dmg: '1d8', type: 'S', group: 'Мечи', category: 'martial',
    flags: {}, traits: ['Универсальное К'] },
  { id: 'rapier', name: 'Рапира', dmg: '1d6', type: 'P', group: 'Мечи', category: 'martial',
    flags: { finesse: true }, traits: ['Фехтовальное','Смертельное d8','Разоружающее'] },
  { id: 'shortsword', name: 'Короткий меч', dmg: '1d6', type: 'P', group: 'Мечи', category: 'martial',
    flags: { agile: true, finesse: true }, traits: ['Быстрое','Фехтовальное','Универсальное К'] },
  { id: 'battleaxe', name: 'Боевой топор', dmg: '1d8', type: 'S', group: 'Топоры', category: 'martial',
    flags: {}, traits: ['Размашистое'] },
  { id: 'greataxe', name: 'Двуручный топор', dmg: '1d12', type: 'S', group: 'Топоры', category: 'martial',
    flags: {}, traits: ['Размашистое'] },
  { id: 'greatsword', name: 'Двуручный меч', dmg: '1d12', type: 'S', group: 'Мечи', category: 'martial',
    flags: {}, traits: ['Универсальное К'] },
  { id: 'warhammer', name: 'Боевой молот', dmg: '1d8', type: 'B', group: 'Молоты', category: 'martial',
    flags: {}, traits: ['Толкающее'] },
  { id: 'longbow', name: 'Длинный лук', dmg: '1d8', type: 'P', group: 'Луки', category: 'martial',
    flags: { ranged: true }, traits: ['Залповое 30 фт','Смертельное d10'] },
  { id: 'shortbow', name: 'Короткий лук', dmg: '1d6', type: 'P', group: 'Луки', category: 'martial',
    flags: { ranged: true }, traits: ['Смертельное d10'] },
  { id: 'halberd', name: 'Алебарда', dmg: '1d10', type: 'P', group: 'Древковое', category: 'martial',
    flags: {}, traits: ['Длинное','Универсальное К'] },
  { id: 'flail', name: 'Цеп', dmg: '1d6', type: 'B', group: 'Цепы', category: 'martial',
    flags: {}, traits: ['Разоружающее','Размашистое','Сбивающее'] },
  { id: 'whip', name: 'Кнут', dmg: '1d4', type: 'S', group: 'Цепы', category: 'martial',
    flags: { finesse: true }, traits: ['Длинное','Несмертельное','Разоружающее','Сбивающее'] },
  { id: 'scimitar', name: 'Скимитар', dmg: '1d6', type: 'S', group: 'Мечи', category: 'martial',
    flags: {}, traits: ['Напористое','Размашистое'] },
  { id: 'kukri', name: 'Кукри', dmg: '1d6', type: 'S', group: 'Ножи', category: 'martial',
    flags: { agile: true }, traits: ['Быстрое','Сбивающее','Универсальное К'] },
  { id: 'shuriken', name: 'Сюрикэн', dmg: '1d4', type: 'P', group: 'Дротики', category: 'martial',
    flags: { ranged: true, agile: true, thrown: true }, traits: ['Быстрое','Метательное 20 фт','Перезарядка 0'] },
  { id: 'bo-staff', name: 'Бо', dmg: '1d6', type: 'B', group: 'Дубины', category: 'martial',
    flags: {}, traits: ['Парирующее','Длинное','Сбивающее','Монашеское'] },

  // Экзотическое (advanced)
  { id: 'bastard-sword', name: 'Бастард', dmg: '1d8', type: 'S', group: 'Мечи', category: 'martial',
    flags: {}, traits: ['Двуручное d12'] }
];
