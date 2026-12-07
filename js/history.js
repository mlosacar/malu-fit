// Historial: calendario, estadísticas, comparación semanal y edición de sesiones.
import { db, todayISO } from './db.js';
import { S, saveSession, deleteSession, doneSessions, sessionProgress, sessionMinutes, cardioMinutes, sessionVolume, weekStats, monthStats,
  newSessionFromPlan, dayPlan, personalRecords, strengthHistory } from './store.js';
import { ICONS, $, $$, esc, toast, modal, confirmDialog, fmtNum, fmtDate, barChart, mondayOf, addDays, parseDate, num, dowOf } from './ui.js';
import { MONTHS, DAY_NAMES, FEELINGS } from './data.js';
import { W, D, V } from './units.js';

let cur = null, sel = null;
const chev = ICONS.chevR.replace('<svg', '<svg class="chev"');

export async function viewHistory(root) {
  const now = new Date();
  if (!cur) cur = { y: now.getFullYear(), m: now.getMonth() };
  if (!sel) sel = todayISO(now);
  const wellness = new Set((await db.all('wellness')).map(w => w.date));
  const first = new Date(cur.y, cur.m, 1), days = new Date(cur.y, cur.m + 1, 0).getDate();
  const lead = dowOf(first) - 1;
  const today = todayISO(now);
  let cells = ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => `<div class="h">${d}</div>`).join('');
  for (let i = 0; i < lead; i++) cells += `<button class="out" disabled></button>`;
  for (let d = 1; d <= days; d++) {
    const iso = todayISO(new Date(cur.y, cur.m, d));
    const ss = S.sessions.filter(s => s.date === iso);
    const done = ss.some(s => s.status === 'done' && sessionProgress(s) >= 60);
    const cls = [done ? 'done' : ss.length ? 'partial' : '', iso === today ? 'today' : '', iso === sel ? 'sel' : ''].join(' ');
    cells += `<button class="${cls}" data-d="${iso}">${d}${wellness.has(iso) ? '<span class="w"></span>' : ''}</button>`;
  }
  const ms = monthStats(cur.y, cur.m);
  const all = doneSessions();
  const totalMin = all.reduce((a, s) => a + sessionMinutes(s), 0);
  const totalCardio = all.reduce((a, s) => a + cardioMinutes(s), 0);
  const mon = mondayOf(now);
  const tw = weekStats(mon), lw = weekStats(addDays(mon, -7));
  const weeks = Array.from({ length: 8 }, (_, i) => { const m = addDays(mon, -7 * (7 - i)); return { label: `${m.getDate()}/${m.getMonth() + 1}`, value: weekStats(m).minutes }; });
  const daySessions = S.sessions.filter(s => s.date === sel);
  const cmp = (a, b, u = '') => { const d = a - b; return `<td>${fmtNum(a, 0)}${u}</td><td>${fmtNum(b, 0)}${u}</td><td><b>${d > 0 ? '+' : ''}${fmtNum(d, 0)}</b></td>`; };
  const prs = personalRecords();
  const exWithHist = Object.values(S.exercises).filter(e => strengthHistory(e.id).length);

  root.innerHTML = `<section class="view">
    <div class="topbar"><div><div class="eyebrow">Tu constancia</div><h1>Historial</h1></div></div>
    <div class="card">
      <div class="row between" style="margin-bottom:10px">
        <button class="icon-btn" id="h-prev" aria-label="Mes anterior">${ICONS.chevL}</button>
        <h3 style="text-transform:capitalize">${MONTHS[cur.m]} ${cur.y}</h3>
        <button class="icon-btn" id="h-next" aria-label="Mes siguiente">${ICONS.chevR}</button>
      </div>
      <div class="cal" id="cal">${cells}</div>
      <div class="row wrap muted" style="font-size:12px;margin-top:10px;gap:14px">
        <span><span class="tag" style="background:var(--petrol);color:#fff">&nbsp;</span> Completado</span>
        <span><span class="tag">&nbsp;</span> Parcial</span><span><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--gold)"></span> Bienestar</span>
      </div>
    </div>

    <div class="card">
      <div class="card-title"><h3>${fmtDate(sel)}</h3><button class="btn ghost small" id="h-add">${ICONS.plus} Añadir</button></div>
      ${daySessions.length ? daySessions.map(s => `<a class="item" href="#/session/${s.id}" style="text-decoration:none">
        <div class="grow"><div class="title">${esc(s.title)}</div><div class="sub">${s.status === 'active' ? 'En curso' : `${sessionMinutes(s)} min · ${sessionProgress(s)}% · cardio ${cardioMinutes(s)} min`}</div></div>${chev}</a>`).join('')
        : '<p class="muted">Sin entrenamientos este día.</p>'}
    </div>

    <div class="grid2">
      <div class="stat"><div class="num">${ms.pct == null ? '—' : ms.pct + '%'}</div><div class="lbl">cumplimiento de ${MONTHS[cur.m]} (${ms.strengthDays}/${ms.planned})</div></div>
      <div class="stat"><div class="num">${ms.sessions}</div><div class="lbl">sesiones en ${MONTHS[cur.m]}</div></div>
      <div class="stat"><div class="num">${Math.floor(totalMin / 60)}h ${totalMin % 60}m</div><div class="lbl">tiempo total entrenado</div></div>
      <div class="stat"><div class="num">${totalCardio}</div><div class="lbl">minutos de cardio acumulados</div></div>
    </div>

    <div class="card"><h3 style="margin-bottom:8px">Esta semana vs. la anterior</h3>
      <table class="simple"><thead><tr><th></th><th>Esta</th><th>Anterior</th><th>Dif.</th></tr></thead><tbody>
        <tr><td>Cumplimiento</td>${cmp(tw.pct, lw.pct, '%')}</tr>
        <tr><td>Sesiones</td>${cmp(tw.sessions, lw.sessions)}</tr>
        <tr><td>Minutos</td>${cmp(tw.minutes, lw.minutes)}</tr>
        <tr><td>Cardio (min)</td>${cmp(tw.cardio, lw.cardio)}</tr>
        <tr><td>Volumen (${W.label()})</td>${cmp(W.show(tw.volume), W.show(lw.volume))}</tr>
      </tbody></table></div>

    <div class="card"><h3 style="margin-bottom:4px">Minutos por semana</h3><p class="muted" style="margin-bottom:6px">Últimas 8 semanas (la actual en azul petróleo)</p>${barChart(weeks, { unit: 'min' })}</div>

    ${prs.length ? `<div class="card"><h3 style="margin-bottom:6px">Récords personales</h3>${prs.slice(0, 6).map(p => `<div class="pr"><span class="medal">${ICONS.medal}</span><div class="grow"><b>${esc(p.ex.name)}</b><div class="muted">${esc(p.label)} · ${fmtDate(p.date, { short: true })}</div></div></div>`).join('')}
      <a class="btn ghost block small" href="#/progress" style="margin-top:8px">Ver evolución de fuerza</a></div>` : ''}

    ${exWithHist.length ? `<div class="card"><h3 style="margin-bottom:6px">Historial por ejercicio</h3>${exWithHist.map(e => {
      const h = strengthHistory(e.id); const l = h[h.length - 1];
      return `<a class="item" href="#/ex/${e.id}" style="text-decoration:none"><div class="grow"><div class="title">${esc(e.name)}</div><div class="sub">${h.length} sesiones · última ${fmtDate(l.date, { short: true })}${l.best != null ? ` · ${l.unit === 'kg' ? W.fmt(l.best) : l.best + ' ' + l.unit}` : ''}</div></div>${chev}</a>`; }).join('')}</div>` : ''}
  </section>`;

  $('#h-prev', root).onclick = () => { cur.m--; if (cur.m < 0) { cur.m = 11; cur.y--; } viewHistory(root); };
  $('#h-next', root).onclick = () => { cur.m++; if (cur.m > 11) { cur.m = 0; cur.y++; } viewHistory(root); };
  $('#cal', root).addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) { sel = b.dataset.d; viewHistory(root); } });
  $('#h-add', root).onclick = () => {
    const opts = S.plan.days.filter(d => d.type !== 'rest');
    const m = modal(`<h3>Añadir entrenamiento del ${fmtDate(sel)}</h3><p class="muted">Útil si entrenaste sin registrar. Después podrás editar series, pesos y cardio.</p>
      <div class="list">${opts.map(d => `<button class="item" data-dow="${d.dow}"><div class="grow"><div class="title">${esc(d.title)}</div><div class="sub">${DAY_NAMES[d.dow]}</div></div>${chev}</button>`).join('')}</div>`);
    m.el.addEventListener('click', async e => {
      const b = e.target.closest('[data-dow]'); if (!b) return;
      const date = parseDate(sel); date.setHours(12);
      const s = newSessionFromPlan(dayPlan(+b.dataset.dow), date);
      s.status = 'done'; s.startedAt = date.getTime(); s.endedAt = date.getTime(); s.durationMin = 45;
      await saveSession(s); m.close(); location.hash = `#/session/${s.id}`;
    });
  };
}

// ---------- Editar una sesión ----------
export function viewSession(root, id) {
  const s = S.sessions.find(x => x.id === id);
  if (!s) { root.innerHTML = '<div class="card">Sesión no encontrada.</div>'; return; }
  let t = null;
  const save = () => { clearTimeout(t); t = setTimeout(() => saveSession(s), 300); };
  const draw = () => {
    root.innerHTML = `<section class="view">
      <button class="back" onclick="history.length>1?history.back():location.hash='#/history'">${ICONS.chevL} Volver</button>
      <div class="eyebrow">Editar registro</div><h1 style="font-size:26px">${esc(s.title)}</h1>
      ${s.status === 'active' ? `<a class="btn block" href="#/workout">${ICONS.play} Continuar este entrenamiento</a>` : ''}
      <div class="card grid2">
        <label class="field">Fecha<input type="date" id="s-date" value="${s.date}"></label>
        <label class="field">Duración (min)<input type="text" inputmode="numeric" id="s-dur" value="${sessionMinutes(s)}"></label>
      </div>
      ${s.items.map((it, i) => it.kind === 'ex' ? `<div class="card" data-i="${i}"><div class="card-title"><h3>${esc(it.name)}</h3><span class="muted">${esc(it.targetReps)} ${it.type === 'time' ? 's' : 'rep'}</span></div>
        <div class="set-head"><span>#</span><span>${it.type === 'time' ? '—' : `Peso (${W.label()})`}</span><span>${it.type === 'time' ? 'Seg.' : 'Reps'}</span><span>Hecho</span></div>
        ${it.sets.map((x, k) => `<div class="set-row" data-k="${k}"><span class="num-badge">${k + 1}</span>
          ${it.type === 'time' ? '<span></span>' : `<input type="text" inputmode="decimal" data-f="weight" value="${W.show(x.weight) ?? ''}" placeholder="${W.label()}">`}
          <input type="text" inputmode="numeric" data-f="reps" value="${x.reps ?? ''}">
          <button class="check ${x.done ? 'on' : ''}" data-a="done">${ICONS.check}</button></div>`).join('')}
        <div class="row" style="margin-top:8px"><button class="btn ghost small" data-a="add">${ICONS.plus} Serie</button>${it.sets.length > 1 ? `<button class="btn ghost small" data-a="rm">${ICONS.minus} Serie</button>` : ''}</div></div>`
      : `<div class="card" data-i="${i}"><div class="card-title"><h3>${esc(it.name)}</h3><button class="check ${it.done ? 'on' : ''}" data-a="cdone">${ICONS.check}</button></div>
        <div class="grid2">
          <label class="field">Duración (min)<input type="text" inputmode="decimal" data-c="duration" value="${it.duration ?? ''}"></label>
          <label class="field">Distancia (${D.label()})<input type="text" inputmode="decimal" data-c="distance" value="${D.show(it.distance) ?? ''}"></label>
          <label class="field">Velocidad media (${V.label()})<input type="text" inputmode="decimal" data-c="speed" value="${V.show(it.speed) ?? ''}"></label>
          <label class="field">Calorías (máquina)<input type="text" inputmode="numeric" data-c="calories" value="${it.calories ?? ''}"></label>
        </div></div>`).join('')}
      <div class="card stack"><h3>Cómo me sentí</h3>
        <div class="chips" id="s-feel">${FEELINGS.map(f => `<button class="chip ${s.feeling === f ? 'on' : ''}" data-f="${f}">${f}</button>`).join('')}</div>
        <textarea id="s-notes" placeholder="Notas">${esc(s.notes || '')}</textarea></div>
      <button class="btn block" id="s-ok">Guardar cambios</button>
      <button class="btn danger block" id="s-del">${ICONS.trash} Eliminar este registro</button>
    </section>`;
    bind();
  };
  const bind = () => {
    $('#s-date', root).onchange = e => { if (e.target.value) { s.date = e.target.value; s.dow = dowOf(parseDate(s.date)); save(); } };
    $('#s-dur', root).oninput = e => { s.durationMin = num(e.target.value); save(); };
    root.querySelector('.view').addEventListener('input', e => {
      const card = e.target.closest('[data-i]'); if (!card) return;
      const it = s.items[+card.dataset.i];
      const f = e.target.closest('[data-f]'); const c = e.target.closest('[data-c]');
      if (f && it.kind === 'ex') { it.sets[+f.closest('[data-k]').dataset.k][f.dataset.f] = f.dataset.f === 'weight' ? W.store(num(f.value)) : num(f.value); save(); }
      if (c) { const k = c.dataset.c, v = num(c.value); it[k] = k === 'distance' ? D.store(v) : k === 'speed' ? V.store(v) : v; save(); }
    });
    root.querySelector('.view').addEventListener('click', e => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const it = s.items[+b.closest('[data-i]').dataset.i];
      const a = b.dataset.a;
      if (a === 'done') { const x = it.sets[+b.closest('[data-k]').dataset.k]; x.done = !x.done; }
      if (a === 'add') { const l = it.sets[it.sets.length - 1] || {}; it.sets.push({ weight: l.weight ?? null, reps: l.reps ?? null, done: true }); }
      if (a === 'rm') it.sets.pop();
      if (a === 'cdone') it.done = !it.done;
      saveSession(s); draw();
    });
    $('#s-feel', root).addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; s.feeling = s.feeling === b.dataset.f ? null : b.dataset.f; saveSession(s); draw(); });
    $('#s-notes', root).oninput = e => { s.notes = e.target.value; save(); };
    $('#s-ok', root).onclick = async () => { clearTimeout(t); await saveSession(s); toast('Cambios guardados'); };
    $('#s-del', root).onclick = async () => {
      if (!(await confirmDialog('¿Eliminar este registro de entrenamiento?', 'Eliminar', true))) return;
      await deleteSession(s.id); toast('Registro eliminado'); location.hash = '#/history';
    };
  };
  draw();
}
