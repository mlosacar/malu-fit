// Almacenamiento local con IndexedDB. Nada sale del dispositivo.
import { DEFAULT_EXERCISES, DEFAULT_PLAN, DEFAULT_CARDIO, DEFAULT_ROUTINES } from './data.js';

const DB_NAME = 'malufit';
const DB_VERSION = 1;
export const STORES = ['kv', 'exercises', 'cardio', 'sessions', 'measurements', 'wellness', 'photos'];
let dbPromise = null;

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of STORES) {
        if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: s === 'kv' ? 'key' : 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(store, mode, fn) {
  return open().then(db => new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const st = t.objectStore(store);
    let result;
    const r = fn(st);
    if (r && 'onsuccess' in r) r.onsuccess = () => { result = r.result; };
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

export const db = {
  get: (store, id) => tx(store, 'readonly', s => s.get(id)),
  all: (store) => tx(store, 'readonly', s => s.getAll()).then(r => r || []),
  put: (store, obj) => tx(store, 'readwrite', s => s.put(obj)),
  del: (store, id) => tx(store, 'readwrite', s => s.delete(id)),
  clear: (store) => tx(store, 'readwrite', s => s.clear()),
  async getKV(key, fallback = null) {
    const r = await this.get('kv', key);
    return r ? r.value : fallback;
  },
  setKV(key, value) { return this.put('kv', { key, value }); },
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const DEFAULT_SETTINGS = {
  name: 'Malu',
  startDate: null, // fecha de inicio del programa (YYYY-MM-DD)
  autoSets: true, // 2 series semanas 1–2, luego 3
  restDefault: 60,
  sound: true,
  ellipticalBase: 5, // nivel base de resistencia en la elíptica
  intensity: 0, // -1 suave, 0 moderada, 1 alta (cardio)
  units: { weight: 'lb', speed: 'mph', distance: 'mi' }, // se guardan internamente en kg, km/h y km
};

export async function initData() {
  const seeded = await db.getKV('seeded');
  if (!seeded) {
    for (const e of DEFAULT_EXERCISES) await db.put('exercises', { ...e });
    for (const c of DEFAULT_CARDIO) await db.put('cardio', JSON.parse(JSON.stringify(c)));
    await db.setKV('plan', JSON.parse(JSON.stringify(DEFAULT_PLAN)));
    await db.setKV('settings', { ...DEFAULT_SETTINGS, startDate: todayISO() });
    await db.setKV('seeded', true);
  }
  // Actualizaciones: añade ejercicios, cardio y rutinas prediseñadas nuevos sin tocar lo que ya editaste.
  const exs = Object.fromEntries((await db.all('exercises')).map(e => [e.id, e]));
  for (const e of DEFAULT_EXERCISES) {
    if (!exs[e.id]) await db.put('exercises', { ...e });
    else if (exs[e.id].group === 'upper') await db.put('exercises', { ...exs[e.id], group: e.group });
  }
  for (const e of Object.values(exs)) if (e.group === 'upper' && e.custom) await db.put('exercises', { ...e, group: 'arms' });
  const cds = new Set((await db.all('cardio')).map(c => c.id));
  for (const c of DEFAULT_CARDIO) if (!cds.has(c.id)) await db.put('cardio', JSON.parse(JSON.stringify(c)));
  const routines = await db.getKV('routines', null) || [];
  const have = new Set([...routines.map(r => r.id), ...(await db.getKV('routinesRemoved', []))]);
  let added = false;
  for (const r of DEFAULT_ROUTINES) if (!have.has(r.id)) { routines.push({ ...JSON.parse(JSON.stringify(r)), builtin: true }); added = true; }
  if (added) await db.setKV('routines', routines);
  // Solicita almacenamiento persistente (evita que el navegador borre datos por espacio).
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { /* sin soporte */ }
}

export function todayISO(d = new Date()) {
  const z = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

// ---------- Copia de seguridad ----------
function blobToDataURL(blob) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
}
async function dataURLToBlob(url) { return (await fetch(url)).blob(); }

export async function exportAll({ includePhotos = true } = {}) {
  const out = { app: 'malufit', version: 1, exportedAt: new Date().toISOString(), data: {} };
  for (const s of STORES) {
    if (s === 'photos' && !includePhotos) continue;
    let rows = await db.all(s);
    if (s === 'photos') {
      rows = await Promise.all(rows.map(async p => ({ ...p, blob: undefined, dataURL: await blobToDataURL(p.blob) })));
    }
    out.data[s] = rows;
  }
  return out;
}

export async function importAll(json) {
  if (!json || json.app !== 'malufit' || !json.data) throw new Error('El archivo no es una copia de seguridad de Malu Fit.');
  for (const s of STORES) {
    if (!json.data[s]) continue; // si no hay fotos en la copia, se conservan las actuales
    await db.clear(s);
    for (const row of json.data[s]) {
      if (s === 'photos') {
        const { dataURL, ...rest } = row;
        await db.put('photos', { ...rest, blob: await dataURLToBlob(dataURL) });
      } else {
        await db.put(s, row);
      }
    }
  }
}

export async function resetAll() {
  for (const s of STORES) await db.clear(s);
  await initData();
}
