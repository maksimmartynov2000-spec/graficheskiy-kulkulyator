// Сверка с официальной инструкцией Casio (fx-CG10/CG20 Software User's Guide): порядок нажатий и надписи на экране.
// Каждая проверка — [страница инструкции, что проверяем, нажатия, чего ждём]. Ждём: строка — она есть на экране;
// '!строка' — её нет; функция — проверка внутри страницы. Перед каждой проверкой память калькулятора чистая.
//   node tests/manual.js [часть названия]   |   SITE=папка SHOW=1 node tests/manual.js — проверить другую сборку (на версии 7 не должна проходить ни одна)
const { open } = require('./web');
const L = [];
const t = (page, what, keys, ...want) => L.push({ page, what, keys, want });
const ans = (x, eps) => `(() => { const a = window.__calc.mem.ans; return a && Math.abs(a.v - (${x})) <= ${eps || 1e-9} * Math.max(1, Math.abs(${x})); })()`;

require('./manual-list')(t, ans);

(async () => {
  const only = process.argv[2], list = L.filter((x) => !only || (x.page + ' ' + x.what).includes(only));
  let pass = 0, bad = 0;
  const work = async (part) => {
    const c = await open({ w: 393, h: 852, dpr: 1 });
    for (const x of part) {
      await c.page.evaluate(() => window.__calc.wipe());
      await c.page.reload();
      await c.page.waitForFunction(() => window.__calc && document.querySelector('.calc.ready'));
      await c.page.evaluate(() => window.__splash && window.__splash.skip());
      let scr = '';
      const miss = [];
      try {
        await c.keys(x.keys);
        scr = (await c.text()).join(' | ');
        for (const w of x.want) {
          const ok = w[0] === '!' ? !scr.includes(w.slice(1)) : w.startsWith('(()') ? await c.page.evaluate(w) : scr.includes(w);
          if (!ok) miss.push(w);
        }
      } catch (e) { miss.push(String(e).split('\n')[0]); }
      if (miss.length) { bad++; console.log(`  ✗ ${x.page} ${x.what}: нет «${miss.join('», «')}»\n      экран: ${scr}`); } else { pass++; if (process.env.SHOW) console.log(`  ✓ ${x.page} ${x.what}`); }
    }
    if (c.errs.length) { bad++; console.log('  ✗ ошибки страницы: ' + c.errs.slice(0, 3).join('; ')); }
    await c.close();
  };
  const n = 3;
  await Promise.all(Array.from({ length: n }, (_, i) => work(list.filter((_, k) => k % n === i))));
  console.log(`Сверка с инструкцией: прошло ${pass}, не прошло ${bad}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
