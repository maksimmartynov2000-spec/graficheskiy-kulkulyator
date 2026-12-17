// Заставка: node tests/splash.js        — проверки и снимки последних кадров всех сцен (iPhone 15, iPad 11, светлая и тёмная)
//           node tests/splash.js anim N — снимки сцены N по ходу анимации (.work/sp-anim-N-*.png)
const { chromium } = require('playwright');
const path = require('path');
const { serve, ROOT, WORK } = require('./web');

const SIZES = [['iphone15', 393, 852], ['ipad11', 834, 1194], ['iphone15-land', 852, 393]];

(async () => {
  const { server, url } = await serve(ROOT);
  const browser = await chromium.launch();
  let pass = 0, fail = 0;
  const ok = (c, what) => { if (c) pass++; else { fail++; console.log('  ✗ ' + what); } };
  const page0 = async (o) => {
    const ctx = await browser.newContext({ viewport: { width: o.w, height: o.h }, colorScheme: o.dark ? 'dark' : 'light', reducedMotion: o.reduce ? 'reduce' : 'no-preference', deviceScaleFactor: 2, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(url + (o.q || ''));
    return { ctx, page, errs };
  };

  if (process.argv[2] === 'anim') {
    const n = Number(process.argv[3] || 1);
    const { ctx, page } = await page0({ w: 393, h: 852, q: '?scene=' + n });
    for (const t of [1, 2.5, 4, 5.5, 7, 9]) {
      await page.waitForTimeout(Math.max(0, t * 1000 - (await page.evaluate(() => performance.now()))));
      await page.screenshot({ path: path.join(WORK, `sp-anim-${n}-${t}.png`) });
    }
    await ctx.close(); await browser.close(); server.close();
    return;
  }

  // последние кадры: при «уменьшении движения» всё видно сразу
  for (let n = 1; n <= 6; n++) {
    for (const [name, w, h] of SIZES) {
      for (const dark of [false, true]) {
        if (name === 'iphone15-land' && dark) continue;
        const { ctx, page, errs } = await page0({ w, h, dark, reduce: true, q: '?scene=' + n });
        await page.waitForTimeout(400);
        const m = await page.evaluate(() => {
          const sp = document.getElementById('splash').getBoundingClientRect();
          const ex = document.getElementById('spEx').getBoundingClientRect();
          const bar = document.querySelector('.sp-bar').getBoundingClientRect();
          return { sp: [sp.top, sp.bottom], ex: [ex.left, ex.top, ex.right], bar: bar.bottom, kids: document.getElementById('spEx').childNodes.length,
            title: getComputedStyle(document.getElementById('spTitle')).opacity, sw: document.documentElement.scrollWidth };
        });
        const tag = `сцена ${n} ${name}${dark ? ' тёмная' : ''}`;
        ok(m.kids > 5, `${tag}: сцена нарисована`);
        ok(m.sp[0] <= 0 && m.sp[1] >= h, `${tag}: фон заставки на весь экран`);
        ok(m.ex[0] >= 0 && m.ex[2] <= w && m.bar <= h, `${tag}: всё на экране`);
        ok(m.title === '1', `${tag}: при уменьшении движения название видно сразу`);
        ok(m.sw <= w, `${tag}: нет прокрутки вбок`);
        ok(!errs.length, `${tag}: без ошибок ${errs.join('; ')}`);
        await page.screenshot({ path: path.join(WORK, `sp-${n}-${name}${dark ? '-dark' : ''}.png`) });
        await ctx.close();
      }
    }
  }

  // ни один знак не виден заранее: в начале сцены видно не больше одного-двух знаков первой строки, в конце — все
  for (let n = 1; n <= 6; n++) {
    const { ctx, page } = await page0({ w: 393, h: 852, q: '?scene=' + n });
    await page.waitForFunction(() => document.getElementById('spEx').childNodes.length > 3);
    const vis = () => page.evaluate(() => [...document.querySelectorAll('#spEx > g > text')].map((t) => +getComputedStyle(t).opacity));
    const early = await vis();
    ok(early.length > 4 && early.filter((o) => o > 0.3).length <= 2, `сцена ${n}: в начале знаки ещё скрыты (видно ${early.filter((o) => o > 0.3).length})`);
    await page.waitForTimeout(Math.max(0, 9300 - (await page.evaluate(() => performance.now()))));
    const late = await vis();
    ok(late.every((o) => o > 0.99), `сцена ${n}: к концу видны все знаки`);
    await ctx.close();
  }

  // время: при обычной анимации держится 10 секунд, потом исчезает; сцена не повторяется два раза подряд
  {
    const { ctx, page, errs } = await page0({ w: 393, h: 852 });
    await page.waitForTimeout(9000);
    ok(await page.evaluate(() => !!document.getElementById('splash') && !window.__splash.gone()), 'через 9 с заставка ещё на экране');
    await page.waitForTimeout(2500);
    ok(await page.evaluate(() => !document.getElementById('splash') && window.__splash.gone()), 'через 11,5 с заставка убрана');
    const seen = [];
    for (let i = 0; i < 8; i++) {
      await page.reload();
      seen.push(await page.evaluate(() => document.getElementById('spEx').dataset.scene));
    }
    ok(seen.every((s, i) => !i || s !== seen[i - 1]), 'сцена не повторяется подряд: ' + seen.join(', '));
    ok(new Set(seen).size >= 3, 'сцены меняются');
    ok(!errs.length, 'без ошибок ' + errs.join('; '));
    await ctx.close();
  }
  await browser.close(); server.close();
  console.log(`Заставка: прошло ${pass}, не прошло ${fail}`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
