const CLIENT_ID = 'PASTE_NEW_CLIENT_ID_HERE';
const API = 'PASTE_NEW_WEB_APP_URL_HERE';
// each page has its own address: <site>/my-tasks, <site>/team, ...
const BASE = location.pathname.replace(/[^/]*$/, ''); // the folder the site lives in, e.g. /task-manager/
const ROUTES = { 'my-tasks': 'mine', team: 'team', archive: 'archive', alerts: 'notes', requests: 'notes', more: 'more', settings: 'settings', shortcuts: 'shortcuts', holidays: 'holidays', policies: 'policies', clients: 'clients' /* [CLIENT-DIR] */, leave: 'leave' /* [LEAVE] */ };
const route = () => location.pathname.slice(BASE.length).replace(/\.html$/, '').replace(/^index$/, '');
// old links such as <site>/#team still work
function oldLink() { const h = location.hash.slice(1); if (Object.hasOwn(ROUTES, h)) history.replaceState(history.state, '', BASE + h + location.search); }
oldLink();
function pageFromHash() { return Object.hasOwn(ROUTES, route()) ? ROUTES[route()] : 'mine'; }
function syncHash() {
  const to = { mine: 'my-tasks', notes: 'alerts' }[page] || page;
  if (route() !== to) history[route() ? 'pushState' : 'replaceState'](route() ? { app: 1 } : null, '', BASE + to);
}
let token = localStorage.getItem('token'), S = null, page = pageFromHash(), jobs = [], sending = false, edits = 0, owner;
// My Tasks and Team Board each keep their own filters; F is the one for the board on screen
const FS = { mine: { who: '', priority: '', client: '', late: false }, team: { who: '', priority: '', client: '', late: false } };
let F = FS.mine;
try { if (token) S = JSON.parse(localStorage.getItem('data')); if (S && !(S.comments && S.clients)) S = null; } catch (e) {}
if (!token) fetch(API, { method: 'POST', body: '{}' }).catch(() => {}); // wakes the server while the sign-in page is open
