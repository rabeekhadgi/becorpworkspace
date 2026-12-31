// Simple description editor: checklist, bullets, numbers, bold and links.
// Saved as plain text: "☐ ", "☑ ", "• ", "1. ", **bold**, *italic* and ++underline++
const unmark = s => String(s || '').replace(/\*\*/g, '').replace(/(^|[^*\w])\*([^\s*](?:[^*]*[^\s*])?)\*(?![*\w])/g, '$1$2').replace(/\+\+([^\s+](?:[^+]*[^\s+])?)\+\+/g, '$1');
const BOX = c => `<span class="box" data-c="${c}" contenteditable="false">${c}</span>&nbsp;`;
// Lists: indented, wrapped rows line up under the text, bullets can sit under numbers.
// Saved as before; a deeper bullet has 2 spaces per level, a Shift+Enter line starts with invisible marks
const MARK = '\u2063';
const DEEP = /^((?: {2})+)(?=(?:\*{1,3}|\+\+)?(?:•|\d+\.)[ \u00a0])/;
const markerEm = s => {
  const m = String(s).match(/^(•|-|\d+\.)[ \u00a0]/); if (!m) return 0;
  const c = markerEm.c || (markerEm.c = document.createElement('canvas').getContext('2d'));
  c.font = '100px ' + getComputedStyle(document.body).fontFamily;
  return c.measureText(m[1] + '\u00a0').width / 100;
};
const listCss = (pad, out = 0) => `padding-left:${pad.toFixed(3)}em;text-indent:-${out.toFixed(3)}em`;
const STEP = 1.5; // indent of one level, in em
const toHTML = text => { const widths = []; return text.split('\n').map(raw => {
  let line = raw, attr = '', css = '';
  const cont = line.match(/^\u2063+/), deep = line.match(DEEP);
  if (cont) { const c = cont[0].length - 1; line = line.slice(c + 1); attr = ` data-c="${c}"`; css = listCss((c + 1) * STEP + (widths[c] || 0)); }
  else {
    const d = deep ? deep[1].length / 2 : 0; if (deep) line = line.slice(d * 2);
    const w = /^(?:\*{1,3}|\+\+)?(?:•|\d+\.)[ \u00a0]/.test(line) ? markerEm(unmark(line)) : 0;
    if (w) { widths[d] = w; css = listCss((d + 1) * STEP + w, w); if (d) attr = ` data-d="${d}"`; }
  }
  let s = esc(line).replace(/\*\*\*([^\s*](?:[^*]*[^\s*])?)\*\*\*/g, '<b><i>$1</i></b>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\+\+([^\s+](?:[^+]*[^\s+])?)\+\+/g, '<u>$1</u>').replace(/(^|[^*\w])\*([^\s*](?:[^*]*[^\s*])?)\*(?![*\w])/g, '$1<i>$2</i>')
    .replace(/((?:https?:\/\/|www\.)[^\s<]+|\b(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s<]*)/gi, '<a>$1</a>')
    .replace(/^([☐☑]) ?/, (m, c) => BOX(c));
  return `<div${attr}${css ? ` style="${css}"` : ''}>${s || '<br>'}</div>`;
}).join(''); };
function toText(el) {
  const inline = n => {
    if (n.nodeType === 3) return n.nodeValue;
    if (n.nodeName === 'BR') return n.nextSibling ? '\n' : '';
    const kids = [...n.childNodes].map(inline).join('');
    if (/^(B|STRONG)$/.test(n.nodeName)) return kids.trim() ? `**${kids}**` : kids;
    const wrap = m => kids.trim() ? kids.match(/^\s*/)[0] + m + kids.trim() + m + kids.match(/\s*$/)[0] : kids;
    if (/^(I|EM)$/.test(n.nodeName)) return wrap('*');
    if (n.nodeName === 'U') return wrap('++');
    return /^(DIV|P)$/.test(n.nodeName) ? '\n' + kids : kids;
  };
  const lines = []; let loose = null;
  el.childNodes.forEach(n => {
    if (/^(DIV|P)$/.test(n.nodeName)) {
      if (loose !== null) { lines.push(loose); loose = null; }
      const t = inline(n).slice(1), d = +n.dataset?.d || 0, c = n.dataset?.c;
      lines.push(c != null ? MARK.repeat(+c + 1) + t : (/^(?:\*{1,3}|\+\+)?(?:•|\d+\.)[ \u00a0]/.test(t) ? '  '.repeat(d) : '') + t);
    } else if (n.nodeName === 'BR') { lines.push(loose || ''); loose = null; }
    else loose = (loose || '') + inline(n);
  });
  if (loose !== null) lines.push(loose);
  return lines.join('\n').replace(/\u00a0/g, ' ').replace(/[\n\u2063]+$/, '');
}
// The toolbar under an editor. Pass false to leave out the checklist button
const edTools = (checklist = true) => `<div class="edtools" role="toolbar" aria-label="Formatting"><button type="button" data-f="bold" title="Bold (Ctrl+B)" aria-label="Bold"><b>B</b></button><button type="button" data-f="italic" title="Italic (Ctrl+I)" aria-label="Italic"><i>I</i></button><button type="button" data-f="underline" title="Underline (Ctrl+U)" aria-label="Underline"><u>U</u></button><span class="sep"></span><button type="button" data-li="bullet" title="Bulleted list" aria-label="Bulleted list">${icon('M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01')}</button><button type="button" data-li="number" title="Numbered list" aria-label="Numbered list"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 6h9M11 12h9M11 18h9"/><g fill="currentColor" stroke="none" font-size="7" font-weight="700" font-family="inherit"><text x="3" y="8.5">1</text><text x="3" y="14.5">2</text><text x="3" y="20.5">3</text></g></svg></button>${checklist ? `<button type="button" data-li="check" title="Checklist" aria-label="Checklist">${icon('M5 5h14v14H5zM8.5 12l2.5 2.5 4.5-5')}</button>` : ''}</div>`;
function editor(el, text, { checklist = true } = {}) {
  const bar = el.parentNode.querySelector('.edtools'), tool = k => bar.querySelector(`[data-li="${k}"]`);
  const cmd = (c, v) => document.execCommand(c, false, v);
  const line = () => { let n = getSelection().anchorNode; while (n && n !== el && n.parentNode !== el) n = n.parentNode; return n; };
  el.innerHTML = toHTML(text);
  const dash = el.id === 'pf-body'; // policy lists may also start with "- "
  const ITEM = dash ? /^(•|-|(\d+)\.)[ \u00a0]/ : /^(•|(\d+)\.)[ \u00a0]/;
  const layout = () => { // sets the indent of every line; never changes the text
    const widths = [];
    [...el.children].forEach(x => {
      let css = '';
      if (x.dataset.c != null) { const c = +x.dataset.c; css = listCss((c + 1) * STEP + (widths[c] || 0)); }
      else if (ITEM.test(x.textContent)) { const d = +x.dataset.d || 0, w = markerEm(x.textContent); widths[d] = w; css = listCss((d + 1) * STEP + w, w); }
      else if (x.dataset.d) delete x.dataset.d;
      if ((x.getAttribute('style') || '') !== css) css ? x.setAttribute('style', css) : x.removeAttribute('style');
    });
    el.classList.toggle('blank', !el.textContent && el.children.length < 2);
  };
  new MutationObserver(layout).observe(el, { childList: true, characterData: true, subtree: true });
  layout();
  const depth = x => +(x.dataset.c ?? x.dataset.d ?? 0);
  const numberAbove = x => { // the last number of this list, above the line x
    for (let p = x.previousElementSibling; p; p = p.previousElementSibling) {
      const m = p.textContent.match(/^(\d+)\.[ \u00a0]/);
      if (m && !+p.dataset.d && p.dataset.c == null) return +m[1];
      if (p.dataset.c == null && !ITEM.test(p.textContent)) return 0;
    }
    return 0;
  };
  const owner = x => { // the list item that a Shift+Enter line belongs to
    for (let p = x.previousElementSibling; p; p = p.previousElementSibling)
      if (p.dataset.c == null && depth(p) <= depth(x)) return p.textContent.match(ITEM);
    return null;
  };
  const caret = (node, at) => getSelection().collapse(node, at);
  const block = () => { // the <div> holding the cursor; wraps loose text in one if needed
    let n = line(); if (!n) return null;
    if (n === el) n = el.childNodes[getSelection().anchorOffset] || el.lastChild;
    if (n && /^(DIV|P)$/.test(n.nodeName)) return n;
    const d = document.createElement('div'), sel = getSelection(), a = sel.anchorNode, o = sel.anchorOffset;
    if (!n) { d.append(document.createElement('br')); el.append(d); caret(d, 0); return d; }
    const loose = x => x && !/^(DIV|P)$/.test(x.nodeName);
    while (loose(n.previousSibling) && n.previousSibling.nodeName !== 'BR') n = n.previousSibling;
    el.insertBefore(d, n);
    while (loose(d.nextSibling)) { const x = d.nextSibling; d.append(x); if (x.nodeName === 'BR') break; }
    if (a && a !== el && d.contains(a)) caret(a, o); else caret(d, d.childNodes.length);
    return d;
  };
  const addBox = d => { // puts a checkbox at the start of a line, returns the space after it
    const t = document.createElement('template'); t.innerHTML = BOX('☐');
    const space = t.content.lastChild; d.prepend(t.content); return space;
  };
  const keepAfterBox = () => { // the cursor must never sit left of a checkbox
    const sel = getSelection(); if (!sel.rangeCount || !sel.isCollapsed || !el.contains(sel.anchorNode) || sel.anchorNode === el) return;
    const d = line(), box = d && d.firstChild; if (!box || !box.classList?.contains('box')) return;
    let space = box.nextSibling;
    if (!space || space.nodeType !== 3 || !/^[ \u00a0]/.test(space.nodeValue)) { space = document.createTextNode('\u00a0'); box.after(space); }
    const r = document.createRange(); r.setStart(space, 1); r.collapse(true);
    if (sel.getRangeAt(0).compareBoundaryPoints(Range.START_TO_START, r) < 0) caret(space, 1);
  };
  Object.defineProperty(el, 'value', { get: () => toText(el) });
  cmd('defaultParagraphSeparator', 'div');
  el.onblur = () => el.innerHTML = toHTML(toText(el)); // turns new addresses into links
  el.onpaste = e => { e.preventDefault(); cmd('insertText', e.clipboardData.getData('text/plain')); };
  el.onclick = e => {
    const box = e.target.closest('.box'), a = e.target.closest('a');
    if (box) box.textContent = box.dataset.c = box.textContent === '☐' ? '☑' : '☐';
    else if (a) window.open((/^https?:/i.test(a.textContent) ? '' : 'https://') + a.textContent, '_blank', 'noopener');
  };
  el.addEventListener('beforeinput', e => { // fires for Enter on desktop and on phone keyboards
    if (e.inputType === 'deleteContentBackward' && getSelection().isCollapsed) { // Backspace just after a checkbox removes it
      const d = line(), box = d && d !== el && d.firstChild;
      if (box && box.classList?.contains('box')) {
        const r = getSelection().getRangeAt(0).cloneRange(); r.setStartAfter(box);
        if (r.toString().length <= 1) {
          e.preventDefault(); r.setStartBefore(box); r.deleteContents();
          if (!d.textContent) d.innerHTML = '<br>';
          caret(d, 0); return;
        }
      }
    }
    const soft = e.inputType === 'insertLineBreak'; // Shift+Enter
    if (e.inputType !== 'insertParagraph' && !soft) { keepAfterBox(); return; }
    let current = line(); if (!current) return;
    const at = current === el ? el.lastChild || el : current, isCont = at.dataset?.c != null;
    if (!isCont && !/^([☐☑]|•|\d+\.)/.test(at.textContent) && !ITEM.test(at.textContent)) return;
    if (soft && /^[☐☑]/.test(at.textContent)) return;
    e.preventDefault();
    keepAfterBox();
    getSelection().getRangeAt(0).deleteContents();
    current = block();
    const s = current.textContent, cont = current.dataset.c != null, d = depth(current);
    let m = cont ? owner(current) : s.match(/^([☐☑]|•|(\d+)\.)[ \u00a0]?/) || s.match(ITEM);
    if (!m && !cont) return;
    const rest = () => { // moves what is after the cursor to a new line
      const r = getSelection().getRangeAt(0).cloneRange(); r.setEnd(current, current.childNodes.length);
      const next = document.createElement('div'); next.append(r.extractContents());
      if (!next.textContent) next.innerHTML = '';
      if (!current.textContent) current.innerHTML = '<br>';
      current.after(next); return next;
    };
    if (soft) { // a new line under the text, with no number or bullet
      const next = rest(); next.dataset.c = d; if (!next.firstChild) next.innerHTML = '<br>';
      caret(next, 0); next.scrollIntoView({ block: 'nearest' }); return;
    }
    const empty = cont ? !s.trim() : !s.slice(m[0].length).trim();
    const mark = (x, text) => { const t = document.createTextNode(text); x.querySelectorAll(':scope > br').forEach(br => br.remove()); x.prepend(t); caret(t, t.length); };
    if (empty && !cont) { // Enter on an empty item goes back one step
      current.innerHTML = '';
      if (d > 1) { current.dataset.d = d - 1; mark(current, '•\u00a0'); return; }
      delete current.dataset.d;
      const n = d === 1 ? numberAbove(current) : 0;
      if (n) mark(current, n + 1 + '.\u00a0'); else { current.innerHTML = '<br>'; caret(current, 0); }
      return;
    }
    const next = empty ? current : rest();
    if (empty) next.innerHTML = '';
    delete next.dataset.c; delete next.dataset.d; if (d) next.dataset.d = d;
    let space;
    if (m && /[☐☑]/.test(m[1])) { next.querySelectorAll(':scope > br').forEach(br => br.remove()); space = addBox(next); caret(space, space.length); }
    else {
      const num = m && /\d/.test(m[1]);
      mark(next, num ? (cont ? numberAbove(next) : +m[1].slice(0, -1)) + 1 + '.\u00a0' : (m ? m[1] : '•') + '\u00a0');
    }
    next.scrollIntoView({ block: 'nearest' });
  });
  el.oninput = () => {
    const sel = getSelection(), node = sel.anchorNode, at = sel.anchorOffset;
    if (!node || node.nodeType !== 3) return;
    const m = node.nodeValue.slice(0, at).match(/^(\[\]|-)[ \u00a0]$/);
    if (!m || node.previousSibling || (m[1] === '[]' && !checklist)) return;
    if (m[1] === '-') { node.replaceData(0, at, '•\u00a0'); caret(node, 2); return; }
    const d = block(); node.deleteData(0, at);
    caret(addBox(d), 1);
  };
  const focusEl = () => {  if (document.activeElement !== el) { el.focus(); getSelection().selectAllChildren(el.lastChild || el); getSelection().collapseToEnd(); } };
  const tools = [...bar.querySelectorAll('[data-f]')];
  const refresh = () => tools.forEach(b => b.classList.toggle('on', document.activeElement === el && document.queryCommandState(b.dataset.f)));
  tools.forEach(b => { b.onmousedown = e => e.preventDefault(); b.onclick = () => { focusEl(); cmd(b.dataset.f); refresh(); }; });
  ['keyup', 'mouseup', 'blur'].forEach(ev => el.addEventListener(ev, refresh)); // not 'focus': the cursor is not placed yet, so Bold would flash
  const bullet = /^•[\s\u00a0]/, number = /^\d+\.[\s\u00a0]/;
  const cut = (d, left) => { // deletes characters from the start of a line
    const walk = document.createTreeWalker(d, NodeFilter.SHOW_TEXT); let t;
    while (left && (t = walk.nextNode())) { const k = Math.min(left, t.length); t.deleteData(0, k); left -= k; }
  };
  const toBox = d => { // a bullet or number line becomes a checklist line
    const m = d.textContent.match(dash ? /^(•|-|\d+\.)[ \u00a0]+/ : /^(•|\d+\.)[ \u00a0]+/);
    if (m) cut(d, m[0].length);
    delete d.dataset.d; delete d.dataset.c; addBox(d);
  };
  const dropBox = d => {
    d.querySelector('.box')?.remove();
    const m = d.textContent.match(/^[ \u00a0]+/); if (m) cut(d, m[0].length);
    if (!d.textContent) d.innerHTML = '<br>';
  };
  // Several selected lines: converts them all. Returns false when only one line is selected
  const listLines = kind => {
    const sel = getSelection(); if (!sel.rangeCount || sel.isCollapsed || !el.contains(sel.anchorNode)) return false;
    const range = sel.getRangeAt(0), from = document.createComment(''), to = document.createComment('');
    const tail = range.cloneRange(); tail.collapse(false); tail.insertNode(to);
    const head = range.cloneRange(); head.collapse(true); head.insertNode(from);
    [...el.children].forEach(d => { // lines split by a <br> inside one block become their own blocks
      let br;
      while ((br = [...d.childNodes].find(n => n.nodeName === 'BR' && n.nextSibling))) {
        const r = document.createRange(); r.setStartAfter(br); r.setEnd(d, d.childNodes.length);
        const next = document.createElement('div'); next.append(r.extractContents()); br.remove(); d.after(next); d = next;
      }
    });
    const all = [...el.children];
    const at = (mark, side) => mark.parentNode === el ? all.indexOf(mark[side]) : all.findIndex(d => d.contains(mark));
    let a = at(from, 'nextElementSibling'), b = at(to, 'previousElementSibling');
    if (b > a) { const r = document.createRange(); r.setStart(all[b], 0); r.setEndBefore(to); if (!r.toString()) b--; }
    from.remove(); to.remove();
    if (a < 0 || b <= a) return false;
    const picked = all.slice(a, b + 1).filter(d => d.textContent.trim());
    if (kind === 'check') { // the same rule as the other lists: all ticked boxes already means remove them
      const same = picked.every(d => /^[☐☑]/.test(d.textContent));
      picked.forEach(d => same ? dropBox(d) : /^[☐☑]/.test(d.textContent) || toBox(d));
      const r = document.createRange(); r.setStart(all[a], 0); r.setEnd(all[b], all[b].childNodes.length);
      sel.removeAllRanges(); sel.addRange(r);
      return true;
    }
    const lines = picked.filter(d => !/^[☐☑]/.test(d.textContent));
    const mine = kind === 'bullet' ? bullet : number, same = lines.every(d => mine.test(d.textContent));
    const old = dash ? /^(##\s+|[•\-]\s+|\d+\.\s+|>\s*|::\s*|->\s*)/ : /^(•|\d+\.)[\s\u00a0]+/;
    let n = lines[0] ? numberAbove(lines[0]) : 0;
    lines.forEach(d => {
      const m = d.textContent.match(old);
      if (m) cut(d, m[0].length); // removes the old mark and keeps the formatting of the rest
      if (same || kind === 'number') { delete d.dataset.d; delete d.dataset.c; }
      else if (d.dataset.c != null) { d.dataset.d = Math.min(+d.dataset.c + 1, 4); delete d.dataset.c; }
      if (!same) d.prepend(document.createTextNode(kind === 'bullet' ? '•\u00a0' : ++n + '.\u00a0'));
    });
    const r = document.createRange(); r.setStart(all[a], 0); r.setEnd(all[b], all[b].childNodes.length);
    sel.removeAllRanges(); sel.addRange(r);
    return true;
  };
  const listLine = kind => { // adds, removes or switches the "• " / "1. " at the start of the line
    focusEl(); if (listLines(kind)) return;
    const current = line(); if (!current) return;
    const s = current.textContent; if (/^[☐☑]/.test(s)) return;
    const mine = kind === 'bullet' ? bullet : number, had = s.match(bullet) || s.match(number);
    const under = current.dataset?.c, wasNumber = number.test(s);
    const firstText = () => current.nodeType === 3 ? current : document.createTreeWalker(current, NodeFilter.SHOW_TEXT).nextNode();
    const r = document.createRange(), sel = getSelection();
    if (had) {
      const f = firstText(); if (!f || f.nodeValue.length < had[0].length) return;
      r.setStart(f, 0); r.setEnd(f, had[0].length); sel.removeAllRanges(); sel.addRange(r); cmd('delete');
    }
    if (had && mine.test(s)) delete current.dataset.d; // the button also removes the list
    if (!had || !mine.test(s)) {
      if (kind === 'number') { delete current.dataset.d; delete current.dataset.c; }
      else if (under != null) { current.dataset.d = Math.min(+under + 1, 4); delete current.dataset.c; } // one level deeper
      else if (wasNumber && numberAbove(current)) current.dataset.d = 1; // for phones, which have no Shift+Enter
      const n = current.nodeType === 1 ? numberAbove(current) : 0, f = firstText();
      r.setStart(f || current, 0); r.collapse(true); sel.removeAllRanges(); sel.addRange(r);
      cmd('insertText', kind === 'bullet' ? '• ' : n + 1 + '. ');
    }
    sel.modify?.('move', 'forward', 'lineboundary');
  };
  tool('bullet').onmousedown = tool('number').onmousedown = e => e.preventDefault();
  tool('bullet').onclick = () => listLine('bullet'); tool('number').onclick = () => listLine('number');
  if (checklist) tool('check').onmousedown = e => e.preventDefault(); // keep the cursor
  if (checklist) tool('check').onclick = () => {
    focusEl(); if (listLines('check')) return;
    const current = block(); if (!current) return;
    if (/^[☐☑]/.test(current.textContent)) { dropBox(current); getSelection().selectAllChildren(current); return getSelection().collapseToEnd(); }
    if (current.textContent === '') current.innerHTML = '';
    const space = addBox(current), rest = space.nextSibling;
    if (rest && rest.nodeType === 3) rest.nodeValue = rest.nodeValue.replace(/^(•|\d+\.)[ \u00a0]/, '');
    const r = document.createRange(); r.selectNodeContents(current); r.collapse(false);
    if (current.lastChild === space) caret(space, 1); else { getSelection().removeAllRanges(); getSelection().addRange(r); }
  };
  ['keyup', 'mouseup'].forEach(ev => el.addEventListener(ev, keepAfterBox));
}

