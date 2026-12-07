// Ejercicios adicionales, rutinas de cardio cortas y rutinas prediseñadas (para combinar a tu gusto).
// Pesos orientativos en kg (la app los muestra en libras si así lo eliges).

const E = (id, name, group, reps, perSide, muscles, startWeight, increment, equipment, rest, steps, tips, type = 'reps') =>
  ({ id, name, group, type, reps, perSide, muscles, startWeight, increment, equipment, rest, steps, tips });

export const EXTRA_EXERCISES = [
  // ---- Tríceps ----
  E('skullcrusher', 'Tríceps acostada', 'arms', '12-15', false, ['Tríceps'], '2–3 kg por mancuerna', 0.5, 'Mancuernas y banco (o colchoneta)', 60, [
    'Acostada boca arriba en el banco o en el suelo, mancuernas con los brazos estirados sobre el pecho.',
    'Mantén los codos apuntando al techo y quietos.',
    'Flexiona los codos llevando las mancuernas hacia los lados de la cabeza.',
    'Vuelve a extender los brazos sin bloquear los codos.',
  ], 'Baja despacio: es fácil acercar demasiado las pesas a la cabeza si vas rápido.'),
  E('kickback', 'Patada de tríceps', 'arms', '12-15', true, ['Tríceps'], '2–3 kg', 0.5, 'Mancuerna y banco', 45, [
    'Apoya una mano y una rodilla en el banco, espalda recta y paralela al suelo.',
    'Lleva el codo del brazo que trabaja pegado al costado, a la altura del torso.',
    'Con el codo fijo, extiende el antebrazo hacia atrás hasta estirar el brazo.',
    'Vuelve despacio. El número es por brazo.',
  ], 'Si el codo baja o se mueve, el peso es demasiado alto.'),
  E('closepress', 'Press cerrado acostada', 'arms', '12-15', false, ['Tríceps', 'Pectoral', 'Deltoides anterior'], '3–4 kg por mancuerna', 0.5, 'Mancuernas y banco', 60, [
    'Acostada boca arriba, mancuernas juntas sobre el pecho con las palmas enfrentadas.',
    'Baja las mancuernas hacia el pecho manteniendo los codos cerca del cuerpo.',
    'Empuja hacia arriba manteniendo las mancuernas juntas.',
    'Exhala al subir.',
  ], 'Codos pegados al cuerpo: así trabaja más el tríceps que el pecho.'),
  E('pushdown', 'Tríceps en polea', 'arms', '12-15', false, ['Tríceps'], 'Resistencia ligera en la máquina', 1, 'Máquina multifuncional (polea alta)', 60, [
    'De pie frente a la polea alta, sujeta el agarre con los codos pegados al cuerpo.',
    'Inclínate muy ligeramente hacia delante con el abdomen firme.',
    'Empuja hacia abajo hasta estirar los brazos, sin despegar los codos.',
    'Sube despacio hasta que los antebrazos queden paralelos al suelo.',
  ], 'Anota en "peso" el número de placa o la carga de la máquina.'),
  E('bandpushdown', 'Tríceps con liga', 'arms', '12-15', false, ['Tríceps'], 'Liga ligera o media', 0, 'Liga de resistencia anclada arriba', 45, [
    'Ancla la liga en la parte superior de una estructura firme.',
    'Sujeta la liga con los codos pegados al cuerpo y doblados.',
    'Estira los brazos hacia abajo sin mover los codos.',
    'Vuelve despacio controlando la tensión.',
  ], 'Comprueba que el anclaje es firme antes de empezar.'),
  // ---- Bíceps ----
  E('hammer', 'Curl martillo', 'arms', '12-15', false, ['Braquial', 'Bíceps', 'Antebrazo'], '3–4 kg por mancuerna', 0.5, 'Mancuernas', 60, [
    'De pie, mancuernas a los lados con las palmas enfrentadas (mirando hacia el cuerpo).',
    'Codos pegados a los costados.',
    'Sube las mancuernas manteniendo las palmas enfrentadas.',
    'Baja despacio sin balancear el cuerpo.',
  ], 'Mantén las palmas enfrentadas durante todo el movimiento.'),
  E('concentration', 'Bíceps concentrado', 'arms', '10-12', true, ['Bíceps'], '3–4 kg', 0.5, 'Mancuerna y banco', 45, [
    'Sentada, piernas abiertas, apoya el codo en la cara interna del muslo.',
    'El brazo cuelga estirado con la mancuerna.',
    'Sube la mancuerna hacia el hombro sin mover el codo.',
    'Baja despacio. El número es por brazo.',
  ], 'Aprieta el bíceps 1 segundo arriba.'),
  E('inclinecurl', 'Bíceps en banco inclinado', 'arms', '10-12', false, ['Bíceps (porción larga)'], '2–4 kg por mancuerna', 0.5, 'Mancuernas y banco inclinado', 60, [
    'Sentada en un banco inclinado, espalda apoyada, brazos colgando estirados.',
    'Palmas hacia delante.',
    'Sube las mancuernas doblando solo los codos.',
    'Baja hasta estirar por completo el brazo.',
  ], 'Evita balancear los brazos: los codos se quedan apuntando al suelo.'),
  E('bandcurl', 'Bíceps con liga', 'arms', '12-15', false, ['Bíceps', 'Braquial'], 'Liga ligera o media', 0, 'Liga de resistencia', 45, [
    'Pisa la liga con ambos pies, a la anchura de la cadera.',
    'Sujeta los extremos con las palmas hacia delante y los codos pegados.',
    'Flexiona los brazos llevando las manos hacia los hombros.',
    'Baja despacio controlando la liga.',
  ], 'Para más resistencia, separa más los pies o acorta la liga.'),
  // ---- Hombros ----
  E('frontraise', 'Elevaciones frontales', 'shoulders', '10-12', true, ['Deltoides anterior'], '1–3 kg por mancuerna', 0.5, 'Mancuernas', 45, [
    'De pie, mancuernas delante de los muslos.',
    'Eleva un brazo al frente, casi estirado, hasta la altura del hombro.',
    'Baja despacio y alterna con el otro brazo.',
    'El número es por brazo.',
  ], 'No te impulses con la espalda.'),
  E('reardelt', 'Aperturas posteriores', 'shoulders', '12-15', false, ['Deltoides posterior', 'Romboides', 'Trapecio medio'], '1–3 kg por mancuerna', 0.5, 'Mancuernas y banco', 45, [
    'Sentada al borde del banco, inclina el pecho hacia los muslos con la espalda recta.',
    'Mancuernas colgando bajo las piernas, codos un poco doblados.',
    'Abre los brazos hacia los lados hasta la altura de los hombros, juntando los omóplatos.',
    'Baja con control.',
  ], 'Trabaja la parte posterior de los hombros y la espalda alta: usa poco peso.'),
  E('bandlateral', 'Elevaciones laterales con liga', 'shoulders', '12-15', false, ['Deltoides medio'], 'Liga ligera', 0, 'Liga de resistencia', 45, [
    'Pisa el centro de la liga y sujeta un extremo en cada mano.',
    'Codos ligeramente flexionados.',
    'Eleva los brazos hacia los lados hasta la altura de los hombros.',
    'Baja despacio.',
  ], 'No encojas los hombros hacia las orejas.'),
  // ---- Pecho y espalda ----
  E('chestfly', 'Aperturas de pecho acostada', 'back', '12-15', false, ['Pectoral', 'Deltoides anterior'], '2–3 kg por mancuerna', 0.5, 'Mancuernas y banco (o colchoneta)', 60, [
    'Acostada boca arriba, mancuernas sobre el pecho con las palmas enfrentadas.',
    'Con los codos ligeramente flexionados, abre los brazos hacia los lados.',
    'Baja hasta notar un estiramiento suave en el pecho (en el suelo, hasta rozar con los codos).',
    'Cierra los brazos como si abrazaras un árbol.',
  ], 'Los codos no se estiran ni se doblan durante el movimiento.'),
  E('chestpress', 'Press de pecho', 'back', '10-12', false, ['Pectoral', 'Tríceps', 'Deltoides anterior'], '3–5 kg por mancuerna', 0.5, 'Mancuernas y banco', 60, [
    'Acostada en el banco, mancuernas a los lados del pecho, codos a unos 45° del cuerpo.',
    'Pies apoyados en el suelo y abdomen firme.',
    'Empuja las mancuernas hacia arriba hasta casi estirar los brazos.',
    'Baja con control.',
  ], 'Si te molesta el hombro, baja un poco menos.'),
  E('row1', 'Remo con mancuerna a un brazo', 'back', '12-15', true, ['Dorsal ancho', 'Romboides', 'Bíceps'], '3–5 kg', 0.5, 'Mancuerna y banco', 45, [
    'Apoya una mano y una rodilla en el banco, espalda recta.',
    'La mancuerna cuelga bajo el hombro del lado que trabaja.',
    'Lleva el codo hacia atrás, hacia la cadera.',
    'Baja con control. El número es por brazo.',
  ], 'Mantén los hombros alejados de las orejas.'),
  // ---- Abdomen y cintura ----
  E('crunch', 'Abdominales cortos', 'core', '15-20', false, ['Recto abdominal'], 'Peso corporal', 0, 'Colchoneta', 45, [
    'Boca arriba, rodillas dobladas, manos detrás de la cabeza o sobre el pecho.',
    'Eleva ligeramente los hombros del suelo contrayendo el abdomen.',
    'Mantén 1 segundo y baja despacio.',
  ], 'No tires del cuello: mira hacia el techo.'),
  E('heeltouch', 'Toques laterales de talones', 'core', '20', false, ['Oblicuos', 'Recto abdominal'], 'Peso corporal', 0, 'Colchoneta', 45, [
    'Boca arriba, rodillas dobladas y pies apoyados.',
    'Eleva ligeramente los hombros del suelo.',
    'Inclínate de lado para tocar un talón con la mano y luego el otro.',
    'Cuenta cada toque: 20 en total.',
  ], 'Trabaja los laterales del abdomen. Mantén los hombros despegados.'),
  E('bicycle', 'Bicicleta abdominal', 'core', '20', false, ['Oblicuos', 'Recto abdominal'], 'Peso corporal', 0, 'Colchoneta', 45, [
    'Boca arriba, manos detrás de la cabeza y piernas elevadas.',
    'Lleva un codo hacia la rodilla contraria mientras estiras la otra pierna.',
    'Alterna de lado de forma controlada.',
    'Cuenta cada movimiento: 20 en total.',
  ], 'Despacio y controlado: no tires de la cabeza.'),
  E('toetap', 'Toques de pies al suelo', 'core', '20', false, ['Recto abdominal (zona baja)', 'Transverso'], 'Peso corporal', 0, 'Colchoneta', 45, [
    'Boca arriba, rodillas dobladas a 90° sobre la cadera.',
    'Pega la zona lumbar al suelo.',
    'Baja un pie hasta tocar el suelo con la rodilla doblada y vuelve.',
    'Alterna los pies: 20 movimientos en total.',
  ], 'Si la espalda se despega del suelo, reduce el recorrido.'),
  E('bandbicycle', 'Bicicleta abdominal con liga', 'core', '20', false, ['Oblicuos', 'Recto abdominal', 'Flexores de cadera'], 'Liga circular ligera', 0, 'Liga circular (mini band)', 45, [
    'Coloca la liga circular alrededor de los pies.',
    'Boca arriba, manos detrás de la cabeza, piernas elevadas.',
    'Haz la bicicleta: codo hacia la rodilla contraria estirando la otra pierna contra la liga.',
    '20 movimientos en total.',
  ], 'La liga añade resistencia al estirar la pierna.'),
  E('bandcrunch', 'Contracción abdominal con liga', 'core', '12-15', false, ['Recto abdominal'], 'Liga ligera o media', 0, 'Liga larga anclada', 45, [
    'Ancla la liga detrás de tu cabeza, cerca del suelo.',
    'Boca arriba, rodillas dobladas, sujeta la liga con los brazos estirados por encima de la cabeza.',
    'Lleva los brazos hacia los muslos manteniendo el abdomen contraído y despegando los hombros.',
    'Vuelve despacio.',
  ], 'Mantén el abdomen contraído durante todo el movimiento.'),
  E('pallof', 'Press de cintura con liga', 'core', '12-15', true, ['Oblicuos', 'Transverso abdominal'], 'Liga media', 0, 'Liga anclada lateralmente', 45, [
    'Ancla la liga a un lado, a la altura del pecho, y colócate de lado a ella.',
    'Sujeta la liga con ambas manos pegadas al pecho.',
    'Extiende los brazos al frente sin permitir que el torso gire.',
    'Vuelve al pecho. Repite y cambia de lado.',
  ], 'Cuanto más lejos del anclaje, más difícil.'),
  // ---- Piernas y glúteos ----
  E('glutebridge', 'Puente de glúteos', 'lower', '15-20', false, ['Glúteo mayor', 'Isquiotibiales'], 'Peso corporal', 0, 'Colchoneta', 45, [
    'Boca arriba, rodillas dobladas y pies apoyados a la anchura de la cadera.',
    'Eleva la cadera apretando los glúteos.',
    'Aprieta los glúteos durante dos segundos arriba.',
    'Baja despacio.',
  ], 'Empuja con los talones.'),
  E('sidelegraise', 'Elevación lateral de piernas', 'lower', '15-20', true, ['Glúteo medio', 'Abductores'], 'Peso corporal', 0, 'Colchoneta', 45, [
    'Acostada de lado, cabeza apoyada en el brazo, piernas estiradas.',
    'Eleva la pierna de arriba sin girar la cadera.',
    'Baja despacio sin apoyarla del todo.',
    'El número es por lado.',
  ], 'Mantén la cadera estable y la punta del pie mirando al frente.'),
  E('bandsidelegraise', 'Elevaciones laterales de pierna con liga', 'lower', '12-15', true, ['Glúteo medio', 'Abductores'], 'Liga circular ligera', 0, 'Liga circular (mini band)', 45, [
    'Acostada de lado con la liga alrededor de los tobillos (o encima de las rodillas para menor dificultad).',
    'Eleva la pierna de arriba contra la liga.',
    'Baja despacio controlando la tensión.',
    'El número es por pierna.',
  ], 'Liga sobre las rodillas = más fácil; en los tobillos = más difícil.'),
  E('innerthigh', 'Elevación de pierna interior', 'lower', '12-15', true, ['Aductores'], 'Peso corporal', 0, 'Colchoneta', 45, [
    'Acostada de lado, cruza la pierna de arriba y apoya el pie delante de la rodilla de abajo.',
    'Eleva la pierna de abajo, estirada, unos centímetros.',
    'Baja despacio.',
    'El número es por lado.',
  ], 'Trabaja la cara interna de los muslos. Movimiento corto y controlado.'),
  E('donkey', 'Patada de glúteos', 'lower', '12-15', true, ['Glúteo mayor'], 'Peso corporal', 0, 'Colchoneta', 45, [
    'En cuadrupedia, manos bajo los hombros y rodillas bajo la cadera.',
    'Eleva una pierna doblada llevando la planta del pie hacia el techo.',
    'Aprieta el glúteo arriba y baja sin apoyar la rodilla.',
    'El número es por pierna.',
  ], 'Evita arquear la espalda: abdomen firme.'),
  E('banddonkey', 'Patada de glúteos con liga', 'lower', '12-15', true, ['Glúteo mayor', 'Isquiotibiales'], 'Liga circular ligera', 0, 'Liga circular (mini band)', 45, [
    'En cuadrupedia con la liga alrededor de los muslos o los pies.',
    'Extiende una pierna hacia atrás de forma controlada contra la liga.',
    'Vuelve sin apoyar la rodilla.',
    'El número es por pierna.',
  ], 'No arquees la zona lumbar al extender la pierna.'),
  E('clamshell', 'Apertura de rodillas acostada', 'lower', '15-20', true, ['Glúteo medio', 'Rotadores de cadera'], 'Liga circular ligera', 0, 'Liga circular (mini band)', 45, [
    'Acostada de lado, rodillas dobladas y liga por encima de las rodillas.',
    'Mantén los pies juntos.',
    'Abre la rodilla de arriba contra la resistencia sin girar la cadera.',
    'Cierra despacio. El número es por lado.',
  ], 'La cadera de arriba no rueda hacia atrás.'),
];

// Cardio corto para calentar o terminar.
export const EXTRA_CARDIO = [
  { id: 'treadmill5', name: 'Caminadora · calentamiento 5 min', machine: 'treadmill',
    segments: [{ from: 0, to: 2, speed: 4, incline: 0, label: 'Paso tranquilo' }, { from: 2, to: 5, speed: 4.8, incline: 1, label: 'Paso ligero' }] },
  { id: 'treadmill10', name: 'Caminadora con inclinación · 10 min', machine: 'treadmill',
    segments: [{ from: 0, to: 2, speed: 4.5, incline: 2, label: 'Arranque' }, { from: 2, to: 8, speed: 5, incline: 6, label: 'Inclinación moderada' }, { from: 8, to: 10, speed: 4, incline: 0, label: 'Vuelta a la calma' }] },
  { id: 'elliptical10', name: 'Elíptica · 10 min', machine: 'elliptical',
    segments: [{ from: 0, to: 2, level: -1, rpm: '55–60', label: 'Arranque' }, { from: 2, to: 8, level: 1, rpm: '60–65', label: 'Ritmo moderado' }, { from: 8, to: 10, level: -2, rpm: '50–55', label: 'Vuelta a la calma' }] },
];

// Rutinas prediseñadas. sets: null = automático (2 series semanas 1–2, luego 3).
const it = (exId, reps = null, sets = null) => ({ exId, sets, reps });
export const DEFAULT_ROUTINES = [
  { id: 'r-day1', name: 'Abdomen, cintura y brazos', desc: 'Calentamiento: 5 min de caminadora. Final: 10 min de caminadora con inclinación.',
    exercises: [it('crunch', '20'), it('revcrunch', '15'), it('heeltouch', '20'), it('chestfly', '15'), it('skullcrusher', '15'), it('curl', '15')], cardio: { routineId: 'treadmill10' } },
  { id: 'r-day2', name: 'Abdomen, piernas y glúteos', desc: 'Calentamiento: 5 min de bicicleta. Final: 10 min de elíptica.',
    exercises: [it('glutebridge', '20'), it('sidelegraise', '20'), it('innerthigh', '15'), it('donkey', '15'), it('deadbug', '10'), it('squat', '15')], cardio: { routineId: 'elliptical10' } },
  { id: 'r-day3', name: 'Abdomen, brazos y cuerpo completo', desc: 'Calentamiento: 5 min de elíptica. Final: 10 min de caminadora.',
    exercises: [it('bicycle', '20'), it('plank', '20'), it('toetap', '20'), it('lateral', '15'), it('pushdown', '15'), it('row1', '15')], cardio: { routineId: 'treadmill10' } },
  { id: 'r-arms', name: 'Brazos con énfasis en tríceps', desc: 'Seis ejercicios para todos los músculos del brazo, con más trabajo de tríceps.',
    exercises: [it('skullcrusher', '15'), it('triceps', '15'), it('kickback', '15'), it('curl', '15'), it('hammer', '15'), it('lateral', '15')], cardio: null },
  { id: 'r-triceps', name: 'Tríceps a fondo', desc: 'Firmeza en la parte posterior del brazo.',
    exercises: [it('skullcrusher', '15'), it('triceps', '15'), it('kickback', '15'), it('closepress', '15')], cardio: null },
  { id: 'r-shoulders', name: 'Hombros', desc: 'Definir la silueta de los brazos.',
    exercises: [it('lateral', '15'), it('frontraise', '12'), it('press', '12'), it('reardelt', '15')], cardio: null },
  { id: 'r-biceps', name: 'Bíceps', desc: 'Firmeza en la parte delantera del brazo.',
    exercises: [it('curl', '15'), it('hammer', '15'), it('concentration', '12'), it('inclinecurl', '12')], cardio: null },
  { id: 'r-chestback', name: 'Pecho y espalda', desc: 'Complemento para unos brazos definidos.',
    exercises: [it('chestfly', '15'), it('chestpress', '12'), it('row1', '15')], cardio: null },
  { id: 'r-band-upper', name: 'Ligas · Brazos y espalda', desc: 'Todo con liga de resistencia.',
    exercises: [it('bandcurl', '15'), it('bandpushdown', '15'), it('pullapart', '15'), it('bandlateral', '15')], cardio: null },
  { id: 'r-band-core', name: 'Ligas · Abdomen y cintura', desc: 'Todo con liga de resistencia.',
    exercises: [it('bandbicycle', '20'), it('bandcrunch', '15'), it('pallof', '15')], cardio: null },
  { id: 'r-band-lower', name: 'Ligas · Piernas y glúteos', desc: 'Todo con liga de resistencia.',
    exercises: [it('bandsidelegraise', '15'), it('bridge', '20'), it('clamshell', '20'), it('banddonkey', '15')], cardio: null },
  { id: 'r-orig1', name: 'Brazos, espalda, hombros y abdomen', desc: 'Rutina original del lunes.',
    exercises: ['row', 'press', 'curl', 'plank', 'deadbug'].map(x => it(x)), cardio: { routineId: 'treadmill20' } },
  { id: 'r-orig2', name: 'Piernas y glúteos', desc: 'Rutina original del martes.',
    exercises: ['squat', 'rdl', 'bridge', 'lunge'].map(x => it(x)), cardio: { routineId: 'elliptical20' } },
  { id: 'r-orig4', name: 'Brazos, hombros, espalda y abdomen', desc: 'Rutina original del jueves.',
    exercises: ['lateral', 'pullapart', 'triceps', 'revcrunch', 'sideplank'].map(x => it(x)), cardio: { routineId: 'elliptical20' } },
  { id: 'r-orig5', name: 'Cuerpo completo', desc: 'Rutina original del viernes.',
    exercises: ['squat', 'row', 'press', 'bridge', 'plank'].map(x => it(x)), cardio: { routineId: 'treadmill20' } },
];
