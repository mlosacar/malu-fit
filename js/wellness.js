// Sauna y bienestar: registro diario y temporizador de sauna.
import { db, todayISO } from './db.js';
import { S } from './store.js';
import { ICONS, $, $$, esc, toast, fmtDate, fmtNum, mmss, beep, unlockAudio, keepAwake, num, lineChart, confirmDialog } from './ui.js';
import { MOODS, FEELINGS } from './data.js';

let date = null;
const SAUNA = { end: 0, total: 0, iv: null, mins: 0 };

export async function viewWellness(root) {
  if (!date) date = todayISO();
  const w = (await db.get('wellness', date)) || { id: date, date };
  const all = (await db.all('wellness')).sort((a, b) => a.date.localeCompare(b.date));
  const recent = all.slice(-14);
  const scale = (k, lo, hi) => `<div class="scale" data-k="${k}">${[1, 2, 3, 4, 5].map(v => `<button data-v="${v}" class="${w[k] === v ? 'on' : ''}">${v}</button>`).join('')}</div>
    <div class="row between muted" style="font-size:12px"><span>${lo}</span><span>${hi}</span></div>`;
  const stepper = (k, step, unit, ph) => `<div class="row"><span>${unit}</span><div class="stepper"><button data-st="${k}" data-d="-${step}" aria-label="Menos">−</button><input type="text" inputmode="decimal" data-k="${k}" value="${w[k] ?? ''}" placeholder="${ph}"><button data-st="${k}" data-d="${step}" aria-label="Más">+</button></div></div>`;
  const running = !!SAUNA.iv;

  root.innerHTML = `<section class="view">
    <div class="topbar"><div><div class="eyebrow">Recuperación</div><h1>Sauna y bienestar</h1></div></div>

    <div class="card stack" id="sauna">
      <div class="card-title" style="margin:0"><h3>Temporizador de sauna</h3><span class="tag gold">Recuperación</span></div>
      <div class="ring"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52" fill="none" stroke-width="7"/>
        <circle class="fg" id="sa-ring" cx="60" cy="60" r="52" fill="none" stroke-width="7" stroke-linecap="round" stroke-dasharray="326.7" stroke-dashoffset="${running ? 0 : 326.7}"/></svg>
        <div class="center"><div><div class="big" id="sa-t">${running ? '' : '0:00'}</div><div class="muted" id="sa-l">${running ? 'en curso' : 'elige un tiempo'}</div></div></div></div>
      <div class="grid3">${[5, 10, 15].map(m => `<button class="btn ${running ? 'ghost' : 'light'}" data-sauna="${m}">${m} min</button>`).join('')}</div>
      ${running ? `<button class="btn ghost block" id="sa-stop">Salir antes</button>` : ''}
      <details class="howto"><summary>Recomendaciones de seguridad ${ICONS.down.replace('<svg', '<svg style="width:20px;height:20px"')}</summary>
        <ul class="sauna-tips">
          <li>La sauna es para relajarte y recuperarte; no quema grasa. El peso que pierdes es agua y se recupera al hidratarte.</li>
          <li>Empieza con 5–10 minutos. No superes 15 minutos por sesión.</li>
          <li>Bebe agua antes y después (un vaso de 250–500 ml).</li>
          <li>Sal de inmediato si sientes mareo, náuseas, dolor de cabeza o palpitaciones.</li>
          <li>Espera unos minutos tras entrenar intenso, y evita el alcohol antes o durante la sesión.</li>
          <li>Levántate despacio y enfría el cuerpo gradualmente (ducha templada).</li>
          <li>Si tienes presión arterial alta o baja, problemas cardíacos, estás embarazada o tomas medicación, consulta a tu médico antes de usarla.</li>
        </ul></details>
    </div>

    <div class="card stack" id="wform">
      <div class="row between"><h3>Registro del día</h3><input type="date" id="w-date" value="${date}" style="width:auto;min-height:40px;font-size:15px"></div>
      <div class="w-steps">
        ${stepper('sauna', 5, 'Sauna (min)', '0')}
        ${stepper('water', 0.25, 'Agua (litros)', '0')}
        ${stepper('sleep', 0.5, 'Sueño (horas)', '0')}
      </div>
      <label class="field">Nivel de energía</label>${scale('energy', 'Muy baja', 'Muy alta')}
      <label class="field">Nivel de estrés</label>${scale('stress', 'Muy bajo', 'Muy alto')}
      <label class="field">Estado de ánimo</label>
      <div class="chips" data-chips="mood">${MOODS.map(m => `<button class="chip ${w.mood === m ? 'on' : ''}" data-v="${m}">${m}</button>`).join('')}</div>
      <label class="field">Molestias físicas<input type="text" data-k="pain" value="${esc(w.pain || '')}" placeholder="Ej. rodilla derecha, zona lumbar… (vacío si ninguna)"></label>
      <label class="field">Cómo me sentí después de entrenar</label>
      <div class="chips" data-chips="post">${FEELINGS.map(m => `<button class="chip ${w.post === m ? 'on' : ''}" data-v="${m}">${m}</button>`).join('')}</div>
      <label class="field">Notas<textarea data-k="notes" placeholder="Opcional">${esc(w.notes || '')}</textarea></label>
      <p class="muted" id="w-saved">Se guarda automáticamente.</p>
    </div>

    ${recent.some(r => r.sleep != null) ? `<div class="card"><h3 style="margin-bottom:6px">Horas de sueño (últimos registros)</h3>${lineChart(recent.filter(r => r.sleep != null).map(r => ({ label: fmtDate(r.date, { short: true }), value: r.sleep })), { unit: 'h', baseline: false })}</div>` : ''}
    ${recent.some(r => r.energy != null) ? `<div class="card"><h3 style="margin-bottom:6px">Energía (1–5)</h3>${lineChart(recent.filter(r => r.energy != null).map(r => ({ label: fmtDate(r.date, { short: true }), value: r.energy })), { baseline: false })}</div>` : ''}

    ${all.length ? `<div class="card"><h3 style="margin-bottom:6px">Registros anteriores</h3>${all.slice().reverse().slice(0, 30).map(r => `<button class="item" data-date="${r.date}"><div class="grow"><div class="title">${fmtDate(r.date, { year: true })}</div>
      <div class="sub">${[r.sauna ? `Sauna ${r.sauna} min` : '', r.water ? `${fmtNum(r.water, 2)} L` : '', r.sleep ? `${fmtNum(r.sleep)} h sueño` : '', r.energy ? `energía ${r.energy}/5` : '', r.stress ? `estrés ${r.stress}/5` : '', r.mood || '', r.pain ? `molestias: ${esc(r.pain)}` : ''].filter(Boolean).join(' · ')}</div></div></button>`).join('')}</div>` : ''}
  </section>`;

  let t = null;
  const save = () => { clearTimeout(t); t = setTimeout(async () => { await db.put('wellness', w); const n = $('#w-saved', root); if (n) n.textContent = 'Guardado ✓'; }, 300); };
  const form = $('#wform', root);
  form.addEventListener('input', e => {
    const f = e.target.closest('[data-k]'); if (!f || f.id === 'w-date') return;
    w[f.dataset.k] = ['pain', 'notes'].includes(f.dataset.k) ? f.value : num(f.value); save();
  });
  form.addEventListener('click', e => {
    const st = e.target.closest('[data-st]');
    if (st) { const k = st.dataset.st; w[k] = Math.max(0, +((w[k] || 0) + parseFloat(st.dataset.d)).toFixed(2)); form.querySelector(`input[data-k="${k}"]`).value = w[k]; save(); return; }
    const sc = e.target.closest('.scale button');
    if (sc) { const k = sc.parentElement.dataset.k; w[k] = +sc.dataset.v; $$('button', sc.parentElement).forEach(b => b.classList.toggle('on', b === sc)); save(); return; }
    const ch = e.target.closest('[data-chips] .chip');
    if (ch) { const k = ch.parentElement.dataset.chips; w[k] = w[k] === ch.dataset.v ? null : ch.dataset.v; $$('.chip', ch.parentElement).forEach(b => b.classList.toggle('on', b.dataset.v === w[k])); save(); }
  });
  $('#w-date', root).onchange = e => { if (e.target.value) { date = e.target.value; viewWellness(root); } };
  root.querySelector('.view').addEventListener('click', e => { const b = e.target.closest('[data-date]'); if (b) { date = b.dataset.date; viewWellness(root); window.scrollTo(0, 0); } });

  // Sauna
  $('#sauna', root).addEventListener('click', async e => {
    const b = e.target.closest('[data-sauna]');
    if (b) {
      if (SAUNA.iv && !(await confirmDialog('¿Reiniciar el temporizador de sauna?', 'Reiniciar'))) return;
      unlockAudio(); keepAwake(true);
      SAUNA.mins = +b.dataset.sauna; SAUNA.total = SAUNA.mins * 60; SAUNA.end = Date.now() + SAUNA.total * 1000;
      clearInterval(SAUNA.iv); SAUNA.iv = setInterval(() => saunaTick(root), 500);
      viewWellness(root);
    }
    if (e.target.closest('#sa-stop')) finishSauna(root, true);
  });
  if (running) saunaTick(root);
}

function saunaTick(root) {
  const left = (SAUNA.end - Date.now()) / 1000;
  const t = document.getElementById('sa-t'), ring = document.getElementById('sa-ring'), l = document.getElementById('sa-l');
  if (t) t.textContent = mmss(Math.ceil(left));
  if (l) l.textContent = `de ${SAUNA.mins} min`;
  if (ring) ring.setAttribute('stroke-dashoffset', String(326.7 * (1 - Math.max(0, left) / SAUNA.total)));
  if (left <= 0) finishSauna(root, false);
}

async function finishSauna(root, early) {
  clearInterval(SAUNA.iv); SAUNA.iv = null; keepAwake(false);
  const done = Math.max(1, Math.round((SAUNA.total - Math.max(0, (SAUNA.end - Date.now()) / 1000)) / 60));
  beep([0, 0.4, 0.8], 740, S.settings.sound);
  const today = todayISO();
  const w = (await db.get('wellness', today)) || { id: today, date: today };
  w.sauna = (w.sauna || 0) + done;
  await db.put('wellness', w);
  toast(`${early ? 'Sauna terminada' : 'Tiempo cumplido'}: ${done} min registrados. Recuerda hidratarte.`, 3500);
  if (location.hash === '#/wellness') { date = today; viewWellness(root); }
}
