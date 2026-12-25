// Проверки по страницам инструкции (см. manual.js). t(страница, что, нажатия, …чего ждём)
const st = (expr) => `(() => { const { S, mem, UI } = window.__calc; return ${expr}; })()`;
const TO = (n, k) => Array(n).fill(k || 'DOWN').join(' ');
module.exports = (t, ans) => {
  // ---------- Setup (1-32…1-34) ----------
  t('1-33', 'Setup: заводские Grid Line, Axes Scale, Label On', 'MENU 5 SHIFT MENU ' + TO(9), 'Grid | :Line', 'Axes | :Scale', 'Label | :On');
  t('2-12', 'Fix: цифра и EXE, Setup остаётся открытым', `MENU 1 SHIFT MENU ${TO(2, 'UP')} F1 2 EXE`, 'Display | :Fix2');
  t('1-32', 'из Setup выходит EXIT, а EXE — нет', 'MENU 1 SHIFT MENU EXE', 'Input/Output');
  t('1-33', 'Func Type: вторая страница, Y≥ на F3', `MENU 1 SHIFT MENU ${TO(3)} F6 F3`, 'Func Type | :Y≥');
  // ---------- Financial (гл. 7) ----------
  t('7-1', 'Financial: подписи начального экрана', 'MENU LN', 'COMPND', st('UI.appId === "fin"'));
  t('7-13', 'Cost/Sel/Margin', 'MENU LN F6', 'F1:Cost/Sel/Margin');
  t('7-14', 'Days: начальные даты и вид строки', 'MENU LN F6 F2', '01M01D1997Y(WED)', '365');
  t('7-14', 'Days: окно ввода даты', 'MENU LN F6 F2 8', 'Input a Date', '...Month', 'M[1~12]: 8');
  t('7-15', 'Days, год 360 дней: конец февраля — 30-е число', 'MENU LN SHIFT MENU DOWN F2 EXIT F6 F2 2 EXE 2 8 EXE 2 0 2 1 EXE 3 EXE 3 1 EXE 2 0 2 1 EXE F1', 'PRD | = | 30 |');
  t('7-17', 'Depreciation: SYD и таблица', 'MENU LN F6 F3 5 EXE 2 5 EXE 1 2 0 0 0 EXE 0 EXE 1 EXE 1 2 EXE F3 F6', '1 | 4000 | 8000 | 2 | 3200 | 4800 | 3 | 2400 | 2400 | 4 | 1600 | 800');
  t('7-17', 'Depreciation: FP — подменю', 'MENU LN F6 F3 5 EXE 2 5 EXE 1 2 0 0 0 EXE F2 F1', 'FP | = | 3000');
  t('7-19', 'Bond: даты с 1902 по 2097 год', 'MENU LN F6 F4 1 EXE 1 EXE 1 9 0 1 EXE 1 EXE 1 EXE 2 0 0 0 EXE F1', 'ERROR');
  t('7-8', 'Cash Flow: ▶LIST, пустой список — No Data', 'MENU LN F3 F1', '▶LIST', 'No Data');
  // ---------- Memory и System (гл. 11, 12) ----------
  t('11-1', 'Memory: начальный экран', 'MENU TAN', 'Memory Manager', 'F1:Main Memory', '!ALPHA MEM');
  t('11-3', 'Memory: имена и порядок', 'MENU TAN F1', 'Main Mem |', 'ALPHA MEM', 'FINANCE', 'LISTFILE');
  t('11-10', 'Memory: вопрос перед удалением', 'MENU TAN F1 F6', 'Delete All The');
  t('12-4', 'Reset: ALL — на второй странице, F2', 'MENU FRAC F5 F6 F2', 'Reset OK?', 'Initialize All');
  t('12-5', 'Reset MAIN сбрасывает и Setup', `MENU 1 SHIFT MENU ${TO(6)} F1 EXIT MENU FRAC F5 F2 F1`, 'Reset!', 'Main Memory', st('S.angle === "Rad"'));
  // ---------- ввод (гл. 1) ----------
  const R = 'MENU 1 ', top = 'UI.apps.run', H = (e) => st(`(() => { const r = ${top}, h = r.hist, e = h[h.length - 1]; return ${e}; })()`);
  const V = (v) => H(`e.kind === "num" && Math.abs(e.val.v - (${v})) < 1e-9`);
  t('1-22', 'дробь забирает число слева', R + '6 FRAC 4 MUL 5 EXE', V('3 / 10'));
  t('1-22', 'смешанная дробь забирает целую часть', R + '3 SHIFT FRAC 1 RIGHT 4 EXE', V('3.25'));
  t('1-20', 'дробь после знака ×', R + '2 MUL 2 FRAC 5 EXE', V('0.8'));
  t('1-25', 'дробь забирает скобку со степенью', R + 'LPAR 1 ADD 2 RPAR SQR FRAC 2 EXE', V('4.5'));
  t('1-16', '1+∫(x+1) от 0 до 1 = 5/2', R + '1 ADD OPTN F4 F4 XTT ADD 1 RIGHT 0 RIGHT 1 EXE', H('e.val.ex && JSON.stringify(e.val.ex.t) === "[[5,2,1]]"'));
  t('1-10', 'курсор на месте ошибки', R + '1 4 DIV 0 MUL 2 DOT 3 EXE EXIT LEFT 1 EXE', V('3.22'));
  t('1-21', '▲ останавливается на ответах', R + '1 ADD 2 EXE MUL 2 EXE UP UP UP UP LEFT DEL 3 EXE', st(`${top}.hist.map((e) => e.val.v).join() === "4,8"`));
  t('1-20', 'список-ответ в истории', R + 'SHIFT MUL 1 COMMA 2 SHIFT DIV MUL 2 FRAC 3 EXE', H('e.kind === "list"'), 'JUMP');
  t('1-20', 'матрица-ответ в истории', R + 'SHIFT ADD SHIFT ADD 1 COMMA 2 SHIFT SUB SHIFT ADD 3 COMMA 4 SHIFT SUB SHIFT SUB MUL 2 EXE', H('e.kind === "mat" && e.val[1][1].v === 8'));
  t('1-19', 'UNDO отменяет последнюю клавишу', R + '1 ADD 2 ALPHA DEL 5 EXE', V('6'));
  t('1-19', 'UNDO отменяет движение курсора', R + '1 2 LEFT ALPHA DEL 3 EXE', V('123'));
  t('1-17', 'INS: корень берёт скобку справа', R + '1 ADD LPAR 2 ADD 7 RPAR ADD 4 ' + TO(7, 'LEFT') + ' SHIFT DEL SHIFT SQR EXE', V('8'));
  t('1-9', 'INS в Line: замена', 'MENU 1 SHIFT MENU F2 EXIT 4 DOT 1 2 MUL 6 DOT 4 EXE LEFT LEFT LEFT LEFT SHIFT DEL 7 DOT 1 EXE', V('29.252'));
  t('1-10', 'Line: правка вызванной строки — новое вычисление', 'MENU 1 SHIFT MENU F2 EXIT 1 ADD 2 EXE AC UP DEL 5 EXE', st(`${top}.hist.map((e) => e.val.v).join() === "3,6"`));
  t('2-11', 'Line: запись в память не меняет Ans', 'MENU 1 SHIFT MENU F2 EXIT 7 EXE 5 STO ALPHA LOG EXE SHIFT NEG EXE', V('7'));
  t('1-9', 'Math: ◀ после ответа не возвращает выражение', R + '1 ADD 2 EXE LEFT 5 EXE', V('5'));
  t('2-5', '√3/11+√2/10 — общий знаменатель 110', R + 'SHIFT SQR 3 RIGHT FRAC 1 1 RIGHT ADD SHIFT SQR 2 RIGHT FRAC 1 0 EXE', st(`JSON.stringify(${top}.entryRow(${top}.hist[0])).includes('"1","1","0"')`));
  t('2-6', '123456π×9 — десятичный ответ', R + '1 2 3 4 5 6 SHIFT EXP MUL 9 EXE', st(`${top}.entryRow(${top}.hist[0]).join("") === "3490636.164"`));
  t('1-12', 'CATALOG открывается на последней команде', R + 'SHIFT 4 ' + TO(3) + ' EXE SHIFT 4 EXE', st(`${top}.ed.root.length === 2 && ${top}.ed.root[0] === ${top}.ed.root[1]`));
  // ---------- OPTN и VARS ----------
  t('2-2', 'Rnd на F4', R + 'SHIFT MENU ' + TO(2, 'UP') + ' F1 3 EXE EXIT 2 0 0 DIV 7 SHIFT SD EXE OPTN F6 F4 F4 EXE MUL 1 4 EXE', V('399.994'));
  t('2-15', '2°20′30″+0°39′30″', R + '2 OPTN F6 F5 F4 2 0 F4 3 0 F4 ADD 0 F4 3 9 F4 3 0 F4 EXE', V('3'));
  t('2-15', '▶DMS', R + '2 DOT 2 5 5 OPTN F6 F5 F6 F3 EXE', H('e.form === "dms"'));
  t('2-20', 'Pol( на второй странице ANGLE', R + 'OPTN F6 F5 F6 F1 3 COMMA 4 RPAR EXE', H('e.kind === "list" && e.val[0].v === 5'));
  t('2-24', 'Int÷ на третьей странице CALC', R + '1 7 OPTN F4 F6 F6 F1 5 EXE', V('3'));
  t('6-29', 'NormPD со списком', R + 'OPTN F5 F3 F1 F1 SHIFT MUL 1 COMMA 2 COMMA 3 SHIFT DIV COMMA 1 DOT 5 COMMA 2 RPAR EXE', H('e.kind === "list" && Math.abs(e.val[1].v - 0.2659615) < 1e-6'));
  t('6-30', 'StdDev на F4', R + 'OPTN F5 F4 SHIFT MUL 1 COMMA 2 COMMA 3 SHIFT DIV RPAR EXE', V('1'));
  t('6-28', 't( на второй странице PROB', R + 'OPTN F6 F3 F6 F4', st(top + '.ed.root[0] === "t("'));
  t('8-54', 'VARS: подпись pitch', R + 'VARS F1 F3', 'pitch');
  // ---------- матрицы и комплексные ----------
  t('2-41', 'Mat x — то же, что Mat X', R + 'SHIFT ADD SHIFT ADD 4 SHIFT SUB SHIFT SUB STO SHIFT 2 XTT EXE', st('mem.mats.X && mem.mats.X[0][0].v === 4'));
  t('2-42', 'новый размер матрицы стирает содержимое', R + 'SHIFT ADD SHIFT ADD 4 SHIFT SUB SHIFT SUB STO SHIFT 2 ALPHA XTT EXE F3 F3 2 EXE 2 EXE EXE EXIT EXIT', st('mem.mats.A.length === 2 && mem.mats.A[0][0].v === 0'));
  t('2-50', '{2,3}→Dim Mat C', R + 'SHIFT MUL 2 COMMA 3 SHIFT DIV STO OPTN F2 F6 F2 SHIFT 2 ALPHA LN EXE', st('mem.mats.C && mem.mats.C.length === 2 && mem.mats.C[0].length === 3'));
  // ---------- Graph (гл. 5) ----------
  const g = 'UI.apps.graph', FN = (...a) => a.map((q) => q + ' EXE').join(' ');
  t('5-15', 'Y1(A=−1): значение буквы A', 'MENU 5 ALPHA XTT XTT SQR SUB 1 EXE VARS F4 F1 1 LPAR ALPHA XTT SHIFT DOT NEG 1 RPAR EXE F6 SHIFT F1 DOWN 1 EXE', 'X=1', 'Y=−2');
  t('5-14', 'VARS на пустой строке списка: Y1(2X)', 'MENU 5 XTT SQR EXE VARS F4 F1 1 LPAR 2 XTT RPAR EXE F6 SHIFT F1 DOWN 1 EXE', 'Y=4');
  t('5-6', 'V-MEM: номер цифрой и EXE', 'MENU 5 SHIFT F3 F3 F4 F1 1 EXE F1 F4 F2 1 EXE', 'Xmin | : | −10');
  t('5-5', 'V-Window: EXE без ввода закрывает окно', 'MENU 5 SHIFT F3 EXE', st('UI.modals.length === 0'));
  t('5-6', 'V-Window: Tθ ptch = 0 — ошибка', 'MENU 5 SHIFT F3 UP 0 EXE', 'ERROR');
  t('α-4', 'DRAW без выбранных функций', 'MENU 5 F6', 'No item is');
  t('α-4', 'TABLE без выбранных функций', 'MENU 7 F6', 'No item is');
  t('5-2', 'SHIFT F6 возвращает на график', 'MENU 5 XTT EXE F6 SHIFT F6 SHIFT F6', st(g + '.mode === "graph"'));
  t('5-17', 'TYPE → CONVERT → Y<', 'MENU 5 XTT EXE UP F3 F5 F3', st('mem.fn[0].type === "Y<"'));
  t('5-17', 'TOOL: только STYLE, без COLOR', 'MENU 5 XTT EXE UP F4', 'STYLE', '!COLOR', '!TOOL');
  t('5-16', 'FORMAT: цвет линии цифрой', 'MENU 5 XTT EXE UP SHIFT 5 2 3', 'OK:[EXIT]', st('mem.fn[0].color === "Red"'));
  t('5-16', 'FORMAT: AC отменяет', 'MENU 5 XTT EXE UP SHIFT 5 1 3 AC', st('mem.fn[0].style === "Normal" && UI.modals.length === 0'), 'SELECT');
  t('α-4', 'MODIFY без переменной', 'MENU 5 XTT EXE F5', 'Requires one');
  t('α-4', 'MODIFY: неравенство', 'MENU 5 F3 F6 F1 ALPHA XTT XTT EXE F5', 'Invalid');
  t('5-8', 'Zoom SQUARE подгоняет X под Y', 'MENU 5 SHIFT F3 NEG 4 EXE 4 EXE EXIT XTT EXE F6 SHIFT F2 F6 F2 SHIFT F3', 'max | : | 6.3', 'Ymin | : | −3.1');
  t('5-52', 'Trace: повторное нажатие выключает', 'MENU 5 XTT EXE F6 SHIFT F1 SHIFT F1', '!X=0', st(g + '.g.st === "view"'));
  t('5-52', 'Trace: X,θ,T открывает ввод X', 'MENU 5 XTT SQR EXE F6 SHIFT F1 XTT 3 EXE', 'Y=9', '[EXE]:Show coordinates');
  t('5-53', 'ALPHA DEL убирает последнюю точку', 'MENU 5 XTT EXE F6 SHIFT F1 EXE RIGHT EXE ALPHA DEL', st(g + '.g.sketch.length === 1'));
  t('5-57', '∫dx — подменю', 'MENU 5 XTT SQR SUB 2 EXE F6 SHIFT F5 F6 F3 F1 NEG 1 EXE EXE 1 EXE EXE', '∫dx=−3.333333333');
  t('5-55', 'ROOT при Derivative On показывает производную', 'MENU 5 XTT SQR SUB 1 EXE SHIFT MENU DOWN DOWN DOWN DOWN F1 EXIT F6 SHIFT F5 F1', 'dY/dX=−2');
  t('5-19', 'Label On подписывает начало координат', 'MENU 5 XTT EXE F6', '| O');
  // ---------- Table ----------
  t('5-34', 'Table: SHIFT F3 — V-Window', 'MENU 7 SHIFT F3', 'View Window');
  t('5-33', 'график из таблицы: SHIFT F6 возвращает', 'MENU 7 XTT EXE F6 F5 SHIFT F6', st('UI.modals.length === 0'));
  t('5-31', 'в ячейке шесть знаков', 'MENU 7 1 2 3 4 5 6 XTT EXE F6', '| 123456');
  // ---------- Statistics (гл. 3 и 6) ----------
  const L1 = 'MENU 2 1 EXE 1 EXE 2 EXE 2 EXE 3 EXE ', L12 = 'MENU 2 1 EXE 2 EXE 3 EXE 4 EXE RIGHT 2 EXE 4 EXE 5 EXE 9 EXE ';
  const SA = 'UI.apps.stat';
  t('6-21', 'CALC на графике: первым 2-VAR', L12 + 'F1 F1 F1 F1', '2-Variable', 'DRAW');
  t('6-16', 'CALC на графике: X → ax+b', L12 + 'F1 F1 F1 F2 F1', 'LinearReg(ax+b)');
  t('6-18', 'CALC на графике: Log на второй странице', L12 + 'F1 F1 F1 F6 F2', 'LogReg');
  t('6-11', 'показаны все моды', L1 + `F2 F1 ${TO(9)}`, 'Mod | =1 | Mod | =2');
  t('6-26', 'COPY на F6: выбор строки Y', L12 + 'F2 F3 F1 F1 F6 DOWN DOWN EXE', st('mem.fn[2].row.length > 0 && !mem.fn[0].row.length'), 'LinearReg');
  t('6-11', 'DRAW из 1-VAR возвращает на диаграмму', L1 + 'F1 F6 DOWN F6 F2 EXIT F1 F1 F6', st(`UI.modals.length === 0 && ${SA}.scr === "graph"`));
  t('6-9', 'окно Histogram Setting', L1 + 'F1 F6 DOWN F6 F1 EXIT F1', 'Histogram Setting', 'Draw:[EXE]');
  t('6-9', 'гистограмма строится первым EXE', L1 + 'F1 F6 DOWN F6 F1 EXIT F1 EXE', st(`UI.modals.length === 0 && ${SA}.gr.gs[0].bins.length > 0`));
  t('α-13', 'пустой список — No Data', 'MENU 2 F2 F1', 'No Data');
  t('6-2', 'отрицательная частота — Out of Domain', 'MENU 2 1 EXE 2 EXE RIGHT 1 EXE NEG 1 EXE F2 F6 DOWN F2 2 EXE EXIT F1', 'Out of Domain');
  t('α-13', 'частоты все нулевые — Not Enough Elements', 'MENU 2 1 EXE 2 EXE RIGHT 0 EXE 0 EXE F2 F6 DOWN F2 2 EXE EXIT F1', 'Not Enough Elements');
  t('3-3', 'список целиком на имени списка', 'MENU 2 UP UP SHIFT MUL 6 COMMA 7 COMMA 8 SHIFT DIV EXE', st('mem.lists[0].map((x) => x.v).join() === "6,7,8"'));
  t('3-3', 'List 1+List 2 на имени списка', L12 + 'RIGHT UP UP OPTN F1 F1 1 ADD F1 2 EXE', st('mem.lists[2] && mem.lists[2].map((x) => x.v).join() === "3,6,8,13"'));
  t('3-7', 'сортировка: Select Base List', L12 + 'F6 F1 F1 2 EXE', 'Select Base List');
  t('3-7', 'сортировка: один список дважды — ошибка', L12 + 'F6 F1 F1 2 EXE 1 EXE 1 EXE', 'ERROR');
  t('6-10', 'Bar вместе с другим типом — Condition ERROR', L12 + 'F1 F6 F2 DOWN F6 F3 EXIT F4 DOWN F1 F6', 'Condition ERROR');
  t('6-19', 'DRAW синусоиды включает Rad', 'MENU 2 1 EXE 2 EXE 3 EXE 4 EXE 5 EXE 6 EXE RIGHT 1 EXE 3 EXE 1 EXE NEG 1 EXE 1 EXE 3 EXE SHIFT MENU DOWN DOWN F1 EXIT F1 F1 F1 F6 F5 F6', st(`S.angle === "Rad" && ${SA}.gr.regs.length === 1`));
  t('6-3', 'Graph Type: Broken на F5 второй страницы', 'MENU 2 F1 F6 DOWN F6 F5', 'Graph Type | : | Broken');
  t('6-3', 'Mark Type ■', `MENU 2 F1 F6 ${TO(5)} F3`, '■');
  t('6-47', 'интервал: Lower и Upper', 'MENU 2 F4 F1 F3 DOWN 5 EXE 1 0 EXE EXE', 'Lower', 'Upper');
  t('6-35', '1-Prop ZTest: p0 = 0', 'MENU 2 F3 F1 F3', 'p0 | : | 0 |');
  t('6-50', 'DIST: подпись HYPRGEO', 'MENU 2 F5 F6', 'HYPRGEO');
  // ---------- Equation (гл. 4) ----------
  const eqn = 'UI.apps.eqn', EQ = 'SHIFT DOT';
  t('4-5', 'Solver: переменные в порядке записи', 'MENU XTT F3 ALPHA SD SHIFT DOT ALPHA 2 ALPHA DIV SUB ALPHA FRAC EXE', st('UI.apps.eqn.vars.join() === "H,V,T,G"'));
  t('4-4', 'Solver: два знака «=» — ошибка', `MENU XTT F3 XTT ${EQ} 1 ${EQ} 2 EXE`, 'Syntax ERROR');
  t('α-2', 'Solver: решения нет — Can’t Solve', 'MENU XTT F3 XTT SQR ADD 1 EXE F6', "Can't Solve!");
  t('4-3', 'кратный корень — одна строка с ×2', 'MENU XTT F2 F1 1 EXE NEG 4 EXE 4 EXE F1', '×2', st(`${eqn}.res.vals.length === 1`));
  t('4-4', 'сначала вещественный корень', 'MENU XTT SHIFT MENU DOWN DOWN DOWN F2 EXIT F2 F2 1 EXE 2 EXE 3 EXE 2 EXE F1', st(`${eqn}.res.vals[0].v === -1 && !${eqn}.res.vals[0].im`));
  t('4-2', 'видны 4 столбца коэффициентов', 'MENU XTT F1 F2', 'a | b | c | d');
  t('4-3', 'ответ: столбик десятичных и точное значение внизу', 'MENU XTT F2 F1 1 EXE 0 EXE NEG 2 EXE F1', '1.414213562 | X2 | −1.414213562', '√(2)');
  // ---------- Recursion (5-43…5-48) ----------
  const rec = 'UI.apps.recur';
  t('5-44', 'aₙ₊₂: F4, F3 — aₙ₊₁, F2 — aₙ', 'MENU 8 F3 F3 F4 F3 ADD F2 EXE F5 F2 EXIT F6', st(`${rec}.tb && ${rec}.tb.res.seq[0].every(Number.isFinite)`));
  t('5-45', 'при вводе F2 — сразу aₙ', 'MENU 8 F3 F2 2 F2 ADD 1 EXE', st(`${rec}.fs()[0].row.length === 4`));
  t('5-44', 'экран Select Type', 'MENU 8 F3', 'Select Type');
  t('α-4', 'пустая таблица — No item is selected', 'MENU 8 F6', 'No item is');
  t('5-45', 'SHIFT F6: таблица ⇔ график', 'MENU 8 F3 F2 2 F2 ADD 1 EXE F6 F5 SHIFT F6', st('UI.modals.length === 0 && UI.apps.recur.mode === "table"'));
  t('5-47', 'WEB-GPH: Press [EXE]', 'MENU 8 F3 F2 F2 ADD 1 EXE F6 F4', 'Press [EXE]');
  // ---------- Dyna Graph (5-38…5-43) ----------
  t('5-39', 'кнопка BUILT-IN', 'MENU 6', 'BUILT-IN');
  t('5-40', 'SPEED: F1–F4', 'MENU 6 F5 EXE F4 F3 F1 EXIT', st('UI.apps.dyna.d.speed === 0 && UI.apps.dyna.mode === "var"'));
  t('5-40', 'Stop&Go: «+» — следующий кадр', 'MENU 6 F5 EXE F4 F3 F1 EXIT F6 ADD', st('UI.apps.dyna.run && UI.apps.dyna.run.i === 1'));
  t('—', 'BUILT-IN: видны только целые строки', 'MENU 6 F5', 'Real | ' + 'Y= | '.repeat(6) + 'SELECT');
  // ---------- Conic Graphs (5-49…5-60) ----------
  t('5-49', 'экран Select Equation: три строки', 'MENU 9', 'Select Equation | X=A(Y-K)^2+H | X=AY^2+BY+C | Y=A(X-H)^2+K | ', 'RECT');
  t('5-60', 'G-SOLVE: LENGTH на F5', 'MENU 9 EXE 1 EXE 2 EXE 3 EXE F6 SHIFT F5 F5', 'L=1');
  t('5-60', 'у эллипса четыре вершины', 'MENU 9 DOWN DOWN DOWN DOWN DOWN DOWN EXE 3 EXE 2 EXE 0 EXE 0 EXE F6 SHIFT F5 F2 RIGHT RIGHT RIGHT', 'X=0', 'Y=2');
  t('5-49', 'SHIFT 5: цвет графика', 'MENU 9 SHIFT 5 3 EXE 1 EXE 0 EXE 0 EXE', st('!!UI.apps.conic.color && UI.apps.conic.color !== "Blue"'));
};
