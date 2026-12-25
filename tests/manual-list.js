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
};
