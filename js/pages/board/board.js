// Every card is the same size with the same four rows: title, client and description, status, footer
const STAT = { cal: PATH.cal, clock: PATH.clock, alert: 'M12 8v5M12 16v.5M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', tick: 'M5 12l4 4 10-10' };
// the status pill: what the column heading does not already say
function cardStatus(t) {
  const now = today(), post = isPost(t);
  if (t.status === 'Done') return { text: t.completedAt ? day(t.completedAt.slice(0, 10)) : 'Done', tone: 'green', mark: 'tick', title: 'Completed' };
  if (post && t.postOn && t.postOn < now) return t.status === 'Approved' && t.scheduled
    ? { text: 'Confirm posted · ' + day(t.postOn), tone: 'amber', mark: 'clock', title: 'Scheduled date has passed' }
    : { text: 'Post missed · ' + day(t.postOn), tone: 'red', mark: 'alert', title: 'Post date (overdue)' };
  if (post && t.status === 'Approved') {
    if (!t.postOn) return { text: 'No post date', tone: 'neutral', mark: 'cal', title: 'Post date' };
    const is = t.postOn === now;
    if (t.scheduled) return { text: 'Scheduled · ' + (is ? 'today' : day(t.postOn)), tone: 'green', mark: 'tick', title: 'Post date' };
    return { text: (is ? 'Post today · ' : 'To post · ') + day(t.postOn), tone: is ? 'amber' : 'neutral', mark: is ? 'clock' : 'cal', title: 'Post date' };
  }
  if (!t.due) return { text: 'No deadline', tone: 'neutral', mark: 'cal', title: 'Deadline' };
  const due = { due: true };
  if (t.due < now) return waiting(t)
    ? { ...due, text: 'Was due ' + day(t.due), tone: 'neutral', mark: 'cal', title: 'Deadline' }
    : { ...due, text: 'Overdue · ' + day(t.due), tone: 'red', mark: 'alert', title: 'Deadline (overdue)' };
  if (t.due === now) return { ...due, text: 'Due today · ' + day(t.due), tone: 'amber', mark: 'clock', title: 'Deadline (due today)' };
  return { ...due, text: 'Due · ' + day(t.due), tone: 'neutral', mark: 'cal', title: 'Deadline' };
}
const fileCount = t => { try { return JSON.parse(t.files || '[]').length; } catch (e) { return 0; } };
const URGENT = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4L2 20h20zM12 10v4M12 17v.5"/></svg>`;
function card(t) {
  const st = cardStatus(t);
  const n = S.comments.filter(c => c.taskId === t.id && !c.deleted).length, files = fileCount(t);
  const plain = unmark(t.description).replace(/\s*\n\s*/g, '  ');
  const mine = t.creator === S.me.email;
  return `<button class="card ${esc(t.priority)}" data-id="${esc(t.id)}">
  ${mine ? `<span class="cdel" data-cdel title="Delete task" aria-label="Delete task">${icon(PATH.x)}</span>` : ''}<span class="cpen" data-qa="title" title="Edit title" aria-label="Edit title">${icon('M5 19h4L19 9l-4-4L5 15zM13 7l4 4')}</span><b title="${esc(t.title)}">${esc(t.title)}</b>
  <span class="cctx">${t.client ? `<span class="cl" title="${esc(t.client)}"${mine ? ' data-qa="client"' : ''}><i></i><span>${esc(t.client)}</span></span>` : ''}${plain ? `<span class="desc">${esc(plain).replace(/([☐☑]) ?/g, (m, b) => `<i${b === '☑' ? ' class="on"' : ''}></i>`)}</span>` : ''}</span>
  <span class="crow2"><span class="cstat ${st.tone}"${mine && st.due ? ' data-qa="due"' : ''} title="${st.title}">${icon(STAT[st.mark])}<em>${esc(st.text)}</em></span></span>
  <span class="cfoot"><span class="pri ${esc(t.priority)}"${mine ? ' data-qa="priority"' : ''} title="Priority: ${esc(t.priority)}">${t.priority === 'Urgent' ? URGENT : bars(t.priority)}<em>${esc(t.priority)}</em></span>
  ${files ? `<span class="num" title="Attachments">${icon(PATH.file)}${files > 99 ? '99+' : files}</span>` : ''}${n ? `<span class="num" title="Comments">${icon(PATH.cmt)}${n > 99 ? '99+' : n}</span>` : ''}${t.assignee ? avatar(t.assignee, ' data-qa="assignee"') : '<span class="av none" data-qa="assignee" title="No one">?</span>'}</span></button>`;
}
const options = (list, sel, label = x => x) => list.map(v => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(label(v))}</option>`).join('');
const ord = t => t.sort === undefined || t.sort === '' ? Infinity : Number(t.sort);
function board(list) {
  return '<div class="board">' + S.statuses.map(s => {
    const items = list.filter(t => t.status === s && (s !== 'Done' || t.completedAt.slice(0, 10) >= S.week)).sort(page === 'team' ? (a, b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '') : (a, b) => { const x = ord(a), y = ord(b); return x === y ? 0 : x < y ? -1 : 1; });
    return `<section class="col" data-status="${esc(s)}"><h3><span class="ring"></span>${esc(s)} <small>${items.length}</small></h3>${items.map(card).join('') || '<p class="empty">Nothing here yet</p>'}</section>`;
  }).join('') + '</div>';
}
const heading = (title, add = true) => `<div class="head"><div><h2 class="title">${esc(title)}</h2></div>${add ? `<div class="actions"><button class="main" data-new title="Shortcut: N">${icon(PATH.plus)}New Task</button></div>` : ''}</div>`;
const isActive = n => !cdAll().some(c => c.displayName === n && c.status === 'Past');
const clientList = () => [...new Set(S.clients.concat(S.tasks.map(t => t.client).filter(Boolean)))];
const addDays = (d, n) => { const x = new Date(d + 'T00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const anyFilter = () => F.who || F.priority || F.client || F.late;
function filtered() {
  return S.tasks.filter(t => (page !== 'mine' || myTask(t))
    && (page !== 'team' || !F.who || t.assignee === F.who)
    && (!F.priority || t.priority === F.priority) && (!F.client || t.client === F.client)
    && (!F.late || isLate(t)));
}
function filters() {
  const pick = (key, all, list, label) => `<select data-f="${key}" class="${F[key] ? 'act' : ''}" aria-label="${all}"><option value="">${all}</option>${options(list, F[key], label)}</select>`;
  return `<div class="bar fbar"><span class="fl" title="Filters">${icon(PATH.filter)}Filters</span>${page === 'team' ? pick('who', 'Everyone', S.members.map(m => m.email), name) : ''}${pick('client', 'All clients', clientList().filter(isActive))}${pick('priority', 'All priorities', S.priorities)}
  <label class="chip"><input type="checkbox" data-f="late" ${F.late ? 'checked' : ''}>${icon(PATH.clock)}<span class="ct" data-t="Overdue only">Overdue only</span></label><button id="clr" class="clear" data-clear ${anyFilter() ? '' : 'hidden'}>${icon(PATH.x)}Clear filters</button></div>`;
}
