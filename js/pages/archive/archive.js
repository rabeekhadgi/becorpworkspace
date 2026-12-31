// Archive: tasks completed before this week, newest first
const A = { who: '', client: '', from: '', to: '' };
const anyA = () => A.who || A.client || A.from || A.to;
const dateFull = d => new Date(d + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const archiveAll = () => S.tasks.filter(t => t.status === 'Done' && t.completedAt.slice(0, 10) < S.week);
function archiveRows() {
  const all = archiveAll();
  const list = all.filter(t => (!A.who || t.assignee === A.who) && (!A.client || t.client === A.client)
    && (!A.from || t.completedAt.slice(0, 10) >= A.from) && (!A.to || t.completedAt.slice(0, 10) <= A.to))
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  if (!list.length) return `<p class="empty">${all.length ? 'No completed tasks match these filters.' : 'Nothing here yet. Previously completed tasks will show up here.'}</p>`;
  return `<p class="sub acount">${list.length} completed ${list.length === 1 ? 'task' : 'tasks'}</p><div class="arch">` + list.map(t => {
    const info = [t.client, isPost(t) && t.completedBy ? 'Posted by ' + name(t.completedBy) : '', t.createdAt ? 'Created ' + dateFull(t.createdAt.slice(0, 10)) : ''].filter(Boolean).join(' · ');
    return `<button class="arow" data-id="${esc(t.id)}"><span class="ack">${icon('M5 12l5 5L20 7')}</span><span class="atx"><b title="${esc(t.title)}">${esc(t.title)}</b><small>${esc(info)}</small></span><span class="adt">${t.completedAt ? esc(dateFull(t.completedAt.slice(0, 10))) : ''}</span>${avatar(t.assignee)}</button>`;
  }).join('') + '</div>';
}
function archive() {
  const pick = (key, label, list, fn) => `<select data-a="${key}" class="${A[key] ? 'act' : ''}" aria-label="${label}"><option value="">${label}</option>${options(list, A[key], fn)}</select>`;
  const gone = (S.former || []).map(m => m.email).filter(e => !isActiveMember(e) && archiveAll().some(t => t.assignee === e));
  return heading('Archive', false)
    + `<div class="bar fbar"><span class="fl" title="Filters">${icon(PATH.filter)}Filters</span>${pick('who', 'Everyone', S.members.map(m => m.email).concat(gone), e => name(e) + (gone.includes(e) ? ' (removed)' : ''))}${pick('client', 'All clients', [...new Set(cdAll().map(c => c.displayName).concat(clientList()))])}`
    + `<div class="sel drange${A.from ? ' act' : ''}"><button type="button" class="selbtn" aria-label="Filter by completion date">${icon(PATH.cal)}<span class="${A.from ? '' : 'ph'}">${esc(rangeText())}</span></button><div class="datepop" popover="manual" hidden></div></div>`
    + `<button id="aclr" class="clear" data-aclear ${anyA() ? '' : 'hidden'}>${icon(PATH.x)}Clear filters</button></div><div id="archlist">${archiveRows()}</div>`;
}
