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
function build(p) {
  const sw = p.sw || 0, hw = p.hw || 0;
  const sh = [[p.neck[0] + sw, p.neck[1]], [p.neck[0] - sw, p.neck[1]]];
  const hp = [[p.hip[0] + hw, p.hip[1]], [p.hip[0] - hw, p.hip[1]]];
  const ux = p.neck[0] - p.hip[0], uy = p.neck[1] - p.hip[1], ul = Math.hypot(ux, uy) || 1;
  const head = [p.neck[0] + ux / ul * NECK, p.neck[1] + uy / ul * NECK];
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
  const lines = [
    { cls: 'far', pts: arms[1] }, { cls: 'far', pts: legs[1] },
    { cls: 'body', pts: [p.hip, p.neck] },
  ];
  if (sw) lines.push({ cls: 'body', pts: [sh[1], sh[0]] });
  if (hw) lines.push({ cls: 'body', pts: [hp[1], hp[0]] });
  lines.push({ cls: 'near', pts: legs[0] }, { cls: 'near', pts: arms[0] });
  const joints = { hand0: arms[0][2], hand1: arms[1][2], elbow0: arms[0][1], knee0: legs[0][1], knee1: legs[1][1], foot0: legs[0][2], foot1: legs[1][2] };
  return { head, lines, joints };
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
    props: [], floor: true,
  },
  revcrunch: {
    a: { hip: [78, 150], neck: [122, 150], hands: [[80, 155], [82, 155]], feet: [[50, 122], [52, 122]], ab: [1, 1], lb: [1, 1] },
    b: { hip: [84, 145], neck: [124, 150], hands: [[80, 155], [82, 155]], feet: [[74, 106], [76, 106]], ab: [1, 1], lb: [1, 1] },
    props: [], floor: true,
  },
  sideplank: {
    a: { hip: [82, 146], neck: [126, 130], hands: [[146, 158], [90, 140]], feet: [[30, 158], [32, 156]], ab: [1, 1], lb: [1, 1] },
    b: { hip: [83, 140], neck: [126, 127], hands: [[146, 158], [128, 82]], feet: [[30, 158], [32, 156]], ab: [1, 1], lb: [1, 1] },
    props: [], floor: true,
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
  A.lines.forEach((l, i) => {
    const a = pts(l.pts), b = pts(B.lines[i].pts);
    s += `<polyline class="fig-${l.cls}" points="${a}">${animate && a !== b ? anim('points', a, b) : ''}</polyline>`;
  });
  const hA = A.head, hB = B.head;
  s += `<circle class="fig-head" r="10" cx="${f(hA[0])}" cy="${f(hA[1])}">${animate ? anim('cx', f(hA[0]), f(hB[0])) + anim('cy', f(hA[1]), f(hB[1])) : ''}</circle>`;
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
  A.lines.forEach(l => { s += `<polyline class="fig-${l.cls}" points="${pts(l.pts)}"/>`; });
  s += `<circle class="fig-head" r="10" cx="${f(A.head[0])}" cy="${f(A.head[1])}"/></svg>`;
  return s;
}

export function hasFigure(id) { return !!POSES[id]; }

// Iconos de máquinas de cardio (estáticos, minimalistas).
export function cardioSVG(machine) {
  const base = `<svg class="fig fig-sm" viewBox="0 0 200 170" role="img" aria-label="Cardio"><rect width="200" height="170" rx="18" class="fig-bg"/>`;
  if (machine === 'treadmill') return base +
    `<path class="fig-machine" d="M30 140 L160 128 Q172 127 172 138 L172 142 Q172 148 162 148 L36 150 Q28 150 30 140Z"/>
     <line class="fig-machine-l" x1="150" y1="130" x2="140" y2="56"/><rect class="fig-machine" x="122" y="48" width="34" height="12" rx="5"/>` +
    walker(88, 124) + `</svg>`;
  if (machine === 'elliptical') return base +
    `<ellipse class="fig-machine" cx="70" cy="146" rx="40" ry="8"/><line class="fig-machine-l" x1="140" y1="150" x2="140" y2="60"/>
     <circle class="fig-machine-c" cx="140" cy="140" r="12"/><line class="fig-machine-l" x1="140" y1="62" x2="122" y2="70"/>` +
    walker(92, 112, true) + `</svg>`;
  return base + `<line x1="20" y1="150" x2="180" y2="150" class="fig-ground"/>` + walker(100, 150) + `</svg>`;
}
function walker(x, groundY, ellip) {
  const hip = [x, groundY - 56], neck = [x + 4, groundY - 100];
  const p = build({ hip, neck, hands: [[x + 22, groundY - 68], [x - 14, groundY - 64]], feet: [[x + 16, groundY - 1], [x - 14, groundY - (ellip ? 8 : 1)]], ab: [1, -1], lb: [-1, -1] });
  let s = '';
  p.lines.forEach(l => { s += `<polyline class="fig-${l.cls}" points="${pts(l.pts)}"/>`; });
  return s + `<circle class="fig-head" r="10" cx="${f(p.head[0])}" cy="${f(p.head[1])}"/>`;
}
