const KEYS = [
  ['Go to a page', 'Press g, then the letter', [['My Tasks', 'g m'], ['Team Board', 'g t'], ['Archive', 'g a'], ['Notifications', 'g n'], ['Holidays', 'g h'], ['Leave', 'g l'], ['Policies', 'g p'], ['Client Directory', 'g c'], ['Feedback Hub', 'g f'], ['Settings', 'g s'], ['More menu', 'g o'], ['Keyboard Shortcuts', 'g k'], ['Content Calendar', 'g d']]],
  ['Create', 'Opens the form on the page you are on', [['New task', 'N'], ['New leave request', 'N'], ['Add Post', 'N']]],
  ['Notifications', 'Switch tabs', [['Activity', '1'], ['Overdue', '2'], ['Requests', '3'], ['Feedback (Super Admin)', '4']]],
  ['Content Calendar', 'While the calendar page is open', [['Previous month', '←'], ['Next month', '→'], ['Calendar', '1'], ['Monthly progress', '2']]],
  ['Search', 'On any page with a search box', [['Start searching', '/']]],
  ['Forms', 'While a form is open', [['Save', 'MOD Enter'], ['Close', 'Esc']]],
  ['Admin only', 'Visible to everyone, works for admins', [['Add a holiday', 'N'], ['Add holidays from a list', 'NN'], ['Add a policy', 'N'], ['Add a client', 'N']]]
];
const KICON = { 'Go to a page': 'M5 12h14M13 6l6 6-6 6', Create: PATH.plus, Notifications: 'M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5h4', Search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4', Forms: 'M7 3.5h7l4 4V20.5H7zM14 3.5v4h4M9.5 12h5M9.5 15.5h5', 'Content Calendar': PATH.cal, 'Admin only': 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3' };
const keycaps = k => k === 'MOD Enter' ? '<kbd class="kcap long">Ctrl</kbd><em>/</em><kbd class="kcap long">Cmd</kbd><em>+</em><kbd class="kcap long">Enter</kbd>' : k === 'NN' ? '<kbd class="kcap long">NN</kbd>' : k.split(' ').map(x => `<kbd class="kcap${x.length > 1 ? ' long' : ''}">${x}</kbd>`).join('<em>then</em>').replace(/(Ctrl<\/kbd>)<em>then<\/em>/, '$1<em>+</em>');
const keysPage = () => heading('Shortcuts', false)
  + '<div class="kgrid">' + [0, 6, 1, 2, 3, 4, 5].map(i => { const [t, h, rows] = KEYS[i]; return `<section class="kcard k${i}"><header><span class="kti">${icon(KICON[t])}</span><div><h3>${t}</h3><small>${h}</small></div></header><div class="krows">${rows.map(([d, k, h]) => `<div class="krow"><span>${d}${h ? `<small>${h}</small>` : ''}</span><span class="kkeys">${keycaps(k)}</span></div>`).join('')}</div></section>`; }).join('') + '</div>';
