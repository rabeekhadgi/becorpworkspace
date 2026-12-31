// Cards glide from their old place to the new one
// On phones a new page slides in from the side of the tab you picked
const narrow = matchMedia('(max-width:760px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const pages = () => [...document.querySelectorAll('[data-page]')].map(b => b.dataset.page);
function slide(paint, from) {
  const view = $('view'), r = view.getBoundingClientRect(), old = document.createElement('main'), copy = view.cloneNode(true);
  document.querySelector('.leaving')?.remove();
  old.className = 'leaving'; copy.className = ''; old.append(copy); // a still picture of the page being left
  old.style.cssText = `position:fixed;z-index:1;margin:0;padding:0;display:flex;flex-direction:column;min-height:0;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  document.body.append(old);
  const was = view.querySelectorAll('*'), now = copy.querySelectorAll('*');
  was.forEach((e, i) => { if (e.scrollLeft || e.scrollTop) { now[i].scrollLeft = e.scrollLeft; now[i].scrollTop = e.scrollTop; } });
  paint();
  view.classList.remove('enter');
  document.documentElement.classList.add('sliding');
  const list = [...pages(), 'settings', 'shortcuts', 'holidays', 'policies', 'clients', 'leave', 'help', 'calendar'], w = (list.indexOf(page) < list.indexOf(from) ? -1 : 1) * innerWidth;
  const how = { duration: 320, easing: 'cubic-bezier(.32,.72,0,1)' };
  view.getAnimations().forEach(a => a.cancel());
  view.animate([{ transform: `translateX(${w}px)` }, { transform: 'none' }], how);
  old.animate([{ transform: 'none' }, { transform: `translateX(${-w}px)` }], { ...how, fill: 'forwards' }).onfinish = () => {
    old.remove();
    if (!document.querySelector('.leaving')) document.documentElement.classList.remove('sliding');
  };
}
// true while the browser's own swipe back or forward has already moved the page, so we don't move it again
let uaMoved = false;
function motion(paint) {
  if (uaMoved && shown !== page) {
    document.querySelector('.leaving')?.remove(); // a slide still running from the tap that opened the page
    document.documentElement.classList.remove('sliding');
    $('view').getAnimations().forEach(a => a.cancel());
    paint();
    $('view').classList.remove('enter');
    return;
  }
  if (narrow.matches && !calm.matches && shown && shown !== page) return slide(paint, shown);
  const same = shown === page;
  const old = new Map((same ? [...$('view').querySelectorAll('.card')] : []).map(c => [c.dataset.id, c.getBoundingClientRect()]));
  const x = same ? document.querySelector('.board')?.scrollLeft : 0;
  paint();
  if (x && document.querySelector('.board')) document.querySelector('.board').scrollLeft = x;
  if (!old.size || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('.card').forEach(c => {
    const a = old.get(c.dataset.id), b = c.getBoundingClientRect();
    const from = a ? { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` } : { opacity: 0, transform: 'scale(.94)' };
    if (!a || a.left !== b.left || a.top !== b.top) c.animate([from, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
  });
}
// "x of y done this week": on the team board it counts only the person picked in the filter
function paintProgress() {
  const strip = $('view').querySelector('.strip'); if (!strip) return;
  const who = page === 'team' && F.who;
  const list = S.tasks.filter(t => (page !== 'mine' || myTask(t)) && (!who || t.assignee === who) && (t.status !== 'Done' || t.completedAt.slice(0, 10) >= S.week));
  const done = list.filter(t => t.status === 'Done').length;
  strip.querySelector('span').textContent = `${done} of ${list.length} done this week`;
  strip.querySelector('i').style.width = 100 * done / (list.length || 1) + '%';
}
const paintBoard = () => { paintProgress(); badge(); $('boardbox').innerHTML = board(filtered()); enhance($('boardbox')); };
const drawBoard = () => motion(paintBoard);

// ---------- phones: a form grows out of what was tapped, and shrinks back into it ----------
let tapped = null;
addEventListener('click', e => { // real taps only: shortcuts and Enter keep the usual slide
  const el = e.detail && e.target.closest?.('button, [role="button"]');
  if (el) tapped = { el, at: Date.now() };
}, true);
// the clip that makes the dialog look like el, or null when el is not on screen
function clipTo(dialog, el) {
  const a = el?.getBoundingClientRect(), b = dialog.getBoundingClientRect();
  if (!a?.width || a.bottom < 0 || a.top > innerHeight) return null;
  const px = n => Math.max(0, n) + 'px';
  return `inset(${px(a.top - b.top)} ${px(b.right - a.right)} ${px(b.bottom - a.bottom)} ${px(a.left - b.left)} round 16px)`;
}
const GROW = { duration: 280, easing: 'cubic-bezier(.3, 0, .1, 1)' };
const showModal = HTMLDialogElement.prototype.showModal;
HTMLDialogElement.prototype.showModal = function () {
  const tap = tapped, fresh = !this.open && !this.matches('#ask, #lb, .crop');
  if (fresh) { tapped = null; this.classList.remove('grow'); this.growAnim?.cancel(); }
  const grow = fresh && narrow.matches && !calm.matches && tap && Date.now() - tap.at < 800;
  if (grow) this.classList.add('grow');
  showModal.call(this);
  if (!grow) return;
  const from = clipTo(this, tap.el), data = [...tap.el.attributes].find(a => a.name.startsWith('data-'));
  if (!from) return this.classList.remove('grow');
  // the page may be redrawn while the form is open, so remember how to find the element again
  this.growFrom = () => tap.el.isConnected ? tap.el : data && document.querySelector(`#view [${data.name}="${CSS.escape(data.value)}"]`);
  this.growAnim = this.animate({ clipPath: [from, 'inset(0px round 0px)'] }, GROW);
};
document.addEventListener('close', e => {
  const d = e.target;
  if (d.open || !d.classList.contains('grow')) return;
  const to = clipTo(d, d.growFrom());
  if (to) d.growAnim = d.animate({ clipPath: ['inset(0px round 0px)', to] }, { ...GROW, fill: 'forwards' });
  else d.classList.remove('grow'); // nothing to shrink into: slide out as usual
}, true);

// ---------- first open in a tab: the logo appears, then moves into the header ----------
(() => {
  if (!token || ended() || calm.matches || sessionStorage.getItem('bw:intro')) return;
  sessionStorage.setItem('bw:intro', '1');
  const cover = document.createElement('div'), logo = new Image();
  cover.style.cssText = 'position:fixed;inset:0;z-index:99;background:var(--bg);pointer-events:none';
  logo.src = 'https://files.catbox.moe/pbs18a.png'; logo.alt = '';
  logo.style.cssText = 'position:fixed;z-index:100;left:calc(50% - 36px);top:calc(50% - 36px);width:72px;height:72px;object-fit:contain;pointer-events:none';
  document.body.append(cover, logo);
  const done = () => { cover.remove(); logo.remove(); };
  const appear = logo.animate({ opacity: [0, 1], transform: ['scale(.85)', 'none'] }, { duration: 220, easing: 'ease-out' });
  addEventListener('DOMContentLoaded', () => setTimeout(() => appear.finished.then(() => { // after the first page is drawn
    const a = logo.getBoundingClientRect();
    const b = [...document.querySelectorAll('.brand img')].map(i => i.getBoundingClientRect()).find(r => r.width);
    const move = { duration: 380, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' };
    cover.animate({ opacity: [1, 0] }, move);
    logo.animate(b ? { transform: ['none', `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2}px) scale(${b.width / a.width})`] }
      : { opacity: [1, 0] }, move).finished.then(done);
  })));
  setTimeout(done, 2000); // never stays on screen
})();
