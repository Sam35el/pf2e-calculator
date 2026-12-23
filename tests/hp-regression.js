// Регрессия: инвариант текущих ПЗ (normalizeHpCurrent).
// Подключается из tests/run-node.mjs и tests/tests.html после storage.js.
'use strict';
{
  let cur = null;
  cur = normalizeHpCurrent(cur, 16);
  cur = normalizeHpCurrent(cur, 20);
  eq('ПЗ: null → max↓ → max↑ ⇒ остаётся null (полное)', cur, null);
  eq('ПЗ: null после колебаний max ⇒ display = новый max', displayHpCurrent(cur, 20), 20);
}
{
  let cur = normalizeHpCurrent(8, 16);
  eq('ПЗ: урон 8 при max 16 сохраняется', cur, 8);
  cur = normalizeHpCurrent(cur, 22);
  eq('ПЗ: урон 8 не сбрасывается при росте max', cur, 8);
  eq('ПЗ: display при уроне 8 / max 22', displayHpCurrent(cur, 22), 8);
}
{
  eq('ПЗ: hpCurrent === maxHp → null', normalizeHpCurrent(18, 18), null);
  eq('ПЗ: hpCurrent > maxHp → null (кламп + нормализация)', normalizeHpCurrent(25, 18), null);
  eq('ПЗ: hpCurrent чуть ниже max сохраняется', normalizeHpCurrent(17, 18), 17);
}
{
  let cur = normalizeHpCurrent(10, 20);
  eq('ПЗ: до сброса урон на месте', cur, 10);
  cur = null;
  eq('ПЗ: после сброса (смена класса/уровня/народа/Con) → null', cur, null);
  eq('ПЗ: после сброса display = max', displayHpCurrent(cur, 24), 24);
}
