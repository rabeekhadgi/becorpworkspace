// Shortcuts. N: add (task, holiday, leave request, policy, client), N N: holidays from a list, /: search, g then a letter: go to a page, 1 2 3: notification tabs, g then k: this list
const GO = { m: 'mine', t: 'team', a: 'archive', n: 'notes', h: 'holidays', l: 'leave', p: 'policies', c: 'clients', s: 'settings', o: 'more', k: 'shortcuts' };
let gAt = 0, plusAt = 0;
const isAdd = e => e.key === 'n' || e.key === 'N';
document.addEventListener('keydown', e => {
  if ($('lb').open) {
    if (e.key === 'ArrowLeft') $('lb').querySelector('[data-prev]')?.click();
    if (e.key === 'ArrowRight') $('lb').querySelector('[data-next]')?.click();
    return;
  }
  const typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable;
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) { if ($('dlg').open && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) ($('save') || $('pf-save'))?.click(); return; }
  if (S && isAdd(e) && $('hdlg').open && page === 'holidays' && Date.now() - plusAt < 500) { // second N: switch the open form to "From a list"
    e.preventDefault(); plusAt = 0; $('hdlg').querySelector('[data-hmode="list"]')?.click(); return;
  }
  if (!S || typing || document.querySelector('dialog[open]')) return;
  const k = e.key, now = Date.now();
  if (gAt && now - gAt < 1500) { // g, then a letter
    gAt = 0;
    const to = GO[k.toLowerCase()];
    if (to) { e.preventDefault(); if (to === 'notes') N.tab = 'activity'; page = to; render(); }
    return;
  }
  gAt = 0;
  if (k === 'g') { gAt = now; return; }
  if (isAdd(e)) {
    const add = { mine: 'task', team: 'task', archive: 'task', holidays: '[data-hadd]', leave: '[data-lv-new]', policies: '[data-pnew]', clients: '[data-cd-add]' }[page];
    if (!add) return;
    e.preventDefault(); plusAt = now;
    if (add === 'task') openTask(blank()); else document.querySelector('#view ' + add)?.click();
    return;
  }
  if (k === '/') {
    const box = { mine: 'gq', team: 'gq', archive: 'gq', notes: 'gq', more: 'mq', policies: 'pq' }[page];
    if (box && $(box)) { e.preventDefault(); $(box).focus(); }
    return;
  }
  if (page === 'notes' && '123'.includes(k)) document.querySelector(`[data-ntab="${['activity', 'overdue', 'requests'][k - 1]}"]`)?.click();
});
addEventListener('beforeunload', e => { if (jobs.length || BIGS.size) e.preventDefault(); });
const sync = () => { if (token && S && !document.hidden && !$('dlg').open && !$('lb').open && !document.querySelector('.dragging, .selpop:not([hidden]), .datepop:not([hidden])') && !/INPUT|SELECT/.test(document.activeElement.tagName)) load(); };
setInterval(sync, 30000);
document.addEventListener('visibilitychange', sync);
