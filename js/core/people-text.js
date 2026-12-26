const userTaken = (u, email) => !!u && S.members.some(m => m.email !== email && m.username === u);
// Small live note under a username box: shown only while the name is taken or invalid
function userHint(t) {
  const box = t.parentNode, u = t.value.trim().toLowerCase(), own = t.id === 'myuser' ? S.me.email : $('nemail').value.trim().toLowerCase();
  let msg = '', kind = '';
  if (u) {
    if (!/^[a-z0-9_-]+(\.[a-z0-9_-]+)*$/.test(u) || u.length < 2 || u.length > 24) { msg = 'Use 2–24 letters, numbers, . - or _'; kind = 'bad'; }
    else if (userTaken(u, own)) { msg = 'Already taken'; kind = 'bad'; }
    else if (t.id === 'nuser' || u !== S.me.username) { msg = 'Available'; kind = 'ok'; }
  }
  t.setAttribute('aria-invalid', kind === 'bad');
  let h = box.querySelector('.uhint');
  if (!msg) return h && h.remove();
  if (!h) { h = document.createElement('small'); h.setAttribute('role', 'status'); box.append(h); }
  h.className = 'uhint ' + kind; h.textContent = msg;
}
// Sentence case while typing in the description. A capital you undo stays undone.
function caretText(el) {
  const s = getSelection(), r = document.createRange();
  r.selectNodeContents(el); r.setEnd(s.anchorNode, s.anchorOffset);
  return r.toString();
}
function sentence(el, len) {
  const s = getSelection(), node = s.anchorNode, end = s.anchorOffset;
  if (!node || node.nodeType !== 3 || !el.contains(node)) return;
  const before = caretText(el).slice(0, -end || undefined);
  let line = node; while (line.parentNode !== el) line = line.parentNode;
  for (let i = Math.max(0, end - len); i < end; i++) {
    const ch = node.data[i], r = document.createRange();
    if (ch === ch.toUpperCase() || /^(https?:|www\.)/i.test(node.data.slice(i))) continue;
    r.setStart(line, 0); r.setEnd(node, i);
    let prev = before + node.data.slice(0, i);
    if (!r.toString().replace(/[\s☐☑\u200b]/g, '') && prev.trim()) prev = prev.trimEnd() + ' ';
    if (!/^[\s☐☑\u200b]*$|\.[\s☐☑\u200b]+$/.test(prev) || el.skip === prev.length) continue;
    node.replaceData(i, 1, ch.toUpperCase()); s.collapse(node, end);
  }
}
const inDesc = e => e.target.closest?.('#description');
document.addEventListener('beforeinput', e => {
  const el = inDesc(e); if (!el || !e.inputType.startsWith('delete')) return;
  el.wasCap = true;
}, true);
document.addEventListener('input', e => {
  const el = inDesc(e); if (!el) return;
  if (el.wasCap) { el.wasCap = false; el.skip = caretText(el).length; }
  else if (!e.isComposing && e.data) sentence(el, e.data.length);
}, true);
document.addEventListener('compositionend', e => { const el = inDesc(e); if (el && e.data) sentence(el, e.data.length); }, true);
document.addEventListener('input', e => { if (S && (e.target.id === 'myuser' || e.target.id === 'nuser')) userHint(e.target); });
document.addEventListener('input', e => {
  if (!S || e.target.id !== 'nemail') return;
  const t = e.target, taken = S.members.some(m => m.email === t.value.trim().toLowerCase());
  t.setAttribute('aria-invalid', taken);
  let h = t.parentNode.querySelector('.uhint');
  if (!taken) return h && h.remove();
  if (!h) { h = document.createElement('small'); h.className = 'uhint bad'; h.setAttribute('role', 'status'); t.parentNode.append(h); }
  h.textContent = 'Already a member';
});
const avatar = (email, attrs = '') => `<span class="av ${avClass(member(email).avatar)}"${attrs} title="${esc(name(email) || 'No one')}">${esc(initials(email))}</span>`;
const day = d => new Date(d + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const fmtAt = at => at ? `${day(at.slice(0, 10))}, ${at.slice(11)}` : '';
const bars = p => { // always three bars, the unused ones faint, so every priority has the same icon width
  const on = ['M5 19v-4', 'M5 19v-4M12 19v-8', 'M5 19v-4M12 19v-8M19 19V7', 'M5 19v-4M12 19v-9M19 19V4'][Math.max(0, S.priorities.indexOf(p))];
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="off" d="M5 19v-4M12 19v-8M19 19V7"/><path d="${on}"/></svg>`;
};
const handles = text => (String(text).toLowerCase().match(/@[a-z0-9_-]+(?:\.[a-z0-9_-]+)*/g) || []).map(s => s.slice(1));
const tagsOf = c => c.deleted ? (c.tags || []) : handles(c.text); // a deleted comment keeps who it tagged
const mentionHtml = text => esc(text).replace(/@([\w-]+(?:\.[\w-]+)*)/g, (m, u) => S.members.some(x => x.username === u.toLowerCase()) ? `<span class="men">@${u}</span>` : m);

