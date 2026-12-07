// Modo entrenamiento: un ejercicio a la vez, series, descanso, cardio guiado y resumen.
import { db, todayISO, uid } from './db.js';
import { S, saveSession, deleteSession, todayPlan, dayPlan, newSessionFromPlan, activeSession, sessionProgress, sessionMinutes,
  cardioMinutes, sessionVolume, lastPerformance, recommendation, sessionPRs, routineMinutes, saveSettings, estimateMinutes } from './store.js';
import { ICONS, $, $$, esc, toast, modal, confirmDialog, mmss, fmtNum, fmtDate, beep, keepAwake, unlockAudio, num } from './ui.js';
import { exerciseSVG, cardioSVG } from './figures.js';
import { DAY_NAMES, FEELINGS } from './data.js';
import { W, D, V, weightText } from './units.js';

// ---------- Iniciar ----------
export async function startToday(dow) {
  const ex = activeSession();
  if (ex) { location.hash = '#/workout'; return; }
  const day = dow ? dayPlan(dow) : todayPlan();
  if (!day || day.type === 'rest') { pickDay(); return; }
  const s = newSessionFromPlan(day);
  await saveSession(s);
  location.hash = '#/workout';
}

// Entrenar una rutina guardada (sin cambiar la semana).
export async function startRoutine(r) {
  if (activeSession()) { toast('Ya tienes un entrenamiento en curso'); location.hash = '#/workout'; return; }
  const dow = ((new Date().getDay() + 6) % 7) + 1;
  const s = newSessionFromPlan({ dow, title: r.name, type: 'strength', exercises: r.exercises, cardio: r.cardio });
  await saveSession(s);
  location.hash = '#/workout';
}

function pickDay() {
  const opts = S.plan.days.filter(d => d.type !== 'rest');
  const m = modal(`<h3>Hoy es día de descanso</h3><p class="muted">Si te apetece, puedes elegir otra rutina:</p>
    <div class="list">${opts.map(d => `<button class="item" data-dow="${d.dow}"><div class="grow"><div class="title">${esc(d.title)}</div><div class="sub">${DAY_NAMES[d.dow]} · ~${estimateMinutes(d)} min</div></div>${ICONS.chevR.replace('<svg', '<svg class="chev"')}</button>`).join('')}</div>`);
  m.el.insertAdjacentHTML('beforeend', `<button class="btn ghost block" id="pd-rt" style="margin-top:10px">Ver todas las rutinas</button>`);
  m.el.addEventListener('click', e => { const b = e.target.closest('[data-dow]'); if (b) { m.close(); startToday(+b.dataset.dow); } });
  m.el.querySelector('#pd-rt').onclick = () => { m.close(); sessionStorage.setItem('planTab', 'routines'); location.hash = '#/plan'; };
}

// ---------- Temporizador inferior (descanso / trabajo) ----------
const T = { el: null, end: 0, total: 0, iv: null, label: '', onDone: null, lastBeep: null };
function timerEl() {
  if (T.el) return T.el;
  T.el = document.createElement('div');
  T.el.className = 'timer-sheet';
  T.el.innerHTML = `<div class="inner"><div><div class="lbl" id="tm-l">Descanso</div><div class="t" id="tm-t">1:00</div></div>
    <div class="row" style="margin-left:auto;gap:8px"><button class="btn" data-t="-15">−15</button><button class="btn" data-t="15">+15</button><button class="btn" data-t="skip">Saltar</button></div></div>`;
  T.el.addEventListener('click', e => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    if (b.dataset.t === 'skip') { stopTimer(true); return; }
    T.end += (+b.dataset.t) * 1000; tick();
  });
  document.body.appendChild(T.el);
  return T.el;
}
export function startTimer(sec, label, onDone) {
  unlockAudio();
  const el = timerEl();
  T.end = Date.now() + sec * 1000; T.total = sec; T.label = label; T.onDone = onDone || null; T.lastBeep = null;
  $('#tm-l', el).textContent = label;
  el.classList.add('open'); document.body.classList.add('timer-open');
  clearInterval(T.iv); T.iv = setInterval(tick, 250); tick();
}
function tick() {
  const left = Math.ceil((T.end - Date.now()) / 1000);
  if (T.el) $('#tm-t', T.el).textContent = mmss(left);
  if (left <= 3 && left > 0 && T.lastBeep !== left) { T.lastBeep = left; beep([0], 660, S.settings.sound); }
  if (left <= 0) { beep([0, 0.35, 0.7], 990, S.settings.sound); stopTimer(true); }
}
function stopTimer(fire) {
  clearInterval(T.iv); T.iv = null;
  T.el && T.el.classList.remove('open'); document.body.classList.remove('timer-open');
  const cb = T.onDone; T.onDone = null;
  if (fire && cb) cb();
}
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/workout')) stopTimer(false); });

// ---------- Vista principal ----------
let saveTimer = null;
const queueSave = s => { clearTimeout(saveTimer); saveTimer = setTimeout(() => saveSession(s), 400); };

export async function viewWorkout(root) {
  const s = activeSession();
  if (!s) {
    root.innerHTML = `<section class="view"><button class="back" onclick="location.hash='#/'">${ICONS.chevL} Inicio</button>
      <div class="card stack"><h2>No hay un entrenamiento en curso</h2><p class="muted">Empieza la rutina de hoy o elige otra.</p>
      <button class="btn block big" id="st">${ICONS.play} Iniciar rutina de hoy</button><button class="btn ghost block" id="other">Elegir otra rutina</button></div></section>`;
    $('#st', root).onclick = () => startToday();
    $('#other', root).onclick = () => pickDayAny();
    return;
  }
  keepAwake(true);
  render(root, s);
}

function pickDayAny() {
  const opts = S.plan.days.filter(d => d.type !== 'rest');
  const m = modal(`<h3>Elige una rutina</h3><div class="list">${opts.map(d => `<button class="item" data-dow="${d.dow}"><div class="grow"><div class="title">${esc(d.title)}</div><div class="sub">${DAY_NAMES[d.dow]}</div></div></button>`).join('')}</div>`);
  m.el.insertAdjacentHTML('beforeend', `<button class="btn ghost block" id="pd-rt" style="margin-top:10px">Ver todas las rutinas</button>`);
  m.el.addEventListener('click', e => { const b = e.target.closest('[data-dow]'); if (b) { m.close(); startToday(+b.dataset.dow); } });
  m.el.querySelector('#pd-rt').onclick = () => { m.close(); sessionStorage.setItem('planTab', 'routines'); location.hash = '#/plan'; };
}

function render(root, s) {
  const i = Math.min(s.current || 0, s.items.length - 1);
  const it = s.items[i];
  const steps = s.items.map((x, k) => {
    const done = x.kind === 'ex' ? x.sets.length && x.sets.every(y => y.done) : x.done;
    return `<i class="${k === i ? 'cur' : done ? 'done' : ''}"></i>`;
  }).join('');
  const elapsed = Math.round((Date.now() - s.startedAt) / 60000);
  const isLast = i === s.items.length - 1;
  const next = s.items[i + 1];

  root.innerHTML = `<section class="view" id="wk">
    <div class="wk-head">
      <button class="icon-btn" id="w-exit" aria-label="Salir">${ICONS.x}</button>
      <div style="text-align:center"><div class="eyebrow">${i + 1} de ${s.items.length}</div><div class="muted">${esc(s.title)} · ${elapsed} min</div></div>
      <button class="icon-btn" id="w-list" aria-label="Lista de ejercicios">${ICONS.plan}</button>
    </div>
    <div class="steps">${steps}</div>
    ${it.kind === 'ex' ? exerciseBlock(s, it) : cardioBlock(s, it)}
    <div class="wk-nav">
      <button class="btn ghost" id="w-prev" ${i === 0 ? 'disabled' : ''}>${ICONS.chevL}</button>
      ${isLast ? `<button class="btn gold" id="w-finish">Finalizar entrenamiento</button>` :
        `<button class="btn" id="w-next">Siguiente: ${esc(next.kind === 'ex' ? next.name : 'Cardio')} ${ICONS.chevR}</button>`}
    </div>
    ${!isLast ? `<button class="btn ghost block small" id="w-finish">Terminar antes y guardar</button>` : ''}
  </section>`;

  const go = k => { s.current = k; saveSession(s); stopTimer(false); render(root, s); window.scrollTo(0, 0); };
  $('#w-prev', root).onclick = () => go(i - 1);
  $('#w-next', root) && ($('#w-next', root).onclick = () => go(i + 1));
  $('#w-finish', root).onclick = () => finish(s);
  $('#w-exit', root).onclick = () => exitMenu(s);
  $('#w-list', root).onclick = () => {
    const m = modal(`<h3>Ejercicios de hoy</h3><div class="list">${s.items.map((x, k) => {
      const d = x.kind === 'ex' ? `${x.sets.filter(y => y.done).length}/${x.sets.length} series` : (x.done ? 'Completado' : `${x.plannedMin} min`);
      return `<button class="item" data-k="${k}"><span class="num-badge">${k + 1}</span><div class="grow"><div class="title">${esc(x.name)}</div><div class="sub">${d}</div></div></button>`;
    }).join('')}</div>`);
    m.el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { m.close(); go(+b.dataset.k); } });
  };
  if (it.kind === 'ex') bindExercise(root, s, it, i);
  else bindCardio(root, s, it);
}

function exerciseBlock(s, it) {
  const ex = S.exercises[it.exId] || { steps: [], muscles: [], startWeight: '', tips: '', rest: 60 };
  const last = lastPerformance(it.exId, s.id);
  const isTime = it.type === 'time';
  const lastTxt = last ? last.sets.filter(x => x.done).map(x => isTime ? `${x.reps} s` : `${x.weight != null ? W.fmt(x.weight) : 'sin peso'} × ${x.reps ?? '—'}`).join(' · ') : null;
  const rows = it.sets.map((x, k) => `
    <div class="set-row ${x.done ? 'done' : ''}" data-k="${k}">
      <span class="num-badge">${k + 1}</span>
      ${isTime ? `<button class="btn light small" data-act="work" style="min-height:50px;padding:0 8px">${ICONS.play} ${x.reps || 30} s</button>` :
        `<div class="stepper"><button data-act="w-" aria-label="Menos peso">−</button><input type="text" inputmode="decimal" data-f="weight" value="${W.show(x.weight) ?? ''}" placeholder="${W.label()}"><button data-act="w+" aria-label="Más peso">+</button></div>`}
      <div class="stepper"><button data-act="r-" aria-label="Menos">−</button><input type="text" inputmode="numeric" data-f="reps" value="${x.reps ?? ''}" placeholder="${isTime ? 's' : 'rep'}"><button data-act="r+" aria-label="Más">+</button></div>
      <button class="check ${x.done ? 'on' : ''}" data-act="done" aria-label="Serie completada">${ICONS.check}</button>
    </div>`).join('');
  return `
    <div class="fig-wrap">${exerciseSVG(it.exId)}</div>
    <div class="fig-note">Ilustración esquemática del movimiento (posición inicial ↔ final)</div>
    <div>
      <h1 style="font-size:28px">${esc(it.name)}</h1>
      <div class="chips" style="margin-top:8px">${(ex.muscles || []).map(m => `<span class="tag">${esc(m)}</span>`).join('')}</div>
    </div>
    <div class="card">
      <div class="row between"><div><div class="muted">Objetivo</div><b style="font-size:18px">${it.sets.length} series × ${esc(it.targetReps)} ${isTime ? 's' : 'rep'}${it.perSide ? (isTime ? ' por lado' : ' por lado') : ''}</b></div>
      <button class="btn ghost small" data-act="adjust">${ICONS.edit} Ajustar</button></div>
      <div class="muted" style="margin-top:6px">Descanso ${ex.rest || S.settings.restDefault} s · Peso orientativo: ${esc(weightText(ex.startWeight))}</div>
    </div>
    ${lastTxt ? `<div class="hint petrol">${ICONS.clock}<div><b>Última vez (${fmtDate(last.date, { short: true })}):</b> ${esc(lastTxt)}</div></div>` : ''}
    <div class="hint">${ICONS.spark}<div>${esc(recommendation(ex, last))}</div></div>
    <details class="howto card"><summary>Cómo hacerlo ${ICONS.down.replace('<svg', '<svg style="width:20px;height:20px"')}</summary>
      <ol>${(ex.steps || []).map(p => `<li>${esc(p)}</li>`).join('')}</ol>${ex.tips ? `<p class="muted">${esc(ex.tips)}</p>` : ''}</details>
    <div class="card" id="sets">
      <div class="set-head"><span>#</span><span>${isTime ? 'Temporizador' : `Peso (${W.label()})`}</span><span>${isTime ? 'Segundos' : 'Reps'}</span><span>Hecho</span></div>
      ${rows}
      <div class="row sets-actions" style="margin-top:10px"><button class="btn ghost small" data-act="addset">${ICONS.plus} Serie</button>
      ${it.sets.length > 1 ? `<button class="btn ghost small" data-act="delset">${ICONS.minus} Serie</button>` : ''}
      <button class="btn ghost small" data-act="rest" style="margin-left:auto">${ICONS.clock} Descanso</button></div>
    </div>`;
}

function bindExercise(root, s, it, idx) {
  const ex = S.exercises[it.exId] || {};
  const rest = ex.rest || S.settings.restDefault;
  const inc = W.step(ex.increment);
  const box = $('#wk', root);
  box.addEventListener('input', e => {
    const inp = e.target.closest('[data-f]'); if (!inp) return;
    const k = +inp.closest('.set-row').dataset.k;
    it.sets[k][inp.dataset.f] = inp.dataset.f === 'weight' ? W.store(num(inp.value)) : num(inp.value);
    queueSave(s);
  });
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const row = b.closest('.set-row'); const k = row ? +row.dataset.k : null; const set = k != null ? it.sets[k] : null;
    const a = b.dataset.act;
    const setVal = (f, v) => { set[f] = v; row.querySelector(`[data-f="${f}"]`).value = v ?? ''; queueSave(s); };
    const setW = d => { set.weight = W.store(d); row.querySelector('[data-f="weight"]').value = d; queueSave(s); };
    if (a === 'w-') setW(Math.max(0, +((W.show(set.weight) || 0) - inc).toFixed(2)));
    else if (a === 'w+') setW(+((W.show(set.weight) || 0) + inc).toFixed(2));
    else if (a === 'r-') setVal('reps', Math.max(0, (set.reps || 0) - (it.type === 'time' ? 5 : 1)));
    else if (a === 'r+') setVal('reps', (set.reps || 0) + (it.type === 'time' ? 5 : 1));
    else if (a === 'done') {
      set.done = !set.done;
      // Propaga el peso a las series siguientes vacías
      if (set.done && set.weight != null) it.sets.forEach((x, j) => { if (j > k && !x.done && x.weight == null) x.weight = set.weight; });
      saveSession(s); render(root, s);
      if (set.done) {
        const allDone = it.sets.every(x => x.done);
        const isLastItem = idx === s.items.length - 1;
        if (!allDone) startTimer(rest, 'Descanso · siguiente serie');
        else if (!isLastItem) { startTimer(rest, 'Descanso · siguiente ejercicio'); toast('Ejercicio completado'); }
        else toast('¡Último ejercicio completado!');
      }
    }
    else if (a === 'work') {
      const secs = set.reps || 30;
      startTimer(secs, `${it.name} · serie ${k + 1}`, () => {
        set.done = true; saveSession(s); render(root, s);
        if (!it.sets.every(x => x.done)) setTimeout(() => startTimer(rest, 'Descanso · siguiente serie'), 300);
      });
    }
    else if (a === 'addset') { const lastSet = it.sets[it.sets.length - 1] || {}; it.sets.push({ weight: lastSet.weight ?? null, reps: lastSet.reps ?? null, done: false }); saveSession(s); render(root, s); }
    else if (a === 'delset') { it.sets.pop(); saveSession(s); render(root, s); }
    else if (a === 'rest') startTimer(rest, 'Descanso');
    else if (a === 'adjust') adjustModal(root, s, it);
  });
}

function adjustModal(root, s, it) {
  const m = modal(`<h3>Ajustar ${esc(it.name)}</h3>
    <label class="field">Número de series<input type="number" inputmode="numeric" id="aj-s" value="${it.sets.length}" min="1" max="8"></label>
    <label class="field">${it.type === 'time' ? 'Segundos (ej. 20-30)' : 'Repeticiones (ej. 10-12)'}<input type="text" id="aj-r" value="${esc(it.targetReps)}"></label>
    <div class="switch"><span>Guardar también en la rutina semanal</span><input type="checkbox" id="aj-p"></div>
    <button class="btn block" id="aj-ok">Aplicar</button>`);
  $('#aj-ok', m.el).onclick = async () => {
    const n = Math.max(1, Math.min(8, parseInt($('#aj-s', m.el).value, 10) || it.sets.length));
    const r = $('#aj-r', m.el).value.trim() || it.targetReps;
    while (it.sets.length < n) { const l = it.sets[it.sets.length - 1] || {}; it.sets.push({ weight: l.weight ?? null, reps: l.reps ?? null, done: false }); }
    while (it.sets.length > n) it.sets.pop();
    it.targetSets = n; it.targetReps = r;
    if ($('#aj-p', m.el).checked) {
      const day = dayPlan(s.dow);
      day?.exercises.filter(x => x.exId === it.exId).forEach(x => { x.sets = n; x.reps = r; });
      await db.setKV('plan', S.plan);
    }
    await saveSession(s); m.close(); render(root, s);
  };
}

// ---------- Cardio dentro de la sesión ----------
function cardioBlock(s, it) {
  const r = S.cardio[it.routineId];
  return `
    <div class="fig-wrap">${cardioSVG(it.machine)}</div>
    <h1 style="font-size:28px">${esc(it.name)}</h1>
    ${r ? segmentsTable(r, -1) : ''}
    <a class="btn block big" href="#/run/${esc(it.routineId)}">${ICONS.play} Iniciar temporizador guiado</a>
    <div class="card stack">
      <h3>Registro de cardio</h3>
      <p class="muted">Copia los datos que muestra la máquina al terminar.</p>
      ${cardioFields(it)}
      <button class="btn ${it.done ? 'ghost' : 'gold'} block" id="c-done">${it.done ? 'Cardio registrado ✓ (toca para desmarcar)' : 'Marcar cardio como completado'}</button>
    </div>`;
}
function cardioFields(it) {
  return `<div class="grid2">
    <label class="field">Duración (min)<input type="text" inputmode="decimal" data-c="duration" value="${it.duration ?? ''}" placeholder="${it.plannedMin || ''}"></label>
    <label class="field">Distancia (${D.label()})<input type="text" inputmode="decimal" data-c="distance" value="${D.show(it.distance) ?? ''}"></label>
    <label class="field">Velocidad media (${V.label()})<input type="text" inputmode="decimal" data-c="speed" value="${V.show(it.speed) ?? ''}"></label>
    <label class="field">Calorías (según máquina)<input type="text" inputmode="numeric" data-c="calories" value="${it.calories ?? ''}"></label>
  </div>
  <label class="field">Intensidad percibida</label>
  <div class="scale" data-scale="rpe">${[1, 2, 3, 4, 5].map(v => `<button data-v="${v}" class="${it.rpe === v ? 'on' : ''}">${v}</button>`).join('')}</div>
  <div class="row between muted" style="font-size:12px"><span>Muy suave</span><span>Muy intensa</span></div>`;
}
function bindCardioFields(el, it, save) {
  el.addEventListener('input', e => { const f = e.target.closest('[data-c]'); if (f) { const k = f.dataset.c, v = num(f.value); it[k] = k === 'distance' ? D.store(v) : k === 'speed' ? V.store(v) : v; save(); } });
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-scale="rpe"] button'); if (!b) return;
    it.rpe = +b.dataset.v; $$('[data-scale="rpe"] button', el).forEach(x => x.classList.toggle('on', x === b)); save();
  });
}
function bindCardio(root, s, it) {
  bindCardioFields($('#wk', root), it, () => queueSave(s));
  $('#c-done', root).onclick = async () => {
    it.done = !it.done;
    if (it.done && it.duration == null) it.duration = it.plannedMin;
    await saveSession(s); render(root, s);
  };
}

export function segmentsTable(r, curIdx, adj = adjustSeg) {
  const head = r.machine === 'treadmill' ? '<th>Min</th><th>Velocidad</th><th>Inclinación</th>' :
    r.machine === 'elliptical' ? '<th>Min</th><th>Nivel</th><th>Ritmo (RPM)</th>' : '<th>Min</th><th>Indicación</th>';
  const rows = r.segments.map((g, k) => {
    const a = adj(r, g);
    const cells = r.machine === 'treadmill' ? `<td>${fmtNum(a.speed)} ${V.label()}</td><td>${fmtNum(a.incline)}%</td>` :
      r.machine === 'elliptical' ? `<td>${a.level}</td><td>${esc(g.rpm || '')}</td>` : `<td>${esc(g.label || '')}</td>`;
    return `<tr class="${k === curIdx ? 'cur' : k < curIdx ? 'past' : ''}"><td>${g.from}–${g.to}</td>${cells}</tr>`;
  }).join('');
  return `<div class="card"><table class="seg-table"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
export function adjustSeg(r, g) {
  const k = S.settings.intensity || 0;
  // velocidad devuelta en la unidad elegida (mph o km/h)
  if (r.machine === 'treadmill') return { speed: Math.max(0.5, +(V.show(g.speed) + V.step() * k).toFixed(1)), incline: Math.max(0, g.incline + (g.incline > 0 ? 2 * k : 0)) };
  if (r.machine === 'elliptical') return { level: Math.max(1, (S.settings.ellipticalBase || 5) + (g.level || 0) + 2 * k) };
  return {};
}

// ---------- Temporizador guiado de cardio ----------
const RUN = { iv: null };
export async function viewCardioRun(root, routineId) {
  const r = S.cardio[routineId];
  if (!r) { root.innerHTML = '<div class="card">Rutina no encontrada.</div>'; return; }
  keepAwake(true);
  let st = await db.getKV('cardioRun');
  if (!st || st.routineId !== routineId) st = { routineId, startedAt: null, pausedAt: null, pausedTotal: 0, lastSeg: -1 };
  const total = routineMinutes(routineId) * 60;
  const elapsed = () => !st.startedAt ? 0 : ((st.pausedAt || Date.now()) - st.startedAt - st.pausedTotal) / 1000;
  const segIdx = t => { const m = t / 60; const k = r.segments.findIndex(g => m >= g.from && m < g.to); return k < 0 ? (m >= total / 60 ? r.segments.length : 0) : k; };
  const persist = () => db.setKV('cardioRun', st);

  const draw = () => {
    const t = elapsed(), k = segIdx(t), g = r.segments[Math.min(k, r.segments.length - 1)], a = adjustSeg(r, g);
    const nextG = r.segments[k + 1];
    const segLeft = g.to * 60 - t;
    const running = st.startedAt && !st.pausedAt;
    const big = r.machine === 'treadmill'
      ? `<div><div class="v">${fmtNum(a.speed)}</div><div class="u">${V.label()}</div></div><div><div class="v">${fmtNum(a.incline)}%</div><div class="u">inclinación</div></div>`
      : r.machine === 'elliptical' ? `<div><div class="v">${a.level}</div><div class="u">nivel</div></div><div><div class="v" style="font-size:34px">${esc(g.rpm || '')}</div><div class="u">RPM</div></div>`
      : `<div><div class="v" style="font-size:26px">${esc(g.label || '')}</div></div>`;
    const nextTxt = nextG ? (() => { const n = adjustSeg(r, nextG); return r.machine === 'treadmill' ? `${fmtNum(n.speed)} ${V.label()} · ${fmtNum(n.incline)}%` : r.machine === 'elliptical' ? `nivel ${n.level}` : nextG.label; })() : 'Fin';
    root.innerHTML = `<section class="view">
      <div class="wk-head"><button class="icon-btn" id="r-back" aria-label="Volver">${ICONS.chevL}</button>
      <div style="text-align:center"><div class="eyebrow">Cardio guiado</div><div class="muted">${esc(r.name)}</div></div><span style="width:44px"></span></div>
      <div class="card petrol seg-now">
        <div class="eyebrow" style="color:#d9c08f">${esc(g.label || '')}</div>
        <div class="vals">${big}</div>
        <div class="muted">${t >= total ? 'Rutina terminada' : `Cambio en <b id="r-seg" style="color:#fff;font-size:20px">${mmss(segLeft)}</b> → ${esc(nextTxt)}`}</div>
      </div>
      <div class="row between"><span class="muted">Transcurrido <b id="r-el">${mmss(Math.min(t, total))}</b></span><span class="muted">Restante <b id="r-rem">${mmss(Math.max(0, total - t))}</b></span></div>
      <div class="progress light"><i id="r-bar" style="width:${Math.min(100, (t / total) * 100)}%"></i></div>
      <div class="grid2">
        ${!st.startedAt ? `<button class="btn big" id="r-start" style="grid-column:span 2">${ICONS.play} Empezar</button>` :
          `<button class="btn big ${running ? 'ghost' : ''}" id="r-pause">${running ? ICONS.pause + ' Pausa' : ICONS.play + ' Seguir'}</button>
           <button class="btn big gold" id="r-end">Terminar</button>`}
      </div>
      ${r.machine !== 'walk' ? `<div class="card stack"><div class="row between"><b>Intensidad</b><span class="muted">ajusta todos los tramos</span></div>
        <div class="seg" id="r-int">${[[-1, 'Suave'], [0, 'Moderada'], [1, 'Alta']].map(([v, l]) => `<button data-v="${v}" class="${(S.settings.intensity || 0) === v ? 'on' : ''}">${l}</button>`).join('')}</div>
        ${r.machine === 'elliptical' ? `<div class="row between"><span>Nivel base de tu elíptica</span><div class="stepper" style="width:140px"><button id="eb-minus">−</button><input id="eb" value="${S.settings.ellipticalBase}" readonly><button id="eb-plus">+</button></div></div>` : ''}
      </div>` : ''}
      ${segmentsTable(r, t > 0 ? k : -1)}
      <p class="muted" style="text-align:center">Mantén la app abierta: con la pantalla bloqueada el iPhone pausa los avisos sonoros.</p>
    </section>`;
    bind();
  };
  const tick = () => {
    const t = elapsed(), k = segIdx(t);
    if (st.startedAt && !st.pausedAt) {
      if (k !== st.lastSeg) {
        if (st.lastSeg >= 0) { beep([0, 0.3, 0.6], 880, S.settings.sound); if (k < r.segments.length) toast(`Cambio: ${r.segments[k].label || 'nuevo tramo'}`); }
        st.lastSeg = k; persist(); draw(); return;
      }
      const segLeft = r.segments[Math.min(k, r.segments.length - 1)].to * 60 - t;
      const left = Math.ceil(segLeft);
      if (left <= 3 && left >= 1 && st.lastWarn !== `${k}-${left}`) { st.lastWarn = `${k}-${left}`; beep([0], 660, S.settings.sound); }
      if (t >= total) { finishRun(); return; }
    }
    if (location.hash !== `#/run/${routineId}`) { clearInterval(RUN.iv); return; }
    const segLeft = r.segments[Math.min(k, r.segments.length - 1)].to * 60 - t;
    const set = (id, v) => { const n = root.querySelector(id); if (n) n.textContent = v; };
    set('#r-seg', mmss(segLeft)); set('#r-el', mmss(Math.min(t, total))); set('#r-rem', mmss(Math.max(0, total - t)));
    const bar = root.querySelector('#r-bar'); if (bar) bar.style.width = Math.min(100, (t / total) * 100) + '%';
  };
  const bind = () => {
    $('#r-back', root).onclick = () => { history.length > 1 ? history.back() : (location.hash = '#/'); };
    $('#r-start', root) && ($('#r-start', root).onclick = () => { unlockAudio(); st.startedAt = Date.now(); st.pausedTotal = 0; st.pausedAt = null; st.lastSeg = 0; persist(); beep([0], 880, S.settings.sound); draw(); });
    $('#r-pause', root) && ($('#r-pause', root).onclick = () => {
      if (st.pausedAt) { st.pausedTotal += Date.now() - st.pausedAt; st.pausedAt = null; } else st.pausedAt = Date.now();
      persist(); draw();
    });
    $('#r-end', root) && ($('#r-end', root).onclick = () => finishRun());
    $('#r-int', root) && $('#r-int', root).addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; S.settings.intensity = +b.dataset.v; saveSettings(); draw(); });
    $("#eb-minus", root) && ($("#eb-minus", root).onclick = () => { S.settings.ellipticalBase = Math.max(1, S.settings.ellipticalBase - 1); saveSettings(); draw(); });
    $("#eb-plus", root) && ($("#eb-plus", root).onclick = () => { S.settings.ellipticalBase = Math.min(30, S.settings.ellipticalBase + 1); saveSettings(); draw(); });
  };
  const finishRun = async () => {
    clearInterval(RUN.iv);
    const mins = Math.max(1, Math.round(Math.min(elapsed(), total) / 60));
    await db.setKV('cardioRun', null);
    const s = activeSession();
    let it = s && s.items.find(x => x.kind === 'cardio' && x.routineId === routineId);
    const standalone = !it;
    if (standalone) it = { kind: 'cardio', routineId, name: r.name, machine: r.machine, plannedMin: routineMinutes(routineId), done: false, duration: null, distance: null, speed: null, calories: null };
    it.duration = mins; it.intensity = S.settings.intensity;
    if (r.machine === 'elliptical') it.level = S.settings.ellipticalBase;
    const m = modal(`<h3>Cardio terminado · ${mins} min</h3><p class="muted">Anota los datos de la máquina (opcional).</p><div id="cf">${cardioFields(it)}</div>
      <button class="btn block big" id="cf-ok">Guardar cardio</button>`);
    bindCardioFields(m.el, it, () => {});
    $('#cf-ok', m.el).onclick = async () => {
      it.done = true;
      if (standalone) {
        const sess = { id: uid(), date: todayISO(), dow: ((new Date().getDay() + 6) % 7) + 1, title: r.machine === 'walk' ? 'Caminata' : 'Cardio', type: r.machine === 'walk' ? 'walk' : 'cardio',
          startedAt: Date.now() - mins * 60000, endedAt: Date.now(), status: 'done', current: 0, items: [it], feeling: null, notes: '' };
        await saveSession(sess); m.close(); toast('Cardio guardado'); location.hash = `#/done/${sess.id}`;
      } else {
        s.current = s.items.indexOf(it);
        await saveSession(s); m.close(); toast('Cardio guardado'); location.hash = '#/workout';
      }
    };
  };
  draw();
  clearInterval(RUN.iv);
  RUN.iv = setInterval(tick, 500);
}

// ---------- Salir / finalizar ----------
function exitMenu(s) {
  const m = modal(`<h3>¿Qué quieres hacer?</h3>
    <button class="btn block" data-a="pause">Salir y continuar más tarde</button>
    <button class="btn gold block" data-a="finish">Finalizar y guardar</button>
    <button class="btn danger block" data-a="discard">Descartar este entrenamiento</button>`);
  m.el.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    m.close();
    if (b.dataset.a === 'pause') { keepAwake(false); location.hash = '#/'; }
    else if (b.dataset.a === 'finish') finish(s);
    else if (await confirmDialog('¿Descartar el entrenamiento? Se borrarán las series registradas hoy en esta sesión.', 'Descartar', true)) {
      await deleteSession(s.id); keepAwake(false); location.hash = '#/';
    }
  });
}

async function finish(s) {
  const pending = s.items.some(x => x.kind === 'ex' ? x.sets.some(y => !y.done) : !x.done);
  if (pending && !(await confirmDialog('Hay series sin marcar. ¿Finalizar de todos modos? Solo se contarán las series completadas.', 'Finalizar'))) return;
  s.status = 'done'; s.endedAt = Date.now();
  await saveSession(s);
  stopTimer(false); keepAwake(false);
  location.hash = `#/done/${s.id}`;
}

export async function viewSummary(root, id) {
  const s = S.sessions.find(x => x.id === id);
  if (!s) { location.hash = '#/'; return; }
  const exs = s.items.filter(x => x.kind === 'ex');
  const setsDone = exs.reduce((a, x) => a + x.sets.filter(y => y.done).length, 0);
  const setsTotal = exs.reduce((a, x) => a + x.sets.length, 0);
  const prs = sessionPRs(s);
  root.innerHTML = `<section class="view">
    <div class="eyebrow">${fmtDate(s.date)}</div>
    <h1>Entrenamiento guardado</h1>
    <p class="quote">Buen trabajo. Lo que registras hoy guía tu progreso de mañana.</p>
    <div class="grid2">
      <div class="stat"><div class="num">${sessionMinutes(s)}</div><div class="lbl">minutos</div></div>
      <div class="stat"><div class="num">${sessionProgress(s)}%</div><div class="lbl">completado</div></div>
      <div class="stat"><div class="num">${setsDone}/${setsTotal}</div><div class="lbl">series</div></div>
      <div class="stat"><div class="num">${cardioMinutes(s)}</div><div class="lbl">min de cardio</div></div>
    </div>
    ${sessionVolume(s) ? `<div class="card row between"><span class="muted">Volumen total levantado</span><b>${fmtNum(W.show(sessionVolume(s)), 0)} ${W.label()}</b></div>` : ''}
    ${prs.length ? `<div class="card"><h3>Nuevos récords</h3>${prs.map(p => `<div class="pr"><span class="medal">${ICONS.medal}</span><span>${esc(p)}</span></div>`).join('')}</div>` : ''}
    <div class="card">${exs.map(x => `<div class="kv"><span>${esc(x.name)}</span><b>${x.sets.filter(y => y.done).map(y => x.type === 'time' ? `${y.reps}s` : `${y.weight != null ? fmtNum(W.show(y.weight)) : '–'}×${y.reps ?? '–'}`).join(', ') || '—'}</b></div>`).join('')}
      ${s.items.filter(x => x.kind === 'cardio').map(x => `<div class="kv"><span>${esc(x.name)}</span><b>${x.done ? `${x.duration ?? '–'} min${x.distance ? ' · ' + fmtNum(D.show(x.distance), 2) + ' ' + D.label() : ''}${x.calories ? ' · ' + x.calories + ' kcal' : ''}` : 'No realizado'}</b></div>`).join('')}</div>
    <div class="card stack"><h3>¿Cómo te sentiste?</h3>
      <div class="chips" id="feel">${FEELINGS.map(f => `<button class="chip ${s.feeling === f ? 'on' : ''}" data-f="${f}">${f}</button>`).join('')}</div>
      <textarea id="notes" placeholder="Notas (opcional): molestias, energía, qué ajustar…">${esc(s.notes || '')}</textarea>
    </div>
    <a class="btn block big" href="#/">Volver al inicio</a>
    <a class="btn ghost block" href="#/wellness">Registrar sauna y bienestar</a>
  </section>`;
  $('#feel', root).addEventListener('click', e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    s.feeling = b.dataset.f; $$('#feel .chip', root).forEach(c => c.classList.toggle('on', c === b)); saveSession(s);
  });
  $('#notes', root).addEventListener('input', e => { s.notes = e.target.value; queueSave(s); });
}
