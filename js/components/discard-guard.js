// Asks before a form with unsaved changes is closed by the X, the Esc key or a click outside.
// Saving and deleting close the form directly, so they are never asked.
const CLOSERS = '#close, [data-hx], [data-cd-x], [data-lv-x]';

// "changed" says whether closing now would lose something. It lives on the form body, so it goes when the form does.
function guardWhen(box, changed) {
  box.querySelector('.db').changed = changed;
  if (box.guarded) return;
  box.guarded = true;
  const dirty = () => { const body = box.querySelector('.db'); return !!(body && body.changed && body.changed()); };
  const confirmClose = e => {
    e.preventDefault(); e.stopImmediatePropagation();
    ask('Discard changes?', 'What you changed here will be lost.', 'Discard', null, 'Keep editing').then(ok => { if (ok) box.close(); });
  };
  let outside = false;
  box.addEventListener('pointerdown', e => { outside = e.target === box; }, true);
  box.addEventListener('click', e => { if ((e.target.closest(CLOSERS) || (outside && e.target === box)) && dirty()) confirmClose(e); }, true);
  box.addEventListener('keydown', e => { // open lists and date pickers use Esc first
    if (e.key === 'Escape' && !e.defaultPrevented && !box.querySelector('.selpop:not([hidden]), .datepop:not([hidden])') && dirty()) confirmClose(e);
  });
}

// Remembers the form as it opened and compares it with the form as it is now
function guardForm(box, extra = () => '') {
  const blankRow = el => { const row = el.closest('.cdctr, .cdr'); return row && ![...row.querySelectorAll('input')].some(i => i.value.trim()); };
  const read = () => JSON.stringify([[...box.querySelectorAll('.db input:not([type=file]), .db textarea, .db select, .db .editor')]
    .filter(el => !el.closest('.selpop, .datepop') && !blankRow(el))
    .map(el => el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value), extra()]);
  const was = read();
  guardWhen(box, () => read() !== was);
}
