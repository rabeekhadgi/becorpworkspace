const MORE_G = [
    ['Leave and holidays', [
      ['Leave', 'History & request form', 'M4 6.5h16v14H4zM4 10.5h16M8 3.5v4M16 3.5v4M9 15.5l2 2 4-4', 'leave'],
      ['Holidays', 'Holiday calendar', 'M12 4v3M7.05 10.05L5.3 8.3M16.95 10.05L18.7 8.3M7 15a5 5 0 0 1 10 0M3 15h18M5.25 19c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 3-1.2 4.5 0', 'holidays']]],
    ['Company', [
      ['Content Calendar', 'Plan & track posts', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h3M13 17h3', 'calendar'],
      ['Policies', 'Company rules', 'M12 3l8 3v5.5c0 4.5-3.2 7.8-8 9.5-4.8-1.7-8-5-8-9.5V6zM9 12l2 2 4-4', 'policies'],
      ['Client Directory', 'Details & links', 'M5 20.5V3.5h9v17M14 8.5h5v12M3 20.5h18M8 7.5h2M8 11.5h2M8 15.5h2', 'clients']]],
    ['Help', [
      ['App Guide', 'Learn step by step', 'M12 6c-2-1.5-5-2-8-1.500v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500v-13c-3-.5-6 0-8 1.500zM12 6v13', 'guide'],
      ['Shortcuts', 'Keys & combinations', 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10', 'shortcuts'],
      ['Feedback Hub', 'Issues & ideas', 'M4 5h16v11H9l-5 4zM12 8v3M12 13.5h.01', 'help']]]
];
const MORE_WORDS = { guide: 'app how to learn lesson tutorial create task', leave: 'request history balance casual sick annual', holidays: 'calendar festival days off', policies: 'rules handbook company', clients: 'directory contacts links deliverables', calendar: 'content posts schedule publish progress', shortcuts: 'keyboard keys hotkeys help', help: 'report problem bug feedback suggestion support' };
const moreTiles = (G = MORE_G) => {
  return G.map(([g, t]) => `<h3 class="mgrp">${g}</h3><div class="mgrid">${t.map(([n, s, d, go]) =>
    `<button type="button" class="mtile"${go ? ` data-go="${go}"` : ''}><span class="mti">${icon(d)}</span><span class="mtx"><b>${n}</b><small>${s}</small></span></button>`).join('')}</div>`).join('');
};
