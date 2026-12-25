// ══════ 90-system.js — режим System: версия и сброс памяти ══════

function resetSetup() {
  Object.assign(S, S_DEF);
  vwSet('INITIAL');
  ZOOM_FACT.x = 2; ZOOM_FACT.y = 2;
  plotVer++;
}
function resetMain() {
  mem.vars = {}; fv.fill(0);
  mem.ans = null; mem.listAns = null; mem.matAns = null;
  mem.lists = []; mem.listSub = []; mem.mats = {};
  mem.fn = Array.from({ length: 20 }, (_, i) => newFn(i));
  VW_MEM.fill(null);
  fnTouch(); plotVer++;
  for (const id in UI.apps) if (UI.apps[id].reset) UI.apps[id].reset();
}

const systemApp = {
  menu: null, page: 'main',
  enter() {
    this.page = 'main';
    const ask = (what, fn) => mi(what[0], () => confirmBox(['Reset OK?', what[1], ''], () => { fn(); infoBox(['Reset!', what[1], '', 'Press:[EXIT]']); }));
    this.menu = new FMenu([
      null, null, null,
      mi('VERSION', () => { this.page = 'version'; }),
      mi('RESET', [
        ask(['SETUP', 'Setup Data'], resetSetup),
        ask(['MAIN', 'Main Memory'], () => { resetSetup(); resetMain(); }),      // сброс основной памяти сбрасывает и Setup
        null, null, null,
        null, ask(['ALL', 'Initialize All'], () => { resetSetup(); resetMain(); })
      ])
    ]);
  },
  key(k) {
    if (this.page === 'version') { if (k.id === 'EXIT' || k.id === 'EXE' || k.id === 'AC') this.page = 'main'; return; }
    const f = fIndex(k);
    if (f >= 0) { const it = this.menu.press(f); if (it && it.fn) it.fn(); return; }
    if (k.id === 'EXIT') this.menu.back();
  },
  draw() {
    statusBar([]);
    if (this.page === 'version') {
      const b = (document.querySelector('meta[name="app-build"]') || {}).content || '';
      lcd.text(0, 24, 'Version');
      lcd.text(18, 72, 'Graphing Calculator');
      lcd.text(18, 96, 'Version ' + b);
      lcd.text(18, 168, 'Press:[EXIT]');
      return;
    }
    const row = (n, s) => lcd.text(0, 24 + n * 24, 'F' + n + ':' + s);
    if (this.menu.depth === 1) {
      lcd.text(0, 24, 'System Manager', { color: TITLE });
      row(4, 'Version'); row(5, 'Reset');
    } else {
      lcd.text(0, 24, '*****  RESET   *****', { color: TITLE });
      if (this.menu.top.page) row(2, 'Initialize All'); else { row(1, 'Setup Data'); row(2, 'Main Memory'); }
      row(6, 'Next Page');
    }
    lcd.fmenu(this.menu.labels());
  }
};
UI.apps.system = systemApp;
runApp.reset = function () { this.hist = []; this.sel = -1; this.onAns = false; this.rep = -1; if (this.ed) this.ed.clear(); };
