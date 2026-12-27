// Feedback Hub: report a problem or share an idea. The Super Admin sees everyone's and marks them resolved.
const HD_TYPES = { Problem: ['Report a problem', 'What went wrong?', 'e.g. The Save button does nothing', 'Send report'], Feedback: ['Give feedback', 'Your idea or comment', 'e.g. It would help if…', 'Send feedback'] };
const HD_PAGES = ['My Tasks', 'Team Board', 'Archive', 'Notifications', 'Leave', 'Holidays', 'Policies', 'Client Directory', 'Settings', 'Sign in', 'Other'];
const HD = { type: 'Problem', page: '', text: '', files: [] };
const HD_ICON = { Problem: WARN, Feedback: PATH.cmt };
const hdBoss = () => S.me.role === 'Super Admin';

function helpPage() {
  const [, label, hint, send] = HD_TYPES[HD.type], bug = HD.type === 'Problem';
  const list = (S.help || []).filter(h => h.type === HD.type).sort((a, b) => b.at.localeCompare(a.at));
  const seg = `<div class="seg" role="group" aria-label="Type">${Object.keys(HD_TYPES).map(t => `<button type="button" data-hd-type="${t}" class="${HD.type === t ? 'on' : ''}" aria-pressed="${HD.type === t}">${icon(HD_ICON[t])}${HD_TYPES[t][0]}</button>`).join('')}</div>`;
  const shots = `<div class="fld"><label>Screenshots (optional)</label><div class="hdshots">${HD.files.map((f, i) => `<span class="hdshot"><img src="${f.url}" alt="${esc(f.file.name)}"><button type="button" class="icon" data-hd-rm="${i}" title="Remove" aria-label="Remove ${esc(f.file.name)}">${icon(PATH.trash)}</button></span>`).join('')}<label class="addf">${icon(PATH.plus)}Add images<input type="file" id="hd-pick" accept="image/png,image/jpeg,image/webp,image/gif" multiple hidden></label></div></div>`;
  const card = h => `<article class="hdcard"><div class="hline"><b>${h.type}${h.page ? ' · ' + esc(h.page) : ''}</b><span class="htag">${h.status}</span></div>
    <p>${esc(h.message)}</p>
    <small>${esc(name(h.by))} · ${esc(fmtAt(h.at))}${hdBoss() && h.device ? ' · ' + esc(h.device) : ''}</small>
    <div class="hdacts">${h.files.map((f, i) => `<button type="button" data-hd-view="${h.id}" data-i="${i}">Screenshot ${i + 1}</button>`).join('')}${hdBoss() ? `<button type="button" data-hd-done="${h.id}">${h.status === 'Open' ? 'Mark as resolved' : 'Reopen'}</button>` : ''}</div></article>`;
  return `<div class="head"><div><h2 class="title">Feedback Hub</h2></div></div>
    <div class="hdform">${seg}
      ${bug ? `<div class="fld"><label for="hd-page">Where did it happen?</label><select id="hd-page"><option value="">Select page</option>${options(HD_PAGES, HD.page)}</select></div>` : ''}
      <div class="fld"><label for="hd-text">${label}</label><textarea id="hd-text" rows="4" maxlength="3000" placeholder="${hint}">${esc(HD.text)}</textarea></div>
      ${bug ? shots : ''}
      <div><button type="button" class="main" data-hd-send>${send}</button></div></div>
    <h3 class="mgrp">${hdBoss() ? 'All entries' : 'Your entries'}</h3>
    ${list.map(card).join('') || `<p class="empty">${bug ? 'No reports yet. They will show up here.' : 'No feedback yet. It will show up here.'}</p>`}`;
}

function hdClear() { HD.files.forEach(f => URL.revokeObjectURL(f.url)); Object.assign(HD, { page: '', text: '', files: [] }); }
const hdRead = file => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(file); });
async function hdSend() {
  const bug = HD.type === 'Problem', message = HD.text.trim();
  if (bug && !HD.page) return toast('Choose where it happened.');
  if (!message) return toast(bug ? 'Tell us what went wrong.' : 'Write your feedback first.');
  const item = { id: crypto.randomUUID(), type: HD.type, page: bug ? HD.page : '', message, device: bug ? navigator.userAgent.slice(0, 200) : '' };
  const what = bug ? 'report' : 'feedback';
  if (!await ask(`Send this ${what}?`, 'You can’t edit it after sending.', 'Send ' + what)) return;
  const files = bug ? HD.files.map(f => f.file) : [];
  (S.help = S.help || []).push({ ...item, files: [], by: S.me.email, at: stamp(), status: 'Open' });
  hdClear(); keep(); render(); toast(bug ? 'Report sent' : 'Feedback sent');
  const merge = res => { const i = S.help.findIndex(h => h.id === res.item.id); if (i >= 0) S.help[i] = res.item; keep(); if (page === 'help') render(); };
  queue('helpdesk', { op: 'add', ...item }, merge);
  for (const f of files) queue('helpdesk', { op: 'file', id: item.id, name: f.name, data: await hdRead(f) }, merge);
}

// The Feedback tab in Notifications, for the Super Admin: one row for each entry from someone else
const hdNotes = () => hdBoss() ? (S.help || []).filter(h => h.by !== S.me.email).map(h => ({ id: 'h-' + h.id, kind: 'help', by: h.by, at: h.at, help: h })) : [];
const hdUnread = () => { const read = readSet(); return hdNotes().filter(c => isUnread(c, read)).length; };
const hdNoteHtml = (c, fresh) => `<button class="notif${fresh ? ' new' : ''}" data-hd-note="${c.help.type}" data-key="${esc(itemKey(c))}">${avatar(c.by)}<span class="nb"><span class="nt"><b>${esc(name(c.by))}</b> ${c.help.type === 'Problem' ? 'reported a problem' : 'shared feedback'}</span><small>${esc(c.help.message.slice(0, 120))} · ${esc(fmtAt(c.at))}</small></span></button>`;
function hdTabHtml(read) {
  const list = hdNotes().sort((a, b) => b.at.localeCompare(a.at));
  return (list.some(c => isUnread(c, read)) ? `<div class="bar">${markAllButton(true)}</div>` : '')
    + (list.map(c => hdNoteHtml(c, isUnread(c, read))).join('') || '<p class="empty">No reports or feedback yet. They will show up here.</p>');
}

document.addEventListener('click', e => {
  if (!S) return;
  const b = e.target.closest('[data-hd-type],[data-hd-rm],[data-hd-send],[data-hd-view],[data-hd-done],[data-hd-note]'); if (!b) return;
  const d = b.dataset;
  if ('hdNote' in d) { markOne(d.key); HD.type = d.hdNote; page = 'help'; return render(); }
  if (d.hdType) { HD.type = d.hdType; return render(); }
  if (d.hdRm) { URL.revokeObjectURL(HD.files.splice(+d.hdRm, 1)[0].url); return render(); }
  if ('hdSend' in d) return hdSend();
  const h = S.help.find(x => x.id === (d.hdView || d.hdDone)); if (!h) return;
  if (d.hdView) {
    Object.assign(LB, { files: h.files, can: () => false, src: async f => {
      const r = await api('helpfile', { id: h.id, fileId: f.id });
      const blob = await (await fetch('data:' + r.type + ';base64,' + r.data)).blob();
      return { url: URL.createObjectURL(blob), type: blob.type };
    } });
    return lbShow(+d.i);
  }
  h.status = h.status === 'Open' ? 'Resolved' : 'Open'; keep(); render();
  queue('helpdesk', { op: 'status', id: h.id, status: h.status });
});
document.addEventListener('input', e => {
  if (e.target.id === 'hd-text') HD.text = e.target.value;
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'hd-page') HD.page = t.value;
  if (t.id !== 'hd-pick') return;
  for (const file of t.files) {
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) toast('Only images can be added.');
    else if (file.size > 5 * 1024 * 1024) toast(file.name + ' is over 5 MB.');
    else HD.files.push({ file, url: URL.createObjectURL(file) });
  }
  render();
});
