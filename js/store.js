// Estado en memoria + reglas de entrenamiento (series, duración, progresión, récords).
import { db, uid, todayISO, DEFAULT_SETTINGS } from './db.js';
import { parseDate, dowOf, mondayOf, addDays, fmtNum } from './ui.js';
import { W, weightText } from './units.js';

export const S = { settings: null, plan: null, exercises: {}, cardio: {}, sessions: [], routines: [] };

export async function loadAll() {
  S.settings = { ...DEFAULT_SETTINGS, ...(await db.getKV('settings', {})) };
  S.plan = await db.getKV('plan');
  S.routines = await db.getKV('routines', []);
  S.exercises = Object.fromEntries((await db.all('exercises')).map(e => [e.id, e]));
  S.cardio = Object.fromEntries((await db.all('cardio')).map(c => [c.id, c]));
  S.sessions = (await db.all('sessions')).sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt);
}
export const saveSettings = () => db.setKV('settings', S.settings);
export const savePlan = () => db.setKV('plan', S.plan);
export const saveRoutines = () => db.setKV('routines', S.routines);
export async function saveExercise(e) { S.exercises[e.id] = e; await db.put('exercises', e); }
export async function saveCardio(c) { S.cardio[c.id] = c; await db.put('cardio', c); }
export async function saveSession(s) {
  s.updatedAt = Date.now();
  await db.put('sessions', s);
  const i = S.sessions.findIndex(x => x.id === s.id);
  if (i >= 0) S.sessions[i] = s; else S.sessions.push(s);
  S.sessions.sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt);
}
export async function deleteSession(id) { await db.del('sessions', id); S.sessions = S.sessions.filter(s => s.id !== id); }

// ---------- Programa ----------
export function programWeek(date = new Date()) {
  const start = S.settings.startDate ? parseDate(S.settings.startDate) : new Date();
  const diff = Math.floor((mondayOf(date) - mondayOf(start)) / (7 * 864e5));
  return Math.max(1, diff + 1);
}
export function autoSets(date = new Date()) { return programWeek(date) <= 2 ? 2 : 3; }
export function dayPlan(dow) { return S.plan.days.find(d => d.dow === dow); }
export function todayPlan(date = new Date()) { return dayPlan(dowOf(date)); }

export function parseRange(r) {
  const m = String(r || '').match(/(\d+)\s*[-–]\s*(\d+)/);
  if (m) return [+m[1], +m[2]];
  const n = parseInt(r, 10); return isNaN(n) ? [10, 12] : [n, n];
}
export function planItemTargets(item, date) {
  const ex = S.exercises[item.exId];
  const sets = item.sets || (S.settings.autoSets ? autoSets(date) : 3);
  const reps = item.reps || ex?.reps || '10-12';
  return { sets, reps };
}

export function routineMinutes(routineId) {
  const r = S.cardio[routineId]; if (!r || !r.segments.length) return 0;
  return Math.max(...r.segments.map(s => s.to));
}

// Estimación: 3 min de calentamiento articular + series (trabajo + descanso) + transiciones + cardio.
export function estimateMinutes(day, date = new Date()) {
  if (!day || day.type === 'rest') return 0;
  let sec = day.exercises.length ? 180 : 0;
  for (const it of day.exercises) {
    const ex = S.exercises[it.exId]; if (!ex) continue;
    const { sets, reps } = planItemTargets(it, date);
    const [, hi] = parseRange(reps);
    const work = ex.type === 'time' ? hi * (ex.perSide ? 2 : 1) + 10 : Math.max(35, hi * 3.5 * (ex.perSide ? 2 : 1));
    const rest = ex.rest || S.settings.restDefault;
    sec += sets * work + (sets - 1) * rest + 45; // 45 s de transición/preparación
  }
  if (day.cardio) sec += routineMinutes(day.cardio.routineId) * 60;
  return Math.round(sec / 60);
}

// ---------- Sesiones ----------
export function newSessionFromPlan(day, date = new Date()) {
  const items = day.exercises.filter(it => S.exercises[it.exId]).map(it => {
    const ex = S.exercises[it.exId];
    const { sets, reps } = planItemTargets(it, date);
    const last = lastPerformance(ex.id);
    const [lo, hi] = parseRange(reps);
    const lastDone = last ? last.sets.filter(s => s.done) : [];
    const pick = i => lastDone[Math.min(i, lastDone.length - 1)];
    return {
      kind: 'ex', exId: ex.id, name: ex.name, type: ex.type, perSide: ex.perSide, targetSets: sets, targetReps: reps,
      sets: Array.from({ length: sets }, (_, i) => ({
        weight: lastDone.length ? pick(i).weight ?? null : null,
        reps: ex.type === 'time' ? (lastDone.length ? pick(i).reps ?? lo : lo) : (lastDone.length ? pick(i).reps ?? lo : lo),
        done: false,
      })),
    };
  });
  if (day.cardio && S.cardio[day.cardio.routineId]) {
    const r = S.cardio[day.cardio.routineId];
    items.push({ kind: 'cardio', routineId: r.id, name: r.name, machine: r.machine, plannedMin: routineMinutes(r.id), done: false,
      duration: null, distance: null, speed: null, calories: null, level: null, intensity: S.settings.intensity });
  }
  return { id: uid(), date: todayISO(date), dow: day.dow, title: day.title, type: day.type, startedAt: Date.now(), endedAt: null,
    status: 'active', current: 0, items, feeling: null, notes: '' };
}

export function sessionProgress(s) {
  let total = 0, done = 0;
  for (const it of s.items) {
    if (it.kind === 'ex') { total += it.sets.length; done += it.sets.filter(x => x.done).length; }
    else { total += 4; if (it.done) done += 4; }
  }
  return total ? Math.round((done / total) * 100) : 0;
}
export function sessionMinutes(s) {
  if (s.durationMin != null) return s.durationMin;
  if (!s.endedAt) return Math.round((Date.now() - s.startedAt) / 60000);
  return Math.max(1, Math.round((s.endedAt - s.startedAt) / 60000));
}
export function cardioMinutes(s) {
  return s.items.filter(i => i.kind === 'cardio' && i.done).reduce((a, i) => a + (i.duration || 0), 0);
}
export function sessionVolume(s) {
  let v = 0;
  for (const it of s.items) if (it.kind === 'ex' && it.type !== 'time') for (const x of it.sets) if (x.done && x.weight && x.reps) v += x.weight * x.reps * (it.perSide ? 2 : 1);
  return Math.round(v);
}
export const doneSessions = () => S.sessions.filter(s => s.status === 'done');
export const activeSession = () => S.sessions.find(s => s.status === 'active');

export function lastPerformance(exId, beforeId = null) {
  for (let i = S.sessions.length - 1; i >= 0; i--) {
    const s = S.sessions[i];
    if (s.id === beforeId || s.status !== 'done') continue;
    const it = s.items.find(x => x.kind === 'ex' && x.exId === exId && x.sets.some(y => y.done));
    if (it) return { date: s.date, sets: it.sets, targetReps: it.targetReps, sessionId: s.id };
  }
  return null;
}

// Recomendación de progresión según el último desempeño.
export function recommendation(ex, last, date = new Date()) {
  const wk = programWeek(date);
  const setsNote = S.settings.autoSets && wk === 3 ? ' Desde esta semana haces 3 series.' : '';
  if (!last) {
    if (ex.type === 'time') return `Primera vez: intenta mantener ${parseRange(ex.reps)[0]} s con buena postura${ex.perSide ? ' en cada lado' : ''}. Si no llegas, apoya las rodillas.${setsNote}`;
    if (/corporal/i.test(ex.startWeight)) return `Primera vez: hazlo con tu peso corporal, despacio y con control. Prioriza la técnica sobre la velocidad.${setsNote}`;
    return `Primera vez: empieza con ${weightText(ex.startWeight)}. Elige una carga con la que las 2 últimas repeticiones cuesten, manteniendo buena técnica.${setsNote}`;
  }
  const [lo, hi] = parseRange(last.targetReps || ex.reps);
  const done = last.sets.filter(s => s.done);
  const reps = done.map(s => s.reps || 0);
  const weights = done.map(s => s.weight).filter(w => w != null);
  const w = weights.length ? Math.max(...weights) : null;
  const allTop = done.length === last.sets.length && reps.every(r => r >= hi);
  const below = reps.some(r => r < lo);
  if (ex.type === 'time') {
    if (allTop) return `Completaste ${hi} s en todas las series. Puedes sumar 5–10 s por serie.${setsNote}`;
    if (below) return `Mantén ${lo} s como objetivo hasta completarlos con buena postura.${setsNote}`;
    return `Intenta sumar unos segundos en cada serie hasta llegar a ${hi} s.${setsNote}`;
  }
  if (allTop) {
    if (ex.increment > 0 && w != null) return `Completaste ${hi} repeticiones en todas las series: sube a ${fmtNum(W.show(w) + W.step(ex.increment))} ${W.label()} (+${fmtNum(W.step(ex.increment))}) y vuelve a ${lo} repeticiones.${setsNote}`;
    if (/liga/i.test(ex.equipment)) return `Completaste todas las repeticiones: prueba una liga más fuerte o acorta el agarre.${setsNote}`;
    return `Completaste todas las repeticiones: puedes añadir peso (una mancuerna) o una serie extra.${setsNote}`;
  }
  if (below) {
    if (w != null && ex.increment > 0) return `No llegaste a ${lo} repeticiones en alguna serie: mantén ${W.fmt(w)} (o baja a ${fmtNum(Math.max(0, W.show(w) - W.step(ex.increment)))} ${W.label()}) y prioriza la técnica.${setsNote}`;
    return `Mantén la carga y busca completar ${lo} repeticiones con buena técnica.${setsNote}`;
  }
  return `Mantén ${w != null ? W.fmt(w) : 'la carga'} e intenta sumar 1 repetición por serie hasta llegar a ${hi}.${setsNote}`;
}

// ---------- Récords y fuerza ----------
export function strengthHistory(exId) {
  const out = [];
  for (const s of doneSessions()) {
    for (const it of s.items) {
      if (it.kind !== 'ex' || it.exId !== exId) continue;
      const d = it.sets.filter(x => x.done);
      if (!d.length) continue;
      if (it.type === 'time') { out.push({ date: s.date, best: Math.max(...d.map(x => x.reps || 0)), sets: it.sets, unit: 's', sessionId: s.id }); continue; }
      const ws = d.filter(x => x.weight != null);
      const best = ws.length ? Math.max(...ws.map(x => x.weight)) : null;
      const e1rm = ws.length ? Math.max(...ws.map(x => x.weight * (1 + (x.reps || 0) / 30))) : null;
      const reps = d.reduce((a, x) => a + (x.reps || 0), 0);
      out.push({ date: s.date, best, e1rm, reps, sets: it.sets, unit: 'kg', sessionId: s.id });
    }
  }
  return out;
}
export function personalRecords() {
  const out = [];
  for (const ex of Object.values(S.exercises)) {
    const h = strengthHistory(ex.id);
    if (!h.length) continue;
    if (ex.type === 'time') {
      const b = h.reduce((a, x) => x.best > a.best ? x : a, h[0]);
      out.push({ ex, value: b.best, unit: 's', date: b.date, label: `${b.best} s` });
    } else {
      const withW = h.filter(x => x.best != null);
      if (!withW.length) {
        const b = h.reduce((a, x) => x.reps > a.reps ? x : a, h[0]);
        out.push({ ex, value: b.reps, unit: 'rep', date: b.date, label: `${b.reps} repeticiones en una sesión` });
        continue;
      }
      const b = withW.reduce((a, x) => x.best > a.best ? x : a, withW[0]);
      const repsAt = Math.max(...b.sets.filter(x => x.done && x.weight === b.best).map(x => x.reps || 0));
      out.push({ ex, value: b.best, unit: 'kg', date: b.date, label: `${W.fmt(b.best)} × ${repsAt}`, first: withW[0].best });
    }
  }
  return out.sort((a, b) => b.date.localeCompare(a.date));
}
// Récords logrados en una sesión concreta (comparando con sesiones anteriores).
export function sessionPRs(s) {
  const prs = [];
  for (const it of s.items) {
    if (it.kind !== 'ex') continue;
    const d = it.sets.filter(x => x.done); if (!d.length) continue;
    const prev = doneSessions().filter(x => x.id !== s.id && (x.date < s.date || (x.date === s.date && x.startedAt < s.startedAt)));
    let prevBest = null;
    for (const p of prev) for (const pit of p.items) if (pit.kind === 'ex' && pit.exId === it.exId) for (const x of pit.sets) if (x.done) {
      const v = it.type === 'time' ? x.reps : x.weight; if (v != null && (prevBest == null || v > prevBest)) prevBest = v;
    }
    const vals = d.map(x => it.type === 'time' ? x.reps : x.weight).filter(v => v != null);
    if (!vals.length || prevBest == null) continue;
    const best = Math.max(...vals);
    if (best > prevBest) prs.push(it.type === 'time' ? `${it.name}: ${best} s (antes ${prevBest} s)` : `${it.name}: ${W.fmt(best)} (antes ${W.fmt(prevBest)})`);
  }
  return prs;
}

// ---------- Cumplimiento ----------
const isStrengthDone = s => s.status === 'done' && s.type === 'strength';
export function plannedDaysBetween(from, to) {
  // días de fuerza planificados entre from y to (incluidos), a partir de la fecha de inicio del programa
  const start = S.settings.startDate ? parseDate(S.settings.startDate) : from;
  let n = 0;
  for (let d = new Date(Math.max(from, start)); d <= to; d = addDays(d, 1)) if (dayPlan(dowOf(d))?.type === 'strength') n++;
  return n;
}
export function weekStats(monday) {
  const sunday = addDays(monday, 6);
  const fromISO = todayISO(monday), toISO = todayISO(sunday);
  const ss = doneSessions().filter(s => s.date >= fromISO && s.date <= toISO);
  const strengthDays = new Set(ss.filter(isStrengthDone).map(s => s.date)).size;
  const planned = S.plan.days.filter(d => d.type === 'strength').length;
  return {
    sessions: ss.length, strengthDays, planned,
    pct: planned ? Math.min(100, Math.round((strengthDays / planned) * 100)) : 0,
    minutes: ss.reduce((a, s) => a + sessionMinutes(s), 0),
    cardio: ss.reduce((a, s) => a + cardioMinutes(s), 0),
    volume: ss.reduce((a, s) => a + sessionVolume(s), 0),
  };
}
export function monthStats(year, month) {
  const first = new Date(year, month, 1), last = new Date(year, month + 1, 0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const until = last < today ? last : today;
  const fromISO = todayISO(first), toISO = todayISO(last);
  const ss = doneSessions().filter(s => s.date >= fromISO && s.date <= toISO);
  const strengthDays = new Set(ss.filter(isStrengthDone).map(s => s.date)).size;
  const planned = until >= first ? plannedDaysBetween(first, until) : 0;
  return {
    sessions: ss.length, strengthDays, planned,
    pct: planned ? Math.min(100, Math.round((strengthDays / planned) * 100)) : null,
    minutes: ss.reduce((a, s) => a + sessionMinutes(s), 0),
    cardio: ss.reduce((a, s) => a + cardioMinutes(s), 0),
  };
}
