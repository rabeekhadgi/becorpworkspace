// 16 built-in avatars with editable looks, drawn by avatars.js
document.head.insertAdjacentHTML('beforeend', '<style id="avcss">.avtop{display:flex;align-items:center;gap:20px}.avtop>div{flex:1;min-width:0}.avp .avhead{display:flex;align-items:center;gap:14px;min-height:32px;margin-bottom:10px}.avp .avhead h3{flex:1;margin:0}.avp .avtop>.av{width:92px;height:92px;margin-left:4px;font-size:28px;box-shadow:0 0 0 2px var(--card),0 0 0 4px var(--brand)}.avp .avhead button{display:inline-flex;align-items:center;gap:6px;height:32px;border-radius:var(--d);padding:0 14px 0 11px}.avp .avhead button svg{width:15px;height:15px}.avs{display:flex;flex-wrap:wrap;gap:6px}.avs button{position:relative;flex:none;display:grid;place-items:center;width:46px;height:46px;padding:0;border:2px solid transparent;border-radius:50%;background:none}.avs button:hover{border-color:var(--line)}.avs button.on{border-color:var(--brand);background:var(--tint)}.avs .av{width:38px;height:38px}.avedit{margin-top:14px;padding-top:14px;border-top:1px solid var(--line)}.avedit .seg{margin-bottom:12px}.avedit .seg button{padding:3px 12px 3px 9px}.avs button.taken .av{opacity:.3;filter:grayscale(1)}.avs button.taken b{position:absolute;right:-2px;bottom:-2px;padding:2px 4px;border-radius:99px;background:var(--ink);color:var(--bg);font-size:8px;line-height:1.2}.avrow{display:grid;grid-template-columns:90px 1fr;align-items:center;gap:8px}.avrow>span{font-size:13px;color:var(--mute)}.avrow+.avrow{margin-top:6px}.avs.sw button{width:32px;height:32px}.avs i{display:block;width:22px;height:22px;border-radius:50%;box-shadow:inset 0 0 0 1px #8886}@media(max-width:520px){.avtop{flex-direction:column;gap:14px}.avtop>div{flex:none;width:100%}.avrow{grid-template-columns:1fr;gap:2px}}</style>');
const avDone = new Set();
function avClass(key) { // each look is drawn once, when first shown
  try { if (!window.AvatarLib || !AvatarLib.parse(key)) return ''; } catch (e) { return ''; }
  if (!avDone.has(key)) {
    avDone.add(key);
    try { $('avcss').append(`.av.${key}{background:url("data:image/svg+xml,${encodeURIComponent(AvatarLib.draw(key))}") center/cover;color:transparent}`); } catch (e) { return ''; }
  }
  return key;
}
// People sharing a face need a different hairstyle AND different glasses (none counts too). Colours do not count.
// Positions in a look: 8 is the hairstyle, 9 is the glasses.
const takenBy = (key, i) => S.members.find(m => m.email !== S.me.email && m.avatar && m.avatar.slice(0, 4) === key.slice(0, 4) && m.avatar[i] === key[i]);
// Hairstyle numbers for a face, leaving out any that looks the same as its own hair
const hairs = key => { const own = AvatarLib.parse(key).b[1]; return AvatarLib.options(key, 'hair').map((v, n) => v === own ? -1 : n).filter(n => n >= 0); };
function freeLook(key) { // keeps what is free and swaps only what is taken
  const L = AvatarLib, v = L.parse(key).v;
  const h = [v[4], ...hairs(key)].find(n => !takenBy(L.set(key, 'hair', n), 8));
  const g = [v[5], ...L.OPT.glasses.keys()].find(n => !takenBy(L.set(key, 'glasses', n), 9));
  if (h !== undefined && g !== undefined) return L.set(L.set(key, 'hair', h), 'glasses', g);
}
function pickLook(key, fresh) {
  if (key && fresh) {
    const next = freeLook(key);
    if (!next) return toast('This avatar is full. Pick another one.');
    const changed = [next[8] !== key[8] && 'hairstyle', next[9] !== key[9] && 'glasses'].filter(Boolean);
    if (changed.length) toast((takenBy(key, 8) || takenBy(key, 9)).name + ' uses this avatar, so yours got different ' + (changed.length > 1 ? 'hair and glasses.' : changed[0] === 'glasses' ? 'glasses.' : 'hair.'));
    key = next;
  } else if (key) {
    const cur = member(S.me.email).avatar || '';
    const other = [8, 9].map(i => key[i] !== cur[i] && takenBy(key, i)).find(Boolean);
    if (other) return toast(other.name + ' already uses that. Pick another one.');
  }
  saveMember({ email: S.me.email, name: S.me.name, avatar: key });
}
const picker = () => { try { return pickerHtml(); } catch (e) { console.warn('Avatar picker failed:', e); return ''; } };
const AVED = { open: false, tab: 'hair' }; // the editor stays hidden until Customize
const pickerHtml = () => {
  if (!window.AvatarLib) return '';
  const L = AvatarLib, cur = member(S.me.email).avatar || '', mine = L.parse(cur);
  const btn = (key, on, title, inner, fresh, owner) => `<button type="button" data-av="${key}"${fresh ? ' data-fresh="1"' : ''} class="${on ? 'on' : ''}${owner ? ' taken' : ''}" aria-pressed="${on}" title="${owner ? 'Used by ' + esc(owner.name) : title}" aria-label="${title}${owner ? ', used by ' + esc(owner.name) : ''}">${inner}${owner ? `<b>${esc(initials(owner.email))}</b>` : ''}</button>`;
  const face = key => `<span class="av ${avClass(key)}"></span>`;
  const faces = btn('', !mine, 'Use initials', `<span class="av">${esc(initials(S.me.email))}</span>`)
    + L.defaults.map(d => { const n = Number(d.slice(1, 3)) - 1, on = !!mine && mine.n === n, k = on ? cur : d; return btn(k, on, 'Avatar ' + (n + 1), face(k), !on); }).join('');
  const group = (f, list, inner, sw) => `<div class="avs${sw ? ' sw' : ''}" role="group" aria-label="${L.NAMES[f]}">${list.map(([v, n]) => { const k = L.set(cur, f, n), on = mine.v[L.KEYS.indexOf(f)] === n; return btn(k, on, L.NAMES[f] + ' ' + (n + 1), inner(k, v), false, !sw && !on && takenBy(k, f === 'hair' ? 8 : 9)); }).join('')}</div>`;
  const all = f => L.options(cur, f).map((v, n) => [v, n]);
  const body = () => AVED.tab === 'colors'
    ? ['skin', 'color', 'shirt', 'bg'].map(f => `<div class="avrow"><span>${L.NAMES[f]}</span>${group(f, all(f), (k, v) => `<i style="background:#${v}"></i>`, true)}</div>`).join('')
    : group(AVED.tab, AVED.tab === 'hair' ? all('hair').filter(([, n]) => hairs(cur).includes(n)) : all('glasses'), face);
  const open = !!mine && AVED.open;
  const tabs = () => `<div class="seg" role="group" aria-label="Customize">${[['hair', 'Hair', 'M6 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM6 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8.5 8.5L20 19M8.5 15.5L20 5'], ['glasses', 'Glasses', 'M6.5 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM17.5 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM10 14q2-2 4 0M3 14l2-8M21 14l-2-8'], ['colors', 'Colours', 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z']].map(([k, l, d]) => `<button type="button" data-avtab="${k}" class="${AVED.tab === k ? 'on' : ''}" aria-pressed="${AVED.tab === k}">${icon(d)}${l}</button>`).join('')}</div>`;
  return `<section class="panel avp"><div class="avtop">${avatar(S.me.email)}<div><div class="avhead"><h3>Avatar</h3>${mine ? `<button type="button" data-avtoggle class="${open ? 'main' : ''}" aria-expanded="${open}">${open ? icon('M5 12l5 5L20 7') + 'Done' : icon('M5 19h4L19 9l-4-4L5 15zM13 7l4 4') + 'Customize'}</button>` : ''}</div><div class="avs" role="group" aria-label="Avatars">${faces}</div></div></div>${open ? `<div class="avedit">${tabs()}${body()}</div>` : ''}</section>`;
};
