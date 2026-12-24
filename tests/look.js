// Клавиши и надписи: node tests/look.js [папка сайта] — без папки проверяется этот репозиторий.
// Степени на клавишах подняты; надписи над клавишами целиком и не мельче порога; блоки корпуса выровнены; планшет стоя занят весь.
const { chromium } = require('playwright');
const path = require('path');
const { serve, ROOT, WORK } = require('./web');
const site = path.resolve(process.argv[2] || ROOT), tag = process.argv[2] ? 'before' : 'after';

// [имя, ширина, высота, надпись над клавишей не мельче]
const SIZES = [
  ['s320', 320, 568, 8.5], ['s360', 360, 640, 9], ['iphone15', 393, 852, 10], ['iphone15-safari', 393, 659, 9], ['iphone15-land', 852, 393, 9.5],
  ['ipadmini', 744, 1133, 14], ['ipad11', 834, 1194, 14], ['ipad11-land', 1194, 834, 14], ['desk', 1440, 900, 16], ['desk-hd', 1920, 1080, 18], ['laptop', 1280, 640, 11]
];
// ширина экрана калькулятора и клавиши log в версии 6: экран не меньше 95 % от неё, клавиши правого блока шире
const V6 = { ipadmini: [596, 96], ipad11: [628, 101], 'ipad11-land': [633, 72], desk: [763, 89], 'desk-hd': [1010, 122] };
(async () => {
  const { server, url } = await serve(site);
  const browser = await chromium.launch();
  let pass = 0, bad = 0;
  const ok = (c, what) => { if (c) pass++; else { bad++; console.log('  ✗ ' + what); } };
  await Promise.all(SIZES.map(async ([name, w, h, minLg]) => {
    for (const scheme of ['light', 'dark']) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 2, serviceWorkers: 'block' });
      const page = await ctx.newPage();
      await page.goto(url);
      await page.waitForFunction(() => window.__calc && document.querySelector('.calc.ready'));
      await page.evaluate(() => { window.__splash.skip(); window.__calc.keys('MENU 5 XTT SQR SUB 2 EXE F6 SHIFT F5'); });
      await page.waitForTimeout(100);
      await page.screenshot({ path: path.join(WORK, `look-${tag}-${name}-${scheme}.png`) });
      if (scheme === 'light') {
        const m = await page.evaluate(() => {
          const box = (el) => el.getBoundingClientRect();
          const ink = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
          const sup = ['SQR', 'EXP', 'AC'].map((k) => {
            const s = document.querySelector(`[data-k="${k}"] sup`), r = document.createRange();
            r.selectNode(s.previousSibling);
            const a = r.getBoundingClientRect(), b = ink(s);
            return (a.top + a.bottom - b.top - b.bottom) / 2 / a.height;       // насколько центр степени выше центра основания
          });
          const cut = [], over = [];
          for (const lg of document.querySelectorAll('.lg')) {
            const L = box(lg), kc = box(lg.parentElement), hid = getComputedStyle(lg).overflow !== 'visible';
            for (const s of lg.querySelectorAll('sup')) if (hid && box(s).top < L.top - 0.5) cut.push(lg.textContent);
            for (const s of lg.children) if (s.textContent && (box(s).left < kc.left - 0.6 || box(s).right > kc.right + 0.6)) over.push(lg.textContent);
            const [a, b] = lg.children;
            if (a && b && a.textContent && b.textContent && box(a).right > box(b).left + 0.5) over.push(lg.textContent);
          }
          // степень над клавишей не залезает на клавишу сверху
          const keys = [...document.querySelectorAll('.key')].map(box);
          const hit = [...document.querySelectorAll('.lg sup')].filter((s) => { const b = box(s); return keys.some((k) => b.top + b.height * 0.2 < k.bottom && b.bottom > k.top && b.left < k.right && b.right > k.left); }).length;
          const tight = [...document.querySelectorAll('.key')].filter((k) => !k.querySelector('svg') && ink(k).width > box(k).width * 0.88).map((k) => k.textContent);
          const R = (q) => box(document.querySelector(q));
          const bottom = (sel) => Math.max(...[...document.querySelectorAll(sel + ' .key')].map((e) => box(e).bottom));
          const calc = R('#calc');
          return {
            sup, cut, over, hit, tight, pad: R('.dpad').width / R('.dpad').height, lg: Math.min(...[...document.querySelectorAll('.lg span')].filter((e) => e.textContent).map((e) => parseFloat(getComputedStyle(e).fontSize))),
            low: [bottom('.left'), bottom('.right')], cw: calc.width, ch: calc.height,
            key: (() => { const b = R('[data-k="LOG"]'); return [b.width, b.height]; })(), lcd: R('#lcd').width
          };
        });
        console.log(`  ${name}: надписи от ${m.lg.toFixed(1)} px, клавиша log ${m.key.map((x) => x.toFixed(0)).join('×')}, экран ${m.lcd.toFixed(0)}`);
        ok(m.sup.every((x) => x > 0.15), `${name}: степени на клавишах подняты (${m.sup.map((x) => x.toFixed(2))})`);
        ok(!m.cut.length, `${name}: степени над клавишами не срезаны: ${m.cut.join(' ')}`);
        ok(!m.over.length && !m.hit, `${name}: надписи не вылезают и не наезжают: ${m.over.join(' ')} ${m.hit}`);
        ok(m.pad > 1.02, `${name}: крестовина не вытянута вверх (${m.pad.toFixed(2)})`);
        ok(!m.tight.length, `${name}: слова на клавишах не касаются краёв: ${m.tight.join(' ')}`);
        ok(m.lg >= minLg, `${name}: надписи не мельче ${minLg} px (${m.lg.toFixed(1)})`);
        if (w > h) ok(Math.abs(m.low[0] - m.low[1]) < 2.5, `${name}: низ блоков совпадает (${m.low.map((x) => x.toFixed(0))})`);
        if (V6[name]) {
          ok(m.lcd >= V6[name][0] * 0.95, `${name}: экран не меньше 95 % от версии 6 (${m.lcd.toFixed(0)} из ${V6[name][0]})`);
          ok(m.key[0] > V6[name][1] + 2, `${name}: клавиши правого блока шире, чем в версии 6 (${m.key[0].toFixed(0)} и ${V6[name][1]})`);
        }
        if (/^(ipad11-land|desk|desk-hd)$/.test(name)) ok(m.ch > h - 2, `${name}: корпус во всю высоту (${m.ch.toFixed(0)} из ${h})`);
        if (/^ipad(mini|11)$/.test(name)) ok(m.cw > w - 2 && m.key[1] >= 51, `${name}: корпус во всю ширину, клавиши выше (${m.cw.toFixed(0)}, ${m.key[1].toFixed(0)})`);
      }
      await ctx.close();
    }
  }));
  await browser.close(); server.close();
  console.log(`Клавиши и надписи: прошло ${pass}, не прошло ${bad}`);
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
