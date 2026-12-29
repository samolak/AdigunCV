{
const view = document.getElementById('view'), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
let save = { code: {}, done: {} };
try { save = { ...save, ...JSON.parse(localStorage.getItem('pip') || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem('pip', JSON.stringify(save)); } catch {} };
let token = 0; // stops an old animation when the learner runs again or leaves

function home() {
  const next = Math.max(0, MISSIONS.findIndex((_, i) => !save.done[i]));
  view.innerHTML = `<section class="hero band"><svg viewBox="0 0 1200 480" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
  <path d="M0 330Q300 280 620 340T1200 290V480H0z" fill="#1fa9b8" opacity=".55"/><path d="M0 410Q340 360 700 415T1200 380V480H0z" fill="#0b7f93" opacity=".55"/>
  <path d="M800 480Q850 370 1010 372 1150 372 1200 430V480z" fill="#ffd98a"/><path d="M930 480Q1010 420 1200 446V480z" fill="#e9b45c"/>
  <path d="M1086 392Q1070 250 1122 150l12 4Q1096 260 1112 392z" fill="#8a5a35"/><g fill="#2f9a58"><path d="M1126 152Q1040 90 970 150q80-20 156 10z"/><path d="M1126 152Q1090 60 1010 60q70 30 112 98z"/><path d="M1126 152Q1160 60 1210 70q-50 30-80 90z"/><path d="M1126 152Q1200 120 1220 200q-40-50-96-40z"/></g>
  <g fill="none" stroke="#eafffb" stroke-width="5" stroke-linecap="round" opacity=".7"><path d="M560 120q20-14 40 0t40 0"/><path d="M700 400q20-14 40 0t40 0"/><path d="M930 90q20-14 40 0"/></g>
  <use href="#pip" x="640" y="120" width="290" height="290" transform="rotate(-14 785 265)"/>
  <g fill="#fff8f0" stroke="#e6b9a6" stroke-width="3"><circle cx="985" cy="238" r="17"/><circle cx="1035" cy="290" r="13"/><circle cx="600" cy="390" r="12"/></g></svg>
  <div><h1>Swim, code, build with Pip</h1><p>Guide a turtle with real Python, then make your own web pages.</p><a class="go" href="#mission-${next + 1}">${next ? 'Keep going' : 'Start mission 1'}</a></div></section>
  <section class="band tracks">${TRACKS.map((t, k) => `<div><h2>${t.name}</h2><p>${t.age}. ${t.how}.</p><ol>${MISSIONS.map((m, i) => m.track !== k ? '' : `<li><a href="#mission-${i + 1}"><b>${i + 1}</b><span>${m.title}<br><small>${m.idea}</small></span><small>${save.done[i] ? save.done[i] > 1 ? 'Done, neat' : 'Done' : ''}</small></a></li>`).join('')}</ol></div>`).join('')}</section>
  <div class="band" style="padding-top:0"><p class="note">Every mission is open in this preview. Progress is saved in this browser only.</p></div>`;
}

function course() {
  view.innerHTML = `<div class="band"><h1>Three levels, ten weeks each</h1><p>Each week has three short missions, one thing to make, and one 30-minute group session. Learners start at the level that fits them, and age is only a guide.</p></div>` +
  COURSE.map((c, i) => `<section class="band ${i % 2 ? '' : 'sandy'}"><h2>${TRACKS[i].name}, ${TRACKS[i].age.toLowerCase()}</h2><p>${c.intro}</p><ol class="weeks">${c.weeks.map((w, n) => `<li><b>Week ${n + 1}</b><h3>${w[0]}</h3><span>${w[1]}</span><span>Make: ${w[2]}</span></li>`).join('')}</ol></section>`).join('');
}

function draw(rows) {
  const w = readMap(rows), S = 80, xy = k => k.split(',').map(n => n * S + S / 2);
  let s = `<svg class="map" viewBox="0 0 ${w.w * S} ${w.h * S}" role="img" aria-label="Lagoon ${w.w} squares wide and ${w.h} high">`;
  for (let r = 0; r < w.h; r++) for (let c = 0; c < w.w; c++) s += w.rocks.has(r + ',' + c) ? '' : `<rect x="${c * S + 2}" y="${r * S + 2}" width="${S - 4}" height="${S - 4}" rx="14" fill="${(r + c) % 2 ? '#c9f5f1' : '#b2ecea'}"/>`;
  for (const k of w.rocks) { const [y, x] = xy(k); s += `<path d="M${x - 32} ${y + 26}q-6-34 18-46 22-14 38 8 16 18 8 38z" fill="#3b6f7d"/><path d="M${x - 14} ${y - 20}q22-14 38 8-18-6-26 6-10-10-12-14z" fill="#6fa3ad"/>`; }
  { const [y, x] = xy(w.nest); s += `<ellipse cx="${x}" cy="${y + 8}" rx="32" ry="24" fill="#e9b45c"/><ellipse cx="${x}" cy="${y + 4}" rx="30" ry="20" fill="#ffe3a1"/><path d="M${x} ${y + 6}v-36" stroke="#8a5a35" stroke-width="4"/><path d="M${x + 1} ${y - 31}l24 9-24 9z" fill="#d23a33"/>`; }
  for (const k of w.pearls) { const [y, x] = xy(k); s += `<g data-p="${k}"><circle cx="${x}" cy="${y}" r="14" fill="#fffaf3" stroke="#d99c86" stroke-width="3"/><circle cx="${x - 4}" cy="${y - 5}" r="4" fill="#fff"/></g>`; }
  return s + `<g id="pipg" style="transform:translate(${w.c * S + 40}px,${w.r * S + 40}px) rotate(0deg)"><use href="#pip" x="-36" y="-36" width="72" height="72"/></g></svg>`;
}
const wait = ms => new Promise(r => setTimeout(r, ms));
async function play(run, my) {
  const box = document.getElementById('map'); box.innerHTML = draw(run.rows);
  const p = document.getElementById('pipg'), w = readMap(run.rows); let { r, c } = w, a = 0;
  const put = (dy = 0, dx = 0) => { p.style.transform = `translate(${(c + dx) * 80 + 40}px,${(r + dy) * 80 + 40}px) rotate(${a}deg)`; };
  await wait(150);
  for (const e of run.events) {
    if (my !== token) return;
    if (e.t === 'move') { r = e.r; c = e.c; put(); }
    if (e.t === 'turn') { a += e.s * 90; put(); }
    if (e.t === 'collect') box.querySelector(`[data-p="${e.k}"]`)?.classList.add('gone');
    if (e.t === 'bump') { const [y, x] = DIRS[((a / 90) % 4 + 4) % 4]; put(y * .25, x * .25); await wait(200); put(); }
    await wait(330);
  }
}

function mission(i) {
  const m = MISSIONS[i], web = m.kind === 'web';
  view.innerHTML = `<div class="band"><div class="crumb"><div><h1>${m.title}</h1><p class="meta">Mission ${i + 1}, ${TRACKS[m.track].name}. New idea: ${m.idea}.</p></div><div class="row"><a href="#home">All missions</a></div></div>
  <div class="lab"><div><p style="margin:0">${esc(m.story)}</p><div class="stage"><div id="map">${web ? '<iframe id="page" sandbox="" title="Your page"></iframe>' : m.maps ? draw(m.maps[0]) : ''}</div><pre class="out" id="out">${m.kind === 'text' ? 'What your code prints will show here.' : ''}</pre></div>
  <div class="coach"><svg aria-hidden="true"><use href="#pip"/></svg><div><p id="say" role="status"></p><div class="row"><button id="hint">Give me a hint</button></div></div></div><p class="note" style="margin:0">Pip the coach uses ready-made hints in this demo. The full version would use a supervised AI tutor.</p></div>
  <div><div class="row blocks" aria-label="Code blocks">${m.blocks.map((b, n) => `<button data-b="${n}">${esc(b.trim())}</button>`).join('')}</div>
  <div class="ed"><pre id="nums" aria-hidden="true"></pre><textarea id="code" aria-label="Your code. Press Escape then Tab to leave." spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off"></textarea></div>
  <div class="row"><button id="run" class="go">${web ? 'Check my page' : 'Run'}</button><button id="undo">Undo</button>${web ? '' : '<button id="out-step">Step out</button>'}<button id="reset">Start again</button></div><div id="next"></div></div></div></div>`;
  const $ = id => document.getElementById(id), ta = $('code'); let past = [], hint = 0, free = false;
  const say = (t, good) => { $('say').innerHTML = good ? `<strong>${esc(t)}</strong>` : esc(t); };
  const nums = bad => { const n = ta.value.split('\n').length; $('nums').innerHTML = Array.from({ length: n }, (_, k) => k + 1 === bad ? `<b>${k + 1}</b>` : k + 1 + '\n').join(''); ta.style.height = Math.max(n, 7) * 26 + 32 + 'px'; };
  const show = () => { if (web) $('page').srcdoc = ta.value; };
  const changed = () => { save.code[i] = ta.value; keep(); nums(); show(); };
  const snap = () => { if (past.at(-1) !== ta.value) past.push(ta.value); if (past.length > 200) past.shift(); };
  const set = (v, pos = v.length) => { ta.value = v; ta.setSelectionRange(pos, pos); changed(); };
  const lineAt = () => { const v = ta.value, p = ta.selectionStart, a = v.lastIndexOf('\n', p - 1) + 1, z = v.indexOf('\n', p); return [a, z < 0 ? v.length : z]; };
  ta.value = save.code[i] ?? m.start; ta.setSelectionRange(ta.value.length, ta.value.length); nums(); show();
  say(web ? 'Your page updates as you type. Press Check my page when you think it is ready.' : m.track ? 'Press Run whenever you like. Mistakes are how we find out what to change.' : 'Tap a block to add it, then press Run. You can change your code as often as you like.');
  ta.addEventListener('beforeinput', snap); ta.addEventListener('input', changed); ta.addEventListener('blur', () => { free = false; });
  ta.addEventListener('keydown', e => {
    if (e.key === 'Escape') { free = true; return; }
    const v = ta.value, p = ta.selectionStart, q = ta.selectionEnd, [a] = lineAt();
    if (e.key === 'Tab' && !free) {
      e.preventDefault(); snap();
      if (e.shiftKey) { const n = v.slice(a).match(/^ {0,4}/)[0].length; set(v.slice(0, a) + v.slice(a + n), Math.max(a, p - n)); } else set(v.slice(0, p) + '    ' + v.slice(q), p + 4);
    }
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault(); if (e.ctrlKey || e.metaKey) return $('run').click();
      snap(); const l = v.slice(a, p), ind = l.match(/^ */)[0] + (!web && l.trimEnd().endsWith(':') ? '    ' : ''); set(v.slice(0, p) + '\n' + ind + v.slice(q), p + 1 + ind.length);
    }
  });
  view.querySelectorAll('[data-b]').forEach(b => b.onclick = () => {
    snap(); const t = m.blocks[b.dataset.b], v = ta.value, [a, z] = lineAt(), l = v.slice(a, z);
    if (i === 11) { const p = ta.selectionStart; set(v.slice(0, p) + t + ' ' + v.slice(ta.selectionEnd), p + t.length + 1); }
    else if (!l.trim()) { // an empty line takes the block; at the left edge it joins an open block above
      const above = v.slice(0, a).trimEnd().split('\n').pop(), ind = l || (!web && above.endsWith(':') ? above.match(/^ */)[0] + '    ' : '');
      set(v.slice(0, a) + ind + t + v.slice(z), a + ind.length + t.length);
    } else { const ind = web ? '' : l.match(/^ */)[0] + (l.trimEnd().endsWith(':') ? '    ' : ''); set(v.slice(0, z) + '\n' + ind + t + v.slice(z), z + 1 + ind.length + t.length); }
    ta.focus({ preventScroll: true });
  });
  if (!web) $('out-step').onclick = () => {
    snap(); const v = ta.value, [a, z] = lineAt(), l = v.slice(a, z), less = l.match(/^ */)[0].slice(4);
    if (l.trim()) set(v.slice(0, z) + '\n' + less + v.slice(z), z + 1 + less.length); else set(v.slice(0, a) + less + v.slice(z), a + less.length);
    ta.focus({ preventScroll: true });
  };
  $('undo').onclick = () => { if (past.length) set(past.pop()); };
  $('reset').onclick = () => { snap(); set(m.start); if (m.maps) { token++; $('map').innerHTML = draw(m.maps[0]); $('run').disabled = false; } $('next').innerHTML = ''; };
  $('hint').onclick = () => { say(m.hints[hint % 3]); hint++; $('hint').textContent = hint % 3 ? 'Another hint' : 'Show hints again'; };
  $('run').onclick = async () => {
    const my = ++token, code = ta.value; $('run').disabled = true; $('next').innerHTML = ''; nums(); say(web ? 'Checking...' : 'Here we go!');
    if (!web) $('out').textContent = '';
    const r = await judge(m, code);
    for (const run of r.runs) { if (my !== token) return; await play(run, my); if (r.runs.length > 1) await wait(350); }
    if (my !== token) return;
    $('run').disabled = false; if (!web) $('out').textContent = r.out;
    if (!r.ok) { nums(r.why.line); return say(explain(r.why, code)); }
    save.done[i] = Math.max(save.done[i] || 0, r.neat ? 2 : 1); keep();
    say('You did it! ' + (web ? 'Your page has everything. Now make it even more yours.' : r.neat ? 'That is neat, short code too.' : `Challenge: can you do it in ${m.par} lines or fewer?`), true);
    $('next').innerHTML = i + 1 < MISSIONS.length ? `<a class="go" href="#mission-${i + 2}">Next: ${MISSIONS[i + 1].title}</a>` : '<a class="go" href="#home">Back to the lagoon</a>';
  };
}

function route(e) {
  token++; const h = location.hash.slice(1), k = h.match(/^mission-(\d+)$/);
  if (k && MISSIONS[k[1] - 1]) mission(k[1] - 1); else if (h === 'course') course(); else if (h === 'teacher') teacherView(view); else home();
  document.querySelectorAll('nav a').forEach(a => { const p = a.hash.slice(1); (p === h || p === 'home' && !['course', 'teacher'].includes(h)) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (e) { scrollTo(0, 0); view.focus({ preventScroll: true }); }
}
addEventListener('hashchange', route); route();
}
