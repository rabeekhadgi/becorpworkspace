// Sign-in page only: show everything in one go, once the text fonts and logo are ready (never later than 1.5 seconds)
(function () {
  if (window.top !== window.self) { document.documentElement.replaceChildren(); window.stop(); return; } // never run inside another site's frame
  try { if (localStorage.getItem('bw:token')) return; } catch (e) {}
  var root = document.documentElement, show = function () { root.classList.remove('boot'); };
  root.classList.add('boot');
  var back = new URLSearchParams(location.hash.slice(1)); // Google sends the person back with the answer after "#"
  if (back.has('state') && (back.has('id_token') || back.has('error'))) { window.authReturn = back; history.replaceState(null, '', location.pathname + location.search); }
  setTimeout(show, 1500);
  var page = new Promise(function (done) { document.addEventListener('DOMContentLoaded', done); });
  var fonts = Promise.all(['600 1em Sora', '700 1em Sora', '400 1em Figtree', '500 1em Figtree', '600 1em Figtree', '700 1em Figtree'].map(function (f) { return document.fonts.load(f); }));
  var logo = new Image(); logo.src = 'https://files.catbox.moe/pbs18a.png';
  Promise.all([page, fonts.catch(function () {}), logo.decode().catch(function () {})]).then(show);
})();
