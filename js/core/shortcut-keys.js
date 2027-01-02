// Shortcuts. N: add (task, holiday, leave request, policy, client), N N: holidays from a list, /: search, g then a letter: go to a page, 1 2 3 4: notification tabs, g then k: this list
const GO = { m: 'mine', t: 'team', a: 'archive', n: 'notes', h: 'holidays', l: 'leave', p: 'policies', c: 'clients', s: 'settings', o: 'more', k: 'shortcuts', f: 'help', d: 'calendar' };
let gAt = 0, plusAt = 0;
const isAdd = e => e.key === 'n' || e.key === 'N';
document.addEventListener('keydown', e => {
  if ($('lb').open) {
    if (e.key === 'ArrowLeft') $('lb').querySelector('[data-prev]')?.click();
    if (e.key === 'ArrowRight') $('lb').querySelector('[data-next]')?.click();
    return;
  }
  const typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable;
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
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
    const add = { mine: 'task', team: 'task', archive: 'task', holidays: '[data-hadd]', leave: '[data-lv-new]', policies: '[data-pnew]', clients: '[data-cd-add]', calendar: '[data-cal-bulk]' }[page];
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
  if (page === 'calendar') {
    const to = { ArrowLeft: '[data-cal-step="-1"]', ArrowRight: '[data-cal-step="1"]', 1: '[data-cal-tab=cal]', 2: '[data-cal-tab=prog]' }[k];
    if (to) { e.preventDefault(); document.querySelector('#view ' + to)?.click(); }
  }
  if (page === 'notes' && '1234'.includes(k)) document.querySelector(`[data-ntab="${['activity', 'overdue', 'requests', 'feedback'][k - 1]}"]`)?.click();
});
// Forms: Enter moves to the next field, Ctrl/Cmd + Enter saves
const FORM_BOXES = '#dlg, #hdlg, #cdlg, #lvdlg, #caldlg, .prof, .inv, .mrow.tedit, .hdform';
const FORM_SAVES = '#save, #pf-save, [data-hsave], [data-hprev], [data-hbsave], [data-cd-save], [data-cal-save], [data-lv-send], [data-hd-send], [data-rename], [data-invite], [data-msave]';
const FORM_FIELDS = 'input:not([type=hidden], [type=file], [type=checkbox], [type=radio]), textarea, .selbtn, [contenteditable=true]';
function nextField(from) {
  const form = from.closest(FORM_BOXES); if (!form) return;
  const list = [...form.querySelectorAll(FORM_FIELDS)].filter(x => !x.disabled && x.getClientRects().length && !x.closest('.selpop, .datepop'));
  const i = list.indexOf(from);
  if (i >= 0) list[i + 1]?.focus(); // the last field stays put: Enter never saves
}
document.addEventListener('keydown', e => {
  if (!S || e.key !== 'Enter' || e.isComposing || $('ask').open) return;
  if (e.ctrlKey || e.metaKey) {
    const form = e.target.closest?.(FORM_BOXES) || document.querySelector('#dlg[open], #hdlg[open], #cdlg[open], #lvdlg[open]');
    if (!form) return;
    e.preventDefault(); if (!e.repeat) form.querySelector(FORM_SAVES)?.click();
  } else if (!e.shiftKey && !e.altKey && !e.defaultPrevented && e.target.matches?.('input:not([type=file], [type=button], [type=submit])') && e.target.closest(FORM_BOXES)) {
    e.preventDefault(); if (!e.repeat) nextField(e.target);
  }
});
document.addEventListener('focusin', e => { if (e.target.tagName === 'INPUT' && e.target.closest(FORM_BOXES)) e.target.enterKeyHint = 'next'; }); // phone keyboards show "Next"
addEventListener('beforeunload', e => { if (jobs.length || BIGS.size) e.preventDefault(); });
// The doorbell: Firebase holds only the time of the last change. When it moves, the app asks Apps Script what changed
const BELL = 'https://becorp-workspace-rabi-default-rtdb.asia-southeast1.firebasedatabase.app/v.json';
let bell = null, rung, syncDue = false, syncing = false, askedAt = Date.now();
const canSync = () => token && S && !document.hidden && !$('dlg').open && !$('lb').open && !(page === 'help' && (HD.text || HD.files.length)) && !document.querySelector('.dragging, .selpop:not([hidden]), .datepop:not([hidden])') && !/INPUT|SELECT/.test(document.activeElement.tagName);
async function sync() {
  if (syncing || !canSync()) return; // a waiting change is picked up a few seconds later
  syncing = true; askedAt = Date.now();
  const wasDue = syncDue; syncDue = false;
  let ok = false;
  try { ok = await load(); } finally { syncing = false; if (!ok && wasDue) syncDue = true; }
  if (ok && syncDue) setTimeout(sync, 1000); // it rang again while loading
}
// listens only while the app is on screen
function listen() {
  if (document.hidden || !token) { if (bell) bell.close(); bell = null; return; }
  if (bell && bell.readyState !== 2) return;
  bell = new EventSource(BELL);
  bell.addEventListener('put', ev => {
    const v = JSON.parse(ev.data).data;
    if (rung !== undefined && v !== rung) { syncDue = true; sync(); }
    rung = v;
  });
}
// without the doorbell it checks every 30 seconds as before; with it, only every 5 minutes as a backup
setInterval(() => {
  listen();
  const age = Date.now() - askedAt;
  if ((syncDue && age >= 5000) || age >= (bell && bell.readyState === 1 ? 300000 : 30000)) sync();
}, 3000);
document.addEventListener('visibilitychange', () => { listen(); sync(); });
