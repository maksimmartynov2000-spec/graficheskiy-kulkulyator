// ══════ 36-editor.js — редактор выражения: курсор, вставка, удаление, шаблоны ══════

const cloneRow = (row) => row.map((it) => (typeof it === 'string' ? it : { t: it.t, s: it.s.map(cloneRow) }));

// Строка с шаблонами → знаки для разбора. map (если дан) — для каждого знака место в строке: [строка, номер, «уже после»]
function rowTokens(row, map) {
  const out = [];
  row.forEach((it, idx) => {
    if (typeof it === 'string') { out.push(it); if (map) map.push([row, idx]); return; }
    const s = it.s.map((r) => { const m = map ? [] : null, t = rowTokens(r, m); return { t, m, r }; });
    const put = (...a) => {
      for (const x of a) {
        if (typeof x === 'string') { out.push(x); if (map) map.push([row, idx]); }
        else if (x.end) { out.push(')'); if (map) map.push([x.end, x.end.length, true]); }
        else { for (const t of x.t) out.push(t); if (map) map.push(...x.m); }
      }
    };
    const P = (a) => ['(', a, { end: a.r }];
    switch (it.t) {
      case 'frac': put('(', ...P(s[0]), '÷', ...P(s[1]), ')'); break;
      case 'mixed': put('(', ...P(s[0]), '+', ...P(s[1]), '÷', ...P(s[2]), ')'); break;
      case 'sqrt': put('(', '√', ...P(s[0]), ')'); break;
      case 'cbrt': put('(', G.CBRT, ...P(s[0]), ')'); break;
      case 'root': put('(', ...P(s[0]), G.XRT, ...P(s[1]), ')'); break;
      case 'pow': put('^', ...P(s[0])); break;
      case 'pow10': put('(', '1', '0', '^', ...P(s[0]), ')'); break;
      case 'epow': put('(', 'e^', ...P(s[0]), ')'); break;
      case 'abs': put('(', 'Abs ', ...P(s[0]), ')'); break;
      case 'logab': put('logab(', s[0], ',', s[1], ')'); break;
      case 'int': put('∫(', s[0], ',', s[1], ',', s[2], ')'); break;
      case 'ddx': put('d/dx(', s[0], ',', s[1], ')'); break;
      case 'd2dx': put('d²/dx²(', s[0], ',', s[1], ')'); break;
      case 'sum': put('Σ(', s[0], ',', s[1], ',', s[2], ',', s[3], ')'); break;
      default:
    }
  });
  return out;
}
// Поставить курсор туда, где случилась ошибка (e.pos — номер знака, e.after — курсор после него)
function edToError(ed, e) {
  if (e.pos === undefined) return;
  const map = [];
  rowTokens(ed.root, map);
  const q = map[Math.min(e.pos, map.length - 1)];
  if (!q) return;
  ed.row = q[0];
  ed.i = e.pos >= map.length || (e.after && !q[2]) ? q[1] + 1 : q[1];
  ed.i = Math.min(ed.i, ed.row.length);
}

// Разобрать набранное; при ошибке курсор встаёт на её место
function edParse(ed, conv) {
  try { return parse(conv ? conv(ed.tokens()) : ed.tokens()); } catch (e) { if (e instanceof CalcError) edToError(ed, e); throw e; }
}

// Где начинается операнд слева от места i: число, буква, скобка, степень — всё до знака действия или функции
const ED_POST = new Set([G.SQ, G.INV, '!', '°', G.RAD, G.GRA, G.DMS, '%']);
function edLeftOperand(row, i) {
  let j = i;
  const open = (t) => t[t.length - 1] === '(';
  while (j > 0) {
    const t = row[j - 1];
    if (typeof t === 'object' || ED_POST.has(t) || /^[0-9.A-Zrθxi]$/.test(t) || t === 'π' || t === 'Ans' || t === G.EE || t === 'List ' || t === 'Mat ' || t === G.YV) { j--; continue; }
    if (t === G.NEG && j > 1 && row[j - 2] === G.EE) { j--; continue; }
    if (t === ')' || t === '}' || t === ']') {
      const isOpen = t === ')' ? open : (q) => q === (t === '}' ? '{' : '[');
      let k = j - 2, n = 1;
      for (; k >= 0; k--) { const q = row[k]; if (typeof q !== 'string') continue; if (q === t) n++; else if (isOpen(q) && --n === 0) break; }
      if (k < 0) break;
      j = k;
      continue;
    }
    break;
  }
  return j;
}
// Где кончается то, что после INS станет аргументом функции: скобка или функция целиком, иначе — всё до первой скобки или функции
function edRightOperand(row, i) {
  const open = (t) => typeof t === 'string' && t[t.length - 1] === '(';
  if (i >= row.length) return i;
  let k = i;
  if (typeof row[k] === 'object') return k + 1;
  while (typeof row[k] === 'string' && PRE.has(row[k]) && k + 1 < row.length) k++;
  if (open(row[k])) { let n = 0; for (; k < row.length; k++) { if (open(row[k])) n++; else if (row[k] === ')' && --n === 0) return k + 1; } return row.length; }
  if (k > i) return edLeftEnd(row, k);
  while (k < row.length && typeof row[k] === 'string' && !open(row[k]) && !PRE.has(row[k]) && row[k] !== ')') k++;
  return k;
}
const edLeftEnd = (row, k) => { while (k < row.length && typeof row[k] === 'string' && (/^[0-9.A-Zrθxi]$/.test(row[k]) || row[k] === 'π')) k++; return k; };

// Куда ведут ▲ и ▼ внутри шаблона: (слот, направление −1 вверх / +1 вниз) → слот или −1
const VMAP = {
  frac: (s, d) => (d > 0 ? (s === 0 ? 1 : -1) : (s === 1 ? 0 : -1)),
  mixed: (s, d) => (d > 0 ? (s === 1 ? 2 : -1) : (s === 2 ? 1 : -1)),
  root: (s, d) => (d > 0 ? (s === 0 ? 1 : -1) : (s === 1 ? 0 : -1)),
  logab: (s, d) => (d > 0 ? (s === 1 ? 0 : -1) : (s === 0 ? 1 : -1)),
  int: (s, d) => (d > 0 ? (s === 1 ? -1 : 1) : (s === 2 ? -1 : 2)),
  ddx: (s, d) => (d > 0 ? (s === 0 ? 1 : -1) : (s === 1 ? 0 : -1)),
  d2dx: (s, d) => (d > 0 ? (s === 0 ? 1 : -1) : (s === 1 ? 0 : -1)),
  sum: (s, d) => (d > 0 ? (s === 0 || s === 3 ? 2 : -1) : (s === 3 ? -1 : 3))
};

class MathEd {
  constructor(math) {
    this.math = math !== false;
    this.root = [];
    this.row = this.root;
    this.i = 0;
    this.wrap = false;                // INS в Math: следующая функция возьмёт аргументом то, что справа
    this.over = false;                // INS в Line: замена вместо вставки
    this.lay = null;                  // последняя раскладка (для ▲▼ по ближайшему месту)
  }
  get empty() { return !this.root.length; }
  clear() { if (this.root.length) this.snap(); this.wrap = false; this.over = false; this.root = []; this.row = this.root; this.i = 0; }

  // Путь к курсору от корня: шаги [номер в строке, место шаблона] и позиция в последней строке
  path() {
    const steps = [];
    for (let row = this.row; ;) {
      const p = this.parentOf(row);
      if (!p) break;
      steps.unshift([p.idx, p.slot]);
      row = p.row;
    }
    return { steps, i: this.i };
  }
  goto(path) {
    let row = this.root;
    for (const [idx, slot] of path.steps) {
      const it = row[idx];
      if (!it || typeof it !== 'object' || !it.s[slot]) break;
      row = it.s[slot];
    }
    this.row = row; this.i = Math.min(path.i, row.length);
  }
  // UNDO: запоминаем выражение и курсор перед каждой клавишей и возвращаем по ALPHA DEL (повторный UNDO — вернуть как было)
  snap() { this.undoBuf = { root: cloneRow(this.root), path: this.path() }; }
  undo() {
    if (!this.undoBuf) return false;
    const now = { root: cloneRow(this.root), path: this.path() };
    this.root = this.undoBuf.root;
    this.goto(this.undoBuf.path);
    this.undoBuf = now;
    return true;
  }
  set(row, atStart) { this.wrap = false; this.over = false; this.root = cloneRow(row || []); this.row = this.root; this.i = atStart ? 0 : this.root.length; }
  get() { return cloneRow(this.root); }
  tokens() { return rowTokens(this.root); }

  parentOf(row) {
    const find = (r) => {
      for (let idx = 0; idx < r.length; idx++) {
        const it = r[idx];
        if (typeof it === 'string') continue;
        for (let slot = 0; slot < it.s.length; slot++) {
          if (it.s[slot] === row) return { row: r, idx, node: it, slot };
          const q = find(it.s[slot]);
          if (q) return q;
        }
      }
      return null;
    };
    return row === this.root ? null : find(this.root);
  }

  ins(tok) { this.row.splice(this.i, this.over && !this.math && this.i < this.row.length ? 1 : 0, tok); this.i++; }
  insAll(toks) { for (const t of toks) this.ins(t); }
  tpl(type, first) {
    const node = { t: type, s: Array.from({ length: TPL_SLOTS[type] }, () => []) };
    this.row.splice(this.i, 0, node);
    if (this.wrap) {
      const at = this.i + 1, n = edRightOperand(this.row, at) - at;
      node.s[first || 0].push(...this.row.splice(at, n));
    }
    this.row = node.s[first || 0];
    this.i = 0;
    return node;
  }
  // Дробь забирает набранное перед ней: 6 ▭/▭ 4 → 6/4; пусто слева — пустой шаблон
  tplTake(type) {
    const row = this.row, a = this.wrap ? this.i : edLeftOperand(row, this.i);
    if (a === this.i) return this.tpl(type);
    const left = row.splice(a, this.i - a);
    this.i = a;
    const node = this.tpl(type);
    node.s[0].push(...left);
    this.row = node.s[1]; this.i = 0;
    return node;
  }

  right() {
    if (this.i < this.row.length) {
      const it = this.row[this.i];
      if (typeof it === 'object') { this.row = it.s[0]; this.i = 0; } else this.i++;
      return true;
    }
    const p = this.parentOf(this.row);
    if (!p) { if (!this.root.length) return false; this.i = 0; return true; }
    if (p.slot + 1 < p.node.s.length) { this.row = p.node.s[p.slot + 1]; this.i = 0; }
    else { this.row = p.row; this.i = p.idx + 1; }
    return true;
  }
  left() {
    if (this.i > 0) {
      const it = this.row[this.i - 1];
      if (typeof it === 'object') { this.row = it.s[it.s.length - 1]; this.i = this.row.length; } else this.i--;
      return true;
    }
    const p = this.parentOf(this.row);
    if (!p) { if (!this.root.length) return false; this.i = this.root.length; return true; }
    if (p.slot > 0) { this.row = p.node.s[p.slot - 1]; this.i = this.row.length; }
    else { this.row = p.row; this.i = p.idx; }
    return true;
  }
  vert(dir) {
    let row = this.row;
    const here = this.lay ? curOf(this.lay, this.row, this.i) : null;
    for (;;) {
      const p = this.parentOf(row);
      if (!p) return false;
      const f = VMAP[p.node.t], t = f ? f(p.slot, dir) : -1;
      if (t >= 0) {
        const tr = p.node.s[t];
        let best = tr.length;
        if (here && this.lay) {
          let bd = Infinity;
          for (let k = 0; k <= tr.length; k++) {
            const c = curOf(this.lay, tr, k);
            if (c && Math.abs(c.x - here.x) < bd) { bd = Math.abs(c.x - here.x); best = k; }
          }
        }
        this.row = tr; this.i = best;
        return true;
      }
      row = p.row;
    }
  }
  del() {
    if (this.root.length) this.snap();
    if (this.i > 0) {
      const it = this.row[this.i - 1];
      if (typeof it === 'object' && !it.s.every((r) => !r.length)) {
        this.row = it.s[it.s.length - 1]; this.i = this.row.length;
        return true;
      }
      this.row.splice(this.i - 1, 1); this.i--;
      return true;
    }
    const p = this.parentOf(this.row);
    if (!p) {
      if (!this.row.length) return false;
      const it = this.row[0];
      if (typeof it === 'object' && !it.s.every((r) => !r.length)) return false;
      this.row.splice(0, 1);
      return true;
    }
    // в начале места шаблона: шаблон раскрывается, содержимое остаётся
    const before = p.node.s.slice(0, p.slot).reduce((n, r) => n + r.length, 0);
    p.row.splice(p.idx, 1, ...[].concat(...p.node.s));
    this.row = p.row; this.i = p.idx + before;
    return true;
  }
  atTop() { return this.row === this.root; }
}

// Раскладка строки редактора с горизонтальной прокруткой: возвращает {lay, sx}
// width — ширина окна; sx — сдвиг, при котором курсор виден
function edLayout(ed, sz, width, prevSx) {
  const lay = layRow(ed.root, sz || 0, ed.math, false);
  ed.lay = lay;
  const c = curOf(lay, ed.row, ed.i);
  let sx = prevSx || 0;
  const cx = c ? c.x : 0;
  if (lay.w <= width - 3) sx = 0;
  else {
    if (cx - sx > width - 14) sx = cx - (width - 14);
    if (cx - sx < 12) sx = Math.max(0, cx - 12);
    sx = Math.max(0, Math.min(sx, lay.w - width + 14));
  }
  return { lay, sx, c };
}
