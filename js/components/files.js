// ---------- Files: fast previews (kept in memory and on this device) ----------
const idb = (mode, fn) => new Promise(res => {
  try {
    const r = indexedDB.open('files', 1);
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
const isImg = n => /\.(png|jpe?g|gif|webp|bmp)$/i.test(n);
const canPreview = n => isImg(n) || /\.pdf$/i.test(n); // only photos and PDFs open in the viewer
const ext = n => (n.includes('.') ? n.split('.').pop() : 'file').slice(0, 4).toUpperCase();
const tile = (f, canRm) => {
  const busy = f.uploading;
  return `<div class="ft${busy ? ' busy' : ''}" data-fid="${esc(f.id)}" ${busy ? '' : `role="button" tabindex="0" data-view="${esc(f.id)}"`}>
  <span class="th">${busy ? '<i class="spin"></i>' : isImg(f.name) ? '' : `<span class="ex">${icon(PATH.file)}${esc(ext(f.name))}</span>`}</span>
  <span class="fi"><span class="nm" title="${esc(f.name)}">${esc(f.name)}</span><span class="ty">${busy ? 'Uploading…' + (f.pct ? ' ' + f.pct + '%' : '') : esc(ext(f.name)) + ' · ' + (canPreview(f.name) ? 'Preview' : 'No preview')}</span></span>
  ${!busy && canRm ? `<button class="fx" data-rm aria-label="Delete ${esc(f.name)}" title="Delete">${icon(PATH.x)}</button>` : ''}
  <span class="ask" hidden><span>Delete this file?</span><span class="row"><button data-no>Cancel</button><button class="main" data-yes>Delete</button></span></span></div>`;
};
const live = {}; // the task form that is open right now
function uploaded(taskId, tmp, f, r) {
  const t = S.tasks.find(x => x.id === taskId); if (!t) return;
  const still = JSON.parse(t.files || '[]').filter(x => x.uploading && x.id !== tmp);
  t.files = JSON.stringify(JSON.parse(r.files).concat(still)); keep();
  const last = JSON.parse(r.files).pop();
  if (last) { blobs.set(last.id, Promise.resolve({ url: f.url, type: f.type })); if (f.blob.size <= BIG) idbSet(last.id, f.blob); }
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
    + `<div class="lbs">${canPreview(f.name) ? '<i class="spin"></i>' : noPreview(f.name)}</div>`
    + (LB.files.length > 1 ? `<button class="lbnav prev" data-prev aria-label="Previous">${icon(PATH.prev)}</button><button class="lbnav next" data-next aria-label="Next">${icon(PATH.next)}</button>` : '');
  if (!$('lb').open) $('lb').showModal();
  const box = () => $('lb').querySelector('.lbs');
  try {
    const b = await LB.src(f); if (my !== LB.tick) return;
    const a = $('lbdl'); a.href = b.url; a.download = f.name; a.textContent = 'Download'; a.hidden = false;
    if (!canPreview(f.name)) return; // the message is already showing; Download is now ready
    box().innerHTML = /^image\//.test(b.type) ? `<img src="${b.url}" alt="${esc(f.name)}">`
      : b.type === 'application/pdf' ? `<iframe src="${b.url}" title="${esc(f.name)}"></iframe>`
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

