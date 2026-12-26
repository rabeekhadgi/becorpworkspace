// Type @ in a comment to pick a teammate
function mention(area, pop) {
  let items = [], at = 0, from = 0;
  const hide = () => { pop.hidden = true; };
  const show = () => {
    const pos = area.selectionStart, m = area.value.slice(0, pos).match(/(^|\s)@([\w.-]*)$/);
    if (!m) return hide();
    const q = m[2].toLowerCase(); from = pos - m[2].length - 1;
    const rank = x => x.username.startsWith(q) ? 0 : x.name.toLowerCase().split(/\s+/).some(w => w.startsWith(q)) ? 1 : 2;
    items = S.members.filter(x => x.email !== S.me.email && (x.name + ' ' + x.username).toLowerCase().includes(q)).sort((a, b) => rank(a) - rank(b));
    if (!items.length) return hide();
    at = Math.min(at, items.length - 1);
    pop.innerHTML = items.map((x, i) => `<div class="opt${i === at ? ' on' : ''}" data-i="${i}">${avatar(x.email)}<span class="mu"><b>${esc(x.name)}</b><small>@${esc(x.username)}</small></span></div>`).join('');
    closePops(pop); pop.hidden = false;
  };
  const pick = i => { const x = items[i]; area.setRangeText('@' + x.username + ' ', from, area.selectionStart, 'end'); hide(); area.focus(); };
  area.addEventListener('input', () => { at = 0; show(); });
  area.addEventListener('click', show);
  area.addEventListener('blur', hide);
  area.addEventListener('keydown', e => {
    if (pop.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; show(); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pick(at); }
    else if (e.key === 'Escape') { e.preventDefault(); hide(); }
  });
  pop.addEventListener('mousedown', e => { e.preventDefault(); const o = e.target.closest('.opt'); if (o) pick(Number(o.dataset.i)); });
}

