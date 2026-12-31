// Notifications: comments by others on tasks I created or hold, plus anyone mentioning me
const seenKey = () => 'bw:seen:' + S.me.email;
const seenAt = () => localStorage.getItem(seenKey()) || '';
function inbox() {
  const mine = new Set(S.tasks.filter(t => t.creator === S.me.email || t.assignee === S.me.email).map(t => t.id));
  const comments = S.comments.filter(c => c.by !== S.me.email && S.tasks.some(t => t.id === c.taskId) && (mine.has(c.taskId) || tagsOf(c).includes(S.me.username)));
  const assigned = S.tasks.filter(t => t.assignee === S.me.email && t.assignedBy && t.assignedBy !== S.me.email && t.assignedAt)
    .map(t => ({ id: 'a-' + t.id, kind: 'assign', taskId: t.id, by: t.assignedBy, at: t.assignedAt, text: '' }));
  const moved = [];
  S.tasks.forEach(t => {
    const me = S.me.email, add = (k, by, at) => moved.push({ id: k[0] + k[1] + '-' + t.id, kind: k, taskId: t.id, by, at, text: '' });
    if (t.status === 'Approved' && t.approvedAt && t.approvedBy !== me && (t.assignee === me || pubOf(t) === me)) add(pubOf(t) === me ? 'ready' : 'approved', t.approvedBy, t.approvedAt);
    if (t.changesAt && t.changesBy !== me && !waiting(t) && t.status !== 'Done') {
      if (t.assignee === me) add('changes', t.changesBy, t.changesAt);
      else if (t.changesSched && pubOf(t) === me) add('unschedule', t.changesBy, t.changesAt);
    }
    if (isPost(t) && t.status !== 'Done' && (t.status !== 'Approved' || t.pubAt > t.approvedAt) && t.pubAt && t.pubBy !== me && pubOf(t) === me) add('publisher', t.pubBy, t.pubAt);
    if ((t.reviewer || t.creator) === me && /review/i.test(t.status) && t.reviewAt && t.reviewBy !== me) moved.push({ id: 'r-' + t.id, kind: 'review', taskId: t.id, by: t.reviewBy, at: t.reviewAt, text: '' });
    if (t.creator === me && t.status === 'Done' && t.completedBy && t.completedBy !== me) moved.push({ id: 'd-' + t.id, kind: 'done', taskId: t.id, by: t.completedBy, at: t.completedAt, text: '' });
  });
  return comments.concat(assigned, moved, hdDone()).sort((a, b) => b.at.localeCompare(a.at));
}
const N = { who: '', client: '', unread: false, tab: route() === 'requests' ? 'requests' : 'activity' };
const unread = () => { const read = readSet(); return inbox().filter(c => isUnread(c, read)).length; };
// A notification stays unread until you open that one. seenAt is only the starting point: it no longer moves.
const readKey = () => 'bw:read:' + S.me.email, itemKey = c => c.id + '|' + c.at;
const readSet = () => { try { return new Set(JSON.parse(localStorage.getItem(readKey())) || []); } catch (e) { return new Set(); } };
const isUnread = (c, read) => c.at > seenAt() && !read.has(itemKey(c));
function markOne(key) { const read = readSet().add(key); localStorage.setItem(readKey(), JSON.stringify([...read].slice(-500))); syncReads(true); }

// Read status is shared through the sheet. localStorage keeps a copy, so anything not saved yet is sent again later.
let readsBusy = false;
const newestReads = keys => [...new Set(keys)].sort((a, b) => String(a.split('|')[1]).localeCompare(String(b.split('|')[1]))).slice(-500);
function applyReads(r) {
  localStorage.setItem(seenKey(), r.base);
  localStorage.setItem(readKey(), JSON.stringify(newestReads([...r.read, ...readSet()])));
}
async function syncReads(had) {
  if (!token || !S || !('reads' in S) || readsBusy) return; // no 'reads' means the backend is not updated yet
  const email = S.me.email, flag = 'bw:synced:' + email, r = S.reads;
  const first = !r || (had && !localStorage.getItem(flag)); // this device's history goes up once
  if (!first) { applyReads(r); localStorage.setItem(flag, '1'); }
  const local = [...readSet()], missing = r ? local.filter(k => !r.read.includes(k)) : local;
  if (!first && !missing.length) return;
  let saved = false;
  readsBusy = true;
  try {
    const res = await api('reads', first ? { base: seenAt(), read: local } : { read: missing });
    if (S && S.me.email === email) { S.reads = res.reads; applyReads(res.reads); localStorage.setItem(flag, '1'); keep(); badge(); saved = true; }
  } catch (e) { console.warn(e.message); } // tried again on the next refresh
  readsBusy = false;
  if (saved && [...readSet()].some(k => !S.reads.read.includes(k))) syncReads(true); // opened while saving
}
setInterval(() => { if (!document.hidden) syncReads(true); }, 30000);
// Your unfinished tasks that are past their due date
const overdue = () => S.tasks.filter(lateOn);
// The Alerts number: unread activity plus overdue tasks, which stay counted until they are finished
function badge() { const n = unread() + hdUnread() + overdue().length + (typeof lvUnread === 'function' ? lvUnread() : 0); /* [LEAVE] */ $('nbadge').hidden = !n; $('nbadge').textContent = n > 99 ? '99+' : n; }
// Marks only the unread items you can see, so filters and search are respected
const markAllButton = any => any ? `<button type="button" class="mra" data-readall title="Mark all as read" aria-label="Mark all as read">${icon('M2 13l4 4 8-9M11 16l1 1 9-10')}<span>Mark all as read</span></button>` : '';
function markAllRead() {
  const keys = [...$('view').querySelectorAll('.notif.new')].filter(e => e.offsetParent).map(e => e.dataset.key || e.dataset.lvKey);
  if (!keys.length) return;
  localStorage.setItem(readKey(), JSON.stringify(newestReads([...readSet(), ...keys])));
  syncReads(true); render();
}
function notes() {
  const read = readSet(), all = inbox(), n = all.filter(c => isUnread(c, read)).length, taskOf = c => S.tasks.find(x => x.id === c.taskId) || {};
  const t0 = today(), mineLate = overdue();
  const view = N.tab === 'overdue' || N.tab === 'requests' || (N.tab === 'feedback' && hdBoss()) ? N.tab : 'activity';
  const pick = (key, label, opts, fn) => `<select data-n="${key}" class="${N[key] ? 'act' : ''}" aria-label="${label}"><option value="">${label}</option>${options(opts, N[key], fn)}</select>`;
  const tabs = `<div class="bar"><div class="seg" role="group" aria-label="Notifications view">${[['activity', 'Activity', n, 'M3 12h4l3-7 4 14 3-7h4'], ['overdue', 'Overdue', mineLate.length, PATH.clock], ['requests', 'Requests', typeof lvUnread === 'function' ? lvUnread() : 0 /* [LEAVE] */, 'M4 13l2-8h12l2 8v6H4zM4 13h5l1 2h4l1-2h5'], ...(hdBoss() ? [['feedback', 'Feedback', hdUnread(), PATH.cmt]] : [])].map(([k, l, c, d]) => `<button data-ntab="${k}" class="${view === k ? 'on' : ''}" aria-pressed="${view === k}">${icon(d)}${l}${c ? ` <span class="cnt">${c}</span>` : ''}</button>`).join('')}</div></div>`;
  if (view === 'requests') {
    return heading('Notifications', false) + tabs
      + `<div class="bar fbar"><span class="fl" title="Filters">${icon(PATH.filter)}Filters</span><label class="chip"><input type="radio" name="req" data-n="req" value="pending" ${N.req === 'pending' ? 'checked' : ''}>${icon(PATH.clock)}<span class="ct" data-t="Pending">Pending</span></label><label class="chip"><input type="radio" name="req" data-n="req" value="approved" ${N.req === 'approved' ? 'checked' : ''}>${icon('M5 12l4 4 10-10')}<span class="ct" data-t="Approved">Approved</span></label><label class="chip"><input type="radio" name="req" data-n="req" value="rejected" ${N.req === 'rejected' ? 'checked' : ''}>${icon(PATH.x)}<span class="ct" data-t="Rejected">Rejected</span></label><button class="clear" data-nclear ${N.req ? '' : 'hidden'}>${icon(PATH.x)}Clear filters</button>${markAllButton(typeof lvUnread === 'function' && lvUnread())}</div>`
      + (typeof lvNotesHtml === 'function' ? lvNotesHtml() : '<p class="empty">No requests yet. They will show up here.</p>'); // [LEAVE]
  }
  if (view === 'feedback') return heading('Notifications', false) + tabs + hdTabHtml(read);
  if (view === 'overdue') {
    const clients = [...new Set(mineLate.map(t => t.client).filter(Boolean))];
    const late = mineLate.filter(t => !N.client || t.client === N.client).sort((a, b) => lateOn(a).localeCompare(lateOn(b)));
    return heading('Notifications', false) + tabs
      + `<div class="bar fbar"><span class="fl" title="Filters">${icon(PATH.filter)}Filters</span>${pick('client', 'All clients', clients)}<button class="clear" data-nclear ${N.client ? '' : 'hidden'}>${icon(PATH.x)}Clear filters</button></div>`
      + (late.map(t => {
        const on = lateOn(t), d = Math.round((Date.parse(t0) - Date.parse(on)) / 864e5);
        return `<button class="notif" data-id="${esc(t.id)}"><span class="ode">${icon(PATH.cal)}</span><span class="nb"><span class="nt"><b>${esc(t.title)}</b> is overdue</span>${nLine(`${isPost(t) && on === t.postOn ? 'Post date' : 'Due'} ${esc(day(on))} · ${d} ${d === 1 ? 'day' : 'days'} overdue${t.client ? ' · ' + esc(t.client) : ''}`)}</span></button>`;
      }).join('') || `<p class="empty">${mineLate.length ? 'No overdue tasks match this filter.' : 'No overdue tasks. Nice work!'}</p>`);
  }
  const people = [...new Set(all.map(c => c.by))].filter(isActiveMember), clients = [...new Set(all.map(c => taskOf(c).client).filter(Boolean))];
  const list = all.filter(c => (!N.who || c.by === N.who) && (!N.client || taskOf(c).client === N.client) && (!N.unread || isUnread(c, read)));
  return heading('Notifications', false) + tabs
    + `<div class="bar fbar"><span class="fl" title="Filters">${icon(PATH.filter)}Filters</span>${pick('who', 'Everyone', people, name)}${pick('client', 'All clients', clients)}<label class="chip"><input type="checkbox" data-n="unread" ${N.unread ? 'checked' : ''}>${icon('M4 6h16v12H4zM4 7l8 6 8-6')}<span class="ct" data-t="Unread only">Unread only</span></label><button class="clear" data-nclear ${N.who || N.client || N.unread ? '' : 'hidden'}>${icon(PATH.x)}Clear filters</button>${markAllButton(list.some(c => isUnread(c, read)))}`
    + `</div>`
    + (list.map(c => {
      if (c.kind === 'help') return hdNoteHtml(c, isUnread(c, read));
      const t = taskOf(c), assign = c.kind === 'assign', tagged = !c.kind && tagsOf(c).includes(S.me.username), fresh = isUnread(c, read);
      const extra = c.kind === 'ready' || c.kind === 'publisher' ? esc('Post date ' + day(t.postOn)) : assign ? esc([t.priority, t.due ? 'Due ' + day(t.due) : ''].filter(Boolean).join(' · ')) : c.deleted ? '<i class="gone">Comment deleted</i>' : mentionHtml(c.text);
      return `<button class="notif${fresh ? ' new' : ''}" data-id="${esc(t.id)}" data-key="${esc(itemKey(c))}"${c.kind ? '' : ` data-comment="${esc(c.id)}"`}>${avatar(c.by)}<span class="nb"><span class="nt"><b>${esc(name(c.by))}</b> ${c.kind === 'review' ? 'asked you to review' : c.kind === 'done' ? (isPost(t) ? 'posted' : 'completed') : c.kind === 'approved' ? 'approved' : c.kind === 'ready' ? 'approved, ready to post:' : c.kind === 'changes' ? 'asked for changes on' : c.kind === 'unschedule' ? 'sent back, cancel the scheduled post:' : c.kind === 'publisher' ? 'set you to publish' : assign ? 'assigned you a task:' : tagged ? 'mentioned you in' : 'commented on'} <b>${esc(t.title)}</b></span>${nLine([t.client ? esc(t.client) : '', extra ? `<span class="nx">${extra}</span>` : ''].filter(Boolean).join(' · '), fmtAt(c.at))}</span>${fresh ? '<i class="dot"></i>' : ''}</button>`;
    }).join('') || `<p class="empty">${all.length ? 'No notifications match these filters.' : 'No notifications yet. They will show up here.'}</p>`);
}


// The second line of every notification card: the details are cut to fit, the date always shows
function nLine(detail, date) {
  return `<small class="nd">${detail ? `<span>${detail}</span>` : ''}${date ? `<span class="nat">${detail ? ' · ' : ''}${esc(date)}</span>` : ''}</small>`;
}
