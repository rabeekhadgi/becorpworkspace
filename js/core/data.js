async function api(action, data) {
  const res = await fetch(API, { method: 'POST', body: JSON.stringify({ token, action, data }) });
  const out = await res.json();
  if (out.ok) return out.data;
  throw new Error(out.error);
}
const keep = () => { try { localStorage.setItem('bw:data', JSON.stringify(S)); } catch (e) {} };

async function load() {
  const before = edits;
  if (jobs.length) return;
  try {
    const data = await api('list');
    if (before !== edits || !token || document.querySelector('.tedit')) return; // you changed something meanwhile
    if (owner && owner !== data.me.email) jobs = [];
    if (!data.comments || !data.clients) throw new Error('The backend is out of date. Deploy the new Code.gs as a new version.');
    S = data; keepBig(); owner = S.me.email; keep(); render(); $('msg').textContent = '';
  } catch (e) {
    if (e.message === 'SIGN_IN') signIn();
    else if (!S && /not a member/.test(e.message)) noAccess(token);
    else { console.warn(e.message); if (!S) setTimeout(load, 5000); }
  }
}
// Shows the change at once, then saves in the background
function change(action, data) {
  edits++; keep(); render();
  jobs.push({ action, data }); pump();
}
// Adds a background job without redrawing; "done" gets the server answer
function queue(action, data, done) { edits++; jobs.push({ action, data, done }); pump(); }
async function pump() {
  if (sending || !token) return;
  sending = true;
  let failed = false;
  while (jobs.length) {
    const job = jobs[0];
    try {
      const r = job.action === 'big' ? void sendBig(job.data) : await api(job.action, job.data); jobs.shift(); if (job.restored || (r && r.reload)) failed = true; // reload to show what was saved
      try { if (job.done) job.done(r); } catch (e) { console.warn(e); }
    } catch (e) {
      if (e.message === 'SIGN_IN') { sending = false; return signIn(); } // kept until you sign in
      if ((e instanceof TypeError || e instanceof SyntaxError) && (job.tries = (job.tries || 0) + 1) < 8) { sending = false; return void setTimeout(pump, 4000); } // connection hiccup: try again quietly
      jobs.shift(); failed = true;
      toast(e instanceof TypeError || e instanceof SyntaxError ? 'A change could not be saved. Check your connection.' : 'A change was not saved: ' + e.message);
    }
  }
  sending = false;
  if (failed) load();
}
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kathmandu' });
const stamp = () => new Date().toLocaleString('sv', { timeZone: 'Asia/Kathmandu' }).slice(0, 16);
function update(t, data) {
  Object.assign(t, data);
  t.completedAt = t.status === 'Done' ? t.completedAt || stamp() : '';
  if (t.status !== 'Approved' && t.status !== 'Done') t.scheduled = '';
}
const isPost = t => t.type === 'Posting';
const pubOf = t => t.publisher || t.creator;
const waiting = t => t.status === 'Approved' || /review/i.test(t.status);
const myTask = t => isPost(t) && (t.status === 'Approved' || t.status === 'Done') ? pubOf(t) === S.me.email : t.assignee === S.me.email;
const isLate = t => t.status !== 'Done' && ((isPost(t) && t.postOn && t.postOn < today()) || (!waiting(t) && t.due && t.due < today()));
// the date I am late on, or '' when the task is not overdue for me
const lateOn = t => t.status === 'Done' ? '' : isPost(t) && t.postOn && t.postOn < today() && pubOf(t) === S.me.email ? t.postOn : t.assignee === S.me.email && !waiting(t) && t.due && t.due < today() ? t.due : '';
// why this person cannot move a task to that status ('' when they can)
function blocked(t, to) {
  if (to === t.status) return '';
  const me = S.me.email, admin = isAdmin(S.me), rev = admin || me === (t.reviewer || t.creator || me), pub = admin || me === t.creator || me === pubOf(t);
  if (!isPost(t)) return to === 'Approved' ? (rev ? '' : 'Only the reviewer can approve this.') : to === 'Done' && !rev ? 'Only the reviewer can mark this Done. Move it to In Review.' : '';
  if (to === 'Approved') return rev || (t.status === 'Done' && pub) ? '' : 'Only the reviewer can approve this.';
  if (to === 'Done') return t.status !== 'Approved' ? 'Approve it before marking it Done.' : pub ? '' : 'Only the publisher can mark this Done.';
  return '';
}
const initials = email => name(email).split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
