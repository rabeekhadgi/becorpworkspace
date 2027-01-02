// ---------- App Guide: lessons that drive the real app, opened in a practice frame with sample data ----------
// A step is [words, ...actions]: ['tap', what], ['type', what, text], ['pick', dropdown, choice], ['point', what]
const gdT = s => ['tap', s], gdW = (s, v) => ['type', s, v], gdP = (s, v) => ['pick', s, v], gdA = s => ['point', s];
const gdOpen = id => gdT(`.card[data-id="${id}"]`), gdSave = gdT('#save'), gdPage = p => gdT(`[data-page="${p}"]`), gdFill = [gdW('#title', 'Make a quotation'), gdP('#assignee', 'Sita')];
const GD_TASKS = [
  ['Start here', [
    ['Find your tasks', 'Where your work lives', [['<b>My Tasks</b> shows the work that is yours.', gdPage('mine')], ['Each card is one task. It shows title, client and deadline.', gdA('.card[data-id="t1"]')], ['A <b>red</b> date means it is late.', gdA('.card[data-id="t3"] .cstat')], ['<b>Team Board</b> shows everyone’s tasks.', gdPage('team')], ['Columns show how far each task is: To Do to Done.', gdA('.board')]]],
    ['Find one task fast', 'Filters and search', [['Open <b>Team Board</b>.', gdPage('team')], ['Use the <b>filters</b> to see one person, priority or client.', gdA('.frow')], ['Or type in the <b>search bar</b>.', gdW('#gq', 'banner')]]]]],
  ['Create', [
    ['Create a task', 'Every field explained', [['Tap <b>New Task</b>.', gdT('[data-new]')], ['Write a short <b>title</b>.', gdW('#title', 'Make a quotation')], ['Pick a <b>client</b> if it is for one.', gdP('#client', 'Acme')], ['Choose <b>who</b> will do it.', gdP('#assignee', 'Sita')], ['Explain the work here.', gdW('#description', 'Send the price list too.')], ['Set how <b>urgent</b> it is.', gdP('#priority', 'High')], ['<b>Deadline</b> is the last day to finish.', gdA('#due')], ['<b>Reviewer</b> is who checks the work.', gdA('#reviewer')], ['Add photos or documents here.', gdA('.addf')], ['Tap <b>Save</b>. The task is created.', gdSave]]],
    ['Repeating task', 'Weekly or monthly work', [['Start a new task.', gdT('[data-new]'), ...gdFill], ['In <b>Repeat</b>, choose Weekly or Monthly.', gdP('#repeat', 'Weekly')], ['Tap <b>Save</b>.', gdSave]]],
    ['If Save does not work', 'Missing details', [['Tap <b>New Task</b>, then Save with nothing filled.', gdT('[data-new]'), gdSave], ['The app asks for a <b>title</b>. Write one.', gdW('#title', 'Make a quotation'), gdSave], ['Now it asks <b>who</b> will do it.', gdP('#assignee', 'Sita')], ['Save again. It works.', gdSave]]]]],
  ['Do your work', [
    ['Start and finish', 'To Do to In Review', [['Open your task.', gdPage('mine'), gdOpen('t1')], ['When you start, set <b>In Progress</b>.', gdP('#status', 'In Progress')], ['Save.', gdSave], ['Finished? Open it again.', gdOpen('t1')], ['Set <b>In Review</b> so the reviewer can check.', gdP('#status', 'In Review'), gdSave]]],
    ['Task from someone else', 'What you can change', [['This task was made by Ram for you.', gdOpen('t3')], ['Greyed fields can only be changed by the creator.', gdA('#priority')], ['You cannot mark it Done yourself. Try it.', gdP('#status', 'Done'), gdSave], ['Choose <b>In Review</b> instead, then save.', gdP('#status', 'In Review'), gdSave]]],
    ['Comments and mentions', 'Talk inside the task', [['Open a task.', gdOpen('t1')], ['Write your update at the bottom.', gdW('#text', 'Draft is ready.')], ['Send it.', gdT('#post')], ['Type <b>@</b> and a name to tell that person.', gdW('#text', '@ram please check')], ['Send. Ram gets a notification.', gdT('#post')]]]]],
  ['Review', [
    ['Approve work', 'When it is good', [['Open a task that is <b>In Review</b>.', gdPage('team'), gdOpen('t2')], ['Check the description, files and comments.', gdA('.addf')], ['All good? Set <b>Done</b>.', gdP('#status', 'Done')], ['Save. The task is finished.', gdSave]]],
    ['Send work back', 'When it needs changes', [['Open the task in review.', gdPage('team'), gdOpen('t2')], ['Say clearly what to fix.', gdW('#text', '@sita please make the logo bigger'), gdT('#post')], ['Set it back to <b>In Progress</b>.', gdP('#status', 'In Progress')], ['Save. Sita fixes it and sends it again.', gdSave]]]]],
  ['Change and tidy up', [
    ['Edit a task', 'Update any detail', [['Tap the card to open it.', gdOpen('t1')], ['Change what you need.', gdW('#title', 'Call the new printer'), gdP('#priority', 'High')], ['Save.', gdSave]]],
    ['Delete a task', 'Only your own', [['Open a task you created.', gdOpen('t1')], ['Tap <b>Delete task</b>.', gdT('#del')], ['It cannot be undone. Confirm with <b>Delete</b>.', gdT('#erase')]]],
    ['Close without saving', 'Nothing gets lost by mistake', [['Open a task and change something.', gdOpen('t1'), gdW('#title', 'New title')], ['Tap close.', gdT('#close')], ['The app asks first, so you can keep your changes.', gdA('#ask')]]],
    ['Old tasks and alerts', 'Archive and notifications', [['Older finished tasks move to <b>Archive</b>.', gdPage('archive')], ['<b>Notifications</b> shows what happened and what needs you.', gdPage('notes')]]]]]
];
const GD_LIST = GD_TASKS.flatMap(g => g[1]);
const GD_SOON = [['Posts and calendar', 'Posting and dates'], ['Clients', 'Client Directory'], ['Leave and holidays', 'Requests and days off'], ['Policies and Feedback', 'Rules and ideas']];
const GD_ICON = 'M8 5v14l11-7z';

const GD = { n: 0, step: 0, run: 0, paused: false, done: false };
const gdTile = (name, sub, attr) => `<button type="button" class="mtile" ${attr}><span class="mti">${icon(GD_ICON)}</span><span class="mtx"><b>${name}</b><small>${sub}</small></span></button>`;
function guidePage() {
  GD.run++;
  const n = history.state?.gd;
  if (!n) {
    GD.n = 0;
    return heading('App Guide', false) + GD_TASKS.map(([g, list]) => `<h3 class="mgrp">Tasks: ${g}</h3><div class="mgrid">${list.map(l => gdTile(l[0], l[1], `data-gd="${GD_LIST.indexOf(l) + 1}"`)).join('')}</div>`).join('')
      + `<h3 class="mgrp">Coming soon</h3><div class="mgrid">${GD_SOON.map(([a, b]) => gdTile(a, b, 'disabled')).join('')}</div>`;
  }
  if (n !== GD.n) Object.assign(GD, { n, step: 0, paused: false });
  setTimeout(gdStart);
  return heading(GD_LIST[n - 1][0], false) + `<div class="gd"><p class="gdsay" aria-live="polite"></p><div class="gdwin" aria-hidden="true"><div class="gdwait">Loading…</div><i class="gddot"></i></div><div class="gdbar"><i></i></div>
  <div class="gdctl"><button type="button" data-gdc="prev">Back a step</button><button type="button" class="main" data-gdc="play">Pause</button><button type="button" data-gdc="next">Next step</button></div></div>`;
}
const gdLabel = () => { const b = $('view').querySelector('[data-gdc=play]'); if (b) b.textContent = GD.done ? 'Watch again' : GD.paused ? 'Play' : 'Pause'; };

async function gdStart() {
  const win = $('view').querySelector('.gdwin'); if (!win) return;
  const run = ++GD.run, steps = GD_LIST[GD.n - 1][2];
  const [w, h] = innerWidth > 760 ? [1200, 750] : [390, 700], box = win.parentNode.clientWidth;
  const scale = Math.min(1, box / w, Math.max(380, innerHeight - (w > 760 ? 300 : 250)) / h);
  win.style.cssText = `width:${w * scale}px;height:${h * scale}px`;
  win.querySelector('iframe')?.remove();
  const frame = document.createElement('iframe');
  Object.assign(frame, { tabIndex: -1, title: 'Lesson', src: BASE + 'my-tasks' });
  frame.setAttribute('data-guide', ''); frame.style.cssText = `width:${w}px;height:${h}px;transform:scale(${scale})`;
  const cover = win.querySelector('.gdwait'), dot = win.querySelector('.gddot'); cover.hidden = false; GD.done = false; gdLabel();
  const live = () => run === GD.run && frame.isConnected, sleep = ms => new Promise(r => setTimeout(r, ms));
  win.prepend(frame);
  let doc, tries = 0;
  do { await sleep(100); doc = frame.contentDocument; } while (live() && ++tries < 150 && !(doc?.readyState === 'complete' && doc.querySelector('.card')));
  await sleep(500); // lets the app finish its first drawing
  if (!live()) return;
  if (!doc?.querySelector('.card')) { cover.textContent = 'Could not load the lesson. Check your connection and try again.'; return; }
  let quick = GD.step > 0;
  const wait = async ms => { if (quick) return sleep(30); for (let t = 0; live() && (t < ms || GD.paused); t += 50) await sleep(50); };
  const seen = el => el && el.getClientRects().length;
  const find = async sel => { for (let i = 0; i < 20 && live(); i++) { const el = [...doc.querySelectorAll(sel)].find(seen); if (el) return el; await sleep(100); } if (live()) console.warn("GD miss " + sel); return null; };
  const move = async el => {
    const before = el.getBoundingClientRect();
    if (before.top < 60 || before.bottom > h - 80 || before.left < 0 || before.right > w) { el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: quick ? 'instant' : 'smooth' });
      for (let y = NaN, i = 0; i < 30 && live() && y !== el.getBoundingClientRect().top; i++) { y = el.getBoundingClientRect().top; await sleep(quick ? 20 : 100); } // until scrolling has stopped
    }
    const r = el.getBoundingClientRect();
    dot.style.transform = `translate(${(r.left + Math.min(r.width * .6, r.width - 8)) * scale}px, ${(r.top + r.height * .6) * scale}px)`; await wait(900);
  };
  const press = async el => { await move(el); if (!quick) { dot.classList.add('down'); await wait(180); dot.classList.remove('down'); await wait(120); } };
  // a dropdown is drawn as a button beside its hidden <select>
  const control = async sel => { for (let i = 0; i < 20 && live() && !doc.querySelector(sel); i++) await sleep(100); const el = [...doc.querySelectorAll(sel)].find(seen) || doc.querySelector(sel); if (!el) { if (live()) console.warn('GD miss ' + sel); return null; } return seen(el) && !el.matches('select') ? el : el.parentNode.querySelector('.selbtn, .datebtn, button') || el; };
  const acts = {
    point: async sel => { const el = await control(sel); if (!el) return; await move(el); el.classList.add('ghot'); await wait(1400); el.classList.remove('ghot'); },
    tap: async sel => { const el = await find(sel); if (!el) return; await press(el); if (!live()) return; el.click(); await wait(600); },
    type: async (sel, text) => {
      const el = await find(sel); if (!el) return; await press(el); if (!live()) return;
      const rich = el.isContentEditable;
      for (let i = quick ? text.length : 1; i <= text.length && live(); i++) { if (rich) el.textContent = text.slice(0, i); else el.value = text.slice(0, i); el.dispatchEvent(new frame.contentWindow.Event('input', { bubbles: true })); await wait(55); }
    },
    pick: async (sel, value) => {
      const btn = await control(sel); if (!btn) return; await press(btn); btn.click(); await wait(500);
      const opt = [...doc.querySelectorAll('.selpop:not([hidden]) .opt')].find(o => o.textContent.trim() === value);
      if (!live()) return;
      if (opt) { await press(opt); opt.click(); }
      else { const s = doc.querySelector(sel); s.value = value; s.dispatchEvent(new frame.contentWindow.Event('change', { bubbles: true })); }
      await wait(400);
    }
  };
  doc.head.insertAdjacentHTML('beforeend', '<style>.ghot{outline:3px solid var(--brand)!important;outline-offset:3px}</style>');
  const say = $('view').querySelector('.gdsay'), bar = $('view').querySelector('.gdbar i');
  const show = i => { say.innerHTML = `<span>${i + 1}/${steps.length}</span><div>${steps[i][0]}</div>`; bar.style.width = 100 * (i + 1) / steps.length + '%'; };
  const from = GD.step;
  for (let i = 0; i < steps.length && live(); i++) {
    quick = i < from;
    if (!quick) { GD.step = i; cover.hidden = true; show(i); await wait(700); }
    for (const [name, ...args] of steps[i].slice(1)) { if (!live()) return; await acts[name](...args); }
    await wait(1600);
  }
  if (live()) { GD.done = true; gdLabel(); }
}
$('view').addEventListener('click', e => {
  if (page !== 'guide') return;
  const card = e.target.closest('[data-gd]');
  if (card) { history.pushState({ app: 1, gd: +card.dataset.gd }, '', location.href); GD.n = 0; render(); return scrollTo(0, 0); }
  const b = e.target.closest('[data-gdc]'); if (!b) return;
  const last = GD_LIST[GD.n - 1][2].length - 1, act = b.dataset.gdc;
  if (act === 'play' && !GD.done) { GD.paused = !GD.paused; return gdLabel(); }
  GD.step = act === 'next' ? Math.min(last, GD.step + 1) : act === 'prev' ? Math.max(0, GD.step - 1) : 0;
  GD.paused = false; gdStart();
});
if (S && page === 'guide') render();
