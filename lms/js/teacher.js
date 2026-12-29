// Invented learners. [name, age, mission index, tries on it, days since last visit, minutes this week]
const LEARNERS = [['Ada',7,1,2,0,42],['Bolu',8,3,9,1,55],['Chloe',7,0,1,8,0],['Daniel',9,3,3,1,38],['Efe',8,2,2,0,47],['Farah',9,3,1,2,33],['Grace',7,1,4,3,21],['Hugo',10,5,11,0,64],['Imani',11,6,2,1,51],['Jonah',10,4,1,0,29],['Kemi',12,7,3,0,72],['Leo',11,5,2,9,0],['Maya',12,6,7,1,58],['Noah',10,4,3,2,26],['Ola',11,7,2,1,44],['Priya',13,8,2,0,66],['Quinn',14,9,3,1,49],['Ruth',13,10,1,0,53],['Sam',15,11,2,2,61],['Tobi',13,8,1,3,24]]
  .map(([name, age, m, tries, days, mins]) => ({ name, age, m, tries, days, mins, state: days >= 5 ? 'quiet' : tries >= 6 ? 'stuck' : 'ok' }));
const STATE = { stuck: 'Stuck', quiet: 'Gone quiet', ok: 'On track' };
const STUCK = {
  Bolu: ['The last forward() is inside the loop, so Pip skips every second pearl.', 'for i in range(5):\n    forward()\n    collect()\n    forward()'],
  Hugo: ['collect() runs on every square because it is not under an if.', 'for i in range(7):\n    forward()\n    collect()'],
  Maya: ['The stair ends with Pip facing down, so the second stair goes the wrong way.', 'def stair():\n    forward()\n    right()\n    forward()\n    collect()'],
};
const seen = d => d === 0 ? 'today' : d === 1 ? 'yesterday' : d + ' days ago';
function draftNote(k) {
  const m = MISSIONS[k.m], prev = MISSIONS.filter((x, i) => x.track === m.track && i < k.m).map(x => x.idea.toLowerCase());
  const done = prev.length ? `So far ${k.name} has covered ${prev.join(', ')}.` : `${k.name} is on the first mission of this level.`;
  const now = { stuck: `"${m.title}" is proving tricky, with ${k.tries} tries so far. That is normal for this topic, and the persistence is great. I will help with it this week.`,
    quiet: `We have not seen ${k.name} for ${k.days} days. Would a different day or a shorter session suit you better?`,
    ok: `${k.name} spent ${k.mins} minutes coding this week and is now working on "${m.title}".` }[k.state];
  return `Hello,\n\n${done} ${now}\n\nTry asking at home: "Can you show me what Pip did this week?"`;
}
let desk = { f: 'all', who: 'Hugo', notes: {}, sent: {}, one: {} };
function teacherView(el) {
  const n = s => LEARNERS.filter(k => k.state === s).length, order = { stuck: 0, quiet: 1, ok: 2 };
  const list = LEARNERS.filter(k => desk.f === 'all' || k.state === desk.f).sort((a, b) => order[a.state] - order[b.state] || b.tries - a.tries);
  const k = LEARNERS.find(x => x.name === desk.who), m = MISSIONS[k.m], s = STUCK[k.name];
  el.innerHTML = `<div class="band"><h1>${n('stuck') + n('quiet')} of ${LEARNERS.length} learners need you today</h1>
  <p class="note">All learners here are invented samples. Notes stay on this page and nothing is sent.</p>
  <div class="figs">${[['all', LEARNERS.length, 'Everyone'], ...Object.keys(STATE).map(s => [s, n(s), STATE[s]])].map(([id, c, t]) => `<button id="f-${id}" data-f="${id}" aria-pressed="${desk.f === id}"><b>${c}</b>${t}</button>`).join('')}</div>
  <div class="desk"><div class="kids">${list.map(x => `<button id="k-${x.name}" data-k="${x.name}" aria-pressed="${x === k}"><span>${x.name}, ${x.age}</span><span class="meta">${MISSIONS[x.m].title}, ${x.tries} ${x.tries === 1 ? 'try' : 'tries'}</span><span class="tag ${x.state}">${STATE[x.state]}</span></button>`).join('')}</div>
  <section class="who" aria-label="Learner details"><h2>${k.name}</h2><p class="meta">${TRACKS[m.track].name}, mission ${k.m + 1}: ${m.title}. Last seen ${seen(k.days)}, ${k.mins} minutes this week.</p>
  ${s ? `<h4>What is going wrong</h4><p>${s[0]}</p><pre class="out">${s[1]}</pre>` : ''}
  <h4><label for="note">Draft note to parent</label></h4><textarea id="note"></textarea>
  <div class="row" style="margin-top:10px"><button id="ok" class="go">${desk.sent[k.name] ? 'Approved' : 'Approve note'}</button><button id="one" aria-pressed="${!!desk.one[k.name]}">${desk.one[k.name] ? 'One-on-one suggested' : 'Suggest a one-on-one'}</button></div></section></div></div>`;
  const t = el.querySelector('#note'); t.value = desk.notes[k.name] ?? draftNote(k);
  t.oninput = () => { desk.notes[k.name] = t.value; if (desk.sent[k.name]) { delete desk.sent[k.name]; el.querySelector('#ok').textContent = 'Approve note'; } };
  const again = id => { teacherView(el); el.querySelector('#' + id)?.focus({ preventScroll: true }); };
  el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { desk.f = b.dataset.f; again(b.id); });
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { desk.who = b.dataset.k; again(b.id); if (innerWidth <= 860) el.querySelector('.who').scrollIntoView(); });
  el.querySelector('#ok').onclick = () => { desk.sent[k.name] = 1; again('ok'); };
  el.querySelector('#one').onclick = () => {
    const line = '\n\nA one-on-one session could help here. Would you like me to suggest a time?';
    desk.one[k.name] = !desk.one[k.name]; desk.notes[k.name] = desk.one[k.name] ? t.value + line : t.value.replace(line, ''); delete desk.sent[k.name]; again('one');
  };
}
