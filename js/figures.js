// Ilustraciones esquemáticas animadas (SVG + SMIL). Cada ejercicio define dos poses
// (inicio y final) mediante puntos clave; codos y rodillas se calculan con cinemática inversa.

const UA = 24, FA = 22, TH = 28, SH = 28, NECK = 11;

function ik(S, T, a, b, sign) {
  const dx = T[0] - S[0], dy = T[1] - S[1];
  let d = Math.hypot(dx, dy);
  const th = Math.atan2(dy, dx);
  const max = a + b - 0.01, min = Math.abs(a - b) + 0.01;
  let end = T;
  if (d > max) { d = max; end = [S[0] + Math.cos(th) * d, S[1] + Math.sin(th) * d]; }
  if (d < min) d = min;
  const alpha = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
  const ang = th + sign * alpha;
  return [[S[0] + Math.cos(ang) * a, S[1] + Math.sin(ang) * a], end];
}

// Pose: { hip, neck, sw, hw, hands:[p,p], feet:[p,p], ab:[s,s], lb:[s,s], straightArms }
// La figura es una silueta femenina con volumen: torso con busto, cintura, cadera y glúteos,
// y extremidades con forma (muslos, pantorrillas, brazos). Todas las formas usan la misma
// estructura de comandos en ambas poses para poder animarlas con SMIL.
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
const TORSO = 44;

// Contornos del torso en coordenadas locales [t, s]: t a lo largo de cadera→cuello (0..1), s lateral (+ = frente).
const SIDE_TORSO = [[-0.10, 5.4], [0.05, 8], [0.22, 8], [0.42, 6.2], [0.56, 7.2], [0.66, 12], [0.75, 11.8], [0.85, 7.4], [0.93, 4.6],
  [0.97, 2.2], [0.97, -3.6], [0.92, -6], [0.8, -7], [0.6, -6.2], [0.42, -5.4], [0.25, -8], [0.09, -12.6], [-0.07, -10.6], [-0.14, -3]];
const SIDE_LOWER = [[0.42, 6.2], [0.22, 8], [0.05, 8], [-0.10, 5.4], [-0.14, -3], [-0.07, -10.6], [0.09, -12.6], [0.25, -8], [0.42, -5.4]];
const FR = [[-0.12, 9.5], [0.03, 15], [0.2, 13.4], [0.42, 8.4], [0.58, 9.8], [0.7, 11.6], [0.82, 11.4], [0.93, 12.6], [0.98, 6.5], [0.96, 3.4]];
const FRONT_TORSO = [...FR, ...FR.slice().reverse().map(([t, s]) => [t, -s])];
const FRONT_LOWER = [[0.42, 8.4], [0.2, 13.4], [0.03, 15], [-0.12, 9.5], [-0.12, -9.5], [0.03, -15], [0.2, -13.4], [0.42, -8.4]];

// Curva suave (Catmull-Rom → Bézier) que pasa por todos los puntos.
function smooth(P, closed) {
  const n = P.length, g = k => closed ? P[(k + n) % n] : P[Math.max(0, Math.min(n - 1, k))];
  let d = `M${f(P[0][0])} ${f(P[0][1])}`;
  for (let k = 0; k < (closed ? n : n - 1); k++) {
    const p0 = g(k - 1), p1 = g(k), p2 = g(k + 1), p3 = g(k + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + ' Z';
}
// Segmento con volumen de P a Q: radios [inicio, 1/3, 2/3, final], extremos redondeados.
function limb(P, Q, [r1, rc1, rc2, r2]) {
  const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]) || 0.01, d = [(Q[0] - P[0]) / L, (Q[1] - P[1]) / L], n = [-d[1], d[0]];
  const pt = (base, along, side) => { const q = add(add(base, d, along), n, side); return `${f(q[0])} ${f(q[1])}`; };
  const k = 1.33;
  return `M${pt(P, 0, r1)} C${pt(P, L / 3, rc1)} ${pt(P, 2 * L / 3, rc2)} ${pt(Q, 0, r2)}` +
    ` C${pt(Q, r2 * k, r2)} ${pt(Q, r2 * k, -r2)} ${pt(Q, 0, -r2)}` +
    ` C${pt(P, 2 * L / 3, -rc2)} ${pt(P, L / 3, -rc1)} ${pt(P, 0, -r1)}` +
    ` C${pt(P, -r1 * k, -r1)} ${pt(P, -r1 * k, r1)} ${pt(P, 0, r1)} Z`;
}
const R = { thigh: [8.8, 8.4, 6.5, 5], shin: [5, 5.7, 4.3, 3.1], upper: [4.6, 4.4, 3.7, 3.2], fore: [3.2, 3.2, 2.7, 2.2], neck: [3.4, 3.3, 3.3, 3.3], shoe: [3.4, 3.7, 3.6, 2.9] };

function build(p, opt = {}) {
  const front = !!opt.front, face = opt.face === -1 ? -1 : 1;
  const ux = p.neck[0] - p.hip[0], uy = p.neck[1] - p.hip[1], ul = Math.hypot(ux, uy) || 1;
  const u = [ux / ul, uy / ul], side = [-u[1] * face, u[0] * face]; // side = hacia donde mira (perfil) o derecha (frente)
  const W = (t, sl) => add(add(p.hip, u, t * TORSO), side, sl);
  const head = add(p.neck, u, NECK);
  const angle = Math.atan2(uy, ux) * 180 / Math.PI + 90;
  const sw = p.sw || 0, hw = p.hw || 0;
  const sh = front ? [W(0.92, sw), W(0.92, -sw)] : [W(0.9, -1), W(0.9, -1)];
  const hp = front ? [W(0, hw), W(0, -hw)] : [p.hip, p.hip];
  const arms = [0, 1].map(i => {
    const S = sh[i], T = p.hands[i];
    if (p.straightArms) return [S, lerp(S, T, 0.5), T];
    const [E, H] = ik(S, T, UA, FA, (p.ab || [1, 1])[i]);
    return [S, E, H];
  });
  const legs = [0, 1].map(i => { const [K, F] = ik(hp[i], p.feet[i], TH, SH, (p.lb || [1, 1])[i]); return [hp[i], K, F]; });
  const shoe = leg => {
    const A = leg[2], dk = [A[0] - leg[1][0], A[1] - leg[1][1]], dl = Math.hypot(...dk) || 1, sd = [dk[0] / dl, dk[1] / dl];
    if (front) return limb(add(A, sd, -1), add(A, sd, 2.5), [3.6, 3.8, 3.8, 3.4]);
    let perp = [-sd[1], sd[0]]; if (perp[0] * side[0] + perp[1] * side[1] < 0) perp = [-perp[0], -perp[1]];
    return limb(add(A, sd, 0.5), add(add(A, perp, 7), sd, 1.5), R.shoe);
  };
  const shapes = [];
  const push = (cls, d) => shapes.push({ cls: front ? cls.replace(/-f$/, '') : cls, d });
  // lejos → cerca
  push('skin-f', limb(arms[1][0], arms[1][1], R.upper)); push('skin-f', limb(arms[1][1], arms[1][2], R.fore)); push('hand-f', limb(arms[1][2], add(arms[1][2], [arms[1][2][0] - arms[1][1][0], arms[1][2][1] - arms[1][1][1]], 0.12), [2.6, 2.9, 2.9, 2.5]));
  push('leg-f', limb(legs[1][0], legs[1][1], R.thigh)); push('leg-f', limb(legs[1][1], legs[1][2], R.shin)); push('shoe-f', shoe(legs[1]));
  push('skin', limb(W(0.9, 0), add(p.neck, u, NECK - 4), R.neck));
  push('top', smooth((front ? FRONT_TORSO : SIDE_TORSO).map(([t, sl]) => W(t, sl)), true));
  push('leggings', smooth((front ? FRONT_LOWER : SIDE_LOWER).map(([t, sl]) => W(t, sl)), false));
  push('leg', limb(legs[0][0], legs[0][1], R.thigh)); push('leg', limb(legs[0][1], legs[0][2], R.shin)); push('shoe', shoe(legs[0]));
  push('skin', limb(arms[0][0], arms[0][1], R.upper)); push('skin', limb(arms[0][1], arms[0][2], R.fore)); push('hand', limb(arms[0][2], add(arms[0][2], [arms[0][2][0] - arms[0][1][0], arms[0][2][1] - arms[0][1][1]], 0.12), [2.6, 2.9, 2.9, 2.5]));
  const joints = { hand0: arms[0][2], hand1: arms[1][2], elbow0: arms[0][1], knee0: legs[0][1], knee1: legs[1][1], foot0: legs[0][2], foot1: legs[1][2] };
  return { head, angle, shapes, joints };
}

// Cabeza en coordenadas locales (0,0 = centro; arriba = -y). Piel clara, pelo castaño largo recogido.
function headShape(mode) {
  if (mode === 'front') return `<circle class="fig-hair" cx="0" cy="-11.5" r="5"/><circle class="fig-hair" r="10.6"/>` +
    `<path class="fig-skin" d="M-8.6 0.5 Q-8.6 -5.5 -4 -6.5 Q0 -4.2 4 -6.5 Q8.6 -5.5 8.6 0.5 Q8.6 10.2 0 10.4 Q-8.6 10.2 -8.6 0.5Z"/>` +
    `<circle class="fig-tie" cx="0" cy="-8.6" r="1.6"/>`;
  return `<path class="fig-hair" d="M-6.5 -7 Q-19 -6 -17.5 8 Q-16.5 17 -11 23 Q-12.5 12 -8 3 Z"/>` +
    `<circle class="fig-hair" r="10.6"/><circle class="fig-skin" cx="2" cy="1.4" r="8.7"/>` +
    `<path class="fig-hair" d="M-9.5 -4 Q-6 -10.5 3 -10 Q8.5 -9 9.6 -3.5 Q4 -7 -2 -5.5 Q-6 -4.5 -9.5 -4Z"/>` +
    `<circle class="fig-tie" cx="-7.2" cy="-6.6" r="1.8"/>`;
}
function headSVG(A, B, mode, flip, animate) {
  const ta = `${f(A.head[0])} ${f(A.head[1])}`, tb = `${f(B.head[0])} ${f(B.head[1])}`;
  let ra = A.angle, rb = B.angle;
  while (rb - ra > 180) rb -= 360;
  while (rb - ra < -180) rb += 360;
  const rot = animate && Math.abs(ra - rb) > 0.5
    ? `<animateTransform attributeName="transform" type="rotate" values="${f(ra)};${f(rb)};${f(rb)};${f(ra)};${f(ra)}" keyTimes="0;0.4;0.5;0.9;1" dur="${DUR}" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1;0 0 1 1;0.45 0 0.55 1;0 0 1 1"/>` : '';
  return `<g transform="translate(${ta})">${animate && ta !== tb ? animT(ta, tb) : ''}<g transform="rotate(${f(ra)})">${rot}` +
    `<g transform="scale(${flip ? -0.86 : 0.86},0.86)">${headShape(mode)}</g></g></g>`;
}
function bodySVG(A, B, animate) {
  return A.shapes.map((sh, k) => {
    const b = B.shapes[k].d;
    return `<path class="fig-${sh.cls}" d="${sh.d}">${animate && sh.d !== b ? anim('d', sh.d, b) : ''}</path>`;
  }).join('');
}

const f = n => Math.round(n * 10) / 10;
const pts = a => a.map(p => `${f(p[0])},${f(p[1])}`).join(' ');

const STAND = { hip: [100, 104], neck: [100, 60], feet: [[101, 160], [99, 160]], lb: [1, 1] };

const POSES = {
  curl: {
    a: { ...STAND, hands: [[101, 105], [99, 105]], ab: [-1, -1] },
    b: { ...STAND, hands: [[113, 68], [111, 68]], ab: [1, 1] },
    props: [{ t: 'db', at: 'hand0' }, { t: 'db', at: 'hand1', far: true }],
  },
  triceps: {
    a: { ...STAND, hands: [[90, 44], [89, 45]], ab: [1, 1] },
    b: { ...STAND, hands: [[104, 16], [103, 16]], ab: [1, 1] },
    props: [{ t: 'db', at: 'hand0', vertical: true }],
  },
  lateral: {
    a: { hip: [100, 104], neck: [100, 60], sw: 12, hw: 6, hands: [[121, 103], [79, 103]], feet: [[108, 160], [92, 160]], ab: [-1, 1], lb: [1, -1] },
    b: { hip: [100, 104], neck: [100, 60], sw: 12, hw: 6, hands: [[156, 66], [44, 66]], feet: [[108, 160], [92, 160]], ab: [1, -1], lb: [1, -1] },
    props: [{ t: 'db', at: 'hand0' }, { t: 'db', at: 'hand1' }], front: true,
  },
  press: {
    a: { hip: [100, 104], neck: [100, 60], sw: 12, hw: 6, hands: [[136, 40], [64, 40]], feet: [[108, 160], [92, 160]], ab: [1, -1], lb: [1, -1] },
    b: { hip: [100, 104], neck: [100, 60], sw: 12, hw: 6, hands: [[120, 16], [80, 16]], feet: [[108, 160], [92, 160]], ab: [1, -1], lb: [1, -1] },
    props: [{ t: 'db', at: 'hand0' }, { t: 'db', at: 'hand1' }], front: true,
  },
  row: {
    a: { hip: [84, 108], neck: [123, 88], hands: [[124, 133], [122, 133]], feet: [[98, 160], [96, 160]], ab: [-1, -1], lb: [-1, -1] },
    b: { hip: [84, 108], neck: [123, 88], hands: [[110, 106], [108, 106]], feet: [[98, 160], [96, 160]], ab: [1, 1], lb: [-1, -1] },
    props: [{ t: 'db', at: 'hand0' }, { t: 'db', at: 'hand1', far: true }],
  },
  pullapart: {
    a: { hip: [100, 104], neck: [100, 60], sw: 12, hw: 6, straightArms: true, hands: [[105, 68], [95, 68]], feet: [[108, 160], [92, 160]], lb: [1, -1] },
    b: { hip: [100, 104], neck: [100, 60], sw: 12, hw: 6, straightArms: true, hands: [[156, 62], [44, 62]], feet: [[108, 160], [92, 160]], lb: [1, -1] },
    props: [{ t: 'band', from: 'hand0', to: 'hand1' }], front: true,
  },
  plank: {
    a: { hip: [70, 137], neck: [114, 134], hands: [[138, 158], [136, 158]], feet: [[18, 158], [20, 158]], ab: [1, 1], lb: [1, 1] },
    b: { hip: [70, 134], neck: [114, 133], hands: [[138, 158], [136, 158]], feet: [[18, 158], [20, 158]], ab: [1, 1], lb: [1, 1] },
    props: [], floor: true,
  },
  deadbug: {
    a: { hip: [78, 150], neck: [122, 150], hands: [[123, 104], [121, 104]], feet: [[50, 122], [52, 122]], ab: [1, 1], lb: [1, 1] },
    b: { hip: [78, 150], neck: [122, 150], hands: [[167, 146], [121, 104]], feet: [[50, 122], [23, 144]], ab: [1, 1], lb: [1, 1] },
    props: [], floor: true, face: -1,
  },
  revcrunch: {
    a: { hip: [78, 150], neck: [122, 150], hands: [[80, 155], [82, 155]], feet: [[50, 122], [52, 122]], ab: [1, 1], lb: [1, 1] },
    b: { hip: [84, 145], neck: [124, 150], hands: [[80, 155], [82, 155]], feet: [[74, 106], [76, 106]], ab: [1, 1], lb: [1, 1] },
    props: [], floor: true, face: -1,
  },
  sideplank: {
    a: { hip: [82, 146], neck: [126, 130], hands: [[146, 158], [90, 140]], feet: [[30, 158], [32, 156]], ab: [1, 1], lb: [1, 1] },
    b: { hip: [83, 140], neck: [126, 127], hands: [[146, 158], [128, 82]], feet: [[30, 158], [32, 156]], ab: [1, 1], lb: [1, 1] },
    props: [], floor: true, front: true,
  },
  squat: {
    a: { ...STAND, hands: [[112, 72], [110, 72]], ab: [1, 1] },
    b: { hip: [78, 124], neck: [97, 84], hands: [[110, 94], [108, 94]], feet: [[101, 160], [99, 160]], ab: [1, 1], lb: [-1, -1] },
    props: [{ t: 'db', at: 'hand0', vertical: true }],
  },
  rdl: {
    a: { ...STAND, hands: [[102, 105], [100, 105]], ab: [-1, -1] },
    b: { hip: [86, 106], neck: [127, 91], hands: [[128, 136], [126, 136]], feet: [[101, 160], [99, 160]], ab: [-1, -1], lb: [-1, -1] },
    props: [{ t: 'db', at: 'hand0' }, { t: 'db', at: 'hand1', far: true }],
  },
  bridge: {
    a: { hip: [100, 153], neck: [56, 152], hands: [[96, 157], [94, 157]], feet: [[128, 158], [126, 158]], ab: [1, 1], lb: [-1, -1] },
    b: { hip: [98, 128], neck: [56, 152], hands: [[96, 157], [94, 157]], feet: [[128, 158], [126, 158]], ab: [1, 1], lb: [-1, -1] },
    props: [{ t: 'ring', at: 'knee0' }], floor: true,
  },
  lunge: {
    a: { ...STAND, hands: [[102, 105], [100, 105]], ab: [-1, -1] },
    b: { hip: [86, 130], neck: [88, 86], hands: [[90, 131], [88, 131]], feet: [[106, 160], [54, 160]], ab: [-1, -1], lb: [-1, -1] },
    props: [{ t: 'db', at: 'hand0' }, { t: 'db', at: 'hand1', far: true }],
  },
};

// ---- Ejercicios añadidos ----
const LIE = { hip: [72, 122], neck: [116, 122], feet: [[56, 160], [58, 160]], lb: [-1, -1] };          // boca arriba en banco
const FLOOR = { hip: [78, 150], neck: [122, 150], lb: [1, 1] };                                       // boca arriba en el suelo
const KNEEL = { hip: [70, 104], neck: [114, 106], feet: [[76, 160], [42, 128]], lb: [1, 1] };         // rodilla y mano en banco
const QUAD = { hip: [74, 130], neck: [117, 120], straightArms: true, hands: [[112, 158], [110, 158]] };       // cuadrupedia
const SIDE = { hip: [86, 148], neck: [130, 144], sw: 10, hw: 5, hands: [[118, 156], [146, 152]], ab: [1, 1] }; // de lado
const FLAT_BENCH = { x1: 34, x2: 140, y: 127 };
const KNEEL_BENCH = { x1: 30, x2: 132, y: 128 };
Object.assign(POSES, {
  skullcrusher: {
    a: { ...LIE, hands: [[113, 78], [111, 78]], ab: [1, 1] },
    b: { ...LIE, hands: [[132, 108], [130, 108]], ab: [1, 1] },
    props: [{ t: 'db', at: 'hand0' }, { t: 'db', at: 'hand1', far: true }], face: -1, bench: FLAT_BENCH,
  },
  closepress: {
    a: { ...LIE, hands: [[113, 78], [111, 78]], ab: [1, 1] },
    b: { ...LIE, hands: [[100, 108], [98, 108]], ab: [-1, -1] },
    props: [{ t: 'db', at: 'hand0', vertical: true }], face: -1, bench: FLAT_BENCH,
  },
  chestpress: {
    a: { ...LIE, hands: [[113, 78], [111, 78]], ab: [1, 1] },
    b: { ...LIE, hands: [[98, 110], [96, 110]], ab: [-1, -1] },
    props: [{ t: 'db', at: 'hand0' }, { t: 'db', at: 'hand1', far: true }], face: -1, bench: FLAT_BENCH,
  },
  chestfly: {
    a: { ...LIE, hands: [[113, 78], [111, 78]], ab: [1, 1] },
    b: { ...LIE, hands: [[126, 134], [124, 134]], ab: [1, 1] },
    props: [{ t: 'db', at: 'hand0' }, { t: 'db', at: 'hand1', far: true }], face: -1, bench: FLAT_BENCH,
  },
  kickback: {
    a: { ...KNEEL, hands: [[88, 128], [118, 128]], ab: [1, 1] },
    b: { ...KNEEL, hands: [[66, 108], [118, 128]], ab: [1, 1] },
    props: [{ t: 'db', at: 'hand0' }], bench: KNEEL_BENCH,
  },
  row1: {
    a: { ...KNEEL, hands: [[108, 146], [118, 128]], ab: [-1, 1] },
    b: { ...KNEEL, hands: [[94, 116], [118, 128]], ab: [1, 1] },
    props: [{ t: 'db', at: 'hand0' }], bench: KNEEL_BENCH,
  },
  concentration: {
    a: { hip: [88, 120], neck: [110, 82], feet: [[124, 160], [122, 160]], lb: [-1, -1], hands: [[116, 134], [120, 120]], ab: [-1, 1] },
    b: { hip: [88, 120], neck: [110, 82], feet: [[124, 160], [122, 160]], lb: [-1, -1], hands: [[118, 102], [120, 120]], ab: [-1, 1] },
    props: [{ t: 'db', at: 'hand0' }], bench: { x1: 50, x2: 110, y: 125 },
  },
  inclinecurl: {
    a: { hip: [94, 124], neck: [72, 84], feet: [[134, 160], [132, 160]], lb: [-1, -1], hands: [[78, 128], [76, 128]], ab: [-1, -1] },
    b: { hip: [94, 124], neck: [72, 84], feet: [[134, 160], [132, 160]], lb: [-1, -1], hands: [[92, 92], [90, 92]], ab: [1, 1] },
    props: [{ t: 'db', at: 'hand0' }, { t: 'db', at: 'hand1', far: true }], bench: { x1: 74, x2: 120, y: 129, back: [[84, 130], [56, 74]] },
  },
  hammer: {
    a: { ...STAND, hands: [[101, 105], [99, 105]], ab: [-1, -1] },
    b: { ...STAND, hands: [[113, 68], [111, 68]], ab: [1, 1] },
    props: [{ t: 'db', at: 'hand0', vertical: true }, { t: 'db', at: 'hand1', far: true, vertical: true }],
  },
  bandcurl: {
    a: { ...STAND, hands: [[101, 105], [99, 105]], ab: [-1, -1] },
    b: { ...STAND, hands: [[113, 68], [111, 68]], ab: [1, 1] },
    props: [{ t: 'band', from: 'foot0', to: 'hand0' }],
  },
  pushdown: {
    a: { hip: [100, 104], neck: [106, 61], feet: [[101, 160], [99, 160]], lb: [1, 1], hands: [[122, 90], [120, 90]], ab: [-1, -1] },
    b: { hip: [100, 104], neck: [106, 61], feet: [[101, 160], [99, 160]], lb: [1, 1], hands: [[114, 112], [112, 112]], ab: [-1, -1] },
    props: [{ t: 'cable', from: [150, 14], to: 'hand0' }], machine: true,
  },
  bandpushdown: {
    a: { hip: [100, 104], neck: [106, 61], feet: [[101, 160], [99, 160]], lb: [1, 1], hands: [[122, 90], [120, 90]], ab: [-1, -1] },
    b: { hip: [100, 104], neck: [106, 61], feet: [[101, 160], [99, 160]], lb: [1, 1], hands: [[114, 112], [112, 112]], ab: [-1, -1] },
    props: [{ t: 'band', from: [150, 14], to: 'hand0' }], anchor: [150, 14],
  },
  frontraise: {
    a: { ...STAND, straightArms: true, hands: [[104, 106], [100, 106]] },
    b: { ...STAND, straightArms: true, hands: [[145, 66], [100, 106]] },
    props: [{ t: 'db', at: 'hand0' }, { t: 'db', at: 'hand1', far: true }],
  },
  reardelt: {
    a: { hip: [84, 122], neck: [120, 102], feet: [[122, 160], [120, 160]], lb: [-1, -1], hands: [[118, 142], [116, 142]], ab: [-1, -1] },
    b: { hip: [84, 122], neck: [120, 102], feet: [[122, 160], [120, 160]], lb: [-1, -1], hands: [[132, 112], [130, 112]], ab: [1, 1] },
    props: [{ t: 'db', at: 'hand0' }, { t: 'db', at: 'hand1', far: true }], bench: { x1: 50, x2: 104, y: 127 },
  },
  bandlateral: {
    a: { hip: [100, 104], neck: [100, 60], sw: 12, hw: 6, hands: [[121, 103], [79, 103]], feet: [[108, 160], [92, 160]], ab: [-1, 1], lb: [1, -1] },
    b: { hip: [100, 104], neck: [100, 60], sw: 12, hw: 6, hands: [[156, 66], [44, 66]], feet: [[108, 160], [92, 160]], ab: [1, -1], lb: [1, -1] },
    props: [{ t: 'band', from: [100, 160], to: 'hand0' }, { t: 'band', from: [100, 160], to: 'hand1' }], front: true,
  },
  crunch: {
    a: { ...FLOOR, feet: [[52, 157], [54, 157]], hands: [[106, 146], [104, 146]], ab: [-1, -1] },
    b: { ...FLOOR, neck: [118, 136], feet: [[52, 157], [54, 157]], hands: [[100, 136], [98, 136]], ab: [-1, -1] },
    props: [], floor: true, face: -1,
  },
  heeltouch: {
    a: { ...FLOOR, neck: [118, 138], feet: [[52, 157], [54, 157]], hands: [[84, 150], [82, 150]], ab: [1, 1] },
    b: { ...FLOOR, neck: [117, 136], feet: [[52, 157], [54, 157]], hands: [[66, 154], [82, 150]], ab: [1, 1] },
    props: [], floor: true, face: -1,
  },
  bicycle: {
    a: { ...FLOOR, neck: [118, 137], feet: [[60, 114], [26, 140]], hands: [[128, 132], [126, 132]], ab: [-1, -1] },
    b: { ...FLOOR, neck: [118, 137], feet: [[26, 140], [60, 114]], hands: [[128, 132], [126, 132]], ab: [-1, -1] },
    props: [], floor: true, face: -1,
  },
  bandbicycle: {
    a: { ...FLOOR, neck: [118, 137], feet: [[60, 114], [26, 140]], hands: [[128, 132], [126, 132]], ab: [-1, -1] },
    b: { ...FLOOR, neck: [118, 137], feet: [[26, 140], [60, 114]], hands: [[128, 132], [126, 132]], ab: [-1, -1] },
    props: [{ t: 'band', from: 'foot0', to: 'foot1' }], floor: true, face: -1,
  },
  toetap: {
    a: { ...FLOOR, feet: [[50, 122], [52, 122]], hands: [[90, 155], [88, 155]], ab: [1, 1] },
    b: { ...FLOOR, feet: [[46, 156], [52, 122]], hands: [[90, 155], [88, 155]], ab: [1, 1] },
    props: [], floor: true, face: -1,
  },
  bandcrunch: {
    a: { ...FLOOR, feet: [[52, 157], [54, 157]], hands: [[166, 148], [164, 148]], ab: [1, 1] },
    b: { ...FLOOR, neck: [117, 137], feet: [[52, 157], [54, 157]], hands: [[84, 136], [82, 136]], ab: [1, 1] },
    props: [{ t: 'band', from: [192, 150], to: 'hand0' }], floor: true, face: -1, anchor: [192, 150],
  },
  pallof: {
    a: { ...STAND, hands: [[114, 82], [112, 82]], ab: [1, 1] },
    b: { ...STAND, straightArms: true, hands: [[144, 80], [142, 80]] },
    props: [{ t: 'band', from: [20, 80], to: 'hand0' }], anchor: [20, 80],
  },
  glutebridge: {
    a: { hip: [100, 153], neck: [56, 152], hands: [[96, 157], [94, 157]], feet: [[128, 158], [126, 158]], ab: [1, 1], lb: [-1, -1] },
    b: { hip: [98, 128], neck: [56, 152], hands: [[96, 157], [94, 157]], feet: [[128, 158], [126, 158]], ab: [1, 1], lb: [-1, -1] },
    props: [], floor: true,
  },
  sidelegraise: {
    a: { ...SIDE, feet: [[34, 152], [34, 156]], lb: [1, 1] },
    b: { ...SIDE, feet: [[40, 118], [34, 156]], lb: [1, 1] },
    props: [], floor: true, front: true,
  },
  bandsidelegraise: {
    a: { ...SIDE, feet: [[34, 152], [34, 156]], lb: [1, 1] },
    b: { ...SIDE, feet: [[40, 118], [34, 156]], lb: [1, 1] },
    props: [{ t: 'band', from: 'foot0', to: 'foot1' }], floor: true, front: true,
  },
  innerthigh: {
    a: { ...SIDE, feet: [[70, 150], [34, 156]], lb: [1, 1] },
    b: { ...SIDE, feet: [[70, 150], [36, 140]], lb: [1, 1] },
    props: [], floor: true, front: true,
  },
  clamshell: {
    a: { ...SIDE, feet: [[54, 152], [54, 156]], lb: [1, 1] },
    b: { ...SIDE, feet: [[58, 146], [54, 156]], lb: [1, 1] },
    props: [{ t: 'band', from: 'knee0', to: 'knee1' }], floor: true, front: true,
  },
  donkey: {
    a: { ...QUAD, feet: [[46, 158], [44, 158]], lb: [-1, -1] },
    b: { ...QUAD, feet: [[46, 100], [44, 158]], lb: [-1, -1] },
    props: [], floor: true,
  },
  banddonkey: {
    a: { ...QUAD, feet: [[46, 158], [44, 158]], lb: [-1, -1] },
    b: { ...QUAD, feet: [[20, 118], [44, 158]], lb: [-1, -1] },
    props: [{ t: 'band', from: 'foot0', to: 'foot1' }], floor: true,
  },
});

const DUR = '2.6s';
const anim = (attr, a, b) =>
  `<animate attributeName="${attr}" values="${a};${b};${b};${a};${a}" keyTimes="0;0.4;0.5;0.9;1" dur="${DUR}" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1;0 0 1 1;0.45 0 0.55 1;0 0 1 1"/>`;
const animT = (a, b) =>
  `<animateTransform attributeName="transform" type="translate" values="${a};${b};${b};${a};${a}" keyTimes="0;0.4;0.5;0.9;1" dur="${DUR}" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1;0 0 1 1;0.45 0 0.55 1;0 0 1 1"/>`;

export function exerciseSVG(id, { animate = true, small = false, endPose = false } = {}) {
  const def = POSES[id];
  if (!def) return genericSVG(small);
  let A = build(def.a, def), B = build(def.b, def);
  if (endPose) A = B;
  let s = `<svg class="fig${small ? ' fig-sm' : ''}" viewBox="0 0 200 170" role="img" aria-label="Ilustración del ejercicio">`;
  s += `<rect x="0" y="0" width="200" height="170" rx="18" class="fig-bg"/>`;
  if (def.floor) s += `<rect x="8" y="158" width="184" height="5" rx="2.5" class="fig-mat"/>`;
  else s += `<line x1="30" y1="161" x2="170" y2="161" class="fig-ground"/>`;
  if (def.machine) s += `<rect x="146" y="8" width="10" height="153" rx="3" class="fig-machine"/><circle cx="150" cy="14" r="4" class="fig-machine"/>`;
  if (def.anchor) s += `<circle cx="${def.anchor[0]}" cy="${def.anchor[1]}" r="3.5" class="fig-anchor"/>`;
  if (def.bench) {
    const b = def.bench;
    if (b.back) s += `<line x1="${b.back[0][0]}" y1="${b.back[0][1]}" x2="${b.back[1][0]}" y2="${b.back[1][1]}" class="fig-bench-l"/>`;
    s += `<line x1="${b.x1 + 8}" y1="${b.y + 4}" x2="${b.x1 + 8}" y2="160" class="fig-bench-l"/><line x1="${b.x2 - 8}" y1="${b.y + 4}" x2="${b.x2 - 8}" y2="160" class="fig-bench-l"/>`;
    s += `<rect x="${b.x1}" y="${b.y}" width="${b.x2 - b.x1}" height="7" rx="3.5" class="fig-bench"/>`;
  }
  s += bodySVG(A, B, animate);
  s += headSVG(A, B, def.front ? 'front' : 'side', def.face === -1, animate);
  for (const p of def.props || []) {
    if (p.t === 'db') {
      const ja = A.joints[p.at], jb = B.joints[p.at];
      const ta = `${f(ja[0])} ${f(ja[1])}`, tb = `${f(jb[0])} ${f(jb[1])}`;
      const shape = p.vertical
        ? `<rect x="-3" y="-9" width="6" height="18" rx="2"/><rect x="-6" y="-11" width="12" height="5" rx="2"/><rect x="-6" y="6" width="12" height="5" rx="2"/>`
        : `<rect x="-9" y="-3" width="18" height="6" rx="2"/><rect x="-11" y="-6" width="5" height="12" rx="2"/><rect x="6" y="-6" width="5" height="12" rx="2"/>`;
      s += `<g class="fig-db${p.far ? ' far' : ''}" transform="translate(${ta})">${shape}${animate ? animT(ta, tb) : ''}</g>`;
    } else if (p.t === 'band' || p.t === 'cable') {
      const J = (P, k) => Array.isArray(k) ? k : P.joints[k];
      const a = pts([J(A, p.from), J(A, p.to)]), b = pts([J(B, p.from), J(B, p.to)]);
      s += `<polyline class="fig-${p.t}" points="${a}">${animate && a !== b ? anim('points', a, b) : ''}</polyline>`;
    } else if (p.t === 'ring') {
      const ja = A.joints[p.at], jb = B.joints[p.at];
      s += `<circle class="fig-ring" r="6" cx="${f(ja[0])}" cy="${f(ja[1])}">${animate ? anim('cx', f(ja[0]), f(jb[0])) + anim('cy', f(ja[1]), f(jb[1])) : ''}</circle>`;
    }
  }
  s += `</svg>`;
  return s;
}

function genericSVG(small) {
  const A = build({ ...STAND, hands: [[104, 105], [96, 105]], ab: [-1, -1] });
  let s = `<svg class="fig${small ? ' fig-sm' : ''}" viewBox="0 0 200 170" role="img" aria-label="Ejercicio personalizado"><rect width="200" height="170" rx="18" class="fig-bg"/><line x1="30" y1="161" x2="170" y2="161" class="fig-ground"/>`;
  s += bodySVG(A, A, false) + headSVG(A, A, 'side', false, false) + '</svg>';
  return s;
}

export function hasFigure(id) { return !!POSES[id]; }

// Iconos de máquinas de cardio (estáticos, minimalistas).
export function cardioSVG(machine) {
  const base = `<svg class="fig fig-sm" viewBox="0 0 200 170" role="img" aria-label="Cardio"><rect width="200" height="170" rx="18" class="fig-bg"/>`;
  if (machine === 'treadmill') return base +
    `<path class="fig-machine" d="M30 144 L160 132 Q172 131 172 142 L172 146 Q172 152 162 152 L36 154 Q28 154 30 144Z"/>
     <line class="fig-machine-l" x1="150" y1="134" x2="140" y2="60"/><rect class="fig-machine" x="122" y="52" width="34" height="12" rx="5"/>` +
    walker(88, 128) + `</svg>`;
  if (machine === 'elliptical') return base +
    `<ellipse class="fig-machine" cx="80" cy="152" rx="46" ry="7"/><line class="fig-machine-l" x1="142" y1="154" x2="142" y2="62"/>
     <circle class="fig-machine-c" cx="142" cy="140" r="12"/><line class="fig-machine-l" x1="142" y1="64" x2="118" y2="74"/>` +
    walker(86, 136, true) + `</svg>`;
  return base + `<line x1="20" y1="150" x2="180" y2="150" class="fig-ground"/>` + walker(100, 150) + `</svg>`;
}
function walker(x, groundY, ellip) {
  const hip = [x, groundY - 56], neck = [x + 4, groundY - 100];
  const p = build({ hip, neck, hands: [[x + 22, groundY - 68], [x - 14, groundY - 64]], feet: [[x + 16, groundY - 1], [x - 14, groundY - (ellip ? 8 : 1)]], ab: [1, -1], lb: [-1, -1] });
  return bodySVG(p, p, false) + headSVG(p, p, 'side', false, false);
}
