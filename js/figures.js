// Ilustraciones esquemáticas animadas (SVG + SMIL). Cada ejercicio define dos poses
// (inicio y final) mediante puntos clave; codos y rodillas se calculan con cinemática inversa.

const UA = 24, FA = 22, TH = 28, SH = 28, NECK = 12;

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
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
function build(p) {
  const sw = p.sw || 0, hw = p.hw || 0;
  const sh = [[p.neck[0] + sw, p.neck[1]], [p.neck[0] - sw, p.neck[1]]];
  const hp = [[p.hip[0] + hw, p.hip[1]], [p.hip[0] - hw, p.hip[1]]];
  const ux = p.neck[0] - p.hip[0], uy = p.neck[1] - p.hip[1], ul = Math.hypot(ux, uy) || 1;
  const head = [p.neck[0] + ux / ul * NECK, p.neck[1] + uy / ul * NECK];
  const angle = Math.atan2(uy, ux) * 180 / Math.PI + 90; // rotación de la cabeza (0 = erguida)
  const arms = [0, 1].map(i => {
    const S = sh[i], T = p.hands[i];
    if (p.straightArms) return [S, [(S[0] + T[0]) / 2, (S[1] + T[1]) / 2], T];
    const [E, H] = ik(S, T, UA, FA, (p.ab || [1, 1])[i]);
    return [S, E, H];
  });
  const legs = [0, 1].map(i => {
    const [K, F] = ik(hp[i], p.feet[i], TH, SH, (p.lb || [1, 1])[i]);
    return [hp[i], K, F];
  });
  // Orden de dibujo: lo lejano primero. Piel en brazos, top negro, leggings negros, zapatillas blancas.
  const lines = [
    { cls: 'arm-far', pts: arms[1] },
    { cls: 'leg-far', pts: legs[1] }, { cls: 'shoe-far', dot: legs[1][2] },
    { cls: 'leggings', pts: [p.hip, lerp(p.hip, p.neck, 0.45)] },
  ];
  if (hw) lines.push({ cls: 'leggings', pts: [hp[1], hp[0]] });
  lines.push({ cls: 'top', pts: [lerp(p.hip, p.neck, 0.36), p.neck] });
  if (sw) lines.push({ cls: 'top-sh', pts: [sh[1], sh[0]] });
  lines.push({ cls: 'leg-near', pts: legs[0] }, { cls: 'shoe', dot: legs[0][2] }, { cls: 'arm-near', pts: arms[0] });
  const joints = { hand0: arms[0][2], hand1: arms[1][2], elbow0: arms[0][1], knee0: legs[0][1], knee1: legs[1][1], foot0: legs[0][2], foot1: legs[1][2] };
  return { head, angle, lines, joints };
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
    `<g transform="scale(${flip ? -1 : 1},1)">${headShape(mode)}</g></g></g>`;
}
function bodySVG(A, B, animate) {
  let s = '';
  A.lines.forEach((l, i) => {
    const m = B.lines[i];
    if (l.dot) {
      s += `<ellipse class="fig-${l.cls}" rx="5" ry="3.6" cx="${f(l.dot[0])}" cy="${f(l.dot[1])}">${animate ? anim('cx', f(l.dot[0]), f(m.dot[0])) + anim('cy', f(l.dot[1]), f(m.dot[1])) : ''}</ellipse>`;
    } else {
      const a = pts(l.pts), b = pts(m.pts);
      s += `<polyline class="fig-${l.cls}" points="${a}">${animate && a !== b ? anim('points', a, b) : ''}</polyline>`;
    }
  });
  return s;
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

const DUR = '2.6s';
const anim = (attr, a, b) =>
  `<animate attributeName="${attr}" values="${a};${b};${b};${a};${a}" keyTimes="0;0.4;0.5;0.9;1" dur="${DUR}" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1;0 0 1 1;0.45 0 0.55 1;0 0 1 1"/>`;
const animT = (a, b) =>
  `<animateTransform attributeName="transform" type="translate" values="${a};${b};${b};${a};${a}" keyTimes="0;0.4;0.5;0.9;1" dur="${DUR}" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1;0 0 1 1;0.45 0 0.55 1;0 0 1 1"/>`;

export function exerciseSVG(id, { animate = true, small = false, endPose = false } = {}) {
  const def = POSES[id];
  if (!def) return genericSVG(small);
  let A = build(def.a), B = build(def.b);
  if (endPose) A = B;
  let s = `<svg class="fig${small ? ' fig-sm' : ''}" viewBox="0 0 200 170" role="img" aria-label="Ilustración del ejercicio">`;
  s += `<rect x="0" y="0" width="200" height="170" rx="18" class="fig-bg"/>`;
  if (def.floor) s += `<rect x="8" y="158" width="184" height="5" rx="2.5" class="fig-mat"/>`;
  else s += `<line x1="30" y1="161" x2="170" y2="161" class="fig-ground"/>`;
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
    } else if (p.t === 'band') {
      const a = pts([A.joints[p.from], A.joints[p.to]]), b = pts([B.joints[p.from], B.joints[p.to]]);
      s += `<polyline class="fig-band" points="${a}">${animate ? anim('points', a, b) : ''}</polyline>`;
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
  s += bodySVG(A, A, false) + headSVG(A, A, 'front', false, false) + '</svg>';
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
