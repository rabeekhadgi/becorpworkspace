document.addEventListener("DOMContentLoaded", boot);
start();
['input','focusin'].forEach(ev => document.addEventListener(ev, e => {
  const t = e.target;
  if (t.id !== 'myuser' && t.id !== 'nuser') return;
  t.setAttribute('autocapitalize', 'none');
  const v = t.value.toLowerCase(), at = t.selectionStart;
  if (v !== t.value) { t.value = v; t.setSelectionRange(at, at); }
}, true));
