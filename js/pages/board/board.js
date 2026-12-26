// Cards grow with their title: long titles wrap to two lines, a description is cut with "…"
function card(t) {
  const post = isPost(t) && t.status === 'Approved', date = post ? t.postOn : t.due;
  const wait = !post && waiting(t) && t.due && t.due < today();
  const late = date && !wait && t.status !== 'Done' && date < today();
  const soon = date && !wait && t.status !== 'Done' && !late && date === today();
  const word = post ? (t.scheduled ? 'Scheduled · ' : 'To post · ') : '';
  const n = S.comments.filter(c => c.taskId === t.id && !c.deleted).length;
  const plain = unmark(t.description).replace(/\s*\n\s*/g, '  ');
  const mine = t.creator === S.me.email;
  return `<button class="card ${esc(t.priority)}" data-id="${esc(t.id)}">
  ${mine ? `<span class="cdel" data-cdel title="Delete task" aria-label="Delete task">${icon(PATH.x)}</span>` : ''}<span class="cpen" data-qa="title" title="Edit title" aria-label="Edit title">${icon('M5 19h4L19 9l-4-4L5 15zM13 7l4 4')}</span><b title="${esc(t.title)}">${esc(t.title)}</b>
  ${t.client ? `<span class="cl" title="${esc(t.client)}"${mine ? ' data-qa="client"' : ''}><i></i><span>${esc(t.client)}</span></span>` : ''}${plain ? `<span class="desc">${esc(plain)}</span>` : ''}
  <span class="meta"><span class="pri ${esc(t.priority)}"${mine ? ' data-qa="priority"' : ''} title="Priority: ${esc(t.priority)}">${bars(t.priority)}<em>${esc(t.priority)}</em></span>
  <span class="dd">${date || wait ? `<span class="${late ? 'late' : soon ? 'soon' : ''}"${mine && !post ? ' data-qa="due"' : ''} title="${post ? 'Post date' : wait ? 'Waiting for review' : 'Deadline'}${late ? ' (overdue)' : soon ? ' (due soon)' : ''}">${icon(PATH.cal)}<em>${wait ? 'Waiting for review' : word + esc(day(date))}</em></span>` : ''}</span>
  <span class="cm"${n ? ' title="Comments"' : ''}>${n ? icon(PATH.cmt) + (n > 99 ? '99+' : n) : ''}</span>${avatar(t.assignee, ' data-qa="assignee"')}</span></button>`;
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
