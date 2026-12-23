// Регрессия: инвариант текущих ПЗ (normalizeHpCurrent).
// Подключается из tests/run-node.mjs после storage.js.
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
{
  // Ключевой кейс 17/18: было полным при max 17, max вырос до 18.
  eq('ПЗ: 17 при prevMax 17 и max 18 → null (было полным)', normalizeHpCurrent(17, 18, 17), null);
  eq('ПЗ: display после сброса застрявшего → 18', displayHpCurrent(normalizeHpCurrent(17, 18, 17), 18), 18);
  eq('ПЗ: реальный урон 10 при prevMax 17 и max 18 сохраняется', normalizeHpCurrent(10, 18, 17), 10);
  eq('ПЗ: отрицательное → 0', normalizeHpCurrent(-5, 18), 0);
  eq('ПЗ: 0 не считается полным (не null)', normalizeHpCurrent(0, 18), 0);
  eq('ПЗ: display нуля', displayHpCurrent(0, 18), 0);
}
