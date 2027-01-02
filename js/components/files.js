// ---------- Files: fast previews (kept in memory and on this device) ----------
const idb = (mode, fn) => new Promise(res => {
  try {
    const r = indexedDB.open('bw-files', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('f');
    r.onerror = () => res();
    r.onsuccess = () => {
      const db = r.result, tx = db.transaction('f', mode), q = fn(tx.objectStore('f'));
      tx.oncomplete = () => { db.close(); res(q.result); };
      tx.onerror = tx.onabort = () => { db.close(); res(); };
    };
  } catch (e) { res(); }
});
const idbGet = k => idb('readonly', s => s.get(k)), idbSet = (k, v) => idb('readwrite', s => s.put(v, k)), idbClear = () => idb('readwrite', s => s.clear());
const blobs = new Map(), locals = {};
function getFile(taskId, fileId) {
  if (!blobs.has(fileId)) blobs.set(fileId, (async () => {
    let b = await idbGet(fileId);
    const meta = JSON.parse((S.tasks.find(x => x.id === taskId) || {}).files || '[]').find(x => x.id === fileId) || {};
    if (!b && meta.size > BIG) b = await getBig(taskId, fileId);
    if (!b) {
      const f = await api('file', { taskId, fileId });
      b = await (await fetch('data:' + (f.type || 'application/octet-stream') + ';base64,' + f.data)).blob();
      idbSet(fileId, b);
    }
    return { url: URL.createObjectURL(b), type: b.type };
  })().catch(e => { blobs.delete(fileId); throw e; }));
  return blobs.get(fileId);
}
// Photos are shrunk before upload, so they upload and open much faster
async function prep(f) {
  const read = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result.split(',')[1]); fr.readAsDataURL(b); });
  if (/^image\/(png|jpe?g|webp)$/.test(f.type)) {
    try {
      const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      if (k < 1 || f.size > 600e3) {
        const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
        const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
        if (blob && blob.size < f.size) return { name: f.name.replace(/\.\w+$/, '') + '.jpg', type: 'image/jpeg', blob, data: await read(blob) };
      }
    } catch (e) {}
  }
  return { name: f.name, type: f.type || 'application/octet-stream', blob: f, data: f.size > BIG ? '' : await read(f) };
}
const isImg = n => /\.(png|jpe?g|gif|webp|bmp)$/i.test(n); // only photos open in the viewer
const ext = n => (n.includes('.') ? n.split('.').pop() : 'file').slice(0, 4).toUpperCase();
// Attachment progress bar. Display only: it watches the upload and never changes it.
// The server reports only finished 5 MB pieces, so between those the bar is an estimate based on file size.
const UPS = new Map(); // tile id -> progress, in the order the uploads were added
let upFrame = 0, upAt = 0;
function track(id, size) { UPS.set(id, { size, big: size > BIG, at: 0, pct: 0 }); upFrame = upFrame || requestAnimationFrame(tickBars); }
function tickBars() { // runs on every screen frame, so the bar glides
  const ease = 1 - Math.exp(-Math.min(Date.now() - upAt, 100) / 300); upAt = Date.now();
  const busy = new Map(), running = {};
  (S ? S.tasks : []).forEach(t => { if ((t.files || '').includes('"uploading"')) JSON.parse(t.files).forEach(f => f.uploading && busy.set(f.id, f)); });
  UPS.forEach((u, id) => {
    if (u.done) return;
    const f = busy.get(id); if (!f) return UPS.delete(id); // removed or failed
    if (running[u.big]) return; // uploads go one after another, so only the first one moves
    running[u.big] = true; u.at = u.at || Date.now();
    const p = (Date.now() - u.at) / (3000 + u.size / 350); // share of the expected time
    let to = p < 1 ? 90 * (.35 * p + .65 * p * p) : 97 - 7 * Math.exp(1 - p); // slower first, faster later, never 100 before it is done
    if (u.big) { const sent = f.pct || 0; to = Math.max(sent, Math.min(to, sent + BIG / u.size * 95)); }
    u.pct = Math.max(u.pct, u.pct + (to - u.pct) * ease);
    const n = Math.floor(u.pct);
    document.querySelectorAll(`.ft[data-fid="${CSS.escape(id)}"]`).forEach(el => { el.querySelector('.ty').textContent = `Uploading… ${n}%`; el.querySelector('.pb i').style.transform = `scaleX(${u.pct / 100})`; });
  });
  upFrame = [...UPS.values()].some(u => !u.done) ? requestAnimationFrame(tickBars) : 0;
}
// The server has confirmed the file: fill the bar to 100%, then take it away
function finishBar(tmp, id) {
  const u = UPS.get(tmp); if (!u) return;
  UPS.delete(tmp); UPS.set(id, { done: true, pct: u.pct });
  setTimeout(() => { UPS.delete(id); if (live.files) live.files(); }, 900);
}
const tile = (f, canRm) => {
  const busy = f.uploading, u = UPS.get(f.id), n = Math.floor(u ? u.pct : 0);
  const bar = busy ? `<span class="pb"><i style="transform:scaleX(${u ? u.pct / 100 : 0})"></i></span>` : u && u.done ? `<span class="pb done"><i style="--from:${u.pct / 100}"></i></span>` : '';
  return `<div class="ft${busy ? ' busy' : ''}" data-fid="${esc(f.id)}" ${busy ? '' : `role="button" tabindex="0" data-view="${esc(f.id)}"`}>
  <span class="th">${isImg(f.name) ? '' : `<span class="ex">${icon(PATH.file)}${esc(ext(f.name))}</span>`}</span>
  <span class="fi"><span class="nm" title="${esc(f.name)}">${esc(f.name)}</span><span class="ty">${busy ? `Uploading… ${n}%` : esc(ext(f.name)) + ' · ' + (isImg(f.name) ? 'Preview' : 'No preview')}</span></span>
  ${!busy && canRm ? `<button class="fx" data-rm aria-label="Delete ${esc(f.name)}" title="Delete">${icon(PATH.x)}</button>` : ''}
  <span class="ask" hidden><span>Delete this file?</span><span class="row"><button data-no>Cancel</button><button class="main" data-yes>Delete</button></span></span>${bar}</div>`;
};
const live = {}; // the task form that is open right now
function uploaded(taskId, tmp, f, r) {
  const t = S && S.tasks.find(x => x.id === taskId); if (!t) return;
  const still = JSON.parse(t.files || '[]').filter(x => x.uploading && x.id !== tmp);
  t.files = JSON.stringify(JSON.parse(r.files).concat(still)); keep();
  const last = JSON.parse(r.files).find(x => x.id === r.id); // uploads can finish in any order
  if (last) { blobs.set(last.id, Promise.resolve({ url: f.url, type: f.type })); if (f.blob.size <= BIG) idbSet(last.id, f.blob); }
  if (last) finishBar(tmp, last.id);
  if ($('dlg').open && $('dlg').dataset.id === taskId && live.files) live.files();
}
// Full-screen file viewer
const KIND = [[/\.(mp4|mov|avi|mkv|webm|m4v|3gp)$/i, 'M4 6h11v12H4zM15 10l5-3v10l-5-3'], [/\.(mp3|wav|m4a|aac|ogg|flac)$/i, 'M9 18V6l11-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'], [/\.(zip|rar|7z|tar|gz)$/i, 'M4 4h16v5H4zM6 9v11h12V9M10 13h4']];
const noPreview = n => `<div class="nopv">${icon((KIND.find(k => k[0].test(n)) || [0, PATH.file])[1])}<b>Preview not available</b><span>${esc(n)}</span></div>`;
const LB = { files: [], i: 0, tick: 0 };
async function lbShow(i) {
  const f = LB.files[i]; if (!f) return $('lb').close();
  LB.i = i; const my = ++LB.tick;
  $('lb').innerHTML = `<div class="lbt"><b>${esc(f.name)}</b>${LB.files.length > 1 ? `<span>${i + 1} / ${LB.files.length}</span>` : ''}<a id="lbdl" class="lbbtn" hidden>Download</a>${LB.can(f) ? '<button class="lbbtn" data-del>Delete</button>' : ''}<button class="lbbtn icon" data-x aria-label="Close">${icon(PATH.x)}</button></div>`
    + `<div class="lbs">${isImg(f.name) ? '<i class="spin"></i>' : noPreview(f.name)}</div>`
    + (LB.files.length > 1 ? `<button class="lbnav prev" data-prev aria-label="Previous">${icon(PATH.prev)}</button><button class="lbnav next" data-next aria-label="Next">${icon(PATH.next)}</button>` : '');
  if (!$('lb').open) $('lb').showModal();
  Object.assign($('lb').style, { outline: 'none', boxShadow: 'none' }); $('lb').tabIndex = -1; $('lb').focus(); // open with nothing highlighted
  const box = () => $('lb').querySelector('.lbs');
  try {
    const b = await LB.src(f); if (my !== LB.tick) return;
    const a = $('lbdl'); a.href = b.url; a.download = f.name; a.textContent = 'Download'; a.hidden = false;
    if (!isImg(f.name)) return; // the message is already showing; Download is now ready
    box().innerHTML = /^image\//.test(b.type) ? `<img src="${b.url}" alt="${esc(f.name)}">`
      : noPreview(f.name);
  } catch (e) { if (my === LB.tick) box().innerHTML = `<div class="nopv"><span>${esc(e.message)}</span></div>`; }
}
$('lb').onclick = e => {
  if (e.target === $('lb') || e.target.classList.contains('lbs')) return $('lb').close();
  const b = e.target.closest('button'); if (!b) return;
  const n = LB.files.length;
  if ('x' in b.dataset) $('lb').close();
  else if ('prev' in b.dataset) lbShow((LB.i + n - 1) % n);
  else if ('next' in b.dataset) lbShow((LB.i + 1) % n);
  else if ('del' in b.dataset) {
    if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = 'Click again to delete'; return; }
    const f = LB.files[LB.i]; LB.rm(f.id); LB.files.splice(LB.i, 1);
    LB.files.length ? lbShow(Math.min(LB.i, LB.files.length - 1)) : $('lb').close();
  }
};

