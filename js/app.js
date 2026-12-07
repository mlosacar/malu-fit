// Malu Fit — punto de entrada, navegación y pantalla de inicio.
import { db, initData, exportAll, importAll, resetAll, todayISO } from './db.js';
import { S, loadAll, saveSettings, todayPlan, dayPlan, estimateMinutes, activeSession, sessionProgress, doneSessions,
  weekStats, programWeek, autoSets, routineMinutes, saveSession } from './store.js';
import { ICONS, $, esc, toast, modal, confirmDialog, fmtDate, mondayOf, addDays, dowOf, unlockAudio } from './ui.js';
import { DAY_NAMES, DAY_SHORT, MESSAGES } from './data.js';
import { viewWorkout, startToday, viewCardioRun, viewSummary } from './workout.js';
import { viewPlan, viewDay, viewExercise, viewCardioRoutine, viewRoutine } from './plan.js';
import { viewProgress } from './progress.js';
import { viewHistory, viewSession } from './history.js';
import { viewWellness } from './wellness.js';

const root = document.getElementById('app');
const TABS = [
  { h: '#/', k: 'home', label: 'Inicio', icon: ICONS.home },
  { h: '#/plan', k: 'plan', label: 'Rutina', icon: ICONS.plan },
  { h: '#/progress', k: 'progress', label: 'Progreso', icon: ICONS.progress },
  { h: '#/history', k: 'history', label: 'Historial', icon: ICONS.history },
  { h: '#/wellness', k: 'wellness', label: 'Bienestar', icon: ICONS.wellness },
];

function renderTabbar(active) {
  let bar = document.querySelector('.tabbar');
  if (!bar) { bar = document.createElement('nav'); bar.className = 'tabbar'; document.body.appendChild(bar); }
  bar.innerHTML = `<div class="inner">${TABS.map(t => `<a href="${t.h}" class="${t.k === active ? 'on' : ''}" aria-label="${t.label}">${t.icon}<span>${t.label}</span></a>`).join('')}</div>`;
}

const ROUTES = [
  [/^#?\/?$/, 'home', () => viewHome(root)],
  [/^#\/plan$/, 'plan', () => viewPlan(root)],
  [/^#\/plan\/day\/(\d)$/, 'plan', m => viewDay(root, +m[1])],
  [/^#\/ex\/([\w-]+)$/, 'plan', m => viewExercise(root, m[1])],
  [/^#\/cardio\/([\w-]+)$/, 'plan', m => viewCardioRoutine(root, m[1])],
  [/^#\/routine\/([\w-]+)$/, 'plan', m => viewRoutine(root, m[1])],
  [/^#\/workout$/, 'workout', () => viewWorkout(root)],
  [/^#\/run\/([\w-]+)$/, 'workout', m => viewCardioRun(root, m[1])],
  [/^#\/done\/([\w-]+)$/, 'history', m => viewSummary(root, m[1])],
  [/^#\/progress$/, 'progress', () => viewProgress(root)],
  [/^#\/history$/, 'history', () => viewHistory(root)],
  [/^#\/session\/([\w-]+)$/, 'history', m => viewSession(root, m[1])],
  [/^#\/wellness$/, 'wellness', () => viewWellness(root)],
  [/^#\/settings$/, 'home', () => viewSettings(root)],
];

export async function route() {
  const h = location.hash || '#/';
  for (const [re, tab, fn] of ROUTES) {
    const m = h.match(re);
    if (m) {
      document.body.classList.toggle('in-workout', tab === 'workout');
      renderTabbar(tab);
      try { await fn(m); } catch (e) { console.error(e); root.innerHTML = `<div class="card"><h3>Algo no fue bien</h3><p class="muted">${esc(e.message)}</p></div>`; }
      if (!h.startsWith('#/workout') && !h.startsWith('#/run')) window.scrollTo(0, 0);
      return;
    }
  }
  location.hash = '#/';
}

// ---------- Inicio ----------
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
}

async function viewHome(el) {
  const now = new Date();
  const today = todayISO(now);
  const plan = todayPlan(now);
  const active = activeSession();
  const todayDone = doneSessions().filter(s => s.date === today);
  const est = estimateMinutes(plan, now);
  const mon = mondayOf(now);
  const ws = weekStats(mon);
  const msg = MESSAGES[(Math.floor(now / 864e5)) % MESSAGES.length];
  const week = programWeek(now);

  let pct = 0, btnLabel = 'Iniciar entrenamiento', btnHref = '#/workout';
  if (active) { pct = sessionProgress(active); btnLabel = active.date === today ? 'Continuar entrenamiento' : 'Continuar sesión pendiente'; btnHref = '#/workout'; }
  else if (todayDone.length) { pct = Math.max(...todayDone.map(sessionProgress)); btnLabel = 'Repetir o hacer otra sesión'; }

  const dots = [];
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i), iso = todayISO(d), dp = dayPlan(i + 1);
    const ss = S.sessions.filter(s => s.date === iso);
    const done = ss.some(s => s.status === 'done' && sessionProgress(s) >= 60);
    const partial = !done && ss.length > 0;
    const cls = ['dot', dp.type !== 'rest' ? 'plan' : '', done ? 'done' : '', partial ? 'partial' : '', iso === today ? 'today' : ''].join(' ');
    dots.push(`<div class="d"><div class="${cls}">${done ? ICONS.check : dp.type === 'rest' ? '·' : ''}</div>${DAY_SHORT[i + 1]}</div>`);
  }

  const isRest = plan.type === 'rest';
  el.innerHTML = `<section class="view">
    <div class="topbar">
      <div><div class="eyebrow">${esc(DAY_NAMES[dowOf(now)])}, ${fmtDate(now)}</div>
      <h1>${greeting()}, ${esc(S.settings.name || 'Malu')}</h1></div>
      <a class="icon-btn" href="#/settings" aria-label="Ajustes">${ICONS.gear}</a>
    </div>

    <div class="hero">
      <div class="eyebrow" style="color:#d9c08f">Hoy · Semana ${week} del programa</div>
      <h2>${esc(plan.title)}</h2>
      <div class="meta">
        ${isRest ? '<span>Recuperación activa: estiramientos suaves o sauna</span>' : `<span>${ICONS.clock.replace('<svg', '<svg style="width:16px;height:16px;vertical-align:-3px"')} ~${est} min</span>
        ${plan.exercises.length ? `<span>${plan.exercises.length} ejercicios · ${S.settings.autoSets ? autoSets(now) : 3} series</span>` : ''}
        ${plan.cardio ? `<span>Cardio ${routineMinutes(plan.cardio.routineId)} min</span>` : ''}`}
      </div>
      ${!isRest || active ? `<div class="row between" style="font-size:14px"><span>Completado</span><b>${pct}%</b></div>
      <div class="progress"><i style="width:${pct}%"></i></div>
      <a class="btn block big" href="${btnHref}" data-act="go">${ICONS.play} ${btnLabel}</a>` :
      `<a class="btn block" href="#/wellness">${ICONS.leaf} Registrar bienestar o sauna</a>`}
    </div>

    <p class="quote">${esc(msg)}</p>

    <div class="card">
      <div class="card-title"><h3>Esta semana</h3><span class="tag">${ws.strengthDays} de ${ws.planned} entrenamientos</span></div>
      <div class="week-dots">${dots.join('')}</div>
      <hr class="sep">
      <div class="grid3">
        <div><div class="stat-n" style="font-family:var(--serif);font-size:24px;color:var(--petrol-dark)">${ws.sessions}</div><div class="muted">sesiones</div></div>
        <div><div style="font-family:var(--serif);font-size:24px;color:var(--petrol-dark)">${ws.minutes}</div><div class="muted">minutos</div></div>
        <div><div style="font-family:var(--serif);font-size:24px;color:var(--petrol-dark)">${ws.cardio}</div><div class="muted">min cardio</div></div>
      </div>
      <div class="row between" style="margin-top:12px;font-size:14px"><span class="muted">Cumplimiento semanal</span><b>${ws.pct}%</b></div>
      <div class="progress light"><i style="width:${ws.pct}%"></i></div>
    </div>

    <div class="grid2">
      <div class="stat"><div class="num">${doneSessions().length}</div><div class="lbl">entrenamientos en total</div></div>
      <a class="stat" href="#/wellness" style="text-decoration:none"><div class="num" style="font-size:22px">${ICONS.leaf.replace('<svg', '<svg style="width:26px;height:26px;color:var(--gold)"')}</div><div class="lbl">Sauna y bienestar</div></a>
    </div>
  </section>`;

  el.querySelector('[data-act="go"]')?.addEventListener('click', e => {
    unlockAudio();
    if (!active) { e.preventDefault(); startToday(); }
  });
}

// ---------- Ajustes ----------
async function viewSettings(el) {
  const st = S.settings;
  let persisted = null, estimate = null;
  try { persisted = await navigator.storage?.persisted?.(); estimate = await navigator.storage?.estimate?.(); } catch (e) { /* */ }
  el.innerHTML = `<section class="view">
    <button class="back" onclick="history.back()">${ICONS.chevL} Volver</button>
    <h1>Ajustes</h1>
    <div class="card stack">
      <label class="field">Tu nombre<input type="text" id="s-name" value="${esc(st.name)}"></label>
      <label class="field">Inicio del programa<input type="date" id="s-start" value="${esc(st.startDate || '')}"></label>
      <p class="muted">Semana actual: ${programWeek()}. Las semanas 1–2 usan 2 series; desde la 3 se sugieren 3.</p>
      <div class="switch"><span>Progresión automática de series (2 → 3)</span><input type="checkbox" id="s-auto" ${st.autoSets ? 'checked' : ''}></div>
      <label class="field">Descanso por defecto entre series (segundos)<input type="number" inputmode="numeric" id="s-rest" value="${st.restDefault}"></label>
      <div class="switch"><span>Avisos sonoros en temporizadores</span><input type="checkbox" id="s-sound" ${st.sound ? 'checked' : ''}></div>
      <button class="btn block" id="s-save">Guardar ajustes</button>
    </div>

    <div class="card stack">
      <h3>Unidades</h3>
      <p class="muted">Puedes cambiarlas cuando quieras: lo que ya registraste se convierte solo, no se pierde nada.</p>
      <div class="field">Pesas y peso corporal<div class="seg" data-unit="weight"><button data-v="lb">Libras (lb)</button><button data-v="kg">Kilos (kg)</button></div></div>
      <div class="field">Velocidad de la caminadora<div class="seg" data-unit="speed"><button data-v="mph">mph</button><button data-v="kmh">km/h</button></div></div>
      <div class="field">Distancia recorrida<div class="seg" data-unit="distance"><button data-v="mi">Millas</button><button data-v="km">Km</button></div></div>
      ${st.lbFixDone ? '' : `<details><summary class="muted">¿Anotaste pesos en libras antes de esta versión?</summary>
        <p class="muted">Hasta la versión 1.2 la app mostraba kg. Si escribiste los números de tus pesas en libras (por ejemplo «10» por unas pesas de 10 lb), toca aquí una sola vez para corregirlos.</p>
        <button class="btn ghost block" id="s-lbfix">Lo que anoté antes estaba en libras</button></details>`}
    </div>

    <div class="card stack">
      <h3>Copia de seguridad</h3>
      <p class="muted">Tus datos viven solo en este dispositivo. Exporta una copia de vez en cuando y guárdala en Archivos o iCloud Drive.</p>
      <button class="btn block" id="exp">${ICONS.download} Exportar todo (con fotos)</button>
      <button class="btn ghost block" id="exp2">Exportar sin fotos (archivo más ligero)</button>
      <label class="btn ghost block" style="cursor:pointer">${ICONS.upload} Importar copia<input type="file" id="imp" accept="application/json,.json" hidden></label>
      <p class="muted">Importar reemplaza los datos actuales por los de la copia.</p>
    </div>

    <div class="card stack">
      <h3>Almacenamiento y privacidad</h3>
      <div class="kv"><span>Almacenamiento persistente</span><b>${persisted === true ? 'Concedido' : persisted === false ? 'No concedido' : 'No disponible'}</b></div>
      ${estimate ? `<div class="kv"><span>Espacio usado</span><b>${(estimate.usage / 1048576).toFixed(1)} MB</b></div>` : ''}
      <p class="muted">Malu Fit no usa cuentas, analítica, publicidad ni servidores: no envía tus datos a ningún sitio. Guardar en la pantalla de inicio del iPhone ayuda a que iOS conserve los datos.</p>
      <button class="btn danger block" id="reset">Borrar todos los datos</button>
    </div>
    <p class="muted" style="text-align:center">Malu Fit · versión 1.4</p>
  </section>`;

  const units = (st.units = { weight: 'lb', speed: 'mph', distance: 'mi', ...(st.units || {}) });
  el.querySelectorAll('[data-unit]').forEach(g => {
    const mark = () => g.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === units[g.dataset.unit]));
    mark();
    g.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      units[g.dataset.unit] = b.dataset.v; mark(); await saveSettings(); toast('Unidad guardada');
    });
  });
  const fix = $('#s-lbfix', el);
  if (fix) fix.onclick = async () => {
    if (!(await confirmDialog('Se reinterpretarán como libras los pesos de las pesas y el peso corporal que ya anotaste. Hazlo solo una vez. ¿Continuar?', 'Corregir'))) return;
    const LB = 0.45359237, r = n => Math.round(n * LB * 1000) / 1000;
    for (const s of S.sessions) {
      let ch = false;
      for (const it of s.items) if (it.kind === 'ex' && it.type !== 'time') for (const x of it.sets || []) if (x.weight != null) { x.weight = r(x.weight); ch = true; }
      if (ch) await saveSession(s);
    }
    for (const m of await db.all('measurements')) if (m.weight != null) { m.weight = r(m.weight); await db.put('measurements', m); }
    st.lbFixDone = true; units.weight = 'lb'; await saveSettings(); toast('Pesos corregidos a libras'); viewSettings(el);
  };
  $('#s-save', el).onclick = async () => {
    st.name = $('#s-name', el).value.trim() || 'Malu';
    st.startDate = $('#s-start', el).value || todayISO();
    st.autoSets = $('#s-auto', el).checked;
    st.restDefault = Math.max(10, parseInt($('#s-rest', el).value, 10) || 60);
    st.sound = $('#s-sound', el).checked;
    await saveSettings(); toast('Ajustes guardados');
  };
  const doExport = async (includePhotos) => {
    const data = await exportAll({ includePhotos });
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const name = `malufit-copia-${todayISO()}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Copia de Malu Fit' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  $('#exp', el).onclick = () => doExport(true);
  $('#exp2', el).onclick = () => doExport(false);
  $('#imp', el).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (!(await confirmDialog('¿Reemplazar tus datos actuales por los de esta copia?', 'Importar'))) return;
    try { await importAll(JSON.parse(await f.text())); await loadAll(); toast('Copia importada'); location.hash = '#/'; }
    catch (err) { toast(err.message || 'No se pudo importar'); }
  };
  $('#reset', el).onclick = async () => {
    if (!(await confirmDialog('¿Borrar todos tus registros, medidas y fotos? Esta acción no se puede deshacer.', 'Borrar todo', true))) return;
    await resetAll(); await loadAll(); toast('Datos restablecidos'); location.hash = '#/';
  };
}

// ---------- Arranque ----------
async function boot() {
  await initData();
  await loadAll();
  window.addEventListener('hashchange', route);
  document.addEventListener('pointerdown', unlockAudio, { once: true });
  route();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    // Si se instala una versión nueva de la app, recarga una vez para usarla (los datos están guardados).
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(reg => {
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(e => console.warn('SW', e));
  }
}
boot();
