// Enter continues a bullet or numbered list in the policy text; Enter on an empty item ends it
document.addEventListener('keydown', e => {
  const ta = e.target;
  if (ta.id !== 'pf-body' || ta.tagName !== 'TEXTAREA' || e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
  const at = ta.selectionStart, from = ta.value.lastIndexOf('\n', at - 1) + 1, m = ta.value.slice(from, at).match(/^(•|-|(\d+)\.)\s+(.*)$/);
  if (!m) return;
  e.preventDefault();
  if (!m[3]) ta.setRangeText('', from, at, 'end');
  else ta.setRangeText('\n' + (m[2] ? (+m[2] + 1) + '.' : m[1]) + ' ', at, ta.selectionEnd, 'end');
  ta.dispatchEvent(new Event('input', { bubbles: true }));
});

