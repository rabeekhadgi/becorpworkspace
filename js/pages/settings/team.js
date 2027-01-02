// Team list: edit a member's name and username in their own row
function closeMemberEdit() {
  const row = document.querySelector('.mrow.tedit'); if (!row) return;
  row.innerHTML = row.dataset.was; row.classList.remove('tedit'); row.removeAttribute('style');
}
function editMember(b) {
  const m = S.members.find(x => x.email === b.dataset.medit), row = b.closest('.mrow'); if (!m) return;
  closeMemberEdit();
  row.dataset.was = row.innerHTML; row.dataset.email = m.email; row.classList.add('tedit');
  const field = (key, label, basis) => `<input data-mf="${key}" value="${esc(m[key])}" aria-label="${label}" autocomplete="off" style="flex:1 1 ${basis}px;width:0;min-width:0;padding:0 10px 1px">`;
  row.style.cssText = 'height:auto;flex-wrap:wrap;padding-block:6px'; // room for the email box on small screens
  row.innerHTML = avatar(m.email) + field('name', 'Name', 100) + field('username', 'Username', 100) + field('email', 'Google email', 180)
    + employmentFields(m)
    + `<div class="mbtns"><button type="button" class="icon" data-msave title="Save" aria-label="Save">${icon('M5 12l4 4 10-10')}</button><button type="button" class="icon" data-mcancel title="Cancel" aria-label="Cancel">${icon(PATH.x)}</button></div>`;
  if (typeof enhance === 'function') enhance(row); // the app's own dropdown and date picker
  row.querySelector('input').focus();
}
function employmentFields(m) {
  const on = !!m.probUntil && m.probUntil >= today();
  const date = (key, label) => `<label class="memp-d"${on ? '' : ' hidden'}>${label}<input type="date" data-mf="${key}" value="${esc(m[key] || '')}"></label>`;
  return `<div class="memp"><label>Employment<select data-mf="employment"><option${on ? '' : ' selected'}>Regular</option><option${on ? ' selected' : ''}>Probation</option></select></label>${date('probFrom', 'Probation from')}${date('probUntil', 'Probation until')}</div>`;
}
document.addEventListener('change', e => {
  if (e.target.matches && e.target.matches('[data-mf="employment"]')) e.target.closest('.memp').querySelectorAll('.memp-d').forEach(x => { x.hidden = e.target.value !== 'Probation'; });
});
function saveMemberEdit() {
  const row = document.querySelector('.mrow.tedit'); if (!row) return;
  const val = k => row.querySelector(`[data-mf="${k}"]`).value.trim();
  const name = val('name'), username = val('username').toLowerCase();
  const was = row.dataset.email, email = val('email').toLowerCase();
  if (!name || !username) return toast('Name and username are required.');
  if (!/^\S+@\S+\.\S+$/.test(email)) return toast('That email address is not valid.');
  if (email !== was && S.members.some(m => m.email === email)) return toast('This email is already a member.');
  const job = { employment: val('employment'), probFrom: val('probFrom'), probUntil: val('probUntil') };
  if (job.employment === 'Probation' && (!job.probFrom || !job.probUntil || job.probUntil < job.probFrom)) return toast('Choose both probation dates, the end after the start.');
  if (email === was) return saveMember({ email, name, username, ...job });
  ask('Change this email?', `${name} will sign in with ${email} instead of ${was}.`, 'Change email').then(ok => { if (ok) saveMember({ email, name, username, oldEmail: was, ...job }); });
}
document.addEventListener('keydown', e => {
  if (!e.target.matches || !e.target.matches('[data-mf]')) return;
  if (e.key === 'Escape') { e.preventDefault(); closeMemberEdit(); }
});

function saveMember(m) {
  if (!m.name || !m.email) return toast('Name and email are required.');
  if (m.isNew && !/^\S+@\S+\.\S+$/.test(m.email)) return toast('That email address is not valid.');
  if (m.username && !/^[a-z0-9_-]+(\.[a-z0-9_-]+)*$/.test(m.username)) return toast('Username: letters, numbers, dots, dashes or underscores only.');
  if (userTaken(m.username, m.oldEmail || m.email)) return toast('That username is already taken.');
  const found = S.members.find(x => x.email === (m.oldEmail || m.email));
  if (m.oldEmail && found) { // show the new email everywhere at once
    const swap = (o, keys) => keys.forEach(k => { if (o[k] === m.oldEmail) o[k] = m.email; });
    S.tasks.forEach(t => swap(t, Object.keys(t)));
    S.comments.forEach(c => swap(c, ['by']));
    ((S.leave || {}).requests || []).forEach(r => swap(r, ['requester', 'decidedBy']));
    found.email = m.email;
  }
  if (m.active === 'No') {
    S.members = S.members.filter(x => x !== found);
    if (found) S.former = (S.former || []).filter(x => x.email !== found.email).concat(found);
    if (F.who === m.email) F.who = ''; // the filters no longer list this person
    if (N.who === m.email) N.who = '';
  }
  else if (found) { found.name = m.name; if (m.role) found.role = m.role; if (m.username) found.username = m.username; if (m.avatar !== undefined) found.avatar = m.avatar; }
  else S.members.push({ ...m, role: 'Member', username: m.username || m.email.split('@')[0] });
  if (m.email === S.me.email) { S.me.name = m.name; if (m.username) S.me.username = m.username; }
  if (found && m.employment === 'Probation') Object.assign(found, { probFrom: m.probFrom, probUntil: m.probUntil });
  else if (found && m.employment && found.probUntil >= today()) found.probUntil = addDays(today(), -1);
  change('member', m);
}

// [CLIENT-DIR] Old Settings "Clients" code removed. Clients are now managed in the Client Directory (clients.js).

