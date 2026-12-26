// back and forward buttons
addEventListener('popstate', () => {
  oldLink(); page = pageFromHash(); N.tab = route() === 'requests' ? 'requests' : 'activity'; $('pmenu').hidden = true;
  if (S && token) { $('dlg').close(); $('lb').close(); $('hdlg').close(); $('ask').close(); render(); }
});
addEventListener('keydown', e => { if (e.key === 'Escape') $('pmenu').hidden = true; });

