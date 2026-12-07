// Rutina semanal, biblioteca de ejercicios y rutinas de cardio (todas editables).
import { db, uid } from './db.js';
import { S, savePlan, saveRoutines, saveExercise, saveCardio, estimateMinutes, planItemTargets, lastPerformance, recommendation, strengthHistory,
  routineMinutes, activeSession, saveSession, autoSets } from './store.js';
import { ICONS, $, $$, esc, toast, modal, confirmDialog, fmtNum, fmtDate, lineChart, num } from './ui.js';
import { exerciseSVG, cardioSVG } from './figures.js';
import { GROUPS, DAY_NAMES, DEFAULT_PLAN, DEFAULT_EXERCISES, DEFAULT_CARDIO, DEFAULT_ROUTINES } from './data.js';
import { startToday, startRoutine, segmentsTable } from './workout.js';
import { W, V, weightText } from './units.js';

let tab = 'week';
const chev = ICONS.chevR.replace('<svg', '<svg class="chev"');
const TYPE_LABEL = { strength: 'Fuerza + cardio', walk: 'Cardio / caminata', rest: 'Descanso' };

export function viewPlan(root) {
  const pt = sessionStorage.getItem('planTab'); if (pt) { tab = pt; sessionStorage.removeItem('planTab'); }
  root.innerHTML = `<section class="view">
    <div class="topbar"><div><div class="eyebrow">Tu plan</div><h1>Rutina</h1></div></div>
    <div class="seg" id="ptabs">
      <button data-t="week" class="${tab === 'week' ? 'on' : ''}">Semana</button>
      <button data-t="routines" class="${tab === 'routines' ? 'on' : ''}">Rutinas</button>
      <button data-t="lib" class="${tab === 'lib' ? 'on' : ''}">Ejercicios</button>
      <button data-t="cardio" class="${tab === 'cardio' ? 'on' : ''}">Cardio</button>
    </div>
    <div id="pbody"></div>
  </section>`;
  $('#ptabs', root).addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; viewPlan(root); } });
  const body = $('#pbody', root);
  if (tab === 'week') weekTab(body);
  else if (tab === 'routines') routinesTab(body);
  else if (tab === 'lib') libTab(body);
  else cardioTab(body);
}

function weekTab(el) {
  el.innerHTML = `<div class="stack">
    ${S.plan.days.map(d => {
      const exNames = d.exercises.map(x => S.exercises[x.exId]?.name).filter(Boolean);
      return `<a class="card" href="#/plan/day/${d.dow}" style="text-decoration:none;color:inherit">
        <div class="row between"><div><div class="eyebrow">${DAY_NAMES[d.dow]}</div><h3>${esc(d.title)}</h3></div>
        ${d.type !== 'rest' ? `<span class="tag">~${estimateMinutes(d)} min</span>` : `<span class="tag gold">Descanso</span>`}</div>
        ${exNames.length ? `<p class="muted" style="margin-top:6px">${esc(exNames.join(' · '))}</p>` : ''}
        ${d.cardio && S.cardio[d.cardio.routineId] ? `<p class="muted">+ ${esc(S.cardio[d.cardio.routineId].name)}</p>` : ''}
      </a>`;
    }).join('')}
    <p class="muted">La duración incluye 3 min de calentamiento, series, descansos y cardio. Semanas 1–2: 2 series; desde la semana 3: 3 series (${autoSets()} esta semana).</p>
    <button class="btn ghost block" id="restore">Restaurar la rutina original</button>
  </div>`;
  $('#restore', el).onclick = async () => {
    if (!(await confirmDialog('¿Restaurar la rutina semanal original? Tus registros no se borran.', 'Restaurar'))) return;
    S.plan = JSON.parse(JSON.stringify(DEFAULT_PLAN));
    for (const e of DEFAULT_EXERCISES) if (!S.exercises[e.id]) await saveExercise({ ...e });
    for (const c of DEFAULT_CARDIO) if (!S.cardio[c.id]) await saveCardio(JSON.parse(JSON.stringify(c)));
    await savePlan(); toast('Rutina restaurada'); weekTab(el);
  };
}

// ---------- Lista de ejercicios editable (días y rutinas) ----------
function itemsHTML(items) {
  if (!items.length) return '<p class="muted">Aún no hay ejercicios. Añade los que quieras.</p>';
  return `<div class="list">${items.map((it, k) => {
    const ex = S.exercises[it.exId]; if (!ex) return '';
    const t = planItemTargets(it);
    return `<div class="item" style="cursor:default" data-k="${k}">
      <div class="thumb">${exerciseSVG(ex.id, { animate: false, small: true })}</div>
      <div class="grow"><div class="title">${esc(ex.name)}</div>
        <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap">
          <select data-f="sets" style="min-height:38px;padding:4px 10px;font-size:14px;width:auto">
            <option value="">Auto (${t.sets})</option>${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${it.sets === n ? 'selected' : ''}>${n} series</option>`).join('')}
          </select>
          <input data-f="reps" type="text" value="${esc(it.reps || '')}" placeholder="${esc(ex.reps)}" style="min-height:38px;padding:4px 10px;font-size:14px;width:76px">
          <span class="muted">${ex.type === 'time' ? 's' : 'rep'}${ex.perSide ? ' por lado' : ''}</span>
        </div></div>
      <div class="stack" style="gap:2px">
        <button class="icon-btn" style="width:34px;height:34px;box-shadow:none" data-a="up" aria-label="Subir">${ICONS.up}</button>
        <button class="icon-btn" style="width:34px;height:34px;box-shadow:none" data-a="down" aria-label="Bajar">${ICONS.down}</button>
        <button class="icon-btn" style="width:34px;height:34px;box-shadow:none;color:var(--danger)" data-a="del" aria-label="Quitar">${ICONS.trash}</button>
      </div></div>`;
  }).join('')}</div>`;
}
function bindItems(box, items, save, draw) {
  if (!box) return;
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const k = +b.closest('[data-k]').dataset.k, a = b.dataset.a;
    if (a === 'up' && k > 0) [items[k - 1], items[k]] = [items[k], items[k - 1]];
    if (a === 'down' && k < items.length - 1) [items[k + 1], items[k]] = [items[k], items[k + 1]];
    if (a === 'del') items.splice(k, 1);
    save(); draw();
  });
  box.addEventListener('change', e => {
    const f = e.target.closest('[data-f]'); if (!f) return;
    const it = items[+f.closest('[data-k]').dataset.k];
    if (f.dataset.f === 'sets') it.sets = f.value ? +f.value : null;
    else it.reps = f.value.trim() || null;
    save(); draw();
  });
}
const copyItems = arr => arr.filter(x => S.exercises[x.exId]).map(x => ({ exId: x.exId, sets: x.sets ?? null, reps: x.reps ?? null }));
const cardioOptions = sel => `<option value="">Sin cardio</option>${Object.values(S.cardio).map(c => `<option value="${c.id}" ${sel === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}`;

// Pregunta si reemplazar o añadir cuando el destino ya tiene ejercicios.
function askMerge(hasItems, what) {
  if (!hasItems) return Promise.resolve('replace');
  return new Promise(res => {
    const m = modal(`<h3>${esc(what)}</h3><p class="muted">Ya tiene ejercicios. ¿Qué prefieres?</p>
      <button class="btn block" data-m="append" style="margin-bottom:8px">${ICONS.plus} Añadir a los que ya tiene</button>
      <button class="btn ghost block" data-m="replace" style="margin-bottom:8px">Reemplazarlos</button>
      <button class="btn ghost block" data-m="">Cancelar</button>`, { onClose: () => res(null) });
    m.el.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { res(b.dataset.m || null); m.close(); } });
  });
}
function applyRoutine(target, r, mode) {
  const add = copyItems(r.exercises);
  if (mode === 'replace') { target.exercises = add; target.cardio = r.cardio ? { ...r.cardio } : null; }
  else { target.exercises.push(...add); if (!target.cardio && r.cardio) target.cardio = { ...r.cardio }; }
}

// ---------- Editar un día ----------
export function viewDay(root, dow) {
  const d = S.plan.days.find(x => x.dow === dow);
  const save = async () => { await savePlan(); };
  const draw = () => {
    root.innerHTML = `<section class="view">
      <button class="back" onclick="location.hash='#/plan'">${ICONS.chevL} Rutina</button>
      <div class="eyebrow">${DAY_NAMES[dow]}</div>
      <label class="field">Nombre del día<input type="text" id="d-title" value="${esc(d.title)}"></label>
      <div class="seg" id="d-type">${Object.entries(TYPE_LABEL).map(([k, l]) => `<button data-v="${k}" class="${d.type === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${d.type !== 'rest' ? `
      <div class="card"><div class="card-title"><h3>Ejercicios</h3><span class="tag">~${estimateMinutes(d)} min</span></div>
        <div id="d-items">${itemsHTML(d.exercises)}</div>
        <div class="grid2" style="margin-top:10px">
          <button class="btn ghost small" id="d-add">${ICONS.plus} Ejercicios</button>
          <button class="btn ghost small" id="d-load">${ICONS.plus} Una rutina</button>
        </div>
      </div>
      <div class="card stack"><h3>Cardio</h3><select id="d-cardio">${cardioOptions(d.cardio?.routineId)}</select></div>
      <button class="btn block big" id="d-start">${ICONS.play} Entrenar esta rutina ahora</button>
      ${d.exercises.length ? '<button class="btn ghost block" id="d-saveas">Guardar como rutina en «Mis rutinas»</button>' : ''}`
      : `<p class="muted">Día de recuperación. Puedes registrar sauna y bienestar.</p>
      <button class="btn ghost block" id="d-load">${ICONS.plus} Poner una rutina este día</button>`}
      <button class="btn ghost block" id="d-swap">${ICONS.swap} Intercambiar con otro día</button>
    </section>`;
    bind();
  };
  const bind = () => {
    $('#d-title', root).onchange = e => { d.title = e.target.value.trim() || d.title; save(); };
    $('#d-type', root).addEventListener('click', e => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      d.type = b.dataset.v;
      if (d.type === 'rest') { d.exercises = []; d.cardio = null; if (!/descanso/i.test(d.title)) d.title = 'Descanso'; }
      if (d.type === 'walk' && !d.cardio) d.cardio = { routineId: 'walk30' };
      save(); draw();
    });
    bindItems($('#d-items', root), d.exercises, save, draw);
    $('#d-add', root) && ($('#d-add', root).onclick = () => pickExercise(ids => { ids.forEach(exId => d.exercises.push({ exId, sets: null, reps: null })); save(); draw(); }));
    $('#d-load', root).onclick = () => pickRoutine(async r => {
      const mode = await askMerge(d.type !== 'rest' && d.exercises.length > 0, `Usar «${r.name}» el ${DAY_NAMES[dow].toLowerCase()}`);
      if (!mode) return;
      if (d.type === 'rest') { d.type = 'strength'; d.exercises = []; }
      if (mode === 'replace') d.title = r.name;
      applyRoutine(d, r, mode); await save(); toast(mode === 'replace' ? 'Rutina cargada' : 'Ejercicios añadidos'); draw();
    });
    $('#d-cardio', root) && ($('#d-cardio', root).onchange = e => { d.cardio = e.target.value ? { routineId: e.target.value } : null; save(); draw(); });
    $('#d-start', root) && ($('#d-start', root).onclick = () => {
      if (activeSession()) { toast('Ya tienes un entrenamiento en curso'); location.hash = '#/workout'; return; }
      startToday(dow);
    });
    $('#d-saveas', root) && ($('#d-saveas', root).onclick = async () => {
      const r = { id: 'u' + uid(), name: d.title, desc: '', exercises: copyItems(d.exercises), cardio: d.cardio ? { ...d.cardio } : null };
      S.routines.push(r); await saveRoutines(); toast('Guardada en «Mis rutinas»'); location.hash = `#/routine/${r.id}`;
    });
    $('#d-swap', root).onclick = () => {
      const m = modal(`<h3>Intercambiar ${DAY_NAMES[dow]} con…</h3><div class="list">${S.plan.days.filter(x => x.dow !== dow).map(x => `<button class="item" data-d="${x.dow}"><div class="grow"><div class="title">${DAY_NAMES[x.dow]}</div><div class="sub">${esc(x.title)}</div></div></button>`).join('')}</div>`);
      m.el.addEventListener('click', async e => {
        const b = e.target.closest('[data-d]'); if (!b) return;
        const o = S.plan.days.find(x => x.dow === +b.dataset.d);
        for (const key of ['type', 'title', 'exercises', 'cardio']) [d[key], o[key]] = [o[key], d[key]];
        await save(); m.close(); toast(`${DAY_NAMES[dow]} ⇄ ${DAY_NAMES[o.dow]}`); draw();
      });
    };
  };
  draw();
}

// Selector de ejercicios: búsqueda, filtro por grupo y selección múltiple.
function pickExercise(cb) {
  const sel = [];
  let q = '', g = '';
  const m = modal(`<h3>Añadir ejercicios</h3>
    <input type="search" id="pk-q" placeholder="Buscar (ej. tríceps, liga, glúteo)" style="margin-bottom:8px">
    <div class="chips" id="pk-g"><button data-g="" class="chip on">Todos</button>${Object.entries(GROUPS).map(([k, l]) => `<button data-g="${k}" class="chip">${l.split(':')[0]}</button>`).join('')}</div>
    <div id="pk-list" style="margin-top:8px"></div>
    <div class="pk-bar"><button class="btn block" id="pk-ok" disabled>Elige ejercicios</button></div>`);
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const list = () => {
    const nq = norm(q);
    const exs = Object.values(S.exercises).filter(e => (!g || e.group === g) &&
      (!nq || norm([e.name, e.equipment, ...(e.muscles || []), GROUPS[e.group] || ''].join(' ')).includes(nq)));
    $('#pk-list', m.el).innerHTML = exs.length ? Object.entries(GROUPS).map(([gk, l]) => {
      const xs = exs.filter(e => e.group === gk); if (!xs.length) return '';
      return `<div class="eyebrow" style="margin-top:8px">${l}</div><div class="list">${xs.map(e => {
        const n = sel.filter(x => x === e.id).length;
        return `<button class="item${n ? ' picked' : ''}" data-id="${e.id}"><div class="thumb">${exerciseSVG(e.id, { animate: false, small: true })}</div><div class="grow"><div class="title">${esc(e.name)}</div><div class="sub">${esc(e.equipment || '')}</div></div><span class="pk-n">${n ? '✓' : '+'}</span></button>`;
      }).join('')}</div>`;
    }).join('') : '<p class="muted">Nada coincide. Puedes crear un ejercicio personalizado en la pestaña Ejercicios.</p>';
    const ok = $('#pk-ok', m.el);
    ok.disabled = !sel.length;
    ok.textContent = sel.length ? `Añadir ${sel.length} ejercicio${sel.length > 1 ? 's' : ''}` : 'Elige ejercicios';
  };
  $('#pk-q', m.el).addEventListener('input', e => { q = e.target.value; list(); });
  $('#pk-g', m.el).addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; g = b.dataset.g; $$('#pk-g .chip', m.el).forEach(c => c.classList.toggle('on', c === b)); list(); });
  $('#pk-list', m.el).addEventListener('click', e => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    const i = sel.indexOf(b.dataset.id);
    if (i >= 0) sel.splice(i, 1); else sel.push(b.dataset.id);
    list();
  });
  $('#pk-ok', m.el).onclick = () => { m.close(); cb(sel.slice()); };
  list();
}

function routineCard(r, attrs = `href="#/routine/${r.id}"`, tag = 'a') {
  const names = r.exercises.map(x => S.exercises[x.exId]?.name).filter(Boolean);
  const c = r.cardio && S.cardio[r.cardio.routineId];
  return `<${tag} class="card" ${attrs} style="text-decoration:none;color:inherit;display:block;text-align:left;width:100%">
    <div class="row between"><h3>${esc(r.name)}</h3><span class="tag">~${estimateMinutes({ ...r, type: 'strength' })} min</span></div>
    <p class="muted" style="margin-top:6px">${names.length ? esc(names.join(' · ')) : 'Sin ejercicios'}</p>
    ${c ? `<p class="muted">+ ${esc(c.name)}</p>` : ''}</${tag}>`;
}
function pickRoutine(cb, excludeId) {
  const mine = S.routines.filter(r => !r.builtin && r.id !== excludeId), pre = S.routines.filter(r => r.builtin && r.id !== excludeId);
  const m = modal(`<h3>Elegir rutina</h3>
    ${mine.length ? `<div class="eyebrow">Mis rutinas</div><div class="stack">${mine.map(r => routineCard(r, `data-r="${r.id}"`, 'button')).join('')}</div>` : ''}
    <div class="eyebrow" style="margin-top:10px">Prediseñadas</div><div class="stack">${pre.map(r => routineCard(r, `data-r="${r.id}"`, 'button')).join('')}</div>`);
  m.el.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { m.close(); cb(S.routines.find(r => r.id === b.dataset.r)); } });
}

// ---------- Rutinas (prediseñadas y propias) ----------
function routinesTab(el) {
  const mine = S.routines.filter(r => !r.builtin), pre = S.routines.filter(r => r.builtin);
  el.innerHTML = `<div class="stack">
    <p class="muted">Elige una rutina hecha, combínala con otras o crea la tuya. Toca una rutina para editarla, entrenarla o ponerla en un día de la semana.</p>
    <button class="btn block" id="r-new">${ICONS.plus} Crear mi rutina</button>
    <h2 style="margin-top:6px">Mis rutinas</h2>
    ${mine.length ? mine.map(r => routineCard(r)).join('') : '<p class="muted">Todavía no tienes rutinas propias. Crea una desde cero, duplica una prediseñada o guarda un día de tu semana como rutina.</p>'}
    <h2 style="margin-top:6px">Prediseñadas</h2>
    ${pre.map(r => routineCard(r)).join('')}
  </div>`;
  $('#r-new', el).onclick = async () => {
    const r = { id: 'u' + uid(), name: 'Mi rutina', desc: '', exercises: [], cardio: null };
    S.routines.push(r); await saveRoutines(); location.hash = `#/routine/${r.id}`;
  };
}

export function viewRoutine(root, id) {
  const r = S.routines.find(x => x.id === id);
  if (!r) { root.innerHTML = '<section class="view"><div class="card">Rutina no encontrada.</div></section>'; return; }
  const save = () => saveRoutines();
  const orig = DEFAULT_ROUTINES.find(x => x.id === r.id);
  const draw = () => {
    root.innerHTML = `<section class="view">
      <button class="back" onclick="location.hash='#/plan'">${ICONS.chevL} Rutinas</button>
      <div class="eyebrow">${r.builtin ? 'Rutina prediseñada' : 'Mi rutina'}</div>
      <label class="field">Nombre<input type="text" id="r-name" value="${esc(r.name)}"></label>
      <label class="field">Notas (calentamiento, indicaciones…)<textarea id="r-desc" rows="2">${esc(r.desc || '')}</textarea></label>
      <div class="card"><div class="card-title"><h3>Ejercicios</h3><span class="tag">~${estimateMinutes({ ...r, type: 'strength' })} min</span></div>
        <div id="r-items">${itemsHTML(r.exercises)}</div>
        <div class="grid2" style="margin-top:10px">
          <button class="btn ghost small" id="r-add">${ICONS.plus} Ejercicios</button>
          <button class="btn ghost small" id="r-mix">${ICONS.plus} Otra rutina</button>
        </div>
      </div>
      <div class="card stack"><h3>Cardio</h3><select id="r-cardio">${cardioOptions(r.cardio?.routineId)}</select></div>
      <button class="btn block big" id="r-start" ${r.exercises.length || r.cardio ? '' : 'disabled'}>${ICONS.play} Entrenar ahora</button>
      <button class="btn block" id="r-assign">${ICONS.calendar || ''} Ponerla en un día de la semana</button>
      <button class="btn ghost block" id="r-dup">Duplicar</button>
      ${orig ? '<button class="btn ghost block" id="r-restore">Restaurar la versión original</button>' : ''}
      <button class="btn danger block" id="r-del">Eliminar rutina</button>
    </section>`;
    bind();
  };
  const bind = () => {
    $('#r-name', root).onchange = e => { r.name = e.target.value.trim() || r.name; save(); };
    $('#r-desc', root).onchange = e => { r.desc = e.target.value.trim(); save(); };
    bindItems($('#r-items', root), r.exercises, save, draw);
    $('#r-add', root).onclick = () => pickExercise(ids => { ids.forEach(exId => r.exercises.push({ exId, sets: null, reps: null })); save(); draw(); });
    $('#r-mix', root).onclick = () => pickRoutine(async o => {
      const mode = await askMerge(r.exercises.length > 0, `Combinar con «${o.name}»`);
      if (!mode) return;
      applyRoutine(r, o, mode); await save(); toast('Ejercicios añadidos'); draw();
    }, r.id);
    $('#r-cardio', root).onchange = e => { r.cardio = e.target.value ? { routineId: e.target.value } : null; save(); draw(); };
    $('#r-start', root).onclick = () => startRoutine(r);
    $('#r-assign', root).onclick = () => {
      const m = modal(`<h3>¿Qué día?</h3><div class="list">${S.plan.days.map(x => `<button class="item" data-d="${x.dow}"><div class="grow"><div class="title">${DAY_NAMES[x.dow]}</div><div class="sub">${esc(x.title)}</div></div></button>`).join('')}</div>`);
      m.el.addEventListener('click', async e => {
        const b = e.target.closest('[data-d]'); if (!b) return;
        m.close();
        const d = S.plan.days.find(x => x.dow === +b.dataset.d);
        const mode = await askMerge(d.type !== 'rest' && d.exercises.length > 0, `${DAY_NAMES[d.dow]}: ${d.title}`);
        if (!mode) return;
        if (d.type === 'rest') { d.type = 'strength'; d.exercises = []; }
        if (mode === 'replace') d.title = r.name;
        applyRoutine(d, r, mode); await savePlan();
        toast(`Lista para el ${DAY_NAMES[d.dow].toLowerCase()}`);
      });
    };
    $('#r-dup', root).onclick = async () => {
      const c = { id: 'u' + uid(), name: r.name + ' (mi versión)', desc: r.desc || '', exercises: copyItems(r.exercises), cardio: r.cardio ? { ...r.cardio } : null };
      S.routines.push(c); await save(); toast('Copia creada en «Mis rutinas»'); location.hash = `#/routine/${c.id}`;
    };
    $('#r-restore', root) && ($('#r-restore', root).onclick = async () => {
      if (!(await confirmDialog('¿Volver a la versión original de esta rutina? Se perderán tus cambios en ella.', 'Restaurar'))) return;
      Object.assign(r, JSON.parse(JSON.stringify(orig)), { builtin: true }); await save(); toast('Rutina restaurada'); draw();
    });
    $('#r-del', root).onclick = async () => {
      if (!(await confirmDialog(`¿Eliminar «${r.name}»? Tus entrenamientos registrados no se borran.`, 'Eliminar', true))) return;
      S.routines = S.routines.filter(x => x.id !== r.id);
      if (r.builtin) { const gone = await db.getKV('routinesRemoved', []); gone.push(r.id); await db.setKV('routinesRemoved', gone); }
      await save(); toast('Rutina eliminada'); location.hash = '#/plan';
    };
  };
  draw();
}

// ---------- Biblioteca ----------
function libTab(el) {
  const groups = {};
  Object.values(S.exercises).forEach(e => (groups[e.group] = groups[e.group] || []).push(e));
  el.innerHTML = `<div class="stack">
    ${Object.entries(GROUPS).map(([g, l]) => groups[g] ? `<div class="card"><h3 style="margin-bottom:6px">${l}</h3><div class="list">${groups[g].map(e => `
      <a class="item" href="#/ex/${e.id}" style="text-decoration:none"><div class="thumb">${exerciseSVG(e.id, { animate: false, small: true })}</div>
      <div class="grow"><div class="title">${esc(e.name)}</div><div class="sub">${esc(e.reps)} ${e.type === 'time' ? 's' : 'rep'}${e.perSide ? ' por lado' : ''} · ${esc(weightText(e.startWeight))}</div></div>${chev}</a>`).join('')}</div></div>` : '').join('')}
    <button class="btn ghost block" id="newex">${ICONS.plus} Crear ejercicio personalizado</button>
  </div>`;
  $('#newex', el).onclick = () => editExercise({ id: 'x' + uid(), name: '', group: 'arms', type: 'reps', reps: '10-12', perSide: false, muscles: [], startWeight: '', increment: 0.5, equipment: 'Mancuernas', rest: 60, steps: [], tips: '', custom: true }, true);
}

export function viewExercise(root, id) {
  const ex = S.exercises[id];
  if (!ex) { root.innerHTML = '<div class="card">Ejercicio no encontrado.</div>'; return; }
  const last = lastPerformance(id);
  const hist = strengthHistory(id);
  const isTime = ex.type === 'time';
  const chartPts = hist.filter(h => (isTime ? h.best : h.best) != null).map(h => ({ label: fmtDate(h.date, { short: true }), value: isTime ? h.best : W.show(h.best) }));
  const rec = hist.length ? Math.max(...hist.map(h => h.best || 0)) : null;
  root.innerHTML = `<section class="view">
    <button class="back" onclick="history.length>1?history.back():location.hash='#/plan'">${ICONS.chevL} Volver</button>
    <div class="fig-wrap">${exerciseSVG(id)}</div>
    <div class="fig-note">Ilustración esquemática del movimiento (posición inicial ↔ final)</div>
    <div class="row between"><h1 style="font-size:28px">${esc(ex.name)}</h1><button class="icon-btn" id="e-edit" aria-label="Editar">${ICONS.edit}</button></div>
    <div class="chips">${ex.muscles.map(m => `<span class="tag">${esc(m)}</span>`).join('')}</div>
    <div class="card">
      <div class="kv"><span>Series recomendadas</span><b>${autoSets()} (semanas 1–2: 2 · luego 3)</b></div>
      <div class="kv"><span>${isTime ? 'Tiempo' : 'Repeticiones'}</span><b>${esc(ex.reps)} ${isTime ? 's' : ''}${ex.perSide ? ' por lado' : ''}</b></div>
      <div class="kv"><span>Peso inicial orientativo</span><b>${esc(weightText(ex.startWeight))}</b></div>
      <div class="kv"><span>Descanso</span><b>${ex.rest} s</b></div>
      <div class="kv"><span>Material</span><b>${esc(ex.equipment)}</b></div>
      ${last ? `<div class="kv"><span>Última vez (${fmtDate(last.date, { short: true })})</span><b>${last.sets.filter(s => s.done).map(s => isTime ? `${s.reps}s` : `${W.show(s.weight) ?? '–'}×${s.reps ?? '–'}`).join(', ')}</b></div>` : ''}
      ${rec ? `<div class="kv"><span>Mejor marca</span><b>${isTime ? rec + ' s' : W.fmt(rec)}</b></div>` : ''}
    </div>
    <div class="hint">${ICONS.spark}<div>${esc(recommendation(ex, last))}</div></div>
    <div class="card"><h3 style="margin-bottom:8px">Cómo hacerlo</h3><ol style="margin:0;padding-left:20px">${ex.steps.map(s => `<li style="margin-bottom:6px">${esc(s)}</li>`).join('')}</ol>
      ${ex.tips ? `<p class="muted" style="margin-top:8px">${esc(ex.tips)}</p>` : ''}</div>
    <div class="card"><h3 style="margin-bottom:8px">${isTime ? 'Mejor tiempo por sesión (s)' : `Peso máximo por sesión (${W.label()})`}</h3>${lineChart(chartPts, { unit: isTime ? 's' : W.label() })}</div>
    ${hist.length ? `<div class="card"><h3 style="margin-bottom:6px">Historial</h3>${hist.slice().reverse().map(h => `<a class="kv" href="#/session/${h.sessionId}" style="text-decoration:none;color:inherit"><span>${fmtDate(h.date, { short: true })}</span><b>${h.sets.filter(s => s.done).map(s => isTime ? `${s.reps}s` : `${W.show(s.weight) ?? '–'}×${s.reps ?? '–'}`).join(', ')}</b></a>`).join('')}</div>` : ''}
  </section>`;
  $('#e-edit', root).onclick = () => editExercise(ex, false, () => viewExercise(root, id));
}

function editExercise(ex, isNew, after) {
  const m = modal(`<h3>${isNew ? 'Nuevo ejercicio' : 'Editar ejercicio'}</h3>
    <label class="field">Nombre<input type="text" id="x-name" value="${esc(ex.name)}"></label>
    <label class="field">Grupo<select id="x-group">${Object.entries(GROUPS).map(([g, l]) => `<option value="${g}" ${ex.group === g ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <div class="grid2">
      <label class="field">Tipo<select id="x-type"><option value="reps" ${ex.type === 'reps' ? 'selected' : ''}>Repeticiones</option><option value="time" ${ex.type === 'time' ? 'selected' : ''}>Tiempo (s)</option></select></label>
      <label class="field">Rango (ej. 10-12)<input type="text" id="x-reps" value="${esc(ex.reps)}"></label>
      <label class="field">Descanso (s)<input type="number" inputmode="numeric" id="x-rest" value="${ex.rest}"></label>
      <label class="field">Incremento (${W.label()})<input type="text" inputmode="decimal" id="x-inc" value="${W.step(ex.increment)}"></label>
    </div>
    <div class="switch"><span>Repeticiones/tiempo por lado</span><input type="checkbox" id="x-side" ${ex.perSide ? 'checked' : ''}></div>
    <label class="field">Peso inicial orientativo<input type="text" id="x-sw" value="${esc(ex.startWeight)}"></label>
    <label class="field">Material<input type="text" id="x-eq" value="${esc(ex.equipment)}"></label>
    <label class="field">Músculos (separados por comas)<input type="text" id="x-mus" value="${esc(ex.muscles.join(', '))}"></label>
    <label class="field">Instrucciones (una por línea)<textarea id="x-steps" rows="5">${esc(ex.steps.join('\n'))}</textarea></label>
    <label class="field">Consejo<textarea id="x-tips" rows="2">${esc(ex.tips)}</textarea></label>
    <button class="btn block" id="x-save">Guardar</button>
    ${ex.custom && !isNew ? '<button class="btn danger block" id="x-del">Eliminar ejercicio</button>' : ''}`);
  $('#x-save', m.el).onclick = async () => {
    const name = $('#x-name', m.el).value.trim();
    if (!name) { toast('Escribe un nombre'); return; }
    Object.assign(ex, {
      name, group: $('#x-group', m.el).value, type: $('#x-type', m.el).value, reps: $('#x-reps', m.el).value.trim() || '10-12',
      rest: Math.max(10, parseInt($('#x-rest', m.el).value, 10) || 60), increment: W.store(num($('#x-inc', m.el).value) ?? 0),
      perSide: $('#x-side', m.el).checked, startWeight: $('#x-sw', m.el).value.trim(), equipment: $('#x-eq', m.el).value.trim(),
      muscles: $('#x-mus', m.el).value.split(',').map(s => s.trim()).filter(Boolean),
      steps: $('#x-steps', m.el).value.split('\n').map(s => s.trim()).filter(Boolean), tips: $('#x-tips', m.el).value.trim(),
    });
    await saveExercise(ex); m.close(); toast('Ejercicio guardado');
    if (after) after(); else location.hash = `#/ex/${ex.id}`;
  };
  $('#x-del', m.el) && ($('#x-del', m.el).onclick = async () => {
    if (!(await confirmDialog(`¿Eliminar "${ex.name}"? Se quitará de la rutina; el historial se conserva.`, 'Eliminar', true))) return;
    await db.del('exercises', ex.id); delete S.exercises[ex.id];
    S.plan.days.forEach(d => { d.exercises = d.exercises.filter(x => x.exId !== ex.id); });
    S.routines.forEach(r => { r.exercises = r.exercises.filter(x => x.exId !== ex.id); });
    await savePlan(); await saveRoutines(); m.close(); location.hash = '#/plan';
  });
}

// ---------- Cardio ----------
function cardioTab(el) {
  el.innerHTML = `<div class="stack">
    ${Object.values(S.cardio).map(c => `<a class="card row" href="#/cardio/${c.id}" style="text-decoration:none;color:inherit">
      <div class="thumb">${cardioSVG(c.machine)}</div><div class="grow"><h3>${esc(c.name)}</h3><div class="muted">${routineMinutes(c.id)} min · ${c.segments.length} tramos</div></div>${chev}</a>`).join('')}
    <div class="grid2"><button class="btn ghost" data-new="treadmill">${ICONS.plus} Caminadora</button><button class="btn ghost" data-new="elliptical">${ICONS.plus} Elíptica</button></div>
  </div>`;
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-new]'); if (!b) return;
    const mach = b.dataset.new;
    const c = { id: 'c' + uid(), name: mach === 'treadmill' ? 'Mi rutina de caminadora' : 'Mi rutina de elíptica', machine: mach,
      segments: mach === 'treadmill' ? [{ from: 0, to: 5, speed: 4, incline: 0, label: 'Calentamiento' }, { from: 5, to: 15, speed: 5, incline: 4, label: 'Ritmo' }, { from: 15, to: 20, speed: 4, incline: 0, label: 'Vuelta a la calma' }]
        : [{ from: 0, to: 5, level: -2, rpm: '55–60', label: 'Calentamiento' }, { from: 5, to: 15, level: 0, rpm: '60–65', label: 'Ritmo' }, { from: 15, to: 20, level: -2, rpm: '50–55', label: 'Vuelta a la calma' }] };
    await saveCardio(c); location.hash = `#/cardio/${c.id}`;
  });
}

export function viewCardioRoutine(root, id) {
  const c = S.cardio[id];
  if (!c) { root.innerHTML = '<div class="card">Rutina no encontrada.</div>'; return; }
  let editing = false;
  const draw = () => {
    const tm = c.machine === 'treadmill', el = c.machine === 'elliptical';
    root.innerHTML = `<section class="view">
      <button class="back" onclick="location.hash='#/plan'">${ICONS.chevL} Rutina</button>
      <div class="fig-wrap" style="max-height:200px">${cardioSVG(c.machine)}</div>
      <div class="row between"><h1 style="font-size:26px">${esc(c.name)}</h1><button class="icon-btn" id="c-ed" aria-label="Editar">${editing ? ICONS.check : ICONS.edit}</button></div>
      <p class="muted">${routineMinutes(id)} minutos. ${tm ? 'La app te avisa con un sonido cuándo cambiar velocidad e inclinación.' : el ? `Niveles calculados a partir de tu nivel base (${S.settings.ellipticalBase}). Intensidad moderada: deberías poder hablar con frases cortas.` : 'Ritmo cómodo y constante.'}</p>
      ${editing ? `<label class="field">Nombre<input type="text" id="c-name" value="${esc(c.name)}"></label>
        <div class="card" style="overflow-x:auto"><table class="seg-table"><thead><tr><th>Desde</th><th>Hasta</th>${tm ? `<th>${V.label()}</th><th>%</th>` : el ? '<th>Nivel ±</th><th>RPM</th>' : ''}<th>Nota</th><th></th></tr></thead><tbody>
        ${c.segments.map((g, k) => `<tr data-k="${k}"><td><input inputmode="decimal" data-f="from" value="${g.from}"></td><td><input inputmode="decimal" data-f="to" value="${g.to}"></td>
          ${tm ? `<td><input inputmode="decimal" data-f="speed" value="${V.show(g.speed)}"></td><td><input inputmode="decimal" data-f="incline" value="${g.incline}"></td>` : el ? `<td><input inputmode="numeric" data-f="level" value="${g.level}"></td><td><input data-f="rpm" value="${esc(g.rpm || '')}"></td>` : ''}
          <td><input data-f="label" value="${esc(g.label || '')}"></td><td><button class="icon-btn" style="width:34px;height:34px;box-shadow:none;color:var(--danger)" data-del="${k}">${ICONS.trash}</button></td></tr>`).join('')}
        </tbody></table><button class="btn ghost small" id="c-add" style="margin-top:8px">${ICONS.plus} Tramo</button></div>
        ${c.machine === 'elliptical' ? '<p class="muted">“Nivel ±” es relativo a tu nivel base (ej. −2, 0, +2).</p>' : ''}` : segmentsTable(c, -1)}
      <a class="btn block big" href="#/run/${id}">${ICONS.play} Iniciar temporizador</a>
      ${!DEFAULT_CARDIO.some(d => d.id === id) ? '<button class="btn danger block" id="c-delr">Eliminar rutina</button>' : ''}
    </section>`;
    $('#c-ed', root).onclick = async () => {
      if (editing) {
        c.segments.sort((a, b) => a.from - b.from);
        await saveCardio(c); toast('Rutina guardada');
      }
      editing = !editing; draw();
    };
    if (editing) {
      $('#c-name', root).onchange = e => { c.name = e.target.value.trim() || c.name; saveCardio(c); };
      root.querySelector('tbody').addEventListener('change', e => {
        const f = e.target.closest('[data-f]'); if (!f) return;
        const g = c.segments[+f.closest('[data-k]').dataset.k];
        g[f.dataset.f] = ['label', 'rpm'].includes(f.dataset.f) ? f.value : f.dataset.f === 'speed' ? V.store(num(f.value) ?? 0) : (num(f.value) ?? 0);
        saveCardio(c);
      });
      root.querySelector('tbody').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (b) { c.segments.splice(+b.dataset.del, 1); saveCardio(c); draw(); } });
      $('#c-add', root).onclick = () => {
        const l = c.segments[c.segments.length - 1] || { to: 0 };
        c.segments.push({ ...l, from: l.to, to: l.to + 5, label: '' }); saveCardio(c); draw();
      };
    }
    $('#c-delr', root) && ($('#c-delr', root).onclick = async () => {
      if (!(await confirmDialog('¿Eliminar esta rutina de cardio?', 'Eliminar', true))) return;
      await db.del('cardio', id); delete S.cardio[id];
      S.plan.days.forEach(d => { if (d.cardio?.routineId === id) d.cardio = null; }); await savePlan();
      location.hash = '#/plan';
    });
  };
  draw();
}
