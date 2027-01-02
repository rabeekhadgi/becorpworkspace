const theme = () => localStorage.getItem('theme') || 'system';
const syncTheme = () => document.querySelectorAll('[data-tmode]').forEach(x => { const on = theme() === x.dataset.tmode; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
function setTheme(k) {
  try { k === 'system' ? localStorage.removeItem('theme') : localStorage.setItem('theme', k); } catch (e) {}
  k === 'system' ? document.documentElement.removeAttribute('data-theme') : document.documentElement.dataset.theme = k;
}
const isAdmin = m => m.role === 'Admin' || m.role === 'Super Admin';
// one row per member with one button; everything else is inside the opened row
function memberRow(m) {
  const me = m.email === S.me.email, can = !me && (S.me.role === 'Super Admin' || m.role === 'Member');
  return `<div class="bar mrow mv2">${avatar(m.email)}<span class="mwho"><span><b>${esc(m.name)}</b>${me ? '<em class="myou">You</em>' : ''}${m.employment === 'Probation' ? '<em class="lvprob">Probation</em>' : ''}</span><small class="un">${esc(m.role)} · ${esc(m.email)}</small></span>`
    + (can ? `<button type="button" class="icon" data-medit="${esc(m.email)}" title="Edit" aria-label="Edit ${esc(m.name)}">${icon('M5 19h4L19 9l-4-4L5 15zM13 7l4 4')}</button>` : `<button type="button" class="icon mgap" disabled aria-hidden="true">${icon('')}</button>`) + '</div>';
}
function settings() {
  const admin = isAdmin(S.me);
  return heading('Settings', false)
    + `<section class="panel"><h3>Your profile</h3><div class="prof"><div class="fld"><label for="myname">Name</label><input id="myname" value="${esc(S.me.name)}"></div><div class="fld"><label for="myuser">Username</label><input id="myuser" value="${esc(S.me.username)}" autocomplete="off"></div><button class="main" data-rename>Save profile</button></div></section>`
    + picker()
    + (admin ? '<section class="panel"><h3>Team</h3><div class="bar inv"><input id="nname" placeholder="Name"><div class="uf"><input id="nuser" placeholder="Username" autocomplete="off"></div><div class="uf"><input id="nemail" type="email" placeholder="Google Email" autocomplete="off"></div><button class="main" data-invite>Add member</button></div><div class="clist">'
      + [...S.members].sort((x, y) => (y.email === S.me.email) - (x.email === S.me.email)).map(memberRow).join('')
      + '</div></section>' : '');  // [CLIENT-DIR] old Clients panel removed, clients are managed in the Client Directory page
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-role]'), m = b && S.members.find(x => x.email === b.dataset.role);
  if (!m) return;
  const d = { email: m.email, name: m.name, username: m.username, role: m.role === 'Admin' ? 'Member' : 'Admin' };
  m.role = d.role; change('member', d); b.textContent = d.role === 'Admin' ? 'Make member' : 'Make admin';
  b.previousElementSibling.querySelector('small').textContent = `@${m.username} · ${m.email} · ${d.role}`;
});

