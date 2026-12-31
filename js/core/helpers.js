const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const isActiveMember = email => S.members.some(m => m.email === email);
const member = email => S.members.find(m => m.email === email) || (S.former || []).find(m => m.email === email) || {}; // removed people keep their name
const name = email => member(email).name || email;
const handleOf = email => member(email).username || String(email).split('@')[0];
const PATH = { cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', cmt: 'M4 5h16v11H9l-5 4z', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', chev: 'M6 9l6 6 6-6', prev: 'M15 6l-6 6 6 6', next: 'M9 6l6 6-6 6', file: 'M7 3h7l5 5v13H7zM14 3v5h5', filter: 'M4 5h16l-6 7v6l-4 2v-8z', clock: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5' };
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

