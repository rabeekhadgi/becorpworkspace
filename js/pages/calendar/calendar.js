// Content Calendar: Posting tasks by post date, plus monthly progress per client
const CAL = { tab: 'cal', m: '', client: '' };
const CAL_ST = { p: 'Posted', s: 'Scheduled', a: 'Approved', w: 'In Progress', l: 'Late' };
const calState = t => t.status === 'Done' ? 'p' : t.postOn && t.postOn < today() ? 'l' : t.status === 'Approved' ? (t.scheduled ? 's' : 'a') : 'w';
const calMonth = () => CAL.m || today().slice(0, 7);
const calName = m => new Date(m + '-01T00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const calPosts = () => S.tasks.filter(t => isPost(t) && (!CAL.client || t.client === CAL.client));
// the target in force in a month: the latest one set on or before it
// Monthly target: the first number in each Monthly deliverable; "targets" keeps what earlier contracts added up to
const calSum = dels => (dels || []).reduce((n, d) => n + (d.freq === 'Monthly' ? +(/\d+/.exec(d.name) || [0])[0] : 0), 0);
const calTarget = (c, m) => { const k = Object.keys(c.targets || {}).filter(x => x <= m).sort().pop(); return k ? +c.targets[k] || 0 : calSum(c.deliverables); };
function calTargets(old, c, from) { // the same rule as cdClean in ClientDirectory.gs
  const t = { ...(old && old.targets) }, n = calSum(c.deliverables);
  if (old && n !== calTarget(old, from)) {
    if (!Object.keys(t).some(k => k < from)) t['0000-00'] = calSum(old.deliverables);
    Object.keys(t).forEach(k => { if (k >= from) delete t[k]; });
    t[from] = n;
  }
  return t;
}
const calAhead = (m, n) => { const d = new Date(m + '-01T00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
// /daily, /weekly and /extra in a Posting task's description say how many posts it stands for
const CAL_TAGS = { daily: [5, 'Daily index update'], weekly: [1, 'Weekly summary'], extra: [1, 'Extra work'] };
function calCount(text) {
  const hit = /(?:^|\s)\/(daily|weekly|extra)(?![\w/])(?:\s+(\d{1,2})(?!\d))?/i.exec(text || '');
  if (!hit) return { n: 1, less: 0 };
  const kind = hit[1].toLowerCase(), n = hit[2] === undefined ? CAL_TAGS[kind][0] : +hit[2];
  return { kind, n, less: kind === 'extra' ? 0 : Math.max(0, CAL_TAGS[kind][0] - n) };
}
// an /extra post is shown as Extra, as in Monthly progress; a late one stays red
const calLook = t => calState(t) !== 'l' && calCount(t.description).kind === 'extra' ? 'x' : calState(t);
const calChip = (t, attrs = '') => `<button type="button" class="calchip ${calLook(t)}" data-cal-task="${esc(t.id)}"${attrs} title="${esc([t.client, t.title, CAL_ST[calState(t)], calCount(t.description).kind === 'extra' && 'Extra'].filter(Boolean).join(' · '))}">${esc(t.title)}</button>`;
const calDrag = t => t.creator === S.me.email && t.status !== 'Done' ? ' draggable="true"' : '';
const calOpts = (list, sel, label = x => x) => list.map(v => `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(label(v))}</option>`).join('');

const calPill = t => `<em class="calpill ${calState(t)}">${CAL_ST[calState(t)]}</em>`;
const calRow = t => `<button type="button" class="calrow" data-cal-task="${esc(t.id)}"><span><b>${esc(t.title)}</b><small>${esc(t.client || 'No client')}</small>${calPill(t)}${calCount(t.description).kind === 'extra' ? '<em class="calpill x">Extra</em>' : ''}</span>${icon(PATH.next)}</button>`;
const calWait = t => `<button type="button" class="calwait" data-cal-task="${esc(t.id)}"${calDrag(t)}><i></i><span><b>${esc(t.title)}</b><small>${esc(t.client || 'No client')} · Approved</small></span>${icon(PATH.cal)}</button>`;
function calGrid(m) {
  const posts = calPosts(), first = m + '-01', start = addDays(first, -new Date(first + 'T00:00Z').getUTCDay());
  let cells = 'Sun Mon Tue Wed Thu Fri Sat'.split(' ').map(d => `<div class="caldow">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i);
    if (i >= 35 && i % 7 === 0 && d.slice(0, 7) !== m) break; // always finish the week
    if (d.slice(0, 7) !== m) { cells += `<div class="calday out" aria-hidden="true"><b>${+d.slice(8)}</b></div>`; continue; }
    const list = posts.filter(t => t.postOn === d);
    cells += `<div class="calday${d === today() ? ' now' : ''}"${list.length ? ` data-cal-day="${d}" tabindex="0" role="button"` : ''} aria-label="${day(d)}, ${list.length} posts"><b>${+d.slice(8)}</b>`
      + (!list.length ? '' : `<div class="calchips">${list.slice(0, list.length > 3 ? 2 : 3).map(t => calChip(t, calDrag(t))).join('')}${list.length > 3 ? `<small>+${list.length - 2} more</small>` : ''}<span class="calchip calcount ${['l', 'w', 'a', 's', 'p', 'x'].find(k => list.some(t => calLook(t) === k))}">${list.length} post${list.length > 1 ? 's' : ''}</span></div>`) + '</div>';
  }
  const tray = posts.filter(t => !t.postOn && t.status === 'Approved');
  return `<div class="calwrap"><div class="calgrid">${cells}</div>${S.tasks.some(t => isPost(t) && !t.postOn && t.status === 'Approved') ? `<aside class="caltray"><h3>Needs a date<span>${tray.length}</span></h3>${tray.map(calWait).join('')}</aside>` : ''}</div>`
    + `<div class="callegend">${[...Object.entries(CAL_ST), ['x', 'Extra']].map(([k, v]) => `<span><i class="${k}"></i>${v}</span>`).join('')}</div>`;
}
// one bar split by status; whatever is left of it is the missing posts
const calBar = (v, total) => `<span class="calbar2${CAL.spin ? ' calintro' : ''}">${['p', 's', 'a', 'w', 'l', 'x'].filter(k => v[k]).map(k => `<i style="width:${v[k] / (total || 1) * 100}%;background:var(--cal-${k})"></i>`).join('')}</span>`;
function calProgress(m) {
  const rows = cdAll().map(c => {
    const list = S.tasks.filter(t => isPost(t) && t.client === c.displayName && (t.postOn || '').startsWith(m)), v = {};
    let done = 0, less = 0;
    list.forEach(t => {
      const k = calCount(t.description), key = k.kind === 'extra' ? 'x' : calState(t);
      v[key] = (v[key] || 0) + k.n; less += k.less;
      if (key !== 'x') done += k.n;
    });
    const full = c.status === 'Active' ? calTarget(c, m) : 0, target = Math.max(0, full - less), goal = Math.max(target, done);
    return { c, v, target, goal, total: goal + (v.x || 0), missing: Math.max(0, target - done), extra: (v.x || 0) + (full ? done - Math.min(done, target) : 0), n: done };
  }).filter(r => r.total).sort((a, b) => b.missing - a.missing || (a.v.p || 0) / (a.goal || 1) - (b.v.p || 0) / (b.goal || 1));
  if (!rows.length) return '<p class="empty">Nothing planned this month.</p>';
  const all = {}; let total = 0, goal = 0, missing = 0, extra = 0;
  rows.forEach(r => { total += r.total; goal += r.goal; missing += r.missing; extra += r.extra; for (const k in r.v) all[k] = (all[k] || 0) + r.v[k]; });
  return `<div class="calprog"><section class="calcard calall"><h3>All clients</h3><div class="calsum"><strong>${all.p || 0}</strong><span>of ${goal} posted</span><b>${Math.round((all.p || 0) / (goal || 1) * 100)}%</b></div>${calBar(all, total)}<div class="calstats">${[...Object.entries(CAL_ST).map(([k, n]) => [k, n, all[k] || 0]), ['', 'Missing', missing], ['x', 'Extra', extra]].map(([k, n, v]) => `<span class="${v ? '' : 'zero'}"><b>${v}</b><small><i class="${k}"></i>${n}</small></span>`).join('')}</div></section>`
    + rows.map(r => `<button type="button" class="calcard" data-cal-client="${esc(r.c.displayName)}"><span class="calhead"><b>${esc(r.c.displayName)}</b><span>${r.target ? `${r.v.p || 0} / ${r.target}` : r.v.p || 0} posted</span></span>${calBar(r.v, r.total)}<span class="caltags">${[r.v.l && ['', r.v.l + ' Late'], r.missing && ['miss', r.missing + ' Missing'], r.extra && ['extra', r.extra + ' Extra']].filter(Boolean).map(([c, t]) => `<span class="htag ${c}">${t}</span>`).join('') || `<span class="htag new">${r.target ? 'On track' : r.n + ' planned'}</span>`}</span></button>`).join('') + '</div>';
}
function calendarPage() {
  const m = calMonth(), cal = CAL.tab === 'cal';
  const tabs = [['cal', 'Calendar', PATH.cal], ['prog', 'Monthly progress', 'M5 20V11M12 20V4M19 20v-6']];
  return `<div class="head"><h2 class="title">Content Calendar</h2><div class="actions"><button type="button" class="main" data-cal-bulk title="Shortcut: N">${icon(PATH.plus)}Add Post</button></div></div>
  <div class="calbar"><div class="seg" role="group" aria-label="View">${tabs.map(([k, n, p]) => `<button type="button" data-cal-tab="${k}" class="${CAL.tab === k ? 'on' : ''}" aria-pressed="${CAL.tab === k}">${icon(p)}${n}</button>`).join('')}</div>
  <div class="calmonth"><button type="button" class="icon" data-cal-step="-1" aria-label="Previous month">${icon(PATH.prev)}</button><h3>${calName(m)}</h3><button type="button" class="icon" data-cal-step="1" aria-label="Next month">${icon(PATH.next)}</button><button type="button" class="caltoday" data-cal-today${m === today().slice(0, 7) ? ' style="visibility:hidden"' : ''}>Today</button></div></div>
  ${cal ? `<div class="bar fbar"><span class="fl" title="Filters">${icon(PATH.filter)}Filters</span><select id="cal-client" class="${CAL.client ? 'act' : ''}" aria-label="All clients"><option value="">All clients</option>${calOpts(clientList().filter(isActive), CAL.client)}</select><button type="button" class="clear" data-cal-clear${CAL.client ? '' : ' hidden'}>${icon(PATH.x)}Clear filters</button></div>` : ''}
  ${cal ? calGrid(m) : calProgress(m)}`;
}
function calDialog(title, body, foot = '') {
  let d = $('caldlg');
  if (!d) {
    document.body.insertAdjacentHTML('beforeend', '<dialog id="caldlg" tabindex="-1"></dialog>'); d = $('caldlg');
    let out = false; // a press that starts and ends outside the panel closes it
    d.addEventListener('change', e => { if (e.target.tagName === 'SELECT') nextField(e.target.nextElementSibling.firstChild); }); // Enter carries on to the next field
    d.addEventListener('pointerdown', e => { out = e.target === d; });
    d.addEventListener('click', e => { if (out && e.target === d) d.close(); else calClick(e); out = false; });
  }
  d.innerHTML = `<div class="dh"><h2>${esc(title)}</h2><button type="button" class="icon" data-hx data-cal-close aria-label="Close">${icon(PATH.x)}</button></div><div class="db">${body}</div>${foot ? `<div class="df">${foot}</div>` : ''}`;
  enhance(d); guardForm(d);
  if (!d.open) d.showModal();
  d.focus(); // keeps phones from highlighting the close button
}
const calDay = d => {
  const list = calPosts().filter(t => t.postOn === d), week = new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
  calDialog(day(d), `<p class="calsub">${week} · ${list.length} post${list.length > 1 ? 's' : ''}</p>${list.map(calRow).join('')}`);
};
const calFld = (label, control) => `<div class="fld"><label>${label}</label>${control}</div>`;
const calBulkRow = extra => `<div class="calline">${extra ? `<button type="button" class="icon caldel" data-cal-del aria-label="Remove this post" title="Remove">${icon(PATH.x)}</button>` : ''}${calFld('Title', '<input data-k="title" aria-label="Title" placeholder="e.g. New year post" maxlength="200">')}<div class="two">${calFld('Client', `<select data-k="client" aria-label="Client"><option value="">No client</option>${calOpts(S.clients.filter(isActive), CAL.client)}</select>`)}${calFld('Post date', '<input type="date" data-k="postOn" data-hol aria-label="Post date">')}</div>${calFld('Status', `<select data-k="stage" aria-label="Status">${calOpts(['Approved', 'Scheduled', 'Posted'], 'Approved')}</select>`)}</div>`;
function calBulk() {
  calDialog('Add Post', `<div id="cal-lines">${calBulkRow()}</div><button type="button" class="cdadd" data-cal-row>${icon(PATH.plus)}Add another</button>`, '<button type="button" class="main" data-cal-save>Add</button>');
  if (matchMedia('(hover:hover)').matches) $('caldlg').querySelector('[data-k=title]').focus();
}
function calBulkSave() {
  const rows = [...$('cal-lines').children].map(r => Object.fromEntries([...r.querySelectorAll('[data-k]')].map(x => [x.dataset.k, x.value.trim()])));
  for (const [k, msg] of [['title', 'Title is required.'], ['postOn', 'Post date is required.']]) if (rows.some(r => !r[k])) return toast(msg);
  if (rows.some(r => r.stage !== 'Posted' && r.postOn < today())) return toast('A past date is only for posts marked Posted.');
  $('caldlg').close();
  rows.forEach(({ stage, ...r }) => {
    r.publisher = S.me.email;
    const data = { ...r, id: crypto.randomUUID(), type: 'Posting', assignee: r.publisher, status: stage === 'Posted' ? 'Done' : 'Approved', scheduled: stage === 'Scheduled' ? 'Yes' : '' };
    S.tasks.push({ ...data, creator: S.me.email, reviewer: S.me.email, priority: 'Medium', description: '', files: '', createdAt: stamp(), completedAt: stage === 'Posted' ? r.postOn + ' 00:00' : '' });
    change('save', { ...data, isNew: true, backlog: true });
  });
  toast(rows.length + (rows.length > 1 ? ' posts added' : ' post added'));
}
function calMove(id, date) {
  const t = S.tasks.find(x => x.id === id); if (!t || t.postOn === date) return;
  if (date < today()) return toast('The post date cannot be in the past.');
  if (t.due && date < t.due) return toast('The post date cannot be before the deadline.');
  const was = { postOn: t.postOn || '' };
  update(t, { postOn: date }); change('save', { id, postOn: date, was });
}
function calStep(n) { const d = new Date(calMonth() + '-01T00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); CAL.m = d.toISOString().slice(0, 7); render(); }
function calClick(e) {
  const b = e.target.closest('button, [data-cal-day]'); if (!b) return;
  const k = b.dataset;
  if ('calTask' in k) { $('caldlg')?.close(); openTask(S.tasks.find(t => t.id === k.calTask)); }
  else if ('calDay' in k) calDay(k.calDay);
  else if ('calTab' in k) { CAL.spin = k.calTab === 'prog' && CAL.tab !== 'prog'; CAL.tab = k.calTab; render(); CAL.spin = false; } // rings animate on arrival only, not on redraws
  else if ('calStep' in k) calStep(+k.calStep);
  else if ('calToday' in k) { CAL.m = ''; render(); }
  else if ('calClient' in k) { CAL.client = k.calClient; CAL.tab = 'cal'; render(); }
  else if ('calClear' in k) { CAL.client = ''; render(); }
  else if ('calBulk' in k) calBulk();
  else if ('calRow' in k) { $('cal-lines').insertAdjacentHTML('beforeend', calBulkRow(true)); enhance($('caldlg')); }
  else if ('calDel' in k) b.closest('.calline').remove();
  else if ('calSave' in k) calBulkSave();
  else if ('calClose' in k) $('caldlg').close();
}
// typing "/" in a Posting task's description offers the tags, and a line underneath says what will be counted
const calPosting = () => $('description') && $('type')?.value === 'Posting';
function calHint() {
  const fld = $('description')?.closest('.fld'); if (!fld) return;
  fld.querySelector('.calhint')?.remove();
  const k = calPosting() && calCount($('description').innerText);
  if (k && k.kind) fld.querySelector('.edtools').insertAdjacentHTML('beforeend', `<small class="calhint">Counts as ${k.n} ${k.kind} post${k.n === 1 ? '' : 's'}</small>`);
}
const calTyped = () => { // the "/word" just before the cursor
  const s = getSelection(), node = s.anchorNode;
  if (!s.isCollapsed || node?.nodeType !== 3 || !$('description').contains(node)) return null;
  const hit = /(?:^|\s)(\/[a-z]*)$/i.exec(node.data.slice(0, s.anchorOffset));
  return hit && { node, end: s.anchorOffset, text: hit[1].toLowerCase() };
};
const calPop = () => document.querySelector('.calpop');
function calSuggest() {
  calPop()?.remove();
  const at = calPosting() && calTyped(); if (!at) return;
  const list = Object.keys(CAL_TAGS).filter(k => ('/' + k).startsWith(at.text)); if (!list.length) return;
  const fld = $('description').closest('.fld');
  fld.insertAdjacentHTML('beforeend', `<div class="selpop calpop" role="listbox">${list.map((k, i) => `<div class="opt${i ? '' : ' on'}" role="option" data-tag="${k}"><b>/${k}</b><small>${CAL_TAGS[k][1]}</small></div>`).join('')}</div>`);
  // beside the cursor; above it when a phone keyboard would cover the list
  const pop = calPop(), caret = getSelection().getRangeAt(0).getBoundingClientRect(), box = fld.getBoundingClientRect();
  const seen = window.visualViewport ? visualViewport.offsetTop + visualViewport.height : innerHeight;
  pop.style.left = Math.max(0, Math.min(caret.left - box.left, box.width - pop.offsetWidth)) + 'px';
  pop.style.top = (caret.bottom + pop.offsetHeight + 8 > seen ? caret.top - box.top - pop.offsetHeight - 4 : caret.bottom - box.top + 4) + 'px';
}
function calPick(tag) {
  const at = calTyped(); if (!at) return;
  const range = document.createRange();
  range.setStart(at.node, at.end - at.text.length); range.setEnd(at.node, at.end);
  getSelection().removeAllRanges(); getSelection().addRange(range);
  document.execCommand('insertText', false, '/' + tag + ' ');
  calPop()?.remove();
}
document.addEventListener('input', e => { if (e.target.id === 'description') { calHint(); calSuggest(); } });
document.addEventListener('change', e => { if (e.target.id === 'type') { calHint(); calPop()?.remove(); } });
document.addEventListener('focusout', e => { if (e.target.id === 'description') calPop()?.remove(); });
document.addEventListener('pointerdown', e => { if (e.target.closest?.('.calpop')) e.preventDefault(); }); // keeps the cursor where it is
document.addEventListener('click', e => { const b = e.target.closest?.('.calpop [data-tag]'); if (b) calPick(b.dataset.tag); });
addEventListener('keydown', e => {
  const pop = calPop(); if (!pop || e.target.id !== 'description' || !['ArrowUp', 'ArrowDown', 'Enter', 'Tab', 'Escape'].includes(e.key)) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const items = [...pop.children], i = items.findIndex(b => b.classList.contains('on'));
  if (e.key === 'Escape') pop.remove();
  else if (e.key === 'Enter' || e.key === 'Tab') calPick(items[i].dataset.tag);
  else items.forEach((b, x) => b.classList.toggle('on', x === (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length));
}, true);
// client form: a changed Monthly total asks which month it starts in
function calFromSync(step = 0) {
  const row = $('cf-fromrow'); if (!row) return;
  const old = cdById(cdlg.dataset.id), input = $('cf-from'), first = today().slice(0, 7);
  const now = calSum([...cdlg.querySelectorAll('.cddr')].map(r => ({ name: r.querySelector('[data-cdk="name"]').value, freq: r.querySelector('[data-cdk="freq"]').value })));
  if (step) { const m = calAhead(input.value, step); input.value = m < first ? first : m; }
  row.hidden = !old || now === calSum(old.deliverables);
  if (row.hidden) return;
  row.querySelector('[data-was]').textContent = `Monthly target changes from ${calSum(old.deliverables)} to ${now} posts. Earlier months stay the same.`;
  row.querySelector('b').textContent = calName(input.value);
  row.querySelector('[data-cal-from="-1"]').disabled = input.value <= first;
}
['input', 'change', 'click'].forEach(ev => document.addEventListener(ev, e => {
  if (e.target.closest?.('#cdlg')) calFromSync(ev === 'click' ? +e.target.closest('[data-cal-from]')?.dataset.calFrom || 0 : 0);
}));
$('view').addEventListener('click', e => { if (page === 'calendar') calClick(e); });
$('view').addEventListener('change', e => { if (e.target.id !== 'cal-client') return; CAL.client = e.target.value; render(); });
$('view').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.calday')) { e.preventDefault(); calDay(e.target.dataset.calDay); } });
$('view').addEventListener('dragstart', e => { const c = e.target.closest?.('[data-cal-task]'); if (c) e.dataTransfer.setData('text/cal', c.dataset.calTask); });
$('view').addEventListener('dragover', e => { const d = e.target.closest('.calday'); if (d && e.dataTransfer.types.includes('text/cal')) { e.preventDefault(); d.classList.add('over'); } });
$('view').addEventListener('dragleave', e => { const d = e.target.closest('.calday'); if (d && !d.contains(e.relatedTarget)) d.classList.remove('over'); });
$('view').addEventListener('drop', e => { const d = e.target.closest('.calday'), id = e.dataTransfer.getData('text/cal'); if (d && id) { e.preventDefault(); calMove(id, d.dataset.calDay); } });
// touch screens hand focus back to the tapped date when a panel closes, which left it outlined
document.addEventListener('close', () => { if (page === 'calendar' && !matchMedia('(hover:hover)').matches && document.activeElement?.matches('.calday, [data-cal-task]')) document.activeElement.blur(); }, true);
addEventListener('popstate', () => $('caldlg')?.close());
if (S && page === 'calendar') render();
