// ---------- App Guide: lessons played on the app's real screens, filled with sample data ----------
// A step is [words, ...actions]. Actions: go screen, tap, type, pick, point, task/leave (open a form), shut.
const gdATap = s => ['tap', s], gdAType = (s, v) => ['type', s, v], gdAPick = (s, ...v) => ['pick', s, ...v], gdAAt = s => ['point', s], gdAGo = s => ['go', s];
const GD_LESSONS = [
  ['Tasks', 'Create a task', [['This is <b>My Tasks</b>: your work.', gdAGo('mine')], ['Tap <b>New Task</b>.', gdATap('[data-new]'), ['task']], ['Write a short <b>title</b>.', gdAType('#g-title', 'Make a quotation')], ['Pick the <b>client</b>, if it is for one.', gdAPick('#g-client', 'Acme', 'No client')], ['Choose <b>who</b> will do it. This is needed.', gdAPick('#g-who', 'Sita', 'You', 'Ram')], ['Explain the work in <b>Description</b>.', gdAType('#g-desc', 'Send the price list too.')], ['Set how <b>urgent</b> it is.', gdAPick('#g-pri', 'High', 'Low', 'Medium', 'Urgent')], ['Set the <b>Deadline</b>: the last day to finish.', gdAType('#g-due', '8 Jan')], ['Tap <b>Save</b>. Done!', gdATap('#g-save'), ['shut'], gdAGo('team'), gdAAt('.card')]]],
  ['Tasks', 'Do and finish a task', [['Open <b>My Tasks</b> and find your task.', gdAGo('mine'), gdAAt('.card[data-id="d1"]')], ['Tap the card to open it.', gdATap('.card[data-id="d1"]'), ['task', 'Call the printer']], ['Starting? Set status to <b>In Progress</b>.', gdAPick('#g-status', 'In Progress', 'To Do', 'In Review'), gdATap('#g-save')], ['Finished? Set it to <b>In Review</b>.', gdAPick('#g-status', 'In Review', 'To Do', 'Done'), gdATap('#g-save')], ['Only the <b>reviewer</b> can mark it <b>Done</b>.', gdAAt('#g-rev')], ['Tap <b>Save</b>. Now wait for the review.', gdATap('#g-save'), ['shut']]]],
  ['Tasks', 'Review a task', [['You are the reviewer of a task <b>In Review</b>.', gdAGo('team'), gdATap('.card[data-id="d2"]'), ['task', 'Design the banner', 'In Review']], ['Check the work, files and comments.', gdAAt('#g-files')], ['Good work? Choose <b>Done</b>.', gdAPick('#g-status', 'Done', 'In Progress')], ['Needs changes? Choose <b>In Progress</b> instead.', gdAPick('#g-status', 'In Progress', 'Done')], ['Say what to fix in a <b>comment</b>.', gdAType('#g-cmt', '@sita please make the logo bigger'), gdATap('#g-post')], ['Tap <b>Save</b>.', gdATap('#g-save'), ['shut']]]],
  ['Tasks', 'Files and comments', [['Open any task.', gdAGo('mine'), gdATap('.card'), ['task', 'Call the printer']], ['Tap <b>Add file</b> to attach a photo or document.', gdATap('#g-add'), gdAType('#g-files', 'quotation.pdf')], ['Write a comment below.', gdAType('#g-cmt', 'Draft is attached.')], ['Type <b>@</b> and a name to tell that person.', gdAType('#g-cmt', '@ram please check')], ['Send the comment.', gdATap('#g-post')]]],
  ['Posts and calendar', 'Make a post', [['A social media post is also a task.', gdAGo('mine'), gdATap('[data-new]'), ['task']], ['Choose <b>Posting</b>.', gdATap('#g-posting')], ['Add title, client and who will make it.', gdAType('#g-title', 'New Year post'), gdAPick('#g-client', 'Acme'), gdAPick('#g-who', 'Sita')], ['<b>Post date</b> is needed. It cannot be before the deadline.', gdAType('#g-on', '10 Jan')], ['The <b>reviewer</b> checks it. The <b>publisher</b> posts it.', gdAAt('#g-rev'), gdAAt('#g-pub')], ['After review, the reviewer chooses <b>Approved</b>.', gdAPick('#g-status', 'Approved', 'In Review')], ['Set it to go out later? Choose <b>Scheduled</b>.', gdATap('#g-sched')], ['Once it is live, the publisher marks it <b>Done</b>.', gdAPick('#g-status', 'Done', 'Approved'), gdATap('#g-save'), ['shut']]]],
  ['Posts and calendar', 'Calendar and tags', [['The <b>Content Calendar</b> shows posts by date.', gdAGo('calendar'), gdAAt('.calday:has(.calchip)')], ['The colours show how far each post is.', gdAAt('.callegend')], ['Tap a day to see its posts.', gdATap('.calday:has(.calchip)')], ['See the month’s totals in <b>Monthly progress</b>.', gdAAt('[data-cal-tab=prog]')], ['Type <b>/extra</b> in a description for extra work. It shows purple.', ['task', 'Festival post', 'To Do', 1], gdAType('#g-desc', '/extra')], ['Use <b>/daily</b> or <b>/weekly</b> to tag those posts the same way.', gdAType('#g-desc', '/weekly'), ['shut']]]],
  ['Clients', 'Find client details', [['Open <b>More</b>.', gdAGo('more'), gdATap('[data-go=clients]')], ['Here is every client.', gdAGo('clients'), gdAAt('.cdc')], ['Tap a client to see contacts, links and brand details.', gdATap('.cdc')]]],
  ['Leave and holidays', 'Ask for leave', [['Open <b>More</b>, then <b>Leave</b>.', gdAGo('more'), gdATap('[data-go=leave]'), gdAGo('leave')], ['Tap the button to request leave.', gdATap('[data-lv-new]'), ['leave']], ['Choose the <b>type of leave</b>.', gdAPick('#g-type', 'Casual', 'Sick')], ['Pick the <b>dates</b>.', gdAType('#g-from', '12 Jan'), gdAType('#g-to', '13 Jan')], ['Write the <b>reason</b>.', gdAType('#g-reason', 'Family function')], ['Tap <b>Send request</b>.', gdATap('#g-save'), ['shut']], ['Check here if it is pending, approved or rejected.', gdAAt('.lvrow')]]],
  ['Leave and holidays', 'See holidays', [['Open <b>More</b>, then <b>Holidays</b>.', gdAGo('more'), gdATap('[data-go=holidays]')], ['All holidays are listed with their dates.', gdAGo('holidays'), gdAAt('.hrow')]]],
  ['Staying updated', 'Notifications and search', [['Open <b>Notifications</b> to see what needs you.', gdAGo('mine'), gdAAt('[data-page=notes]')], ['Looking for something? Use the <b>search bar</b>.', gdAAt('#gq'), gdAType('#gq', 'quotation')], ['On <b>More</b>, search finds pages too.', gdAGo('more'), gdAAt('#mq, .mtile')]]],
  ['Help and rules', 'Policies and Feedback Hub', [['Company rules are in <b>Policies</b>.', gdAGo('more'), gdAAt('[data-go=policies]')], ['Found a problem or have an idea? Open <b>Feedback Hub</b>.', gdATap('[data-go=help]'), gdAGo('help')], ['Write it there and send it.', gdAAt('textarea')]]]
];

// Sample data stands in only while a screen is being drawn, so nothing real is read or saved
function gdData() {
  const d = n => addDays(today(), n), who = (e, name) => ({ email: e, name, username: name.toLowerCase(), role: 'Member', avatar: '' });
  const task = (id, title, assignee, status, x = {}) => ({ id, title, assignee, status, creator: 'you@x', createdAt: d(-2) + ' 10:00', due: d(3), priority: 'Medium', client: 'Acme', type: '', description: '', files: '', completedAt: '', postOn: '', sort: '', ...x });
  return { me: who('you@x', 'You'), members: [who('you@x', 'You'), who('sita@x', 'Sita'), who('ram@x', 'Ram')], former: [], week: d(-6), statuses: S.statuses, priorities: S.priorities, clients: ['Acme'], comments: [], reads: null, help: [],
    tasks: [task('d1', 'Call the printer', 'you@x', 'To Do'), task('d2', 'Design the banner', 'sita@x', 'In Review'), task('d3', 'Festival post', 'sita@x', 'In Progress', { type: 'Posting', postOn: d(2), due: d(1) })],
    holidays: [{ id: 'h', bs_year: '2083', bs_month: 'Magh', bs_date: '1', ad_date: d(13), day: 'Friday', name: 'Maghe Sankranti', group: '', applies_to: 'Everyone' }],
    clientDir: [{ id: 'c', legalName: 'Acme Pvt Ltd', displayName: 'Acme', type: 'Retainer', status: 'Active', contacts: [], links: [], deliverables: [], notes: '', brand: { colors: [], files: [] }, logo: null, targets: {} }],
    leave: { ...(S.leave || {}), approver: false, approvers: [], requests: [{ id: 'l', requester: 'you@x', type: 'Casual', from: d(10), to: d(11), days: 2, unpaid: 0, reason: 'Family function', status: 'Pending', requestedAt: d(0) + ' 10:00', decidedBy: '', decidedAt: '', note: '', fy: S.leave?.fy?.label, updatedAt: d(0) + ' 10:00' }] } };
}
function gdScreen(name) {
  const real = S, cal = { ...CAL }, pg = page, f = F;
  try {
    S = gdData(); page = name; F = { who: '', priority: '', client: '', late: false };
    if (name === 'mine' || name === 'team') return heading(name === 'mine' ? 'My Tasks' : 'Team Board') + board(S.tasks.filter(t => name === 'team' || t.assignee === S.me.email));
    if (name === 'calendar') { Object.assign(CAL, { tab: 'cal', m: '', client: '' }); return calendarPage(); }
    return ({ more: () => heading('More', false) + moreTiles(), clients: clientsPage, leave: leavePage, holidays: holidaysPage, help: helpPage })[name]();
  } catch (e) { console.warn('SCREEN ' + name + ' ' + e.stack.slice(0, 300)); return heading(name, false); }
  finally { S = real; page = pg; F = f; Object.assign(CAL, cal); }
}
function gdForm(kind, title = '', status = 'To Do', post) {
  const f = (label, id, v = '') => `<div class="fld"><label>${label}</label><input id="${id}" value="${v}" readonly></div>`, two = (a, b) => `<div class="two">${a}${b}</div>`;
  const s = (label, id, v) => `<div class="fld"><label>${label}</label><select id="${id}"><option>${v}</option></select></div>`;
  const seg = (a, b, ida, idb) => `<div class="seg"><button class="on" id="${ida}">${a}</button><button id="${idb}">${b}</button></div>`;
  const body = kind === 'leave' ? s('Type of leave', 'g-type', 'Choose') + two(f('From', 'g-from'), f('To', 'g-to')) + f('Reason', 'g-reason')
    : f('Title', 'g-title', title) + `<div class="fld"><label>Type</label>${seg('General', 'Posting', 'g-general', 'g-posting')}</div>` + two(s('Client', 'g-client', title ? 'Acme' : 'No client'), s('Assigned to', 'g-who', title ? 'Sita' : 'No one')) + f('Description', 'g-desc')
    + two(s('Status', 'g-status', status), s('Priority', 'g-pri', 'Medium')) + f('Deadline', 'g-due') + two(s('Reviewer', 'g-rev', 'You'), `<div class="gpost">${s('Publisher', 'g-pub', 'You')}</div>`)
    + `<div class="two gpost">${f('Post date', 'g-on')}<div class="fld"><label>Posting</label>${seg('To post', 'Scheduled', 'g-topost', 'g-sched')}</div></div><div class="sech"><h3>Attachments</h3><label class="addf" id="g-add">${icon(PATH.plus)}Add file</label></div>${f('', 'g-files')}<div class="sech"><h3>Comments</h3></div>${two(f('', 'g-cmt'), '<button id="g-post">Post</button>')}`;
  return `<dialog id="dlg" open class="${post ? 'post' : ''}"><div class="dh"><h2>${kind === 'leave' ? 'Request leave' : title ? 'Task details' : 'New task'}</h2><button class="icon">${icon(PATH.x)}</button></div><div class="db">${body}</div><div class="df"><button class="main" id="g-save">${kind === 'leave' ? 'Send request' : 'Save'}</button></div></dialog>`;
}

// ---------- The player ----------
const GD = { n: 0, step: 0, run: 0, paused: false };
function guidePage() {
  GD.run++;
  const n = history.state?.gd;
  if (!n) { GD.n = 0; return heading('App Guide', false) + '<p class="gdlead">Short lessons on your own screens, with sample data.</p>' + [...new Set(GD_LESSONS.map(l => l[0]))].map(g => `<h3 class="mgrp">${g}</h3><div class="gdlist">${GD_LESSONS.map((l, i) => l[0] === g ? `<button type="button" class="gdlesson" data-gd="${i + 1}"><b>${l[1]}</b><small>${l[2].length} steps</small></button>` : '').join('')}</div>`).join(''); }
  if (n !== GD.n) Object.assign(GD, { n, step: 0, paused: false });
  setTimeout(gdStart);
  return heading(GD_LESSONS[n - 1][1], false) + `<div class="gd"><p class="gdsay" aria-live="polite"></p><div class="gdphone" aria-hidden="true"><iframe tabindex="-1" title="Lesson"></iframe></div><div class="gdbar"><i></i></div>
  <div class="gdctl"><button type="button" data-gdc="prev">Back a step</button><button type="button" class="main" data-gdc="play">Pause</button><button type="button" data-gdc="next">Next step</button></div></div>`;
}
async function gdStart() {
  const host = $('view').querySelector('.gdphone'); if (!host) return;
  const run = ++GD.run, steps = GD_LESSONS[GD.n - 1][2], frame = host.firstElementChild;
  const scale = Math.min(1, host.parentNode.clientWidth / 390, Math.max(420, innerHeight - 250) / 700);
  host.style.cssText = `width:${390 * scale}px;height:${700 * scale}px`; frame.style.transform = `scale(${scale})`;
  const doc = frame.contentDocument, css = [...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.outerHTML).join('');
  doc.open(); doc.write(`<!doctype html><html data-theme="${document.documentElement.dataset.theme || ''}"><head>${css}</head><body data-view="mine">${$('nav').outerHTML}<main>${$('top').outerHTML}<div id="view"></div></main><div id="gform"></div><i id="gdot"></i></body></html>`); doc.close();
  if (!doc.documentElement.dataset.theme) delete doc.documentElement.dataset.theme;
  doc.getElementById('nav').hidden = false;
  await Promise.all([...doc.querySelectorAll('link')].map(l => l.sheet || new Promise(r => { l.onload = l.onerror = r; })));
  const q = s => doc.querySelector(s), dot = q('#gdot'), live = () => run === GD.run && frame.isConnected;
  let quick = true;
  const wait = async ms => { if (quick) return; for (let t = 0; live() && (t < ms || GD.paused); t += 50) await new Promise(r => setTimeout(r, 50)); };
  const go = name => {
    q('#view').innerHTML = gdScreen(name); doc.body.dataset.view = name;
    doc.querySelectorAll('[data-page]').forEach(b => b.classList.toggle('on', b.dataset.page === name));
    if (!quick) q('#view').animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 350);
  };
  const move = async s => {
    const el = q(s); if (!el || !live()) return null;
    el.scrollIntoView({ block: 'center', behavior: quick ? 'instant' : 'smooth' }); await wait(450);
    const r = el.getBoundingClientRect();
    dot.style.transform = `translate(${r.left + r.width * .6}px, ${r.top + r.height * .6}px)`; await wait(750);
    return el;
  };
  const ring = el => { doc.querySelectorAll('.ghot').forEach(x => x.classList.remove('ghot')); el?.classList.add('ghot'); };
  const press = async el => { if (!el || quick) return; ring(el); dot.classList.add('down'); await wait(220); dot.classList.remove('down'); await wait(200); };
  const acts = {
    go,
    point: async s => { ring(await move(s)); await wait(900); },
    tap: async s => {
      const el = await move(s); await press(el); if (!el) return;
      if (el.parentNode.matches('.seg')) [...el.parentNode.children].forEach(b => b.classList.toggle('on', b === el));
      if (el.id === 'g-posting') q('#dlg').classList.add('post');
    },
    type: async (s, text) => { const el = await move(s); await press(el); if (!el) return; for (let i = quick ? text.length : 1; i <= text.length && live(); i++) { el.value = text.slice(0, i); await wait(60); } },
    pick: async (s, value, ...others) => {
      const el = await move(s); await press(el); if (!el) return;
      if (!quick) {
        const pop = doc.createElement('div'), r = el.getBoundingClientRect(); pop.className = 'gpop';
        pop.innerHTML = [...others, value].map(v => `<div>${v}</div>`).join('');
        doc.body.append(pop); pop.style.cssText = `left:${r.left}px;width:${r.width}px;top:${Math.min(r.bottom + 4, 690 - pop.offsetHeight)}px`;
        await wait(400); const opt = pop.lastChild, o = opt.getBoundingClientRect();
        dot.style.transform = `translate(${o.left + 40}px, ${o.top + 18}px)`; await wait(700); opt.className = 'sel'; await wait(350); pop.remove();
      }
      el.options[0].text = value;
    },
    task: (...a) => { q('#gform').innerHTML = gdForm('task', ...a); }, leave: () => { q('#gform').innerHTML = gdForm('leave'); },
    shut: () => { q('#gform').innerHTML = ''; }
  };
  const say = $('view').querySelector('.gdsay'), bar = $('view').querySelector('.gdbar i');
  for (let i = 0; i < steps.length && live(); i++) {
    const [words, ...list] = steps[i];
    quick = i < GD.step; // steps already seen are rebuilt at once
    if (!quick) { GD.step = i; say.innerHTML = `<span>${i + 1}/${steps.length}</span><div>${words}</div>`; bar.style.width = 100 * (i + 1) / steps.length + '%'; ring(); }
    for (const [name, ...args] of list) { if (!live()) return; await acts[name](...args); await wait(250); }
    await wait(1800);
  }
  if (live()) { GD.paused = true; gdLabel(true); }
}
const gdLabel = done => { const b = $('view').querySelector('[data-gdc=play]'); if (b) b.textContent = done ? 'Watch again' : GD.paused ? 'Play' : 'Pause'; };
$('view').addEventListener('click', e => {
  if (page !== 'guide') return;
  const card = e.target.closest('[data-gd]');
  if (card) { history.pushState({ app: 1, gd: +card.dataset.gd }, '', location.href); GD.n = 0; render(); return scrollTo(0, 0); }
  const b = e.target.closest('[data-gdc]'); if (!b) return;
  const last = GD_LESSONS[GD.n - 1][2].length - 1, act = b.dataset.gdc;
  if (act === 'play' && b.textContent !== 'Watch again') { GD.paused = !GD.paused; return gdLabel(); }
  GD.step = act === 'next' ? Math.min(last, GD.step + 1) : act === 'prev' ? Math.max(0, GD.step - 1) : 0;
  GD.paused = false; gdLabel(); gdStart();
});
if (S && page === 'guide') render();
