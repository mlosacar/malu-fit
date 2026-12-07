// Datos precargados de Malu Fit: ejercicios, rutina semanal y rutinas de cardio.

import { EXTRA_EXERCISES, EXTRA_CARDIO } from './library.js';
export { DEFAULT_ROUTINES } from './library.js';

export const GROUPS = {
  arms: 'Brazos: bíceps y tríceps',
  shoulders: 'Hombros',
  back: 'Pecho y espalda',
  core: 'Abdomen y cintura',
  lower: 'Piernas y glúteos',
};

// type: 'reps' (repeticiones) o 'time' (segundos). reps: rango "10-12" o número.
const BASE_EXERCISES = [
  {
    id: 'curl', name: 'Curl de bíceps', group: 'arms', type: 'reps', reps: '10-12', perSide: false,
    muscles: ['Bíceps', 'Braquial', 'Antebrazo'],
    startWeight: '3–4 kg por mancuerna', increment: 0.5, equipment: 'Mancuernas', rest: 60,
    steps: [
      'De pie, pies a la anchura de la cadera, una mancuerna en cada mano con las palmas hacia delante.',
      'Pega los codos a los costados y aprieta ligeramente el abdomen.',
      'Sube las mancuernas doblando solo el codo, sin balancear el cuerpo.',
      'Baja en 2–3 segundos hasta estirar casi por completo el brazo.',
    ],
    tips: 'Si necesitas balancear la espalda, el peso es demasiado alto.',
  },
  {
    id: 'triceps', name: 'Extensión de tríceps', group: 'arms', type: 'reps', reps: '10-12', perSide: false,
    muscles: ['Tríceps'],
    startWeight: '4–5 kg (una mancuerna con ambas manos)', increment: 0.5, equipment: 'Mancuerna', rest: 60,
    steps: [
      'De pie o sentada, sujeta una mancuerna con ambas manos por encima de la cabeza.',
      'Mantén los codos apuntando al frente y cerca de la cabeza.',
      'Baja la mancuerna por detrás de la cabeza doblando solo los codos.',
      'Extiende los brazos hasta arriba sin bloquear los codos.',
    ],
    tips: 'Mantén las costillas abajo: evita arquear la zona lumbar.',
  },
  {
    id: 'lateral', name: 'Elevaciones laterales', group: 'shoulders', type: 'reps', reps: '10-12', perSide: false,
    muscles: ['Deltoides medio', 'Trapecio superior'],
    startWeight: '2–3 kg por mancuerna', increment: 0.5, equipment: 'Mancuernas', rest: 60,
    steps: [
      'De pie, mancuernas a los lados, codos ligeramente flexionados.',
      'Eleva los brazos hacia los lados hasta la altura de los hombros.',
      'Imagina que empujas las mancuernas hacia las paredes, no hacia arriba.',
      'Baja lentamente en 2–3 segundos.',
    ],
    tips: 'No subas más allá de la altura del hombro ni encojas los hombros hacia las orejas.',
  },
  {
    id: 'press', name: 'Press de hombros', group: 'shoulders', type: 'reps', reps: '10-12', perSide: false,
    muscles: ['Deltoides anterior y medio', 'Tríceps', 'Trapecio'],
    startWeight: '3–5 kg por mancuerna', increment: 0.5, equipment: 'Mancuernas', rest: 75,
    steps: [
      'Sentada o de pie, mancuernas a la altura de los hombros, codos un poco por delante del cuerpo.',
      'Aprieta el abdomen y los glúteos.',
      'Empuja las mancuernas hacia arriba hasta casi estirar los brazos.',
      'Baja con control hasta la altura de las orejas.',
    ],
    tips: 'Si arqueas la espalda para subir, reduce el peso o hazlo sentada con respaldo.',
  },
  {
    id: 'row', name: 'Remo con mancuernas', group: 'back', type: 'reps', reps: '10-12', perSide: false,
    muscles: ['Dorsal ancho', 'Romboides', 'Bíceps', 'Deltoides posterior'],
    startWeight: '5–6 kg por mancuerna', increment: 1, equipment: 'Mancuernas', rest: 75,
    steps: [
      'Inclina el torso hacia delante desde la cadera, espalda recta y rodillas un poco flexionadas.',
      'Deja que las mancuernas cuelguen bajo los hombros.',
      'Lleva los codos hacia atrás, hacia la cadera, juntando los omóplatos.',
      'Baja con control sin redondear la espalda.',
    ],
    tips: 'Puedes apoyar una mano en un banco y trabajar un brazo a la vez si te molesta la espalda baja.',
  },
  {
    id: 'pullapart', name: 'Aperturas con liga', group: 'back', type: 'reps', reps: '12-15', perSide: false,
    muscles: ['Deltoides posterior', 'Romboides', 'Trapecio medio'],
    startWeight: 'Liga ligera o media', increment: 0, equipment: 'Liga de resistencia', rest: 45,
    steps: [
      'De pie, sujeta la liga con ambas manos frente al pecho, brazos estirados.',
      'Abre los brazos hacia los lados llevando la liga hacia el pecho.',
      'Junta los omóplatos al final del movimiento durante 1 segundo.',
      'Vuelve despacio controlando la tensión de la liga.',
    ],
    tips: 'Para hacerlo más difícil, acerca las manos en la liga o usa una liga más fuerte.',
  },
  {
    id: 'plank', name: 'Plancha abdominal', group: 'core', type: 'time', reps: '20-30', perSide: false,
    muscles: ['Recto abdominal', 'Transverso', 'Oblicuos', 'Glúteos'],
    startWeight: 'Peso corporal', increment: 0, equipment: 'Colchoneta', rest: 45,
    steps: [
      'Apoya los antebrazos en el suelo con los codos bajo los hombros.',
      'Estira las piernas y apóyate en las puntas de los pies.',
      'Forma una línea recta de la cabeza a los talones, apretando abdomen y glúteos.',
      'Respira con normalidad y mantén la posición.',
    ],
    tips: 'Si la zona lumbar se hunde, apoya las rodillas en el suelo.',
  },
  {
    id: 'deadbug', name: 'Dead bug', group: 'core', type: 'reps', reps: '8-10', perSide: true,
    muscles: ['Transverso abdominal', 'Recto abdominal', 'Flexores de cadera'],
    startWeight: 'Peso corporal', increment: 0, equipment: 'Colchoneta', rest: 45,
    steps: [
      'Boca arriba, brazos estirados hacia el techo y rodillas a 90° sobre la cadera.',
      'Pega la zona lumbar al suelo.',
      'Extiende un brazo hacia atrás y la pierna contraria hacia delante, despacio.',
      'Vuelve al centro y cambia de lado. Cada lado cuenta como una repetición.',
    ],
    tips: 'Si la espalda se despega del suelo, reduce el rango de movimiento.',
  },
  {
    id: 'revcrunch', name: 'Abdominales invertidos', group: 'core', type: 'reps', reps: '10-12', perSide: false,
    muscles: ['Recto abdominal (zona baja)', 'Oblicuos'],
    startWeight: 'Peso corporal', increment: 0, equipment: 'Colchoneta', rest: 45,
    steps: [
      'Boca arriba, brazos junto al cuerpo, rodillas dobladas a 90°.',
      'Usa el abdomen para llevar las rodillas hacia el pecho, despegando ligeramente la cadera.',
      'Evita impulsarte con las piernas.',
      'Baja despacio hasta la posición inicial.',
    ],
    tips: 'Movimiento corto y controlado: la calidad importa más que la cantidad.',
  },
  {
    id: 'sideplank', name: 'Plancha lateral', group: 'core', type: 'time', reps: '15-20', perSide: true,
    muscles: ['Oblicuos', 'Cuadrado lumbar', 'Glúteo medio'],
    startWeight: 'Peso corporal', increment: 0, equipment: 'Colchoneta', rest: 45,
    steps: [
      'De lado, apoya el antebrazo con el codo bajo el hombro.',
      'Apila los pies (o apoya la rodilla de abajo para facilitar).',
      'Eleva la cadera hasta formar una línea recta.',
      'Mantén el tiempo indicado y cambia de lado.',
    ],
    tips: 'El tiempo indicado es por lado.',
  },
  {
    id: 'squat', name: 'Sentadillas con mancuerna', group: 'lower', type: 'reps', reps: '10-12', perSide: false,
    muscles: ['Cuádriceps', 'Glúteo mayor', 'Aductores', 'Abdomen'],
    startWeight: '6–8 kg (una mancuerna al pecho)', increment: 1, equipment: 'Mancuerna', rest: 75,
    steps: [
      'De pie, pies algo más abiertos que la cadera, sujeta una mancuerna vertical frente al pecho.',
      'Lleva la cadera hacia atrás y abajo como si te sentaras.',
      'Baja hasta donde mantengas la espalda recta y los talones apoyados.',
      'Empuja el suelo para subir, apretando los glúteos.',
    ],
    tips: 'Las rodillas siguen la dirección de las puntas de los pies.',
  },
  {
    id: 'rdl', name: 'Peso muerto rumano', group: 'lower', type: 'reps', reps: '10-12', perSide: false,
    muscles: ['Isquiotibiales', 'Glúteo mayor', 'Erectores espinales'],
    startWeight: '5–6 kg por mancuerna', increment: 1, equipment: 'Mancuernas', rest: 75,
    steps: [
      'De pie, mancuernas delante de los muslos, rodillas ligeramente flexionadas.',
      'Empuja la cadera hacia atrás manteniendo la espalda recta.',
      'Desliza las mancuernas cerca de las piernas hasta media espinilla o donde notes estiramiento.',
      'Sube empujando la cadera hacia delante y apretando glúteos.',
    ],
    tips: 'No redondees la espalda; el movimiento sale de la cadera, no de la cintura.',
  },
  {
    id: 'bridge', name: 'Puente de glúteos con liga', group: 'lower', type: 'reps', reps: '12-15', perSide: false,
    muscles: ['Glúteo mayor', 'Glúteo medio', 'Isquiotibiales'],
    startWeight: 'Liga media sobre las rodillas', increment: 0, equipment: 'Liga de resistencia', rest: 45,
    steps: [
      'Boca arriba, rodillas dobladas, pies apoyados y liga justo encima de las rodillas.',
      'Empuja ligeramente las rodillas hacia fuera contra la liga.',
      'Eleva la cadera apretando los glúteos hasta formar una línea hombros–rodillas.',
      'Mantén 1 segundo arriba y baja despacio.',
    ],
    tips: 'Empuja con los talones. Para progresar, apoya una mancuerna sobre la cadera.',
  },
  {
    id: 'lunge', name: 'Zancadas hacia atrás', group: 'lower', type: 'reps', reps: '8-10', perSide: true,
    muscles: ['Cuádriceps', 'Glúteo mayor', 'Isquiotibiales'],
    startWeight: 'Peso corporal o 2–3 kg por mancuerna', increment: 0.5, equipment: 'Mancuernas (opcional)', rest: 60,
    steps: [
      'De pie, pies a la anchura de la cadera.',
      'Da un paso largo hacia atrás y baja hasta que ambas rodillas formen unos 90°.',
      'Mantén el torso erguido y el peso en la pierna de delante.',
      'Empuja con el talón delantero para volver. Alterna piernas; el número es por pierna.',
    ],
    tips: 'Si pierdes el equilibrio, apóyate ligeramente en una pared.',
  },
];

export const DEFAULT_EXERCISES = [...BASE_EXERCISES, ...EXTRA_EXERCISES];

// Rutinas de cardio. Segmentos en minutos.
const BASE_CARDIO = [
  {
    id: 'treadmill20', name: 'Caminadora en colinas · 20 min', machine: 'treadmill',
    segments: [
      { from: 0, to: 3, speed: 4, incline: 0, label: 'Calentamiento' },
      { from: 3, to: 8, speed: 4.5, incline: 3, label: 'Subida suave' },
      { from: 8, to: 13, speed: 5, incline: 6, label: 'Colina' },
      { from: 13, to: 18, speed: 4.5, incline: 3, label: 'Bajada' },
      { from: 18, to: 20, speed: 3.5, incline: 0, label: 'Vuelta a la calma' },
    ],
  },
  {
    id: 'elliptical20', name: 'Elíptica moderada · 20 min', machine: 'elliptical',
    // level = nivel de resistencia relativo al nivel base (ajustable). rpm orientativo.
    segments: [
      { from: 0, to: 3, level: -2, rpm: '55–60', label: 'Calentamiento' },
      { from: 3, to: 7, level: 0, rpm: '60–65', label: 'Ritmo moderado' },
      { from: 7, to: 10, level: 2, rpm: '60', label: 'Más resistencia' },
      { from: 10, to: 13, level: 0, rpm: '65–70', label: 'Ritmo moderado' },
      { from: 13, to: 16, level: 2, rpm: '60', label: 'Más resistencia' },
      { from: 16, to: 18, level: 0, rpm: '60–65', label: 'Ritmo moderado' },
      { from: 18, to: 20, level: -2, rpm: '50–55', label: 'Vuelta a la calma' },
    ],
  },
  {
    id: 'walk30', name: 'Caminata · 30–40 min', machine: 'walk',
    segments: [
      { from: 0, to: 5, label: 'Paso tranquilo' },
      { from: 5, to: 30, label: 'Paso ligero (puedes hablar, pero no cantar)' },
      { from: 30, to: 35, label: 'Paso tranquilo' },
    ],
  },
];

export const DEFAULT_CARDIO = [...BASE_CARDIO, ...EXTRA_CARDIO];

// Rutina semanal. dow: 1 = lunes … 7 = domingo.
// exercises: [{ exId, sets?: number|null, reps?: string|null }] — null = automático.
export const DEFAULT_PLAN = {
  days: [
    { dow: 1, type: 'strength', title: 'Brazos, espalda, hombros y abdomen',
      exercises: ['row', 'press', 'curl', 'plank', 'deadbug'].map(exId => ({ exId, sets: null, reps: null })),
      cardio: { routineId: 'treadmill20' } },
    { dow: 2, type: 'strength', title: 'Piernas y glúteos',
      exercises: ['squat', 'rdl', 'bridge', 'lunge'].map(exId => ({ exId, sets: null, reps: null })),
      cardio: { routineId: 'elliptical20' } },
    { dow: 3, type: 'rest', title: 'Descanso', exercises: [], cardio: null },
    { dow: 4, type: 'strength', title: 'Brazos, hombros, espalda y abdomen',
      exercises: ['lateral', 'pullapart', 'triceps', 'revcrunch', 'sideplank'].map(exId => ({ exId, sets: null, reps: null })),
      cardio: { routineId: 'elliptical20' } },
    { dow: 5, type: 'strength', title: 'Cuerpo completo',
      exercises: ['squat', 'row', 'press', 'bridge', 'plank'].map(exId => ({ exId, sets: null, reps: null })),
      cardio: { routineId: 'treadmill20' } },
    { dow: 6, type: 'walk', title: 'Caminata opcional', exercises: [], cardio: { routineId: 'walk30' } },
    { dow: 7, type: 'rest', title: 'Descanso', exercises: [], cardio: null },
  ],
};

export const DAY_NAMES = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const DAY_SHORT = ['', 'L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export const MESSAGES = [
  'La constancia pesa más que la intensidad.',
  'Hoy cuenta, aunque sea una sesión corta.',
  'Mueve el cuerpo con calma y con intención.',
  'Un poco mejor que la semana pasada es suficiente.',
  'La técnica primero; el peso llega después.',
  'Descansar también es parte del plan.',
  'Tu ritmo es el correcto.',
  'Cada serie registrada es información útil.',
  'Respira, controla, repite.',
  'La fuerza se construye semana a semana.',
  'Hidrátate y escucha a tu cuerpo.',
  'Lo importante es volver mañana.',
];

export const MOODS = ['Tranquila', 'Contenta', 'Con energía', 'Cansada', 'Estresada', 'Desanimada'];
export const FEELINGS = ['Muy bien', 'Bien', 'Normal', 'Cansada', 'Agotada'];
