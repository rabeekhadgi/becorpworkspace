// Custom versions of the browser's own popups: tooltips, input suggestions and autofill.
(() => {
  // ---------- tooltips ----------
  const tip = document.createElement('div');
  tip.className = 'tip'; tip.setAttribute('role', 'tooltip'); tip.popover = 'manual';
  document.body.append(tip);
  let over = null, held = [], timer = 0, watch = 0;
  function hide() {
    clearTimeout(timer); clearInterval(watch);
    if (tip.matches(':popover-open')) tip.hidePopover();
    held.forEach(([el, text]) => { if (!el.hasAttribute('title')) el.setAttribute('title', text); });
    held = []; over = null;
  }
  function show() {
    if (!over.isConnected) return hide();
    tip.textContent = held[0][1];
    tip.showPopover(); // the top layer, so it also shows above dialogs
    const r = over.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, document.documentElement.clientWidth - w - 8)) + 'px';
    tip.style.top = (r.bottom + h + 14 > innerHeight ? r.top - h - 6 : r.bottom + 8) + 'px';
    watch = setInterval(() => { if (!over.isConnected) hide(); }, 200); // the page was redrawn
  }
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse' || (over && over.contains(e.target) && !e.target.closest('[title]'))) return;
    hide();
    let el = e.target.closest?.('[title]');
    if (!el) return;
    over = el;
    // take the titles away while hovering, so the browser's own tooltip stays hidden
    for (; el; el = el.parentElement?.closest('[title]')) { held.push([el, el.getAttribute('title')]); el.removeAttribute('title'); }
    if (held[0][1]) timer = setTimeout(show, 450);
  });
  document.addEventListener('pointerout', e => { if (over && !over.contains(e.relatedTarget)) hide(); });
  ['pointerdown', 'keydown', 'scroll'].forEach(ev => addEventListener(ev, hide, true));
  addEventListener('blur', hide);

  // ---------- type-or-pick list, in place of <datalist> ----------
  function combo(input) {
    const source = input.list, values = [...source.options].map(o => o.value);
    input.removeAttribute('list'); source.remove();
    const pop = document.createElement('div');
    pop.className = 'selpop combo'; pop.popover = 'manual'; pop.hidden = true; pop.setAttribute('role', 'listbox');
    input.after(pop);
    let shown = [], at = -1;
    const shut = () => { pop.hidden = true; };
    const paint = all => {
      const q = input.value.trim().toLowerCase();
      shown = values.filter(v => all || v.toLowerCase().includes(q));
      if (!shown.length) return shut();
      pop.innerHTML = shown.map((v, i) => `<div class="opt${i === at ? ' on' : ''}" role="option" aria-selected="${v === input.value}" data-i="${i}">${esc(v)}</div>`).join('');
      closePops(pop); pop.hidden = false;
      if (!pop.matches(':popover-open')) pop.showPopover();
      floatPop(input, pop);
      pop.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
    };
    const open = () => { at = -1; paint(!input.value || values.includes(input.value)); };
    const pick = i => { input.value = shown[i]; shut(); input.dispatchEvent(new Event('change', { bubbles: true })); };
    input.addEventListener('focus', open);
    input.addEventListener('click', e => { e.stopPropagation(); open(); });
    input.addEventListener('input', () => { at = -1; paint(); });
    input.addEventListener('blur', shut);
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (pop.hidden) return open();
        at = e.key === 'ArrowDown' ? (at + 1) % shown.length : (at <= 0 ? shown.length : at) - 1;
        paint(values.includes(input.value));
      } else if (e.key === 'Enter' && !pop.hidden && at >= 0) { e.preventDefault(); pick(at); if (!e.ctrlKey && !e.metaKey) nextField(input); }
      else if (e.key === 'Escape' && !pop.hidden) { e.preventDefault(); e.stopPropagation(); shut(); }
      else if (e.key === 'Tab') shut();
    });
    pop.addEventListener('mousedown', e => e.preventDefault()); // keeps the cursor in the box
    pop.addEventListener('click', e => { e.stopPropagation(); const o = e.target.closest('.opt'); if (o) pick(Number(o.dataset.i)); });
  }

  // fields are drawn at any time: prepare each one as it appears
  const prepare = () => {
    document.querySelectorAll('input[list]').forEach(combo);
    document.querySelectorAll('input:not([autocomplete])').forEach(i => i.setAttribute('autocomplete', 'off')); // no browser autofill list
  };
  new MutationObserver(prepare).observe(document.body, { childList: true, subtree: true });
  prepare();
})();
