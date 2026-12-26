// Attachments over 5 MB travel in 5 MB pieces (server side: apps-script/BigFiles.gs)
const BIG = 5 * 1024 * 1024, BIGS = new Map();
let bigChain = Promise.resolve();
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
// one upload at a time, outside the save queue, so other changes are not held up
function sendBig({ taskId, tmp, item }) {
  bigChain = bigChain.then(async () => {
    try {
      const { uid } = await retry('uploadStart', { taskId, name: item.name, type: item.type, size: item.size });
      let r;
      for (let at = 0; at < item.size; at += BIG) {
        const data = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result.split(',')[1]); fr.onerror = rej; fr.readAsDataURL(item.blob.slice(at, at + BIG)); });
        r = await retry('uploadChunk', { uid, start: at, data });
        BIGS.get(tmp).pct = Math.min(99, Math.round((at + BIG) / item.size * 100)); keepBig();
      }
      BIGS.delete(tmp); uploaded(taskId, tmp, item, r);
    } catch (e) {
      BIGS.delete(tmp); toast(`${item.name} could not be uploaded.`); console.warn(e.message);
      const t = S && S.tasks.find(x => x.id === taskId);
      if (t) { t.files = JSON.stringify(JSON.parse(t.files || '[]').filter(f => f.id !== tmp)); keep(); if (live.files) live.files(); }
    }
  });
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
