// ---------- Holidays ----------
const H_MONTHS = ['Baisakh', 'Jestha', 'Ashadh', 'Shrawan', 'Bhadra', 'Ashwin', 'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra'];
const hAll = () => (S.holidays || []).slice().sort((a, b) => a.ad_date.localeCompare(b.ad_date) || a.name.localeCompare(b.name));
const hDate = d => new Date(d + 'T00:00Z');
const dayName = d => hDate(d).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
const fullDate = d => hDate(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const adLong = d => hDate(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const bsLong = h => `${dayName(h.ad_date)}, ${h.bs_month} ${h.bs_date}, ${h.bs_year}`;
const daysTo = d => Math.round((hDate(d) - hDate(today())) / 864e5);
const inDays = n => n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n > 0 ? `In ${n} days` : `${-n} days ago`;
const hid = () => 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const hTags = h => (h.group ? `<span class="htag">${esc(h.group)}</span>` : '') + (h.applies_to === 'Celebrants' ? '<span class="htag">Celebrants only</span>' : '') + '';
// One icon for every holiday: a sunset over the sea
const HOL_ICON = 'M12 4v3M7.05 10.05L5.3 8.3M16.95 10.05L18.7 8.3M7 15a5 5 0 0 1 10 0M3 15h18M5.25 19c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0';
const WARN = 'M12 4l9 16H3zM12 10v4M12 17h.01';
const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
let HB = { text: '', replace: false }; // what is pasted in the "From a list" form
// One holiday row. Used by the Holidays page and by the list preview.
const hRow = (h, o = {}) => {
  const cls = o.cls !== undefined ? o.cls : h.ad_date < o.t0 ? 'past' : h.ad_date === o.t0 ? 'now' : '';
  return `<div class="hrow ${cls}"><div class="hd"><b>${esc(h.bs_date)}</b><small>${esc(h.bs_month)}</small></div><div class="hm"><div class="hline"><b>${esc(h.name)}</b>${hTags(h)}${o.badge || ''}</div><small>${esc(adLong(h.ad_date))}</small>${(o.notes || []).map(n => `<span class="hnote">${icon(WARN)}${esc(n)}</span>`).join('')}</div>${o.actions || ''}</div>`;
};
// Groups items (each { h }) by Nepali month, in the order given
const hGroups = (items, fn) => {
  const months = [];
  items.forEach(i => { const k = i.h.bs_month + ' ' + i.h.bs_year; let m = months[months.length - 1]; if (!m || m.k !== k) months.push(m = { k, items: [] }); m.items.push(i); });
  return months.map(m => `<section class="hmon"><h3 class="mgrp">${esc(m.k)}</h3><div class="hlist">${m.items.map(fn).join('')}</div></section>`).join('');
};
// What looks wrong about adding h next to the holidays in "others". Returns plain sentences.
function clashes(h, others) {
  const notes = [], n = norm(h.name);
  others.forEach(x => {
    const sameName = norm(x.name) === n, sameDay = x.ad_date === h.ad_date;
    if (sameName && sameDay) notes.push(`“${x.name}” on ${fullDate(x.ad_date)} is already in the list.`);
    else if (sameName) notes.push(`“${x.name}” is already in the list on ${fullDate(x.ad_date)}.`);
    else if (sameDay) notes.push(`${fullDate(h.ad_date)} already has “${x.name}”.`);
    else if (x.bs_year === h.bs_year && x.bs_month === h.bs_month && x.bs_date === h.bs_date) notes.push(`Nepali date ${h.bs_month} ${h.bs_date}, ${h.bs_year} belongs to “${x.name}”, but its English date is ${fullDate(x.ad_date)}.`);
  });
  return notes;
}
// Works out what saving a pasted list would do. Same name and English date = the same holiday.
function planHolidays(rows, replace) {
  const base = replace ? [] : (S.holidays || []), taken = [], skipped = [];
  rows.forEach(h => {
    if (taken.some(x => norm(x.name) === norm(h.name) && x.ad_date === h.ad_date)) skipped.push({ h, notes: ['Repeated in your list, so it is skipped.'] });
    else taken.push(Object.assign({}, h));
  });
  const out = taken.map(h => {
    const old = base.find(x => norm(x.name) === norm(h.name) && x.ad_date === h.ad_date);
    if (old) h.id = old.id; // updating keeps the same holiday
    return { h, old, kind: old ? 'same' : 'new', notes: clashes(h, base.filter(x => x !== old).concat(taken.filter(x => x !== h))) };
  });
  return { out, skipped, kept: base.filter(x => !out.some(o => o.old === x)), rows: taken };
}
const hChips = p => [
  [p.out.filter(o => o.kind === 'new').length, 'new', n => n + ' new'],
  [p.out.filter(o => o.kind === 'same').length, 'same', n => n + ' already added'],
  [p.out.filter(o => o.notes.length).length, 'warn', n => plural(n, 'warning')],
  [p.skipped.length, 'skip', n => n + ' skipped']
].filter(c => c[0]).map(c => `<span class="htag ${c[1]}">${c[2](c[0])}</span>`).join('');
function holidaysPage() {
  const admin = isAdmin(S.me), list = hAll(), t0 = today(), next = list.find(h => h.ad_date >= t0), est = 0;
  const head = `<div class="head"><div><h2 class="title">Holidays</h2></div>${admin ? `<div class="actions"><button type="button" class="main" data-hadd>${icon(PATH.plus)}Add Holiday</button></div>` : ''}</div>`;
  const card = next
    ? `<div class="hnext"><span class="hico">${icon(HOL_ICON)}</span><div class="hbody"><small>Next holiday</small><b>${esc(next.name)}</b><div class="when"><span>${esc(bsLong(next))} BS<b style="margin:0 2px;font-size:1.5em;line-height:0;font-weight:400">•</b>${inDays(daysTo(next.ad_date))}</span></div></div></div>`
    : list.length ? '<div class="hnext"><span class="hico">' + icon(HOL_ICON) + '</span><div class="hbody"><small>Next holiday</small><b>No more holidays this year</b></div></div>' : '';
  const confirm = admin && est ? `<div class="confirm hconf"><p>${est} holiday${est > 1 ? 's are' : ' is'} still marked Estimated.</p><button type="button" class="main" data-hconfirm>${icon('M5 12l4 4 10-10')}Confirm all</button></div>` : '';
  const actions = h => admin ? `<button type="button" class="icon" data-hedit="${esc(h.id)}" title="Edit" aria-label="Edit ${esc(h.name)}">${icon('M5 19h4L19 9l-4-4L5 15zM13 7l4 4')}</button><button type="button" class="icon" data-hdel="${esc(h.id)}" title="Delete" aria-label="Delete ${esc(h.name)}">${icon('M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13')}</button>` : '';
  return head + card + confirm
    + (list.length ? hGroups(list.map(h => ({ h })), i => hRow(i.h, { t0, actions: actions(i.h) }))
      : `<p class="empty">No holidays added yet.${admin ? ' Use “Add holiday” to add the whole year from a list.' : ''}</p>`);
}
// One holiday, checked and tidied. Returns { h } or { error }
function tidyHoliday(raw) {
  const h = { id: raw.id || hid(), name: String(raw.name || '').trim(), ad_date: String(raw.ad_date || '').trim(), bs_year: String(raw.bs_year || '').trim(), bs_month: String(raw.bs_month || '').trim(), bs_date: String(raw.bs_date || '').trim(), group: String(raw.group || '').trim(), applies_to: String(raw.applies_to || '').trim() || 'Everyone', status: String(raw.status || '').trim() || 'Confirmed' };
  const month = H_MONTHS.find(m => m.toLowerCase() === h.bs_month.toLowerCase()), n = Number(h.bs_date), d = hDate(h.ad_date);
  if (!h.name) return { error: 'Name is required.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(h.ad_date) || isNaN(d) || d.toISOString().slice(0, 10) !== h.ad_date) return { error: 'English date must look like 2026-11-11.' };
  if (!month) return { error: 'Nepali month is not recognised.' };
  if (!/^\d{4}$/.test(h.bs_year)) return { error: 'Nepali year must be 4 digits.' };
  if (!(n >= 1 && n <= 32) || n % 1) return { error: 'Nepali day must be from 1 to 32.' };
  if (!['Everyone', 'Celebrants'].includes(h.applies_to)) return { error: 'Applies to must be Everyone or Celebrants.' };
  h.bs_month = month; h.bs_date = String(n); h.day = dayName(h.ad_date);
  return { h };
}
// Turns rows copied from the Sheet (tab-separated) into holidays. The id column is optional.
function parseHolidays(text) {
  const rows = [], errors = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const c = line.split('\t').map(x => x.trim());
    if (/^(id|bs_year)$/i.test(c[0])) return; // the header row
    const o = /^\d{4}$/.test(c[0]) && isNaN(c[1]) ? 0 : 1; // 1 when the id column came along
    const r = tidyHoliday({ id: hid(), bs_year: c[o], bs_month: c[o + 1], bs_date: c[o + 2], ad_date: c[o + 3], name: c[o + 5], group: c[o + 6], applies_to: c[o + 7] });
    r.error ? errors.push(`Line ${i + 1}${c[o + 5] ? ' (' + c[o + 5] + ')' : ''}: ${r.error}`) : rows.push(r.h);
  });
  return { rows, errors };
}
const hClose = `<button class="icon" data-hx aria-label="Close" title="Close">${icon(PATH.x)}</button>`;
function holidayForm(h) {
  const fld = (text, id, control) => `<div class="fld"><label for="${id}">${text}</label>${control}</div>`;
  return `<input type="hidden" id="hf-id" value="${esc(h.id)}">
  ${fld('Name', 'hf-name', `<input id="hf-name" placeholder="e.g. Nepali New Year" value="${esc(h.name)}" autocomplete="off">`)}
  ${fld('English date', 'hf-ad', `<input type="date" data-hol id="hf-ad" value="${esc(h.ad_date)}"><small class="small" id="hf-day">${h.ad_date ? dayName(h.ad_date) : ''}</small>`)}
  <div class="hrow2">${fld('Nepali month', 'hf-month', `<select id="hf-month"><option value="">Select month</option>${options(H_MONTHS, h.bs_month)}</select>`)}${fld('Nepali day', 'hf-bsd', `<input id="hf-bsd" placeholder="e.g. 15" type="number" min="1" max="32" value="${esc(h.bs_date)}">`)}${fld('Nepali year', 'hf-year', `<input id="hf-year" type="number" min="2000" max="2200" value="${esc(h.bs_year)}">`)}</div>
  ${fld('Group', 'hf-group', `<select id="hf-group">${options(['', 'Dashain', 'Tihar'], h.group, x => x || 'None')}</select>`)}
  ${fld('Applies to', 'hf-for', `<select id="hf-for">${options(['Everyone', 'Celebrants'], h.applies_to, x => x === 'Celebrants' ? 'Celebrants only' : 'Everyone')}</select>`)}`;
}
const bulkForm = () => `<p class="small">In your Sheet, select the rows of the Holidays tab (columns A to I), copy them, and paste here. The header row is optional.</p>
  <div class="fld"><textarea id="hb-text" rows="9" spellcheck="false" aria-label="Pasted holidays">${esc(HB.text)}</textarea></div>
  <label class="hchk"><input type="checkbox" id="hb-replace" ${HB.replace ? 'checked' : ''}> Replace all current holidays</label><div id="hb-pre" class="hpre"></div>`;
// Edit one existing holiday
function openHoliday(h) {
  $('hdlg').innerHTML = `<div class="dh"><h2>Edit holiday</h2>${hClose}</div><div class="db hform">${holidayForm(h)}</div><div class="df"><button type="button" class="main" data-hsave>Save</button></div>`;
  enhance($('hdlg')); if (!$('hdlg').open) $('hdlg').showModal();
}
// Add: one holiday, or a whole list pasted from the Sheet
function openAdd(mode = 'one') {
  const one = mode === 'one', last = hAll().slice(-1)[0] || {};
  const h = { id: hid(), name: '', ad_date: '', bs_year: last.bs_year || '', bs_month: '', bs_date: '', group: '', applies_to: 'Everyone' };
  const seg = `<div class="seg hseg" role="group" aria-label="How to add">${[['one', 'One holiday', PATH.plus], ['list', 'From a list', 'M9 3.5h6a1 1 0 0 1 1 1V6H8V4.5a1 1 0 0 1 1-1zM8 5H6.5A1.5 1.5 0 0 0 5 6.5v13A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-13A1.5 1.5 0 0 0 17.5 5H16M9 11h6M9 14.5h6M9 18h3.5']].map(([k, l, d]) => `<button type="button" data-hmode="${k}" class="${mode === k ? 'on' : ''}" aria-pressed="${mode === k}">${icon(d)}${l}</button>`).join('')}</div>`;
  $('hdlg').innerHTML = `<div class="dh"><h2>Add holiday</h2>${hClose}</div><div class="db hform">${seg}${one ? holidayForm(h) : bulkForm()}</div>
  <div class="df">${one ? '<button type="button" class="main" data-hsave>Save</button>' : `<button type="button" class="main" data-hprev disabled>Preview</button>`}</div>`;
  enhance($('hdlg')); if (!$('hdlg').open) $('hdlg').showModal();
  if (!one) previewBulk();
  ($('hf-name') || $('hb-text')).focus();
}
// Step 2 of "From a list": the whole list as it will look once saved
function openPreview() {
  const { rows, errors } = parseHolidays(HB.text); if (!rows.length || errors.length) return;
  const plan = planHolidays(rows, HB.replace), have = (S.holidays || []).length, t0 = today();
  const badge = o => (o.kind === 'new' ? '<span class="htag new">New</span>' : '<span class="htag same">Already added</span>') + (o.notes.length ? '<span class="htag warn">Warning</span>' : '');
  const items = plan.kept.map(h => ({ h, kind: 'kept', notes: [] })).concat(plan.out).sort((a, b) => a.h.ad_date.localeCompare(b.h.ad_date) || a.h.name.localeCompare(b.h.name));
  const list = hGroups(items, o => o.kind === 'kept' ? hRow(o.h, { t0 }) : hRow(o.h, { cls: '', badge: badge(o), notes: o.notes }));
  const skipped = plan.skipped.length ? `<section class="hmon"><h3 class="mgrp">Skipped</h3><div class="hlist">${plan.skipped.map(s => hRow(s.h, { cls: 'past', badge: '<span class="htag skip">Skipped</span>', notes: s.notes })).join('')}</div></section>` : '';
  $('hdlg').innerHTML = `<div class="dh"><h2>Preview</h2>${hClose}</div><div class="db hform"><div class="hsum">${hChips(plan)}</div>`
    + (HB.replace && have ? `<div class="hbox">All ${plural(have, 'current holiday')} will be removed and replaced by the list below.</div>` : '')
    + list + skipped
    + `</div><div class="df"><button type="button" data-hback>Back</button><button type="button" class="main" data-hbsave>Save</button></div>`;
  $('hdlg').querySelector('.db').scrollTop = 0;
}
// Under the pasted text: what was found, or every line that cannot be saved
function previewBulk() {
  const { rows, errors } = parseHolidays(HB.text), box = $('hb-pre'), btn = document.querySelector('[data-hprev]');
  if (errors.length) box.innerHTML = `<div class="hbox"><b>${plural(errors.length, 'line')} can’t be saved. Fix ${errors.length === 1 ? 'it' : 'them'} in the text above.</b><ul>${errors.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>`;
  else if (rows.length) {
    const plan = planHolidays(rows, HB.replace), dates = rows.map(h => h.ad_date).sort();
    box.innerHTML = `<div class="hsum">${hChips(plan)}</div><small class="small">${plural(rows.length, 'holiday')} found, from ${fullDate(dates[0])} to ${fullDate(dates[dates.length - 1])}.</small>`;
  } else box.innerHTML = '';
  if (btn) btn.disabled = !rows.length || !!errors.length;
}
document.addEventListener('input', e => {
  if (!S) return;
  if (e.target.id === 'hb-text') { HB.text = e.target.value; previewBulk(); }
  if (e.target.id === 'hb-replace') { HB.replace = e.target.checked; previewBulk(); }
  if (e.target.id === 'hf-ad') $('hf-day').textContent = e.target.value ? dayName(e.target.value) : '';
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-hadd],[data-hmode],[data-hedit],[data-hdel],[data-hconfirm],[data-hx],[data-hsave],[data-hprev],[data-hback],[data-hbsave]');
  if (!b || !S) return;
  const d = b.dataset, find = id => (S.holidays || []).find(x => x.id === id);
  if ('hx' in d) return $('hdlg').close();
  if ('hadd' in d) { HB = { text: '', replace: false }; return openAdd('one'); }
  if (d.hmode) return openAdd(d.hmode);
  if ('hprev' in d) return openPreview();
  if ('hback' in d) return openAdd('list');
  if (d.hedit) return openHoliday(find(d.hedit));
  if (d.hdel) { const h = find(d.hdel); return h && ask('Delete this holiday?', h.name + ' will be deleted from the list.', 'Delete').then(ok => { if (!ok) return; S.holidays = S.holidays.filter(x => x.id !== h.id); change('holiday', { op: 'remove', id: h.id }); }); }
  if ('hconfirm' in d) return ask('Confirm all holidays?', 'Every holiday marked Estimated will become Confirmed.', 'Confirm').then(ok => { if (!ok) return; S.holidays.forEach(h => { h.status = 'Confirmed'; }); change('holiday', { op: 'confirm' }); });
  if ('hsave' in d) {
    const r = tidyHoliday({ id: $('hf-id').value, name: $('hf-name').value, ad_date: $('hf-ad').value, bs_year: $('hf-year').value, bs_month: $('hf-month').value, bs_date: $('hf-bsd').value, group: $('hf-group').value, applies_to: $('hf-for').value });
    if (r.error) return toast(r.error);
    const editing = (S.holidays || []).some(x => x.id === r.h.id), notes = clashes(r.h, (S.holidays || []).filter(x => x.id !== r.h.id));
    const save = () => { S.holidays = (S.holidays || []).filter(x => x.id !== r.h.id).concat(r.h); $('hdlg').close(); toast('Holiday saved'); change('holiday', { op: 'save', h: r.h }); };
    if (!notes.length) return save();
    return ask(editing ? 'Save this holiday anyway?' : 'Add this holiday anyway?', notes.length > 1 ? 'Check these before you continue.' : 'Check this before you continue.', editing ? 'Save anyway' : 'Add anyway', notes).then(ok => { if (ok) save(); });
  }
  if ('hbsave' in d) {
    const { rows, errors } = parseHolidays(HB.text); if (!rows.length || errors.length) return;
    const replace = HB.replace, plan = planHolidays(rows, replace), have = (S.holidays || []).length;
    const go = () => { S.holidays = plan.kept.concat(plan.rows); $('hdlg').close(); toast(plural(plan.rows.length, 'holiday') + ' saved'); change('holiday', { op: 'bulk', rows: plan.rows, replace }); };
    if (replace && have) ask('Replace all holidays?', `The ${plural(have, 'current holiday')} will be removed and replaced by ${plan.rows.length} new ${plan.rows.length === 1 ? 'one' : 'ones'}.`, 'Replace').then(ok => { if (ok) go(); }); else go();
  }
});

