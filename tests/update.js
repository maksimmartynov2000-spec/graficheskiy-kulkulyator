// Обновление в фоне: node tests/update.js [сид]
// «Вышла новая версия» — копия сайта в .work/, где меняется номер. Проверяем на настоящем обновлении (сервис-воркер включён):
// версия скачивается незаметно, включается при сворачивании или новом открытии, человек остаётся на том же экране, без заставки.
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { serve, ROOT, WORK } = require('./web');

const SITE = path.join(WORK, 'upd-site');
const FROM = path.resolve(process.argv[3] || ROOT);                // третий аргумент — другая папка сайта, чтобы проверить прежнюю версию
fs.mkdirSync(SITE, { recursive: true });
for (const f of fs.readdirSync(FROM)) if (/\.(js|png|webmanifest)$/.test(f)) fs.copyFileSync(path.join(FROM, f), path.join(SITE, f));
const SRC = fs.readFileSync(path.join(FROM, 'index.html'), 'utf8');
const put = (n, edit) => { const h = SRC.replace(/(name="app-build" content=")[^"]*/, '$1' + n); fs.writeFileSync(path.join(SITE, 'index.html'), edit ? edit(h) : h); };

// [что на экране, нажатия]
const SCREENS = [
  ['Run: ответы и недописанное выражение, курсор внутри дроби', 'MENU 1 7 MUL 6 EXE FRAC 1 DOWN 2 RIGHT ADD 3 LEFT LEFT'],
  ['Run: OPTN, вторая страница подменю', 'MENU 1 OPTN F6 F3 5 SHIFT'],
  ['Run: случайное число и List Ans', 'MENU 1 OPTN F6 F3 F4 F1 EXE OPTN F6 F3 F4 F1 EXE SHIFT MUL 4 COMMA 9 SHIFT DIV EXE'],
  ['Run: сообщение об ошибке', 'MENU 1 1 DIV 0 EXE'],
  ['Setup поверх режима', 'MENU 1 SHIFT MENU DOWN DOWN DOWN'],
  ['Graph: трассировка', 'MENU 5 XTT SQR SUB 2 EXE F6 SHIFT F1 RIGHT RIGHT RIGHT'],
  ['Graph: корень через G-Solv', 'MENU 5 XTT SQR SUB 2 EXE F6 SHIFT F5 F1'],
  ['Graph: указатель с ускорением (рамка Zoom)', 'MENU 5 XTT EXE F6 SHIFT F2 F1' + ' RIGHT'.repeat(20) + ' EXE UP UP'],
  ['Table: таблица', 'MENU 7 XTT SQR EXE F6 DOWN DOWN RIGHT'],
  ['Statistics: 1-VAR', 'MENU 2 1 EXE 2 EXE 5 EXE F2 F1'],
  ['Recursion', 'MENU 8 F6'],
  ['Conic Graphs', 'MENU 9 DOWN EXE 2'],
  ['Equation: ввод коэффициентов', 'MENU XTT F2 F1 1 EXE NEG 5 EXE 6 EXE EXE'],
  ['Financial', 'MENU LN F2 5 EXE 7'],
  ['System: версия', 'MENU FRAC F4'],
  ['Главное меню', 'MENU 5 MENU RIGHT DOWN'],
  ['Калькулятор выключен', 'MENU 1 5 SHIFT AC']
];

(async () => {
  const { server, url } = await serve(SITE);
  const browser = await chromium.launch();
  let pass = 0, bad = 0;
  const ok = (c, what) => { if (c) pass++; else { bad++; console.log('  ✗ ' + what); } };
  const fresh = async (o) => {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, serviceWorkers: 'allow', ...o });
    // «свернули / вернулись»: Chromium без окна сам страницу не прячет
    await ctx.addInitScript(() => {
      let hid = false;
      Object.defineProperty(document, 'visibilityState', { get: () => (hid ? 'hidden' : 'visible') });
      window.__hide = (v) => { hid = v; document.dispatchEvent(new Event('visibilitychange')); };
    });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    return { ctx, page, errs };
  };
  const ready = (page) => page.waitForFunction(() => window.__calc && document.querySelector('.calc.ready'));
  const skip = (page) => page.evaluate(() => window.__splash.skip());
  const ctl = (page) => page.waitForFunction(() => navigator.serviceWorker.controller);
  const build = (page) => page.evaluate(() => window.__upd.build);
  const toBuild = async (page, n) => { await page.waitForFunction((b) => window.__upd && window.__upd.build === b, String(n), { timeout: 8000 }).catch(() => {}); return build(page); };
  // картинка экрана без мигания курсора
  const pic = (page) => page.evaluate(() => { window.__calc.UI.blink = true; window.__calc.text(); return document.getElementById('lcd').toDataURL(); });
  const mem = (page) => page.evaluate(() => JSON.stringify([window.__calc.mem.vars, window.__calc.mem.ans, window.__calc.mem.lists, window.__calc.mem.listAns, window.__calc.S]));
  const update = async (page, n) => { put(n); const r = await page.evaluate(() => window.__upd.check()); await page.evaluate(() => window.__hide(true)); await toBuild(page, n); return r; };

  // ---------- тот же экран после обновления; потом калькулятор работает дальше так же ----------
  {
    let n = 100;
    put(n);
    const { ctx, page, errs } = await fresh();
    await page.goto(url); await ready(page); await skip(page); await ctl(page);
    for (const [name, keys] of SCREENS) {
      await page.evaluate((k) => window.__calc.keys(k), keys);
      const a = [await pic(page), await mem(page)];
      n++;
      put(n);
      ok(await page.evaluate(() => window.__upd.check()) === n, `${name}: новая версия скачана`);
      ok(await build(page) === String(n - 1) && await pic(page) === a[0], `${name}: пока калькулятор открыт, ничего не меняется`);
      await page.evaluate(() => window.__hide(true));
      ok(await toBuild(page, n) === String(n), `${name}: свернули — включилась новая версия`);
      ok(await page.evaluate(() => window.__splash.gone() && !document.getElementById('splash') && !document.querySelector('#toast.on')), `${name}: без заставки и сообщений`);
      const b = [await pic(page), await mem(page)];
      if (!/System/.test(name)) ok(a[0] === b[0], `${name}: экран тот же`);
      else ok((await page.evaluate(() => window.__calc.text())).join('|').includes('Version ' + n), `${name}: экран тот же, номер новый`);
      ok(a[1] === b[1], `${name}: память та же`);
      if (/выключен/.test(name)) await page.evaluate(() => window.__calc.keys('AC'));
    }
    ok(!errs.length, 'без ошибок ' + errs.join('; '));
    await ctx.close();
  }

  // ---------- случайные нажатия: экран после обновления совпадает ----------
  {
    let n = 200, same = 0, kept = 0;
    const N = 12;
    let seed = Number(process.argv[2] || 7);
    const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
    put(n);
    const { ctx, page, errs } = await fresh();
    await page.goto(url); await ready(page); await skip(page); await ctl(page);
    const all = await page.evaluate(() => [...document.querySelectorAll('[data-k]')].map((e) => e.dataset.k));
    const often = ['EXE', 'EXE', 'EXIT', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'UP', 'DOWN', 'RIGHT', '1', '2', '3', 'XTT'];
    const modes = ['1', '2', '5', '7', '8', '9', 'XTT', 'LN', 'TAN', 'FRAC', '5', '2'];
    for (let i = 0; i < N; i++) {
      const ks = ['MENU', modes[i]];
      for (let j = 0; j < 250; j++) { const a = rnd() < 0.6 ? often : all; const k = a[Math.floor(rnd() * a.length)]; if (k !== 'MENU') ks.push(k); }
      await page.evaluate((k) => window.__calc.keys(k), ks.join(' '));
      const a = [await pic(page), await mem(page)];
      await update(page, ++n);
      if (await pic(page) === a[0]) same++; else console.log(`    экран другой: режим ${modes[i]}, шаг ${i}`);
      if (await mem(page) === a[1]) kept++;
    }
    ok(kept === N, `случайные нажатия: память та же (${kept} из ${N})`);
    ok(same === N, `случайные нажатия: экран тот же (${same} из ${N})`);
    ok(!errs.length, 'без ошибок ' + errs.join('; '));
    await ctx.close();
  }

  // ---------- окно настроек, Dyna Graph, длинный журнал, новая версия считает иначе ----------
  {
    put(300);
    const { ctx, page, errs } = await fresh();
    await page.goto(url); await ready(page); await skip(page); await ctl(page);
    await page.click('#more');
    await update(page, 301);
    ok(await page.isVisible('#sheet'), 'окно настроек осталось открытым');
    ok((await page.textContent('#sheet')).includes('Version 301'), 'в окне настроек «Version N»');
    ok(!/20\d\d-\d\d/.test(await page.textContent('#sheet')), 'даты сборки нет');
    await page.click('#sheet-close');

    await page.evaluate(() => window.__calc.keys('MENU 6 F5 F1 F4 F6'));
    await page.waitForTimeout(1300);
    const dyn = () => page.evaluate(() => { const d = window.__calc.UI.apps.dyna; return [d.mode, !!(d.run && d.run.playing), d.run && d.run.fi]; });
    const d0 = await dyn();
    await update(page, 302);
    ok(d0[0] === 'run' && JSON.stringify(await dyn()) === JSON.stringify(d0), 'Dyna Graph: показ продолжается ' + JSON.stringify(d0));

    await page.evaluate(() => { const c = window.__calc; c.keys('MENU 1'); for (let i = 0; i < 700; i++) c.keys('1 ADD ' + (i % 9) + ' EXE'); c.keys('OPTN F6 7 7'); });
    const a = await pic(page);
    await update(page, 303);
    ok(await pic(page) === a, 'после 2800 нажатий экран тот же');

    // «новая версия» по-другому пишет ответ: повтор не сходится — берётся сохранённая память
    const m = await mem(page);
    put(304, (h) => { const g = h.replace("e.val = v; mem.ans = v;", "e.val = R(5); mem.ans = e.val;"); if (g === h) throw new Error('не нашёл строку для подмены'); return g; });
    await page.evaluate(() => { window.__calc.keys('AC 2 MUL 4 EXE 9 9'); });
    const m2 = await mem(page);
    await page.evaluate(() => window.__upd.check()); await page.evaluate(() => window.__hide(true));
    ok(await toBuild(page, 304) === '304', 'версия с другим счётом включилась');
    await page.waitForFunction(() => window.__calc && window.__calc.UI.appId === 'run');
    await page.waitForTimeout(500);
    ok(m !== m2 && await mem(page) === m2, 'повтор не сошёлся — память сохранённая');
    ok(await page.evaluate(() => window.__calc.UI.apps.run.ed.root.join('')) === '99', 'и недописанное выражение на месте');
    ok(await page.evaluate(() => window.__splash.gone()), 'и тоже без заставки');
    ok(!errs.length, 'без ошибок ' + errs.join('; '));
    await ctx.close();
  }

  // ---------- открыли заново; без сети; старая страница из сети; обычный запуск ----------
  {
    put(400);
    const { ctx, page, errs } = await fresh();
    await page.goto(url); await ready(page); await skip(page); await ctl(page);
    await page.evaluate(() => window.__calc.keys('MENU 5 XTT SQR EXE F6 SHIFT F1 RIGHT'));
    const a = await pic(page);
    put(401);
    await page.evaluate(() => window.__upd.check());
    await page.close();
    await ctx.setOffline(true);
    const p2 = await ctx.newPage();
    await p2.goto(url); await ready(p2);
    ok(await build(p2) === '401', 'закрыли и открыли без сети — уже новая версия');
    ok(await pic(p2) === a && await p2.evaluate(() => window.__splash.gone()), 'тот же экран, без заставки');
    await p2.reload(); await ready(p2);
    ok(await p2.evaluate(() => !window.__splash.gone() && !!document.getElementById('splash')), 'следующий обычный запуск — с заставкой, как раньше');
    await skip(p2);
    await ctx.setOffline(false);
    put(399);
    await p2.evaluate(() => window.__upd.check());
    await p2.reload(); await ready(p2); await p2.waitForTimeout(500); await p2.reload(); await ready(p2);
    ok(await build(p2) === '401', 'сеть отдала старую страницу — версия не откатилась');
    ok(!errs.length, 'без ошибок ' + errs.join('; '));
    await ctx.close();
  }

  // ---------- адрес github.io общий: копии других приложений не трогаем, свои прежние убираем ----------
  {
    put(500);
    const { ctx, page } = await fresh();
    await page.goto(url + 'icon-192.png');           // тот же адрес, но калькулятор ещё не запускался
    await page.evaluate(async () => {
      for (const n of ['other-app-v1', 'graph-calc-v1']) await (await caches.open(n)).put('/other/', new Response(n));
    });
    await page.goto(url); await ready(page); await ctl(page);
    const left = await page.evaluate(async () => {
      const r = await (await caches.open('other-app-v1')).match('/other/');
      return [(await caches.keys()).includes('graph-calc-v1'), r ? await r.text() : null];
    });
    ok(left[1] === 'other-app-v1', 'офлайн-копия другого приложения осталась на месте');
    ok(left[0] === false, 'прежняя копия самого калькулятора удалена');
    await ctx.close();
  }

  // ---------- копию на устройстве стёрли: при открытии с интернетом восстанавливается сама ----------
  {
    put(600);
    const { ctx, page, errs } = await fresh();
    await page.goto(url); await ready(page); await skip(page); await ctl(page);
    const NEED = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
    const lost = () => page.evaluate(async (need) => { const o = []; for (const f of need) if (!await caches.match(f)) o.push(f); return o.join(' '); }, NEED);
    const heal = async (what) => {
      await page.reload(); await ready(page);
      for (let i = 0; i < 20 && await lost(); i++) await page.waitForTimeout(100);
      ok(await lost() === '', `${what} — копия восстановилась целиком (нет: ${await lost()})`);
    };
    await page.evaluate(async () => { for (const k of await caches.keys()) await caches.delete(k); });
    await heal('стёрли всю копию');
    await page.evaluate(async () => { for (const k of await caches.keys()) { const c = await caches.open(k); await c.delete('icon-512.png'); await c.delete('manifest.webmanifest'); } });
    await heal('стёрли часть файлов');
    await ctx.setOffline(true);
    await page.reload(); await ready(page);
    ok(await build(page) === '600', 'после восстановления открывается без сети');
    ok(!errs.length, 'без ошибок ' + errs.join('; '));
    await ctx.close();
  }

  // ---------- переход с прежней версии (дата вместо номера, плашка): настоящая страница из истории ----------
  {
    let old = null;
    try { old = ['index.html', 'sw.js'].map((f) => execSync(`git show 4b2d039:${f}`, { cwd: ROOT, maxBuffer: 1e8 })); } catch (e) { console.log('  (нет истории git — переход с версии 5 не проверен)'); }
    if (old) {
      fs.writeFileSync(path.join(SITE, 'index.html'), old[0]); fs.writeFileSync(path.join(SITE, 'sw.js'), old[1]);
      const { ctx, page, errs } = await fresh();
      await page.goto(url); await ready(page); await skip(page); await ctl(page);
      await page.evaluate(() => window.__calc.keys('MENU 1 7 MUL 6 EXE 5 STO ALPHA XTT EXE SHIFT MUL 1 COMMA 2 SHIFT DIV STO SHIFT 1 1 EXE EXIT 9 9'));
      await page.waitForTimeout(700);
      put(6); fs.copyFileSync(path.join(FROM, 'sw.js'), path.join(SITE, 'sw.js'));
      await page.evaluate(() => { window.__calc.idle(); return window.__upd.check(); });
      ok(await toBuild(page, 6) === '6', 'прежняя версия перешла на 6-ю');
      await ready(page);
      const g = await page.evaluate(() => { const c = window.__calc, r = c.UI.apps.run; return [c.UI.appId, r.hist.length, r.hist[0].val.v, c.mem.vars.A.v, c.mem.lists[0].map((x) => x.v).join(), r.ed.root.join(''), window.__splash.gone()]; });
      ok(JSON.stringify(g) === '["run",3,42,5,"1,2","99",true]', 'старые сохранения прочитаны, без заставки: ' + JSON.stringify(g));
      put(7);
      await ctl(page);
      await page.evaluate(() => window.__upd.check()); await page.evaluate(() => window.__hide(true));
      ok(await toBuild(page, 7) === '7', 'и дальше обновляется в фоне');
      ok(!errs.length, 'без ошибок ' + errs.join('; '));
      await ctx.close();
    }
  }
  await browser.close(); server.close();
  console.log(`Обновление в фоне: прошло ${pass}, не прошло ${bad}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
