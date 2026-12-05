// Utilidades de interfaz: iconos, modales, avisos, sonido, gráficos y formato.
import { MONTHS } from './data.js';

const P = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
export const ICONS = {
  home: P('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-5h4v5"/>'),
  plan: P('<rect x="3.5" y="4.5" width="17" height="16" rx="3"/><path d="M3.5 9.5h17M8 3v3M16 3v3"/>'),
  progress: P('<path d="M4 19h16"/><path d="m5 15 4-4 3 3 6-7"/><path d="M15 7h3v3"/>'),
  history: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  wellness: P('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>'),
  gear: P('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>'),
  play: P('<path d="M8 5.5v13l10.5-6.5Z" fill="currentColor"/>'),
  check: P('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 'stroke-width="2.4"'),
  chevR: P('<path d="m9 5 7 7-7 7"/>'),
  chevL: P('<path d="m15 5-7 7 7 7"/>'),
  plus: P('<path d="M12 5v14M5 12h14"/>'),
  minus: P('<path d="M5 12h14"/>'),
  x: P('<path d="M6 6l12 12M18 6 6 18"/>'),
  trash: P('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>'),
  up: P('<path d="m6 15 6-6 6 6"/>'),
  down: P('<path d="m6 9 6 6 6-6"/>'),
  edit: P('<path d="M4 20h4L19 9l-4-4L4 16v4Z"/>'),
  clock: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  flame: P('<path d="M12 21c-4 0-6.5-2.6-6.5-6.2C5.5 10 10 8 10 3c3 1.5 8.5 5.5 8.5 11.6 0 3.8-2.6 6.4-6.5 6.4Z"/>'),
  leaf: P('<path d="M5 19c0-8 6-13 15-14-1 9-6 15-14 15"/><path d="M5 19 13 11"/>'),
  info: P('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'),
  spark: P('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>'),
  medal: P('<circle cx="12" cy="14" r="5.5"/><path d="M8.5 9.5 6 3h4l2 4 2-4h4l-2.5 6.5"/>'),
  camera: P('<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4Z"/><circle cx="12" cy="13" r="3.5"/>'),
  drop: P('<path d="M12 3.5s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/>'),
  moon: P('<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/>'),
  pause: P('<path d="M9 5v14M15 5v14"/>', 'stroke-width="2.4"'),
  skip: P('<path d="M6 5.5v13l9-6.5ZM18 5v14"/>'),
  download: P('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
  upload: P('<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>'),
  swap: P('<path d="M7 7h12l-3-3M17 17H5l3 3"/>'),
};

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function toast(msg, ms = 2200) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}

// Modal tipo hoja inferior. Devuelve { el, close }.
export function modal(html, { onClose } = {}) {
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal" role="dialog"><div class="grab"></div>${html}</div>`;
  const close = () => { bg.remove(); onClose && onClose(); };
  bg.addEventListener('click', e => { if (e.target === bg) close(); });
  document.body.appendChild(bg);
  return { el: bg.querySelector('.modal'), close };
}

export function confirmDialog(text, okLabel = 'Aceptar', danger = false) {
  return new Promise(resolve => {
    const m = modal(`<h3>${esc(text)}</h3><div class="grid2"><button class="btn ghost" data-r="0">Cancelar</button><button class="btn ${danger ? 'danger' : ''}" data-r="1">${esc(okLabel)}</button></div>`,
      { onClose: () => resolve(false) });
    m.el.addEventListener('click', e => {
      const b = e.target.closest('[data-r]'); if (!b) return;
      const r = b.dataset.r === '1'; m.el.parentElement.remove(); resolve(r);
    });
  });
}

// ---------- Sonido (Web Audio) ----------
let actx = null;
export function unlockAudio() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // Safari 17+: suena aunque esté en silencio
  } catch (e) { /* */ }
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
  if (actx.state === 'suspended') actx.resume();
}
export function beep(pattern = [0], freq = 880, enabled = true) {
  if (enabled && actx) {
    const t0 = actx.currentTime;
    pattern.forEach(off => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0 + off);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + off + 0.28);
      o.connect(g).connect(actx.destination);
      o.start(t0 + off); o.stop(t0 + off + 0.3);
    });
  }
  if (navigator.vibrate) navigator.vibrate(200); // no disponible en iPhone; sí en Android
}

// ---------- Pantalla encendida ----------
let wakeLock = null;
export async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && document.body.classList.contains('in-workout')) keepAwake(true); });

// ---------- Formato ----------
export const mmss = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const fmtNum = (n, d = 1) => (n == null || isNaN(n)) ? '—' : Number(n).toLocaleString('es-ES', { maximumFractionDigits: d });
export const parseDate = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
export const fmtDate = (iso, opts = {}) => {
  const d = typeof iso === 'string' ? parseDate(iso) : iso;
  return opts.short ? `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}` : `${d.getDate()} de ${MONTHS[d.getMonth()]}${opts.year ? ' de ' + d.getFullYear() : ''}`;
};
export const dowOf = d => ((d.getDay() + 6) % 7) + 1; // 1 = lunes
export function mondayOf(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (dowOf(x) - 1)); return x; }
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const num = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; };

// ---------- Gráficos (SVG, una serie) ----------
let chartSeq = 0;
// points: [{ label, value, sub? }]
export function lineChart(points, { unit = '', height = 170, baseline = true } = {}) {
  if (!points.length) return `<div class="empty">Aún no hay datos para mostrar.</div>`;
  const id = 'c' + (++chartSeq);
  const W = 340, H = height, L = 36, R = 12, T = 14, B = 26;
  const vals = points.map(p => p.value);
  let min = Math.min(...vals), max = Math.max(...vals);
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.12; min -= pad; max += pad;
  const x = i => points.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (points.length - 1);
  const y = v => T + (H - T - B) * (1 - (v - min) / (max - min));
  const ticks = [min + (max - min) * 0.1, (min + max) / 2, max - (max - min) * 0.1];
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" data-chart="${id}" role="img" aria-label="Gráfico de evolución">`;
  s += `<defs><linearGradient id="areaGrad" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1f5560" stop-opacity=".16"/><stop offset="1" stop-color="#1f5560" stop-opacity="0"/></linearGradient></defs>`;
  ticks.forEach(t => { s += `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text class="axis" x="${L - 6}" y="${y(t) + 4}" text-anchor="end">${fmtNum(t, Math.abs(max - min) < 10 ? 1 : 0)}</text>`; });
  const line = points.map((p, i) => `${x(i)},${y(p.value)}`).join(' ');
  if (points.length > 1) {
    s += `<polygon class="area" points="${x(0)},${H - B} ${line} ${x(points.length - 1)},${H - B}"/>`;
    s += `<polyline class="line" points="${line}"/>`;
  }
  const labelIdx = points.length <= 4 ? points.map((_, i) => i) : [0, Math.floor((points.length - 1) / 2), points.length - 1];
  labelIdx.forEach(i => { s += `<text class="axis" x="${x(i)}" y="${H - 6}" text-anchor="middle">${esc(points[i].label)}</text>`; });
  points.forEach((p, i) => { s += `<circle class="pt${baseline && i === 0 ? ' base' : ''}" cx="${x(i)}" cy="${y(p.value)}" r="${points.length > 24 ? 3 : 4.5}"/>`; });
  s += `<g class="tip" style="display:none"><line class="cross" y1="${T}" y2="${H - B}"/><rect class="tip-bg" rx="8" height="24"/><text class="tip-t" text-anchor="middle"></text></g>`;
  s += `<rect x="${L}" y="0" width="${W - L - R}" height="${H}" fill="transparent" class="hit"/></svg>`;
  chartData.set(id, { pts: points.map((p, i) => ({ x: x(i), y: y(p.value), t: `${p.label}: ${fmtNum(p.value)}${unit ? ' ' + unit : ''}${p.sub ? ' · ' + p.sub : ''}` })), W });
  return s;
}

// values: [{ label, value }]; highlight último
export function barChart(points, { unit = '', height = 150 } = {}) {
  if (!points.length) return `<div class="empty">Aún no hay datos.</div>`;
  const id = 'c' + (++chartSeq);
  const W = 340, H = height, L = 10, R = 10, T = 18, B = 24;
  const max = Math.max(...points.map(p => p.value), 1);
  const bw = (W - L - R) / points.length;
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" data-chart="${id}" role="img" aria-label="Gráfico de barras">`;
  s += `<line class="grid" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/>`;
  const pts = [];
  points.forEach((p, i) => {
    const h = (H - T - B) * (p.value / max), bx = L + i * bw + bw * 0.2, w = bw * 0.6, by = H - B - h;
    if (h > 0) s += `<path class="bar${i === points.length - 1 ? '' : ' alt'}" d="M${bx},${H - B} V${by + Math.min(4, h)} Q${bx},${by} ${bx + Math.min(4, w / 2)},${by} H${bx + w - Math.min(4, w / 2)} Q${bx + w},${by} ${bx + w},${by + Math.min(4, h)} V${H - B} Z"/>`;
    s += `<text class="axis" x="${bx + w / 2}" y="${H - 7}" text-anchor="middle">${esc(p.label)}</text>`;
    pts.push({ x: bx + w / 2, y: by, t: `${p.label}: ${fmtNum(p.value)}${unit ? ' ' + unit : ''}` });
  });
  const last = points[points.length - 1];
  if (last.value > 0) s += `<text class="axis" x="${pts[pts.length - 1].x}" y="${pts[pts.length - 1].y - 5}" text-anchor="middle">${fmtNum(last.value)}</text>`;
  s += `<g class="tip" style="display:none"><line class="cross" y1="${T}" y2="${H - B}"/><rect class="tip-bg" rx="8" height="24"/><text class="tip-t" text-anchor="middle"></text></g>`;
  s += `<rect x="0" y="0" width="${W}" height="${H}" fill="transparent" class="hit"/></svg>`;
  chartData.set(id, { pts, W });
  return s;
}

const chartData = new Map();
// Interacción: tocar/deslizar sobre el gráfico muestra el valor del punto más cercano.
function chartPointer(e) {
  const svg = e.target.closest && e.target.closest('svg.chart');
  if (!svg) return;
  const d = chartData.get(svg.dataset.chart); if (!d) return;
  const rect = svg.getBoundingClientRect();
  const cx = (e.touches ? e.touches[0].clientX : e.clientX);
  const px = (cx - rect.left) * (d.W / rect.width);
  let best = d.pts[0];
  for (const p of d.pts) if (Math.abs(p.x - px) < Math.abs(best.x - px)) best = p;
  const tip = svg.querySelector('.tip'); tip.style.display = '';
  const cross = tip.querySelector('line'); cross.setAttribute('x1', best.x); cross.setAttribute('x2', best.x);
  const text = tip.querySelector('text'); text.textContent = best.t;
  const tw = best.t.length * 6.4 + 16;
  const tx = Math.max(tw / 2 + 2, Math.min(d.W - tw / 2 - 2, best.x));
  const ty = Math.max(2, best.y - 34);
  text.setAttribute('x', tx); text.setAttribute('y', ty + 16);
  const r = tip.querySelector('rect'); r.setAttribute('x', tx - tw / 2); r.setAttribute('y', ty); r.setAttribute('width', tw);
}
document.addEventListener('pointerdown', chartPointer);
document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) chartPointer(e); });
document.addEventListener('pointerleave', e => { const svg = e.target.closest && e.target.closest('svg.chart'); if (svg) svg.querySelector('.tip').style.display = 'none'; }, true);

// Reduce una imagen a JPEG (máx. 1280 px) para ahorrar espacio local.
export function shrinkImage(file, max = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => b ? resolve(b) : reject(new Error('No se pudo procesar la imagen')), 'image/jpeg', quality);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Formato de imagen no compatible')); };
    img.src = url;
  });
}
