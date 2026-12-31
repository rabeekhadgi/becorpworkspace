// back and forward buttons
addEventListener('popstate', e => {
  oldLink(); page = pageFromHash(); N.tab = route() === 'requests' ? 'requests' : 'activity'; $('pmenu').hidden = true;
  if (S && token) { $('dlg').close(); $('lb').close(); $('hdlg').close(); $('ask').close(); uaMoved = !!e.hasUAVisualTransition; render(); uaMoved = false; }
});
addEventListener('keydown', e => { if (e.key === 'Escape') $('pmenu').hidden = true; });

