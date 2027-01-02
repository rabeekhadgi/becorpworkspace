// Uploads go straight from this device to Google Drive. Downloads over 5 MB travel in 5 MB pieces (server side: BigFiles.gs)
const BIG = 5 * 1024 * 1024, BIGS = new Map();
async function retry(action, data) {
  for (let n = 1; ; n++) {
    try { return await api(action, data); }
    catch (e) { if (n > 3 || !(e instanceof TypeError || e instanceof SyntaxError)) throw e; await new Promise(r => setTimeout(r, 3000 * n)); }
  }
}
// puts the "Uploading…" tile back after the data is refreshed, and shows the progress
function keepBig() {
  if (!S) return; // signed out while a file was still uploading
  BIGS.forEach((u, tmp) => {
    const t = S.tasks.find(x => x.id === u.taskId); if (!t) return;
    const list = JSON.parse(t.files || '[]').filter(f => f.id !== tmp);
    t.files = JSON.stringify(list.concat({ id: tmp, name: u.name, uploading: true, pct: u.pct }));
    if ($('dlg').open && $('dlg').dataset.id === u.taskId && live.files) live.files();
  });
}
const queueBig = (taskId, tmp, item) => { BIGS.set(tmp, { taskId, name: item.name, pct: 0 }); queue('big', { taskId, tmp, item }); };
const pause = ms => new Promise(r => setTimeout(r, ms));
function put(url, body, range, progress) {
  return new Promise(res => {
    const x = new XMLHttpRequest();
    x.open('PUT', url);
    if (range) x.setRequestHeader('Content-Range', range);
    if (progress) x.upload.onprogress = e => progress(e.loaded);
    x.onloadend = () => res(x);
    x.send(body);
  });
}
// sends the whole file in one go; after a dropped connection it carries on from what Drive already has
async function toDrive(url, blob, progress) {
  const size = blob.size, done = x => x.status === 200 || x.status === 201;
  for (let n = 0; n < 6; n++) {
    let at = 0;
    if (n) {
      await pause(3000 * n);
      const s = await put(url, null, `bytes */${size}`);
      if (done(s)) return JSON.parse(s.responseText).id;
      if (s.status === 308) at = Number((/-(\d+)$/.exec(s.getResponseHeader('Range') || '') || [0, -1])[1]) + 1;
      else if (s.status >= 400 && s.status < 500) break;
    }
    const x = await put(url, at ? blob.slice(at) : blob, n ? `bytes ${at}-${size - 1}/${size}` : '', sent => progress(at + sent));
    if (done(x)) return JSON.parse(x.responseText).id;
  }
  throw new Error('Drive did not accept the file.');
}
// the file is already in Drive here, so keep trying to record it
async function record(data) {
  for (let n = 1; ; n++) {
    try { return await api('uploadDone', data); }
    catch (e) { if (n > 4 || e.message === 'SIGN_IN') throw e; await pause(3000 * n); }
  }
}
// up to three uploads at a time, outside the save queue, so other changes are not held up
const upQueue = [];
let upActive = 0;
function sendBig(job) { upQueue.push(job); nextUpload(); }
function nextUpload() {
  while (upActive < 3 && upQueue.length) { upActive++; uploadOne(upQueue.shift()).finally(() => { upActive--; nextUpload(); }); }
}
async function uploadOne({ taskId, tmp, item }) {
  try {
    const { uid, url } = await retry('uploadStart', { taskId, name: item.name, type: item.type, size: item.size });
    if (!url) throw new Error('Update the Apps Script deployment.');
    const fileId = await toDrive(url, item.blob, sent => {
      const u = BIGS.get(tmp), pct = Math.min(99, Math.round(sent / item.size * 100));
      if (u && pct !== u.pct) { u.pct = pct; keepBig(); }
    });
    const r = await record({ uid, fileId });
    BIGS.delete(tmp); uploaded(taskId, tmp, item, r);
  } catch (e) {
    BIGS.delete(tmp); toast(`${item.name} could not be uploaded.`); console.warn(e.message);
    const t = S && S.tasks.find(x => x.id === taskId);
    if (t) { t.files = JSON.stringify(JSON.parse(t.files || '[]').filter(f => f.id !== tmp)); keep(); if (live.files) live.files(); }
  }
}
async function getBig(taskId, fileId) {
  const parts = []; let at = 0, size = 1, type = '';
  while (at < size) {
    const r = await retry('fileChunk', { taskId, fileId, start: at });
    const part = await (await fetch('data:application/octet-stream;base64,' + r.data)).blob();
    parts.push(part); size = r.size; type = r.type; at += part.size;
    const a = $('lbdl'), open = $('lb').open && LB.files[LB.i];
    if (a && open && open.id === fileId) { a.hidden = false; a.textContent = `Preparing ${Math.round(at / size * 100)}%`; }
    if (!part.size) throw new Error('The file could not be downloaded.');
  }
  return new Blob(parts, { type });
}
