// Google first draws a temporary button, with its real one (a frame) underneath. The box stays covered until the
// temporary one is gone and the frame has moved to the top, so only the final button is ever seen.
// Our own button, part of the page, so it shows at once. Google is only contacted when it is tapped.
const G_LOGO = '<i class="glogo" aria-hidden="true"></i>'; // drawn by CSS, so no app icon style can outline it
function button() {
  const box = $('signin'); box.classList.add('ready');
  box.innerHTML = `<button type="button" class="gbt">${G_LOGO}<span>Sign in with Google</span></button>`;
  box.firstChild.onclick = goToGoogle;
}
function goToGoogle() {
  const state = crypto.randomUUID(), nonce = crypto.randomUUID();
  sessionStorage.setItem('g-state', state); sessionStorage.setItem('g-nonce', nonce);
  location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: CLIENT_ID, response_type: 'id_token', scope: 'openid email profile',
    redirect_uri: location.origin + BASE, state, nonce, prompt: 'select_account' }));
}
let joining = false; // true from the return from Google until membership is checked
async function signedIn(credential) {
  joining = true;
  token = credential; $('msg').textContent = '';
  $('signin').classList.remove('ready'); $('signin').innerHTML = ''; // loading shimmer while membership is checked
  let until;
  try { ({ session: token, until } = await api('login')); } // long login; also refuses people who are not members
  catch (e) {
    if (/not a member/.test(e.message)) return noAccess(credential);
    signIn();
    if (e.message !== 'SIGN_IN') toast('Sign-in did not finish. Please try again.');
    return;
  }
  localStorage.setItem('bw:token', token);
  if (until) localStorage.setItem('bw:until', until); else localStorage.removeItem('bw:until');
  restoreJobs(credential);
  try { localStorage.removeItem('data'); indexedDB.deleteDatabase('files'); } catch (e) {} // copies kept under the old names
  shell(who(credential)); // dashboard frame appears only for members
  load(); pump();
}
// Runs once on opening: finishes a sign-in if the person has just come back from Google
function start() {
  const back = window.authReturn; window.authReturn = null;
  if (!back) return;
  const jwt = back.get('id_token'), state = sessionStorage.getItem('g-state'), nonce = sessionStorage.getItem('g-nonce');
  sessionStorage.removeItem('g-state'); sessionStorage.removeItem('g-nonce');
  if (!jwt) return; // they cancelled
  let sent = '';
  try { sent = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).nonce; } catch (e) {}
  if (!state || back.get('state') !== state || sent !== nonce) return toast('Sign-in did not finish. Please try again.');
  signedIn(jwt);
}
// Popup for people who are not on the team. Nothing is stored; the sign-in page stays behind it.
function noAccess(jwt) {
  let email = '';
  try { email = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).email || ''; } catch (e) {}
  S = null; jobs = []; localStorage.removeItem('bw:data'); forget();
  document.documentElement.classList.remove('boot');
  history.replaceState(null, '', BASE + location.search);
  signIn(); // puts the sign-in page and a fresh Google button behind the popup
  $('noaccess')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<dialog id="noaccess" tabindex="-1" aria-labelledby="na-t" aria-describedby="na-m">
    <div class="na-band"><span class="na-ic">${icon('M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3')}</span></div>
    <button type="button" class="na-x" aria-label="Close" title="Close">${icon(PATH.x)}</button>
    <div class="na-tx">
      <h2 id="na-t">No access yet.</h2>
      <p id="na-m">${email ? `<b>${esc(email)}</b>` : 'This account'} isn’t part of this workspace. Ask your admin to add it.</p>
    </div>
  </dialog>`);
  const box = $('noaccess');
  box.querySelector('.na-x').onclick = () => box.close();
  box.onclick = e => { const r = box.getBoundingClientRect(); if (e.target === box && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) box.close(); };
  box.showModal(); box.focus();
}
function boot() {
  if (joining) return; // signedIn() decides what to show
  if (!token || ended()) return signIn();
  if (S) { owner = S.me.email; render(); } else shell('');
  load();
}
// True from one hour before the sign-in ends, so nothing is started that the server would refuse
function ended() {
  const until = Number(localStorage.getItem('bw:until'));
  return !!until && Date.now() > until - 3600000;
}
// Checked again on coming back to the app; an upload or save already running is left to finish
function checkEnded() {
  if (!document.hidden && token && !joining && !jobs.length && !BIGS.size && ended()) signIn();
}
document.addEventListener('visibilitychange', checkEnded);
addEventListener('pageshow', e => { if (e.persisted) checkEnded(); });
// Changes still waiting when a sign-in expires are kept on the device until the same person signs in again.
// Files are too large to keep, so they stay in the queue and are not stored.
function keepJobs() {
  const fits = j => j.action !== 'big' && !(j.data && j.data.data);
  const saved = jobs.filter(fits).map(({ action, data }) => ({ action, data }));
  if (!owner || !saved.length) return;
  try { localStorage.setItem('bw:jobs', JSON.stringify({ email: owner, jobs: saved })); jobs = jobs.filter(j => !fits(j)); } catch (e) { console.warn(e.message); }
}
function restoreJobs(jwt) {
  try {
    const saved = JSON.parse(localStorage.getItem('bw:jobs'));
    localStorage.removeItem('bw:jobs');
    const email = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).email.toLowerCase();
    if (!saved || saved.email !== email) return;
    owner = email;
    jobs = saved.jobs.map(j => ({ ...j, restored: true }));
  } catch (e) { console.warn(e.message); }
}
function signIn() {
  keepJobs();
  token = null; localStorage.removeItem('bw:token');
  // nothing about the workspace stays on a signed-out device
  S = null;
  Object.keys(localStorage).forEach(k => { if (/^bw:(data$|seen:|read:|synced:)/.test(k)) localStorage.removeItem(k); });
  if (typeof idbClear === 'function') idbClear();
  document.body.classList.add('out'); document.querySelectorAll('dialog[open]').forEach(d => d.close()); $('nav').hidden = true; $('view').innerHTML = ''; $('msg').textContent = '';
  $('signin').innerHTML = '';
  button();
}
// Shows the dashboard frame and loading placeholders before the data arrives
function who(jwt) {
  try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))).name || ''; } catch (e) { return ''; }
}
function shell(person) {
  document.body.classList.remove('out'); $('nav').hidden = false; $('nbadge').hidden = true;
  document.body.dataset.view = page;
  document.querySelectorAll('[data-page]').forEach((b, i) => { b.classList.toggle('on', b.dataset.page === page); if (b.dataset.page === page) b.parentElement.style.setProperty('--i', i); });
  $('meav').innerHTML = person ? `<span class="av">${esc(person.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase())}</span>` : '';
  $('mename').textContent = person;
  $('view').className = 'enter';
  $('view').innerHTML = '<div class="head"><div><div class="sk" style="width:190px;height:30px;margin-bottom:10px"></div><div class="sk" style="width:280px;height:14px"></div></div></div>'
    + '<div class="board">' + [3, 2, 2, 1].map(n => `<section class="col"><div class="sk" style="width:90px;height:14px;margin:4px 2px 14px"></div>${'<div class="sk sk-card"></div>'.repeat(n)}</section>`).join('') + '</div>';
}
