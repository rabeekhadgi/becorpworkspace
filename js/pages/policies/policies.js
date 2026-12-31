// ---------- Policies ----------
// One long page: every policy is open and readable. Loaded by its own call (not the 30 second list).
const P = { list: null, admin: false, q: '', busy: false, failed: '' };
const P_ICON = {
  'Welcome': 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  'Work and attendance': PATH.clock,
  'Leave': 'M4 6.5h16v14H4zM4 10.5h16M8 3.5v4M16 3.5v4M9 15.5l2 2 4-4',
  'Conduct': 'M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 4.5a3 3 0 0 1 0 5.5M18 14.6c2 .6 3 2.2 3 5.4',
  'Confidentiality and work ownership': 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  'Tools, software and AI': 'M4 5h16v11H4zM9 20h6M12 16v4',
  'Pay and benefits': 'M12 4v16M16 8c0-1.5-1.8-2.5-4-2.5S8 6.5 8 8s1.8 2.3 4 2.8 4 1.3 4 2.7-1.8 2.5-4 2.5-4-1-4-2.5',
  'Safety and health': 'M12 3l8 3v5.5c0 4.5-3.2 7.8-8 9.5-4.8-1.7-8-5-8-9.5V6zM9 12l2 2 4-4',
  'Employment': 'M4 8h16v11H4zM9 8V5h6v3M4 13h16'
};
const P_SHIELD = P_ICON['Safety and health'], P_INFO = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01';
const pIcon = c => icon(P_ICON[c] || PATH.file);
const pAdmin = () => isAdmin(S.me);
async function loadPolicies() {
  if (P.busy) return;
  P.busy = true;
  try {
    const r = await api('policies', { op: 'list' });
    P.list = r.list; P.admin = r.admin; P.failed = '';
  } catch (e) {
    if (e.message === 'SIGN_IN') { P.busy = false; return signIn(); }
    P.failed = /Unknown action/.test(e.message) ? 'The backend is out of date. Deploy the new Code.gs as a new version.' : e.message;
  }
  P.busy = false;
  if (page === 'policies' && S && !$('dlg').open && !document.activeElement?.matches?.('#pq')) render();
}
// Saves one change, then shows what the server now holds
async function policyCall(data, said) {
  try {
    const r = await api('policies', data);
    P.list = r.list; P.admin = r.admin;
    if (said) toast(said);
  } catch (e) { if (e.message === 'SIGN_IN') return signIn(); toast('Not saved: ' + e.message); }
  if (page === 'policies') render();
}
const pCats = () => { // categories in the order of their first policy
  const cats = [];
  (P.list || []).forEach(p => { let c = cats.find(x => x.name === p.category); if (!c) cats.push(c = { name: p.category, items: [] }); c.items.push(p); });
  return cats;
};
const pMatch = p => { const q = P.q.trim().toLowerCase(); return !q || (p.title + ' ' + p.summary + ' ' + p.category + ' ' + unmark(p.body)).toLowerCase().includes(q); };
// What a policy text looks like when read.
// ## heading, • bullet, 1. step, > callout, ":: 24 | label" number tile, "-> step" flow, @week, @bar A:1, B:2, plus **bold** *italic* ++underline++
function pBody(text) {
  const inl = s => esc(s).replace(/\*\*\*([^\s*](?:[^*]*[^\s*])?)\*\*\*/g, '<b><i>$1</i></b>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\+\+([^\s+](?:[^+]*[^\s+])?)\+\+/g, '<u>$1</u>').replace(/(^|[^*\w])\*([^\s*](?:[^*]*[^\s*])?)\*(?![*\w])/g, '$1<i>$2</i>');
  let out = '', open = '', broke = false; // broke: the numbered list was interrupted by an indented line
  const shut = () => { if (open) out += { ul: '</ul>', ol: '</ol>', stats: '</div>', flowol: '</ol>' }[open]; open = ''; };
  const stat = html => { if (open !== 'stats') { shut(); out += '<div class="pstats">'; open = 'stats'; } out += html; };
  String(text || '').split('\n').forEach(raw => {
    const cont = raw.match(/^\u2063+/), deep = raw.match(DEEP), d = deep ? deep[1].length / 2 : 0;
    const l = raw.replace(/^\u2063+/, '').trim(); let m;
    if (!l) { broke = false; return shut(); }
    if (cont) { shut(); broke = true; out += `<p style="margin:0 0 4px;padding-left:${cont[0].length * STEP}em">${inl(l)}</p>`; return; }
    if ((m = l.match(/^##\s+(.*)$/))) { shut(); out += `<h4 class="pheading">${inl(m[1])}</h4>`; }
    else if ((m = l.match(/^::\s*(.*)$/))) { const [a, ...b] = m[1].split('|'); stat(`<div class="pstat"><b>${inl(a.trim())}</b>${b.length ? `<span>${inl(b.join('|').trim())}</span>` : ''}</div>`); }
    else if ((m = l.match(/^->\s*(.*)$/))) { if (open !== 'flowol') { shut(); out += '<ol class="pflow">'; open = 'flowol'; } out += `<li>${inl(m[1])}</li>`; }
    else if ((m = l.match(/^>\s*(.*)$/))) { shut(); out += `<div class="pcall">${icon(P_INFO)}<p>${inl(m[1])}</p></div>`; }
    else if (/^@week\b/i.test(l)) { shut(); out += '<div class="pweek">' + ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="${d === 'Sat' ? 'off' : 'on'}"><b>${d}</b><small>${d === 'Sat' ? 'Off' : 'Work'}</small></div>`).join('') + '</div>'; }
    else if ((m = l.match(/^@bar\s+(.*)$/i))) {
      shut();
      const parts = m[1].split(',').map(x => x.split(':')).filter(x => Number(x[1]) > 0);
      out += '<div class="pbar">' + parts.map((x, i) => `<div class="s${i % 4}" style="flex:${Number(x[1])}"><b>${esc(x[1].trim())}</b><small>${esc(x[0].trim())}</small></div>`).join('') + '</div>';
    }
    else if ((m = l.match(/^[•\-]\s+(.*)$/))) { if (open !== 'ul') { shut(); out += '<ul>'; open = 'ul'; } out += `<li${d ? ` style="margin-left:${d * STEP}em"` : ''}>${inl(m[1])}</li>`; if (d) broke = true; }
    else if ((m = l.match(/^\d+\.\s+(.*)$/))) { if (open !== 'ol') { shut(); out += '<ol>'; open = 'ol'; } out += `<li${broke ? ` value="${parseInt(l, 10)}"` : ''}>${inl(m[1])}</li>`; broke = false; }
    else { shut(); out += `<p>${inl(l)}</p>`; }
  });
  shut();
  return out;
}
function pCard(p) {
  const admin = pAdmin();
  const acts = admin ? `<div class="pact"><button type="button" class="icon" data-pedit="${esc(p.id)}" title="Edit" aria-label="Edit ${esc(p.title)}">${icon('M5 19h4L19 9l-4-4L5 15zM13 7l4 4')}</button></div>` : '';
  return `<article class="pcard${p.status === 'Draft' ? ' draft' : ''}"><header><div><h4>${esc(p.title)}${p.status === 'Draft' ? '<span class="htag est">Draft</span>' : ''}</h4>${p.summary ? `<p class="plede">${esc(p.summary)}</p>` : ''}</div>${acts}</header><div class="pbody">${pBody(p.body)}</div></article>`;
}
function pSections() {
  const items = P.list.filter(pMatch);
  if (!items.length) return `<p class="empty">No policy matches “${esc(P.q.trim())}”.</p>`;
  return markHtml(pCats().map((c, i) => {
    const list = items.filter(p => p.category === c.name);
    if (!list.length) return '';
    return `<section class="psec" id="ps-${i}"><div class="psh"><span class="mti">${pIcon(c.name)}</span><div><h3>${esc(c.name)}</h3><small>${plural(list.length, 'policy').replace('policys', 'policies')}</small></div></div>${list.map(pCard).join('')}</section>`;
  }).join(''), [P.q.trim()]);
}
function policiesPage() {
  if (P.list === null) {
    if (!P.busy) loadPolicies();
    return heading('Policies', false) + (P.failed ? `<p class="empty">${esc(P.failed)}</p>` : '<p class="empty">Loading policies…</p>');
  }
  const admin = pAdmin(), drafts = P.list.filter(p => p.status === 'Draft').length;
  const latest = P.list.map(p => p.updatedAt).sort().pop() || '';
  const head = `<div class="head"><div><h2 class="title">Policies</h2></div>${admin ? `<div class="actions"><button type="button" class="main" data-pnew title="Shortcut: N">${icon(PATH.plus)}New Policy</button></div>` : ''}</div>`;
  const hero = `<div class="hnext phero"><span class="hico">${icon(P_SHIELD)}</span><div class="hbody"><b>How we work at Becorp</b><div class="when"><span>${plural(P.list.length, 'policy').replace('policys', 'policies')} in ${pCats().length} sections${latest ? '<b style="margin:0 2px;font-size:1.5em;line-height:0;font-weight:400">•</b>Updated ' + esc(latest.slice(0, 10)) : ''}</span></div></div></div>`;
  const note = admin && drafts ? `<div class="confirm hconf"><p>${drafts} polic${drafts > 1 ? 'ies are' : 'y is'} a Draft. Staff cannot see drafts.</p></div>` : '';
  const nav = `<nav class="pnav" aria-label="Sections">${pCats().map((c, i) => `<button type="button" data-pjump="${i}">${pIcon(c.name)}${esc(c.name)}</button>`).join('')}</nav>`;
  const search = `<div class="gs pq${P.q ? ' has' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4"/></svg><input id="pq" type="text" value="${esc(P.q)}" placeholder="Search policies" autocomplete="off" aria-label="Search policies"><button type="button" class="gclr" data-pclr aria-label="Clear search" title="Clear"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><kbd>/</kbd></div>`;
  return head + hero + note + search + nav + `<div id="presults">${pSections()}</div>`;
}
const P_BLANK = () => ({ id: '', category: '', title: '', summary: '', body: '', status: 'Published', effective: '', version: '1.0' });
function openPolicyEditor(p) {
  const isNew = !p.id, cats = [...new Set([...Object.keys(P_ICON), ...pCats().map(c => c.name)])];
  const tool = (k, t, label) => `<button type="button" data-ptool="${k}" title="${t}" aria-label="${t}">${label}</button>`;
  $('dlg').dataset.id = ''; $('dlg').setAttribute('aria-label', 'Policy');
  $('dlg').innerHTML = `<div class="dh"><h2>${isNew ? 'New policy' : 'Edit policy'}</h2><button class="icon" id="close" aria-label="Close" title="Close">${icon(PATH.x)}</button></div>
  <div class="db pform"><input type="hidden" id="pf-id" value="${esc(p.id)}">
    <div class="fld"><label for="pf-title">Title</label><input id="pf-title" placeholder="e.g. Annual leave" value="${esc(p.title)}" autocomplete="off" maxlength="120"></div>
    <div class="fld"><label for="pf-cat">Category</label><input id="pf-cat" list="pf-cats" value="${esc(p.category)}" autocomplete="off" maxlength="60" placeholder="Pick one or type a new one"><datalist id="pf-cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></div>
    <div class="fld"><label for="pf-sum">Short summary</label><textarea id="pf-sum" placeholder="Brief overview" rows="2" maxlength="600">${esc(p.summary)}</textarea></div>
    <div class="fld"><label for="pf-body">Policy text</label><div class="edbox"><div class="edtools ptools">${tool('h', 'Section heading', '<b>H</b>')}${tool('b', 'Bold', '<b>B</b>').replace('data-ptool="b"', 'data-f="bold"')}${tool('i', 'Italic', '<i>I</i>').replace('data-ptool="i"', 'data-f="italic"')}${tool('u', 'Underline', '<u>U</u>').replace('data-ptool="u"', 'data-f="underline"')}<i class="sep"></i>${tool('ul', 'Bullets', `${icon('M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01')}`).replace('data-ptool="ul"', 'data-li="bullet"')}${tool('ol', 'Numbers', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 6h9M11 12h9M11 18h9"/><g fill="currentColor" stroke="none" font-size="7" font-weight="700" font-family="inherit"><text x="3" y="8.5">1</text><text x="3" y="14.5">2</text><text x="3" y="20.5">3</text></g></svg>`).replace('data-ptool="ol"', 'data-li="number"')}<i class="sep"></i><span class="pgrow"><button type="button" data-ptool="preview" class="ptxt">Preview</button></span></div><div id="pf-body" class="editor" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Policy text"></div><div id="pf-prev" class="pread" hidden></div></div></div>
    <div class="fld"><label for="pf-status">Status</label><select id="pf-status">${options(['Draft', 'Published'], p.status, x => x)}</select></div>
  </div>
  <div class="df"><button type="button" class="main" id="pf-save">Save</button>${isNew ? '' : '<button type="button" data-pdel class="pdel">Delete</button>'}</div>`;
  editor($('pf-body'), p.body || '', { checklist: false });
  $('dlg').querySelector('[data-ptool=h]').onmousedown = e => e.preventDefault(); // keep the cursor
  enhance($('dlg'));
  $('close').onclick = () => $('dlg').close();
  guardForm($('dlg'));
  if (!$('dlg').open) $('dlg').showModal();
  $('pf-title').focus();
}
function pTool(k) {
  const ta = $('pf-body');
  if (k === 'preview') {
    const on = $('pf-prev').hidden;
    $('pf-prev').innerHTML = pBody(ta.value) || '<p class="small">Nothing to preview yet.</p>';
    $('pf-prev').hidden = !on; ta.hidden = on;
    document.querySelector('[data-ptool=preview]').classList.toggle('on', on);
    return;
  }
  if (ta.hidden || k !== 'h') return; // the other buttons are handled by the editor
  const sel = getSelection(); if (!sel.rangeCount || !ta.contains(sel.anchorNode)) return ta.focus();
  const range = sel.getRangeAt(0), lines = [...ta.children].filter(x => range.intersectsNode(x));
  const same = lines.every(x => /^##\s/.test(x.textContent));
  lines.forEach(x => {
    const text = toText({ childNodes: [x] }).replace(/^\u2063+/, '').replace(/^\s*(##\s+|[•\-]\s+|\d+\.\s+)/, '');
    delete x.dataset.c; delete x.dataset.d;
    x.textContent = (same ? '' : '## ') + text;
  });
  const last = lines[lines.length - 1]; if (last) sel.collapse(last, last.childNodes.length);
  ta.focus();
}
function savePolicy() {
  const p = { id: $('pf-id').value, title: $('pf-title').value.trim(), category: $('pf-cat').value.trim(), summary: $('pf-sum').value.trim(), body: $('pf-body').value, status: $('pf-status').value };
  if (!p.title) { toast('Add a title.'); return $('pf-title').focus(); }
  if (!p.category) { toast('Pick or type a category.'); return $('pf-cat').focus(); }
  if (!p.summary) { toast('Add a short summary.'); return $('pf-sum').focus(); }
  if (!p.body.replace(/\u2063/g, '').trim()) { toast('Add the policy text.'); return $('pf-body').focus(); }
  $('dlg').close();
  p.id = p.id || crypto.randomUUID(); // a fixed id, so a retry never adds the policy twice
  // saved through the same queue as tasks and clients, so a lost connection is retried
  queue('policies', { op: 'save', p }, r => {
    P.list = r.list; P.admin = r.admin;
    toast(p.status === 'Published' ? 'Policy saved and published' : 'Policy saved as a draft');
    if (page === 'policies') render();
  });
}
document.addEventListener('input', e => {
  if (!S || e.target.id !== 'pq') return;
  P.q = e.target.value; e.target.parentElement.classList.toggle('has', !!P.q); $('presults').innerHTML = pSections();
});
document.addEventListener('click', e => {
  if (!S) return;
  const b = e.target.closest('[data-pedit],[data-pnew],[data-pjump],[data-ptool],[data-pdel],[data-pclr]');
  if (!b) return;
  const d = b.dataset, find = id => (P.list || []).find(x => x.id === id);
  if ('pnew' in d) return openPolicyEditor(P_BLANK());
  if ('pclr' in d) { P.q = ''; const q = $('pq'); q.value = ''; q.parentElement.classList.remove('has'); $('presults').innerHTML = pSections(); return q.focus(); }
  if (d.pedit) { const p = find(d.pedit); return p && openPolicyEditor(p); }
  if (d.pjump) { P.q = ''; const q = $('pq'); if (q && q.value) { q.value = ''; q.parentElement.classList.remove('has'); $('presults').innerHTML = pSections(); } return $('ps-' + d.pjump)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  if (d.ptool) return pTool(d.ptool);
  if ('pdel' in d) {
    const p = find($('pf-id').value); if (!p) return;
    ask('Delete this policy?', '“' + p.title + '” will be removed for everyone. This can’t be undone.', 'Delete').then(ok => { if (!ok) return; $('dlg').close(); policyCall({ op: 'remove', id: p.id }, 'Policy deleted'); });
  }
});
document.addEventListener('click', e => { if (S && e.target.closest('#pf-save')) savePolicy(); });

