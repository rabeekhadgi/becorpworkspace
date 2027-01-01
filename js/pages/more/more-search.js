let MQ = '';
function moreResults() {
  const words = MQ.toLowerCase().split(/\s+/).filter(Boolean), ok = (...f) => { const h = f.join(' ').toLowerCase(); return words.every(w => h.includes(w)); };
  const tile = (icon_, n, sub, attr) => `<button type="button" class="mtile" ${attr}><span class="mti">${icon(icon_)}</span><span class="mtx"><b>${esc(n)}</b><small>${esc(sub)}</small></span></button>`;
  const ic = k => (MORE_G.flatMap(g => g[1]).find(t => t[3] === k) || [])[2] || '';
  const sec = (title, items) => items.length ? `<h3 class="mgrp">${title}</h3><div class="mgrid">${items.slice(0, 6).join('')}</div>` : '';
  const pages = MORE_G.flatMap(g => g[1]).filter(t => ok(t[0], t[1], MORE_WORDS[t[3]] || '')).map(t => tile(t[2], t[0], t[1], `data-go="${t[3]}"`));
  const pol = ((P.list) || []).filter(p => p.status !== 'Draft' || P.admin).filter(p => ok(p.title, p.category, p.summary || '')).map(p => tile(ic('policies'), p.title, p.category || 'Policy', `data-mr="policy|${esc(p.title)}"`));
  const cli = (typeof cdAll === 'function' ? cdAll() : []).filter(c => ok(c.displayName, c.legalName || '')).map(c => tile(ic('clients'), c.displayName, c.status === 'Past' ? 'Past client' : 'Client', `data-mr="client|${esc(c.id)}"`));
  const hol = hAll().filter(h => ok(h.name, h.group || '', h.ad_date)).map(h => tile(ic('holidays'), h.name, shortDay(h.ad_date), 'data-mr="holiday|"'));
  const keys = KEYS.flatMap(([g, , rows]) => rows.filter(([d, k]) => ok(d, k, g, 'keyboard shortcut')).map(([d, k]) => tile(ic('shortcuts'), d, `${g} · ${k}`, 'data-mr="keys|"')));
  const found = sec('Pages', pages) + sec('Policies', pol) + sec('Clients', cli) + sec('Holidays', hol) + sec('Shortcuts', keys);
  return found ? markHtml(found, words) : `<p class="empty">Nothing in More matches “${esc(MQ)}”.</p>`;
}
const moreBody = () => MQ ? moreResults() : moreTiles();
document.addEventListener('input', e => { if (e.target.id !== 'mq') return; e.target.parentElement.classList.toggle('has', !!e.target.value); MQ = e.target.value.trim(); if (page === 'more' && $('morebody')) $('morebody').innerHTML = moreBody(); });
// Cross button, the same as on the other search bars
$('mq').insertAdjacentHTML('afterend', `<button type="button" class="gclr" aria-label="Clear search" title="Clear">${$('gclr').innerHTML}</button>`);
$('mq').nextElementSibling.addEventListener('click', () => { const q = $('mq'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); q.focus(); });
document.addEventListener('focusin', e => { if (e.target.id === 'mq' && S && !P.list) loadPolicies().then(() => { if (page === 'more' && MQ && $('morebody')) $('morebody').innerHTML = moreBody(); }); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mr]'); if (!b || !S) return;
  const [type, v] = b.dataset.mr.split('|');
  page = type === 'client' ? 'clients' : type === 'policy' ? 'policies' : type === 'holiday' ? 'holidays' : 'shortcuts';
  if (type === 'policy') { P.q = v; loadPolicies(); }
  render(); if (type === 'client') cdShow(v);
});
