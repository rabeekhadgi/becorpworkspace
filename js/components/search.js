// Marks every match inside ready-made HTML (More and Policies search)
function markHtml(html, words) {
  const list = words.filter(Boolean).sort((a, b) => b.length - a.length).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!list.length) return html;
  const re = new RegExp('(' + list.join('|') + ')', 'i'), box = document.createElement('template');
  box.innerHTML = html;
  const walk = document.createTreeWalker(box.content, NodeFilter.SHOW_TEXT), texts = [];
  while (walk.nextNode()) if (!walk.currentNode.parentElement?.closest('svg')) texts.push(walk.currentNode);
  texts.forEach(t => {
    const parts = t.data.split(re); if (parts.length < 2) return;
    t.replaceWith(...parts.map((p, i) => { if (!(i % 2)) return p; const m = document.createElement('mark'); m.textContent = p; return m; }));
  });
  return box.innerHTML;
}
// On Notifications, the same search box also covers Activity, Overdue and Requests
function searchNotes(words) {
  const keep = { ...N }, out = [];
  Object.assign(N, { who: '', client: '', unread: false, req: '' });
  [['activity', 'Activity'], ['overdue', 'Overdue'], ['requests', 'Requests']].forEach(([tab, label]) => {
    N.tab = tab;
    const box = document.createElement('div'); box.innerHTML = notes();
    box.querySelectorAll('.notif').forEach((row, i) => {
      const nb = row.querySelector('.nb'), text = nb ? nb.textContent : row.textContent;
      if (words.every(w => text.toLowerCase().includes(w))) out.push({ tab, label, i, title: nb.firstElementChild.textContent, sub: nb.querySelector('small')?.textContent || '' });
    });
  });
  Object.assign(N, keep);
  return out.slice(0, 12);
}
function openHit(h) {
  $('gres').hidden = true; $('gq').value = ''; syncGs(); $('gq').blur();
  if (!h.label) return openTask(h);
  Object.assign(N, { tab: h.tab, who: '', client: '', unread: false, req: '' }); render();
  $('view').querySelectorAll('.notif')[h.i]?.click();
}
$('gres').addEventListener('click', e => {
  const b = e.target.closest('[data-nhit]');
  if (b) { e.stopPropagation(); openHit(hits[b.dataset.nhit]); }
});

// ---------- Search across the whole team board ----------
let gi = 0, hits = [];
const hl = (s, q) => { s = String(s); const i = q ? s.toLowerCase().indexOf(q) : -1; return i < 0 ? esc(s) : esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + q.length)) + '</mark>' + esc(s.slice(i + q.length)); };
function searchTasks(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return S.tasks.map(t => {
    const hay = [t.title, unmark(t.description), t.client, name(t.assignee), name(t.creator), t.status].join(' ').toLowerCase();
    if (!words.every(w => hay.includes(w))) return null;
    return { t, score: words.every(w => t.title.toLowerCase().includes(w)) ? 0 : 1 };
  }).filter(Boolean).sort((a, b) => a.score - b.score || (b.t.updatedAt || '').localeCompare(a.t.updatedAt || '')).slice(0, 8).map(x => x.t);
}
function gsearch() {
  const q = $('gq').value.trim();
  if (!q || !S) { $('gres').hidden = true; return; }
  hits = searchTasks(q); gi = 0;
  const found = page === 'notes' ? searchNotes(q.toLowerCase().split(/\s+/)) : [];
  const first = q.toLowerCase().split(/\s+/)[0];
  $('gres').innerHTML = hits.length ? hits.map((t, i) => `<button class="hit${i ? '' : ' on'}" data-id="${esc(t.id)}"><span class="hb"><b>${hl(t.title, first)}</b><small>${t.client ? hl(t.client, first) + ' · ' : ''}${esc(t.status)} · ${esc(name(t.assignee))}</small></span>${avatar(t.assignee)}</button>`).join('')
    : `<p class="empty">No tasks match “${esc(q)}”.</p>`;
  const extra = found.map((h, i) => `<button class="hit${!hits.length && !i ? ' on' : ''}" data-nhit="${hits.length + i}"><span class="hb"><b>${esc(h.title)}</b><small>${h.label} · ${esc(h.sub)}</small></span></button>`).join('');
  if (extra) { if (!hits.length) $('gres').innerHTML = ''; $('gres').insertAdjacentHTML('beforeend', extra); hits = hits.concat(found); }
  $('gres').hidden = false;
}
const syncGs = () => $('gq').parentElement.classList.toggle('has', !!$('gq').value);
$('gq').addEventListener('input', syncGs);
addEventListener('pageshow', syncGs);
$('gclr').addEventListener('click', () => { $('gq').value = ''; syncGs(); hits = []; $('gres').hidden = true; $('gq').focus(); });
$('gq').addEventListener('input', gsearch);
$('gq').addEventListener('focus', gsearch);
$('gq').addEventListener('keydown', e => {
  const marks = () => $('gres').querySelectorAll('.hit').forEach((h, i) => h.classList.toggle('on', i === gi));
  if (e.key === 'ArrowDown' && hits.length) { e.preventDefault(); gi = (gi + 1) % hits.length; marks(); }
  else if (e.key === 'ArrowUp' && hits.length) { e.preventDefault(); gi = (gi - 1 + hits.length) % hits.length; marks(); }
  else if (e.key === 'Enter' && hits[gi]) { openHit(hits[gi]); }
  else if (e.key === 'Escape') { $('gres').hidden = true; $('gq').blur(); }
});

