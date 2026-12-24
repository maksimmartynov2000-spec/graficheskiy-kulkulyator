// ══════ 94-splash.js — загрузочная заставка ══════
//
// Заставка есть в разметке (page.html) и видна сразу, ещё до скрипта. Держится не меньше 10 секунд от начала загрузки
// и до тех пор, пока не загрузилось всё: шрифты, значки, первый экран калькулятора. Потом плавно исчезает.
// Сцена — короткое решение «как в тетради» (строки друг под другом, «=» в одну колонку) и маленький экран калькулятора
// с графиком. Стрелки «рисует рука»; янтарный и синий цвет показывают, откуда что взялось.
// При каждом запуске — одна из шести сцен, случайная, но не та же, что в прошлый раз. Для проверок: ?scene=1…6.

const SPLASH_MS = 10000;
// Сцены расписаны в секундах для 6-секундной заставки; при 10 секундах всё идёт медленнее в том же порядке.
const SPLASH_TS = SPLASH_MS / 6000;

// Строка — знаки через пробел; приписка «/c1» — янтарный, «/c2» — синий. «²» — степень. Строка с «#» в начале — таблица:
// значения после «|» стоят в клетках одной ширины. «=» и «|» всех строк — в одну колонку.
// arrows: [откуда, куда, изгиб, цвет, начало (с), длительность (с)]. Точка — знак [строка, номер, сторона: t b l r]
// или точка графика ['g', x, y].
// steps: [строка, с какого знака, по какой, время (с)]. graph: окно и что на нём появляется.
//   fn — кривая y = f(x); poly — ломаная; pt — точка (label — подпись, dx/dy — сдвиг подписи).
const SPLASH_SCENES = [
  { name: 'points', // y = x² по точкам из таблицы
    rows: ['y = x ²', '#x | −2 −1/c2 0 1 2/c1', '#y | 4 1/c2 0 1 4/c1'],
    steps: [[0, 0, 2, 0], [1, 0, 6, 0.5], [2, 0, 6, 1.0]],
    arrows: [],
    graph: { x: [-3, 3.4], y: [-1, 5], items: [
      { t: 'pt', x: 2, y: 4, cls: 'c1', at: 2.2, src: [[1, 6], [2, 6]], label: '(2, 4)', dx: -12, dy: 8, anchor: 'end' },
      { t: 'pt', x: -1, y: 1, cls: 'c2', at: 3.0, src: [[1, 3], [2, 3]], label: '(−1, 1)', dx: -10, dy: -8, anchor: 'end' },
      { t: 'fn', f: (x) => x * x, at: 3.8, dur: 1.0 }] } },
  { name: 'lines', // две прямые и точка пересечения
    rows: ['2/c1 x/c1 +/c1 1/c1 = −/c2 x/c2 +/c2 4/c2', '3 x = 3', 'x = 1'],
    steps: [[0, 0, 8, 0], [1, 0, 3, 2.6], [2, 0, 2, 3.3]],
    arrows: [],
    graph: { x: [-2, 4], y: [-1, 6], items: [
      { t: 'fn', f: (x) => 2 * x + 1, cls: 'c1', at: 0.9, dur: 0.8, src: [[0, 0, 3]] },
      { t: 'fn', f: (x) => 4 - x, cls: 'c2', at: 1.8, dur: 0.8, src: [[0, 5, 8]] },
      { t: 'pt', x: 1, y: 3, at: 3.8, src: [[2, 2]], label: '(1, 3)', dx: 12, dy: -10 }] } },
  { name: 'roots', // корни квадратного уравнения на оси
    rows: ['x ² − x − 6 = 0', '(/c2 x/c2 +/c2 2/c2 )/c2 (/c1 x/c1 −/c1 3/c1 )/c1 = 0', 'x = −2/c2 , 3/c1'],
    steps: [[0, 0, 7, 0], [1, 0, 12, 1.7], [2, 0, 2, 2.7], [2, 3, 4, 3.2]],
    arrows: [],
    graph: { x: [-4, 5], y: [-7, 3], items: [
      { t: 'fn', f: (x) => x * x - x - 6, at: 0.6, dur: 1.0 },
      { t: 'pt', x: -2, y: 0, cls: 'c2', at: 3.0, src: [[1, 0, 4], [2, 2]], label: '−2', dx: -8, dy: -12, anchor: 'end' },
      { t: 'pt', x: 3, y: 0, cls: 'c1', at: 3.5, src: [[1, 5, 9], [2, 4]], label: '3', dx: 9, dy: -12 }] } },
  { name: 'vertex', // вершина параболы: две короткие стрелки между строками
    rows: ['y = ( x − 2/c1 ) ² − 1/c2', 'vertex ( 2/c1 , −1/c2 )'],
    steps: [[0, 0, 7, 0], [1, 0, 2, 1.5], [1, 3, 3, 2.3], [1, 4, 5, 3.1]],
    arrows: [[[0, 4, 'b'], [1, 2, 't'], 18, 'c1', 1.5, 0.8], [[0, 7, 'b'], [1, 4, 't'], 18, 'c2', 2.3, 0.8]],
    graph: { x: [-1, 5], y: [-2, 4], items: [
      { t: 'fn', f: (x) => (x - 2) * (x - 2) - 1, at: 0.7, dur: 1.0 },
      { t: 'poly', pts: [[2, 0], [2, -1]], cls: 'c1', at: 3.3, dur: 0.4 }, { t: 'poly', pts: [[0, -1], [2, -1]], cls: 'c2', at: 3.6, dur: 0.4 },
      { t: 'pt', x: 2, y: -1, at: 4.0, src: [[1, 1, 5]], label: '(2, −1)', dx: 12, dy: 20 }] } },
  { name: 'slope', // y = 2x + 1: наклон и пересечение с осью y
    rows: ['y = 2/c1 x + 1/c2', 'gradient = 2/c1', 'y-intercept = 1/c2'],
    steps: [[0, 0, 4, 0], [1, 0, 2, 0.7], [2, 0, 2, 1.4]],
    arrows: [],
    graph: { x: [-2, 3], y: [-2, 5], items: [
      { t: 'pt', x: 0, y: 1, cls: 'c2', at: 2.2, src: [[0, 4], [2, 2]] },
      { t: 'poly', pts: [[0, 1], [1, 1], [1, 3]], cls: 'c1', at: 3.0, dur: 0.7, src: [[0, 2], [1, 2]] },
      { t: 'fn', f: (x) => 2 * x + 1, at: 3.9, dur: 0.9 }] } },
  { name: 'meet', // парабола и прямая
    rows: ['x ² = x + 2', 'x ² − x − 2 = 0', 'x = −1/c1 , 2/c2'],
    steps: [[0, 0, 4, 0], [1, 0, 6, 1.6], [2, 0, 2, 2.4], [2, 3, 4, 2.9]],
    arrows: [],
    graph: { x: [-3, 3.6], y: [-1, 5], items: [
      { t: 'fn', f: (x) => x * x, at: 0.5, dur: 0.8 }, { t: 'fn', f: (x) => x + 2, at: 1.0, dur: 0.6 },
      { t: 'pt', x: -1, y: 1, cls: 'c1', at: 3.4, src: [[2, 2]], label: '(−1, 1)', dx: -12, dy: -10, anchor: 'end' },
      { t: 'pt', x: 2, y: 4, cls: 'c2', at: 4.0, src: [[2, 4]], label: '(2, 4)', dx: -12, dy: -4, anchor: 'end' }] } }
];

function splashPick() {
  const forced = +(new URLSearchParams(location.search).get('scene') || 0);
  if (forced >= 1 && forced <= SPLASH_SCENES.length) return forced - 1;
  const last = store.get('splash', -1);
  let i = Math.floor(Math.random() * (SPLASH_SCENES.length - 1));
  if (i >= last && last >= 0) i++;
  store.set('splash', i);
  return i;
}

// Раскладка по настоящим ширинам знаков и анимация по шагам. При «уменьшении движения» — сразу последний кадр.
function splashRun() {
  const svg = document.getElementById('spEx');
  if (!svg || svg.childNodes.length) return;
  const sc = SPLASH_SCENES[splashPick()];
  svg.dataset.scene = sc.name;
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const mk = (parent, tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
  const f1 = (v) => v.toFixed(1);

  // ---------- экран калькулятора с осями ----------
  const SX = 20, SY = 184, SW = 300, SH = 214;                // рамка
  const GX = 31, GY = 195, GW = 278, GH = 192;                // белый экран
  const gs = sc.graph;
  const X = (x) => GX + (x - gs.x[0]) / (gs.x[1] - gs.x[0]) * GW;
  const Y = (y) => GY + (gs.y[1] - y) / (gs.y[1] - gs.y[0]) * GH;
  mk(svg, 'rect', { class: 'sp-bezel', x: SX, y: SY, width: SW, height: SH, rx: 14 });
  mk(svg, 'rect', { class: 'sp-lcd', x: GX, y: GY, width: GW, height: GH, rx: 3 });
  const clip = mk(svg, 'clipPath', { id: 'spClip' });
  mk(clip, 'rect', { x: GX, y: GY, width: GW, height: GH });
  const plot = mk(svg, 'g', { 'clip-path': 'url(#spClip)' });
  let ax = `M${GX} ${f1(Y(0))}H${GX + GW}M${f1(X(0))} ${GY}V${GY + GH}`;
  for (let x = Math.ceil(gs.x[0]); x <= gs.x[1]; x++) if (x) ax += `M${f1(X(x))} ${f1(Y(0) - 3)}v6`;
  for (let y = Math.ceil(gs.y[0]); y <= gs.y[1]; y++) if (y) ax += `M${f1(X(0) - 3)} ${f1(Y(y))}h6`;
  mk(plot, 'path', { class: 'sp-axes', d: ax });

  // ---------- строки решения ----------
  const tg = mk(svg, 'g', {});
  const kind = (t) => (/^[xy]$/.test(t) ? 'v' : /^[+−=|]$/.test(t) ? 'op' : t === ',' ? 'cm' : t === '²' ? 'sq' : /^[()]$/.test(t) ? 'par' : '');
  const gap = (a, b) => {
    if (b.k === 'sq') return 1;
    if (a.unary) return 2;                                      // минус перед числом или x стоит вплотную
    if (a.t.length > 2 || b.t.length > 2) return 9;            // слово (vertex) отделяется пробелом
    if (a.k === 'cm') return 12;
    if (b.k === 'cm') return 1;
    if (a.k === 'op' || b.k === 'op') return 10;
    if (a.k === 'par' || b.k === 'par') return 2;
    return 2;
  };
  const YS = [44, 100, 156];
  const rows = sc.rows.map((src, ri) => {
    const table = src[0] === '#';
    const toks = (table ? src.slice(1) : src).split(' ').map((s) => { const [t, c] = s.split('/'); return { t, k: kind(t), c: c || '' }; });
    toks.forEach((o) => { o.el = mk(tg, 'text', { class: (o.k + ' ' + o.c).trim() }); o.el.textContent = o.k === 'sq' ? '2' : o.t; o.w = o.el.getComputedTextLength(); });
    toks.forEach((o, i) => { if (o.t === '−' && (!i || /^[=(|,]$/.test(toks[i - 1].t))) o.unary = true; });
    const an = toks.findIndex((o) => o.t === '=' || o.t === '|');
    return { toks, table, an, y: YS[ri] };
  });
  const CELL = 52;
  // ширины до колонки «=» и после неё
  const width = (toks, i, j, r) => {
    let w = 0;
    for (let k = i; k < j; k++) w += (k > i ? gap(toks[k - 1], toks[k]) : 0) + toks[k].w;
    return w;
  };
  const eq = rows.find((r) => r.an >= 0);
  const eqW = eq ? eq.toks[eq.an].w : 20;
  let left = 0, right = 0;
  for (const r of rows) {
    if (r.an < 0) { right = Math.max(right, 10 + width(r.toks, 0, r.toks.length)); continue; }
    left = Math.max(left, width(r.toks, 0, r.an));
    right = Math.max(right, r.table ? 12 + (r.toks.length - r.an - 1) * CELL : 10 + width(r.toks, r.an + 1, r.toks.length));
  }
  const total = left + 10 + eqW + right;
  const col = 170 - total / 2 + left + 10;                    // левый край колонки «=»
  for (const r of rows) {
    const put = (o, x) => {
      o.x = x; o.cx = x + o.w / 2;
      o.el.setAttribute('x', f1(x));
      o.el.setAttribute('y', r.y - (o.k === 'op' ? 2 : o.k === 'sq' ? 15 : 0));
    };
    if (r.an < 0) {
      let x = col + eqW + 10;
      r.toks.forEach((o, i) => { if (i) x += gap(r.toks[i - 1], o); put(o, x); x += o.w; });
      continue;
    }
    let x = col - 10 - width(r.toks, 0, r.an);
    for (let i = 0; i < r.an; i++) { if (i) x += gap(r.toks[i - 1], r.toks[i]); put(r.toks[i], x); x += r.toks[i].w; }
    put(r.toks[r.an], col + (eqW - r.toks[r.an].w) / 2);
    x = col + eqW + 10;
    for (let i = r.an + 1; i < r.toks.length; i++) {
      const o = r.toks[i];
      if (r.table) put(o, col + eqW + 12 + (i - r.an - 1) * CELL + (CELL - o.w) / 2);
      else { if (i > r.an + 1) x += gap(r.toks[i - 1], o); put(o, x); x += o.w; }
    }
  }
  // слишком широкое решение ужимается (экран с графиком остаётся прежним)
  const k = total > 316 ? 316 / total : 1;
  if (k < 1) tg.setAttribute('transform', `translate(170 0) scale(${k.toFixed(3)}) translate(-170 0)`);
  const tx = (x) => 170 + (x - 170) * k, ty = (y) => y * k;

  // ---------- кривые и точки ----------
  const items = gs.items.map((it) => {
    const cls = it.cls ? ' ' + it.cls : '';
    if (it.t === 'fn') {
      // только та часть, что рядом с экраном: иначе почти вся длина линии уходит за край
      const ext = (gs.y[1] - gs.y[0]) * 0.25, pts = [];
      for (let i = 0; i <= 200; i++) {
        const x = gs.x[0] + (gs.x[1] - gs.x[0]) * i / 200, y = it.f(x);
        if (y >= gs.y[0] - ext && y <= gs.y[1] + ext) pts.push(`${f1(X(x))} ${f1(Y(y))}`);
      }
      return { it, el: mk(plot, 'path', { class: 'sp-curve' + cls, d: 'M' + pts.join('L') }) };
    }
    if (it.t === 'poly') return { it, el: mk(plot, 'path', { class: 'sp-curve thin' + cls, d: 'M' + it.pts.map(([x, y]) => `${f1(X(x))} ${f1(Y(y))}`).join('L') }) };
    const el = mk(plot, 'g', { class: 'sp-pt' + cls });
    mk(el, 'circle', { cx: f1(X(it.x)), cy: f1(Y(it.y)), r: 4.6 });
    if (it.label) {
      const t = mk(el, 'text', { x: f1(X(it.x) + (it.dx || 0)), y: f1(Y(it.y) + (it.dy || 0)), 'text-anchor': it.anchor || 'start' });
      t.textContent = it.label;
    }
    return { it, el };
  });

  // ---------- стрелки: плавная кривая и наконечник по касательной ----------
  const pt = (a) => {
    if (a[0] === 'g') return { x: X(a[1]), y: Y(a[2]), side: 'g' };
    const r = rows[a[0]], o = r.toks[a[1]];
    const top = o.k === 'sq' ? r.y - 32 : r.y - 30, bot = r.y + 9;
    const p = a[2] === 't' ? { x: o.cx, y: top } : a[2] === 'b' ? { x: o.cx, y: bot } : a[2] === 'l' ? { x: o.x - 4, y: r.y - 11 } : { x: o.x + o.w + 4, y: r.y - 11 };
    return { x: tx(p.x), y: ty(p.y), side: a[2] };
  };
  const dir = { t: [0, -1], b: [0, 1], l: [-1, 0], r: [1, 0], g: [0, -1] };
  const arrows = sc.arrows.map(([a, b, h, cls, at, dur]) => {
    const p = pt(a);
    let q = pt(b);
    const d1 = dir[p.side], d2 = dir[q.side];
    const c1 = { x: p.x + d1[0] * h, y: p.y + d1[1] * h };
    let c2 = { x: q.x + d2[0] * h, y: q.y + d2[1] * h };
    if (q.side === 'g') {                                       // к точке графика — не до самой точки, а чуть не доходя
      const ang0 = Math.atan2(q.y - c2.y, q.x - c2.x);
      q = { x: q.x - 9 * Math.cos(ang0), y: q.y - 9 * Math.sin(ang0) };
      c2 = { x: c2.x, y: Math.min(c2.y, q.y - 8) };
    }
    const line = mk(svg, 'path', { class: 'sp-arrow ' + cls, d: `M${f1(p.x)} ${f1(p.y)}C${f1(c1.x)} ${f1(c1.y)} ${f1(c2.x)} ${f1(c2.y)} ${f1(q.x)} ${f1(q.y)}` });
    const ang = Math.atan2(q.y - c2.y, q.x - c2.x), L = 10, sp = 0.5;
    const e = (s) => `${f1(q.x - L * Math.cos(ang + s))} ${f1(q.y - L * Math.sin(ang + s))}`;
    const head = mk(svg, 'path', { class: 'sp-arrow ' + cls, d: `M${e(-sp)}L${f1(q.x)} ${f1(q.y)}L${e(sp)}` });
    return { line, head, at, dur };
  });

  const title = document.getElementById('spTitle'), sub = document.getElementById('spSub');
  if (reduce || typeof svg.animate !== 'function') return;
  const T = (sec) => sec * SPLASH_TS * 1000;
  const fade = (els, at, dy) => els.forEach((el, n) => el.animate([{ opacity: 0, transform: `translateY(${dy === undefined ? 8 : dy}px)` }, { opacity: 1, transform: 'none' }],
    { duration: 600, delay: T(at + n * 0.07), easing: 'ease-out', fill: 'both' }));
  // линия «рисуется рукой»: промежуток длиннее линии (иначе в Safari штрих нулевой длины виден точкой),
  // и до своего начала линия полностью скрыта
  const draw = (el, at, dur, ease) => {
    const L = el.getTotalLength();
    el.style.strokeDasharray = L + ' ' + (L + 20);
    el.style.opacity = '0';
    el.animate([{ strokeDashoffset: L, opacity: 1 }, { strokeDashoffset: 0, opacity: 1 }], { duration: dur, delay: at, easing: ease || 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
  };
  for (const a of arrows) { draw(a.line, T(a.at), T(a.dur)); draw(a.head, T(a.at + a.dur), 300, 'ease-out'); }
  // связь цветом вместо длинных стрелок: когда на графике появляется точка или линия,
  // знаки решения, из которых она получилась, коротко увеличиваются
  for (const { it } of items) {
    for (const [ri, i, j] of it.src || []) {
      for (const o of rows[ri].toks.slice(i, (j === undefined ? i : j) + 1)) {
        o.el.animate([{ transform: 'none' }, { transform: 'scale(1.22)', offset: 0.35 }, { transform: 'none' }],
          { duration: 900, delay: T(it.at) - 150, easing: 'ease-in-out', composite: 'replace' });
      }
    }
  }
  for (const { it, el } of items) {
    if (it.t === 'pt') {
      el.style.transformOrigin = `${f1(X(it.x))}px ${f1(Y(it.y))}px`;
      el.animate([{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: T(it.at), easing: 'cubic-bezier(.3,1.5,.6,1)', fill: 'both' });
    } else draw(el, T(it.at), T(it.dur));
  }
  // каждый знак появляется в свой шаг; знак, который в шагах не назван, — вместе с ближайшим шагом слева в той же строке
  // (до своего шага ни один знак не виден)
  rows.forEach((r, ri) => {
    const own = sc.steps.filter((st) => st[0] === ri).sort((p, q) => p[1] - q[1]);
    r.toks.forEach((o, ti) => {
      const st = own.find((q) => ti >= q[1] && ti <= q[2]) || own.filter((q) => q[1] <= ti).pop() || own[0] || [ri, 0, 0, ri * 1.2];
      o.el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 600, delay: T(st[3] + (ti - st[1]) * 0.07), easing: 'ease-out', fill: 'both' });
    });
  });
  fade([title], 4.9); fade([sub], 5.2);
}

// Сразу после обновления заставки нет: класс upd ставит короткий скрипт в page.html, ещё до первого кадра
const UPDATED = document.documentElement.classList.contains('upd');

function splashStart() {
  if (UPDATED) return;
  try { splashRun(); } catch (e) { /* без сцены заставка всё равно работает */ }
}

let splashGone = false;
let splashFinish = () => {};
function splashHide() {
  const el = document.getElementById('splash');
  if (UPDATED) { splashGone = true; if (el) el.remove(); return; }
  const loaded = new Promise((r) => (document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true })));
  const fonts = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
  const icon = new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = 'icon-192.png'; });
  const minTime = new Promise((r) => setTimeout(r, Math.max(0, SPLASH_MS - performance.now())));
  splashFinish = (fast) => {
    if (splashGone) return;
    splashGone = true;
    if (el) {
      el.classList.add('loaded');
      const reduce = fast || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      setTimeout(() => { el.classList.add('done'); setTimeout(() => el.remove(), reduce ? 0 : 500); }, reduce ? 0 : 200);
    }
  };
  Promise.all([loaded, fonts, icon, minTime]).then(() => splashFinish(), () => splashFinish());
  // пропуск: после загрузки и не раньше 5-й секунды внизу появляется «Tap to start»; до этого касание ничего не делает
  const five = new Promise((r) => setTimeout(r, Math.max(0, 5000 - performance.now())));
  Promise.all([loaded, fonts, icon, five]).then(() => {
    if (splashGone || !el) return;
    el.classList.add('tap');
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); splashFinish(); }, { once: true });
  }, () => {});
  setTimeout(() => splashFinish(), 15000); // что бы ни случилось, заставка не останется навсегда
}
// для проверок: tests и tools/check.js убирают заставку сразу
window.__splash = { gone: () => splashGone, skip: () => splashFinish(true) };
