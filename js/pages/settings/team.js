// Team list: edit a member's name and username in their own row
function closeMemberEdit() {
  const row = document.querySelector('.mrow.tedit'); if (!row) return;
  row.innerHTML = row.dataset.was; row.classList.remove('tedit'); row.removeAttribute('style');
}
function editMember(b) {
  const m = S.members.find(x => x.email === b.dataset.medit), row = b.closest('.mrow'); if (!m) return;
  closeMemberEdit();
  row.dataset.was = row.innerHTML; row.dataset.email = m.email; row.classList.add('tedit');
  const field = (key, label) => `<label class="mfld">${label}<input data-mf="${key}" value="${esc(m[key])}" autocomplete="off"></label>`;
  const type = m.employment === 'Probation' ? 'Probation' : 'Regular';
  const kinds = { Regular: 'M12 11a4 4 0 100-8 4 4 0 000 8zM5 21c0-4 3-6 7-6s7 2 7 6', Probation: 'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z' };
  row.innerHTML = `<div class="mhead">${avatar(m.email)}<b>${esc(m.name)}</b><button type="button" class="icon" data-mcancel title="Close" aria-label="Close">${icon(PATH.x)}</button></div>`
    + `<div class="mgrid4">${field('name', 'Name')}${field('username', 'Username')}${field('email', 'Google email')}`
    + `<div class="mfld">Employment<div class="seg">${Object.entries(kinds).map(([v, path]) => `<button type="button" data-memp="${v}" class="${v === type ? 'on' : ''}" aria-pressed="${v === type}">${icon(path)}${v}</button>`).join('')}</div><input type="hidden" data-mf="employment" value="${type}"></div></div>`
    // the same order as the task panel: delete on the left, the main button last on the right
    + `<div class="mfoot"><button type="button" class="mdanger" data-drop="${esc(m.email)}">Remove</button>`
    + `${S.me.role === 'Super Admin' && m.role !== 'Super Admin' ? `<button type="button" data-role="${esc(m.email)}">${m.role === 'Admin' ? 'Make member' : 'Make admin'}</button>` : ''}<button type="button" class="main" data-msave>Save</button></div>`;
  row.querySelector('input').focus();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-memp]'); if (!b) return;
  [...b.parentNode.children].forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
  b.parentNode.nextElementSibling.value = b.dataset.memp;
});
function saveMemberEdit() {
  const row = document.querySelector('.mrow.tedit'); if (!row) return;
  const val = k => row.querySelector(`[data-mf="${k}"]`).value.trim();
  const name = val('name'), username = val('username').toLowerCase();
  const was = row.dataset.email, email = val('email').toLowerCase();
  if (!name || !username) return toast('Name and username are required.');
  if (!/^\S+@\S+\.\S+$/.test(email)) return toast('That email address is not valid.');
  if (email !== was && S.members.some(m => m.email === email)) return toast('This email is already a member.');
  const job = { employment: val('employment') };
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
  if (found && m.employment) found.employment = m.employment === 'Probation' ? 'Probation' : '';
  change('member', m);
}

// [CLIENT-DIR] Old Settings "Clients" code removed. Clients are now managed in the Client Directory (clients.js).

