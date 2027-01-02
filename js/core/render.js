let shown;
let clearSeen = ''; // the Clear button only slides in the first time it shows
function draw() {
  if (page === 'mine' || page === 'team') F = FS[page];
  if (page !== 'settings') AVED.open = false;
  const tabs = { mine: 'My Tasks', team: 'Team Board' };
  const fresh = shown !== page; shown = page;
  syncHash();
  document.body.dataset.view = page;
  const had = localStorage.getItem(seenKey()) !== null;
  if (!had) localStorage.setItem(seenKey(), (inbox()[0] || {}).at || '');
  syncReads(had);
  document.body.classList.remove('out');
  $('nav').hidden = false;
  document.querySelectorAll('[data-page]').forEach((b, i) => {
    b.classList.toggle('on', b.dataset.page === page);
    if (b.dataset.page === page) b.parentElement.style.setProperty('--i', i);
  });
  badge();
  $('meav').innerHTML = avatar(S.me.email) + `<span class="mn"><b>${esc(S.me.name)}</b><small>${esc(S.me.role || '')}</small></span>${icon(PATH.chev)}`; $('mename').textContent = S.me.name; $('merole').textContent = S.me.role || '';
  $('view').className = '';
  if (fresh) { void $('view').offsetWidth; $('view').className = 'enter'; } // restarts the fade
  const swiped = fresh ? 0 : $('view').querySelector('.frow')?.scrollLeft || 0;
  $('gq').placeholder = page === 'notes' ? 'Search notifications' : 'Search every task, client or person';
  if (page === 'archive') $('view').innerHTML = archive();
  else if (page === 'settings') $('view').innerHTML = settings();
  else if (page === 'notes') $('view').innerHTML = notes();
  else if (page === 'more') $('view').innerHTML = heading('More', false) + '<div id="morebody">' + moreBody() + '</div>';
  else if (page === 'shortcuts') $('view').innerHTML = keysPage();
  else if (page === 'holidays') $('view').innerHTML = holidaysPage();
  else if (page === 'policies') $('view').innerHTML = policiesPage();
  else if (page === 'clients') $('view').innerHTML = clientsPage(); // [CLIENT-DIR]
  else if (page === 'leave') $('view').innerHTML = leavePage(); // [LEAVE]
  else if (page === 'help') $('view').innerHTML = helpPage();
  else if (page === 'guide') $('view').innerHTML = guidePage();
  else if (page === 'calendar') { if (fresh) Object.assign(CAL, { tab: 'cal', m: '', client: '' }); $('view').innerHTML = calendarPage(); } // opens on the current month
  else {
    const mine = S.tasks.filter(t => (page !== 'mine' || myTask(t)) && (t.status !== 'Done' || t.completedAt.slice(0, 10) >= S.week));
    const done = mine.filter(t => t.status === 'Done').length;
    $('view').innerHTML = heading(tabs[page])
      + `<div class="strip${fresh ? ' fresh' : ''}"><span>${done} of ${mine.length} done this week</span><div class="track"><i style="width:${100 * done / (mine.length || 1)}%"></i></div></div>`
      + filters() + '<div id="boardbox"></div>';
    paintBoard();
  }
  if (page === 'settings' || page === 'shortcuts' || page === 'holidays' || page === 'policies' || page === 'clients' || page === 'leave' || page === 'help' || page === 'calendar' || page === 'guide') $('view').insertAdjacentHTML('afterbegin', `<div class="backrow"><button type="button" data-back>${icon(PATH.prev)}Back</button></div>`);
  enhance($('view'));
  const row = $('view').querySelector('.frow'); if (row) row.scrollLeft = swiped;
  const cl = $('view').querySelector('.clear:not([hidden])'); if (cl && clearSeen === page) cl.style.animation = 'none'; clearSeen = cl ? page : '';
}
const render = () => S && motion(() => { try { draw(); } catch (e) { console.error(e); $('view').innerHTML = '<p class="empty">Could not open this page: ' + esc(e.message) + '</p>'; } });
function toast(text, label, run) {
  const el = document.createElement('div'), box = $('toasts');
  el.className = 'toast'; el.textContent = text;
  if (label) {
    const b = document.createElement('button'); b.textContent = label;
    b.onclick = e => { e.stopPropagation(); el.remove(); run(); }; el.append(b);
  }
  box.append(el);
  if (box.showPopover) { if (box.matches(':popover-open')) box.hidePopover(); box.showPopover(); }
  setTimeout(() => el.remove(), 6000);
}
