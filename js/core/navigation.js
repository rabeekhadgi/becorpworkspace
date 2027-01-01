// back and forward buttons
addEventListener('popstate', e => {
  oldLink(); page = pageFromHash(); N.tab = route() === 'requests' ? 'requests' : 'activity'; $('pmenu').hidden = true;
  if (S && token) { $('dlg').close(); $('lb').close(); $('hdlg').close(); $('ask').close(); uaMoved = !!e.hasUAVisualTransition; render(); uaMoved = false; }
});
addEventListener('keydown', e => { if (e.key === 'Escape') $('pmenu').hidden = true; });

// A panel closed by tap, click or the phone's back gesture leaves nothing highlighted. After Esc, Tab or Enter the outline stays.
let byKey = false;
addEventListener('keydown', e => { if (['Escape', 'Tab', 'Enter', ' '].includes(e.key)) byKey = true; }, true);
addEventListener('pointerdown', () => { byKey = false; }, true);
document.addEventListener('close', () => {
  const el = document.activeElement;
  if (byKey || !el?.matches('[data-cd-open], [data-lv-open], .ft[data-view]')) return;
  const box = el.closest('dialog[open]'); // a file tile sits inside the task panel, so focus stays in that panel
  if (!box) return el.blur();
  box.tabIndex = -1; box.style.outline = 'none'; box.focus({ preventScroll: true });
}, true);
