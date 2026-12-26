document.addEventListener('input', e => {
  const nk = e.target.dataset.n; if (nk) { N[nk] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; return render(); }
  const ak = e.target.dataset.a;
  if (ak) {
    A[ak] = e.target.value; $('archlist').innerHTML = archiveRows(); $('aclr').hidden = !anyA();
    if (e.target.tagName === 'SELECT' && e.target.nextElementSibling) e.target.nextElementSibling.classList.toggle('act', !!A[ak]);
    return;
  }
  const k = e.target.dataset.f; if (!k) return;
  F[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; drawBoard();
  if ($('clr')) $('clr').hidden = !anyFilter();
  if (e.target.tagName === 'SELECT' && e.target.nextElementSibling) e.target.nextElementSibling.classList.toggle('act', !!F[k]);
});
// Hover quick actions: on a card, click the priority or the avatar to change it without opening the task
const qa = document.createElement('div'); qa.className = 'selpop qa'; qa.hidden = true; document.body.append(qa);
['scroll', 'resize'].forEach(ev => addEventListener(ev, e => {
  if (e.target.closest?.('.datepop, .selpop')) return;
  document.querySelectorAll('.datepop:not([hidden]), .selpop[popover]:not([hidden])').forEach(p => {
    if (phone() && p.closest('.frow')) floatPop(p.parentElement.querySelector('.selbtn'), p);
    else if (p.matches('.datepop')) p.hidden = true;
  });
}, true));
addEventListener('scroll', e => { if (!qa.hidden && !qa.contains(e.target)) closePops(); }, true);
const ask = (title, text, yes, items, no) => new Promise(res => { // our own confirm box; items are optional notes shown as a list
  const box = $('ask'), done = v => { box.close(); res(v); }, list = $('askl');
  $('askt').textContent = title; $('askm').textContent = text; $('askyes').textContent = yes; $('askno').textContent = no || 'Cancel';
  list.innerHTML = (items || []).map(i => `<li>${icon(WARN)}<span>${esc(i)}</span></li>`).join(''); list.hidden = !(items && items.length);
  $('askyes').onclick = () => done(true); $('askno').onclick = () => done(false);
  box.onclick = e => { if (e.target === box) done(false); }; box.onclose = () => res(false);
  box.showModal(); $('askno').focus();
});
function quick(el) {
  const t = S.tasks.find(x => x.id === el.closest('.card').dataset.id), k = el.dataset.qa; if (!t) return;
  const set = v => {
    v = String(v).trim(); qa.hidden = true;
    if (k === 'title' && !v) return;
    if (v !== (t[k] || '')) { update(t, { [k]: v }); change('save', { id: t.id, [k]: v }); }
  };
  if (k === 'title') {
    const card = el.closest('.card'), box = document.createElement('div');
    box.className = card.className + ' editing tedit'; box.innerHTML = card.innerHTML;
    box.querySelectorAll('.cpen, .cdel').forEach(x => x.remove());
    box.querySelectorAll('[data-qa]').forEach(x => x.removeAttribute('data-qa'));
    const ta = document.createElement('textarea'); ta.rows = 2; ta.value = t.title; ta.setAttribute('aria-label', 'Title');
    ta.style.height = card.querySelector('b').offsetHeight + 'px';
    box.querySelector('b').replaceWith(ta);
    box.onpointerdown = box.ontouchstart = e => e.stopPropagation();
    card.before(box); card.hidden = true;
    let done = false;
    const end = save => { if (done) return; done = true; const v = ta.value.replace(/\s+/g, ' '); box.remove(); card.hidden = false; if (save) set(v); };
    ta.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); end(true); } else if (e.key === 'Escape') end(false); };
    ta.onblur = () => end(true);
    ta.focus(); ta.select(); return;
  }
  if (k === 'due') {
    qa.innerHTML = `<div class="cal"></div>${t.due ? '<button type="button" class="clear" data-v="" style="justify-content:center;height:30px;margin-top:8px;padding:0 14px">Remove deadline</button>' : ''}`;
    calendar(qa.firstChild, t.due, today(), '', set);
  } else {
    const list = k === 'assignee' ? [''].concat(S.members.map(m => m.email)) : k === 'client' ? [''].concat(S.clients.filter(isActive)) : S.priorities;
    const text = k === 'assignee' ? x => x ? name(x) : 'No one' : k === 'client' ? x => x || 'No client' : x => x;
    qa.innerHTML = list.map(v => `<div class="opt" data-v="${esc(v)}" aria-selected="${v === (t[k] || '')}">${esc(text(v))}</div>`).join('');
  }
  const inp = qa.querySelector('.qin');
  qa.onclick = e => {
    e.stopPropagation();
    if (e.target.closest('[data-qsave]')) return set(inp.value);
    const o = e.target.closest('.opt, .clear'); if (o) set(o.dataset.v);
  };
  qa.onkeydown = e => { if (!inp) return; if (e.key === 'Enter') { e.preventDefault(); set(inp.value); } else if (e.key === 'Escape') qa.hidden = true; };
  qa.hidden = false;
  const r = el.getBoundingClientRect(), h = qa.offsetHeight;
  qa.style.left = Math.max(8, Math.min(r.left, innerWidth - qa.offsetWidth - 8)) + 'px';
  qa.style.top = (r.bottom + h + 12 > innerHeight && r.top > h + 12 ? r.top - h - 6 : r.bottom + 6) + 'px';
  if (inp) { inp.focus(); if (k === 'title') inp.select(); }
}
document.addEventListener('click', e => {
  const menu = $('pmenu'), wasShut = menu.hidden;
  const rq = e.target.closest('input[data-n="req"]'); if (rq && N.req === rq.value) { N.req = ''; return render(); } // click the picked request filter again to switch it off
  if (e.target.closest('#pmenu b, #pmenu .tg')) { const t = e.target.closest('[data-tmode]'); if (t) { setTheme(theme() === t.dataset.tmode ? 'system' : t.dataset.tmode); syncTheme(); } return; }
  menu.hidden = true;
  if (e.target.closest('#meav')) { closePops(); menu.hidden = !wasShut; syncTheme(); return; }
  closePops();
  if (!e.target.closest('.gs')) $('gres').hidden = true;
  const x = e.target.closest('[data-cdel]');
  if (x && S) { const id = x.closest('.card').dataset.id; ask('Delete this task?', 'This can’t be undone.', 'Delete').then(ok => { if (!ok) return; S.tasks = S.tasks.filter(t => t.id !== id); S.comments = S.comments.filter(c => c.taskId !== id); change('remove', { id }); }); return; }
  const q = e.target.closest('[data-qa]'); if (q && S) return quick(q);
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.page) { if (b.dataset.page === 'notes') N.tab = 'activity'; page = b.dataset.page; render(); }
  else if ('back' in b.dataset) { if (history.state?.app) history.back(); else { page = 'mine'; render(); } }
  else if (b.dataset.go) { page = b.dataset.go; if (page === 'policies') { P.q = ''; loadPolicies(); } render(); }
  else if ('new' in b.dataset) openTask(blank());
  else if ('aclear' in b.dataset) { Object.assign(A, { who: '', client: '', from: '', to: '' }); render(); }
  else if ('clear' in b.dataset) { Object.assign(F, { who: '', priority: '', client: '', late: false }); render(); }
  else if ('readall' in b.dataset) markAllRead();
  else if (b.dataset.ntab) { N.tab = b.dataset.ntab; render(); }
  else if ('nclear' in b.dataset) { N.who = N.client = N.req = ''; N.unread = false; render(); }
  else if ('rename' in b.dataset) saveMember({ email: S.me.email, name: $('myname').value.trim(), username: $('myuser').value.trim().toLowerCase() });
  else if ('avtoggle' in b.dataset) { AVED.open = !AVED.open; render(); }
  else if (b.dataset.avtab) { AVED.tab = b.dataset.avtab; render(); }
  else if ('av' in b.dataset) pickLook(b.dataset.av, !!b.dataset.fresh);
  else if ('invite' in b.dataset) {
    const email = $('nemail').value.trim().toLowerCase();
    if (S.members.some(m => m.email === email)) return toast('This email is already a member.');
    saveMember({ email, name: $('nname').value.trim(), username: $('nuser').value.trim().toLowerCase(), active: 'Yes', isNew: true });
  }
  else if (b.dataset.medit) editMember(b);
  else if ('msave' in b.dataset) saveMemberEdit();
  else if ('mcancel' in b.dataset) closeMemberEdit();
  else if (b.dataset.drop) { const em = b.dataset.drop; ask('Remove this member?', name(em) + ' will be removed from the team.', 'Remove').then(ok => { if (ok) saveMember({ email: em, name: name(em), active: 'No' }); }); }
  else if ('out' in b.dataset) {
    if (jobs.length || BIGS.size) return toast('Still saving. Try again in a few seconds.');
    ask('Sign out?', 'You will need to sign in with Google again.', 'Sign out').then(ok => { if (!ok) return;
      api('logout').catch(() => {}); localStorage.removeItem('data'); blobs.clear(); idbClear(); S = null; page = 'mine'; history.replaceState(null, '', BASE + location.search); signIn(); });
  }
  else if (b.dataset.mode) { setTheme(b.dataset.mode); b.parentElement.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); }
  else if (b.dataset.id && S) { $('gres').hidden = true; $('gq').value = ''; syncGs(); const id = b.dataset.id; if (b.dataset.key) { // update in place, so the row being pressed is not redrawn mid-animation
    markOne(b.dataset.key); b.classList.remove('new'); const dot = b.querySelector('.dot'); if (dot) dot.style.opacity = 0;
    const n = unread(), c = $('view').querySelector('[data-ntab="activity"] .cnt'); if (c) n ? c.textContent = n : c.remove();
    badge(); if (N.unread) render();
  } openTask(S.tasks.find(t => t.id === id)); }
});
