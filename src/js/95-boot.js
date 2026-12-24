// ══════ 95-boot.js — запуск: хранилище, тема, самообновление, работа без интернета ══════

// localStorage может быть недоступен (частный режим) — тогда просто не сохраняем
const APP_KEY = 'app-' + location.pathname.replace(/[^a-z0-9]+/gi, '-');   // у каждого приложения на github.io свой ключ
const store = {
  get(k, def) { try { const v = localStorage.getItem(APP_KEY + ':' + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } },
  del(k) { try { localStorage.removeItem(APP_KEY + ':' + k); } catch (e) { /* нет хранилища */ } },
  set(k, v) { try { localStorage.setItem(APP_KEY + ':' + k, JSON.stringify(v)); } catch (e) { /* нет хранилища */ } }
};
const $ = (s) => document.querySelector(s);
let toastTm = 0;
function toast(text, ms) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toastTm);
  toastTm = setTimeout(() => el.classList.remove('on'), ms || 2400);
}

// ---------- состояние калькулятора: сохраняется после каждого нажатия ----------
let saveOff = false;                  // тесты: «чистый запуск» — стереть память и больше не сохранять до перезагрузки
function stateObj() {
  const st = { v: 1, listAns: mem.listAns, matAns: mem.matAns, clip: UI.clip, S: { ...S }, vars: mem.vars, ans: mem.ans, lists: mem.lists, listSub: mem.listSub, mats: mem.mats, app: UI.appId, apps: {} };
  for (const id in UI.apps) if (UI.apps[id].save) { try { st.apps[id] = UI.apps[id].save(); } catch (e) { /* режим не сохранился — не страшно */ } }
  return st;
}
function saveState() { if (!saveOff) store.set('state', stateObj()); }
function applyState(st) {
  if (!st || st.v !== 1) return null;
  const okNum = (x) => x && typeof x.v === 'number' && Number.isFinite(x.v) && !x.cx;
  // переменные и Ans могут быть комплексными: {cx, re, im} с двумя обычными числами
  const okVal = (x) => okNum(x) || (!!x && x.cx === true && okNum(x.re) && okNum(x.im));
  for (const k in S) if (st.S && typeof st.S[k] === typeof S[k]) S[k] = st.S[k];
  for (const n of VARS) if (st.vars && okVal(st.vars[n])) setVar(n, st.vars[n]);
  if (okVal(st.ans)) mem.ans = st.ans;
  if (Array.isArray(st.lists)) mem.lists = st.lists.map((l) => (Array.isArray(l) ? l.filter(okNum) : []));
  if (Array.isArray(st.listSub)) mem.listSub = st.listSub.map((s) => (typeof s === 'string' ? s : ''));
  if (Array.isArray(st.listAns) && st.listAns.every(okVal)) mem.listAns = st.listAns;
  if (Array.isArray(st.matAns) && st.matAns.length && st.matAns.every((r) => Array.isArray(r) && r.length === st.matAns[0].length && r.every(okVal))) mem.matAns = st.matAns;
  if (Array.isArray(st.clip) && st.clip.length) UI.clip = st.clip;
  if (st.mats && typeof st.mats === 'object') {
    for (const n in st.mats) if (/^[A-Z]$/.test(n) && Array.isArray(st.mats[n]) && st.mats[n].length && st.mats[n].every((r) => Array.isArray(r) && r.length === st.mats[n][0].length && r.every(okNum))) mem.mats[n] = st.mats[n];
  }
  for (const id in UI.apps) if (UI.apps[id].load && st.apps && st.apps[id]) { try { UI.apps[id].load(st.apps[id]); } catch (e) { /* повреждённые данные режима пропускаем */ } }
  return st;
}

// ---------- тема: как в системе / светлая / тёмная ----------
function applyTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  else delete document.documentElement.dataset.theme;
  document.querySelectorAll('[data-theme-set]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeSet === (t || 'auto'))));
  const dark = t === 'dark' || (t !== 'light' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { m.content = dark ? '#000000' : '#d9dde3'; });
}
applyTheme(store.get('theme', 'auto'));
document.querySelectorAll('[data-theme-set]').forEach((b) => b.addEventListener('click', () => {
  store.set('theme', b.dataset.themeSet);
  applyTheme(b.dataset.themeSet);
}));

// ---------- отклик клавиш (вибрация, где она есть) ----------
function applyVib(on) {
  UI.vib = on;
  document.querySelectorAll('[data-vib-set]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.vibSet === 'on') === on)));
}
applyVib(store.get('vib', true));
document.querySelectorAll('[data-vib-set]').forEach((b) => b.addEventListener('click', () => {
  store.set('vib', b.dataset.vibSet === 'on');
  applyVib(b.dataset.vibSet === 'on');
  if (UI.vib && navigator.vibrate) { try { navigator.vibrate(12); } catch (e) { /* нет вибрации */ } }
}));
if (!navigator.vibrate) $('#vib-row').hidden = true;

// ---------- окно настроек приложения ----------
const sheet = $('#sheet');
$('#more').addEventListener('click', () => { sheet.hidden = false; });
$('#sheet-close').addEventListener('click', () => { sheet.hidden = true; });
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.hidden = true; });

// ---------- самообновление: в фоне, без вопросов ----------
// В начале index.html лежит номер версии <meta name="app-build"> — целое число, его ставит tools/stamp.py.
// При открытии, при возврате в приложение и раз в 10 минут скачиваем начало свежего index.html (несколько КБ)
// и сравниваем номера. Вышла новая версия — тихо скачиваем её целиком в офлайн-копию (sw.js). Включается она, когда
// приложение свернули (страница скрыта — перезагружаемся незаметно) или открыли заново (запуск уже из новой копии).
const BUILD = (document.querySelector('meta[name="app-build"]') || {}).content || '';
const verNum = (b) => (/^\d+$/.test(b || '') ? Number(b) : 0);
const verOf = (html) => { const m = /name="app-build" content="([^"]+)"/.exec(html); return m ? verNum(m[1]) : 0; };
const UPD_ON = verNum(BUILD) > 0 && /^https?:$/.test(location.protocol);
const UPD_KEY = APP_KEY + ':upd';
let updReady = 0, updAt = 0, updJob = null, updGoing = false;   // updReady — номер скачанной версии
$('#ver').textContent = BUILD || '—';

const updGet = () => { try { return JSON.parse(sessionStorage.getItem(UPD_KEY) || 'null'); } catch (e) { return null; } };
const updPut = (v) => { try { if (v) sessionStorage.setItem(UPD_KEY, JSON.stringify(v)); else sessionStorage.removeItem(UPD_KEY); } catch (e) { /* нет хранилища */ } };

async function updFetch(url, o, ms, read) {
  const ctl = typeof AbortController === 'function' ? new AbortController() : null;
  const tm = setTimeout(() => ctl && ctl.abort(), ms);
  try { return await read(await fetch(url, { ...o, signal: ctl ? ctl.signal : undefined })); } finally { clearTimeout(tm); }
}
// Номер версии на сайте: читаем только начало файла
async function updHead(r) {
  if (!r.ok && r.status !== 206) return 0;
  if (!r.body || !r.body.getReader || typeof TextDecoder !== 'function') return verOf((await r.text()).slice(0, 16384));
  const rd = r.body.getReader(), dec = new TextDecoder();
  let txt = '';
  while (txt.length < 16384 && !/name="app-build" content="[^"]*"/.test(txt)) {
    const x = await rd.read();
    if (x.done) break;
    txt += dec.decode(x.value, { stream: true });
  }
  try { rd.cancel().catch(() => {}); } catch (e) { /* уже закрыт */ }
  return verOf(txt);
}
async function updRun() {
  try {
    // ?upd=время — чтобы не получить старую копию из кэша браузера, GitHub Pages или офлайн-копии
    const n = await updFetch(location.pathname + '?upd=' + Date.now(), { cache: 'no-store', headers: { Range: 'bytes=0-4095' } }, 9000, updHead);
    if (n <= Math.max(verNum(BUILD), updReady)) return;
    // ?v=номер — sw.js берёт страницу из сети и кладёт в офлайн-копию; без него она остаётся в кэше браузера
    const got = await updFetch(location.pathname + '?v=' + n, { cache: 'reload' }, 60000, async (r) => { const t = await r.text(); return r.ok && /<\/html>\s*$/.test(t) ? verOf(t) : 0; });
    if (got < n) return;
    updReady = got;
    if (document.visibilityState === 'hidden') updGo();
  } catch (e) { /* нет связи — проверим в следующий раз */ }
}
// Возвращает номер скачанной новой версии или 0
async function updCheck(force) {
  if (!UPD_ON || updGoing) return 0;
  if (!updJob) {
    if ((!force && Date.now() - updAt < 60000) || navigator.onLine === false) return updReady;
    updAt = Date.now();
    updJob = updRun().then(() => { updJob = null; });
  }
  await updJob;
  return updReady;
}

function keepAll() { clearTimeout(saveTimer); saveState(); resSave(); }

// Включить скачанную версию. Вызывается, только когда приложение свёрнуто
function updGo() {
  if (!updReady || updGoing) return;
  const was = updGet(), n = was && was.to === updReady && Date.now() - was.at < 600000 ? was.n : 0;
  if (n >= 2) return;                  // защита от петли: дважды за 10 минут не вышло — ждём
  updGoing = true;
  updPut({ to: updReady, at: Date.now(), n: n + 1 });
  keepAll();
  // с офлайн-копией сеть не нужна: новая версия уже в ней
  if (navigator.serviceWorker && navigator.serviceWorker.controller) location.reload();
  else location.replace(location.pathname + '?v=' + updReady + location.hash);
  // не перезагрузилось (система усыпила страницу) — попробуем в следующий раз
  setTimeout(() => { updGoing = false; }, 15000);
}

$('#checkupd').addEventListener('click', async () => {
  if (!UPD_ON) { toast('Works on the website only'); return; }
  toast('Checking…', 1200);
  const n = await updCheck(true);
  toast(n ? 'Version ' + n + ' will start next time' : 'This is the latest version');
});

// ---------- работа без интернета ----------
// sw.js хранит копию страницы; после первого открытия калькулятор запускается и без сети.
function swStart() {
  const note = $('#offline-note');
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  const show = () => { note.textContent = navigator.serviceWorker.controller ? 'Offline use: ready.' : ''; };
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(show).catch(() => { /* без офлайна тоже работает */ });
  navigator.serviceWorker.addEventListener('controllerchange', show);
  show();
}

// ---------- запуск ----------
function boot() {
  splashStart();
  splashHide();
  buildKeys();
  lcd.init($('#lcd'));
  layoutCalc();
  // первый запуск новой версии: повторяем нажатия и остаёмся на том же экране (92-resume.js)
  const saved = store.get('state', null), r = UPDATED ? store.get('resume', null) : null;
  store.del('resume');                 // до повтора: если он сорвётся, второй раз не пробуем
  if (r && r.base && r.base.st && Array.isArray(r.log)) {
    if (!resPlay(r, saved)) { location.reload(); return; }
    if (r.sheet) sheet.hidden = false;
  } else {
    const st = applyState(saved);
    openApp(st && UI.apps[st.app] ? st.app : 'menu');
    resStart();
  }
  store.set('ran', BUILD);
  redraw();
  let rz = 0;
  const relayout = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(layoutCalc); };
  window.addEventListener('resize', relayout);
  window.addEventListener('orientationchange', () => setTimeout(layoutCalc, 250));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutCalc);
  setInterval(() => { UI.blink = !UI.blink; if (UI.sawCursor && sheet.hidden) redraw(); }, 500);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') { keepAll(); updGo(); } });
  window.addEventListener('pagehide', keepAll);

  if (UPD_ON) {
    if (UPDATED) updPut(null);
    // убираем ?v=… из адреса после обновления
    if (/[?&]v=/.test(location.search) && history.replaceState) { try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* не страшно */ } }
    setTimeout(() => updCheck(true), 1500);
    setInterval(() => { if (document.visibilityState === 'visible') updCheck(); }, 600000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') updCheck(true); });
    window.addEventListener('pageshow', (e) => { if (e.persisted) updCheck(true); });
    window.addEventListener('online', () => updCheck(true));
  }
  swStart();
}
boot();

// для проверок (tools/check.js и tests/)
window.__upd = { get build() { return BUILD; }, get on() { return UPD_ON; }, get ready() { return updReady; }, check: () => updCheck(true), updated: UPDATED };
window.__calc = {
  press, UI, S, mem, lcd,
  keys(list) { for (const id of String(list).trim().split(/\s+/)) if (id) press(id); },
  text() { redraw(); return lcd.log.slice(); },
  wipe() { saveOff = true; clearTimeout(saveTimer); try { localStorage.clear(); } catch (e) { /* нет хранилища */ } }
};
