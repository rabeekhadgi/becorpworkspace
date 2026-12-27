// ---------- The task form ----------
const FIELDS = ['title', 'description', 'assignee', 'status', 'priority', 'due', 'repeat', 'client', 'type', 'reviewer', 'publisher', 'postOn', 'scheduled'];
const blank = () => ({ assignee: '', due: '', status: S.statuses[0], priority: 'Medium', creator: '', client: F.client });
// Scrolls the open task to its comments, far enough to see the one asked for
function showComment(id) {
  const box = $('dlg').querySelector('.db'), head = $('clist')?.previousElementSibling; if (!box || !head) return;
  box.scrollTop += head.getBoundingClientRect().top - box.getBoundingClientRect().top - 8;
  const note = box.querySelector(`[data-cid="${CSS.escape(id)}"]`);
  if (note) box.scrollTop += Math.max(0, note.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 8);
}
function openTask(t) {
  if (!t) return;
  const isNew = !t.id, full = isNew || t.creator === S.me.email, lock = full ? '' : ' disabled';
  const pending = { files: [], comments: [] }; // things added before the task is saved
  const cur = () => (t.id && S.tasks.find(x => x.id === t.id)) || t;
  const people = [...new Set(S.members.map(m => m.email).concat(t.assignee))].filter(Boolean);
  const clients = [...new Set(S.clients.filter(isActive).concat(t.client || []))];
  const opts = (list, sel, label = x => x) => list.map(v => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(label(v))}</option>`).join('');
  const fld = (text, id, control) => `<div class="fld"><label for="${id}">${text}</label>${control}</div>`;
  $('dlg').dataset.id = t.id || '';
  $('dlg').innerHTML = `<div class="dh"><h2>${isNew ? 'New task' : 'Task details'}</h2><button class="icon" id="close" aria-label="Close" title="Close">${icon(PATH.x)}</button></div>
  <div class="db">
  ${full ? '' : '<p class="hint">You can only modify the fields you’re authorized to edit.</p>'}
  ${fld('Title', 'title', `<input id="title" placeholder="e.g. Make a quotation" ${isNew ? 'autofocus' : ''} value="${esc(t.title)}">`)}
  <div class="fld"><label>Type</label><input type="hidden" id="type" value="${esc(t.type)}"><div class="seg" id="kind" role="group" aria-label="Type">${[['', 'General', 'M9 11l3 3 8-8M20 12v7H4V5h11'], ['Posting', 'Posting', 'M21 3L10 14M21 3l-7 18-4-7-7-4z']].map(([v, l, d]) => `<button type="button" data-v="${v}"${lock}>${icon(d)}${l}</button>`).join('')}</div></div>
  <div class="two">${fld('Client', 'client', `<select id="client"${lock}><option value="">No client</option>${opts(clients, t.client)}</select>`)}
  ${fld('Assigned to', 'assignee', `<select id="assignee"><option value="" ${t.assignee ? '' : 'selected'}>No one</option>${opts(people, t.assignee, name)}</select>`)}</div>
  <div class="fld"><label>Description</label><div class="edbox"><div id="description" class="editor" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Description"></div>
  <div class="edtools" role="toolbar" aria-label="Formatting"><button type="button" data-f="bold" title="Bold (Ctrl+B)" aria-label="Bold"><b>B</b></button><button type="button" data-f="italic" title="Italic (Ctrl+I)" aria-label="Italic"><i>I</i></button><button type="button" data-f="underline" title="Underline (Ctrl+U)" aria-label="Underline"><u>U</u></button><span class="sep"></span><button type="button" id="bbul" title="Bulleted list" aria-label="Bulleted list">${icon('M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01')}</button><button type="button" id="bnum" title="Numbered list" aria-label="Numbered list"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 6h9M11 12h9M11 18h9"/><g fill="currentColor" stroke="none" font-size="7" font-weight="700" font-family="inherit"><text x="3" y="8.5">1</text><text x="3" y="14.5">2</text><text x="3" y="20.5">3</text></g></svg></button><button type="button" id="bcheck" title="Checklist" aria-label="Checklist">${icon('M5 5h14v14H5zM8.5 12l2.5 2.5 4.5-5')}</button></div></div></div>
  <div class="two">${fld('Status', 'status', `<select id="status">${opts(S.statuses, t.status)}</select>`)}
  ${fld('Priority', 'priority', `<select id="priority"${lock}>${opts(S.priorities, t.priority)}</select>`)}</div>
  <div class="two">${fld('Deadline', 'due', `<input type="date" id="due" value="${esc(t.due)}"${lock}>`)}
  ${fld('Repeat', 'repeat', `<select id="repeat"${lock}><option value="">Never</option>${opts(['Weekly', 'Monthly'], t.repeat)}</select>`)}</div>
  <div class="two">${fld('Reviewer', 'reviewer', `<select id="reviewer"${lock}>${opts(people, t.reviewer || t.creator || S.me.email, name)}</select>`)}
  <div id="pubf">${fld('Publisher', 'publisher', `<select id="publisher"${lock}>${opts(people, t.publisher || t.creator || S.me.email, name)}</select>`)}</div></div>
  <div class="two" id="postrow">${fld('Post date', 'postOn', `<input type="date" id="postOn" value="${esc(t.postOn)}"${lock}>`)}
  <div class="fld" id="schedf"><label>Posting</label><input type="hidden" id="scheduled" value="${esc(t.scheduled)}"><div class="seg" id="sched" role="group" aria-label="Posting">${[['', 'To post'], ['Yes', 'Scheduled']].map(([v, l]) => `<button type="button" data-v="${v}"${full || pubOf(t) === S.me.email ? '' : ' disabled'}>${l}</button>`).join('')}</div></div></div>
  ${isNew ? '' : `<p class="small">Created by ${esc(name(t.creator))} on ${esc(t.createdAt)}${t.completedAt ? ', completed ' + esc(t.completedAt) : ''}</p>`}
  <div class="sech"><h3>Attachments <span class="cnt" id="fcnt">0</span></h3><label class="addf">${icon(PATH.plus)}Add file<input type="file" id="pick" multiple hidden></label></div><div class="fwrap"><div id="files" class="files"></div><button type="button" class="fnav prev" aria-label="Scroll attachments left" hidden>${icon(PATH.prev)}</button><button type="button" class="fnav next" aria-label="Scroll attachments right" hidden>${icon(PATH.next)}</button></div>
  <div class="sech"><h3>Comments</h3></div><div id="clist"></div>
  <div class="cbox rel"><textarea id="text" rows="1" aria-label="Add a comment" placeholder="${matchMedia('(max-width:760px)').matches ? 'Write a comment. Type @ to mention' : 'Write a comment. Type @ to mention a teammate.'}"></textarea><div id="mpop" class="selpop" hidden></div><button class="main" id="post">Post</button></div>
  </div>
  <div class="df"><div id="confirm" class="confirm" hidden><p>Delete this task? This can’t be undone.</p><div class="actions"><button id="cancel">Cancel</button><button class="main" id="erase">Delete</button></div></div>
  <button class="main" id="save">Save</button>${!isNew && t.creator === S.me.email ? '<button id="del">Delete task</button>' : ''}</div>`;
  $('dlg').showModal();
  if (isNew) $('title').focus();
  else { $('dlg').tabIndex = -1; $('dlg').style.outline = 'none'; $('dlg').focus(); } // open with nothing highlighted
  editor($('description'), t.description || '');
  enhance($('dlg'));
  // posting-only fields, and Approved is offered only to posting tasks
  const sync = () => {
    const post = $('type').value === 'Posting', st = $('status');
    const now = st.value;
    st.innerHTML = opts(S.statuses, now);
    const label = st.parentNode.querySelector('.selbtn span'); if (label) label.textContent = now;
    $('pubf').hidden = $('postrow').hidden = !post; $('schedf').hidden = !post || now !== 'Approved';
    [['kind', 'type'], ['sched', 'scheduled']].forEach(([g, f]) => $(g).querySelectorAll('button').forEach(b => { const on = b.dataset.v === $(f).value; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
  };
  [['kind', 'type'], ['sched', 'scheduled']].forEach(([g, f]) => $(g).onclick = e => { const b = e.target.closest('button'); if (b) { $(f).value = b.dataset.v; sync(); } });
  $('status').addEventListener('change', sync); sync();
  $('title').onkeydown = e => {
    if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.isComposing) return;
    e.preventDefault();
    const next = ['client', 'assignee'].map(id => $(id).nextElementSibling.querySelector('.selbtn')).find(b => b && !b.disabled);
    if (next) next.focus();
  };
  mention($('text'), $('mpop'));
  const grow = () => { const a = $('text'); a.style.height = 'auto'; a.style.height = Math.max(30, Math.min(a.scrollHeight, 140)) + 'px'; a.style.overflowY = a.scrollHeight > 140 ? 'auto' : 'hidden'; };
  $('text').addEventListener('input', grow);

  // files
  const canRm = f => isNew || [cur().creator, cur().assignee, f.by].includes(S.me.email) || isAdmin(S.me);
  const filesOf = () => isNew ? pending.files : JSON.parse(cur().files || '[]');
  // one row of attachments: fade and arrows show only where there is more to see
  function edges() {
    const el = $('files'); if (!el) return;
    const left = el.scrollLeft > 2, right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    el.classList.toggle('more-l', left); el.classList.toggle('more-r', right);
    el.parentNode.querySelector('.prev').hidden = !left; el.parentNode.querySelector('.next').hidden = !right;
  }
  $('files').onscroll = edges;
  new ResizeObserver(edges).observe($('files'));
  $('files').parentNode.querySelectorAll('.fnav').forEach(b => b.onclick = () => $('files').scrollBy({ left: (b.classList.contains('prev') ? -.8 : .8) * $('files').clientWidth, behavior: 'smooth' }));
  function paintFiles() {
    if (!$('files') || $('dlg').dataset.id !== (t.id || '')) return;
    const list = filesOf();
    $('fcnt').textContent = list.length;
    const x = $('files').scrollLeft;
    $('files').innerHTML = list.map(f => tile(f, canRm(f))).join('') || `<div class="nofile">${icon(PATH.file)}<span>No files attached yet</span></div>`;
    $('files').scrollLeft = x; edges();
    list.forEach(f => { // photo thumbnails, from memory when possible
      if (!isImg(f.name)) return;
      const put = b => { const el = $('files').querySelector(`[data-fid="${CSS.escape(f.id)}"] .th`); if (el) el.style.backgroundImage = `url("${b.url}")`; };
      const src = f.url ? { url: f.url } : locals[f.id];
      if (src) put(src); else if (!f.uploading && !(f.size > BIG)) getFile(cur().id, f.id).then(put).catch(() => {});
    });
  }
  live.files = paintFiles;
  function removeFile(id) {
    if (isNew) pending.files = pending.files.filter(f => f.id !== id);
    else {
      const c = cur(); c.files = JSON.stringify(JSON.parse(c.files || '[]').filter(f => f.id !== id)); keep(); blobs.delete(id);
      queue('unattach', { taskId: c.id, fileId: id }, r => { const x = S.tasks.find(y => y.id === c.id); if (x) { x.files = r.files; keep(); } paintFiles(); });
    }
    paintFiles();
  }
  function viewFile(id) {
    const list = filesOf().filter(f => !f.uploading), at = list.findIndex(x => x.id === id); if (at < 0) return;
    Object.assign(LB, { files: list, can: canRm, rm: removeFile, src: x => x.url ? Promise.resolve({ url: x.url, type: x.type }) : getFile(cur().id, x.id) });
    lbShow(at);
  }
  $('files').onclick = e => {
    const ft = e.target.closest('.ft'); if (!ft) return;
    const ask = ft.querySelector('.ask');
    if (e.target.closest('[data-rm]')) { ask.hidden = false; return; }
    if (e.target.closest('[data-no]')) { ask.hidden = true; return; }
    if (e.target.closest('[data-yes]')) return removeFile(ft.dataset.fid);
    if (ft.dataset.view) viewFile(ft.dataset.view);
  };
  $('files').onkeydown = e => { const ft = e.target.closest('.ft'); if (ft && ft.dataset.view && (e.key === 'Enter' || e.key === ' ') && e.target === ft) { e.preventDefault(); viewFile(ft.dataset.view); } };
  async function addFiles(list) {
    for (const f of list) {
      const p = await prep(f);
      const big = p.blob.size > BIG;
      const id = crypto.randomUUID(), item = { id, name: p.name, type: p.type, data: p.data, size: p.blob.size, blob: p.blob, url: URL.createObjectURL(p.blob) };
      if (isNew) pending.files.push(item);
      else {
        const c = cur(); locals['tmp-' + id] = { url: item.url, type: p.type };
        c.files = JSON.stringify(JSON.parse(c.files || '[]').concat({ id: 'tmp-' + id, name: p.name, uploading: true })); keep();
        if (big) queueBig(c.id, 'tmp-' + id, item);
        else queue('upload', { taskId: c.id, name: p.name, type: p.type, data: p.data }, r => uploaded(c.id, 'tmp-' + id, item, r));
      }
      paintFiles();
      const row = $('files'); if (row) row.scrollLeft = row.scrollWidth; // bring the new file into view
    }
  }
  $('pick').onchange = e => { const list = [...e.target.files]; e.target.value = ''; addFiles(list); };

  // comments
  function paintComments() {
    const list = isNew ? pending.comments.map(c => ({ ...c, by: S.me.email, at: '' })) : S.comments.filter(c => c.taskId === t.id && !c.deleted);
    $('clist').innerHTML = list.map(c => {
      const mine = c.by === S.me.email;
      return `<div class="note" data-cid="${esc(c.id)}"><div class="nh"><b>${esc(name(c.by))}</b><span class="un">@${esc(handleOf(c.by))}</span><small>${c.at ? esc(fmtAt(c.at)) : 'Posts when you save'}</small>${mine ? `<button class="cx" data-cdel aria-label="Delete comment" title="Delete comment">${icon(PATH.trash)}</button>` : ''}</div><div class="nx">${mentionHtml(c.text)}</div>${mine ? `<div class="cask" hidden><span>Delete this comment?</span><span class="row"><button data-cno>Cancel</button><button class="main" data-cyes data-id="${esc(c.id)}">Delete</button></span></div>` : ''}</div>`;
    }).join('') || '<p class="empty small">No comments yet.</p>';
  }
  paintFiles(); paintComments();
  $('clist').onclick = e => { // delete your own comment
    const note = e.target.closest('.note'); if (!note) return;
    const ask = note.querySelector('.cask');
    if (e.target.closest('[data-cdel]')) { ask.hidden = false; return; }
    if (e.target.closest('[data-cno]')) { ask.hidden = true; return; }
    const yes = e.target.closest('[data-cyes]'); if (!yes) return;
    const id = yes.dataset.id;
    if (isNew) pending.comments = pending.comments.filter(c => c.id !== id);
    else { S.comments = S.comments.map(c => c.id === id ? { ...c, deleted: true, tags: handles(c.text), text: '' } : c); change('uncomment', { id }); }
    paintComments();
  };
  $('post').onclick = () => {
    const text = $('text').value.trim(); if (!text) return;
    const c = { id: crypto.randomUUID(), taskId: t.id, text };
    if (isNew) {
      if (!$('title').value.trim()) return toast('Add a title first, then post.');
      pending.comments.push(c); $('text').value = ''; return $('save').click();
    }
    else { S.comments.push({ ...c, by: S.me.email, at: stamp() }); change('comment', c); }
    $('text').value = ''; grow(); paintComments(); $('text').focus();
  };

  $('close').onclick = () => $('dlg').close();
  $('save').onclick = () => {
    if (!$('title').value.trim()) return toast('Title is required.');
    const post = $('type').value === 'Posting', date = $('postOn').value;
    if (!$('assignee').value) return toast('Choose who to assign this to.');
    if (post && !date) return toast('Post date is required.');
    if (post && date !== (t.postOn || '') && date < today()) return toast('The post date cannot be in the past.');
    if (post && $('due').value && date < $('due').value) return toast('The post date cannot be before the deadline.');
    const no = blocked({ ...cur(), type: $('type').value, reviewer: $('reviewer').value, publisher: $('publisher').value, creator: t.creator || S.me.email, status: isNew ? S.statuses[0] : cur().status }, $('status').value);
    if (no) return toast(no);
    const data = {}, was = {}, def = { reviewer: t.creator, publisher: t.creator };
    FIELDS.forEach(f => {
      let v = $(f).value;
      if (isNew || v !== (t[f] || def[f] || '')) { data[f] = v; was[f] = t[f] || ''; }
    });
    if (!isNew && !Object.keys(data).length) return $('dlg').close();
    const c = isNew ? t : cur();
    if (isNew) {
      Object.assign(t, { id: crypto.randomUUID(), creator: S.me.email, createdAt: stamp(), completedAt: '' });
      S.tasks.push(t);
      pending.comments.forEach(x => S.comments.push({ ...x, taskId: t.id, by: S.me.email, at: stamp() }));
      pending.files.forEach(f => { locals['tmp-' + f.id] = { url: f.url, type: f.type }; });
      t.files = JSON.stringify(pending.files.map(f => ({ id: 'tmp-' + f.id, name: f.name, uploading: true })));
    }
    update(c, data); $('dlg').close();
    change('save', { ...data, id: c.id, isNew, was: isNew ? undefined : was });
    if (isNew) { // comments and files follow the save, in order
      pending.comments.forEach(x => queue('comment', { id: x.id, taskId: t.id, text: x.text }));
      pending.files.forEach(f => f.size > BIG ? queueBig(t.id, 'tmp-' + f.id, f) : queue('upload', { taskId: t.id, name: f.name, type: f.type, data: f.data }, r => uploaded(t.id, 'tmp-' + f.id, f, r)));
    }
  };
  if ($('del')) $('del').onclick = () => { $('confirm').hidden = false; $('del').hidden = true; $('confirm').scrollIntoView({ block: 'nearest' }); };
  $('cancel').onclick = () => { $('confirm').hidden = true; if ($('del')) $('del').hidden = false; };
  $('erase').onclick = () => {
    S.tasks = S.tasks.filter(x => x.id !== t.id); S.comments = S.comments.filter(c => c.taskId !== t.id); $('dlg').close();
    change('remove', { id: t.id }); toast('Task deleted');
  };
}
// Closing: the X, the Esc key, or a click anywhere outside the form
let downOutside = false;
$('dlg').addEventListener('pointerdown', e => { downOutside = e.target === $('dlg'); });
$('dlg').addEventListener('click', e => { if (downOutside && e.target === $('dlg')) $('dlg').close(); downOutside = false; });
$('dlg').addEventListener('cancel', e => { if (document.querySelector('.selpop:not([hidden])')) { e.preventDefault(); closePops(); } });
// the holiday form (add, edit, from a list, preview) closes the same way
let hDown = false;
$('hdlg').addEventListener('pointerdown', e => { hDown = e.target === $('hdlg'); });
$('hdlg').addEventListener('click', e => { if (hDown && e.target === $('hdlg')) $('hdlg').close(); hDown = false; });

