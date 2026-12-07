// Progreso: medidas corporales, fuerza y fotos (todo local).
import { db, uid, todayISO } from './db.js';
import { S, strengthHistory, personalRecords } from './store.js';
import { ICONS, $, $$, esc, toast, modal, confirmDialog, fmtNum, fmtDate, lineChart, num, shrinkImage } from './ui.js';
import { W } from './units.js';

const METRICS = [
  { k: 'weight', l: 'Peso', get u() { return W.label(); } },
  { k: 'waist', l: 'Cintura', u: 'cm' },
  { k: 'abdomen', l: 'Abdomen', u: 'cm' },
  { k: 'arm', l: 'Brazo', u: 'cm' },
  { k: 'hip', l: 'Cadera', u: 'cm' },
];
let tab = 'body', metric = 'weight', strengthEx = null;
const urls = [];

export async function viewProgress(root) {
  urls.forEach(u => URL.revokeObjectURL(u)); urls.length = 0;
  root.innerHTML = `<section class="view">
    <div class="topbar"><div><div class="eyebrow">Tu evolución</div><h1>Progreso</h1></div></div>
    <div class="seg" id="gtabs">
      <button data-t="body" class="${tab === 'body' ? 'on' : ''}">Medidas</button>
      <button data-t="strength" class="${tab === 'strength' ? 'on' : ''}">Fuerza</button>
      <button data-t="photos" class="${tab === 'photos' ? 'on' : ''}">Fotos</button>
    </div><div id="gbody" class="stack" style="gap:16px"></div></section>`;
  $('#gtabs', root).addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; viewProgress(root); } });
  const body = $('#gbody', root);
  if (tab === 'body') await bodyTab(body, root);
  else if (tab === 'strength') strengthTab(body, root);
  else await photosTab(body, root);
}

// ---------- Medidas ----------
async function bodyTab(el, root) {
  const raw = (await db.all('measurements')).sort((a, b) => a.date.localeCompare(b.date));
  const rows = raw.map(r => ({ ...r, weight: W.show(r.weight) })); // peso corporal en la unidad elegida
  const series = m => rows.filter(r => r[m] != null);
  const card = m => {
    const s = series(m.k);
    if (!s.length) return `<button class="stat" data-m="${m.k}" style="border:0;text-align:left;cursor:pointer;${metric === m.k ? 'outline:2px solid var(--petrol-mid)' : ''}"><div class="lbl">${m.l}</div><div class="num">—</div><div class="lbl">sin datos</div></button>`;
    const first = s[0][m.k], cur = s[s.length - 1][m.k], d = cur - first;
    return `<button class="stat" data-m="${m.k}" style="border:0;text-align:left;cursor:pointer;${metric === m.k ? 'outline:2px solid var(--petrol-mid)' : ''}">
      <div class="lbl">${m.l}</div><div class="num">${fmtNum(cur)} <span style="font-size:14px">${m.u}</span></div>
      <div class="delta">${s.length > 1 ? `${d > 0 ? '+' : d < 0 ? '−' : '±'}${fmtNum(Math.abs(d))} ${m.u} desde el inicio` : 'Medida inicial'}</div></button>`;
  };
  const M = METRICS.find(x => x.k === metric);
  const s = series(metric);
  el.innerHTML = `
    <button class="btn block" id="m-new">${ICONS.plus} Registrar medidas</button>
    <div class="grid2">${METRICS.map(card).join('')}</div>
    <div class="card"><div class="card-title"><h3>${M.l} (${M.u})</h3><span class="muted">toca un punto</span></div>
      ${lineChart(s.map(r => ({ label: fmtDate(r.date, { short: true }), value: r[metric] })), { unit: M.u })}
      ${s.length > 1 ? `<p class="muted" style="margin-top:8px">Inicial ${fmtNum(s[0][metric])} ${M.u} (${fmtDate(s[0].date, { short: true })}) · Actual ${fmtNum(s[s.length - 1][metric])} ${M.u} · Cambio ${fmtNum(s[s.length - 1][metric] - s[0][metric])} ${M.u}</p>` : ''}
    </div>
    ${rows.length ? `<div class="card"><h3 style="margin-bottom:6px">Comparación con tus medidas iniciales</h3>
      <table class="simple"><thead><tr><th>Medida</th><th>Inicial</th><th>Actual</th><th>Cambio</th></tr></thead><tbody>
      ${METRICS.map(m => { const ss = series(m.k); if (!ss.length) return ''; const a = ss[0][m.k], b = ss[ss.length - 1][m.k];
        return `<tr><td>${m.l}</td><td>${fmtNum(a)}</td><td>${fmtNum(b)}</td><td><b>${b - a > 0 ? '+' : ''}${fmtNum(b - a)} ${m.u}</b></td></tr>`; }).join('')}
      </tbody></table></div>
    <div class="card"><h3 style="margin-bottom:6px">Registros</h3>${rows.slice().reverse().map(r => `<button class="item" data-id="${r.id}"><div class="grow"><div class="title">${fmtDate(r.date, { year: true })}</div>
      <div class="sub">${METRICS.filter(m => r[m.k] != null).map(m => `${m.l} ${fmtNum(r[m.k])}`).join(' · ')}</div></div>${ICONS.edit.replace('<svg', '<svg class="chev"')}</button>`).join('')}</div>` : ''}
    <p class="muted">Consejo: mídete cada 2–4 semanas, a la misma hora y en las mismas condiciones (por ejemplo, en ayunas). Cintura: a la altura más estrecha; abdomen: a la altura del ombligo; brazo: en la parte media, relajado; cadera: en la zona más ancha.</p>`;
  el.addEventListener('click', e => {
    const m = e.target.closest('[data-m]'); if (m) { metric = m.dataset.m; viewProgress(root); return; }
    const it = e.target.closest('[data-id]'); if (it) editMeasure(raw.find(r => r.id === it.dataset.id), root);
  });
  $('#m-new', el).onclick = () => editMeasure(null, root);
}

function editMeasure(r, root) {
  const isNew = !r;
  r = r || { id: uid(), date: todayISO() };
  const m = modal(`<h3>${isNew ? 'Nuevas medidas' : 'Editar medidas'}</h3>
    <label class="field">Fecha<input type="date" id="mm-date" value="${r.date}"></label>
    <div class="grid2">${METRICS.map(x => `<label class="field">${x.l} (${x.u})<input type="text" inputmode="decimal" data-k="${x.k}" value="${(x.k === 'weight' ? W.show(r[x.k]) : r[x.k]) ?? ''}"></label>`).join('')}</div>
    <label class="field">Notas<input type="text" id="mm-notes" value="${esc(r.notes || '')}"></label>
    <button class="btn block" id="mm-save">Guardar</button>
    ${!isNew ? '<button class="btn danger block" id="mm-del">Eliminar registro</button>' : ''}`);
  $('#mm-save', m.el).onclick = async () => {
    r.date = $('#mm-date', m.el).value || todayISO();
    $$('[data-k]', m.el).forEach(i => { r[i.dataset.k] = i.dataset.k === 'weight' ? W.store(num(i.value)) : num(i.value); });
    r.notes = $('#mm-notes', m.el).value.trim();
    if (METRICS.every(x => r[x.k] == null)) { toast('Introduce al menos una medida'); return; }
    await db.put('measurements', r); m.close(); toast('Medidas guardadas'); viewProgress(root);
  };
  $('#mm-del', m.el) && ($('#mm-del', m.el).onclick = async () => {
    if (!(await confirmDialog('¿Eliminar este registro?', 'Eliminar', true))) return;
    await db.del('measurements', r.id); viewProgress(root);
  });
}

// ---------- Fuerza ----------
function strengthTab(el, root) {
  const prs = personalRecords();
  const exs = Object.values(S.exercises).filter(e => strengthHistory(e.id).length);
  if (!strengthEx || !exs.some(e => e.id === strengthEx)) strengthEx = exs[0]?.id || null;
  if (!exs.length) { el.innerHTML = `<div class="card empty">Cuando completes tus primeros entrenamientos verás aquí la evolución de tus pesos y tus récords.</div>`; return; }
  const ex = S.exercises[strengthEx];
  const h = strengthHistory(strengthEx);
  const isTime = ex.type === 'time';
  const pts = h.filter(x => x.best != null).map(x => ({ label: fmtDate(x.date, { short: true }), value: isTime ? x.best : W.show(x.best) }));
  const e1 = h.filter(x => x.e1rm).map(x => ({ label: fmtDate(x.date, { short: true }), value: W.show(x.e1rm) }));
  el.innerHTML = `
    <div class="tabs-inline">${exs.map(e => `<button class="chip ${e.id === strengthEx ? 'on' : ''}" data-ex="${e.id}" style="white-space:nowrap">${esc(e.name)}</button>`).join('')}</div>
    <div class="card"><div class="card-title"><h3>${esc(ex.name)}</h3><a class="muted" href="#/ex/${ex.id}">Ver ficha</a></div>
      <div class="muted" style="margin-bottom:6px">${isTime ? 'Mejor tiempo (s)' : `Peso máximo por sesión (${W.label()})`}</div>
      ${pts.length ? lineChart(pts, { unit: isTime ? 's' : W.label() }) : '<div class="empty">Registra el peso en tus series para ver la curva.</div>'}
      ${pts.length > 1 ? `<p class="muted" style="margin-top:8px">Primera sesión ${fmtNum(pts[0].value)} → ahora ${fmtNum(pts[pts.length - 1].value)} ${isTime ? 's' : W.label()} (${pts[0].value ? `${pts[pts.length - 1].value >= pts[0].value ? '+' : ''}${fmtNum(((pts[pts.length - 1].value - pts[0].value) / pts[0].value) * 100, 0)} %` : ''})</p>` : ''}
    </div>
    ${e1.length > 1 ? `<div class="card"><h3 style="margin-bottom:4px">Fuerza estimada (1RM, ${W.label()})</h3><p class="muted" style="margin-bottom:6px">Combina peso y repeticiones (fórmula de Epley): sube aunque solo añadas repeticiones.</p>${lineChart(e1, { unit: W.label() })}</div>` : ''}
    <div class="card"><h3 style="margin-bottom:6px">Récords personales</h3>
      ${prs.map(p => `<div class="pr"><span class="medal">${ICONS.medal}</span><div class="grow"><b>${esc(p.ex.name)}</b><div class="muted">${esc(p.label)} · ${fmtDate(p.date, { short: true })}${p.first != null && p.first !== p.value ? ` · empezaste con ${W.fmt(p.first)}` : ''}</div></div></div>`).join('')}
    </div>`;
  el.addEventListener('click', e => { const b = e.target.closest('[data-ex]'); if (b) { strengthEx = b.dataset.ex; viewProgress(root); } });
}

// ---------- Fotos ----------
async function photosTab(el, root) {
  const photos = (await db.all('photos')).sort((a, b) => a.date.localeCompare(b.date));
  const u = p => { const x = URL.createObjectURL(p.blob); urls.push(x); return x; };
  const first = photos[0], last = photos[photos.length - 1];
  el.innerHTML = `
    <div class="hint petrol">${ICONS.info}<div>Las fotos se guardan solo en este iPhone, dentro de la app. No se suben a ningún servidor. Se incluyen en la copia de seguridad si eliges “Exportar todo”.</div></div>
    <label class="btn block" style="cursor:pointer">${ICONS.camera} Añadir foto<input type="file" accept="image/*" id="ph-in" hidden></label>
    ${photos.length > 1 ? `<div class="card"><h3 style="margin-bottom:8px">Antes y ahora</h3><div class="compare">
      <div><img src="${u(first)}" alt="Primera foto"><div class="muted" style="text-align:center">${fmtDate(first.date, { short: true })}</div></div>
      <div><img src="${u(last)}" alt="Foto más reciente"><div class="muted" style="text-align:center">${fmtDate(last.date, { short: true })}</div></div></div></div>` : ''}
    ${photos.length ? `<div class="photos">${photos.slice().reverse().map(p => `<button class="ph" data-id="${p.id}"><img src="${u(p)}" alt="Foto de progreso" loading="lazy"><span>${fmtDate(p.date, { short: true })}</span></button>`).join('')}</div>`
      : '<div class="card empty">Aún no hay fotos. Son opcionales: úsalas solo si te resultan útiles.</div>'}`;
  $('#ph-in', el).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const blob = await shrinkImage(f);
      await db.put('photos', { id: uid(), date: todayISO(), blob, note: '' });
      toast('Foto guardada'); viewProgress(root);
    } catch (err) { toast(err.message); }
  };
  el.addEventListener('click', e => {
    const b = e.target.closest('.ph'); if (!b) return;
    const p = photos.find(x => x.id === b.dataset.id);
    const m = modal(`<img src="${u(p)}" style="width:100%;border-radius:16px" alt="Foto de progreso">
      <label class="field">Fecha<input type="date" id="pp-date" value="${p.date}"></label>
      <label class="field">Nota<input type="text" id="pp-note" value="${esc(p.note || '')}"></label>
      <button class="btn block" id="pp-save">Guardar</button><button class="btn danger block" id="pp-del">Eliminar foto</button>`);
    $('#pp-save', m.el).onclick = async () => { p.date = $('#pp-date', m.el).value || p.date; p.note = $('#pp-note', m.el).value; await db.put('photos', p); m.close(); viewProgress(root); };
    $('#pp-del', m.el).onclick = async () => { if (await confirmDialog('¿Eliminar esta foto?', 'Eliminar', true)) { await db.del('photos', p.id); m.close(); viewProgress(root); } };
  });
}
