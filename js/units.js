// Unidades de medida. Internamente todo se guarda en kg, km y km/h (así los datos antiguos
// siguen siendo válidos); aquí se convierte solo para mostrar y para leer lo que escribes.
import { S } from './store.js';

const LB = 0.45359237; // kg por libra
const MI = 1.609344;   // km por milla
const r1 = n => Math.round(n * 10) / 10;

const pref = () => ({ weight: 'lb', speed: 'mph', distance: 'mi', ...(S.settings?.units || {}) });

export const W = {
  unit: () => pref().weight,                                   // 'lb' | 'kg'
  label: () => pref().weight === 'lb' ? 'lb' : 'kg',
  show: kg => kg == null ? null : r1(pref().weight === 'lb' ? kg / LB : kg),  // kg → unidad elegida
  store: v => v == null ? null : (pref().weight === 'lb' ? v * LB : v),        // unidad elegida → kg
  // Incremento del botón +/− en la unidad elegida (mancuernas en libras suelen ir de 2.5 en 2.5 o de 5 en 5)
  step: kgInc => pref().weight === 'lb' ? Math.max(2.5, Math.round((kgInc || 0) / LB / 2.5) * 2.5) : (kgInc || 0.5),
  fmt(kg) { const v = this.show(kg); return v == null ? '–' : `${String(v).replace('.', ',')} ${this.label()}`; },
};

export const D = {
  unit: () => pref().distance,                                 // 'mi' | 'km'
  label: () => pref().distance === 'mi' ? 'mi' : 'km',
  show: km => km == null ? null : Math.round((pref().distance === 'mi' ? km / MI : km) * 100) / 100,
  store: v => v == null ? null : (pref().distance === 'mi' ? v * MI : v),
};

export const V = {
  unit: () => pref().speed,                                    // 'mph' | 'kmh'
  label: () => pref().speed === 'mph' ? 'mph' : 'km/h',
  show: kmh => kmh == null ? null : r1(pref().speed === 'mph' ? kmh / MI : kmh),
  store: v => v == null ? null : (pref().speed === 'mph' ? v * MI : v),
  step: () => pref().speed === 'mph' ? 0.3 : 0.5, // ajuste de intensidad por tramo
};

// Convierte textos orientativos como "3–4 kg por mancuerna" a libras si corresponde.
export function weightText(txt) {
  if (!txt || pref().weight !== 'lb') return txt || '';
  return txt.replace(/(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*(\d+(?:[.,]\d+)?))?\s*kg/g, (_, a, b) => {
    const c = x => Math.round(parseFloat(x.replace(',', '.')) / LB);
    return b ? `${c(a)}–${c(b)} lb` : `${c(a)} lb`;
  });
}
