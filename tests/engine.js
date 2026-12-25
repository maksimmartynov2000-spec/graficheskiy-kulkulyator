// Тесты ядра вычислений: node tests/engine.js
const { load, makeTok, makeRowStr, runner } = require('./lib');
const core = load(['00-util.js', '10-num.js', '12-complex.js', '15-numeric.js', '20-parse.js'],
  ['G', 'S', 'mem', 'PRE', 'FNA', 'evalTokens', 'compileTokens', 'numRow', 'fmtNum', 'isNum', 'isL', 'isM', 'CalcError', 'setVar', 'RI',
    'scanRoots', 'scanExtrema', 'nInt', 'nDeriv', 'ratApprox', 'exactRow', 'normCdf', 'normInv',
    'isCx', 'valRow', 'cxTakeHint', 'CX_POLAR', 'CX_RECT', 'cxText', 'rnd', 'rndSeed', 'CANT_SOLVE', 'DMS_CMD', 'dmsRow']);
const { S, mem, evalTokens, compileTokens, numRow, isNum, isL, isM, CalcError } = core;
const tok = makeTok(core), rs = makeRowStr(core);
const t = runner();

// calc('1÷3') → строка ответа в режиме Math. s — запись «как на бумаге» или готовый массив знаков
function calc(s, mode) {
  try {
    const one = (x, form) => rs(core.valRow(x, mode || 'auto', S.io === 'Math', form));
    core.cxTakeHint();
    const v = evalTokens(typeof s === 'string' ? tok(s) : s);
    if (isNum(v) || core.isCx(v)) { mem.ans = v; return one(v, core.cxTakeHint()); }
    if (isL(v)) return '{' + v.a.map((x) => one(x)).join(',') + '}';
    if (isM(v)) return '[' + v.m.map((r) => '[' + r.map((x) => one(x)).join(',') + ']').join('') + ']';
    return v.done ? 'Done' : '?';
  } catch (e) {
    if (e instanceof CalcError) return e.type;
    throw e;
  }
}
const C = (s, want, mode) => t.eq(calc(s, mode), want, s);

// --- арифметика и порядок действий ---
C('1+2×3', '7');
C('(1+2)×3', '9');
C('2+3×4²', '50');
C('−3²', '−9');
C('~3²', '−9');
C('(~3)²', '9');
C('2^3^2', '64');
C('2^~1', '[1/2]');
C('6÷2(1+2)', '1');
C('1÷2π', '0.1591549431');
C('2(3)(4)', '24');
C('3×−2', '−6');
C('10−2−3', '5');
C('2×3!', '12');
C('5!', '120');
C('70!', 'Ma ERROR');
C('1÷0', 'Ma ERROR');
C('2+', 'Syntax ERROR');
C('(2+3', '5');
C('sin (30', '−0.9880316241');
C('1+2)', 'Syntax ERROR');
C('5nCr2', '10');
C('5nPr2', '20');
C('10nCr3×2', '240');
C('2ᴇ3', '2000');
C('ᴇ3', '1000');
C('1.5ᴇ~2', '0.015');
C('7Int÷2', '3');
C('7Rmdr2', '1');

// --- дроби ---
C('1÷3', '[1/3]');
C('1÷3+1÷6', '[1/2]');
C('6÷4', '[3/2]');
C('6÷3', '2');
C('1⌟2+1⌟3', '[5/6]');
C('1⌟2⌟3', '[5/3]');
C('−1⌟2⌟3', '−[5/3]');
C('0.5+0.25', '0.75');
C('0.5+0.25', '[3/4]', 'exact');
C('1÷3', '0.3333333333', 'dec');
C('2÷3', '0.6666666667', 'dec');
C('1.1−1', '0.1');
C('0.1+0.2', '0.3');
C('(1÷3)×3', '1');
C('123456÷1000000', '[1929/15625]');
C('1÷12345678', '[1/12345678]');
C('1÷123456789', '8.100000074ᴇ−09');
C('1÷1234567890', '8.100000074ᴇ−10');
S.frac = 'ab/c';
C('7÷3', '[2_1/3]');
C('−7÷3', '−[2_1/3]');
C('2÷3', '[2/3]');
S.frac = 'd/c';

// --- корни ---
C('√8', '2√(2)');
C('√2×√2', '2');
C('√2×√3', '√(6)');
C('1÷√2', '[√(2)/2]');
C('(1+√5)÷2', '[1+√(5)/2]');
C('√2+√3', '√(2)+√(3)');
C('√2+√3+√5', '5.382332347');
C('√(1÷2)', '[√(2)/2]');
C('√16', '4');
C('√~1', 'Non-Real ERROR');
C('(√2)^4', '4');
C('√2²', '2');
C('2√3×√3', '6');
C('1÷(1+√2)', '√(2)−1');
C('√12÷2', '√(3)');
C('³√8', '2');
C('³√~27', '−3');
C('3ˣ√8', '2');
C('(~8)^(1÷3)', '−2');
C('4^(1÷2)', '2');
C('8^(2÷3)', '4');
C('2^0.5', '1.414213562');
C('2^10', '1024');
C('2^100', '1.2676506ᴇ+30');
C('0^0', 'Ma ERROR');
C('√2', '1.414213562', 'dec');

// --- π ---
S.angle = 'Rad';
C('π', 'π');
C('2π', '2π');
C('π÷2', '[1/2]π');
C('π÷6×3', '[1/2]π');
C('π+1', '4.141592654');
C('π×π', '9.869604401');
C('π', '3.141592654', 'dec');
C('sin π', '0');
C('sin (π÷6)', '[1/2]');
C('cos (π÷4)', '[√(2)/2]');
C('tan (π÷3)', '√(3)');
C('tan (π÷2)', 'Ma ERROR');
C('asin (1÷2)', '[1/6]π');
C('acos ~1', 'π');
C('atan 1', '[1/4]π');
C('cos 0', '1');
C('sin 1', '0.8414709848');

// --- градусы ---
S.angle = 'Deg';
C('sin 30', '[1/2]');
C('sin 45', '[√(2)/2]');
C('sin 60', '[√(3)/2]');
C('sin 15', '[√(6)−√(2)/4]');
C('cos 60', '[1/2]');
C('cos 90', '0');
C('cos 180', '−1');
C('tan 45', '1');
C('tan 30', '[√(3)/3]');
C('tan 15', '2−√(3)');
C('tan 90', 'Ma ERROR');
C('sin 180', '0');
C('sin 360', '0');
C('sin 37', '0.6018150232');
C('sin 30.0', '0.5');
C('asin 0.5', '30');
C('asin (1÷2)', '30');
C('acos (√3÷2)', '30');
C('atan √3', '60');
C('asin 2', 'Ma ERROR');
C('2sin 30cos 60', '[1/2]');
C('sin 30+cos 60', '1');
C('sin 2×15', '0.5234924505');
C('sin ((π÷6)ʳ)'.replace('ʳ', core.G.RAD), '[1/2]');
C('30°', '30');

// --- логарифмы и прочее ---
C('log 100', '2');
C('log 1000', '3');
C('ln e^2', '2');
C('ln 2', '0.6931471806');
C('log 0', 'Ma ERROR');
C('logab(2,8)', '3');
C('10^2', '100');
C('e^1', '2.718281828');
C('Abs ~5', '5');
C('Abs (1÷2−1)', '[1/2]');
C('Int 3.7', '3');
C('Int ~3.7', '−3');
C('Intg ~3.7', '−4');
C('Frac 3.75', '0.75');
C('GCD(12,18)', '6');
C('LCM(4,6)', '12');
C('MOD(7,3)', '1');
C('MOD(~7,3)', '2');
C('5%', '[1/20]');
C('3⁻¹', '[1/3]');
C('sinh 0', '0');

// --- переменные и Ans ---
C('5→A', '5');
C('2A+1', '11');
C('A²', '25');
C('1÷3→B', '[1/3]');
C('3B', '1');
C('AB', '[5/3]');
C('Ans+1', '[8/3]');
C('2Ans', '[16/3]');

// --- списки ---
C('{1,2,3}+1', '{2,3,4}');
C('{1,2,3}×{4,5,6}', '{4,10,18}');
C('{1,2}+{1,2,3}', 'Dimension ERROR');
C('{1,2,3}→List 1', '{1,2,3}');
C('Sum List 1', '6');
C('Mean(List 1)', '2');
C('Median({3,1,2,10})', '2.5');
C('Max(List 1)', '3');
C('List 1[2]', '2');
C('Dim List 1', '3');
C('Seq(X²,X,1,5,1)', '{1,4,9,16,25}');
C('Seq(1÷X,X,1,3,1)', '{1,[1/2],[1/3]}');
C('Cuml {1,2,3}', '{1,3,6}');
C('√{4,9}', '{2,3}');
C('{5,3,9}→List 2', '{5,3,9}');
C('SortA(List 2)', 'Done');
C('List 2', '{3,5,9}');
C('List 5', 'Dimension ERROR');

// --- матрицы ---
C('[[1,2][3,4]]→Mat A', '[[1,2][3,4]]');
C('Det Mat A', '−2');
C('Mat A⁻¹', '[[−2,1][[3/2],−[1/2]]]');
C('Mat A×Mat A', '[[7,10][15,22]]');
C('Mat A²', '[[7,10][15,22]]');
C('Trn Mat A', '[[1,3][2,4]]');
C('2Mat A', '[[2,4][6,8]]');
C('Identity 2', '[[1,0][0,1]]');
C('Rref [[1,2,5][3,4,6]]', '[[1,0,−4][0,1,[9/2]]]');

// --- численные методы ---
C('d/dx(X²,3)', '6');
C('d/dx(X^3,2)', '12');
C('∫(X²,0,1)', '[1/3]');
C('∫(2X,0,3)', '9');
C('Σ(X²,X,1,10)', '385');
C('Σ(1÷K,K,1,4)', '[25/12]');
C('Solve(X²−2,1)', '1.414213562');
C('Solve(2X+1=7,0)', '3');
const CS = core.CANT_SOLVE;
C('Solve(X²+1,3)', CS);
C('Solve(X²+1,0,~100000,100000)', CS);
S.angle = 'Rad';
C('∫(sin X,0,π)', '2');
C('d/dx(sin X,0)', '1');
C('FMin(X²−2X,~5,5)', '{1,−1}');
C('SolveN(X²−5X+6)', '{2,3}');
S.angle = 'Deg';

// --- вывод чисел ---
const F = (v, want, o) => t.eq(rs([...core.fmtNum(v, o)]), want, 'fmt ' + v);
F(0, '0');
F(1e10, '1ᴇ+10');
F(9999999999, '9999999999');
F(0.01, '0.01');
F(0.009, '9ᴇ−03');
F(-0.001234, '−1.234ᴇ−03');
F(123456789012, '1.23456789ᴇ+11');
F(1 / 3, '0.3333333333');
F(100 / 3, '33.33333333');
F(0.001, '0.001', { disp: 'Norm', dispN: 2 });
F(2 / 3, '0.67', { disp: 'Fix', dispN: 2 });
F(1234.5678, '1.23ᴇ+03', { disp: 'Sci', dispN: 3 });
F(-0.0000001, '0.00', { disp: 'Fix', dispN: 2 });

// --- быстрый счёт (графики) ---
{
  const f = compileTokens(tok('X²−2X+1'));
  t.eq(f(3), 4, 'compile X²−2X+1 при X=3');
  const g = compileTokens(tok('1÷X'));
  t.eq(Number.isNaN(g(0)), true, '1÷X при X=0 не определено');
  const h = compileTokens(tok('X^(1÷3)'));
  t.near(h(-8), -2, 'X^(1÷3) при X=−8');
  const r = core.scanRoots(compileTokens(tok('X²−2')), -6.3, 6.3);
  t.eq(r.length, 2, 'корней у X²−2');
  t.near(r[1], Math.SQRT2, 'корень √2', 1e-13);
  const r2 = core.scanRoots(compileTokens(tok('(X−1)²')), -6.3, 6.3);
  t.eq(r2.join(), '1', 'касание оси: (X−1)²');
  S.angle = 'Rad';
  const r3 = core.scanRoots(compileTokens(tok('tan X')), -6.3, 6.3);
  t.eq(r3.length, 5, 'корни tan X без асимптот');
  const mx = core.scanExtrema(compileTokens(tok('−X²+2X+3')), -6.3, 6.3, 1);
  t.eq(mx.join(), '1', 'максимум −X²+2X+3');
  const mn = core.scanExtrema(compileTokens(tok('X^3−3X')), -6.3, 6.3, -1);
  t.eq(mn.join(), '1', 'минимум X³−3X');
  const mn2 = core.scanExtrema(compileTokens(tok('X²−X÷3')), -6.3, 6.3, -1);
  t.near(mn2[0], 1 / 6, 'минимум X²−X/3', 1e-10);
  t.eq(core.scanRoots(compileTokens(tok('X²+1')), -1e5, 1e5).length, 0, 'X²+1 на широком отрезке: корней нет');
  t.eq(core.scanRoots(compileTokens(tok('(X−1)²')), -1e3, 1e3, 8000).join(), '1', 'касание находится и на широком отрезке');
  // полюс не должен считаться экстремумом
  const rf = compileTokens(tok('(X−1)(X+2)÷(X−3)'));
  t.eq(core.scanExtrema(rf, -6.3, 6.3, 1).map((x) => x.toFixed(6)).join(), '-0.162278', 'максимум дробно-рациональной функции');
  t.eq(core.scanExtrema(compileTokens(tok('1÷X')), -6.3, 6.3, 1).length, 0, 'у 1/X нет максимумов');
  t.eq(core.scanExtrema(compileTokens(tok('Abs X−1')), -6.3, 6.3, -1).join(), '0', 'минимум |X|−1 в изломе');
  S.angle = 'Deg';
  t.eq(core.scanRoots(compileTokens(tok('sin X')), -540, 540).join(), '-540,-360,-180,0,180,360,540', 'корни sin X в градусах');
  t.eq(core.scanExtrema(compileTokens(tok('3sin (X+30)−1')), 0, 360, 1).join(), '60', 'максимум 3sin(X+30)−1');
  t.near(core.normCdf(1.96), 0.9750021048517795, 'Φ(1.96)', 1e-13);
  t.near(core.normInv(0.975), 1.959963984540054, 'Φ⁻¹(0.975)', 1e-12);
}
C('NormCD(~1,1)', '0.6826894921');
C('BinomialPD(2,5,0.5)', '0.3125');
C('BinomialCD(2,5,0.5)', '0.5');
C('InvNormCD(0.975)', '1.959963985');

// --- комплексные числа ---
{
  const SQ = '²';
  S.angle = 'Rad'; S.cplx = 'Real'; S.io = 'Math';
  // явная арифметика с i работает и в режиме Real
  C('i' + SQ, '−1');
  C('i', 'i');
  C('2i', '2i');
  C('−i', '−i');
  C('3i' + SQ, '−3');
  C('(1+2i)(3−i)', '5+5i');
  C('(1+2i)+(3−2i)', '4');
  C('(1+2i)÷(3−4i)', '−[1/5]+[2/5]i');
  C('1÷2i', '−[1/2]i');
  C('(1+2i)÷3', '[1/3]+[2/3]i');
  C('(1+2i)÷3', '0.3333333333+0.6666666667i', 'dec');
  C('1.5+2i', '1.5+2i');
  C('(1+i)^2', '2i');
  C('(1+i)^10', '32i');
  C('i^~1', '−i');
  C('(1+i)⁻¹', '[1/2]−[1/2]i');
  C('1÷(0i)', 'Ma ERROR');
  C('Abs (3+4i)', '5');
  C('Abs (1+i)', '√(2)');
  C('Arg (1+i)', '[1/4]π');
  C('Arg i', '[1/2]π');
  C('Arg ~1', 'π');
  C('Arg 5', '0');
  C('Arg (3+4i)', '0.927295218');
  C('Conjg (1+2i)', '1−2i');
  C('Conjg 5', '5');
  C('ReP (3+4i)', '3');
  C('ImP (3+4i)', '4');
  C('ImP 5', '0');
  C('√(3+4i)', '2+i');
  C('√(2i)', '1+i');
  C('√i', '[√(2)/2]+[√(2)/2]i');
  C('√(~3−4i)', '1−2i');
  C('e^(πi)', '−1');
  C('e^(πi÷3)', '[1/2]+[√(3)/2]i');
  C('e^(1+i)', '1.468693940+2.287355287i'.replace('1.468693940', '1.46869394'));
  C('ln i', '[1/2]πi');
  C('(1+i)(1−i)', '2');
  C('2^i', '0.7692389014+0.6389612763i');
  C('i^i', '0.2078795764');
  C('i^0.5', '[√(2)/2]+[√(2)/2]i');
  C('Σ(i^K,K,1,4)', '0');
  C('Σ(Ki,K,1,3)', '6i');
  C('Seq(i^K,K,1,3,1)', '{i,−1,−i}');
  C('Int (2.7+3.2i)', '2+3i');
  C('10^i', '−0.6682015102+0.743980337i');
  C('log i', '0.6821881769i');
  C('(1+(√2)i)' + SQ, '−1+2√(2)i');
  C('(1+√2i)' + SQ, '3+4i');           // √2i = √(2i): сокращённое умножение старше знака корня
  // режим Real: вещественный расчёт с комплексным ответом — ошибка, как раньше
  C('√~4', 'Non-Real ERROR');
  C('ln ~1', 'Non-Real ERROR');
  C('(~4)^0.5', 'Ma ERROR');
  C('(~8)^(1÷3)', '−2');
  // чего с комплексными нельзя
  C('sin i', 'Non-Real ERROR');
  C('i>1', 'Non-Real ERROR');
  C('i!', 'Non-Real ERROR');
  C('5nCri', 'Non-Real ERROR');
  C('Solve(X+i,0)', 'Syntax ERROR');
  C('GCD(4,2i)', 'Non-Real ERROR');
  // переменные и Ans
  C('1+2i→A', '1+2i');
  C('A×A', '−3+4i');
  C('Ans+1', '−2+4i');
  C('2A', '2+4i');
  C('0→A', '0');
  // списки и матрицы
  C('{1,i}+{i,1}', '{1+i,1+i}');
  C('{1,i}×2', '{2,2i}');
  C('{1,i}×i', '{i,−1}');
  C('Abs {3+4i,~2}', '{5,2}');
  C('Dim {1,i}', '2');
  C('Sum {1,i}', 'Complex Number In List');
  C('{i,2}→List 3', 'Complex Number In List');
  C('Max({1,i})', 'Complex Number In List');
  C('[[1,i][0,1]]×[[1,0][i,1]]', '[[0,i][i,1]]');
  C('2i×[[1,2][3,4]]', '[[2i,4i][6i,8i]]');
  C('[[1,i][0,1]]+[[1,1][1,1]]', '[[2,1+i][1,2]]');
  C('Det [[1,i][0,1]]', 'Complex Number In Matrix');
  C('[[1,i][0,1]]→Mat B', 'Complex Number In Matrix');
  // полярная запись
  S.angle = 'Deg';
  C('2∠60', '1+√(3)i');
  C('1∠90', 'i');
  C('2∠~45', '√(2)−√(2)i');
  C('3∠0', '3');
  C('2∠30×(1∠60)', '2i');
  C('Arg (1+i)', '45');
  C('Arg (~1−i)', '−135');
  C('i∠30', 'Non-Real ERROR');
  S.angle = 'Rad';
  C('1∠(π÷2)', 'i');
  // режим a+bi
  S.cplx = 'a+bi';
  C('√~4', '2i');
  C('√~2', '√(2)i');
  C('√(~1÷4)', '[1/2]i');
  C('ln ~1', 'πi');
  C('log ~100', '2+1.364376354i');
  C('(~4)^(1÷2)', '2i');
  C('(~1)^0.5', 'i');
  C('(~8)^(1÷3)', '1+1.732050808i');
  C('³√~8', '−2');
  C('2ˣ√~9', '3i');
  C('√4', '2');
  C('2+3', '5');
  C('(√~4)' + SQ, '−4');
  C('2^0.5', '1.414213562');
  C('3ˣ√~8', '1+1.732050808i');              // инструкция, 2-35
  C('√~4', '2i');
  C('ln (2i)', '0.6931471806+1.570796327i');  // 2-34
  // вид r∠θ
  S.cplx = 'r∠θ'; S.angle = 'Deg';
  C('1+i', '√(2)∠45');
  C('√~4', '2∠90');
  C('2+3', '5');
  C('3−4i', '5∠−53.13010235');
  C([...tok('1+i'), core.CX_RECT], '1+i');
  S.cplx = 'a+bi';
  C([...tok('1+i'), core.CX_POLAR], '√(2)∠45');
  C([...tok('~2'), core.CX_POLAR], '2∠180');
  C([...tok('1+i'), core.CX_POLAR, '→', 'B'], '√(2)∠45');
  C('B', '1+i');
  C('0→B', '0');
  S.angle = 'Rad';
  C([...tok('i'), core.CX_POLAR], '1∠[1/2]π');
  // строчный ввод
  S.io = 'Line';
  C('(1+2i)÷(3−4i)', '−1⌟5+2⌟5i');
  C('√~3', '1.732050808i');
  S.io = 'Math';
  // графики и таблицы комплексных чисел не знают
  let err = '';
  try { compileTokens(tok('X+i')); } catch (e) { err = e.type; }
  t.eq(err, 'Syntax ERROR', 'i в формуле графика');
  S.cplx = 'Real';
  C('√~4', 'Non-Real ERROR');
  mem.ans = null;
  t.eq(core.cxText(evalTokens(tok('(1+2i)÷3')), 12), '0.333+0.667i', 'комплексное число в ячейке таблицы');
}

// случайные числа: повторяются от того же зерна, а сами распределены ровно — и подряд, и «первое число каждого нажатия»
{
  const ran = (seed, n) => { core.rndSeed(seed, n); return [1, 2, 3].map(() => evalTokens(tok('Ran# ')).v).join(); };
  t.eq(ran(12345, 7), ran(12345, 7), 'Ran# от того же зерна те же');
  t.eq(ran(12345, 7) !== ran(12345, 8) && ran(12345, 7) !== ran(12346, 7), true, 'Ran# другого нажатия и другого запуска другие');
  const even = (next, what) => {
    const N = 40000, bins = new Array(20).fill(0);
    let sum = 0, prev = 0, cor = 0;
    for (let i = 0; i < N; i++) { const v = next(i); if (!(v >= 0 && v < 1)) t.eq(v, '0…1', what); bins[Math.floor(v * 20)]++; sum += v; cor += (v - 0.5) * (prev - 0.5); prev = v; }
    const chi = bins.reduce((s, b) => s + (b - N / 20) ** 2 / (N / 20), 0);
    t.eq(Math.abs(sum / N - 0.5) < 0.008 && chi < 50 && Math.abs(cor / N * 12) < 0.03, true, what + ` (среднее ${sum / N}, χ² ${chi})`);
  };
  core.rndSeed(2026, 0);
  even(() => core.rnd(), 'Ran#: ровно подряд');
  even((i) => { core.rndSeed(2026, i); return core.rnd(); }, 'Ran#: ровно по нажатиям');
}

// ---------- сверка с инструкцией (версия 8) ----------
{
  const D = core.G.DMS, dec = (v) => (x) => { try { return Math.abs(evalTokens(typeof x === 'string' ? tok(x) : x).v - v) < 1e-9; } catch (e) { return e.type; } };
  Object.assign(S, { io: 'Math', angle: 'Rad', cplx: 'Real', disp: 'Norm', dispN: 1, frac: 'd/c' });
  C('∫(2X²+3X+4,1,5)', '[404/3]');                        // 2-30
  C('∫(X,0,π)', '4.934802201');
  C('∫(sin X,0,π)', '2');
  C('√3÷11+√2÷10', '[11√(2)+10√(3)/110]');   // 2-5
  C('78π×2', '156π'); C('123456π×9', '3490636.164'); C('π÷1000', '3.141592654ᴇ−03'); // 2-6
  C('SolveN(X²+1)', 'No Solution');                       // 2-27
  C('sin (1ᴇ20)', 'Ma ERROR');                            // α-14
  S.angle = 'Deg';
  C('sin (9ᴇ9)', 'Ma ERROR'); C('sin (3600030)', '[1/2]');
  t.eq(dec(3)([...'2', D, ...'20', D, ...'30', D, '+', '0', D, ...'39', D, ...'30', D]), true, '2°20′30″+0°39′30″');
  t.eq(dec(2.5)(['2', D, ...'30', D]), true, '2°30′');
  t.eq(core.dmsRow(2.255).join(''), '2°15\'18"', '2.255 ▶DMS');
  t.eq(core.dmsRow(-0.5).join(''), '−0°30\'0"', '−0.5 ▶DMS');
  S.disp = 'Fix'; S.dispN = 3; mem.ans = core.RI(200); mem.ans = evalTokens(tok('200÷7'));
  t.eq(evalTokens(['Rnd']).v, 28.571, 'Rnd при Fix 3');   // 2-2
  S.disp = 'Norm'; S.dispN = 1;
  mem.lists[0] = [1, 4, 9].map(core.RI); mem.lists[1] = [5, 6, 7].map(core.RI);
  C('ΔList 1', '{3,5}'); C('List→Mat(1,2)', '[[1,5][4,6][9,7]]');
  C(['4', '→', 'Dim ', 'List ', '3'], 'Done'); t.eq(mem.lists[2].length, 4, '4→Dim List 3');
  C(['Int ', '[', '[', '1', '.', '5', ']', ']'], '[[1]]');  // 2-57
  // место ошибки: 14÷0×2.3 — сразу после нуля
  try { parsePos('14÷0×2.3'); } catch (e) { t.eq(e.pos + ':' + !!e.after, '3:true', 'место ошибки деления на ноль'); }
  function parsePos(s) { evalTokens(tok(s)); }
}

// диапазон калькулятора: от 1ᴇ100 по модулю — Ma ERROR, меньше 1ᴇ−99 — ноль
{
  const E = (s) => { try { return evalTokens(tok(s)).v; } catch (e) { return e.type; } };
  const near = (s, w) => { const v = E(s); t.eq(typeof v === 'number' && Math.abs(v / w - 1) < 1e-14, true, `диапазон ${s}: ${v}`); };
  for (const s of ['1ᴇ99×10', '~1ᴇ99×10', '10^100', '~10^100', '1ᴇ99×1ᴇ99', '9ᴇ99+9ᴇ99', '~9ᴇ99−9ᴇ99', '1ᴇ99÷0.1', '1ᴇ50²', 'e^231', '70!', '1ᴇ99×10÷10', '(1ᴇ~99)⁻¹×10']) t.eq(E(s), 'Ma ERROR', 'диапазон ' + s);
  for (const s of ['1ᴇ~99÷10', '~1ᴇ~99÷10', '10^(~100)', '1ᴇ~50²', '9.99ᴇ~99÷10']) t.eq(Math.abs(E(s)), 0, 'диапазон ' + s);
  near('9.999999999ᴇ99', 9.999999999e99); near('~9.999999999ᴇ99', -9.999999999e99); near('9.999999999ᴇ98×10', 9.999999999e99);
  near('1ᴇ~99', 1e-99); near('~1ᴇ~99', -1e-99); near('1÷1ᴇ99', 1e-99); near('10^(~99)', 1e-99); near('1ᴇ98×10', 1e99); near('69!', 1.711224524281413e98);
}

process.exit(t.done('Ядро') ? 1 : 0);
