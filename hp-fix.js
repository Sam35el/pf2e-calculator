// ======================================================
// hp-fix.js — поверх calc.js.
// Устраняет «застревание» текущего HP при росте максимума
// (пример: было полное 17 при max 17 → max вырос до 18 → показывало 17/18).
// Подключать ПОСЛЕ calc.js.
// ======================================================
'use strict';
(function () {
  if (typeof normalizeHpCurrent !== 'function' || typeof displayHpCurrent !== 'function') {
    console.warn('hp-fix: нет normalizeHpCurrent/displayHpCurrent — проверьте storage.js');
    return;
  }
  if (typeof refresh !== 'function' || typeof compute !== 'function') {
    console.warn('hp-fix: нет refresh/compute — проверьте calc.js');
    return;
  }

  // Локальный трекер предыдущего максимума (не зависит от правок calc.js).
  let prevMaxHp = null;

  const originalRefresh = refresh;
  refresh = function hpFixRefresh() {
    try {
      if (typeof state !== 'undefined' && state) {
        const maxHp = compute().hp;
        state.hpCurrent = normalizeHpCurrent(state.hpCurrent, maxHp, prevMaxHp);
        prevMaxHp = maxHp;
      }
    } catch (e) {
      console.warn('hp-fix: ошибка нормализации HP', e);
    }
    return originalRefresh.apply(this, arguments);
  };

  // init() в calc.js уже отработал до загрузки этого файла —
  // перерисуем с нормализованным HP (в т.ч. после загрузки из localStorage).
  try { refresh(); } catch (e) { /* ignore */ }
})();
