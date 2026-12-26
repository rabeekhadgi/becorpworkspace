// Position and zoom a logo before it is saved. Gives back the cut square, or null when cancelled.
async function cdCrop(file) {
  let bmp; try { bmp = await createImageBitmap(file); } catch (e) { throw new Error('That picture could not be read.'); }
  return new Promise(done => {
    const box = document.createElement('dialog'); box.className = 'crop'; box.setAttribute('aria-label', 'Adjust logo');
    box.innerHTML = `<div class="dh"><h2>Adjust logo</h2></div><div class="db"><canvas width="560" height="560" tabindex="0" aria-label="Drag or use the arrow keys to move"></canvas><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom"></div><div class="df"><button type="button" data-no>Cancel</button><button type="button" class="main" data-yes>Save</button></div>`;
    document.body.append(box);
    const cv = box.querySelector('canvas'), x = cv.getContext('2d'), range = box.querySelector('input'), N = cv.width;
    const base = N / Math.min(bmp.width, bmp.height), pts = new Map();
    let zoom = 1, cx = bmp.width / 2, cy = bmp.height / 2, result = null; // centre of the view, in picture pixels
    const paint = () => {
      const half = N / (base * zoom) / 2;
      cx = Math.max(half, Math.min(bmp.width - half, cx)); cy = Math.max(half, Math.min(bmp.height - half, cy));
      x.clearRect(0, 0, N, N); x.drawImage(bmp, cx - half, cy - half, half * 2, half * 2, 0, 0, N, N);
    };
    const setZoom = z => { zoom = Math.max(1, Math.min(4, z)); range.value = zoom; paint(); };
    const move = (dx, dy) => { const k = N / cv.clientWidth / (base * zoom); cx -= dx * k; cy -= dy * k; paint(); };
    const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
    cv.onpointermove = e => {
      const p = pts.get(e.pointerId); if (!p) return;
      const before = pts.size === 2 ? gap() : 0, dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (before) setZoom(zoom * gap() / before); else move(dx, dy);
    };
    cv.onpointerup = cv.onpointercancel = e => pts.delete(e.pointerId);
    cv.onwheel = e => { e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); };
    cv.onkeydown = e => { const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key]; if (d) { e.preventDefault(); move(...d); } };
    range.oninput = e => { e.stopPropagation(); setZoom(Number(range.value)); };
    box.querySelector('[data-no]').onclick = () => box.close();
    box.querySelector('[data-yes]').onclick = () => {
      const side = N / (base * zoom), out = document.createElement('canvas');
      out.width = out.height = Math.max(1, Math.round(Math.min(768, side)));
      out.getContext('2d').drawImage(bmp, cx - side / 2, cy - side / 2, side, side, 0, 0, out.width, out.height);
      out.toBlob(b => { result = b; box.close(); });
    };
    const leave = () => box.close();
    addEventListener('popstate', leave);
    box.onclose = () => { removeEventListener('popstate', leave); box.remove(); if (bmp.close) bmp.close(); done(result); };
    paint(); box.showModal();
  });
}
