// Drag a card: to another column to change its status, or up and down to change its place
let drag = null;
const mark = col => document.querySelectorAll('.col').forEach(c => c.classList.toggle('over', c === col));
const dropline = document.createElement('div'); dropline.className = 'dropline';
const slot = (col, y) => [...col.querySelectorAll('.card:not(.dragging)')].find(c => { const r = c.getBoundingClientRect(); return y < r.top + r.height / 2; }) || null;
function showLine(col, before) {
  const cards = col.querySelectorAll('.card:not(.dragging)'), last = cards[cards.length - 1], head = col.querySelector('h3');
  dropline.style.top = (before ? before.offsetTop - 5 : last ? last.offsetTop + last.offsetHeight + 3 : head.offsetTop + head.offsetHeight + 2) + 'px';
  col.append(dropline);
}
document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('.card')) e.preventDefault(); }); // we drag cards ourselves, below
// Puts a card in a column at the height y: changes its status and/or its place
function place(id, col, y) {
  const before = slot(col, y), t = S.tasks.find(x => x.id === id), status = col.dataset.status;
  dropline.remove(); if (!t) return;
  const now = [...col.querySelectorAll('.card')].map(c => c.dataset.id), ids = now.filter(x => x !== id);
  ids.splice(before ? ids.indexOf(before.dataset.id) : ids.length, 0, id);
  const moved = t.status !== status;
  if (!moved && ids.join('|') === now.join('|')) return; // dropped where it already was
  const no = blocked(t, status); if (no) return toast(no);
  if (moved) { update(t, { status }); queue('save', { id, status }); }
  const items = [];
  ids.forEach((x, i) => { const task = S.tasks.find(y => y.id === x), v = String((i + 1) * 1000); if (task && task.sort !== v) { task.sort = v; items.push({ id: x, sort: v }); } });
  if (items.length) change('reorder', { items }); else { keep(); render(); }
}
// Drag: mouse (move a few pixels) or touch (hold a moment), then drag a card anywhere
let tp = null, touching = false;
const colAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest('.col'); };
function endTouch() {
  if (!tp) return;
  clearTimeout(tp.timer); cancelAnimationFrame(tp.raf);
  if (tp.ghost) tp.ghost.remove();
  tp.card.classList.remove('dragging'); document.body.classList.remove('tdrag');
  dropline.remove(); mark(null); drag = null; tp = null;
}
function tick() {
  if (!tp || !tp.on) return;
  const { cx, cy } = tp, b = document.querySelector('.board');
  if (b) { const r = b.getBoundingClientRect(); if (cx < r.left + 44) b.scrollLeft -= 14; else if (cx > r.right - 44) b.scrollLeft += 14; } // edges scroll the board
  if (cy < 80) scrollBy(0, -12); else if (cy > innerHeight - 120) scrollBy(0, 12);
  const col = colAt(cx, cy); mark(col);
  if (col && col.querySelector('.card:not(.dragging)')) showLine(col, slot(col, cy)); else dropline.remove();
  tp.raf = requestAnimationFrame(tick);
}
function startTouch() {
  const c = tp.card, r = c.getBoundingClientRect(), g = c.cloneNode(true);
  g.removeAttribute('data-id'); g.classList.add('ghost');
  g.style.width = r.width + 'px'; g.style.left = r.left + 'px'; g.style.top = r.top + 'px';
  document.body.append(g);
  Object.assign(tp, { on: true, ghost: g, dx: tp.x - r.left, dy: tp.y - r.top, cx: tp.x, cy: tp.y });
  drag = tp.id; c.classList.add('dragging'); document.body.classList.add('tdrag');
  if (navigator.vibrate) navigator.vibrate(15);
  tp.raf = requestAnimationFrame(tick);
}
document.addEventListener('touchstart', e => {
  touching = true; endTouch();
  const c = e.target.closest && e.target.closest('.card');
  if (!c || e.touches.length !== 1 || !S || $('dlg').open || page === 'team') return;
  const p = e.touches[0];
  tp = { id: c.dataset.id, card: c, x: p.clientX, y: p.clientY, on: false };
  tp.timer = setTimeout(startTouch, 280);
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!tp) return;
  const p = e.touches[0];
  if (!tp.on) { if (Math.hypot(p.clientX - tp.x, p.clientY - tp.y) > 10) endTouch(); return; } // moved before the hold: it is a scroll
  e.preventDefault();
  tp.cx = p.clientX; tp.cy = p.clientY;
  tp.ghost.style.left = p.clientX - tp.dx + 'px'; tp.ghost.style.top = p.clientY - tp.dy + 'px';
}, { passive: false });
document.addEventListener('touchend', e => {
  setTimeout(() => { touching = false; }, 400);
  if (!tp) return;
  if (!tp.on) return endTouch();
  e.preventDefault(); // no tap on the card after a drag
  const { id, cx, cy } = tp, col = colAt(cx, cy);
  tp.ghost.remove(); tp.ghost = null;
  if (col) place(id, col, cy);
  endTouch();
});
document.addEventListener('touchcancel', endTouch);
// Swipe left or right to change page. Anything that scrolls sideways keeps its own swipe.
let sw = null;
const scrollsSideways = el => { for (; el && el !== document.body; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true; return false; };
document.addEventListener('touchstart', e => {
  const p = e.touches[0];
  sw = narrow.matches && S && e.touches.length === 1 && p.clientX > 24 && p.clientX < innerWidth - 24 && !e.target.closest('input,textarea,select,[contenteditable],#top,#nav,#toasts') && !$('dlg').open && !$('ask').open && !scrollsSideways(e.target)
    ? { x: p.clientX, y: p.clientY, at: Date.now() } : null;
}, { passive: true });
document.addEventListener('touchend', e => {
  const s = sw, p = e.changedTouches[0]; sw = null;
  if (!s || drag || e.touches.length || Date.now() - s.at > 600) return;
  const dx = p.clientX - s.x, dy = p.clientY - s.y;
  if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(dy)) return;
  const at = pages().indexOf(page), next = at < 0 ? '' : pages()[at + (dx < 0 ? 1 : -1)];
  if (next) document.querySelector(`[data-page="${next}"]`).click();
}, { passive: true });
document.addEventListener('touchcancel', () => { sw = null; });
let swallow = false;
document.addEventListener('mousedown', e => {
  if (touching || e.button !== 0 || !S || $('dlg').open || $('ask').open || page === 'team') return;
  const c = e.target.closest && e.target.closest('.card'); if (!c || e.target.closest('[data-cdel]')) return;
  endTouch(); tp = { id: c.dataset.id, card: c, x: e.clientX, y: e.clientY, on: false, mouse: true };
});
document.addEventListener('mousemove', e => {
  if (!tp || !tp.mouse) return;
  if (!tp.on) { if (Math.hypot(e.clientX - tp.x, e.clientY - tp.y) < 6) return; startTouch(); getSelection().removeAllRanges(); }
  tp.cx = e.clientX; tp.cy = e.clientY;
  tp.ghost.style.left = e.clientX - tp.dx + 'px'; tp.ghost.style.top = e.clientY - tp.dy + 'px';
});
document.addEventListener('mouseup', () => {
  if (!tp || !tp.mouse) return;
  if (tp.on) {
    swallow = true; setTimeout(() => { swallow = false; }, 60); // no click on a card after a drag
    const { id, cx, cy } = tp, col = colAt(cx, cy);
    tp.ghost.remove(); tp.ghost = null;
    if (col) place(id, col, cy);
  }
  endTouch();
});
document.addEventListener('click', e => { if (swallow) { e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('blur', endTouch);
document.addEventListener('contextmenu', e => { if (tp) e.preventDefault(); });

// Pull down at the very top of a page to refresh. Only a small circle moves, never the page, so nothing can get stuck.
const ptr = document.createElement('div'); ptr.className = 'ptr'; ptr.setAttribute('aria-hidden', 'true');
ptr.innerHTML = icon('M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7'); document.body.append(ptr);
let pull = null;
const pullEnd = () => { pull = null; ptr.classList.remove('on', 'ready'); ptr.style.translate = ''; };
const scrolledInside = el => { for (; el && el !== document.body; el = el.parentElement) if (el.scrollTop > 0) return true; return false; };
document.addEventListener('touchstart', e => {
  if (ptr.classList.contains('spin')) return;
  pullEnd();
  if (!S || e.touches.length !== 1 || scrollY > 0 || document.querySelector('dialog[open], .selpop:not([hidden]), .datepop:not([hidden])')
    || e.target.closest('input, textarea, [contenteditable], #nav, #gres, #toasts') || scrolledInside(e.target)) return;
  pull = { x: e.touches[0].clientX, y: e.touches[0].clientY, by: 0 };
}, { passive: true });
document.addEventListener('touchmove', e => {
  if (!pull) return;
  const dx = e.touches[0].clientX - pull.x, dy = e.touches[0].clientY - pull.y;
  if (drag || e.touches.length > 1 || scrollY > 0) return pullEnd();
  if (!ptr.classList.contains('on')) {
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
    if (dy < 1.5 * Math.abs(dx)) return pullEnd(); // sideways or upwards: not a pull
  }
  pull.by = dy;
  ptr.classList.add('on'); ptr.classList.toggle('ready', dy > 130);
  ptr.style.translate = `-50% ${Math.max(0, Math.min(dy / 2, 80))}px`;
}, { passive: true });
document.addEventListener('touchend', () => {
  if (!pull) return;
  const go = pull.by > 130; pull = null;
  if (!go) return pullEnd();
  if (jobs.length || BIGS.size) { pullEnd(); return toast('Still saving. Try again in a few seconds.'); }
  ptr.classList.add('spin'); location.reload();
}, { passive: true });
document.addEventListener('touchcancel', pullEnd);
