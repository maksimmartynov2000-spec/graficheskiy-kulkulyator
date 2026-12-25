// ══════ 00-util.js — общее: ошибки, особые знаки, настройки, память калькулятора ══════

class CalcError extends Error {
  constructor(type, pos) { super(type); this.type = type; this.pos = pos; }
}
const fail = (type, pos) => { throw new CalcError(type, pos); };

// Особые знаки экрана: один символ — одно знакоместо, рисуются вручную (см. 30-lcd.js)
const G = {
  INV: '',   // ⁻¹
  NEG: '',   // минус числа — клавиша (−)
  TEN: '',   // маленькое «10» (10^x в строчном вводе)
  XRT: '',   // ˣ√
  CBRT: '',  // ³√
  FRC: '',   // ⌟ — черта дроби в строчном вводе
  EE: '',    // ᴇ — «на десять в степени»
  XBAR: '',  // x̄
  YBAR: '',  // ȳ
  RAD: '',   // ʳ
  GRA: '',   // ᵍ
  XHAT: '',  // x̂
  YHAT: '',  // ŷ
  SQ: '',    // ² — клавиша x²
  PERM: '',  // P (nPr)
  COMB: '',  // C (nCr)
  YV: '',    // Y графика: Y1, Y2…
  SXN: '',   // σ с индексом x (σx)
  BOX: '',   // пустое место шаблона
  DX: '',     // «d» в d/dx (не переменная)
  DMS: ''      // ° ′ ″ — градусы, минуты, секунды (2°20°30°)
};

// Настройки экрана Setup — общие для всех режимов
const S = {
  io: 'Math',        // Input/Output: Math | Line
  mode: 'Comp',      // Mode: только Comp (системы счисления не делаются)
  cplx: 'Real',      // Complex Mode: только Real
  frac: 'd/c',       // Frac Result: d/c | ab/c
  funcType: 'Y=',    // Func Type
  drawType: 'Connect', // Draw Type: Connect | Plot
  deriv: 'Off',      // Derivative
  angle: 'Rad',      // Angle: Deg | Rad | Gra
  coord: 'On',       // Coord
  grid: 'Line',      // Grid: Off | On | Line
  axes: 'Scale',     // Axes: On | Off | Scale
  label: 'On',       // Label
  disp: 'Norm',      // Display: Fix | Sci | Norm
  dispN: 1,
  graphFunc: 'On',   // Graph Func
  statWind: 'Auto',  // Stat Wind
  q1q3: 'Std',       // Q1Q3 Type: Std | OnData
  tableVar: 'Range', // Variable (Table)
  ineq: 'Union',     // Ineq Type
  simul: 'Off'       // Simul Graph
};

const S_DEF = { ...S };             // заводские значения (для сброса)

// Переменные A–Z, r, θ
const VARS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'r', 'θ'];
const VIX = {};
VARS.forEach((n, i) => { VIX[n] = i; });
const fv = new Float64Array(VARS.length);   // значения переменных для быстрого счёта (графики)

const mem = {
  vars: {},        // имя → число {v, ex, dec}
  ans: null,       // последний ответ (число)
  listAns: null,
  matAns: null,
  lists: [],       // List 1…26: массивы чисел
  listSub: [],     // подписи списков (SUB)
  mats: {},        // Mat A…Z
  fn: []           // функции Y1…Y20 (см. 65-func.js)
};

// Случайные числа (Ran#, RanInt#…): перед каждым нажатием генератор (sfc32) заводится заново от зерна и номера нажатия,
// чтобы повтор нажатий после обновления (92-resume.js) дал те же числа. Зерно у каждого запуска своё.
const rndS = [0, 0, 0, 1];
function rnd() {
  const t = (rndS[0] + rndS[1] + rndS[3]) | 0;
  rndS[3] = (rndS[3] + 1) | 0;
  rndS[0] = rndS[1] ^ (rndS[1] >>> 9);
  rndS[1] = (rndS[2] + (rndS[2] << 3)) | 0;
  rndS[2] = (((rndS[2] << 21) | (rndS[2] >>> 11)) + t) | 0;
  return (t >>> 0) / 4294967296;
}
function rndSeed(seed, n) {
  rndS[0] = seed | 0; rndS[1] = n | 0; rndS[2] = 0x9e3779b9 | 0; rndS[3] = 1;
  for (let i = 0; i < 16; i++) rnd();
}
rndSeed(Math.floor(Math.random() * 4294967296), 0);
