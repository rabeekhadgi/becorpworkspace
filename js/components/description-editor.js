// Simple description editor: checklist, bullets, numbers, bold and links.
// Saved as plain text: "☐ ", "☑ ", "• ", "1. ", **bold**, *italic* and ++underline++
const unmark = s => String(s || '').replace(/\*\*/g, '').replace(/(^|[^*\w])\*([^\s*](?:[^*]*[^\s*])?)\*(?![*\w])/g, '$1$2').replace(/\+\+([^\s+](?:[^+]*[^\s+])?)\+\+/g, '$1');
const BOX = c => `<span class="box" contenteditable="false">${c}</span>&nbsp;`;
// List lines: wrapped rows start under the text, not under the bullet or number
const hangStyle = s => {
  const m = String(s).match(/^(?:(•|\d+\.)[ \u00a0]|[☐☑][ \u00a0]?)/); if (!m) return '';
  const c = hangStyle.c || (hangStyle.c = document.createElement('canvas').getContext('2d'));
  c.font = '100px ' + getComputedStyle(document.body).fontFamily;
  const w = m[1] ? c.measureText(m[1] + '\u00a0').width / 100 : 1.75; // in em
  return `padding-left:${w.toFixed(3)}em;text-indent:-${w.toFixed(3)}em`;
};
// A whole bold line such as **1. Title** is a section heading with a number badge
const SHEAD_RE = /^\*\*(\d{1,2})(\.\s+)([^*]+)\*\*(\s*)$/;
const hBadge = (n, dot) => `<span class="hnum">${n}<span class="hdot">${dot}</span></span>`;
const toHTML = text => text.split('\n').map(line => {
  const h = line.match(SHEAD_RE);
  if (h) return `<div class="shead"><b>${hBadge(h[1], h[2])}${esc(h[3])}</b>${h[4]}</div>`;
  let s = esc(line).replace(/\*\*\*([^\s*](?:[^*]*[^\s*])?)\*\*\*/g, '<b><i>$1</i></b>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\+\+([^\s+](?:[^+]*[^\s+])?)\+\+/g, '<u>$1</u>').replace(/(^|[^*\w])\*([^\s*](?:[^*]*[^\s*])?)\*(?![*\w])/g, '$1<i>$2</i>')
    .replace(/((?:https?:\/\/|www\.)[^\s<]+|\b(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s<]*)/gi, '<a>$1</a>')
    .replace(/^([☐☑]) ?/, (m, c) => BOX(c));
  const st = hangStyle(line);
  return `<div${st ? ` style="${st}"` : ''}>${s || '<br>'}</div>`;
}).join('');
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
      lines.push(inline(n).slice(1));
    } else if (n.nodeName === 'BR') { lines.push(loose || ''); loose = null; }
    else loose = (loose || '') + inline(n);
  });
  if (loose !== null) lines.push(loose);
  return lines.join('\n').replace(/\u00a0/g, ' ').replace(/\n+$/, '');
}
// The toolbar under an editor. Pass false to leave out the checklist button
const edTools = (checklist = true) => `<div class="edtools" role="toolbar" aria-label="Formatting"><button type="button" data-f="bold" title="Bold (Ctrl+B)" aria-label="Bold"><b>B</b></button><button type="button" data-f="italic" title="Italic (Ctrl+I)" aria-label="Italic"><i>I</i></button><button type="button" data-f="underline" title="Underline (Ctrl+U)" aria-label="Underline"><u>U</u></button><span class="sep"></span><button type="button" data-li="bullet" title="Bulleted list" aria-label="Bulleted list">${icon('M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01')}</button><button type="button" data-li="number" title="Numbered list" aria-label="Numbered list"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 6h9M11 12h9M11 18h9"/><g fill="currentColor" stroke="none" font-size="7" font-weight="700" font-family="inherit"><text x="3" y="8.5">1</text><text x="3" y="14.5">2</text><text x="3" y="20.5">3</text></g></svg></button>${checklist ? `<button type="button" data-li="check" title="Checklist" aria-label="Checklist">${icon('M5 5h14v14H5zM8.5 12l2.5 2.5 4.5-5')}</button>` : ''}</div>`;
function editor(el, text, { checklist = true } = {}) {
  const bar = el.parentNode.querySelector('.edtools'), tool = k => bar.querySelector(`[data-li="${k}"]`);
  const cmd = (c, v) => document.execCommand(c, false, v);
  const line = () => { let n = getSelection().anchorNode; while (n && n !== el && n.parentNode !== el) n = n.parentNode; return n; };
  el.innerHTML = toHTML(text);
  // keeps the indent and heading style right while typing (changes looks only, never the text)
  new MutationObserver(() => [...el.children].forEach(d => {
    const st = d.querySelector('.hnum') ? '' : hangStyle(d.textContent);
    if ((d.getAttribute('style') || '') !== st) st ? d.setAttribute('style', st) : d.removeAttribute('style');
    if (d.classList.contains('shead') && !d.querySelector('.hnum')) d.classList.remove('shead');
  })).observe(el, { childList: true, characterData: true, subtree: true });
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
    if (box) box.textContent = box.textContent === '☐' ? '☑' : '☐';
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
    if (e.inputType !== 'insertParagraph') { keepAfterBox(); return; }
    let current = line(); if (!current) return;
    if (!/^([☐☑]|•|\d+\.)/.test((current === el ? el.lastChild || el : current).textContent)) return;
    e.preventDefault();
    keepAfterBox();
    getSelection().getRangeAt(0).deleteContents();
    current = block();
    const s = current.textContent, m = s.match(/^([☐☑]|•|(\d+)\.)[ \u00a0]?/); if (!m) return;
    if (!s.slice(m[0].length).trim()) { // Enter on an empty item ends the list
      current.innerHTML = '<br>'; caret(current, 0);
    } else {
      const r = getSelection().getRangeAt(0).cloneRange(); r.setEnd(current, current.childNodes.length);
      const next = document.createElement('div'); next.append(r.extractContents());
      current.after(next);
      let space;
      if (/[☐☑]/.test(m[1])) space = addBox(next);
      else { space = document.createTextNode(m[2] ? Number(m[2]) + 1 + '.\u00a0' : '•\u00a0'); next.prepend(space); }
      caret(space, space.length);
      next.scrollIntoView({ block: 'nearest' });
    }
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
  const focusEl = () => { if (document.activeElement !== el) { el.focus(); getSelection().selectAllChildren(el.lastChild || el); getSelection().collapseToEnd(); } };
  const tools = [...bar.querySelectorAll('[data-f]')];
  const refresh = () => tools.forEach(b => b.classList.toggle('on', document.activeElement === el && document.queryCommandState(b.dataset.f)));
  tools.forEach(b => { b.onmousedown = e => e.preventDefault(); b.onclick = () => { focusEl(); cmd(b.dataset.f); refresh(); }; });
  ['keyup', 'mouseup', 'focus', 'blur'].forEach(ev => el.addEventListener(ev, refresh));
  const bullet = /^•[\s\u00a0]/, number = /^\d+\.[\s\u00a0]/;
  const listLine = kind => { // adds, removes or switches the "• " / "1. " at the start of the line
    focusEl(); const current = line(); if (!current) return;
    const s = current.textContent; if (/^[☐☑]/.test(s)) return;
    const mine = kind === 'bullet' ? bullet : number, had = s.match(bullet) || s.match(number);
    const firstText = () => current.nodeType === 3 ? current : document.createTreeWalker(current, NodeFilter.SHOW_TEXT).nextNode();
    const r = document.createRange(), sel = getSelection();
    if (had) {
      const f = firstText(); if (!f || f.nodeValue.length < had[0].length) return;
      r.setStart(f, 0); r.setEnd(f, had[0].length); sel.removeAllRanges(); sel.addRange(r); cmd('delete');
    }
    if (!had || !mine.test(s)) {
      const prev = current.previousElementSibling, pm = prev && prev.textContent.match(/^(\d+)\.[\s\u00a0]/), f = firstText();
      r.setStart(f || current, 0); r.collapse(true); sel.removeAllRanges(); sel.addRange(r);
      cmd('insertText', kind === 'bullet' ? '• ' : (pm ? Number(pm[1]) + 1 : 1) + '. ');
    }
    sel.modify?.('move', 'forward', 'lineboundary');
  };
  tool('bullet').onmousedown = tool('number').onmousedown = e => e.preventDefault();
  tool('bullet').onclick = () => listLine('bullet'); tool('number').onclick = () => listLine('number');
  if (checklist) tool('check').onmousedown = e => e.preventDefault(); // keep the cursor
  if (checklist) tool('check').onclick = () => {
    focusEl(); const current = block();
    if (!current || /^[☐☑]/.test(current.textContent)) return;
    if (current.textContent === '') current.innerHTML = '';
    const space = addBox(current), rest = space.nextSibling;
    if (rest && rest.nodeType === 3) rest.nodeValue = rest.nodeValue.replace(/^(•|\d+\.)[ \u00a0]/, '');
    const r = document.createRange(); r.selectNodeContents(current); r.collapse(false);
    if (current.lastChild === space) caret(space, 1); else { getSelection().removeAllRanges(); getSelection().addRange(r); }
  };
  ['keyup', 'mouseup'].forEach(ev => el.addEventListener(ev, keepAfterBox));
}

