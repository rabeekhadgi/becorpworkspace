// ---------- App Guide: short animated lessons, drawn with the app's own colours ----------
const GD = { open: false, i: 0, play: true, timer: 0, typer: 0 };
const GD_CATS = [['Tasks', ['Create a task', 'Do and finish a task', 'Review a task', 'Files and comments']], ['Posts and calendar', ['Make a post', 'Daily, weekly and extra']],
  ['Clients', ['Find client details']], ['Leave and holidays', ['Ask for leave', 'See holidays']], ['Staying updated', ['Notifications and search']], ['Help and rules', ['Policies and Feedback Hub']]];
// [what to point at, words to show]
const GD_STEPS = [['mine', 'Open <b>My Tasks</b>.'], ['new', 'Tap <b>New Task</b>.'], ['title', 'Write a short <b>title</b>.'], ['who', 'Choose <b>who</b> will do it.'],
  ['due', 'Pick the <b>last day</b> to finish. You can skip this.'], ['more', 'Add <b>details or a file</b> if needed. You can skip this.'], ['save', 'Tap <b>Save</b>.'], ['card', 'Done! Find your task on <b>Team Board</b>.']];

function guidePage() {
  clearTimeout(GD.timer); clearInterval(GD.typer);
  if (!GD.open) return heading('App Guide', false) + '<p class="gdlead">Short lessons. Watch, then try it yourself.</p>' + GD_CATS.map(([g, list]) => `<h3 class="mgrp">${g}</h3><div class="gdlist">${list.map(n =>
    n === 'Create a task' ? `<button type="button" class="gdlesson" data-gd="open"><b>${n}</b><span>Watch</span></button>` : `<div class="gdlesson gdsoon"><b>${n}</b><span>Coming soon</span></div>`).join('')}</div>`).join('');
  const f = (k, label) => `<div class="gdf" data-t="${k}"><small>${label}</small><span></span></div>`;
  setTimeout(gdPaint);
  return heading('Create a task', false) + `<div class="gd"><button type="button" class="gdall" data-gd="all">All lessons</button>
  <div class="gdstage" aria-hidden="true">
    <div class="gdtabs"><span data-t="mine">My Tasks</span><span data-t="team">Team Board</span></div>
    <div class="gdboard"><div class="gdbar"><b></b><span class="gdnew" data-t="new">+ New Task</span></div><div class="gdcard" data-t="card"><b>Make a quotation</b><small>Sita · To Do</small></div></div>
    <div class="gdform"><b>New task</b>${f('title', 'Title')}${f('who', 'Assigned to')}${f('due', 'Deadline')}${f('more', 'Description and files')}<span class="gdsave" data-t="save">Save</span></div>
    <i class="gddot"></i>
  </div>
  <p class="gdsay" aria-live="polite"></p>
  <div class="gdctl"><button type="button" data-gd="prev">Back</button><button type="button" data-gd="play"></button><button type="button" data-gd="next">Next</button></div>
  <div class="gddots">${GD_STEPS.map((s, i) => `<button type="button" data-gd-step="${i}" aria-label="Step ${i + 1}"></button>`).join('')}</div>
  <div class="gdtips"><h3>Good to know</h3><p><b>“Title is required.”</b> Write a title first.</p><p><b>“Choose who to assign this to.”</b> Pick a person.</p><p><b>Making a social media post?</b> Choose <b>Posting</b> and add a <b>Post date</b>.</p></div></div>`;
}

function gdPaint() {
  const box = $('view').querySelector('.gdstage'); if (!box) return;
  clearTimeout(GD.timer); clearInterval(GD.typer);
  const i = GD.i, [key, words] = GD_STEPS[i], last = GD_STEPS.length - 1, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  box.classList.toggle('form', i >= 2 && i <= 6); box.classList.toggle('done', i === last);
  box.querySelector('[data-t=mine]').classList.toggle('on', i < last); box.querySelector('[data-t=team]').classList.toggle('on', i === last);
  box.querySelector('.gdbar b').textContent = i === last ? 'Team Board' : 'My Tasks';
  [['title', 2, 'Make a quotation'], ['who', 3, 'Sita'], ['due', 4, '8 Jan'], ['more', 5, 'Send by Friday']].forEach(([k, at, value]) => {
    const out = box.querySelector(`[data-t=${k}] span`); out.textContent = i > at ? value : '';
    if (i === at) { let n = calm ? value.length - 1 : 0; GD.typer = setInterval(() => { out.textContent = value.slice(0, ++n); if (n >= value.length) clearInterval(GD.typer); }, calm ? 0 : 70); }
  });
  box.querySelectorAll('[data-t]').forEach(el => el.classList.toggle('hot', el.dataset.t === key));
  const dot = box.querySelector('.gddot'), el = box.querySelector(`[data-t=${key}]`);
  // offsets, not screen positions, so a panel that is still sliding in does not throw the pointer off
  let x = el.offsetWidth * .7, y = el.offsetHeight * .6;
  for (let n = el; n && n !== box; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
  dot.style.transform = `translate(${x}px, ${y}px)`;
  dot.classList.remove('tap'); void dot.offsetWidth; dot.classList.add('tap');
  $('view').querySelector('.gdsay').innerHTML = `<span>${i + 1}</span><div>${words}</div>`;
  $('view').querySelector('[data-gd=play]').textContent = GD.play ? 'Pause' : i === last ? 'Replay' : 'Play';
  $('view').querySelector('[data-gd=prev]').disabled = !i; $('view').querySelector('[data-gd=next]').disabled = i === last;
  $('view').querySelectorAll('[data-gd-step]').forEach((b, n) => b.classList.toggle('on', n === i));
  if (GD.play) GD.timer = setTimeout(() => { if (!box.isConnected) return; if (i === last) GD.play = false; else GD.i++; gdPaint(); }, 3500);
}

$('view').addEventListener('click', e => {
  if (page !== 'guide') return;
  const b = e.target.closest('[data-gd], [data-gd-step]'); if (!b) return;
  const act = b.dataset.gd, last = GD_STEPS.length - 1;
  if (act === 'open' || act === 'all') { Object.assign(GD, { open: act === 'open', i: 0, play: !matchMedia('(prefers-reduced-motion: reduce)').matches }); return render(); }
  if (act === 'play') { if (!GD.play && GD.i === last) GD.i = 0; GD.play = !GD.play; }
  else { GD.play = false; GD.i = act === 'prev' ? Math.max(0, GD.i - 1) : act === 'next' ? Math.min(last, GD.i + 1) : +b.dataset.gdStep; }
  gdPaint();
});
if (S && page === 'guide') render();
