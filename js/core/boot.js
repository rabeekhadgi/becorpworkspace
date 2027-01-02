// Sign-in page only: show everything in one go, once the text fonts and logo are ready (never later than 1.5 seconds)
(function () {
  if (window.top !== window.self) {
    var practice = false; try { practice = !!window.frameElement && window.frameElement.hasAttribute('data-guide'); } catch (e) {}
    if (!practice) { document.documentElement.replaceChildren(); window.stop(); return; } // never run inside another site's frame
    gdPractice(); return;
  }
  // App Guide practice mode: sample data, storage kept in memory, no request ever leaves the frame
  function gdPractice() {
    var day = function (n) { return new Date(Date.now() + 20700000 + n * 86400000).toISOString().slice(0, 10); };
    var who = function (e, n) { return { email: e, name: n, username: n.toLowerCase(), role: 'Member', avatar: '' }; };
    var task = function (id, title, creator, assignee, status, due, priority) { return { id: id, title: title, creator: creator, assignee: assignee, status: status, due: day(due), priority: priority, createdAt: day(-3) + ' 10:00', client: 'Acme', type: '', description: '', files: '', completedAt: '', postOn: '', sort: '', reviewer: creator }; };
    var data = { me: who('you@x', 'You'), members: [who('you@x', 'You'), who('sita@x', 'Sita'), who('ram@x', 'Ram')], former: [], week: day(-new Date(Date.now() + 20700000).getUTCDay()),
      statuses: ['To Do', 'In Progress', 'In Review', 'Approved', 'Done'], priorities: ['Low', 'Medium', 'High', 'Urgent'], clients: ['Acme'], comments: [], reads: null, holidays: [], clientDir: [], help: [],
      tasks: [task('t1', 'Call the printer', 'you@x', 'you@x', 'To Do', 2, 'Medium'), task('t2', 'Design the banner', 'you@x', 'sita@x', 'In Review', 1, 'High'), task('t3', 'Send price list', 'ram@x', 'you@x', 'In Progress', -1, 'Urgent'), Object.assign(task('t4', 'Book the hall', 'you@x', 'you@x', 'Done', -2, 'Low'), { completedAt: day(-9) + ' 12:00' })] };
    var mem = { 'bw:token': 'practice', 'bw:data': JSON.stringify(data) };
    Storage.prototype.getItem = function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; };
    Storage.prototype.setItem = function (k, v) { mem[k] = String(v); };
    Storage.prototype.removeItem = function (k) { delete mem[k]; };
    window.fetch = function (u, o) { var a = ''; try { a = JSON.parse(o.body).action; } catch (e) {} return Promise.resolve(new Response(JSON.stringify({ ok: true, data: a === 'list' ? data : {} }))); };
    history.pushState = history.replaceState.bind(history); // the lesson must not add Back steps
    HTMLElement.prototype.focus = function () {}; // never pulls the keyboard away from the person
  }
  try { if (localStorage.getItem('bw:token')) return; } catch (e) {}
  var root = document.documentElement, show = function () { root.classList.remove('boot'); };
  root.classList.add('boot');
  var back = new URLSearchParams(location.hash.slice(1)); // Google sends the person back with the answer after "#"
  if (back.has('state') && (back.has('id_token') || back.has('error'))) { window.authReturn = back; history.replaceState(null, '', location.pathname + location.search); }
  setTimeout(show, 1500);
  var page = new Promise(function (done) { document.addEventListener('DOMContentLoaded', done); });
  var fonts = Promise.all(['600 1em Sora', '700 1em Sora', '400 1em Figtree', '500 1em Figtree', '600 1em Figtree', '700 1em Figtree'].map(function (f) { return document.fonts.load(f); }));
  var logo = new Image(); logo.src = 'images/logo.png';
  Promise.all([page, fonts.catch(function () {}), logo.decode().catch(function () {})]).then(show);
})();
