// Runs learner Python with Skulpt. World calls are recorded, then app.js animates them.
const canEval = (() => { try { return (0, eval)('1'); } catch { return 0; } })(), realEval = window.eval;
// Pages that forbid eval but allow inline scripts: run Skulpt's compiled code through a script tag.
const tagEval = src => {
  const s = document.createElement('script'), i = src.trimEnd().lastIndexOf('\n');
  s.textContent = src.slice(0, i) + '\nwindow.__sk=' + src.slice(i + 1); document.head.append(s); s.remove(); return window.__sk;
};
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const stripPy = c => c.replace(/("|')(?:\\.|(?!\1).)*\1/g, '""').replace(/#.*/g, '');
const countLines = c => c.split('\n').filter(l => l.replace(/#.*/, '').trim()).length;

function readMap(rows) {
  const w = { h: rows.length, w: rows[0].length, rocks: new Set(), pearls: new Set(), r: 0, c: 0, d: 0 };
  rows.forEach((s, r) => [...s].forEach((ch, c) => {
    const k = r + ',' + c;
    if (ch === '#') w.rocks.add(k); if (ch === 'o') w.pearls.add(k); if (ch === 'N') w.nest = k; if (ch === '>') { w.r = r; w.c = c; }
  }));
  return w;
}

async function runPython(code, world) {
  const events = []; let out = '';
  const push = e => { events.push(e); if (events.length > 300) fail('TooLong'); };
  const fail = m => { throw new Sk.builtin.RuntimeError('PIP:' + m); };
  const ahead = () => { const [y, x] = DIRS[world.d], r = world.r + y, c = world.c + x; return { r, c, ok: r >= 0 && c >= 0 && r < world.h && c < world.w && !world.rocks.has(r + ',' + c) }; };
  const names = ['forward', 'left', 'right', 'collect', 'on_pearl', 'path_clear'];
  const def = (n, f) => { Sk.builtins[n] = new Sk.builtin.func(f); };
  names.forEach(n => delete Sk.builtins[n]);
  if (world) {
    def('forward', n => {
      const k = n === undefined ? 1 : Sk.ffi.remapToJs(n);
      if (!Number.isInteger(k) || k < 0) fail('Number');
      for (let i = 0; i < k; i++) { const a = ahead(); if (!a.ok) { push({ t: 'bump' }); fail('Bump'); } world.r = a.r; world.c = a.c; push({ t: 'move', r: a.r, c: a.c }); }
      return Sk.builtin.none.none$;
    });
    const turn = s => () => { world.d = (world.d + s + 4) % 4; push({ t: 'turn', s }); return Sk.builtin.none.none$; };
    def('left', turn(-1)); def('right', turn(1));
    def('collect', () => { const k = world.r + ',' + world.c; if (!world.pearls.delete(k)) fail('NoPearl'); push({ t: 'collect', k }); return Sk.builtin.none.none$; });
    def('on_pearl', () => new Sk.builtin.bool(world.pearls.has(world.r + ',' + world.c)));
    def('path_clear', () => new Sk.builtin.bool(ahead().ok));
  }
  Sk.configure({
    output: s => { if (out.length < 20000) out += s; }, __future__: Sk.python3, execLimit: 2000,
    read: f => { const x = Sk.builtinFiles?.files[f]; if (x === undefined) throw 'File not found: ' + f; return x; },
    inputfun: () => '', inputfunTakesPrompt: true,
  });
  Sk.execStart = Date.now();
  if (!canEval) window.eval = tagEval;
  try {
    await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, code + '\n', true));
    return { events, out };
  } catch (e) {
    const msg = String(e), line = e.traceback?.[0]?.lineno ?? +(msg.match(/on line (\d+)/) || [])[1];
    const kind = (msg.match(/PIP:(\w+)/) || [])[1] || (/TimeLimit/.test(msg) ? 'TooLong' : msg.split(':')[0]);
    return { events, out, error: { kind, msg: msg.replace(/ on line \d+$/, ''), line: line || null } };
  } finally { window.eval = realEval; }
}

// Returns { ok, runs, why, line, out, neat }. why is a code that coach.js turns into words.
async function judge(m, code) {
  const bare = stripPy(code), res = { ok: false, runs: [], out: '' };
  if (m.kind === 'web') {
    const doc = new DOMParser().parseFromString(code, 'text/html');
    const css = sel => [...[...doc.querySelectorAll('style')].map(s => s.textContent).join('\n').replace(/\/\*[^]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(r => r[1].split(',').some(s => s.trim() === sel)).map(r => r[2]).join(';');
    const miss = m.checks.filter(c => !c[1](doc, css)).map(c => c[0]);
    return { ...res, ok: !miss.length, why: miss.length ? { k: 'Web', miss } : null };
  }
  const lazy = bare.split('\n').findIndex(l => /^\s*(forward|left|right|collect|stair)\s*$/.test(l));
  if (m.kind === 'text') {
    const n = code.split('\n').length, r = await runPython(code);
    res.out = r.out;
    if (r.error) return { ...res, why: { k: r.error.kind, ...r.error } };
    for (const [call, want] of m.tests) {
      const t = await runPython(code + '\nprint("\\x01" + str(' + call + '))');
      if (t.error) return { ...res, why: { k: t.error.kind, ...t.error, line: t.error.line <= n ? t.error.line : null } };
      const got = t.out.slice(t.out.lastIndexOf('\x01') + 1, -1);
      if (want instanceof RegExp ? !want.test(got) : got !== String(want)) return { ...res, why: { k: 'Test', call, got } };
    }
  } else for (const rows of m.maps) {
    const world = readMap(rows), r = await runPython(code, world);
    res.runs.push({ rows, events: r.events }); res.out = r.out;
    if (r.error) return { ...res, why: { k: r.error.kind, ...r.error } };
    if (lazy >= 0) return { ...res, why: { k: 'NoBrackets', line: lazy + 1 } };
    if (world.pearls.size) return { ...res, why: { k: 'PearlsLeft', n: world.pearls.size } };
    if (world.r + ',' + world.c !== world.nest) return { ...res, why: { k: 'NotHome', still: !r.events.length } };
  }
  const miss = (m.need || []).find(w => w === '=' ? !/\w\s*=\s*\w/.test(bare) : !new RegExp('\\b' + w + '\\b').test(bare));
  if (miss) return { ...res, why: { k: 'Need', word: miss } };
  return { ...res, ok: true, neat: countLines(code) <= m.par };
}
