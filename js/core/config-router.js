const CLIENT_ID = '860184758439-uvpuos36lfld92g195lq07r941oh1qa6.apps.googleusercontent.com';
const API = 'https://script.google.com/macros/s/AKfycbyYud864HSCan0uUM5zxW7HmJgLsHUqHOlIMiUf0QweL0LgnHWLritUQ6SB7ffRz6xm0Q/exec';
// each page has its own address: <site>/my-tasks, <site>/team, ...
const BASE = location.pathname.replace(/[^/]*$/, ''); // the folder the site lives in, e.g. /task-manager/
const ROUTES = { 'my-tasks': 'mine', team: 'team', archive: 'archive', alerts: 'notes', requests: 'notes', more: 'more', settings: 'settings', shortcuts: 'shortcuts', holidays: 'holidays', policies: 'policies', clients: 'clients' /* [CLIENT-DIR] */, leave: 'leave' /* [LEAVE] */, help: 'help', calendar: 'calendar', guide: 'guide' };
const route = () => location.pathname.slice(BASE.length).replace(/\.html$/, '').replace(/^index$/, '');
// old links such as <site>/#team still work
function oldLink() { const h = location.hash.slice(1); if (Object.hasOwn(ROUTES, h)) history.replaceState(history.state, '', BASE + h + location.search); }
oldLink();
function pageFromHash() { return Object.hasOwn(ROUTES, route()) ? ROUTES[route()] : 'mine'; }
function syncHash() {
  const to = { mine: 'my-tasks', notes: 'alerts' }[page] || page;
  if (route() !== to) history[route() ? 'pushState' : 'replaceState'](route() ? { app: 1 } : null, '', BASE + to);
}
let token = localStorage.getItem('bw:token'), S = null, page = pageFromHash(), jobs = [], sending = false, edits = 0, owner;
// My Tasks and Team Board each keep their own filters; F is the one for the board on screen
const FS = { mine: { who: '', priority: '', client: '', late: false }, team: { who: '', priority: '', client: '', late: false } };
let F = FS.mine;
try { if (token) S = JSON.parse(localStorage.getItem('bw:data')); if (S && !(S.comments && S.clients)) S = null; } catch (e) {}
if (!token) fetch(API, { method: 'POST', body: '{}' }).catch(() => {}); // wakes the server while the sign-in page is open
