// ══════ 70-graph.js — режим Graph: список функций и экран графика ══════

const SETUP_GRAPH = ['io', 'drawType', 'graphFunc', 'deriv', 'angle', 'coord', 'grid', 'axes', 'label', 'disp'];

// ---------- экран View Window ----------
const VW_ROWS = [['Xmin', 'xmin'], [' max', 'xmax'], [' scale', 'xscl'], [' dot', 'dot'], ['Ymin', 'ymin'], [' max', 'ymax'], [' scale', 'yscl'], ['T' + 'θmin', 'tmin'], ['  max', 'tmax'], ['  ptch', 'tptch']];
const VW_MEM = [null, null, null, null, null, null];   // V-MEM: шесть сохранённых окон
function openVWindow(onClose) {
  const slot = (title, fn) => () => { menu.reset(); askNumber([title], 'V-Win[1~6]: ', 1, 6, (n) => fn(n - 1)); };
  const menu = new FMenu([
    mi('INITIAL', () => vwSet('INITIAL')),
    mi('TRIG', () => vwSet('TRIG')),
    mi('STANDRD', () => vwSet('STANDRD')),
    mi('V-MEM', [
      mi('STORE', slot('Store In', (n) => { VW_MEM[n] = { ...VW }; })),
      mi('RECALL', slot('Recall From', (n) => { if (!VW_MEM[n]) { errorBox('Memory ERROR'); return; } Object.assign(VW, VW_MEM[n]); }))
    ]),
    mi('SQUARE', [
      mi('Y-BASE', () => { const c = (VW.xmin + VW.xmax) / 2, h = yDot() * GA.w / 2; VW.xmin = r15(c - h); VW.xmax = r15(c + h); menu.reset(); }),
      mi('X-BASE', () => { const c = (VW.ymin + VW.ymax) / 2, h = xDot() * GA.h / 2; VW.ymin = r15(c - h); VW.ymax = r15(c + h); menu.reset(); })
    ])
  ]);
  pushModal({
    sel: 0, top: 0, field: null,
    get(key) { return key === 'dot' ? xDot() : VW[key]; },
    put(key, v) {
      if (key === 'dot') { if (!(v > 0)) fail('Ma ERROR'); VW.xmax = r15(VW.xmin + v * GA.w); }
      else if (key === 'tptch') { if (!v) fail('Range ERROR'); VW.tptch = v; }
      else VW[key] = v;
      if (key[0] === 't') VW.tptch = Math.abs(VW.tptch) * (VW.tmax < VW.tmin ? -1 : 1);      // max меньше min — шаг отрицательный
    },
    move(d) {
      this.sel = (this.sel + d + VW_ROWS.length) % VW_ROWS.length;
      if (this.sel < this.top) this.top = this.sel;
      if (this.sel > this.top + 5) this.top = this.sel - 5;
    },
    key(k) {
      if (this.field) {
        this.field.key(k, (x) => { this.put(VW_ROWS[this.sel][1], x.v); this.field = null; this.move(1); }, () => { this.field = null; });
        return;
      }
      const f = fIndex(k);
      if (f >= 0) { const it = menu.press(f); if (it && it.fn) it.fn(); return; }
      if (k.id === 'UP') this.move(-1);
      else if (k.id === 'DOWN') this.move(1);
      else if (k.id === 'EXIT' || k.id === 'EXE') { if (k.id === 'EXE' || !menu.back()) { popModal(); if (onClose) onClose(); } }
      else if (startsNumber(k)) { this.field = new NumField(); this.field.key(k); }
    },
    draw() {
      lcd.rect(0, 23, LW, LH - 23, '#fff');
      lcd.text(0, 24, 'View Window');
      for (let r = 0; r < 6; r++) {
        const i = this.top + r;
        if (i >= VW_ROWS.length) break;
        const [label, key] = VW_ROWS[i], y = 48 + r * 24;
        const on = i === this.sel, ink = { color: on && !this.field ? '#fff' : '#000' };
        if (on && !this.field) lcd.rect(0, y, LW - 20, 24, HILITE);
        lcd.text(0, y, label, ink);
        lcd.text(7 * 18, y, ':', ink);
        if (on && this.field) this.field.draw(8 * 18, y + 12, LW - 8 * 18 - 24);
        else {
          const s = fmtFit(this.get(key), 12);
          lcd.text(8 * 18, y, s, ink);
        }
      }
      if (this.top > 0) lcd.glyph('▲', LW - 9, 58, 12, '#000');
      if (this.top + 6 < VW_ROWS.length) lcd.glyph('▼', LW - 9, 184, 12, '#000');
      lcd.fmenu(menu.labels());
    }
  });
}

// Ввод одного-двух чисел в окне (Zoom Factor и т. п.)
function numDialog(title, fields, onDone) {
  pushModal({
    lock: true, sel: 0, vals: fields.map((f) => f[1]), field: null,
    key(k) {
      if (this.field) {
        this.field.key(k, (x) => { this.vals[this.sel] = x.v; this.field = null; if (this.sel + 1 < fields.length) this.sel++; }, () => { this.field = null; });
        return;
      }
      if (k.id === 'UP') this.sel = Math.max(0, this.sel - 1);
      else if (k.id === 'DOWN') this.sel = Math.min(fields.length - 1, this.sel + 1);
      else if (k.id === 'EXE') { if (this.sel + 1 < fields.length) this.sel++; else { popModal(); onDone(this.vals); } }
      else if (k.id === 'EXIT') { popModal(); onDone(this.vals); }
      else if (startsNumber(k)) { this.field = new NumField(); this.field.key(k); }
    },
    draw() {
      lcd.rect(0, 23, LW, LH - 23, '#fff');
      lcd.text(0, 24, title);
      fields.forEach((f, i) => {
        const y = 48 + i * 24;
        lcd.text(18, y, f[0]);
        lcd.text(8 * 18, y, ':');
        if (i === this.sel && this.field) this.field.draw(9 * 18, y + 12, LW - 9 * 18 - 4);
        else lcd.text(9 * 18, y, fmtFit(this.vals[i], 12), i === this.sel ? { inv: true } : undefined);
      });
    }
  });
}

const ZOOM_FACT = { x: 2, y: 2 };
let plotVer = 0;                       // меняется, когда графики надо пересчитать
const plotCache = new Map();

const graphApp = {
  list: null, mode: 'list', g: null,

  enter() {
    if (!this.list) {
      this.list = new FuncList({
        title: 'Graph Func',
        onExe: () => this.show(),
        menu: (l) => [
          mi('SELECT', () => l.select()),
          mi('DELETE', () => l.del()),
          mi('TYPE', [...FN_TYPES.slice(0, 4).map((t) => mi(t, () => { S.funcType = t; l.base.reset(); })),
            mi('CONVERT', ['Y=', ...FN_TYPES.slice(4)].map((t) => mi('▶' + t, () => { const q = l.fn(); if (fnDefined(q) && fnIsY(q)) { q.type = t; fnTouch(); } l.base.reset(); }))),
            ...FN_TYPES.slice(4).map((t) => mi(t, () => { S.funcType = t; l.base.reset(); }))]),
          mi('TOOL', [{ l: 'STYLE', get sub() { return l.styleMenu(); } }]),
          mi('MODIFY', () => this.modify()),
          mi('DRAW', () => this.show())
        ]
      });
    }
    this.mode = 'list';
  },
  setup() { return this.mode === 'list' ? ['io', 'funcType', ...SETUP_GRAPH.slice(1)] : SETUP_GRAPH; },
  onSetup() { plotVer++; },

  // ---------- переход к графику ----------
  show(any) {
    if (!vwOk()) fail('Range ERROR');
    const fns = [];
    mem.fn.forEach((fn, i) => { if (fn.sel && fnDefined(fn)) { fnGet(i); fns.push(i); } });
    if (!fns.length && !any) fail('No item is\nselected');
    const old = this.g;
    this.g = { fns, st: 'view', menu: null, sketch: old ? old.sketch : [], shade: null, orig: { ...VW }, prev: null, tr: null, res: null, pick: null, ptr: null, input: null, note: null };
    this.mode = 'graph';
    plotVer++;
  },

  key(k) {
    if (this.mode === 'list') {
      if (k.shift && k.id === 'F3' && !this.list.ed) { openVWindow(() => { plotVer++; }); return; }
      if (k.shift && k.id === 'F6' && !this.list.ed) { this.show(true); return; }      // G⇔T — обратно на график
      this.list.key(k);
      return;
    }
    this.gkey(k);
  },

  // ---------- клавиши на экране графика ----------
  gkey(k) {
    const s = this.g, f = fIndex(k);
    if (s.input) {
      s.input.field.key(k, (x) => { const then = s.input.then; s.input = null; then(x.v); }, () => { s.input = null; });
      return;
    }
    if (f >= 0 && (k.shift || !s.menu)) { this.fkey(f); return; }
    if (s.menu) {
      if (f >= 0) { const it = s.menu.press(f); if (it && it.fn) it.fn(); return; }
      if (k.id === 'EXIT') { if (!s.menu.back()) s.menu = null; return; }
    }
    if (this.stateKey(k)) return;
    if (k.shift && k.id === '5') { this.pickFn(s.fns, (i) => { this.toView(); fnFormat(i, () => { plotVer++; }); }); return; }
    if (k.alpha && k.id === 'DEL') { const n = s.sketch.map((q) => q.t).lastIndexOf('mark'); if (n >= 0) s.sketch.splice(n, 1); return; }
    switch (k.id) {
      case 'LEFT': this.pan(-24, 0); break;
      case 'RIGHT': this.pan(24, 0); break;
      case 'UP': this.pan(0, 24); break;
      case 'DOWN': this.pan(0, -24); break;
      case 'ADD': this.zoom(ZOOM_FACT.x, ZOOM_FACT.y); break;
      case 'SUB': this.zoom(1 / ZOOM_FACT.x, 1 / ZOOM_FACT.y); break;
      case 'EXIT': case 'AC':
        if (s.st !== 'view') this.toView(); else this.mode = 'list';
        break;
      default:
    }
  },
  toView() { const s = this.g; s.st = 'view'; s.res = null; s.pick = null; s.ptr = null; s.note = null; },
  fkey(f) {
    const s = this.g;
    switch (f) {
      case 0: if (s.st === 'trace') this.toView(); else this.startTrace('trace'); break;
      case 1: s.menu = new FMenu(this.zoomMenu()); break;
      case 2: openVWindow(() => { plotVer++; this.toView(); }); break;
      case 3: s.menu = new FMenu(this.sketchMenu()); break;
      case 4: s.menu = new FMenu(this.gsolvMenu()); break;
      case 5: this.mode = 'list'; break;
      default:
    }
  },

  // ---------- окно просмотра ----------
  keep() { this.g.prev = { ...VW }; },
  pan(dx, dy) { vwPan(dx, dy); plotVer++; },
  zoom(fx, fy, cx, cy) {
    this.keep();
    const s = this.g;
    if (cx === undefined) {
      const p = s.st === 'trace' && s.tr ? this.point(s.tr) : null;
      cx = p ? p.x : (VW.xmin + VW.xmax) / 2;
      cy = p && Number.isFinite(p.y) ? p.y : (VW.ymin + VW.ymax) / 2;
    }
    vwZoom(fx, fy, cx, cy);
    plotVer++;
  },
  zoomMenu() {
    const s = this.g, done = () => { s.menu = null; plotVer++; };
    return [
      mi('BOX', () => { s.menu = null; s.st = 'box1'; s.ptr = { px: 192, py: 120 }; }),
      mi('FACTOR', () => numDialog('Zoom Factor', [['Xfact', ZOOM_FACT.x], ['Yfact', ZOOM_FACT.y]], (v) => { if (v[0] > 0) ZOOM_FACT.x = v[0]; if (v[1] > 0) ZOOM_FACT.y = v[1]; })),
      mi('IN', () => { this.zoom(ZOOM_FACT.x, ZOOM_FACT.y); }),
      mi('OUT', () => { this.zoom(1 / ZOOM_FACT.x, 1 / ZOOM_FACT.y); }),
      mi('AUTO', () => {
        let lo = Infinity, hi = -Infinity;
        for (const i of s.fns) {
          if (!fnIsY(mem.fn[i])) continue;
          const fq = fnGet(i).f;
          for (let n = 0; n <= GA.w; n++) { const y = fq(VW.xmin + n * xDot()); if (Number.isFinite(y)) { if (y < lo) lo = y; if (y > hi) hi = y; } }
        }
        if (lo > hi) return;
        this.keep();
        if (lo === hi) { lo -= 1; hi += 1; }
        VW.ymin = r15(lo); VW.ymax = r15(hi);
        done();
      }),
      mi('ORIGINAL', () => { this.keep(); Object.assign(VW, s.orig); done(); }),
      mi('SQUARE', () => { this.keep(); const cx = (VW.xmin + VW.xmax) / 2, hw = yDot() * GA.w / 2; VW.xmin = r15(cx - hw); VW.xmax = r15(cx + hw); done(); }),
      mi('ROUND', () => {
        this.keep();
        const rd = (lo, hi, n) => { const d = Number(((hi - lo) / n).toPrecision(2)), c = Math.round((lo + hi) / 2 / d) * d; return [r15(c - d * n / 2), r15(c + d * n / 2)]; };
        [VW.xmin, VW.xmax] = rd(VW.xmin, VW.xmax, GA.w); [VW.ymin, VW.ymax] = rd(VW.ymin, VW.ymax, GA.h);
        done();
      }),
      mi('INTEGER', () => {
        this.keep();
        const cx = Math.round((VW.xmin + VW.xmax) / 2), cy = Math.round((VW.ymin + VW.ymax) / 2);
        Object.assign(VW, { xmin: cx - 189, xmax: cx + 189, xscl: 10, ymin: cy - 93, ymax: cy + 93, yscl: 10 });
        done();
      }),
      mi('PREVIOUS', () => { if (!s.prev) return; const cur = { ...VW }; Object.assign(VW, s.prev); s.prev = cur; done(); })
    ];
  },

  // ---------- точка на графике ----------
  // tr: {k — номер функции в списке построенных, x | y | t — параметр}
  point(tr) {
    const i = this.g.fns[tr.k], fn = mem.fn[i], c = fnGet(i);
    if (fn.type === 'r=') { const r = c.f(tr.t); return { x: r15(r * fCos(tr.t)), y: r15(r * fSin(tr.t)), t: tr.t, r }; }
    if (fn.type === 'Param') return { x: c.f(tr.t), y: c.g(tr.t), t: tr.t };
    if (fn.type === 'X=') return { x: c.f(tr.y), y: tr.y };
    return { x: tr.x, y: c.f(tr.x) };
  },
  newTr(k) {
    const fn = mem.fn[this.g.fns[k]];
    const old = this.g.tr;
    if (fn.type === 'r=' || fn.type === 'Param') return { k, t: VW.tmin };
    if (fn.type === 'X=') return { k, y: r15(VW.ymin + Math.round(GA.h / 2) * yDot()) };
    return { k, x: old && old.x !== undefined ? old.x : r15(VW.xmin + Math.round(GA.w / 2) * xDot()) };
  },
  startTrace(st) {
    const s = this.g;
    if (!s.fns.length) return;
    s.menu = null; s.res = null; s.note = null;
    s.tr = this.newTr(s.tr && s.tr.k < s.fns.length ? s.tr.k : 0);
    s.st = st;
    this.follow();
  },
  // Держать точку в поле зрения и записать её в переменные X и Y
  follow() {
    const s = this.g, p = this.point(s.tr);
    if (Number.isFinite(p.x)) {
      const px = X2P(p.x);
      if (px < 0 || px > LW) { const hw = (VW.xmax - VW.xmin) / 2; VW.xmin = r15(p.x - hw); VW.xmax = r15(p.x + hw); plotVer++; }
      setVar('X', R(p.x));
    }
    if (Number.isFinite(p.y)) setVar('Y', R(p.y));   // по вертикали окно не двигаем: точка может уйти за край, координаты видны
  },
  moveTr(d) {
    const s = this.g, tr = s.tr;
    if (tr.t !== undefined) tr.t = Math.max(Math.min(VW.tmin, VW.tmax), Math.min(Math.max(VW.tmin, VW.tmax), r15(tr.t + d * VW.tptch)));
    else if (tr.y !== undefined) { const dot = yDot(); tr.y = r15(VW.ymin + (Math.round((tr.y - VW.ymin) / dot) + d) * dot); }
    else {
      // шаг по точкам экрана: считаем от Xmin, чтобы не копилась погрешность (X=1, а не 0.999…)
      const dot = xDot(), n = (tr.x - VW.xmin) / dot;
      tr.x = Math.abs(n - Math.round(n)) < 1e-6 ? r15(VW.xmin + (Math.round(n) + d) * dot) : r15(tr.x + d * dot);
      if (Math.abs(tr.x) < dot * 1e-6) tr.x = 0;
      const px = X2P(tr.x);
      if (px < 0 || px > LW) { this.pan(d * 24, 0); }
    }
    this.follow();
  },
  askNumber(prompt, k, then) {
    const s = this.g;
    s.input = { prompt, field: new NumField(), then };
    if (k) s.input.field.key(k);
  },

  // Клавиши, зависящие от состояния. true — обработано
  stateKey(k) {
    const s = this.g;
    const arrowsTrace = () => {
      if (k.id === 'LEFT') { this.moveTr(-1); return true; }
      if (k.id === 'RIGHT') { this.moveTr(1); return true; }
      const xtt = k.id === 'XTT' && !k.shift && !k.alpha;
      if ((startsNumber(k) || xtt) && s.tr.x !== undefined) {
        this.askNumber('X:', xtt ? null : k, (v) => { s.tr.x = v; this.follow(); });
        return true;
      }
      return false;
    };
    switch (s.st) {
      case 'trace':
        if (arrowsTrace()) return true;
        if (k.id === 'UP' || k.id === 'DOWN') {
          const n = s.fns.length;
          s.tr = this.newTr((s.tr.k + (k.id === 'UP' ? n - 1 : 1)) % n);
          this.follow();
          return true;
        }
        if (k.id === 'EXE') {           // отметить точку: координаты остаются на графике
          const p = this.point(s.tr);
          if (Number.isFinite(p.x) && Number.isFinite(p.y)) s.sketch.push({ t: 'mark', x: p.x, y: p.y });
          return true;
        }
        return false;
      case 'modify': {
        const m = s.mod, onStep = m.i === m.vars.length;
        const cur = () => (onStep ? m.step : (mem.vars[m.vars[m.i]] || RI(0)).v);
        const put = (v) => { if (onStep) { if (v > 0) m.step = v; } else { setVar(m.vars[m.i], R(r15(v), null, true)); plotVer++; } };
        if (k.id === 'UP') m.i = (m.i + m.vars.length) % (m.vars.length + 1);
        else if (k.id === 'DOWN') m.i = (m.i + 1) % (m.vars.length + 1);
        else if (k.id === 'LEFT') put(onStep ? m.step / 10 : cur() - m.step);
        else if (k.id === 'RIGHT') put(onStep ? m.step * 10 : cur() + m.step);
        else if (startsNumber(k)) this.askNumber((onStep ? 'Step' : m.vars[m.i]) + '=', k, put);
        else if (k.id === 'EXIT' || k.id === 'AC') this.mode = 'list';
        else return false;
        return true;
      }
      case 'pick': {
        const p = s.pick;
        if (k.id === 'UP') p.i = (p.i + p.c.length - 1) % p.c.length;
        else if (k.id === 'DOWN') p.i = (p.i + 1) % p.c.length;
        else if (k.id === 'EXE') { s.pick = null; s.st = 'view'; p.then(p.c[p.i]); }
        else return false;
        return true;
      }
      case 'result': {
        const r = s.res;
        if (k.id === 'LEFT' || k.id === 'RIGHT') {
          if (r.pts.length > 1) { r.i = Math.max(0, Math.min(r.pts.length - 1, r.i + (k.id === 'RIGHT' ? 1 : -1))); this.seeResult(); }
          return true;
        }
        if (k.id === 'EXE' && r.label !== '∫dx') { const p = r.pts[r.i]; s.sketch.push({ t: 'mark', x: p.x, y: p.y }); return true; }
        return false;
      }
      case 'tangent': case 'normal':
        if (arrowsTrace()) { s.note = null; return true; }
        if (k.id === 'EXE') { this.addLine(s.st); return true; }
        return false;
      case 'intLo': case 'intHi':
        if (arrowsTrace()) return true;
        if (k.id === 'EXE') {
          if (s.st === 'intLo') { s.intLo = s.tr.x; s.st = 'intHi'; }
          else this.integral(s.intLo, s.tr.x);
          return true;
        }
        return false;
      case 'box1': case 'box2': case 'vline': case 'hline': case 'plot': case 'line1': case 'line2': case 'circ1': case 'circ2': {
        const d = { LEFT: [-1, 0], RIGHT: [1, 0], UP: [0, -1], DOWN: [0, 1] }[k.id];
        if (d) {
          const now = UI.clock;
          s.streak = now - (s.lastMove || 0) < 200 ? (s.streak || 0) + 1 : 0;
          s.lastMove = now;
          const step = s.streak > 14 ? 6 : s.streak > 5 ? 3 : 1;
          s.ptr.px = Math.max(0, Math.min(LW, s.ptr.px + d[0] * step));
          s.ptr.py = Math.max(GA.top + 1, Math.min(GA.bottom, s.ptr.py + d[1] * step));
          return true;
        }
        if (k.id === 'EXE') {
          const x = P2X(s.ptr.px), y = P2Y(s.ptr.py);
          if (s.st === 'box1') { s.box = { x, y }; s.st = 'box2'; }
          else if (s.st === 'box2') {
            if (x !== s.box.x && y !== s.box.y) {
              this.keep();
              Object.assign(VW, { xmin: r15(Math.min(x, s.box.x)), xmax: r15(Math.max(x, s.box.x)), ymin: r15(Math.min(y, s.box.y)), ymax: r15(Math.max(y, s.box.y)) });
              plotVer++;
            }
            this.toView();
          } else if (s.st === 'plot') {
            const at = s.sketch.findIndex((q) => q.t === 'pt' && Math.abs(X2P(q.x) - s.ptr.px) < 2 && Math.abs(Y2P(q.y) - s.ptr.py) < 2);
            if (at >= 0 && (s.plot === 'PlotOff' || s.plot === 'PlotChg')) s.sketch.splice(at, 1);
            else if (at < 0 && s.plot !== 'PlotOff') s.sketch.push({ t: 'pt', x: r15(x), y: r15(y) });
          }
          else if (s.st === 'line1' || s.st === 'circ1') { s.box = { x, y }; s.st = s.st === 'line1' ? 'line2' : 'circ2'; }
          else if (s.st === 'line2') { s.sketch.push({ t: 'seg', x1: r15(s.box.x), y1: r15(s.box.y), x2: r15(x), y2: r15(y) }); this.toView(); }
          else if (s.st === 'circ2') { s.sketch.push({ t: 'circ', x: r15(s.box.x), y: r15(s.box.y), r: Math.hypot(x - s.box.x, y - s.box.y) }); this.toView(); }
          else { s.sketch.push(s.st === 'vline' ? { t: 'v', x: r15(x) } : { t: 'h', y: r15(y) }); this.toView(); }
          return true;
        }
        return false;
      }
      default: return false;
    }
  },

  // ---------- MODIFY: менять коэффициенты и смотреть, как меняется график ----------
  modify() {
    this.show();
    const s = this.g, names = new Set();
    const walk = (n) => {
      if (!n || typeof n !== 'object') return;
      if (n.k === 'var' && !['X', 'Y', 'T', 'θ'].includes(n.n)) names.add(n.n);
      for (const key in n) { const v = n[key]; if (Array.isArray(v)) v.forEach((q) => (Array.isArray(q) ? q.forEach(walk) : walk(q))); else if (v && typeof v === 'object' && key !== 'v') walk(v); }
    };
    for (const i of s.fns) { const fn = mem.fn[i]; walk(parse(rowTokens(fn.row))); if (fn.type === 'Param') walk(parse(rowTokens(fn.row2))); }
    const bad = !names.size ? 'Requires one\nvariable\nexpression.' : names.size > 5 ? 'Too Many\nVariables' : s.fns.some((i) => fnRel(mem.fn[i].type) !== '=') ? 'Invalid\ngraph type' : '';
    if (bad) { this.mode = 'list'; fail(bad); }
    s.st = 'modify';
    s.mod = { vars: [...names].sort(), i: 0, step: 1 };
  },

  // ---------- G-Solv ----------
  pickFn(cands, then) {
    const s = this.g;
    if (!cands.length) return;
    if (cands.length === 1) { then(cands[0]); return; }
    s.menu = null; s.st = 'pick'; s.pick = { c: cands, i: 0, then };
  },
  yFns() { return this.g.fns.filter((i) => fnIsY(mem.fn[i])); },
  result(label, i, pts, j) {
    const s = this.g;
    if (!pts.length) { errorBox('Not Found'); return; }
    s.menu = null; s.st = 'result';
    s.res = { label, k: s.fns.indexOf(i), pts, i: 0, j };
    this.seeResult();
  },
  seeResult() {
    const r = this.g.res, p = r.pts[r.i];
    setVar('X', R(p.x));
    if (Number.isFinite(p.y)) setVar('Y', R(p.y));
  },
  gsolvMenu() {
    const s = this.g;
    const one = (label, find) => () => this.pickFn(this.yFns(), (i) => {
      const fq = fnGet(i).f;
      this.result(label, i, find(fq).filter((x) => Number.isFinite(fq(x))).map((x) => ({ x, y: label === 'ROOT' ? 0 : snapNice(fq(x)) })));
    });
    const lo = () => P2X(0), hi = () => P2X(LW);
    return [
      mi('ROOT', one('ROOT', (fq) => scanRoots(fq, lo(), hi()))),
      mi('MAX', one('MAX', (fq) => scanExtrema(fq, lo(), hi(), 1))),
      mi('MIN', one('MIN', (fq) => scanExtrema(fq, lo(), hi(), -1))),
      mi('Y-ICEPT', one('Y-ICEPT', () => [0])),
      mi('INTSECT', () => {
        const c = this.yFns();
        if (c.length < 2) { errorBox('Not Found'); return; }
        const go = (a, b) => {
          const fa = fnGet(a).f, fb = fnGet(b).f;
          this.result('INTSECT', a, scanRoots((x) => fa(x) - fb(x), lo(), hi()).map((x) => ({ x, y: snapNice(fa(x)) })), b);
        };
        if (c.length === 2) go(c[0], c[1]);
        else this.pickFn(c, (a) => this.pickFn(c.filter((q) => q !== a), (b) => go(a, b)));
      }),
      mi('Y-CAL', () => this.pickFn(this.yFns(), (i) => {
        s.menu = null;
        this.askNumber('X:', null, (x) => { const y = fnGet(i).f(x); if (!Number.isFinite(y)) { errorBox('Ma ERROR'); return; } this.result('Y-CAL', i, [{ x, y }]); this.follow2(x, y); });
      })),
      mi('X-CAL', () => this.pickFn(this.yFns(), (i) => {
        s.menu = null;
        this.askNumber('Y:', null, (y) => { const fq = fnGet(i).f; this.result('X-CAL', i, scanRoots((x) => fq(x) - y, lo(), hi()).map((x) => ({ x, y }))); });
      })),
      mi('∫dx', [mi('∫dx', () => this.pickFn(this.yFns(), (i) => {
        s.menu = null; s.shade = null;
        s.tr = { k: s.fns.indexOf(i), x: r15(VW.xmin + Math.round(GA.w / 2) * xDot()) };
        s.st = 'intLo';
      }))])
    ];
  },
  follow2(x, y) {                      // показать точку, даже если она за экраном
    if (X2P(x) < 0 || X2P(x) > LW) { const hw = (VW.xmax - VW.xmin) / 2; VW.xmin = r15(x - hw); VW.xmax = r15(x + hw); plotVer++; }
    void y;
  },
  integral(a, b) {
    const s = this.g, i = s.fns[s.tr.k], fq = fnGet(i).f;
    if (a > b) [a, b] = [b, a];
    const v = nInt(fq, a, b);
    if (!Number.isFinite(v)) { errorBox('Ma ERROR'); this.toView(); return; }
    s.shade = { i, a, b };
    s.st = 'result';
    s.res = { label: '∫dx', k: s.tr.k, pts: [{ x: b, y: fq(b) }], i: 0, value: Number(v.toPrecision(12)), a, b };
  },

  // ---------- Sketch ----------
  sketchMenu() {
    const s = this.g;
    return [
      mi('Cls', () => { s.sketch = []; s.shade = null; s.menu = null; this.toView(); }),
      mi('Tangent', () => this.pickFn(this.yFns(), (i) => { this.startTrace('tangent'); s.tr = this.newTr(s.fns.indexOf(i)); })),
      mi('Norm', () => this.pickFn(this.yFns(), (i) => { this.startTrace('normal'); s.tr = this.newTr(s.fns.indexOf(i)); })),
      mi('Inverse', () => this.pickFn(this.yFns(), (i) => { s.sketch.push({ t: 'inv', i }); s.menu = null; })),
      null,
      mi('PLOT', ['Plot', 'PlotOn', 'PlotOff', 'PlotChg'].map((t) => mi(t, () => { s.menu = null; s.st = 'plot'; s.plot = t; s.ptr = { px: 192, py: 120 }; }))),
      mi('LINE', [null, mi('F-Line', () => { s.menu = null; s.st = 'line1'; s.ptr = { px: 192, py: 120 }; })]),
      mi('Circle', () => { s.menu = null; s.st = 'circ1'; s.ptr = { px: 192, py: 120 }; }),
      mi('Vertical', () => { s.menu = null; s.st = 'vline'; s.ptr = { px: 192, py: 120 }; }),
      mi('Horz', () => { s.menu = null; s.st = 'hline'; s.ptr = { px: 192, py: 120 }; })
    ];
  },
  addLine(kind) {
    const s = this.g, p = this.point(s.tr), fq = fnGet(s.fns[s.tr.k]).f;
    if (!Number.isFinite(p.y)) return;
    let m = nDeriv(fq, p.x);
    if (!Number.isFinite(m)) { errorBox('Ma ERROR'); return; }
    m = snapNice(m);
    if (kind === 'normal') {
      if (m === 0) { s.sketch.push({ t: 'v', x: p.x }); s.note = 'X=' + fmtFit(p.x, 10); return; }
      m = snapNice(-1 / m);
    }
    const b = snapNice(p.y - m * p.x);
    s.sketch.push({ t: 'line', m, b });
    s.note = 'Y=' + fmtFit(m, 9) + 'X' + (b < 0 ? '−' : '+') + fmtFit(Math.abs(b), 9);
  },

  // ---------- рисование ----------
  pts(i) {
    const fn = mem.fn[i];
    const key = [plotVer, VW.xmin, VW.xmax, VW.ymin, VW.ymax, VW.tmin, VW.tmax, VW.tptch, S.angle, fn.type].join();
    const c = plotCache.get(i);
    if (c && c.key === key) return c.pts;
    const f = fnGet(i);
    const pts = fn.type === 'r=' ? sampleT(f, true) : fn.type === 'Param' ? sampleT(f, false) : fn.type === 'X=' ? sampleX(f.f) : sampleY(f.f);
    plotCache.set(i, { key, pts });
    return pts;
  },
  drawCurve(i) {
    const fn = mem.fn[i], color = COLORS[fn.color] || '#000', g = lcd.g, pts = this.pts(i);
    const rel = fnRel(fn.type);
    if (rel === '=') { strokePts(pts, color, fn.style); return; }
    const up = rel === '>' || rel === '≥';
    g.save();
    g.globalAlpha = 0.22; g.fillStyle = color;
    let run = [];
    const flush = () => {
      if (run.length > 1) {
        g.beginPath();
        g.moveTo(run[0][0], up ? GA.top : GA.bottom);
        for (const p of run) g.lineTo(p[0], Math.max(GA.top, Math.min(GA.bottom, p[1])));
        g.lineTo(run[run.length - 1][0], up ? GA.top : GA.bottom);
        g.closePath(); g.fill();
      }
      run = [];
    };
    for (const p of pts) { if (p) run.push(p); else flush(); }
    flush();
    g.restore();
    strokePts(pts, color, rel === '>' || rel === '<' ? 'Broken' : fn.style);
  },
  pointer(px, py, color) { drawPointer(px, py, color); },
  // Подпись внизу: «X=…» слева, «Y=…» справа; строка выше — для пометок
  coords(a, b, upper, side) {
    const off = S.coord === 'Off' && !this.g.input;
    drawCoords(off ? null : a, off ? null : b, upper, !!this.g.menu, side);
  },
  caption(k, hilite, dy) {
    dy = dy || 0;
    if (S.graphFunc === 'Off' && !hilite) return 0;
    const i = this.g.fns[k], fn = mem.fn[i];
    const lay = layRow(fn.row, 1, fn.math !== false, false);
    const h = Math.max(18, lay.a + lay.d + 2) * (fn.type === 'Param' ? 2 : 1);
    const head = fnLabel(i, fn.type, 0) + fnRel(fn.type);
    const w = head.length * 12 + lay.w + 8;
    lcd.rect(1, GA.top + 1 + dy, Math.min(LW - 2, w + (fn.type === 'Param' ? 40 : 0)), h, hilite && UI.blink ? '#000' : '#fff');
    const ink = hilite && UI.blink ? '#fff' : COLORS[fn.color];
    const c = fnCaption(i, 4, GA.top + 2 + dy, ink, 0);
    if (fn.type === 'Param') fnCaption(i, 4, GA.top + 2 + dy + c.h, ink, 1);
    if (hilite) UI.sawCursor = true;
    return h;
  },

  draw() {
    if (this.mode === 'list') { this.list.draw(); return; }
    const s = this.g, g = lcd.g;
    const msg = { trace: '[EXE]:Show coordinates', tangent: 'Select run position', normal: 'Select run position', box2: 'Select range end point', modify: 'Use [◀]/[▶]keys, or input.' }[s.st]
      || (s.st === 'result' && s.res.label !== '∫dx' ? '[EXE]:Show coordinates' : '');
    if (msg) statusMsg(msg); else statusBar(stdTags());
    lcd.clip(0, GA.top, LW, LH - GA.top);
    drawAxes();
    if (s.shade) {
      const fq = fnGet(s.shade.i).f, y0 = Math.max(GA.top, Math.min(GA.bottom, Y2P(0)));
      g.save(); g.globalAlpha = 0.3; g.fillStyle = COLORS[mem.fn[s.shade.i].color];
      g.beginPath();
      const xa = X2P(s.shade.a), xb = X2P(s.shade.b);
      g.moveTo(xa, y0);
      for (let px = xa; px <= xb; px += 0.5) { const y = fq(P2X(px)); g.lineTo(px, Number.isFinite(y) ? Math.max(GA.top, Math.min(GA.bottom, Y2P(y))) : y0); }
      const ye = fq(s.shade.b);
      g.lineTo(xb, Number.isFinite(ye) ? Math.max(GA.top, Math.min(GA.bottom, Y2P(ye))) : y0);
      g.lineTo(xb, y0);
      g.closePath(); g.fill(); g.restore();
    }
    for (const i of s.fns) { try { this.drawCurve(i); } catch (e) { if (!(e instanceof CalcError)) throw e; } }
    for (const sk of s.sketch) {
      g.strokeStyle = '#000'; g.lineWidth = 1.5; g.setLineDash([]);
      g.beginPath();
      if (sk.t === 'line') { g.moveTo(0, clampP(Y2P(sk.m * P2X(0) + sk.b))); g.lineTo(LW, clampP(Y2P(sk.m * P2X(LW) + sk.b))); }
      else if (sk.t === 'v') { g.moveTo(X2P(sk.x), GA.top); g.lineTo(X2P(sk.x), GA.bottom); }
      else if (sk.t === 'h') { g.moveTo(0, Y2P(sk.y)); g.lineTo(LW, Y2P(sk.y)); }
      else if (sk.t === 'seg') { g.moveTo(clampP(X2P(sk.x1)), clampP(Y2P(sk.y1))); g.lineTo(clampP(X2P(sk.x2)), clampP(Y2P(sk.y2))); }
      else if (sk.t === 'circ') { g.ellipse(X2P(sk.x), Y2P(sk.y), Math.min(4000, sk.r / xDot()), Math.min(4000, sk.r / yDot()), 0, 0, Math.PI * 2); }
      else if (sk.t === 'pt' || sk.t === 'mark') { g.fillStyle = '#000'; g.fillRect(X2P(sk.x) - 1.5, Y2P(sk.y) - 1.5, 3, 3); }
      else if (sk.t === 'inv' && mem.fn[sk.i] && fnDefined(mem.fn[sk.i])) {
        g.strokeStyle = COLORS.Green;
        const fq = fnGet(sk.i).f;
        let pen = false;
        for (let n = 0; n <= 768; n++) {
          const t = P2Y(GA.top + n / 4 * (GA.bottom - GA.top) / 192), v = fq(t);
          if (!Number.isFinite(v)) { pen = false; continue; }
          // обратная зависимость: координаты меняются местами
          const qx = clampP(X2P(v)), qy = clampP(Y2P(t));
          if (pen) g.lineTo(qx, qy); else { g.moveTo(qx, qy); pen = true; }
        }
      }
      g.stroke();
      g.setLineDash([]);
    }
    for (const sk of s.sketch) {
      if (sk.t !== 'mark') continue;
      const t = '(' + fmtFit(sk.x, 7) + ', ' + fmtFit(sk.y, 7) + ')', w = lcd.miniW(t, { px: 11 });
      const tx = Math.max(2, Math.min(LW - w - 2, X2P(sk.x) + 5)), ty = Math.max(GA.top + 1, Y2P(sk.y) - 15);
      lcd.rect(tx - 1, ty, w + 2, 13, '#fff');
      lcd.mini(tx, ty, t, { px: 11 });
    }
    lcd.unclip();

    // состояние
    const fmt = (v) => (Number.isFinite(v = lim(v)) ? fmtFit(v, 13) : 'ERROR');
    if (s.st === 'trace' || s.st === 'tangent' || s.st === 'normal' || s.st === 'intLo' || s.st === 'intHi') {
      const tr = s.tr, p = this.point(tr), fn = mem.fn[s.fns[tr.k]];
      this.caption(tr.k);
      if (Number.isFinite(p.x) && Number.isFinite(p.y)) this.pointer(X2P(p.x), Y2P(p.y), COLORS[fn.color]);
      let upper = s.note;
      if (s.st === 'intLo') upper = 'LOWER';
      else if (s.st === 'intHi') upper = 'UPPER';
      else if (!upper && tr.t !== undefined) upper = fn.type === 'r=' ? null : 'T=' + fmt(tr.t);
      else if (!upper && S.deriv === 'On' && tr.x !== undefined) upper = 'dY/dX=' + fmt(snapNice(nDeriv(fnGet(s.fns[tr.k]).f, tr.x)));
      const sep = fnRel(fn.type) === '=' ? '=' : ':';
      if (s.input) ;
      else if (fn.type === 'r=') this.coords('r=' + fmt(p.r), 'θ=' + fmt(tr.t), upper);
      else this.coords('X' + sep + fmt(p.x), 'Y' + sep + fmt(p.y), upper);
    } else if (s.st === 'modify') {
      const m = s.mod, rows = [...m.vars.map((n) => n + '=' + fmt((mem.vars[n] || RI(0)).v)), 'Step=' + fmt(m.step)];
      const first = Math.max(0, Math.min(m.i - 2, rows.length - 5));
      const shown = rows.slice(first, first + 5);
      const y0 = LH - 2 - shown.length * 17;
      shown.forEach((t, j) => {
        const on = first + j === m.i, w = lcd.miniW(t, { px: 14 }) + 8;
        lcd.rect(1, y0 + j * 17, w, 17, on ? '#000' : '#fff');
        lcd.mini(5, y0 + j * 17 + 1, t, { px: 14, color: on ? '#fff' : '#000' });
      });
      if (s.fns.length) this.caption(0);
    } else if (s.st === 'pick') {
      this.caption(s.fns.indexOf(s.pick.c[s.pick.i]), true);
    } else if (s.st === 'result') {
      const r = s.res, p = r.pts[r.i];
      const h = r.k >= 0 ? this.caption(r.k) : 0;
      if (r.j !== undefined && s.fns.includes(r.j)) this.caption(s.fns.indexOf(r.j), false, h);
      if (Number.isFinite(p.x) && Number.isFinite(p.y)) this.pointer(X2P(p.x), Y2P(p.y), r.k >= 0 ? COLORS[mem.fn[s.fns[r.k]].color] : '#000');
      if (r.label === '∫dx') {
        this.coords(null, null, null);
        const y = LH - 17 - (s.menu ? 24 : 0), t1 = '∫dx=' + fmt(r.value), t2 = 'LOWER=' + fmt(r.a) + '  UPPER=' + fmt(r.b);
        lcd.rect(1, y - 17, Math.max(lcd.miniW(t1, { px: 14 }), lcd.miniW(t2, { px: 14 })) + 6, 34, '#fff');
        lcd.mini(4, y - 16, t2, { px: 14 });
        lcd.mini(4, y + 1, t1, { px: 14 });
      } else {
        if (r.label === 'ROOT' && S.deriv === 'On') { const d = fmt(snapNice(nDeriv(fnGet(s.fns[r.k]).f, p.x))); this.coords(null, null, 'dY/dX=' + d); }
        this.coords('X=' + fmt(p.x), 'Y=' + fmt(p.y), r.label, true);
      }
    } else if (s.ptr) {
      const { px, py } = s.ptr;
      if (s.st === 'box2') {
        const bx = X2P(s.box.x), by = Y2P(s.box.y);
        g.strokeStyle = '#000'; g.lineWidth = 1; g.setLineDash([3, 2]);
        g.strokeRect(Math.min(bx, px) + .5, Math.min(by, py) + .5, Math.abs(px - bx), Math.abs(py - by));
        g.setLineDash([]);
      }
      if (s.st === 'line2') lcd.line(X2P(s.box.x), Y2P(s.box.y), px, py, '#666', 1);
      if (s.st === 'circ2') { const rr = Math.hypot(px - X2P(s.box.x), py - Y2P(s.box.y)); g.strokeStyle = '#666'; g.lineWidth = 1; g.beginPath(); g.arc(X2P(s.box.x), Y2P(s.box.y), rr, 0, Math.PI * 2); g.stroke(); }
      if (s.st === 'vline') lcd.line(px, GA.top, px, GA.bottom, '#666', 1);
      if (s.st === 'hline') lcd.line(0, py, LW, py, '#666', 1);
      this.pointer(px, py, '#000');
      this.coords('X=' + fmt(r15(P2X(px))), 'Y=' + fmt(r15(P2Y(py))), null);
    }
    if (s.input) {
      const y = LH - 20 - (s.menu ? 24 : 0);
      lcd.rect(0, y - 4, LW, 24, '#fff');
      lcd.line(0, y - 4.5, LW, y - 4.5, '#000', 1);
      lcd.text(2, y - 3, s.input.prompt);
      s.input.field.draw(2 + s.input.prompt.length * 18, y + 9, LW - 8 - s.input.prompt.length * 18);
    }
    if (s.menu) lcd.fmenu(s.menu.labels());
  },

  save() {
    return {
      fn: mem.fn.map((f) => ({ type: f.type, row: f.row, row2: f.row2, math: f.math, sel: f.sel, color: f.color, style: f.style })),
      vw: { ...VW }, zf: { ...ZOOM_FACT }, vmem: VW_MEM.slice()
    };
  },
  load(st) {
    if (Array.isArray(st.fn)) {
      st.fn.slice(0, 20).forEach((f, i) => {
        if (!f || !Array.isArray(f.row)) return;
        mem.fn[i] = {
          type: FN_TYPES.includes(f.type) ? f.type : 'Y=', row: f.row, row2: Array.isArray(f.row2) ? f.row2 : [], math: f.math !== false,
          sel: !!f.sel, color: COLORS[f.color] ? f.color : FN_COLORS[i % 5], style: FN_STYLES.includes(f.style) ? f.style : 'Normal'
        };
      });
    }
    if (st.vw) for (const k in VW) if (Number.isFinite(st.vw[k])) VW[k] = st.vw[k];
    if (st.zf && st.zf.x > 0 && st.zf.y > 0) { ZOOM_FACT.x = st.zf.x; ZOOM_FACT.y = st.zf.y; }
    if (!vwOk()) vwSet('INITIAL');
    if (Array.isArray(st.vmem)) st.vmem.slice(0, 6).forEach((m, n) => { if (m && Object.keys(VW).every((k) => Number.isFinite(m[k]))) VW_MEM[n] = m; });
  }
};
UI.apps.graph = graphApp;
