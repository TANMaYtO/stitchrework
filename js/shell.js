/* The shell: rail, top bar, notifications, theme toggle, shortcuts and the
   design-test state control. Every screen except Login and 404 mounts it. */
import { h, icon, qs, param } from './dom.js';
import { counts, AI_NOTICES } from './data.js';
import { avatar, banner, button, chips, details, kbd, togglePopover, stateOf, toast } from './ui.js';

const DESIGN_TEST = true; // scaffolding: shows the States control and the sample-data note

const PRIMARY = [
  { id: 'home', label: 'Home', href: 'index.html', icon: 'home' },
  { id: 'leads', label: 'Leads', href: 'leads.html', icon: 'leads', count: c => c.leads },
  { id: 'orders', label: 'Orders', href: 'orders.html', icon: 'orders', count: c => c.orders },
  { id: 'products', label: 'Products', href: 'products.html', icon: 'products' },
  { id: 'gaps', label: 'Gaps', href: 'gaps.html', icon: 'gaps', count: c => c.gaps },
  { id: 'chats', label: 'Chats', href: 'chats.html', icon: 'chats' },
  { id: 'dispatches', label: 'Dispatches', href: 'dispatches.html', icon: 'dispatch' }
];
const SECONDARY = [
  { id: 'live', label: 'Live feed', href: 'live.html', icon: 'live', live: true },
  { id: 'mail', label: 'E-mails', href: 'mail.html', icon: 'mail' },
  { id: 'settings', label: 'Settings', href: 'settings.html', icon: 'settings' }
];
const STATES = [
  { id: 'normal', label: 'Normal' }, { id: 'empty', label: 'Empty' },
  { id: 'loading', label: 'Loading' }, { id: 'error', label: 'Error' }, { id: 'offline', label: 'Offline' }
];

function railItem(it, current, c) {
  const n = it.count ? it.count(c) : null;
  return h('a', { class: 'rail-item', href: it.href, 'aria-current': it.id === current ? 'page' : null },
    icon(it.icon),
    h('span', { class: 'rail-label', text: it.label }),
    n !== null ? h('span', { class: 'rail-count' }, Number(n).toLocaleString('en-IN')) : null,
    it.live ? h('span', { class: 'live-dot', 'aria-hidden': 'true' }) : null);
}

function buildRail(current, c) {
  return h('nav', { class: 'rail', 'aria-label': 'Sections' },
    h('a', { class: 'rail-brand', href: 'index.html', 'aria-label': 'Stitch, home' },
      h('img', { class: 'rail-logo', src: 'assets/logo.png', alt: 'Stitch', width: '695', height: '211' })),
    h('div', { class: 'rail-group' }, PRIMARY.map(i => railItem(i, current, c))),
    h('div', { class: 'rail-group rail-group-end' }, SECONDARY.map(i => railItem(i, current, c))),
    h('div', { class: 'rail-account' },
      h('span', { class: 'avatar avatar-rail', 'aria-hidden': 'true' }, 'A'),
      h('span', { class: 'rail-who' }, h('span', { class: 'rail-name', text: 'Admin' }), h('span', { class: 'rail-role', text: 'Admin' })),
      h('a', { class: 'rail-signout', href: 'login.html', text: 'Sign out' })),
    DESIGN_TEST ? h('p', { class: 'rail-note', text: 'Design test, sample data' }) : null);
}

/* Notifications: one sentence each. Raw provider text sits behind a disclosure. */
function noticeList() {
  return h('div', { class: 'notices' },
    h('div', { class: 'notices-head' }, h('h2', { class: 'display-m', text: 'Notifications' }), h('span', { class: 'meta', text: AI_NOTICES.length + ' recent' })),
    h('ul', { class: 'notices-list' }, AI_NOTICES.map(n => h('li', { class: 'notice', dataset: { tone: n.tone } },
      icon(n.tone === 'error' ? 'alert' : 'clock'),
      h('div', { class: 'notice-text' },
        h('p', { class: 'label', text: n.title }),
        h('p', { class: 'secondary', text: n.body }),
        h('p', { class: 'meta', text: n.when }),
        details('Technical details', n.raw))))),
    h('div', { class: 'notices-foot' }, h('a', { href: 'mail.html', text: 'See all e-mails' })));
}

function buildTopbar(c) {
  const search = h('form', { class: 'search', role: 'search', action: 'leads.html', method: 'get' },
    icon('search'),
    h('label', { class: 'sr-only', for: 'global-search', text: 'Find a lead by name, phone or LD number' }),
    h('input', { class: 'search-input', id: 'global-search', name: 'q', type: 'search', placeholder: 'Find a lead by name, phone or LD number', autocomplete: 'off' }),
    kbd('/'));

  const bell = button({
    iconName: 'bell', variant: 'ghost', size: 'sm', ariaLabel: 'Notifications, ' + AI_NOTICES.length + ' recent',
    onClick: () => togglePopover({ anchor: bell, content: noticeList(), label: 'Notifications', wide: true })
  });
  bell.setAttribute('aria-haspopup', 'dialog'); bell.setAttribute('aria-expanded', 'false');
  bell.append(h('span', { class: 'bell-dot', 'aria-hidden': 'true' }));

  const theme = button({ iconName: 'moon', variant: 'ghost', size: 'sm', ariaLabel: 'Dark mode', id: 'themeToggle' });
  theme.append(icon('sun'));
  const root = document.documentElement;
  const sync = () => theme.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
  theme.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('stitch-theme', next); } catch (e) { /* private mode */ }
    sync();
  });
  sync();

  return h('header', { class: 'topbar' },
    chips({ label: 'Brand', items: [{ id: 'all', label: 'All brands' }, { id: 'rs', label: 'Drzyaa' }], value: 'all' }),
    search,
    h('div', { class: 'topbar-actions' }, bell, theme),
    button({ label: 'Add lead', variant: 'primary', size: 'sm', iconName: 'plus', href: 'lead-new.html', title: 'Add lead (N)' }));
}

function buildTestControls() {
  const current = stateOf();
  const open = { v: false };
  const list = h('ul', { class: 'test-menu', hidden: true }, STATES.map(s => {
    const u = new URL(location.href); u.searchParams.set('state', s.id);
    return h('li', null, h('a', { href: u.pathname.split('/').pop() + u.search, 'aria-current': s.id === current ? 'true' : null, text: s.label }));
  }));
  const btn = h('button', {
    type: 'button', class: 'test-button', 'aria-expanded': 'false',
    onClick: () => { open.v = !open.v; list.hidden = !open.v; btn.setAttribute('aria-expanded', String(open.v)); }
  }, icon('filter'), 'State: ' + (STATES.find(s => s.id === current) || STATES[0]).label);
  const box = h('div', { class: 'test-controls' }, list, btn);
  box.addEventListener('keydown', e => { if (e.key === 'Escape' && open.v) { open.v = false; list.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.focus(); e.stopPropagation(); } });
  return box;
}

/** Mounts the shell into #app and returns the main element. */
export function mountShell({ current, title }) {
  const state = stateOf();
  const c = counts(state);
  document.title = title + ' | Stitch';
  const app = document.getElementById('app');
  const main = h('main', { class: 'page', id: 'main', tabindex: '-1' });
  const offline = h('div', { class: 'offline', hidden: state !== 'offline' }, banner({
    tone: 'warn', iconName: 'wifi', title: "You're offline",
    body: 'Changes you make will send when you reconnect.'
  }));
  window.addEventListener('offline', () => (offline.hidden = false));
  window.addEventListener('online', () => (offline.hidden = state !== 'offline'));

  app.replaceChildren(
    h('a', { class: 'skip-link', href: '#main', text: 'Skip to content' }),
    h('div', { class: 'shell' },
      buildRail(current, c),
      h('div', { class: 'col' }, buildTopbar(c), offline, main)));
  if (DESIGN_TEST) document.body.append(buildTestControls());
  try {
    const note = sessionStorage.getItem('stitch-toast');
    if (note) { sessionStorage.removeItem('stitch-toast'); setTimeout(() => toast(note), 250); }
  } catch (e) { /* storage blocked */ }

  document.addEventListener('keydown', e => {
    const t = e.target;
    const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === '/') { e.preventDefault(); const s = qs('#global-search'); s && s.focus(); }
    if (e.key === 'n' || e.key === 'N') { location.href = 'lead-new.html'; }
  });
  return { main, state };
}

/** Standard whole-screen state surfaces for data screens. */
export { param };
