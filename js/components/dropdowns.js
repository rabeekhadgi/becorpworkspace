// ---------- Custom dropdowns: every <select> gets a themed menu ----------
function closePops(except) {
  document.querySelectorAll('.selpop:not([hidden]), .datepop:not([hidden])').forEach(p => { if (p !== except) { p.hidden = true; p.parentElement.classList.remove('open'); } });
}
function calendar(box, value, min, max, pick, span) {
  const now = today(), iso = d => d.toISOString().slice(0, 10);
  let view = new Date((value || (max && max < now ? max : min > now ? min : now)).slice(0, 7) + '-01T00:00Z');
  const paint = () => {
    const y = view.getUTCFullYear(), m = view.getUTCMonth(), count = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    let days = '<i></i>'.repeat(view.getUTCDay());
    for (let n = 1; n <= count; n++) {
      const d = iso(new Date(Date.UTC(y, m, n)));
      days += `<button type="button" data-d="${d}" class="${d === value || (span && (d === span[0] || d === span[1])) ? 'on' : span && d > span[0] && d < span[1] ? 'mid' : d === now ? 'now' : ''}" ${(min && d < min) || (max && d > max) ? 'disabled' : ''}>${n}</button>`;
    }
    box.innerHTML = `<div class="calh"><button type="button" data-m="-1" aria-label="Previous month">${icon(PATH.prev)}</button><b>${view.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</b><button type="button" data-m="1" aria-label="Next month">${icon(PATH.next)}</button></div><div class="calg">${['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => `<small>${d}</small>`).join('')}${days}</div>`;
  };
  box.onclick = e => {
    e.stopPropagation(); e.preventDefault();
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.m) { view.setUTCMonth(view.getUTCMonth() + Number(b.dataset.m)); paint(); } else pick(b.dataset.d);
  };
  paint();
}
function floatPop(btn, pop) {
  const r = btn.getBoundingClientRect();
  if (pop.classList.contains('selpop')) pop.style.minWidth = r.width + 'px';
  const w = pop.offsetWidth, ht = pop.offsetHeight;
  pop.style.left = Math.max(8, Math.min(r.left, document.documentElement.clientWidth - w - 8)) + 'px';
  const below = r.bottom + 6;
  pop.style.top = Math.max(8, below + ht <= innerHeight - 8 ? below : r.top - ht - 6) + 'px';
}
const shortDay = d => new Date(d + 'T00:00').toLocaleDateString('en-GB', d.slice(0, 4) === today().slice(0, 4) ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
function rangeText() {
  if (!A.from) return 'All dates';
  return A.from === A.to ? shortDay(A.from) : shortDay(A.from) + ' – ' + shortDay(A.to);
}
// One button: pick a shortcut, or tap a start day and then an end day
function rangepicker(box) {
  box.dataset.x = 1;
  const btn = box.querySelector('.selbtn'), pop = box.querySelector('.datepop');
  let start = '';
  const apply = (from, to) => { A.from = from; A.to = to; pop.hidden = true; render(); };
  const quick = () => [7, 30, 60].map(n => [n + ' Days', addDays(today(), 1 - n), today()]);
  // highlights the range up to the day under the mouse or finger, without redrawing
  let pressed = false;
  const dayAt = e => { const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-d]'); return b && pop.contains(b) && !b.disabled ? b.dataset.d : ''; };
  const preview = end => {
    const lo = end < start ? end : start, hi = end < start ? start : end;
    pop.querySelectorAll('[data-d]').forEach(b => { const d = b.dataset.d; b.classList.toggle('on', d === lo || d === hi); b.classList.toggle('mid', d > lo && d < hi); });
    pop.querySelector('.rh').textContent = 'Now pick the end day';
  };
  pop.onpointermove = e => { const d = start && dayAt(e); if (d) preview(d); };
  pop.onpointerdown = e => {
    const d = !start && dayAt(e); if (!d) return;
    start = d; pressed = true; preview(d);
  };
  pop.onpointerup = e => {
    const d = dayAt(e), first = pressed; pressed = false;
    if (start && d && (!first || d !== start)) apply(d < start ? d : start, d < start ? start : d);
  };
  pop.onpointercancel = () => { pressed = false; };
  const paint = () => {
    pop.innerHTML = `<div class="rq">${quick().map((q, i) => `<button type="button" data-q="${i}">${q[0]}</button>`).join('')}</div><div class="cal"></div><small class="rh">${start ? 'Now pick the end day' : 'Pick the start day'}</small>`;
    const from = start || A.from, to = start || A.to;
    calendar(pop.querySelector('.cal'), to, '', today(), d => {
      if (!start) { start = d; paint(); return; }
      apply(d < start ? d : start, d < start ? start : d);
    }, from ? [from, to] : null);
    // mouse and touch are handled above; this click path stays for the keyboard
    const cal = pop.querySelector('.cal'), base = cal.onclick;
    cal.onclick = e => { if (e.detail && e.target.closest('[data-d]')) return e.stopPropagation(); base(e); };
    floatPop(btn, pop);
  };
  btn.onclick = e => {
    e.stopPropagation();
    const open = pop.hidden; closePops(); if (!open) return;
    start = ''; pop.hidden = false;
    if (pop.showPopover && !pop.matches(':popover-open')) pop.showPopover();
    paint();
  };
  pop.onclick = e => {
    e.stopPropagation();
    const q = e.target.closest('[data-q]'); if (q) { const [, from, to] = quick()[q.dataset.q]; apply(from, to); }
  };
  box.onkeydown = e => { if (e.key === 'Escape') pop.hidden = true; };
}
function datepicker(input) {
  input.dataset.x = 1; input.type = 'text'; input.hidden = true;
  const box = document.createElement('div'); box.className = 'sel dpick';
  box.innerHTML = `<button type="button" class="selbtn"><span></span>${icon(PATH.cal)}</button><div class="datepop" popover="manual" hidden><div class="cal"></div><button type="button" class="clear">Clear date</button></div>`;
  input.after(box);
  const [btn, pop] = box.children, k = input.dataset.a, free = 'hol' in input.dataset; // free: any date, past or future
  const paint = () => { btn.firstChild.textContent = input.value ? new Date(input.value + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Select date'; btn.firstChild.classList.toggle('ph', !input.value); btn.disabled = input.disabled; };
  const set = v => { input.value = v; paint(); pop.hidden = true; input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); };
  btn.onclick = e => {
    e.preventDefault(); e.stopPropagation();
    const open = pop.hidden; closePops(); if (!open) return;
    const min = free ? '' : k ? (k === 'to' ? A.from : '') : today(), max = free ? '' : k ? (k === 'from' && A.to) || today() : '';
    calendar(pop.firstChild, input.value, min, max, v => { set(v); if (keys) nextField(btn); }); pop.hidden = false;
    if (pop.showPopover && !pop.matches(':popover-open')) pop.showPopover();
    place();
    if (!e.detail) (pop.querySelector('[data-d].on, [data-d].now') || pop.querySelector('[data-d]:not(:disabled)'))?.focus(); // opened with Enter
  };
  pop.onclick = e => { e.stopPropagation(); e.preventDefault(); if (e.target.closest('.clear')) set(''); };
  const place = () => floatPop(btn, pop);
  // month changes can add a row, so place it again
  let keys = false; // the last tap inside the calendar came from the keyboard
  pop.addEventListener('click', e => { keys = !e.detail; setTimeout(() => { if (!pop.hidden) place(); }); }, true);
  box.onkeydown = e => { if (e.key === 'Escape' && !pop.hidden) { e.preventDefault(); e.stopPropagation(); pop.hidden = true; } };
  paint();
}
// One switching width for every tab: the phone layout starts where the widest unfiltered filter row would no longer fit
let phoneMax = 760;
const phone = () => matchMedia(`(max-width:${phoneMax}px)`).matches;
function setPhoneMax(max) {
  if (max === phoneMax) return;
  phoneMax = max;
  const retune = rules => [...rules].forEach(r => {
    if (!r.media) return;
    r.phoneRule ||= /max-width:\s*760px/.test(r.media.mediaText) ? 'max' : /min-width:\s*761px/.test(r.media.mediaText) ? 'min' : 'no';
    if (r.phoneRule !== 'no') r.media.mediaText = r.phoneRule === 'max' ? `(max-width:${max}px)` : `(min-width:${max + 1}px)`;
  });
  for (const sheet of document.styleSheets) { try { retune(sheet.cssRules); } catch (e) { /* other-site stylesheet */ } }
}
// width of that row: the label and boxes of the busiest tab, plus room for the small "clear" button
function filterRowWidth() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;width:max-content;white-space:nowrap';
  document.body.append(probe);
  const wide = html => { probe.innerHTML = html; return probe.firstElementChild.getBoundingClientRect().width; };
  const label = wide(`<span class="fl">${icon(PATH.filter)}Filters</span>`);
  const late = wide(`<label class="chip">${icon(PATH.clock)}<span class="ct" data-t="Overdue only">Overdue only</span></label>`);
  probe.remove();
  return label + Math.max(3 * 170 + late + 4 * 8, 3 * 170 + 2 * 8 + 8) + 38;
}
function fitLayout() {
  if (innerWidth <= 760) return setPhoneMax(760);
  // sidebar 224, the page's side padding, and 20 spare for a scrollbar
  const need = filterRowWidth() + 224 + 20;
  let w = 760;
  while (w < 2000 && w - 2 * Math.min(40, Math.max(16, w * .03)) < need) w++;
  setPhoneMax(Math.max(760, w - 1));
  // PC only: when "Clear filters" does not fit on the line, it becomes just the ✕
  document.querySelectorAll('.fbar').forEach(bar => {
    bar.classList.remove('tight');
    if (phone()) return;
    const boxes = [...bar.querySelectorAll(':scope > .fl, :scope > .frow > *, :scope > .clear, :scope > .mra')]
      .map(el => el.getBoundingClientRect()).filter(r => r.width);
    const firstLine = Math.min(...boxes.map(r => r.bottom));
    bar.classList.toggle('tight', boxes.some(r => r.top >= firstLine));
  });
}
addEventListener('load', fitLayout);
addEventListener('resize', fitLayout);
if (document.fonts) document.fonts.addEventListener('loadingdone', fitLayout);
// tab changes, filter changes and "Clear filters" appearing all change the page content
new MutationObserver(fitLayout).observe(document.getElementById('view'), { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden'] });
function enhance(root) {
  // filters get their own wrapper; on desktop it is invisible to the layout (display:contents)
  root.querySelectorAll('.fbar:not([data-row])').forEach(bar => {
    bar.dataset.row = 1;
    const row = document.createElement('div'); row.className = 'frow';
    row.append(...[...bar.children].filter(x => !x.matches('.fl, .clear, .actions, .mra')));
    bar.querySelector('.fl').after(row);
  });
  root.querySelectorAll('input[type="date"]:not([data-x])').forEach(datepicker);
  root.querySelectorAll('.drange:not([data-x])').forEach(rangepicker);
  root.querySelectorAll('select:not([data-x])').forEach(sel => {
    sel.dataset.x = 1; sel.hidden = true;
    const box = document.createElement('div'); box.className = ('sel ' + sel.className).trim();
    box.innerHTML = `<button type="button" class="selbtn" aria-haspopup="listbox"><span></span>${icon(PATH.chev)}</button><div class="selpop" role="listbox" hidden></div>`;
    sel.after(box);
    const btn = box.firstChild, pop = btn.nextElementSibling, lab = btn.firstChild;
    let at = 0;
    const paint = () => { const o = sel.selectedOptions[0]; lab.textContent = o ? o.textContent : ''; lab.classList.toggle('ph', !sel.value && sel.id !== 'repeat'); btn.disabled = sel.disabled; };
    const mark = () => { pop.querySelectorAll('.opt').forEach((o, i) => o.classList.toggle('on', i === at)); const on = pop.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' }); };
    const open = () => {
      closePops(pop);
      pop.innerHTML = [...sel.options].map((o, i) => `<div class="opt" role="option" data-i="${i}" aria-selected="${o.selected}">${esc(o.textContent)}</div>`).join('');
      at = Math.max(0, sel.selectedIndex); pop.hidden = false; box.classList.add('open');
      const r = btn.getBoundingClientRect(); pop.classList.toggle('up', r.bottom + 250 > innerHeight && r.top > 250);
      pop.style.left = ''; pop.style.right = ''; // a wide list opens leftwards when it would run past the edge
      const dlg = box.closest('dialog'), edge = (dlg ? dlg.getBoundingClientRect().right : innerWidth) - 12;
      if (pop.getBoundingClientRect().right > edge) { pop.style.left = 'auto'; pop.style.right = '0'; }
      if (box.closest('.frow') && phone()) {
        pop.popover = 'manual'; if (pop.showPopover && !pop.matches(':popover-open')) pop.showPopover();
        floatPop(btn, pop);
      } else pop.removeAttribute('popover');
      mark();
    };
    const shut = () => { pop.hidden = true; box.classList.remove('open'); };
    const pick = i => { sel.selectedIndex = i; paint(); shut(); sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); };
    paint();
    sel.addEventListener('change', paint);
    btn.onclick = e => { e.stopPropagation(); pop.hidden ? open() : shut(); };
    pop.onclick = e => { e.stopPropagation(); const o = e.target.closest('.opt'); if (o) pick(Number(o.dataset.i)); };
    btn.onkeyup = e => { if (e.key === ' ') e.preventDefault(); };
    btn.onkeydown = e => {
      if (pop.hidden) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); } return; }
      const n = sel.options.length;
      if (e.key === 'ArrowDown') { e.preventDefault(); at = Math.min(n - 1, at + 1); mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); at = Math.max(0, at - 1); mark(); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(at); if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) nextField(btn); }
      else if (e.key === 'Escape' || e.key === 'Tab') shut();
    };
  });
}
