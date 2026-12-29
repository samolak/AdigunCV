// Plays every mission in a real browser. Run: node lms/tests/check.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), shots = process.argv[2];
const F = 'forward()\n', S = [F + F + F, F + F + 'right()\n' + F + F + 'left()\n' + F, F + F + 'collect()\nright()\n' + F + F + 'collect()\nright()\n' + F + F,
  'for i in range(5):\n    forward()\n    collect()\nforward()', 'steps = 4\nforward(steps)\ncollect()\nright()\nforward(steps)', 'for i in range(7):\n    forward()\n    if on_pearl():\n        collect()',
  'def stair():\n    forward()\n    right()\n    forward()\n    left()\n    collect()\nfor i in range(3):\n    stair()\nforward()', 'while path_clear():\n    forward()\nright()\nwhile path_clear():\n    forward()',
  'def count_pearls(bag):\n    total = 0\n    for n in bag:\n        total = total + n\n    return total', 'def reply(message):\n    message = message.lower()\n    if "hello" in message:\n        return "Hi, I am Pip!"\n    elif "pearl" in message:\n        return "In the lagoon"\n    return "I don\'t know yet"',
  '<h1>A</h1><p>b</p><ul><li>1</li><li>2</li><li>3</li></ul>', '<style>body{background:red}h1{color:blue}.card{border-radius:9px}</style><h1>x</h1>'];
const BAD = [[0, 'forwrd()', /Did you mean "forward"/], [0, 'forward', /brackets/], [0, 'forward(9)', /Bonk/], [0, 'while True:\n    x = 1', /never seems to stop/], [0, 'while True:\n    left()', /never seems to stop/], [3, 'for i in range(5)\n    forward()', /colon/], [3, 'for i in range(5):\nforward()', /four spaces/], [0, 'forward(', /pairs/], [2, 'collect()', /no pearl/], [0, '', /did not move/], [3, (F + 'collect()\n').repeat(5) + F, /using "for"/], [8, 'x = 1', /count_pearls/], [9, 'def reply(m):\n    if 1: return "Hi"', /PEARL/], [11, '<h1>x</h1>', /background/]];
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!f.startsWith(root) || !fs.existsSync(f)) return r.writeHead(404).end(); r.setHeader('content-type', { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }[path.extname(f)] || 'text/plain'); if (process.env.NOEVAL && f.endsWith('html')) r.setHeader('content-security-policy', "script-src 'self' 'unsafe-inline'"); r.end(fs.readFileSync(f)); }).listen(0);
  const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 850 } });
  let fails = 0; const ok = (c, t) => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', t); };
  p.on('pageerror', e => ok(false, 'page error ' + e.message));
  await p.goto(url);
  for (let i = 0; i < S.length; i++) { const r = await p.evaluate(async ([i, c]) => { const r = await judge(MISSIONS[i], c), s = await judge(MISSIONS[i], MISSIONS[i].start); return [r.ok, r.neat, r.why, s.ok]; }, [i, S[i]]); ok(r[0] && r[1] !== false, `mission ${i + 1} solvable within par ${JSON.stringify(r)}`); ok(!r[3], `mission ${i + 1} starter is not already solved`); }
  for (const [i, c, re] of BAD) { const t = await p.evaluate(async ([i, c]) => { const r = await judge(MISSIONS[i], c); return r.ok ? 'PASSED' : explain(r.why, c); }, [i, c]); ok(re.test(t), JSON.stringify(c.slice(0, 40)) + ' -> ' + t); }
  // Mission 4 with blocks only, the way a seven-year-old would do it
  await p.goto(url + '#mission-4'); const tap = t => p.click(`.blocks button:text-is("${t}")`);
  await tap('for i in range(3):'); await tap('forward()'); await tap('collect()'); await p.click('#out-step'); await tap('forward()');
  await p.locator('#code').evaluate(t => { const i = t.value.indexOf('3'); t.focus(); t.setSelectionRange(i, i + 1); }); await p.keyboard.type('5');
  await p.click('#run'); await p.waitForSelector('#next a', { timeout: 15000 }); ok(true, 'mission 4 solved by tapping blocks');
  if (shots) await p.screenshot({ path: shots + '/m4.png' });
  await p.goto(url + '#teacher'); await p.click('#one'); ok(/one-on-one session/.test(await p.inputValue('#note')), 'one-on-one added to note');
  for (const w of [1280, 390]) for (const h of ['home', 'mission-6', 'mission-12', 'course', 'teacher']) { await p.setViewportSize({ width: w, height: 850 }); await p.goto(url + '#' + h); await p.waitForTimeout(250); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${h} fits ${w}px`); if (shots) await p.screenshot({ path: `${shots}/${h}-${w}.png` }); }
  await b.close(); srv.close(); console.log(fails ? fails + ' failed' : 'all passed'); process.exit(fails ? 1 : 0);
})();
