// ======================================================
// calc.js — «Конструктор персонажа» (PF2e Remaster).
// Слой интерфейса и состояния. Вся игровая логика — в engine.js
// (чистые функции computeCharacter). Данные — в data/*.js.
// Единый источник правды — объект state; DOM только отображает его.
// ======================================================
'use strict';

// ---------- Помощники ----------
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));
const uid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const FEAT_TYPE_LABELS = { class: 'классовая', skill: 'навыковая', ancestry: 'родовая', general: 'общая' };
const FEAT_TAB_LABELS = { class: 'Классовые', skill: 'Навыковые', ancestry: 'Родовые', general: 'Общие', special: 'Особенности' };
const FEAT_TABS = [
  { id: 'class', label: FEAT_TAB_LABELS.class },
  { id: 'skill', label: FEAT_TAB_LABELS.skill },
  { id: 'ancestry', label: FEAT_TAB_LABELS.ancestry },
  { id: 'general', label: FEAT_TAB_LABELS.general },
  { id: 'special', label: FEAT_TAB_LABELS.special }
];

const STORE = {
  chars: 'cc_characters_v1',
  active: 'cc_active_id_v1',
  view: 'cc_view_v1',
  seeded: 'cc_seeded_v1',
  backup: 'cc_characters_v1_backup'
};

// ---------- Ранг владения ----------
const rankLabel = (r) => (r >= 8 ? 'L' : r >= 6 ? 'M' : r >= 4 ? 'E' : r >= 2 ? 'T' : '—');
const rankBadge = (r) => `<span class="rank-badge r${r || 0}">${rankLabel(r)}</span>`;

// ======================================================
// Модель персонажа и хранилище
// ======================================================
function newCharacter(o) {
  const base = {
    id: uid(),
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    rev: 1,
    name: '',
    level: 1,
    cls: Object.keys(CLASSES)[0],
    anc: Object.keys(ANCESTRIES)[0],
    bg: Object.keys(BACKGROUNDS)[0],
    armor: 'none',
    shield: 'none',
    raiseShield: true,
    raging: true,
    altAncestry: false,
    heritage: null,
    ancestryFree: {},
    voluntaryFlaws: {},
    bgBoostChoice: null,
    bgFree: null,
    freeBoosts: {},
    classKeyAbility: null,
    choices: {},
    feats: [],
    spells: [],
    trainedSkills: [],
    versatileHeritage: false,
    // Разделы листа
    hpCurrent: null,
    conditions: [],
    buffs: [],
    weapons: [],
    gear: [],
    currency: { pp: 0, gp: 0, sp: 0, cp: 0 },
    pets: [],
    rituals: [],
    notes: '',
    sheet: {
      player: '', experience: null, size: '', languages: '', speed: 25,
      temporaryHP: 0, heroPoints: 0, dying: 0, wounded: 0,
      resistances: '', immunities: '', shieldHardness: null,
      shieldMaxHP: null, shieldBrokenThreshold: null, shieldCurrentHP: null,
      biography: '', campaignNotes: ''
    },
    actions: [],
    freeAndReactionActions: [],
    spellSlotsUsed: {}
  };
  return Object.assign(base, o || {});
}

let state = null;
let characters = {};
// Защита от перезаписи более свежего сохранения (другая вкладка).
let revisionConflict = false;
// Хранилище прочитано не полностью — не затираем его автоматически.
let storeHadErrors = false;

// Сохраняет текущего персонажа. Перечитывает хранилище, чтобы заметить
// запись из другой вкладки, и не перезаписывает более свежую ревизию молча.
// opts.force — перезаписать принудительно (явное решение игрока).
function saveStore(opts) {
  opts = opts || {};
  try {
    const persisted = parseCharactersStore(localStorage.getItem(STORE.chars)).characters;
    const storedDoc = persisted[state.id];
    if (!opts.force && hasRevisionConflict(state.rev, storedDoc)) {
      if (!revisionConflict) {
        showToast('Есть более свежее сохранение этого персонажа (другая вкладка). Сохраните копию или откройте новую версию.', true);
      }
      revisionConflict = true;
      return false;
    }
    state.schemaVersion = CHARACTER_SCHEMA_VERSION;
    state.rev = (storedDoc ? revisionOf(storedDoc) : revisionOf(state)) + 1;
    characters[state.id] = state;
    // Сохраняем также записи из других вкладок, которых нет в памяти.
    Object.keys(persisted).forEach(id => { if (!(id in characters)) characters[id] = persisted[id]; });
    localStorage.setItem(STORE.chars, JSON.stringify(characters));
    localStorage.setItem(STORE.active, state.id);
    revisionConflict = false;
    return true;
  } catch (e) {
    showToast('Не удалось сохранить данные: ' + e.message, true);
    return false;
  }
}

function loadStore() {
  storeHadErrors = false;
  const raw = localStorage.getItem(STORE.chars);
  if (raw == null || raw === '') {
    characters = {};
  } else {
    const parsed = parseCharactersStore(raw);
    characters = parsed.characters;
    if (parsed.errors.length) {
      // Не затираем повреждённое хранилище: сохраняем резервную копию.
      try { localStorage.setItem(STORE.backup, raw); } catch (e) { /* ignore */ }
      storeHadErrors = true;
      showToast('Часть сохранений не прочитана. Создана резервная копия.', true);
    }
  }
  const activeId = localStorage.getItem(STORE.active);
  if (activeId && characters[activeId]) state = characters[activeId];
  if (!state) {
    if (!Object.keys(characters).length) {
      const demo = createDemo();
      characters[demo.id] = demo;
      state = demo;
    } else {
      state = characters[Object.keys(characters)[0]];
    }
  }
}

// Демонстрационный персонаж (орк-воин 1 уровня) — сразу проверяемы все разделы.
function createDemo() {
  const c = newCharacter({
    name: 'Гром', level: 1, cls: 'fighter', anc: 'orc', bg: 'warrior',
    armor: 'scale', shield: 'steel', raiseShield: true, classKeyAbility: 'str'
  });
  c.trainedSkills = ['athletics', 'intimidation'];
  const avail = availableFeats('fighter', 'orc', 1);
  ['class', 'ancestry', 'skill'].forEach(t => {
    const f = avail.find(x => featType(x, 'fighter') === t);
    if (f && !c.feats.includes(f.id)) c.feats.push(f.id);
  });
  c.weapons.push({ id: uid(), wid: 'longsword', name: 'Длинный меч', custom: false, attackBonus: '', damage: '', notes: '', active: true });
  c.gear.push({ id: uid(), name: 'Рюкзак', kind: 'gear', bulk: 1, qty: 1, container: false, notes: '' });
  c.gear.push({ id: uid(), name: 'Верёвка (50 фт)', kind: 'gear', bulk: 1, qty: 1, container: false, notes: '' });
  c.currency = { pp: 0, gp: 5, sp: 12, cp: 8 };
  c.notes = 'Отважный воин из горной крепости.';
  return c;
}

// ======================================================
// Ввод для движка
// ======================================================
function buildInput() {
  const active = state.weapons.find(w => w.active && w.wid);
  return {
    name: state.name, level: state.level, cls: state.cls, anc: state.anc, bg: state.bg,
    armor: state.armor, shield: state.shield, raiseShield: state.raiseShield,
    raging: state.raging,
    bgBoostChoice: state.bgBoostChoice, altAncestry: state.altAncestry,
    heritage: state.heritage,
    ancestryFree: { ...state.ancestryFree }, voluntaryFlaws: { ...state.voluntaryFlaws },
    bgFree: state.bgFree, freeBoosts: { ...state.freeBoosts },
    classKeyAbility: state.classKeyAbility, choices: { ...state.choices },
    feats: [...state.feats], spells: [...state.spells],
    weapon: active ? active.wid : null,
    trainedSkills: [...state.trainedSkills], versatileHeritage: state.versatileHeritage
  };
}

function compute() { return computeCharacter(buildInput()); }

function clsObj() { return CLASSES[state.cls] || {}; }
function ancObj() { return ANCESTRIES[state.anc] || {}; }
function bgObj() { return BACKGROUNDS[state.bg] || {}; }

// Ранг владения из прогрессии класса (fallback — 1 уровень).
function rankOf(key, fallback) {
  const r = rankAt(clsObj().progression, key, state.level);
  return r != null ? r : (fallback ?? 2);
}

// ======================================================
// Уведомления и модальные окна
// ======================================================
let toastTimer = null;
function showToast(text, isError = false) {
  const el = $('toast');
  el.textContent = text;
  el.className = 'toast' + (isError ? ' error' : '');
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
}

let modalButtons = [];
function openModal({ title, body, buttons }) {
  $('modal-title').textContent = title || 'Диалог';
  $('modal-body').innerHTML = body || '';
  const foot = $('modal-footer');
  foot.innerHTML = '';
  modalButtons = buttons || [];
  modalButtons.forEach((b, i) => {
    const btn = document.createElement('button');
    btn.className = 'btn' + (b.cls ? ' ' + b.cls : '');
    btn.textContent = b.label;
    btn.onclick = () => { const keep = b.action ? b.action() : undefined; if (keep !== false) closeModal(); };
    foot.appendChild(btn);
  });
  $('modal-overlay').hidden = false;
  const first = $('modal-body').querySelector('input,select,textarea,button');
  if (first) first.focus();
}
function closeModal() { $('modal-overlay').hidden = true; $('modal-body').innerHTML = ''; }

// ======================================================
// Верхняя панель и вкладки
// ======================================================
function renderTopbar() {
  const cls = clsObj();
  $('char-summary').textContent = `${state.name || 'Без имени'} · ${cls.name || '—'} · уровень ${state.level}`;
}

function ensureSheet() {
  const defaults = {
    player: '', experience: null, size: '', languages: '', speed: 25,
    temporaryHP: 0, heroPoints: 0, dying: 0, wounded: 0,
    resistances: '', immunities: '', shieldHardness: null,
    shieldMaxHP: null, shieldBrokenThreshold: null, shieldCurrentHP: null,
    biography: '', campaignNotes: ''
  };
  state.sheet = Object.assign({}, defaults, state.sheet && typeof state.sheet === 'object' ? state.sheet : {});
  if (!Array.isArray(state.sheet.languages)) state.sheet.languages = '';
  return state.sheet;
}

function sheetNumber(value, fallback) {
  if (value === '' || value == null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function renderSheet() {
  ensureSheet();
  const r = compute();
  const sh = state.sheet;
  const ancestry = ancObj().name || '—';
  const heritage = (heritageObj() || {}).name || '—';
  const bg = bgObj().name || '—';
  const cls = clsObj().name || '—';

  $('sheet-identity').innerHTML = `
    <div class="grid-2">
      <label class="field"><span>Имя персонажа</span><input type="text" id="sheet-name" value="${esc(state.name)}"></label>
      <label class="field"><span>Имя игрока</span><input type="text" id="sheet-player" value="${esc(sh.player)}"></label>
      <label class="field"><span>Уровень</span><input type="number" id="sheet-level" min="1" max="20" value="${state.level}"></label>
      <label class="field"><span>Опыт (XP)</span><input type="number" id="sheet-xp" value="${sh.experience == null ? '' : sh.experience}"></label>
      <label class="field"><span>Народ</span><input type="text" value="${esc(ancestry)}" readonly></label>
      <label class="field"><span>Происхождение</span><input type="text" value="${esc(bg)}" readonly></label>
      <label class="field"><span>Класс</span><input type="text" value="${esc(cls)}" readonly></label>
      <label class="field"><span>Родословная</span><input type="text" value="${esc(heritage)}" readonly></label>
      <label class="field"><span>Размер</span><input type="text" id="sheet-size" value="${esc(sh.size)}"></label>
      <label class="field"><span>Языки</span><input type="text" id="sheet-languages" value="${esc(Array.isArray(sh.languages) ? sh.languages.join(', ') : sh.languages)}"></label>
      <label class="field"><span>Скорость (фт)</span><input type="number" id="sheet-speed" min="0" value="${sh.speed}"></label>
    </div>`;

  if (!guardErrors(r, 'sheet-derived')) {
    $('sheet-derived').innerHTML = `
      ${STAT_IDS.map(id => `<div class="stat-box"><div class="stat-label">${esc(STAT_NAMES[id])}</div><div class="stat-value">${fmt(r.abilityMods[id])}</div><div class="stat-note">значение ${r.scores[id]}</div></div>`).join('')}
      <div class="stat-box"><div class="stat-label">Класс брони</div><div class="stat-value">${r.ac}</div><div class="stat-note">${r.armorProficient ? 'владение есть' : 'нет владения'}</div></div>
      <div class="stat-box"><div class="stat-label">Стойкость</div><div class="stat-value">${fmt(r.saves.fort)}</div></div>
      <div class="stat-box"><div class="stat-label">Реакция</div><div class="stat-value">${fmt(r.saves.ref)}</div></div>
      <div class="stat-box"><div class="stat-label">Воля</div><div class="stat-value">${fmt(r.saves.will)}</div></div>
      <div class="stat-box"><div class="stat-label">Восприятие</div><div class="stat-value">${fmt(r.perception)}</div></div>
      <div class="stat-box"><div class="stat-label">Классовая СЛ</div><div class="stat-value">${r.classDC == null ? '—' : r.classDC}</div></div>
      <div class="stat-box"><div class="stat-label">СЛ заклинаний</div><div class="stat-value">${r.spellDC == null ? '—' : r.spellDC}</div></div>`;
  }

  const maxHp = r.hp;
  const currentHp = state.hpCurrent != null ? state.hpCurrent : maxHp;
  $('sheet-health').innerHTML = `
    <div class="stat-grid">
      <div class="stat-box"><div class="stat-label">Макс. ПЗ</div><div class="stat-value">${maxHp}</div></div>
      <div class="stat-box"><div class="stat-label">Текущие ПЗ</div><div class="stat-value">${currentHp}</div></div>
      <div class="stat-box"><div class="stat-label">Временные ПЗ</div><div class="stat-value">${sh.temporaryHP}</div></div>
      <div class="stat-box"><div class="stat-label">Героизм</div><div class="stat-value">${sh.heroPoints}</div></div>
    </div>
    <div class="grid-2" style="margin-top:var(--gap);">
      <label class="field"><span>Текущие ПЗ</span><input type="number" id="sheet-hp-current" min="0" max="${maxHp}" value="${currentHp}"></label>
      <label class="field"><span>Временные ПЗ</span><input type="number" id="sheet-temp-hp" min="0" value="${sh.temporaryHP}"></label>
      <label class="field"><span>Пункты героизма</span><input type="number" id="sheet-hero" min="0" value="${sh.heroPoints}"></label>
      <label class="field"><span>При смерти</span><input type="number" id="sheet-dying" min="0" value="${sh.dying}"></label>
      <label class="field"><span>Ранение</span><input type="number" id="sheet-wounded" min="0" value="${sh.wounded}"></label>
      <label class="field"><span>Устойчивость</span><input type="text" id="sheet-resistances" value="${esc(sh.resistances)}"></label>
      <label class="field"><span>Невосприимчивость</span><input type="text" id="sheet-immunities" value="${esc(sh.immunities)}"></label>
      <label class="field"><span>Твёрдость щита</span><input type="number" id="sheet-shield-hardness" min="0" value="${sh.shieldHardness == null ? '' : sh.shieldHardness}"></label>
      <label class="field"><span>Макс. ПЗ щита</span><input type="number" id="sheet-shield-max" min="0" value="${sh.shieldMaxHP == null ? '' : sh.shieldMaxHP}"></label>
      <label class="field"><span>ПП щита</span><input type="number" id="sheet-shield-broken" min="0" value="${sh.shieldBrokenThreshold == null ? '' : sh.shieldBrokenThreshold}"></label>
      <label class="field"><span>Текущие ПЗ щита</span><input type="number" id="sheet-shield-current" min="0" value="${sh.shieldCurrentHP == null ? '' : sh.shieldCurrentHP}"></label>
    </div>`;

  $('sheet-skills').innerHTML = r.skills.map(s =>
    `<div class="card"><span class="card-title">${esc(s.name)}</span><span class="hint">${esc(STAT_NAMES[s.attr])} · ранг ${rankLabel(s.prof)}</span><div class="stat-value">${fmt(s.total)}</div></div>`
  ).join('');

  const selectionRows = [
    ['Ключевая характеристика', r.keyStat ? STAT_NAMES[r.keyStat] : '—'],
    ['Повышение народа', state.altAncestry ? 'Альтернативные повышения' :
      Object.keys(state.ancestryFree).filter(k => state.ancestryFree[k]).map(k => STAT_NAMES[k]).join(', ') || 'Не выбрано'],
    ['Повышение фона', state.bgBoostChoice ? STAT_NAMES[state.bgBoostChoice] : 'Не выбрано',
      state.bgFree ? `Свободное повышение: ${STAT_NAMES[state.bgFree]}` : 'Свободное повышение не выбрано'],
    ['Свободные повышения', Object.keys(state.freeBoosts).filter(k => state.freeBoosts[k]).map(k => STAT_NAMES[k]).join(', ') || 'Не выбраны'],
    ['Добровольные понижения', Object.keys(state.voluntaryFlaws || {}).filter(k => state.voluntaryFlaws[k]).map(k => STAT_NAMES[k]).join(', ') || 'Нет'],
    ['Родословная', heritageObj() ? heritageObj().name : '—',
      state.versatileHeritage ? 'Универсальная родословная включена' : 'Универсальная родословная выключена'],
    ['Навыки на обученность', r.autoTrained.map(id => (SKILLS.find(s => s.id === id) || {}).name || id).concat(
      state.trainedSkills.filter(id => !r.autoTrained.includes(id)).map(id => (SKILLS.find(s => s.id === id) || {}).name || id)
    ).join(', ') || 'Не выбраны']
  ];

  activeChoices(state.cls, state.choices).forEach(ch => {
    const opt = ch.options.find(o => o.id === state.choices[ch.id]) || ch.options[0];
    if (opt) selectionRows.push([ch.label, opt.name, opt.desc || '']);
  });

  $('sheet-selections').innerHTML = selectionRows.map(row =>
    `<div class="card"><div class="card-title">${esc(row[0])}</div><div>${esc(row[1])}</div>${row[2] ? `<div class="hint">${esc(row[2])}</div>` : ''}</div>`
  ).join('');

  const weaponCards = state.weapons.length
    ? state.weapons.map(w => {
      let stats = '';
      if (w.wid) {
        const atk = computeAttack(state.cls, w.wid, r.scores, r.mods, state.level);
        stats = atk ? `Атака ${fmt(atk.bonus)} · урон ${esc(atk.damage)} · ранг ${rankLabel(atk.prof)}${atk.thrown ? ` · метание ${fmt(atk.thrown.bonus)} (${esc(atk.thrown.damage)})` : ''}` : 'Нет расчётных данных';
      } else {
        stats = `Атака ${w.attackBonus || '—'} · урон ${w.damage || '—'}`;
      }
      return `<div class="card"><div class="card-title">${esc(w.name)}${w.active ? ' · активно' : ''}</div><div class="hint">${stats}</div>${w.notes ? `<div class="hint">${esc(w.notes)}</div>` : ''}</div>`;
    }).join('')
    : '<div class="hint">Удары не добавлены.</div>';

  const featCards = state.feats.map(id => FEATS.find(f => f.id === id)).filter(Boolean).map(f =>
    `<div class="card"><div class="card-title">${esc(f.name)}</div><div class="hint">${esc(FEAT_TYPE_LABELS[featType(f, state.cls)] || 'Черта')} · ур. ${esc(f.level || '—')}</div><div class="hint">${esc(f.desc || '')}</div></div>`
  ).join('');

  const spellCards = state.spells.map(id => SPELLS.find(s => s.id === id)).filter(Boolean).map(s =>
    `<div class="card"><div class="card-title">${esc(s.name)}</div><div class="hint">${esc(s.type === 'focus' ? 'Фокус' : 'Заклинание')} · круг ${esc(s.level)}${s.trad ? ' · ' + esc(TRAD_NAMES[s.trad] || s.trad) : ''}</div><div class="hint">${esc(s.desc || '')}</div></div>`
  ).join('');

  $('sheet-actions').innerHTML = `
    <div class="card-title">Удары</div>${weaponCards}
    <div class="card-title" style="margin-top:var(--gap);">Черты</div>${featCards || '<div class="hint">Черты не выбраны.</div>'}
    <div class="card-title" style="margin-top:var(--gap);">Заклинания и фокусы</div>${spellCards || '<div class="hint">Заклинания и фокусы не выбраны.</div>'}`;

  const armorName = state.armor !== 'none' ? ((ARMORS[state.armor] || {}).name || state.armor) : 'Без брони';
  const shieldName = state.shield !== 'none' ? ((SHIELDS[state.shield] || {}).name || state.shield) : 'Без щита';
  const gearCards = state.gear.map(g =>
    `<div class="card"><div class="card-title">${esc(g.name)} ×${esc(g.qty)}</div><div class="hint">Вес ${esc(g.bulk)} · ${esc(g.kind)}${g.notes ? ' · ' + esc(g.notes) : ''}</div></div>`
  ).join('');
  const statusCards = [
    ...state.conditions.map(c => `Состояние: ${c.name}`),
    ...state.buffs.map(b => `Бафф: ${b.name}${b.effect ? ' — ' + b.effect : ''}`)
  ];

  $('sheet-gear').innerHTML = `
    <div class="stat-grid">
      <div class="stat-box"><div class="stat-label">Броня</div><div class="stat-value">${esc(armorName)}</div></div>
      <div class="stat-box"><div class="stat-label">Щит</div><div class="stat-value">${esc(shieldName)}</div><div class="stat-note">${state.raiseShield ? 'поднят' : 'не поднят'}</div></div>
      <div class="stat-box"><div class="stat-label">Валюта</div><div class="stat-value">${(state.currency.pp || 0)}ПМ / ${(state.currency.gp || 0)}ЗМ</div><div class="stat-note">${(state.currency.sp || 0)}СМ / ${(state.currency.cp || 0)}ММ</div></div>
      <div class="stat-box"><div class="stat-label">Нагрузка</div><div class="stat-value">${gearBulk()} / ${r.bulk.limit}</div><div class="stat-note">максимум ${r.bulk.max}</div></div>
    </div>
    <div class="card-title" style="margin-top:var(--gap);">Снаряжение</div>${gearCards || '<div class="hint">Снаряжение не добавлено.</div>'}
    <div class="card-title" style="margin-top:var(--gap);">Состояния и баффы</div>${statusCards.length ? statusCards.map(v => `<div class="hint">${esc(v)}</div>`).join('') : '<div class="hint">Нет состояний и баффов.</div>'}`;

  $('sheet-biography').innerHTML = `
    <div class="grid-2">
      <label class="field field-wide"><span>Внешность и личность</span><textarea id="sheet-biography">${esc(sh.biography)}</textarea></label>
      <label class="field field-wide"><span>Заметки кампании</span><textarea id="sheet-campaign">${esc(sh.campaignNotes)}</textarea></label>
    </div>`;

  const textBindings = {
    'sheet-name': v => { state.name = v; },
    'sheet-player': v => { sh.player = v; },
    'sheet-size': v => { sh.size = v; },
    'sheet-languages': v => { sh.languages = v; },
    'sheet-resistances': v => { sh.resistances = v; },
    'sheet-immunities': v => { sh.immunities = v; },
    'sheet-biography': v => { sh.biography = v; },
    'sheet-campaign': v => { sh.campaignNotes = v; }
  };
  Object.entries(textBindings).forEach(([id, set]) => {
    const el = $(id);
    if (el) el.onchange = () => { set(el.value); refresh(); };
  });

  const numberBindings = {
    'sheet-level': v => {
      const next = clampLevel(Number(v) || 1);
      state.level = clampLevel(Math.min(next, characterLevelLimit(state.cls)));
      if (next > state.level) showToast(`Для класса «${clsObj().name || 'этот класс'}» максимальный уровень: ${state.level}.`, true);
    },
    'sheet-xp': v => { sh.experience = sheetNumber(v, null); },
    'sheet-speed': v => { sh.speed = sheetNumber(v, r.speed); },
    'sheet-hp-current': v => { const n = sheetNumber(v, currentHp); state.hpCurrent = n >= maxHp ? null : Math.max(0, n); },
    'sheet-temp-hp': v => { sh.temporaryHP = Math.max(0, sheetNumber(v, 0)); },
    'sheet-hero': v => { sh.heroPoints = Math.max(0, sheetNumber(v, 0)); },
    'sheet-dying': v => { sh.dying = Math.max(0, sheetNumber(v, 0)); },
    'sheet-wounded': v => { sh.wounded = Math.max(0, sheetNumber(v, 0)); },
    'sheet-shield-hardness': v => { sh.shieldHardness = sheetNumber(v, null); },
    'sheet-shield-max': v => { sh.shieldMaxHP = sheetNumber(v, null); },
    'sheet-shield-broken': v => { sh.shieldBrokenThreshold = sheetNumber(v, null); },
    'sheet-shield-current': v => { sh.shieldCurrentHP = sheetNumber(v, null); }
  };
  Object.entries(numberBindings).forEach(([id, set]) => {
    const el = $(id);
    if (el) el.onchange = () => { set(el.value); refresh(); };
  });

  if ($('sheet-pdf')) $('sheet-pdf').onclick = exportSheet;
  if ($('sheet-print')) $('sheet-print').onclick = printSheet;
}

function setTab(tab) {
  document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.tab === tab)));
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('is-active', v.dataset.tab === tab));
  try { localStorage.setItem(STORE.view, tab); } catch (e) { /* ignore */ }
  renderAll();
}

// ======================================================
// Раздел Build
// ======================================================
function initSelects() {
  const fill = (id, entries) => {
    const sel = $(id); sel.innerHTML = '';
    entries.forEach(([value, text]) => {
      const opt = document.createElement('option');
      opt.value = value; opt.textContent = text;
      sel.appendChild(opt);
    });
  };
  fill('build-cls', Object.keys(CLASSES).map(k => [k, `${CLASSES[k].name} (${CLASSES[k].hp} ПЗ)`]));
  fill('build-anc', Object.keys(ANCESTRIES).map(k => [k, `${ANCESTRIES[k].name} (${ANCESTRIES[k].hp} ПЗ)`]));
  fill('build-bg', Object.keys(BACKGROUNDS).map(k => [k, BACKGROUNDS[k].name]));
}

function syncBuildControls() {
  const set = (id, val) => { const el = $(id); if (el && document.activeElement !== el) el.value = val; };
  set('build-name', state.name);
  set('build-level', state.level);
  set('build-cls', state.cls);
  set('build-anc', state.anc);
  set('build-bg', state.bg);
  syncAncestryOptions();
}

// Опции народа (альтернативные повышения / универсальная родословная) зависят
// от выбранного народа. Неактуальные опции скрываются, а их состояние
// сбрасывается, чтобы при смене народа не оставалось «висящих» бонусов
// (refresh() затем пересчитывает computeCharacter).
function syncAncestryOptions() {
  const avail = ancestryOptionAvailability(state.anc);
  if (!avail.altBoosts) state.altAncestry = false;
  if (!avail.versatileHeritage) state.versatileHeritage = false;

  const altRow = $('alt-ancestry-row');
  const versRow = $('versatile-heritage-row');
  if (altRow) altRow.style.display = avail.altBoosts ? '' : 'none';
  if (versRow) versRow.style.display = avail.versatileHeritage ? '' : 'none';

  const altBox = $('alt-ancestry');
  const versBox = $('versatile-heritage');
  if (altBox) altBox.checked = state.altAncestry;
  if (versBox) versBox.checked = state.versatileHeritage;
}

function renderKeyAbility() {
  const wrap = $('class-key-ability');
  const options = BOOST_RULES.classBoost[state.cls] || [];
  const mods = getChoiceModifiers(state.cls, state.choices);
  if (options.length < 2 || mods.keyStat) { wrap.style.display = 'none'; wrap.innerHTML = ''; return; }
  if (!options.includes(state.classKeyAbility)) state.classKeyAbility = options[0];
  wrap.style.display = 'block';
  wrap.innerHTML = `<div class="choice-label">Ключевая характеристика класса</div>
    <div class="radio-row">${options.map(stat => `
      <label class="radio-inline"><input type="radio" name="class-key" value="${stat}" ${state.classKeyAbility === stat ? 'checked' : ''}> ${esc(STAT_NAMES[stat])}</label>`).join('')}
    </div>`;
  wrap.querySelectorAll('input[name="class-key"]').forEach(r => { r.onchange = () => { state.classKeyAbility = r.value; refresh(); }; });
}

function renderBgBoostChoice() {
  const wrap = $('bg-boost-choice');
  const pair = BOOST_RULES.backgroundBoosts[state.bg] || [];
  if (!pair.length) { wrap.innerHTML = ''; return; }
  if (!pair.includes(state.bgBoostChoice)) state.bgBoostChoice = pair[0];
  wrap.innerHTML = `<div class="choice-label">Повышение от происхождения (одно из двух)</div>
    <div class="radio-row">${pair.map(stat => `
      <label class="radio-inline"><input type="radio" name="bg-boost" value="${stat}" ${state.bgBoostChoice === stat ? 'checked' : ''}> ${esc(STAT_NAMES[stat])}</label>`).join('')}
    </div>`;
  wrap.querySelectorAll('input[name="bg-boost"]').forEach(r => {
    r.onchange = () => { state.bgBoostChoice = r.value; if (state.bgFree === r.value) state.bgFree = null; refresh(); };
  });
}

// Родословные: собственные для народа + универсальные (доступны всем).
function heritageList() {
  const own = (typeof HERITAGES !== 'undefined' && HERITAGES[state.anc]) ? HERITAGES[state.anc] : [];
  const universal = (typeof UNIVERSAL_HERITAGES !== 'undefined') ? UNIVERSAL_HERITAGES : [];
  return [...own, ...universal];
}

function heritageObj() {
  return heritageList().find(h => h.id === state.heritage) || null;
}

function renderHeritage() {
  const sel = $('build-heritage');
  if (!sel) return;
  const list = heritageList();
  // При смене народа выбранная родословная может стать недоступной — сбрасываем.
  if (!list.some(h => h.id === state.heritage)) {
    state.heritage = list.length ? list[0].id : null;
  }
  sel.innerHTML = list.map(h =>
    `<option value="${h.id}" ${state.heritage === h.id ? 'selected' : ''}>${esc(h.name)}</option>`).join('');
  const cur = heritageObj();
  const desc = $('heritage-desc');
  if (desc) desc.textContent = cur ? cur.desc : '';
}

// Описание выбранного народа (поле description в data/ancestries.js).
// Выводится как есть, переводы строк сохраняются (white-space:pre-line).
function renderAncestryDesc() {
  const el = $('ancestry-desc');
  if (!el) return;
  el.textContent = ancObj().description || '';
}

function renderAbilityCards() {
  const preview = computeScores({ ...buildInput(), classBoostStat: resolveClassBoostStat(state.cls, state.choices, state.classKeyAbility) });
  const { scores, sources, ancestryFreeCount, ancestryFixed } = preview;
  ancestryFixed.forEach(s => { delete state.ancestryFree[s]; });

  const ancUsed = Object.values(state.ancestryFree).filter(Boolean).length;
  const freeUsed = Object.values(state.freeBoosts).filter(Boolean).length;
  const stepHint = ancestryFixed.length
    ? `<div class="hint">Свободное повышение народа нельзя применить к: ${ancestryFixed.map(s => esc(STAT_NAMES[s])).join(', ')} (правило одного шага).</div>` : '';
  $('boost-info').innerHTML =
    `Свободные повышения: народа <b>${ancUsed}/${ancestryFreeCount}</b> · фона <b>${state.bgFree ? 1 : 0}/1</b> · общих <b>${freeUsed}/${BOOST_RULES.freeBoostCount}</b>${stepHint}`;

  const wrap = $('ability-scores'); wrap.innerHTML = '';
  const sourceNames = { class: 'класс', ancestry: 'народ', background: 'фон', free: 'свободный', flaw: 'понижение', ancestryFlaw: 'изъян народа' };

  STAT_IDS.forEach(id => {
    const mod = scoreToMod(scores[id]);
    const tags = (sources[id] || []).map(src => `<span class="source-tag ${src}">${esc(sourceNames[src] || src)}</span>`).join('');
    const card = document.createElement('div');
    card.className = 'ability-card';
    card.innerHTML = `<div class="header"><span>${esc(STAT_NAMES[id])}</span><span class="score">${fmt(mod)}</span></div>
      <div class="card-meta" style="font-size:.75rem;">значение ${scores[id]}</div>
      <div class="ability-sources">${tags || '<span class="source-tag">—</span>'}</div>`;

    const pools = [
      { label: 'Народ', active: !!state.ancestryFree[id], plusDisabled: ancestryFreeCount === 0 || ancestryFixed.includes(id) || (!state.ancestryFree[id] && ancUsed >= ancestryFreeCount), toggle: (on) => { if (on) state.ancestryFree[id] = true; else delete state.ancestryFree[id]; } },
      { label: 'Фон', active: state.bgFree === id, plusDisabled: id === state.bgBoostChoice || (state.bgFree !== null && state.bgFree !== id), toggle: (on) => { state.bgFree = on ? id : null; } },
      { label: 'Свободные', active: !!state.freeBoosts[id], plusDisabled: !state.freeBoosts[id] && freeUsed >= BOOST_RULES.freeBoostCount, toggle: (on) => { if (on) state.freeBoosts[id] = true; else delete state.freeBoosts[id]; } },
      { label: 'Понижение', active: !!state.voluntaryFlaws[id], plusDisabled: !!state.voluntaryFlaws[id], toggle: (on) => { if (on) state.voluntaryFlaws[id] = true; else delete state.voluntaryFlaws[id]; } }
    ];
    pools.forEach(pool => {
      if (pool.label === 'Народ' && ancestryFreeCount === 0) return;
      const row = document.createElement('div');
      row.className = 'pool-row';
      row.innerHTML = `<span>${pool.label}${pool.active ? ' ✓' : ''}</span>
        <span class="pool-btns"><button type="button" class="pool-btn plus" ${pool.active || pool.plusDisabled ? 'disabled' : ''}>+</button>
        <button type="button" class="pool-btn minus" ${pool.active ? '' : 'disabled'}>−</button></span>`;
      row.querySelector('.plus').onclick = () => { pool.toggle(true); refresh(); };
      row.querySelector('.minus').onclick = () => { pool.toggle(false); refresh(); };
      card.appendChild(row);
    });
    wrap.appendChild(card);
  });
}

function renderChoices() {
  const wrap = $('choice-list'); wrap.innerHTML = '';
  const choices = activeChoices(state.cls, state.choices);
  const activeIds = new Set(choices.map(c => c.id));
  Object.keys(state.choices).forEach(id => { if (!activeIds.has(id)) delete state.choices[id]; });
  $('choice-section').style.display = choices.length ? '' : 'none';
  choices.forEach(ch => {
    if (!ch.options.some(o => o.id === state.choices[ch.id])) state.choices[ch.id] = ch.options[0].id;
    const block = document.createElement('div');
    block.className = 'choice-block';
    block.innerHTML = `<div class="choice-label">${esc(ch.label)}</div>`;
    const row = document.createElement('div');
    row.className = 'choice-cards';
    ch.options.forEach(o => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-card' + (state.choices[ch.id] === o.id ? ' selected' : '');
      btn.innerHTML = `<span class="choice-name">${esc(o.name)}</span>` + (o.desc ? `<span class="choice-desc">${esc(o.desc)}</span>` : '');
      btn.onclick = () => { state.choices[ch.id] = o.id; refresh(); };
      row.appendChild(btn);
    });
    block.appendChild(row);
    wrap.appendChild(block);
  });
}

// Активная категория черт: в панели выбора (Build) и на вкладке Feats.
let featPickTab = 'class';
let featsViewTab = 'class';

// Отрисовка категорийных под-вкладок черт.
function renderFeatTabs(containerId, activeId, onSelect) {
  const el = $(containerId);
  if (!el) return;
  el.innerHTML = '';
  FEAT_TABS.forEach(t => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sub-tab';
    btn.textContent = t.label;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(t.id === activeId));
    btn.onclick = () => onSelect(t.id);
    el.appendChild(btn);
  });
}

// Карточка выбора одной черты (панель Build).
function featPickCard(f, type, checked, disabled) {
  const label = document.createElement('label');
  label.className = 'feat-pick' + (checked ? ' selected' : '') + (disabled ? ' disabled' : '');
  label.innerHTML = `<input type="checkbox" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}>
    <span class="fp-main">
      <span class="fp-head">
        <span class="fp-title">${esc(f.name)}</span>
        <span class="rank-badge">ур. ${f.level || '—'}</span>
      </span>
      <span class="fp-meta">${esc(FEAT_TYPE_LABELS[type])} · ${esc(f.source || '—')}${f.prereq ? ' · требует: ' + esc(f.prereq) : ''}</span>
      <span class="fp-desc">${esc(f.desc || '')}</span>
      ${disabled
        ? '<span class="fp-note">Свободных слотов этой категории нет.</span>'
        : (f.effects ? '' : '<span class="fp-note">Эффект не рассчитывается автоматически и учитывается как запись.</span>')}
    </span>`;
  label.querySelector('input').onchange = (e) => {
    if (e.target.checked) state.feats.push(f.id);
    else state.feats = state.feats.filter(id => id !== f.id);
    refresh();
  };
  return label;
}

// Специальные особенности персонажа (не относящиеся к четырём категориям черт).
function specialFeaturesHtml() {
  const rows = [];
  rows.push(['Наследие', (ancObj().name || '—') + (heritageObj() ? ' · ' + heritageObj().name : '') + (state.versatileHeritage ? ' · универсальная родословная' : '')]);
  rows.push(['Происхождение', (bgObj().name || '—') + (bgObj().lore ? ` (${bgObj().lore})` : '')]);
  state.conditions.forEach(c => rows.push(['Состояние', c.name]));
  state.buffs.forEach(b => rows.push(['Бафф', b.name + (b.effect ? ' — ' + b.effect : '')]));

  let html = rows.map(([k, v]) => `<div class="feat-card"><div class="feat-head">
      <span class="feat-title"><span class="feat-icon">${CAT_ICON.special}</span> ${esc(k)}</span>
      <span class="feat-level feat-meta">${esc(v)}</span>
    </div></div>`).join('');

  const clsNotes = clsObj().notes || [];
  if (clsNotes.length) {
    html += '<div class="feat-group-title">Особенности класса</div>' + clsNotes.map(n =>
      `<div class="feat-card"><div class="feat-head">
        <span class="feat-title"><span class="feat-icon">${CAT_ICON.special}</span> Особенность класса</span>
      </div><div class="feat-desc">${esc(n)}</div></div>`).join('');
  }
  if (!html) {
    html = '<div class="empty-state"><div class="es-title">Особенностей нет</div><div>Народ, происхождение и класс не добавили особых записей.</div></div>';
  }
  return html;
}

function renderFeatPicker() {
  const list = $('feat-list'); list.innerHTML = '';
  const effects = featEffects([...state.feats], state.level);
  const mods = getChoiceModifiers(state.cls, state.choices);
  const limits = featSlotLimits(state.cls, effects, state.versatileHeritage, mods.extraFeat);
  const available = availableFeats(state.cls, state.anc, state.level);
  const availIds = new Set(available.map(f => f.id));
  state.feats = state.feats.filter(id => availIds.has(id));

  const counts = { class: 0, skill: 0, ancestry: 0, general: 0 };
  available.forEach(f => { if (state.feats.includes(f.id)) counts[featType(f, state.cls)]++; });

  $('feat-slots').innerHTML = Object.entries(limits).map(([t, max]) => `${FEAT_TYPE_LABELS[t]}: <b>${counts[t]}/${max}</b>`).join(' · ');

  renderFeatTabs('feat-tabs', featPickTab, (id) => { featPickTab = id; renderFeatPicker(); });

  if (featPickTab === 'special') { list.innerHTML = specialFeaturesHtml(); return; }

  const cat = featPickTab;
  const catFeats = available.filter(f => featType(f, state.cls) === cat);
  const selected = catFeats.filter(f => state.feats.includes(f.id));
  const slotsFull = counts[cat] >= limits[cat];
  const availList = catFeats.filter(f => state.feats.includes(f.id) || !slotsFull);
  const unavailList = catFeats.filter(f => !state.feats.includes(f.id) && slotsFull);

  list.insertAdjacentHTML('beforeend',
    `<div class="feat-counter hint">Доступно: <b>${availList.length}</b> · Выбрано: <b>${selected.length}</b> из ${limits[cat]}</div>`);

  if (!catFeats.length) {
    list.insertAdjacentHTML('beforeend',
      `<div class="empty-state"><div class="es-title">Черты не найдены</div><div>В категории «${esc(FEAT_TAB_LABELS[cat])}» нет доступных черт для этого класса, народа и уровня.</div></div>`);
    return;
  }

  const addGroup = (title, feats, disabled) => {
    if (!feats.length) return;
    const h = document.createElement('div');
    h.className = 'feat-group-title';
    h.textContent = title;
    list.appendChild(h);
    feats.forEach(f => list.appendChild(featPickCard(f, cat, state.feats.includes(f.id), disabled)));
  };
  addGroup('Доступные', availList, false);
  addGroup('Недоступные', unavailList, true);
}

function renderSpellPicker() {
  const list = $('spell-list'); list.innerHTML = '';
  const focusMax = focusPool();
  const available = SPELLS.filter(s => s.class === state.cls && s.level <= state.level);
  const availIds = new Set(available.map(s => s.id));
  state.spells = state.spells.filter(id => availIds.has(id));

  const selectedFocus = state.spells.filter(id => { const s = SPELLS.find(x => x.id === id); return s && s.type === 'focus' && !s.free; }).length;
  $('spell-slots').innerHTML = available.length ? `Фокусы: <b>${selectedFocus}/${focusMax}</b> ФП` : 'У этого класса нет заклинаний/фокусов в базе.';

  const typeLabels = { focus: 'фокус', spell: 'заклинание' };
  available.forEach(s => {
    const checked = state.spells.includes(s.id);
    const disabled = !checked && s.type === 'focus' && !s.free && selectedFocus >= focusMax;
    const label = document.createElement('label');
    label.className = 'list-item';
    label.innerHTML = `<input type="checkbox" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''} style="width:auto;">
      <span class="li-main"><span class="li-title">${esc(s.name)}</span>
      <span class="li-sub">${esc(typeLabels[s.type] || 'эффект')}${s.trad ? ' · ' + esc(TRAD_NAMES[s.trad] || s.trad) : ''}${s.free ? ' · не тратит ФП' : ''}</span>
      <div class="hint">${esc(s.desc || '')}</div></span>`;
    label.querySelector('input').onchange = (e) => {
      if (e.target.checked) state.spells.push(s.id);
      else state.spells = state.spells.filter(id => id !== s.id);
      refresh();
    };
    list.appendChild(label);
  });
}

function renderSkillPicker() {
  const list = $('skill-list'); list.innerHTML = '';
  const preview = computeScores({ ...buildInput(), classBoostStat: resolveClassBoostStat(state.cls, state.choices, state.classKeyAbility) });
  const intMod = scoreToMod(preview.scores.int);
  const effects = featEffects([...state.feats], state.level);
  let info = skillTrainingInfo(state.cls, state.bg, state.choices, effects, [...state.trainedSkills], intMod);
  [...state.trainedSkills].forEach(s => { if (info.auto.has(s) && !info.choiceFrom.includes(s)) state.trainedSkills = state.trainedSkills.filter(x => x !== s); });
  info = skillTrainingInfo(state.cls, state.bg, state.choices, effects, [...state.trainedSkills], intMod);

  const rules = info.rules, choiceFrom = info.choiceFrom;
  const choicePicked = info.choicePicks.length, extraPicked = info.otherPicks.length, quota = info.quota;
  const dupText = info.duplicates ? ` + ${info.duplicates} за повторную обученность` : '';
  const parts = [`На выбор: <b>${extraPicked}/${quota}</b> (${rules.additional} + мод. Интеллекта${dupText})`];
  if (rules.choice) {
    const names = choiceFrom.map(s => (SKILLS.find(x => x.id === s) || {}).name || s).join(' или ');
    parts.push(`Обязательно: ${esc(names)} <b>${choicePicked}/${rules.choice.count}</b>`);
  }
  $('skill-info').innerHTML = parts.join(' · ');

  SKILLS.forEach(skill => {
    const isAuto = info.auto.has(skill.id);
    const isChoice = choiceFrom.includes(skill.id);
    const picked = state.trainedSkills.includes(skill.id);
    const checked = isChoice ? picked : (isAuto || picked);
    const disabled = isChoice ? (!picked && choicePicked >= rules.choice.count) : (isAuto || (!picked && extraPicked >= quota));
    const hint = isChoice ? (isAuto ? 'выбор класса (уже обучен — даст +1 навык)' : 'выбор класса') : (isAuto ? 'обучен автоматически' : '');
    const label = document.createElement('label');
    label.className = 'list-item';
    label.innerHTML = `<input type="checkbox" ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''} style="width:auto;">
      <span class="li-main"><span class="li-title">${esc(skill.name)}</span> ${hint ? `<span class="li-sub">${esc(hint)}</span>` : ''}
      <span class="li-sub">${esc(STAT_NAMES[skill.attr])}</span></span>`;
    label.querySelector('input').onchange = (e) => {
      if (e.target.checked) state.trainedSkills.push(skill.id);
      else state.trainedSkills = state.trainedSkills.filter(x => x !== skill.id);
      refresh();
    };
    list.appendChild(label);
  });
}

function focusPool() {
  const mods = getChoiceModifiers(state.cls, state.choices);
  const effects = featEffects([...state.feats], state.level);
  const cls = clsObj();
  return Math.min((mods.focusStart != null ? mods.focusStart : (cls.focusStart || 0)) + (mods.focusBonus || 0) + effects.focus, 3);
}

// ======================================================
// Заглушки для зависимых от расчёта блоков
// ======================================================
// Показывает сообщение в блоке, если не заполнены обязательные выборы.
// Возвращает true, если блок нужно пропустить (есть ошибки), иначе false.
function guardErrors(r, containerId) {
  const el = $(containerId);
  if (!el) return false;
  if (r && r.errors && r.errors.length) {
    el.innerHTML = `<div class="hint">Выберите обязательные опции: ${esc(r.errors.join('; '))}</div>`;
    return true;
  }
  return false;
}

// ======================================================
// Раздел About
// ======================================================
function renderAbout() {
  const r = compute();
  const rows = [
    ['Имя', state.name || '—'],
    ['Класс', clsObj().name || '—'],
    ['Уровень', state.level],
    ['Народ', ancObj().name || '—'],
    ['Родословная', (heritageObj() || {}).name || '—'],
    ['Происхождение', (bgObj().name || '—') + (bgObj().lore ? ` (${bgObj().lore})` : '')],
    ['Ключевая характеристика', STAT_NAMES[r.keyStat] || '—']
  ];
  $('about-summary').innerHTML = `<div class="kv-grid">${rows.map(([k, v]) =>
    `<div class="kv"><span class="kv-key">${esc(k)}</span><span class="kv-val">${esc(v)}</span></div>`).join('')}</div>`;

  if (!guardErrors(r, 'about-stats')) {
    $('about-stats').innerHTML = STAT_IDS.map(id =>
      `<div class="stat-box"><div class="stat-label">${esc(STAT_NAMES[id])}</div><div class="stat-value">${fmt(r.abilityMods[id])}</div><div class="stat-note">базовое значение ${r.scores[id]}</div></div>`).join('');
  }

  const notes = $('about-notes');
  if (document.activeElement !== notes) notes.value = state.notes || '';
}

// ======================================================
// Раздел Defense
// ======================================================
function renderDefense() {
  const r = compute();
  const maxHp = r.hp;
  // Во время создания персонажа урон невозможен: пока текущее HP не задано
  // вручную (null), оно равно максимуму и следует за пересчётом выборов
  // (класс, уровень, черты, Телосложение). Заданное вручную HP сохраняется,
  // но не может превышать новый максимум.
  if (state.hpCurrent != null && state.hpCurrent > maxHp) state.hpCurrent = maxHp;
  const hpCur = state.hpCurrent != null ? state.hpCurrent : maxHp;

  if (!guardErrors(r, 'defense-stats')) {
    $('defense-stats').innerHTML = `
      <div class="stat-box"><div class="stat-label">Класс брони (AC)</div><div class="stat-value">${r.ac}</div><div class="stat-note">${r.armorProficient ? 'владение есть' : 'нет владения'}</div></div>
      <div class="stat-box"><div class="stat-label">Здоровье (HP)</div><div class="stat-value"><span id="hp-cur-display">${hpCur}</span> / ${maxHp}</div>
        <div class="stat-note">текущее / максимум</div>
        <div class="card-actions"><button class="btn btn-sm" id="hp-edit">Изменить текущее HP</button></div></div>
      <div class="stat-box"><div class="stat-label">Скорость</div><div class="stat-value">${r.speed}</div><div class="stat-note">фт</div></div>
      <div class="stat-box"><div class="stat-label">Внимание</div><div class="stat-value">${fmt(r.perception)}</div><div class="stat-note">ранг ${rankLabel(rankOf('perception', 2))}</div></div>`;
    const hpEdit = $('hp-edit');
    if (hpEdit) hpEdit.onclick = editHp;
  }

  const saveRow = (label, val, rank, attr) =>
    `<div class="save-row">
      <span class="sv-name">${esc(label)}</span>
      <span class="sv-attr">${esc(attr)}</span>
      ${rankBadge(rank)}
      <span class="hint">владение +${rank}</span>
      <span class="sv-total">${fmt(val)}</span>
    </div>`;
  if (!guardErrors(r, 'defense-saves')) {
    $('defense-saves').innerHTML =
      saveRow('Стойкость (Fortitude)', r.saves.fort, rankOf('fort', 2), STAT_NAMES.con) +
      saveRow('Реакция (Reflex)', r.saves.ref, rankOf('ref', 2), STAT_NAMES.dex) +
      saveRow('Воля (Will)', r.saves.will, rankOf('will', 2), STAT_NAMES.wis);
  }

  $('conditions-list').innerHTML = `<div class="card">
    <div class="card-title">Состояния</div>
    ${state.conditions.length
      ? `<div>${state.conditions.map(c => `<span class="chip">${esc(c.name)}<button class="chip-edit" data-cond-edit="${esc(c.id)}" title="Изменить" aria-label="Изменить состояние">✎</button><button class="chip-x" data-cond="${esc(c.id)}" title="Удалить" aria-label="Удалить состояние">×</button></span>`).join('')}</div>`
      : '<div class="hint">Состояний нет.</div>'}</div>`;
  $('buffs-list').innerHTML = `<div class="card">
    <div class="card-title">Пользовательские баффы</div>
    ${state.buffs.length
      ? `<div>${state.buffs.map(b => `<span class="chip">${esc(b.name)}${b.effect ? ' · ' + esc(b.effect) : ''}<button class="chip-edit" data-buff-edit="${esc(b.id)}" title="Изменить" aria-label="Изменить бафф">✎</button><button class="chip-x" data-buff="${esc(b.id)}" title="Удалить" aria-label="Удалить бафф">×</button></span>`).join('')}</div>`
      : '<div class="hint">Пользовательских баффов нет.</div>'}</div>`;
  document.querySelectorAll('[data-cond]').forEach(b => { b.onclick = () => confirmDelete('Удалить состояние?', () => { state.conditions = state.conditions.filter(c => c.id !== b.dataset.cond); refresh(); }); });
  document.querySelectorAll('[data-cond-edit]').forEach(b => { b.onclick = () => editCondition(b.dataset.condEdit); });
  document.querySelectorAll('[data-buff]').forEach(b => { b.onclick = () => confirmDelete('Удалить бафф?', () => { state.buffs = state.buffs.filter(x => x.id !== b.dataset.buff); refresh(); }); });
  document.querySelectorAll('[data-buff-edit]').forEach(b => { b.onclick = () => editBuff(b.dataset.buffEdit); });

  renderArmorBlock(r);
  renderShieldBlock(r);
}

function editHp() {
  const maxHp = compute().hp;
  const cur = state.hpCurrent != null ? state.hpCurrent : maxHp;
  openModal({
    title: 'Изменить здоровье',
    body: `<label class="field"><span>Текущее HP (макс. ${maxHp})</span><input type="number" id="hp-input" value="${cur}"></label>`,
    buttons: [
      { label: 'Отмена', cls: '' },
      { label: 'Сохранить', cls: 'btn-primary', action: () => {
        const val = Math.max(0, num($('hp-input').value, cur));
        // Полное здоровье — снова следуем за максимумом; меньше максимума — фиксируем урон.
        state.hpCurrent = val >= maxHp ? null : val;
        saveStore(); refresh();
      } }
    ]
  });
}

function renderArmorBlock(r) {
  const armor = ARMORS[state.armor] || ARMORS.none;
  const allowed = (getChoiceModifiers(state.cls, state.choices).armorProfs) || clsObj().armorProfs || ['none'];
  const options = Object.keys(ARMORS).filter(k => k === 'none' || allowed.includes(k))
    .map(k => `<option value="${k}" ${state.armor === k ? 'selected' : ''}>${esc(ARMORS[k].name)} (бонус +${ARMORS[k].bonus})</option>`).join('');
  const runes = state.armorRunes || [];
  $('defense-armor').innerHTML = `
    <label class="field"><span>Предмет брони</span><select id="def-armor">${options}</select></label>
    <div class="stat-grid">
      <div class="stat-box"><div class="stat-label">Бонус</div><div class="stat-value">+${armor.bonus}</div></div>
      <div class="stat-box"><div class="stat-label">Предел Ловкости</div><div class="stat-value">${armor.dexCap >= 99 ? '—' : armor.dexCap}</div></div>
      <div class="stat-box"><div class="stat-label">Штраф Скорости</div><div class="stat-value">${armor.speedPenalty || 0}</div></div>
      <div class="stat-box"><div class="stat-label">Треб. Силы</div><div class="stat-value">${armor.strength || 0}</div></div>
    </div>
    <div class="card-title" style="margin-top:var(--gap);">Руны</div>
    <div>${runes.length ? runes.map(rn => `<span class="chip">${esc(rn.name)}<button class="chip-x" data-armor-rune="${esc(rn.id)}">×</button></span>`).join('') : '<span class="hint">Рун нет.</span>'}</div>
    <div class="card-actions">
      <button class="btn btn-sm" id="add-armor-rune">Управление рунами</button>
      <button class="btn btn-sm btn-danger" id="remove-armor" ${state.armor === 'none' ? 'disabled' : ''}>Снять и в хранилище</button>
    </div>`;
  $('def-armor').onchange = (e) => { state.armor = e.target.value; state.armorRunes = []; refresh(); };
  $('add-armor-rune').onclick = () => manageRunes('armor');
  $('remove-armor').onclick = () => {
    if (state.armor === 'none') return;
    const name = ARMORS[state.armor].name;
    state.gear.push({ id: uid(), name: `${name} (в хранилище)`, kind: 'stored', bulk: 1, qty: 1, container: false, notes: '' });
    state.armor = 'none'; state.armorRunes = [];
    refresh(); showToast('Броня снята и перемещена в хранилище.');
  };
  document.querySelectorAll('[data-armor-rune]').forEach(b => { b.onclick = () => { state.armorRunes = state.armorRunes.filter(x => x.id !== b.dataset.armorRune); refresh(); }; });
}

function renderShieldBlock(r) {
  const shield = SHIELDS[state.shield] || SHIELDS.none;
  const options = Object.keys(SHIELDS).map(k => `<option value="${k}" ${state.shield === k ? 'selected' : ''}>${esc(SHIELDS[k].name)} (${SHIELDS[k].bonus ? '+' + SHIELDS[k].bonus : '0'})</option>`).join('');
  const runes = state.shieldRunes || [];
  $('defense-shield').innerHTML = `
    <label class="field"><span>Предмет щита</span><select id="def-shield">${options}</select></label>
    <label class="checkbox-label"><input type="checkbox" id="def-raise" ${state.raiseShield ? 'checked' : ''}> Поднять щит (+${shield.bonus || 0} КБ)</label>
    <label class=\"checkbox-label\"><input type=\"checkbox\" id=\"def-rage\" ${state.raging ? 'checked' : ''}> В ярости (+бонус инстинкта к урону)</label>
    <div class="card-title">Руны</div>
    <div>${runes.length ? runes.map(rn => `<span class="chip">${esc(rn.name)}<button class="chip-x" data-shield-rune="${esc(rn.id)}">×</button></span>`).join('') : '<span class="hint">Рун нет.</span>'}</div>
    <div class="card-actions">
      <button class="btn btn-sm" id="add-shield-rune">Управление рунами</button>
      <button class="btn btn-sm btn-danger" id="remove-shield" ${state.shield === 'none' ? 'disabled' : ''}>Снять и в хранилище</button>
    </div>`;
  $('def-shield').onchange = (e) => { state.shield = e.target.value; state.shieldRunes = []; refresh(); };
  $('def-raise').onchange = (e) => { state.raiseShield = e.target.checked; refresh(); };
  $('def-rage').onchange = (e) => { state.raging = e.target.checked; refresh(); };
  $('add-shield-rune').onclick = () => manageRunes('shield');
  $('remove-shield').onclick = () => {
    if (state.shield === 'none') return;
    const name = SHIELDS[state.shield].name;
    state.gear.push({ id: uid(), name: `${name} (в хранилище)`, kind: 'stored', bulk: 1, qty: 1, container: false, notes: '' });
    state.shield = 'none'; state.shieldRunes = [];
    refresh(); showToast('Щит снят и перемещён в хранилище.');
  };
  document.querySelectorAll('[data-shield-rune]').forEach(b => { b.onclick = () => { state.shieldRunes = state.shieldRunes.filter(x => x.id !== b.dataset.shieldRune); refresh(); }; });
}

function manageRunes(kind) {
  const key = kind === 'armor' ? 'armorRunes' : 'shieldRunes';
  const list = state[key] || (state[key] = []);
  const common = ['Руна прочности', 'Руна скольжения', 'Руна энергии', 'Руна отражения'];
  openModal({
    title: 'Руны: ' + (kind === 'armor' ? 'броня' : 'щит'),
    body: `<label class="field"><span>Название руны</span><input type="text" id="rune-name" list="rune-list" placeholder="Например: Руна прочности">
      <datalist id="rune-list">${common.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
      <div>${list.length ? list.map(rn => `<span class="chip">${esc(rn.name)}</span>`).join('') : '<span class="hint">Рун нет.</span>'}</div>`,
    buttons: [
      { label: 'Закрыть', cls: '' },
      { label: 'Добавить руну', cls: 'btn-primary', action: () => {
        const name = ($('rune-name').value || '').trim();
        if (!name) { showToast('Введите название руны.', true); return false; }
        list.push({ id: uid(), name });
        refresh(); showToast('Руна добавлена.'); return false;
      } }
    ]
  });
}

function addCondition() {
  openModal({
    title: 'Add Condition',
    body: `<label class="field"><span>Состояние</span><input type="text" id="cond-name" placeholder="Например: Испуган 1"></label>`,
    buttons: [
      { label: 'Отмена', cls: '' },
      { label: 'Добавить', cls: 'btn-primary', action: () => {
        const name = ($('cond-name').value || '').trim();
        if (!name) { showToast('Введите название состояния.', true); return false; }
        state.conditions.push({ id: uid(), name });
        refresh();
      } }
    ]
  });
}

function addBuff() {
  openModal({
    title: 'Add Custom Buff',
    body: `<label class="field"><span>Название</span><input type="text" id="buff-name" placeholder="Например: Благословение"></label>
      <label class="field"><span>Эффект (текст)</span><input type="text" id="buff-effect" placeholder="Например: +1 к атаке"></label>`,
    buttons: [
      { label: 'Отмена', cls: '' },
      { label: 'Добавить', cls: 'btn-primary', action: () => {
        const name = ($('buff-name').value || '').trim();
        if (!name) { showToast('Введите название баффа.', true); return false; }
        state.buffs.push({ id: uid(), name, effect: ($('buff-effect').value || '').trim() });
        refresh();
      } }
    ]
  });
}

function editCondition(id) {
  const c = state.conditions.find(x => x.id === id);
  if (!c) return;
  openModal({
    title: 'Изменить состояние',
    body: `<label class="field"><span>Состояние</span><input type="text" id="cond-name" value="${esc(c.name)}"></label>`,
    buttons: [
      { label: 'Отмена', cls: '' },
      { label: 'Сохранить', cls: 'btn-primary', action: () => {
        const name = ($('cond-name').value || '').trim();
        if (!name) { showToast('Введите название состояния.', true); return false; }
        c.name = name;
        refresh();
      } }
    ]
  });
}

function editBuff(id) {
  const b = state.buffs.find(x => x.id === id);
  if (!b) return;
  openModal({
    title: 'Изменить бафф',
    body: `<label class="field"><span>Название</span><input type="text" id="buff-name" value="${esc(b.name)}"></label>
      <label class="field"><span>Эффект (текст)</span><input type="text" id="buff-effect" value="${esc(b.effect || '')}"></label>`,
    buttons: [
      { label: 'Отмена', cls: '' },
      { label: 'Сохранить', cls: 'btn-primary', action: () => {
        const name = ($('buff-name').value || '').trim();
        if (!name) { showToast('Введите название баффа.', true); return false; }
        b.name = name;
        b.effect = ($('buff-effect').value || '').trim();
        refresh();
      } }
    ]
  });
}

// ======================================================
// Раздел Offense
// ======================================================
function renderOffense() {
  const r = compute();
  if (!guardErrors(r, 'offense-perception')) {
    $('offense-perception').innerHTML = `
      <div class="stat-box"><div class="stat-label">Восприятие</div><div class="stat-value">${fmt(r.perception)}</div><div class="stat-note">ранг ${rankBadge(rankOf('perception', 2))}</div></div>
      <div class="stat-box"><div class="stat-label">Мудрость</div><div class="stat-value">${fmt(r.abilityMods.wis)}</div><div class="stat-note">характеристика</div></div>
      <div class="stat-box"><div class="stat-label">Владение</div><div class="stat-value">+${rankOf('perception', 2)}</div><div class="stat-note">+ уровень ${state.level}</div></div>`;
  }

  const wrap = $('weapon-cards');
  if (!state.weapons.length) {
    wrap.innerHTML = `<div class="empty-state"><div class="es-title">Оружия нет</div><div>Добавьте первое оружие кнопкой Add Weapon.</div></div>`;
    return;
  }
  wrap.innerHTML = '';
  state.weapons.forEach(w => {
    const card = document.createElement('div');
    card.className = 'card' + (w.active ? ' active' : '');
    let stats;
    if (w.wid) {
      const atk = computeAttack(state.cls, w.wid, r.scores, r.mods, state.level);
      stats = atk ? `Атака ${fmt(atk.bonus)} · урон ${esc(atk.damage)}${atk.thrown ? ` · метание ${fmt(atk.thrown.bonus)} (${esc(atk.thrown.damage)})` : ''} · ранг ${rankBadge(atk.prof)}${atk.proficient ? '' : ' · нет владения'}`
        : 'нет данных';
    } else {
      stats = `Атака ${esc(w.attackBonus || '—')} · урон ${esc(w.damage || '—')}`;
    }
    card.innerHTML = `<div class="row-between">
        <h3 class="card-title">${w.active ? '★ ' : ''}${esc(w.name)}</h3>
        <span class="card-meta">${w.active ? '<span class="rank-badge">активно</span> · ' : ''}${w.custom ? 'своё' : 'из базы'}</span>
      </div>
      <div class="card-meta">${stats}</div>
      ${w.notes ? `<div class="hint">${esc(w.notes)}</div>` : ''}
      <div class="card-actions">
        <button class="btn btn-sm" data-wact="${w.id}" ${w.active ? 'disabled' : ''}>Сделать активным</button>
        <button class="btn btn-sm" data-wedit="${w.id}">Изменить</button>
        <button class="btn btn-sm btn-danger" data-wdel="${w.id}">Удалить</button>
      </div>`;
    wrap.appendChild(card);
  });
  wrap.querySelectorAll('[data-wact]').forEach(b => { b.onclick = () => { state.weapons.forEach(x => x.active = (x.id === b.dataset.wact)); refresh(); }; });
  wrap.querySelectorAll('[data-wedit]').forEach(b => { b.onclick = () => editWeapon(b.dataset.wedit); });
  wrap.querySelectorAll('[data-wdel]').forEach(b => {
    b.onclick = () => confirmDelete('Удалить оружие?', () => {
      state.weapons = state.weapons.filter(x => x.id !== b.dataset.wdel); refresh();
    });
  });
}

function weaponForm(w) {
  const opts = WEAPONS.map(x => `<option value="${x.id}" ${w && w.wid === x.id ? 'selected' : ''}>${esc(x.name)} (${esc(x.dmg)})</option>`).join('');
  return `<label class="field"><span>Оружие из базы</span><select id="w-base"><option value="">— своё оружие —</option>${opts}</select></label>
    <label class="field"><span>Название</span><input type="text" id="w-name" value="${esc(w ? w.name : '')}" placeholder="Название оружия"></label>
    <label class="field"><span>Бонус атаки (для своего оружия)</span><input type="text" id="w-atk" value="${esc(w ? w.attackBonus : '')}" placeholder="+7"></label>
    <label class="field"><span>Урон (для своего оружия)</span><input type="text" id="w-dmg" value="${esc(w ? w.damage : '')}" placeholder="1d8+3"></label>
    <label class="field"><span>Заметки</span><input type="text" id="w-notes" value="${esc(w ? w.notes : '')}"></label>`;
}

function editWeapon(id) {
  const w = state.weapons.find(x => x.id === id);
  openModal({
    title: 'Оружие',
    body: weaponForm(w),
    buttons: [
      { label: 'Отмена', cls: '' },
      { label: 'Сохранить', cls: 'btn-primary', action: () => {
        const base = $('w-base').value;
        const name = ($('w-name').value || '').trim();
        const bw = WEAPONS.find(x => x.id === base);
        w.wid = base || null;
        w.custom = !base;
        w.name = name || (bw ? bw.name : 'Оружие');
        w.attackBonus = ($('w-atk').value || '').trim();
        w.damage = ($('w-dmg').value || '').trim();
        w.notes = ($('w-notes').value || '').trim();
        refresh();
      } }
    ]
  });
}

function addWeapon() {
  openModal({
    title: 'Add Weapon',
    body: weaponForm(null),
    buttons: [
      { label: 'Отмена', cls: '' },
      { label: 'Добавить', cls: 'btn-primary', action: () => {
        const base = $('w-base').value;
        const name = ($('w-name').value || '').trim();
        const bw = WEAPONS.find(x => x.id === base);
        if (!base && !name) { showToast('Выберите оружие из базы или введите название.', true); return false; }
        state.weapons.push({
          id: uid(), wid: base || null, custom: !base,
          name: name || (bw ? bw.name : 'Оружие'),
          attackBonus: ($('w-atk').value || '').trim(),
          damage: ($('w-dmg').value || '').trim(),
          notes: ($('w-notes').value || '').trim(),
          active: state.weapons.length === 0
        });
        refresh();
      } }
    ]
  });
}

function viewActions() {
  const r = compute();
  const items = [];
  const active = state.weapons.find(w => w.active);
  if (active && active.wid) {
    const atk = computeAttack(state.cls, active.wid, r.scores, r.mods, state.level);
    if (atk) items.push(`Удар (${active.name}): атака ${fmt(atk.bonus)}, урон ${atk.damage}.`);
  }
  if (state.shield !== 'none' && state.raiseShield) items.push(`Поднять щит: +${(SHIELDS[state.shield] || {}).bonus || 0} к КБ до начала следующего хода.`);
  items.push('Перемещение: Рывок (Stride) — двигаться со Скоростью.');
  items.push('Шаг (Step) — переместиться на 5 фт без провокаций.');
  state.conditions.forEach(c => items.push(`Состояние: ${c.name}.`));
  state.buffs.forEach(b => items.push(`Бафф: ${b.name}${b.effect ? ' — ' + b.effect : ''}.`));
  openModal({
    title: 'Доступные действия',
    body: `<ul class="list">${items.map(i => `<li class="list-item"><span class="li-main">${esc(i)}</span></li>`).join('')}</ul>`,
    buttons: [{ label: 'Готово', cls: 'btn-primary' }]
  });
}

// ======================================================
// Раздел Gear
// ======================================================
function gearBulk() {
  let total = 0;
  if (state.armor !== 'none') total += 1;
  if (state.shield !== 'none') total += 1;
  state.gear.forEach(g => { total += (num(g.bulk, 0) * Math.max(1, num(g.qty, 1))); });
  return Math.round(total * 10) / 10;
}

function renderGear() {
  ['pp', 'gp', 'sp', 'cp'].forEach(c => { const el = $('coin-' + c); if (el && document.activeElement !== el) el.value = state.currency[c] || 0; });

  const r = compute();
  if (!guardErrors(r, 'gear-load')) {
    const load = gearBulk();
    const encumbered = load > r.bulk.limit;
    $('gear-load').innerHTML = `
      <div class="stat-box"><div class="stat-label">Текущая загрузка</div><div class="stat-value">${load}</div></div>
      <div class="stat-box"><div class="stat-label">Encumbered</div><div class="stat-value">${r.bulk.limit}</div><div class="stat-note">${encumbered ? 'перегружен!' : 'норма'}</div></div>
      <div class="stat-box"><div class="stat-label">Maximum</div><div class="stat-value">${r.bulk.max}</div></div>`;
  }

  const rows = [];
  if (state.armor !== 'none') rows.push(`<li class="list-item"><span class="li-main"><span class="li-title">${esc(ARMORS[state.armor].name)}</span><span class="li-sub">броня · надета · нагрузка 1</span></span></li>`);
  if (state.shield !== 'none') rows.push(`<li class="list-item"><span class="li-main"><span class="li-title">${esc(SHIELDS[state.shield].name)}</span><span class="li-sub">щит · надет${state.raiseShield ? ' (поднят)' : ''} · нагрузка 1</span></span></li>`);
  state.gear.forEach(g => {
    rows.push(`<li class="list-item"><span class="li-main"><span class="li-title">${esc(g.name)}</span>
      <span class="li-sub">${esc(gearKindLabel(g.kind))}${g.container ? ' · контейнер' : ''} · ×${g.qty} · нагрузка ${g.bulk}</span>
      ${g.notes ? `<div class="hint">${esc(g.notes)}</div>` : ''}</span>
      <span class="li-actions">
        <button class="btn btn-sm" data-gedit="${g.id}">Изменить</button>
        <button class="btn btn-sm btn-danger" data-gdel="${g.id}">Удалить</button>
      </span></li>`);
  });
  $('inventory-list').innerHTML = rows.length ? `<ul class="list">${rows.join('')}</ul>`
    : `<div class="empty-state"><div class="es-title">Инвентарь пуст</div><div>Добавьте снаряжение кнопкой Add Gear.</div></div>`;
  document.querySelectorAll('[data-gedit]').forEach(b => { b.onclick = () => editGear(b.dataset.gedit); });
  document.querySelectorAll('[data-gdel]').forEach(b => { b.onclick = () => confirmDelete('Удалить предмет?', () => { state.gear = state.gear.filter(x => x.id !== b.dataset.gdel); refresh(); }); });
}

function gearKindLabel(k) { return ({ gear: 'снаряжение', container: 'контейнер', formula: 'формула', stored: 'в хранилище' })[k] || 'снаряжение'; }

function gearForm(g, kind) {
  return `<label class="field"><span>Название</span><input type="text" id="g-name" value="${esc(g ? g.name : '')}" placeholder="Название предмета"></label>
    <label class="field"><span>Количество</span><input type="number" id="g-qty" min="1" value="${g ? g.qty : 1}"></label>
    <label class="field"><span>Нагрузка (за единицу)</span><input type="number" id="g-bulk" min="0" step="0.1" value="${g ? g.bulk : 0}"></label>
    <label class="checkbox-label"><input type="checkbox" id="g-container" ${g && g.container ? 'checked' : ''}> Это контейнер</label>
    <label class="field"><span>Заметки</span><input type="text" id="g-notes" value="${esc(g ? g.notes : '')}"></label>`;
}

function addGear(kind) {
  openModal({
    title: kind === 'container' ? 'Container' : kind === 'formula' ? 'Formula' : 'Add Gear',
    body: gearForm(null, kind),
    buttons: [
      { label: 'Отмена', cls: '' },
      { label: 'Добавить', cls: 'btn-primary', action: () => {
        const name = ($('g-name').value || '').trim();
        if (!name) { showToast('Введите название.', true); return false; }
        state.gear.push({ id: uid(), name, kind, qty: Math.max(1, num($('g-qty').value, 1)), bulk: num($('g-bulk').value, 0), container: $('g-container').checked, notes: ($('g-notes').value || '').trim() });
        refresh();
      } }
    ]
  });
}

function editGear(id) {
  const g = state.gear.find(x => x.id === id);
  openModal({
    title: 'Изменить предмет',
    body: gearForm(g, g.kind),
    buttons: [
      { label: 'Отмена', cls: '' },
      { label: 'Сохранить', cls: 'btn-primary', action: () => {
        const name = ($('g-name').value || '').trim();
        if (!name) { showToast('Введите название.', true); return false; }
        g.name = name; g.qty = Math.max(1, num($('g-qty').value, 1)); g.bulk = num($('g-bulk').value, 0);
        g.container = $('g-container').checked; g.notes = ($('g-notes').value || '').trim();
        refresh();
      } }
    ]
  });
}

// ======================================================
// Раздел Skills
// ======================================================
function renderSkillsView() {
  const r = compute();
  $('skills-list').innerHTML = r.skills.map(s => {
    const trained = s.prof > 0;
    const profBonus = trained ? state.level + 2 : 0;
    return `<div class="skill-row">
      <span class="sk-name">${esc(s.name)} <span class="sk-attr">${esc(STAT_NAMES[s.attr])}</span></span>
      ${rankBadge(trained ? 2 : 0)}
      <span class="sk-total">${fmt(s.total)}</span>
      <span class="sk-parts">характеристика ${fmt(s.mod)} · владение +${profBonus} · предмет +0</span>
    </div>`;
  }).join('');
}

// ======================================================
// Раздел Spells
// ======================================================
function renderSpellsView() {
  const r = compute();
  const selected = state.spells.map(id => SPELLS.find(s => s.id === id)).filter(Boolean);
  const wrap = $('spells-list');
  if (!selected.length && !r.slots.length) {
    wrap.innerHTML = `<div class="empty-state"><div class="es-title">Заклинаний нет</div><div>Выберите заклинания и фокусы в разделе Build.</div></div>`;
  } else {
    let html = '';
    if (r.slots.length) {
      html += `<div class="card"><div class="card-title">Ячейки заклинаний</div>
        <div class="card-meta">Традиция: ${esc(r.tradition || '—')} · СЛ заклинаний: ${r.spellDC != null ? r.spellDC : '—'}</div>
        <ul class="list" style="margin-top:.4rem;">${r.slots.map((n, i) => {
          const used = state.spellSlotsUsed[i] || 0;
          return `<li class="list-item"><span class="li-main">Круг ${i + 1}: <b>${Math.max(0, n - used)}</b> из ${n}</span>
            <span class="li-actions"><button class="btn btn-sm" data-slot-use="${i}">−1</button></span></li>`;
        }).join('')}</ul></div>`;
    }
    if (r.focus > 0) html += `<div class="card"><div class="card-meta">Фокусные очки (ФП): <b>${r.focus}</b></div></div>`;
    if (selected.length) {
      html += selected.map(s => `<div class="card"><div class="card-title">${esc(s.name)}</div>
        <div class="card-meta">${s.type === 'focus' ? 'фокус' : 'заклинание'}${s.trad ? ' · ' + esc(TRAD_NAMES[s.trad] || s.trad) : ''}${s.free ? ' · не тратит ФП' : ''}</div>
        <div class="hint">${esc(s.desc || '')}</div></div>`).join('');
    }
    wrap.innerHTML = html;
    wrap.querySelectorAll('[data-slot-use]').forEach(b => { b.onclick = () => { const i = b.dataset.slotUse; state.spellSlotsUsed[i] = (state.spellSlotsUsed[i] || 0) + 1; refresh(); }; });
  }

  $('rituals-list').innerHTML = state.rituals.length
    ? `<ul class="list">${state.rituals.map(rt => `<li class="list-item"><span class="li-main"><span class="li-title">${esc(rt.name)}</span>
        <span class="li-sub">${esc(rt.level || '')}${rt.notes ? ' · ' + esc(rt.notes) : ''}</span></span>
        <span class="li-actions"><button class="btn btn-sm" data-rprint="${rt.id}">Печать</button>
        <button class="btn btn-sm btn-danger" data-rdel="${rt.id}">Удалить</button></span></li>`).join('')}</ul>`
    : `<div class="empty-state"><div class="es-title">Ритуалов нет</div><div>Добавьте первый ритуал.</div></div>`;
  document.querySelectorAll('[data-rdel]').forEach(b => { b.onclick = () => confirmDelete('Удалить ритуал?', () => { state.rituals = state.rituals.filter(x => x.id !== b.dataset.rdel); refresh(); }); });
  document.querySelectorAll('[data-rprint]').forEach(b => { b.onclick = () => printRitual(b.dataset.rprint); });
}

function addRitual() {
  openModal({
    title: 'Добавить ритуал',
    body: `<label class="field"><span>Название</span><input type="text" id="rt-name"></label>
      <label class="field"><span>Круг</span><input type="text" id="rt-level" placeholder="Например: 2"></label>
      <label class="field"><span>Заметки</span><textarea id="rt-notes"></textarea></label>`,
    buttons: [
      { label: 'Отмена', cls: '' },
      { label: 'Добавить', cls: 'btn-primary', action: () => {
        const name = ($('rt-name').value || '').trim();
        if (!name) { showToast('Введите название ритуала.', true); return false; }
        state.rituals.push({ id: uid(), name, level: ($('rt-level').value || '').trim(), notes: ($('rt-notes').value || '').trim() });
        refresh();
      } }
    ]
  });
}

function printRitual(id) {
  const rt = state.rituals.find(x => x.id === id);
  if (!rt) return;
  printHtml(`<h1>Ритуал: ${esc(rt.name)}</h1><p>Круг: ${esc(rt.level || '—')}</p><p>${esc(rt.notes || '')}</p>`);
}

// ======================================================
// Раздел Pets
// ======================================================
function renderPets() {
  $('pets-list').innerHTML = state.pets.length
    ? `<ul class="list">${state.pets.map(p => `<li class="list-item"><span class="li-main"><span class="li-title">${esc(p.name)}</span>
        <span class="li-sub">${esc(p.kind || 'питомец')}${p.notes ? ' · ' + esc(p.notes) : ''}</span></span>
        <span class="li-actions"><button class="btn btn-sm" data-pview="${p.id}">Карточка</button>
        <button class="btn btn-sm btn-danger" data-pdel="${p.id}">Удалить</button></span></li>`).join('')}</ul>`
    : `<div class="empty-state"><div class="es-title">Питомцев нет</div><div>Добавьте первого питомца или спутника.</div><button class="btn btn-primary" id="pet-empty-add" style="margin-top:.6rem;">Добавить питомца</button></div>`;
  const ea = $('pet-empty-add'); if (ea) ea.onclick = addPet;
  document.querySelectorAll('[data-pview]').forEach(b => { b.onclick = () => { const p = state.pets.find(x => x.id === b.dataset.pview); openModal({ title: p.name, body: `<div class="card-meta">${esc(p.kind || 'питомец')}</div><p>${esc(p.notes || 'Описание не заполнено.')}</p>`, buttons: [{ label: 'Закрыть', cls: 'btn-primary' }] }); }; });
  document.querySelectorAll('[data-pdel]').forEach(b => { b.onclick = () => confirmDelete('Удалить питомца?', () => { state.pets = state.pets.filter(x => x.id !== b.dataset.pdel); refresh(); }); });
}

function addPet() {
  openModal({
    title: 'Добавить питомца',
    body: `<label class="field"><span>Имя</span><input type="text" id="p-name"></label>
      <label class="field"><span>Тип</span><input type="text" id="p-kind" placeholder="Например: фамильяр, спутник"></label>
      <label class="field"><span>Заметки</span><textarea id="p-notes"></textarea></label>`,
    buttons: [
      { label: 'Отмена', cls: '' },
      { label: 'Добавить', cls: 'btn-primary', action: () => {
        const name = ($('p-name').value || '').trim();
        if (!name) { showToast('Введите имя питомца.', true); return false; }
        state.pets.push({ id: uid(), name, kind: ($('p-kind').value || '').trim(), notes: ($('p-notes').value || '').trim() });
        refresh();
      } }
    ]
  });
}

// ======================================================
// Раздел Feats
// ======================================================
const CAT_ICON = { class: '⚔', general: '★', ancestry: '🪓', skill: '🎯', special: '✦' };

function renderFeatsView() {
  renderFeatTabs('feats-tabs', featsViewTab, (id) => { featsViewTab = id; renderFeatsView(); });

  const wrap = $('feats-categories');
  const icon = (f) => CAT_ICON[f.class === state.cls ? 'class' : f.class === 'ancestry' ? 'ancestry' : f.class === 'skill' ? 'skill' : 'general'] || '★';

  if (featsViewTab === 'special') { wrap.innerHTML = specialFeaturesHtml(); return; }

  const cat = featsViewTab;
  const chosen = state.feats.map(id => FEATS.find(f => f.id === id)).filter(Boolean)
    .filter(f => featType(f, state.cls) === cat);

  if (!chosen.length) {
    wrap.innerHTML = `<div class="empty-state"><div class="es-title">Черты не выбраны</div><div>В категории «${esc(FEAT_TAB_LABELS[cat])}» пока нет выбранных черт.</div><button class="btn btn-sm btn-primary" data-goto-feats>Перейти к выбору черт</button></div>`;
    const b = wrap.querySelector('[data-goto-feats]');
    if (b) b.onclick = () => setTab('build');
    return;
  }

  wrap.innerHTML = `<div class="feat-counter hint">Выбрано: <b>${chosen.length}</b></div>` +
    chosen.map(f => `<div class="feat-card">
      <div class="feat-head">
        <span class="feat-title"><span class="feat-icon">${icon(f)}</span> ${esc(f.name)}</span>
        <span class="feat-level rank-badge">${f.level ? 'ур. ' + f.level : '—'}</span>
      </div>
      <div class="feat-meta">${esc(f.source || '—')}${f.prereq ? ' · требует: ' + esc(f.prereq) : ''}</div>
      <div class="feat-desc">${esc(f.desc || '')}</div>
    </div>`).join('');
}

// Панель активных модификаторов и штрафов (с указанием источника).
function renderModifiers() {
  const el = $('modifiers-list');
  if (!el) return;
  const r = compute();
  if (r.errors && r.errors.length) {
    el.innerHTML = '<div class="hint">Выберите обязательные параметры персонажа, чтобы увидеть модификаторы.</div>';
    return;
  }
  const rows = [...(r.active || [])];
  const ancestryFlaws = (!state.altAncestry && (BOOST_RULES.ancestryBoosts[state.anc] || {}).flaws) || [];
  ancestryFlaws.forEach(id => {
    if (STAT_IDS.includes(id)) rows.push(`Изъян народа: ${STAT_NAMES[id]} — модификатор −1 (значение −2)`);
  });
  STAT_IDS.forEach(id => {
    if ((state.voluntaryFlaws || {})[id]) rows.push(`Понижение (добровольное): ${STAT_NAMES[id]} — модификатор −1 (значение −2)`);
  });
  el.innerHTML = rows.length
    ? `<ul class="list">${rows.map(t => `<li class="list-item"><span class="li-main">${esc(t)}</span></li>`).join('')}</ul>`
    : '<div class="hint">Активных модификаторов и штрафов нет.</div>';
}

// ======================================================
// Мастер создания
// ======================================================
let wizardStep = 0;
const WIZARD_STEPS = [
  { id: 'name', title: 'Имя персонажа' },
  { id: 'class', title: 'Класс и уровень' },
  { id: 'origin', title: 'Наследие и происхождение' },
  { id: 'abilities', title: 'Характеристики' },
  { id: 'skills', title: 'Навыки и черты' },
  { id: 'extra', title: 'Дополнительно' }
];

function openWizard() {
  wizardStep = 0;
  openModal({ title: 'Мастер создания персонажа', body: '<div id="wiz-root"></div>', buttons: [] });
  renderWizard();
}

function renderWizard() {
  const steps = WIZARD_STEPS.map((s, i) =>
    `<span class="wstep ${i === wizardStep ? 'active' : i < wizardStep ? 'done' : ''}">${i + 1}. ${esc(s.title)}</span>`).join('');
  let body = '';
  const s = WIZARD_STEPS[wizardStep].id;
  if (s === 'name') body = `<label class="field"><span>Имя персонажа *</span><input type="text" id="wz-name" value="${esc(state.name)}" maxlength="60"></label>`;
  if (s === 'class') body = `<label class="field"><span>Класс</span><select id="wz-cls">${Object.keys(CLASSES).map(k => `<option value="${k}" ${state.cls === k ? 'selected' : ''}>${esc(CLASSES[k].name)}</option>`).join('')}</select></label>
    <label class="field"><span>Уровень (1–20)</span><input type="number" id="wz-level" min="1" max="20" value="${state.level}"></label>`;
  if (s === 'origin') body = `<label class="field"><span>Народ (наследие)</span><select id="wz-anc">${Object.keys(ANCESTRIES).map(k => `<option value="${k}" ${state.anc === k ? 'selected' : ''}>${esc(ANCESTRIES[k].name)}</option>`).join('')}</select></label>
    <label class="field"><span>Происхождение</span><select id="wz-bg">${Object.keys(BACKGROUNDS).map(k => `<option value="${k}" ${state.bg === k ? 'selected' : ''}>${esc(BACKGROUNDS[k].name)}</option>`).join('')}</select></label>`;
  if (s === 'abilities') body = `<p class="hint">Характеристики и повышения настраиваются на шаге редактирования (раздел Build). Текущие модификаторы:</p>
    <div class="stat-grid">${STAT_IDS.map(id => `<div class="stat-box"><div class="stat-label">${esc(STAT_NAMES[id])}</div><div class="stat-value">${fmt(compute().abilityMods[id])}</div></div>`).join('')}</div>`;
  if (s === 'skills') body = `<p class="hint">Навыки и черты удобнее выбирать в разделе Build — они сохраняются автоматически.</p>
    <div>Навыков выбрано: <b>${state.trainedSkills.length}</b> · Черты: <b>${state.feats.length}</b></div>`;
  if (s === 'extra') body = `<label class="field"><span>Заметки</span><textarea id="wz-notes">${esc(state.notes)}</textarea></label>
    <p class="hint">После завершения откроется лист персонажа.</p>`;

  const body_html = `<div class="wizard-steps">${steps}</div><div class="wizard-panel">${body}</div>
    <div class="modal-foot" style="border:none;padding:var(--gap) 0 0;">
      <button class="btn" id="wz-prev" ${wizardStep === 0 ? 'disabled' : ''}>Назад</button>
      ${wizardStep < WIZARD_STEPS.length - 1
        ? '<button class="btn btn-primary" id="wz-next">Далее</button>'
        : '<button class="btn btn-primary" id="wz-finish">Завершить</button>'}
    </div>`;
  $('modal-body').innerHTML = body_html;

  const prev = $('wz-prev'); if (prev) prev.onclick = () => { collectWizard(); if (wizardStep > 0) { wizardStep--; renderWizard(); } };
  const next = $('wz-next'); if (next) next.onclick = () => { if (collectWizard()) { wizardStep++; renderWizard(); } };
  const fin = $('wz-finish'); if (fin) fin.onclick = () => { if (collectWizard(true)) { closeModal(); setTab('build'); showToast('Персонаж создан.'); } };
}

// Собирает данные шага в state. Возвращает false при ошибке валидации.
function collectWizard(final) {
  const s = WIZARD_STEPS[wizardStep].id;
  if (s === 'name') {
    const v = ($('wz-name').value || '').trim();
    if (!v) { showToast('Укажите имя персонажа.', true); return false; }
    state.name = v;
  }
  if (s === 'class') {
    state.cls = $('wz-cls').value;
    state.level = clampLevel(Math.min($('wz-level').value, characterLevelLimit(state.cls)));
  }
  if (s === 'origin') { state.anc = $('wz-anc').value; state.bg = $('wz-bg').value; }
  if (s === 'extra') state.notes = ($('wz-notes').value || '');
  saveStore();
  return true;
}

// ======================================================
// Сохранение, экспорт, печать
// ======================================================
function openSaveDialog() {
  openModal({
    title: `Save ${state.name || 'персонаж'}`,
    body: `<label class="field"><span>Имя персонажа</span><input type="text" id="sv-name" value="${esc(state.name)}"></label>
      <label class="checkbox-label"><input type="checkbox" id="sv-copy"> Make a new copy (сохранить копию, не перезаписывая исходного)</label>`,
    buttons: [
      { label: 'Отмена', cls: '' },
      { label: 'Сохранить', cls: 'btn-primary', action: () => {
        const name = ($('sv-name').value || '').trim() || 'Без имени';
        if ($('sv-copy').checked) {
          const copy = copyCharacter(state, uid(), uid);
          copy.name = name;
          characters[copy.id] = copy; state = copy;
          saveStore();
          showToast('Создана копия персонажа.');
          refresh();
          return;
        }
        state.name = name;
        if (saveStore()) {
          showToast('Персонаж сохранён.');
          refresh();
          return;
        }
        openRevisionConflictDialog(name);
        return false; // окно остаётся открытым: показываем варианты разрешения конфликта
      } }
    ]
  });
}

// Разрешение конфликта ревизий: не перезаписываем более свежую версию молча.
function openRevisionConflictDialog(pendingName) {
  openModal({
    title: 'Конфликт версий',
    body: `<p>Этот персонаж сохранён в другой вкладке более свежей ревизией. Чтобы не потерять изменения, выберите действие:</p>`,
    buttons: [
      { label: 'Открыть более свежую версию', cls: '', action: () => {
        const fresh = parseCharactersStore(localStorage.getItem(STORE.chars)).characters[state.id];
        if (fresh) { characters[state.id] = fresh; state = fresh; revisionConflict = false; refresh(); showToast('Открыта более свежая версия.'); }
        else showToast('Более свежая версия не найдена.', true);
      } },
      { label: 'Сохранить мою как копию', cls: 'btn-primary', action: () => {
        const copy = copyCharacter(state, uid(), uid);
        copy.name = pendingName || state.name;
        characters[copy.id] = copy; state = copy;
        saveStore(); refresh(); showToast('Сохранено как новая копия.');
      } },
      { label: 'Перезаписать', cls: 'btn-danger', action: () => {
        saveStore({ force: true }); refresh(); showToast('Персонаж перезаписан.');
      } }
    ]
  });
}

function openCharacters() {
  const ids = Object.keys(characters);
  const body = ids.length ? `<ul class="list">${ids.map(id => {
    const c = characters[id];
    return `<li class="list-item"><span class="li-main"><span class="li-title">${esc(c.name || 'Без имени')}</span>
      <span class="li-sub">${esc((CLASSES[c.cls] || {}).name || '')} · уровень ${c.level}${id === state.id ? ' · текущий' : ''}</span></span>
      <span class="li-actions"><button class="btn btn-sm" data-cload="${id}">Открыть</button>
      <button class="btn btn-sm btn-danger" data-cdel="${id}">Удалить</button></span></li>`;
  }).join('')}</ul>` : `<div class="empty-state"><div class="es-title">Персонажей нет</div><div>Создайте первого персонажа.</div></div>`;
  openModal({
    title: 'Мои персонажи', body,
    buttons: [{ label: 'Новый персонаж', cls: 'btn-primary', action: () => { const c = newCharacter({}); characters[c.id] = c; state = c; saveStore(); refresh(); showToast('Создан новый персонаж.'); } }, { label: 'Закрыть', cls: '' }]
  });
  document.querySelectorAll('[data-cload]').forEach(b => { b.onclick = () => { state = characters[b.dataset.cload]; saveStore(); closeModal(); refresh(); showToast('Персонаж открыт.'); }; });
  document.querySelectorAll('[data-cdel]').forEach(b => { b.onclick = () => confirmDelete('Удалить персонажа?', () => {
    delete characters[b.dataset.cdel];
    if (!characters[state.id]) state = characters[Object.keys(characters)[0]] || newCharacter({});
    if (!characters[state.id]) characters[state.id] = state;
    saveStore(); refresh();
    setTimeout(openCharacters, 0); // переоткрыть список после закрытия диалога подтверждения
  }); });
}

function statBlockText() {
  const r = compute();
  const lines = [];
  lines.push(`${state.name || 'Персонаж'}`);
  lines.push(`${clsObj().name || ''} ${state.level} · ${ancObj().name || ''}${heritageObj() ? ' (' + heritageObj().name + ')' : ''} · ${bgObj().name || ''}`);
  lines.push(`ПЗ: ${state.hpCurrent != null ? state.hpCurrent : r.hp}/${r.hp}   КБ: ${r.ac}   Скорость: ${r.speed} фт`);
  lines.push(`Внимание: ${fmt(r.perception)}   Спасброски: Стойкость ${fmt(r.saves.fort)}, Реакция ${fmt(r.saves.ref)}, Воля ${fmt(r.saves.will)}`);
  lines.push(`Характеристики: ${STAT_IDS.map(id => `${STAT_NAMES[id]} ${fmt(r.abilityMods[id])}`).join(', ')}`);
  lines.push(`Классовая СЛ: ${r.classDC}${r.spellDC != null ? `   СЛ заклинаний: ${r.spellDC}` : ''}${r.focus ? `   Фокус: ${r.focus} ФП` : ''}`);
  if (state.weapons.length) lines.push(`Оружие: ${state.weapons.map(w => w.name).join(', ')}`);
  lines.push(`Навыки: ${r.skills.filter(s => s.prof > 0).map(s => `${s.name} ${fmt(s.total)}`).join(', ') || '—'}`);
  return lines.join('\n');
}

function openExport() {
  openModal({
    title: 'Экспорт персонажа',
    body: `<div class="list">
      <button class="btn btn-block" data-exp="sheet">Export Character Sheet (PDF / печать)</button>
      <button class="btn btn-block" data-exp="stat">Export Stat Block</button>
      <button class="btn btn-block" data-exp="link">Share character by link</button>
      <button class="btn btn-block" data-exp="json">Export JSON file</button>
      <button class="btn btn-block btn-primary" data-exp="done">Finished</button>
    </div>`,
    buttons: []
  });
  document.querySelectorAll('[data-exp]').forEach(b => {
    b.onclick = () => {
      const a = b.dataset.exp;
      if (a === 'done') return closeModal();
      if (a === 'sheet') { closeModal(); exportSheet(); }
      if (a === 'stat') { closeModal(); exportStatBlock(); }
      if (a === 'link') { closeModal(); shareLink(); }
      if (a === 'json') { closeModal(); exportJson(); }
    };
  });
}

function exportSheet() {
  const preview = compute();
  if (preview.errors && preview.errors.length) {
    showToast('Нельзя создать PDF: ' + preview.errors.join('; '), true);
    return;
  }
  setTab('sheet');
  showToast('Выберите «Сохранить как PDF» в окне печати.');
  printSheet();
}

function buildSheetHtml() {
  const r = compute();
  ensureSheet();
  const sh = state.sheet;
  const currentHp = Math.min(r.hp, state.hpCurrent != null ? state.hpCurrent : r.hp);
  const lang = r.languages || { base: [], extra: 0, total: 0 };
  const langText = [(lang.base || []).join(', '), lang.extra ? `ещё ${lang.extra} на выбор` : ''].filter(Boolean).join('; ') || '—';
  const heritage = heritageObj();

  const fortRank = rankOf('fort', clsObj().fort ?? 2);
  const refRank = rankOf('ref', clsObj().ref ?? 2);
  const willRank = rankOf('will', clsObj().will ?? 2);
  const perceptionRank = rankOf('perception', clsObj().percProf ?? 2);
  const fortBase = r.abilityMods.con;
  const refBase = r.abilityMods.dex;
  const willBase = r.abilityMods.wis;
  const perceptionBase = r.abilityMods.wis;

  const saveItem = 0;
  const saveParts = (base, rank, modBonus) =>
    `${fmt(base)} хар. + ${state.level} ур. + ${fmt(rank)} ранг${saveItem || modBonus ? ` + ${fmt(saveItem + modBonus)} бонусы предмета/эффекта` : ''}`;
  const saveRow = (name, total, parts) =>
    `<div class="save-line"><span><b>${esc(name)}</b><small>${esc(parts)}</small></span><strong>${fmt(total)}</strong></div>`;

  const skills = r.skills.map(s =>
    `<div class="skill-line"><span>${esc(s.name)} <small>${esc(STAT_NAMES[s.attr])}</small></span><strong>${fmt(s.total)}</strong></div>`
  ).join('');

  const selectedFeats = state.feats.map(id => FEATS.find(f => f.id === id)).filter(Boolean);
  const classChoices = activeChoices(state.cls, state.choices).map(ch => {
    const opt = ch.options.find(o => o.id === state.choices[ch.id]) || ch.options[0];
    return opt ? { label: ch.label, name: opt.name, desc: opt.desc || '' } : null;
  }).filter(Boolean);

  const abilityCards = STAT_IDS.map(id =>
    `<div class="ability-card"><span>${esc(STAT_NAMES[id])}</span><strong>${fmt(r.abilityMods[id])}</strong><small>значение ${r.scores[id]}</small></div>`
  ).join('');

  const currentWeapons = state.weapons.map(w => {
    if (w.wid) {
      const atk = computeAttack(state.cls, w.wid, r.scores, r.mods, state.level);
      if (atk) return `<div class="weapon-row"><b>${esc(w.name)}${w.active ? ' (активно)' : ''}</b><span>Атака ${fmt(atk.bonus)} · урон ${esc(atk.damage)} · ранг ${rankLabel(atk.prof)}</span>${atk.thrown ? `<small>Метание: атака ${fmt(atk.thrown.bonus)}, урон ${esc(atk.thrown.damage)}</small>` : ''}</div>`;
    }
    return `<div class="weapon-row"><b>${esc(w.name)}</b><span>Атака ${esc(w.attackBonus || '—')} · урон ${esc(w.damage || '—')}</span></div>`;
  }).join('');

  const gearRows = [
    state.armor !== 'none' ? `${ARMORS[state.armor]?.name || state.armor} (броня)` : 'Без брони',
    state.shield !== 'none' ? `${SHIELDS[state.shield]?.name || state.shield} (щит${state.raiseShield ? ', поднят' : ''})` : 'Без щита',
    ...state.gear.map(g => `${g.name} ×${g.qty}${g.bulk ? ` · вес ${g.bulk * Math.max(1, g.qty)}` : ''}${g.notes ? ` · ${g.notes}` : ''}`)
  ].map(v => `<li>${esc(v)}</li>`).join('');

  const progressionRows = Array.from({ length: 20 }, (_, i) => {
    const level = i + 1;
    const featsAtLevel = selectedFeats.filter(f => (f.level || 1) === level);
    const general = featsAtLevel.filter(f => featType(f, state.cls) === 'general');
    const ancestry = featsAtLevel.filter(f => featType(f, state.cls) === 'ancestry');
    const skill = featsAtLevel.filter(f => featType(f, state.cls) === 'skill');
    const clsFeats = featsAtLevel.filter(f => featType(f, state.cls) === 'class');
    const text = [
      general.length ? `общая: ${general.map(f => f.name).join(', ')}` : '',
      ancestry.length ? `народ/родословная: ${ancestry.map(f => f.name).join(', ')}` : '',
      skill.length ? `навык: ${skill.map(f => f.name).join(', ')}` : '',
      clsFeats.length ? `класс: ${clsFeats.map(f => f.name).join(', ')}` : '',
      level === 1 ? `повышения: ${Object.keys(state.freeBoosts).filter(k => state.freeBoosts[k]).map(k => STAT_NAMES[k]).join(', ') || 'не выбраны'}` : ''
    ].filter(Boolean).join('; ');
    return `<tr class="${level === state.level ? 'current-level' : ''}"><th>${level}</th><td>${esc(text || '—')}</td></tr>`;
  }).join('');

  const biographyActions = (state.actions || []).map(a =>
    `<div class="line-table"><b>${esc(a.name || 'Действие')}</b><span>${esc(a.actionCost || '—')} · ${esc(a.traits || '')}</span><p>${esc(a.effects || '')}</p></div>`
  ).join('');
  const freeActions = (state.freeAndReactionActions || []).map(a =>
    `<div class="line-table"><b>${esc(a.name || 'Действие')}</b><span>${esc(a.kind || '—')} · ${esc(a.trigger || '')}</span><p>${esc(a.effects || '')}</p></div>`
  ).join('');

  const selectedSpells = state.spells.map(id => SPELLS.find(s => s.id === id)).filter(Boolean);
  const spellRows = selectedSpells.map(s =>
    `<tr><td>${esc(s.name)}</td><td>${s.type === 'focus' ? 'фокус' : 'заклинание'}</td><td>${esc(s.level)}</td><td>${esc(s.actions || '—')}</td></tr>`
  ).join('');
  const ritualRows = state.rituals.map(rt =>
    `<tr><td>${esc(rt.name)}</td><td>${esc(rt.level || '—')}</td><td>${esc(rt.cost || '—')}</td></tr>`
  ).join('');

  const slots = r.slots.map((n, i) => {
    const used = state.spellSlotsUsed[i] || 0;
    return `<div class="circle-box"><b>${i + 1}</b><small>${Math.max(0, n - used)} / ${n}</small></div>`;
  }).join('');

  return `<style>
    @page { size:A4 portrait; margin:10mm; }
    * { box-sizing:border-box; }
    body { margin:0; color:#222; font-family:Arial, Helvetica, sans-serif; font-size:9pt; }
    .sheet-page { width:190mm; min-height:277mm; page-break-after:always; position:relative; }
    .sheet-page:last-child { page-break-after:auto; }
    .sheet-head { border-bottom:3px solid #2f3b32; padding-bottom:3mm; margin-bottom:4mm; }
    .sheet-title-row { display:flex; align-items:flex-end; justify-content:space-between; }
    .sheet-title { font-family:Georgia, serif; font-size:24pt; color:#4b1f22; margin:0; }
    .sheet-brand { font-size:8pt; color:#666; text-align:right; }
    .identity-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:2mm; margin-top:3mm; }
    .field-box { border-bottom:1px solid #777; min-height:9mm; }
    .field-box label { display:block; font-size:7pt; color:#666; }
    .field-box span { display:block; font-size:10pt; font-weight:bold; min-height:5mm; }
    h2 { font-family:Georgia, serif; color:#4b1f22; font-size:14pt; border-bottom:1px solid #9a8c73; margin:3mm 0 2mm; }
    h3 { font-size:9pt; margin:2mm 0 1mm; }
    .two-col { display:grid; grid-template-columns:1fr 1fr; gap:4mm; }
    .three-col { display:grid; grid-template-columns:repeat(3,1fr); gap:2mm; }
    .ability-grid { display:grid; grid-template-columns:repeat(6,1fr); gap:1mm; }
    .ability-card { border:1px solid #aaa; text-align:center; padding:2mm 1mm; }
    .ability-card span { display:block; font-size:8pt; color:#555; }
    .ability-card strong { display:block; font-size:15pt; color:#4b1f22; }
    .ability-card small { display:block; }
    .stat-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:1mm; }
    .stat-card { border:1px solid #aaa; padding:2mm; text-align:center; }
    .stat-card strong { display:block; font-size:13pt; }
    .stat-card span { display:block; font-size:8pt; }
    .save-line, .skill-line { display:flex; justify-content:space-between; align-items:flex-start; border-bottom:1px dotted #bbb; padding:1mm 0; }
    .save-line span { display:flex; flex-direction:column; }
    .save-line small { color:#666; margin-top:.5mm; }
    .save-line strong, .skill-line strong { color:#4b1f22; }
    .skill-line small { color:#777; margin-left:1mm; }
    .weapon-row { border:1px solid #bbb; padding:1.5mm; margin-bottom:1mm; }
    .weapon-row b, .weapon-row span, .weapon-row small { display:block; }
    .sheet-list { margin:1mm 0; padding-left:5mm; }
    .sheet-list li { margin-bottom:.5mm; }
    table { width:100%; border-collapse:collapse; }
    th, td { border:1px solid #aaa; padding:1mm; text-align:left; vertical-align:top; }
    th { background:#eee8dc; }
    .current-level { background:#f5ecd9; }
    .progress-table { font-size:7.5pt; }
    .progress-table tr { height:5mm; }
    .wide-table td:nth-child(1) { width:28%; }
    .wide-table td:nth-child(2) { width:25%; }
    .line-table { border:1px solid #aaa; min-height:18mm; margin-bottom:2mm; padding:1.5mm; }
    .line-table span { color:#666; margin-left:2mm; }
    .line-table p { margin:1mm 0 0; white-space:pre-wrap; }
    .portrait-box { border:1px solid #777; min-height:70mm; }
    .circle-row { display:flex; gap:2mm; }
    .circle-box { width:12mm; height:14mm; border:1px solid #777; text-align:center; padding-top:1mm; }
    .circle-box b, .circle-box small { display:block; }
  </style>
  <div class="sheet-wrap">
    <section class="sheet-page">
      <div class="sheet-head">
        <div class="sheet-title-row"><h1 class="sheet-title">${esc(state.name || 'Персонаж')}</h1><div class="sheet-brand">Лист персонажа</div></div>
        <div class="identity-grid">
          <div class="field-box"><label>Имя игрока</label><span>${esc(sh.player || '—')}</span></div>
          <div class="field-box"><label>Уровень / опыт</label><span>${state.level} / ${sh.experience == null ? '—' : sh.experience}</span></div>
          <div class="field-box"><label>Народ / происхождение</label><span>${esc(ancObj().name || '—')} / ${esc(bgObj().name || '—')}</span></div>
          <div class="field-box"><label>Класс</label><span>${esc(clsObj().name || '—')}</span></div>
          <div class="field-box"><label>Родословная</label><span>${esc(heritage?.name || '—')}</span></div>
          <div class="field-box"><label>Размер / скорость / языки</label><span>${esc(sh.size || 'Средний')} / ${sh.speed || r.speed} фт / ${esc(langText)}</span></div>
        </div>
      </div>
      <h2>Характеристики</h2>
      <div class="ability-grid">${abilityCards}</div>
      <div class="two-col" style="margin-top:3mm;">
        <div>
          <h2>Защиты</h2>
          <div class="stat-grid">
            <div class="stat-card"><strong>${r.ac}</strong><span>Класс брони</span></div>
            <div class="stat-card"><strong>${currentHp} / ${r.hp}</strong><span>ПЗ тек. / макс.</span></div>
            <div class="stat-card"><strong>${sh.temporaryHP}</strong><span>Временные ПЗ</span></div>
            <div class="stat-card"><strong>${fmt(r.perception)}</strong><span>Восприятие · ранг ${rankLabel(perceptionRank)}</span></div>
          </div>
          ${saveRow('Стойкость', r.saves.fort, saveParts(fortBase, fortRank, r.mods?.saveBonus?.fort || 0))}
          ${saveRow('Реакция', r.saves.ref, saveParts(refBase, refRank, r.mods?.saveBonus?.ref || 0))}
          ${saveRow('Воля', r.saves.will, saveParts(willBase, willRank, r.mods?.saveBonus?.will || 0))}
          ${saveRow('Классовая СЛ', r.classDC, `10 + ${state.level} ур. + ${fmt(r.mods?.dcBonus || rankAt(clsObj().progression, 'classDC', state.level) || clsObj().dcProf || 2)} ранг/эффекты + ключевой мод. ${fmt(r.abilityMods[r.keyStat])}`)}
        </div>
        <div>
          <h2>Удары</h2>
          ${currentWeapons || '<div class="weapon-row">Удары не добавлены</div>'}
          <h2>Щит и состояния</h2>
          <div class="weapon-row"><b>${state.shield !== 'none' ? esc(SHIELDS[state.shield]?.name || state.shield) : 'Без щита'}</b><span>Твёрдость ${esc(sh.shieldHardness ?? '—')} · ПЗ ${esc(sh.shieldCurrentHP ?? '—')} / ${esc(sh.shieldMaxHP ?? '—')} · ПП ${esc(sh.shieldBrokenThreshold ?? '—')}</span></div>
          <div class="weapon-row"><b>Героизм / При смерти / Ранение</b><span>${sh.heroPoints} / ${sh.dying} / ${sh.wounded}</span></div>
          <div class="weapon-row"><b>Устойчивость / невосприимчивость</b><span>${esc(sh.resistances || '—')} / ${esc(sh.immunities || '—')}</span></div>
        </div>
      </div>
      <h2>Навыки</h2>
      <div class="two-col">${(() => {
        const half = Math.ceil(r.skills.length / 2);
        return `<div>${r.skills.slice(0, half).map(s => `<div class="skill-line"><span>${esc(s.name)} <small>${esc(STAT_NAMES[s.attr])}</small></span><strong>${fmt(s.total)}</strong></div>`).join('')}</div><div>${r.skills.slice(half).map(s => `<div class="skill-line"><span>${esc(s.name)} <small>${esc(STAT_NAMES[s.attr])}</small></span><strong>${fmt(s.total)}</strong></div>`).join('')}</div>`;
      })()}</div>
    </section>

    <section class="sheet-page">
      <div class="sheet-head"><div class="sheet-title-row"><h1 class="sheet-title">Развитие и снаряжение</h1><div class="sheet-brand">${esc(state.name || 'Персонаж')} · ур. ${state.level}</div></div></div>
      <div class="two-col">
        <div>
          <h2>Развитие по уровням</h2>
          <table class="progress-table"><tbody>${progressionRows}</tbody></table>
        </div>
        <div>
          <h2>Умения и способности</h2>
          ${classChoices.map(c => `<div class="weapon-row"><b>${esc(c.label)}: ${esc(c.name)}</b>${c.desc ? `<span>${esc(c.desc)}</span>` : ''}</div>`).join('') || '<div class="weapon-row">Выборы класса не установлены</div>'}
          ${(r.notes || []).slice(0, 12).map(n => `<div class="weapon-row"><b>Особенность класса</b><span>${esc(n)}</span></div>`).join('')}
          <h2>Черты</h2>
          ${selectedFeats.map(f => `<div class="weapon-row"><b>${esc(f.name)}</b><span>${esc(FEAT_TYPE_LABELS[featType(f, state.cls)] || 'черта')} · ур. ${esc(f.level || '—')}</span><small>${esc(f.desc || '')}</small></div>`).join('') || '<div class="weapon-row">Черты не выбраны</div>'}
        </div>
      </div>
    </section>

    <section class="sheet-page">
      <div class="sheet-head"><div class="sheet-title-row"><h1 class="sheet-title">Личность и действия</h1><div class="sheet-brand">${esc(state.name || 'Персонаж')} · ур. ${state.level}</div></div></div>
      <div class="two-col">
        <div>
          <h2>Снаряжение</h2>
          <ul class="sheet-list">${gearRows}</ul>
          <h2>Валюта</h2>
          <div class="stat-grid">
            <div class="stat-card"><strong>${state.currency.pp || 0}</strong><span>ПМ</span></div>
            <div class="stat-card"><strong>${state.currency.gp || 0}</strong><span>ЗМ</span></div>
            <div class="stat-card"><strong>${state.currency.sp || 0}</strong><span>СМ</span></div>
            <div class="stat-card"><strong>${state.currency.cp || 0}</strong><span>ММ</span></div>
          </div>
          <h2>Нагрузка</h2>
          <div class="stat-grid">
            <div class="stat-card"><strong>${gearBulk()}</strong><span>Текущий вес</span></div>
            <div class="stat-card"><strong>${r.bulk.limit}</strong><span>Нагруженность</span></div>
            <div class="stat-card"><strong>${r.bulk.max}</strong><span>Максимальный вес</span></div>
          </div>
          <h2>Личность</h2>
          <div class="portrait-box"></div>
        </div>
        <div>
          <h2>Происхождение и внешность</h2>
          <div class="line-table"><b>Внешность / личность</b><p>${esc(sh.biography || '—')}</p></div>
          <h2>Действия и занятия</h2>
          ${biographyActions || '<div class="line-table">Действия не добавлены</div>'}
          <h2>Свободные и ответные действия</h2>
          ${freeActions || '<div class="line-table">Действия не добавлены</div>'}
          <h2>Состояния и баффы</h2>
          ${[...state.conditions.map(c => `Состояние: ${c.name}`), ...state.buffs.map(b => `Бафф: ${b.name}${b.effect ? ' — ' + b.effect : ''}`)].map(v => `<div class="weapon-row">${esc(v)}</div>`).join('') || '<div class="weapon-row">Нет состояний и баффов</div>'}
          <h2>Заметки кампании</h2>
          <div class="line-table"><p>${esc(sh.campaignNotes || state.notes || '—')}</p></div>
        </div>
      </div>
    </section>

    <section class="sheet-page">
      <div class="sheet-head"><div class="sheet-title-row"><h1 class="sheet-title">Заклинания и ритуалы</h1><div class="sheet-brand">${esc(state.name || 'Персонаж')} · ур. ${state.level}</div></div></div>
      <div class="two-col">
        <div>
          <h2>Магические параметры</h2>
          <div class="stat-grid">
            <div class="stat-card"><strong>${r.tradition || '—'}</strong><span>Традиция</span></div>
            <div class="stat-card"><strong>${r.spellDC ?? '—'}</strong><span>СЛ заклинаний</span></div>
            <div class="stat-card"><strong>${r.spellAttack ?? '—'}</strong><span>Атака заклинанием</span></div>
            <div class="stat-card"><strong>${r.focus}</strong><span>Фокусные очки</span></div>
          </div>
          <h2>Ячейки заклинаний</h2>
          <div class="circle-row">${slots || '<span>Ячейки не рассчитаны</span>'}</div>
          <h2>Заклинания</h2>
          <table><thead><tr><th>Название</th><th>Тип</th><th>Круг</th><th>Действия</th></tr></thead><tbody>${spellRows || '<tr><td colspan="4">Заклинания не выбраны</td></tr>'}</tbody></table>
        </div>
        <div>
          <h2>Фокусы</h2>
          ${selectedSpells.filter(s => s.type === 'focus').map(s => `<div class="line-table"><b>${esc(s.name)}</b><span>Круг ${esc(s.level)}</span><p>${esc(s.desc || '')}</p></div>`).join('') || '<div class="line-table">Фокусы не выбраны</div>'}
          <h2>Ритуалы</h2>
          <table><thead><tr><th>Название</th><th>Круг</th><th>Цена</th></tr></thead><tbody>${ritualRows || '<tr><td colspan="3">Ритуалы не добавлены</td></tr>'}</tbody></table>
          <h2>Фокальная подготовка</h2>
          <div class="line-table"><b>Пункты фокуса</b><span>${r.focus} из ${r.focus}</span></div>
        </div>
      </div>
    </section>
  </div>`;
}

function exportStatBlock() {
  const text = statBlockText();
  openModal({
    title: 'Export Stat Block',
    body: `<textarea id="stat-text" style="min-height:12rem;">${esc(text)}</textarea>`,
    buttons: [
      { label: 'Закрыть', cls: '' },
      { label: 'Скачать .txt', cls: 'btn-primary', action: () => { downloadFile(`statblock_${(state.name || 'char')}.txt`, text, 'text/plain'); } }
    ]
  });
}

function shareLink() {
  const payload = btoa(unescape(encodeURIComponent(JSON.stringify({ ...state, id: undefined }))));
  const url = `${location.origin}${location.pathname}#char=${payload}`;
  openModal({
    title: 'Share character by link',
    body: `<p class="hint">Ссылка содержит данные персонажа в закодированном виде.</p>
      <label class="field"><span>Ссылка</span><input type="text" id="share-url" value="${esc(url)}" readonly></label>`,
    buttons: [
      { label: 'Закрыть', cls: '' },
      { label: 'Скопировать', cls: 'btn-primary', action: () => {
        const el = $('share-url'); el.select();
        try { document.execCommand('copy'); showToast('Ссылка скопирована.'); } catch (e) { showToast('Скопируйте ссылку вручную.', true); }
        return false;
      } }
    ]
  });
}

function exportJson() {
  downloadFile(`character_${(state.name || 'char')}.json`, JSON.stringify(state, null, 2), 'application/json');
  showToast('JSON-файл сохранён.');
}

function downloadFile(name, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

function printHtml(inner) {
  const w = window.open('', '_blank');
  if (!w) { showToast('Всплывающее окно заблокировано. Разрешите всплывающие окна.', true); return; }
  w.document.write(`<html lang="ru"><head><meta charset="utf-8"><title>Печать</title>
    <style>body{font-family:Georgia,serif;color:#2b2118;padding:24px;}h1{color:#6b1f2a;}</style></head><body>${inner}</body></html>`);
  w.document.close(); w.focus(); w.print();
}

function printSection() {
  const tab = document.querySelector('.view.is-active').dataset.tab;
  const view = document.querySelector(`.view[data-tab="${tab}"]`);
  const others = [...document.querySelectorAll('.view')].filter(v => v !== view);
  others.forEach(v => { v.dataset.prevDisplay = v.style.display; v.style.display = 'none'; });
  window.print();
  others.forEach(v => { v.style.display = v.dataset.prevDisplay || ''; });
}

function printSheet() {
  setTab('sheet');
  const w = window.open('', '_blank', 'noopener,noreferrer');
  if (!w) {
    showToast('Окно печати заблокировано. Разрешите всплывающие окна и повторите.', true);
    return;
  }
  const safeTitle = (state.name || 'Персонаж').replace(/[<>&"]/g, '');
  w.document.write(`<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><title>${esc(safeTitle)}</title>
    <style>
      @page { size: A4 portrait; margin: 12mm; }
      body { font-family: Georgia, 'Times New Roman', serif; color: #2b2118; background: #fff; }
    </style></head><body>${buildSheetHtml()}</body></html>`);
  w.document.close();
  w.focus();
  w.print();
}

function aboutApp() {
  openModal({
    title: 'О приложении',
    body: `<p><b>Конструктор персонажа</b> — учебный инструмент по Pathfinder 2e (только Remaster).</p>
      <div class="notice-block">
        <p>Данные хранятся локально в браузере (localStorage) и не отправляются на сервер.</p>
        <p>Моделируется 1 уровень по книге: повышения характеристик, владения, КБ, спасброски, навыки, фокусы. Часть эффектов черт учитывается как текстовая запись.</p>
        <p>Экспорт листа использует встроенную печать браузера. В диалоге печати выберите «Сохранить как PDF»; интернет не требуется.</p>
        <p>Проект не аффилирован с Paizo. Pathfinder и PF2e — товарные знаки Paizo Inc.</p>
      </div>`,
    buttons: [{ label: 'Понятно', cls: 'btn-primary' }]
  });
}

// ======================================================
// Подтверждение удаления
// ======================================================
function confirmDelete(text, onYes) {
  openModal({
    title: 'Подтверждение',
    body: `<p>${esc(text)}</p>`,
    buttons: [
      { label: 'Отмена', cls: '' },
      { label: 'Удалить', cls: 'btn-danger', action: () => { onYes(); } }
    ]
  });
}

// ======================================================
// Общий рендер
// ======================================================
function renderAll() {
  renderTopbar();
  syncBuildControls();
  renderKeyAbility();
  renderBgBoostChoice();
  renderHeritage();
  renderAncestryDesc();
  renderAbilityCards();
  renderModifiers();
  renderChoices();
  renderFeatPicker();
  renderSpellPicker();
  renderSkillPicker();
  renderAbout();
  renderDefense();
  renderOffense();
  renderGear();
  renderSkillsView();
  renderSpellsView();
  renderPets();
  renderFeatsView();
  ensureSheet();
  renderSheet();
}

function refresh() {
  renderAll();
  saveStore();
}

// ======================================================
// Инициализация и обработчики
// ======================================================
function handleHashImport() {
  const m = location.hash.match(/#char=(.+)$/);
  if (!m) return;
  try {
    const data = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
    // Ссылка не содержит id — подставляем временный, чтобы проверить схему.
    const candidate = Object.assign({ id: 'imported' }, data);
    const check = validateCharacter(candidate);
    if (!check.valid) {
      history.replaceState(null, '', location.pathname);
      showToast('Ссылка содержит некорректные данные персонажа.', true);
      return;
    }
    const c = migrateCharacter(candidate);
    c.id = uid(); c.rev = 1;
    characters[c.id] = c; state = c;
    if (!storeHadErrors) saveStore();
    history.replaceState(null, '', location.pathname);
    showToast('Персонаж загружен из ссылки.');
  } catch (e) { showToast('Не удалось загрузить персонажа из ссылки.', true); }
}

function init() {
  initSelects();
  loadStore();
  handleHashImport();
  if (!storeHadErrors) saveStore();

  $('build-name').addEventListener('input', (e) => { state.name = e.target.value; renderTopbar(); saveStore(); });
  $('build-level').addEventListener('change', (e) => { state.level = clampLevel(Math.min(e.target.value, characterLevelLimit(state.cls))); e.target.value = state.level; refresh(); });
  $('build-cls').addEventListener('change', (e) => {
    const before = [...state.feats];
    state.cls = e.target.value; state.classKeyAbility = null; state.choices = {}; state.trainedSkills = [];
    // Классы без таблицы прогрессии считаются только на 1 уровне: не даём
    // уровню остаться выше предела нового класса после его смены.
    state.level = clampLevel(Math.min(state.level, characterLevelLimit(state.cls)));
    refresh();
    const dropped = before.filter(id => !state.feats.includes(id));
    showToast(dropped.length ? `Смена класса: сброшены недоступные черты (${dropped.map(id => (FEATS.find(f => f.id === id) || {}).name).filter(Boolean).join(', ')}).` : 'Смена класса: выбор навыков сброшен.');
  });
  $('build-anc').addEventListener('change', (e) => {
    state.anc = e.target.value;
    const n = (BOOST_RULES.ancestryBoosts[state.anc].boosts || []).filter(b => b === 'any').length;
    const kept = Object.keys(state.ancestryFree).filter(k => state.ancestryFree[k]).slice(0, n);
    state.ancestryFree = {}; kept.forEach(k => { state.ancestryFree[k] = true; });
    const before = [...state.feats];
    refresh();
    const dropped = before.filter(id => !state.feats.includes(id));
    if (dropped.length) showToast(`Смена народа: сброшены родовые черты: ${dropped.map(id => (FEATS.find(f => f.id === id) || {}).name).filter(Boolean).join(', ')}.`);
  });
  $('build-bg').addEventListener('change', (e) => { state.bg = e.target.value; state.bgBoostChoice = null; state.bgFree = null; refresh(); });
  $('alt-ancestry').addEventListener('change', (e) => { state.altAncestry = e.target.checked; refresh(); });
  $('versatile-heritage').addEventListener('change', (e) => { state.versatileHeritage = e.target.checked; refresh(); });
  $('build-heritage').addEventListener('change', (e) => { state.heritage = e.target.value; refresh(); });

  $('about-notes').addEventListener('input', (e) => {
    state.notes = e.target.value; saveStore();
    $('about-notes-status').textContent = 'Сохранено ' + new Date().toLocaleTimeString();
  });

  ['pp', 'gp', 'sp', 'cp'].forEach(c => {
    $('coin-' + c).addEventListener('input', (e) => { state.currency[c] = Math.max(0, num(e.target.value, 0)); saveStore(); });
  });

  $('add-condition').onclick = addCondition;
  $('add-buff').onclick = addBuff;
  $('add-weapon').onclick = addWeapon;
  $('view-actions').onclick = viewActions;
  $('add-gear').onclick = () => addGear('gear');
  $('add-container').onclick = () => addGear('container');
  $('add-formula').onclick = () => addGear('formula');
  $('restore-slots').onclick = () => { state.spellSlotsUsed = {}; refresh(); showToast('Все ячейки заклинаний восстановлены.'); };
  $('add-ritual').onclick = addRitual;
  $('add-pet').onclick = addPet;

  document.querySelectorAll('[data-goto]').forEach(b => { b.onclick = () => setTab(b.dataset.goto); });
  document.querySelectorAll('.tab').forEach(t => { t.onclick = () => setTab(t.dataset.tab); });

  $('save-btn').onclick = openSaveDialog;
  $('menu-btn').onclick = (e) => { e.stopPropagation(); const m = $('app-menu'); m.hidden = !m.hidden; $('menu-btn').setAttribute('aria-expanded', String(!m.hidden)); };
  document.addEventListener('click', (e) => { const m = $('app-menu'); if (!m.hidden && !m.contains(e.target) && e.target.id !== 'menu-btn') { m.hidden = true; $('menu-btn').setAttribute('aria-expanded', 'false'); } });
  $('app-menu').addEventListener('click', (e) => {
    const a = e.target.closest('[data-action]'); if (!a) return;
    $('app-menu').hidden = true;
    const action = a.dataset.action;
    if (action === 'new') { const c = newCharacter({}); characters[c.id] = c; state = c; saveStore(); refresh(); showToast('Создан новый персонаж.'); }
    if (action === 'save') openSaveDialog();
    if (action === 'wizard') openWizard();
    if (action === 'characters') openCharacters();
    if (action === 'export') openExport();
    if (action === 'print') window.print();
    if (action === 'print-section') printSection();
    if (action === 'about-app') aboutApp();
  });

  $('modal-close').onclick = closeModal;
  $('modal-overlay').addEventListener('click', (e) => { if (e.target.id === 'modal-overlay') closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('modal-overlay').hidden) closeModal(); });

  let savedView = 'build';
  try { savedView = localStorage.getItem(STORE.view) || 'build'; } catch (e) { /* ignore */ }
  setTab(document.querySelector(`.tab[data-tab="${savedView}"]`) ? savedView : 'build');

  import('./src/character.mjs').then((core) => {
    window.CharacterSheetCore = core;
    renderSheet();
  }).catch(() => {
    // Приложение продолжает работать на встроенном листе и текущем engine.js.
  });
}

init();
