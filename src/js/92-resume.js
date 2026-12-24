// ══════ 92-resume.js — журнал нажатий: после обновления человек остаётся на том же экране ══════
//
// Открытые меню, окна, графики и таблицы в память (state) не записываются — их и не записать, внутри функции.
// Поэтому рядом с памятью хранится «от чего начали» (base) и все нажатия с того момента (log). Новая версия загружает base,
// повторяет нажатия и приходит на тот же экран. Потом сверяет память с сохранённой: не сошлось — значит, калькулятор
// теперь считает иначе, и тогда берётся просто сохранённая память (режим открывается с начала, данные целы).
//
// Запись журнала: «F1» — клавиша, «@x,y» — касание экрана, «*» — шаг анимации Dyna Graph;
// «~n» в конце — прошло n мс после прошлой записи (только если меньше 200: от этого зависит ускорение указателя на графике).

const RES_CUT = 1000;                  // длиннее — начинаем журнал заново, как только откроется режим
const RES_MAX = 6000;                  // ещё длиннее — не повторяем, хватит сохранённой памяти
const RES_MS = 5000;                   // дольше не повторяем
const res = { base: null, log: [], n: 0, seed: 0, at: 0, opened: false, playing: false };

function resEvent(id) {
  if (res.playing || !res.base) return;
  const now = Date.now(), dt = Math.max(0, now - res.at);
  res.at = now;
  resTick(dt);
  if (res.log.length <= RES_MAX) res.log.push(dt < 200 ? id + '~' + dt : id);
  rndSeed(res.seed, ++res.n);
}
// Часы, которые при повторе идут так же, как шли при настоящих нажатиях
function resTick(dt) { UI.clock += dt < 200 ? dt : 1000; }

// Начать журнал с нынешнего состояния: режим только что открыт, окон нет
function resStart() {
  res.base = JSON.parse(JSON.stringify({ st: stateObj(), last: mainMenu.last, alock: UI.alock }));
  res.log = []; res.n = 0;
  res.seed = Math.floor(Math.random() * 4294967296);
  res.at = 0;
  rndSeed(res.seed, 0);
}
// После каждого нажатия: длинный журнал обрезаем там, где экран режима — начальный
function resCut() {
  const opened = res.opened;
  res.opened = false;
  if (res.playing || res.log.length < RES_CUT || UI.modals.length || UI.off || UI.shift || (UI.alpha && !UI.alock)) return;
  if (opened || (UI.app.fresh && UI.app.fresh())) resStart();
}

function resSave() {
  if (saveOff) return;
  store.set('resume', res.base && res.log.length <= RES_MAX ? { base: res.base, log: res.log, seed: res.seed, sheet: !document.getElementById('sheet').hidden } : null);
}
// Всё, что было в старой записи, есть и в новой (новая версия может хранить больше)
function resSame(a, b) {
  if (a === null || typeof a !== 'object') return a === b;
  if (b === null || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && a.length !== b.length) return false;
  return Object.keys(a).every((k) => resSame(a[k], b[k]));
}
// Повторить журнал. false — не вышло: страницу надо открыть заново с обычной загрузкой памяти
function resPlay(r, want) {
  const t0 = performance.now();
  res.playing = true;
  try {
    applyState(r.base.st);
    mainMenu.last = r.base.last;
    openApp(UI.apps[r.base.st.app] ? r.base.st.app : 'menu');
    if (r.base.alock) { UI.alock = true; UI.alpha = true; }
    rndSeed(r.seed, 0);
    redraw();
    for (let i = 0; i < r.log.length; i++) {
      if (performance.now() - t0 > RES_MS) return false;
      const [id, dt] = r.log[i].split('~');
      resTick(dt === undefined ? 1000 : Number(dt));
      rndSeed(r.seed, i + 1);
      if (id === '*') dynaApp.tick();
      else if (id[0] === '@') { const [x, y] = id.slice(1).split(',').map(Number); lcdTap(x, y); }
      else press(id);
    }
    if (!resSame(want, JSON.parse(JSON.stringify(stateObj())))) return false;
    Object.assign(res, { base: r.base, log: r.log, n: r.log.length, seed: r.seed, at: 0, opened: false });
    return true;
  } catch (e) { return false; } finally { res.playing = false; clearTimeout(saveTimer); }
}
