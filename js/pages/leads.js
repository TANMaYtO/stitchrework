/* Leads: a ledger grouped by urgency, and a board by stage.
   Time is the organising idea: the deadline is the biggest thing in each row. */
import { h, icon, clear, param } from '../dom.js';
import { mountShell } from '../shell.js';
import { LEADS, GROUPS, groupOf, leadMeter, displayName, STAGES, TOTALS, toneOf } from '../data.js';
import { button, chips, segmented, listbox, countdown, ruler, thread, tag, pageHeader, groupHeader, emptyState, skeletonRows, banner, scrollFade } from '../ui.js';
import { wireLeadLinks, openFromUrl } from '../record.js';

const { main, state } = mountShell({ current: 'leads', title: 'Leads' });
const num = n => Number(n).toLocaleString('en-IN');

let filter = 'all';
let sort = 'deadline';
let view = param('view') === 'board' ? 'board' : 'list';
let query = param('q') || '';

main.append(pageHeader({
  title: 'Leads',
  sub: state === 'empty'
    ? 'Leads appear here as customers message your brand numbers.'
    : state === 'loading'
    ? 'Counting open leads.'
    : num(TOTALS.leads) + ' open across all brands. Showing the ' + LEADS.length + ' closest to a deadline or blocked.'
}));

/* ------------------------------------------------------------- results */

const results = h('div', { class: 'results' });
const countLine = h('p', { class: 'meta result-count', 'aria-live': 'polite' });

function visible() {
  if (state === 'empty') return [];
  let list = LEADS.slice();
  const q = query.trim().toLowerCase();
  if (q) list = list.filter(l => [displayName(l), l.phone, l.id].concat(l.garments).join(' ').toLowerCase().includes(q));
  if (filter === 'blocked') list = list.filter(l => leadMeter(l).blocking > 0);
  if (filter === 'mine') list = list.filter(l => l.owner === 'A');   // 'A' is the signed-in Admin
  if (filter === 'dated') list = list.filter(l => l.ev !== null);
  if (filter === 'lost') list = [];
  return list;
}

function leadRow(l) {
  const m = leadMeter(l);
  const more = l.garments.length - 1;
  return h('a', { class: 'lead-row', href: 'leads.html?lead=' + l.id, dataset: { lead: l.id } },
    h('div', { class: 'lead-when' }, countdown(l.ev)),
    h('div', { class: 'lead-who' },
      h('span', { class: 'lead-name truncate', title: displayName(l), text: displayName(l) }),
      h('span', { class: 'lead-sub' }, l.name ? h('span', { class: 'meta', text: l.phone }) : null, h('span', { class: 'mono', text: l.id }))),
    h('div', { class: 'lead-garment' },
      l.garments.length ? h('span', { class: 'truncate', title: l.garments[0], text: l.garments[0] }) : h('span', { class: 'tertiary', text: 'No garment yet' }),
      more > 0 ? h('span', { class: 'meta', text: '+' + more + ' more' }) : null),
    h('div', { class: 'lead-stage' }, h('span', { class: 'meta', text: STAGES[l.stage] }), thread({ steps: STAGES, current: l.stage, compact: true })),
    h('div', { class: 'lead-meter' }, ruler({ total: m.total, filled: m.filled, blocking: m.blocking })),
    h('div', { class: 'lead-owner' }, h('span', { class: 'avatar', 'aria-hidden': 'true' }, l.owner)));
}

function colHeader() {
  return h('div', { class: 'lead-cols', 'aria-hidden': 'true' },
    h('span', { text: 'Deadline' }), h('span', { text: 'Customer' }), h('span', { text: 'Garment' }), h('span', { text: 'Stage' }), h('span', { text: 'Details filled' }), h('span'));
}

function renderList(list) {
  const wrap = h('div', { class: 'lead-list' }, colHeader());
  if (sort === 'deadline') {
    GROUPS.forEach(g => {
      const items = list.filter(l => groupOf(l.ev) === g.key).sort((a, b) => (a.ev === null ? 9999 : a.ev) - (b.ev === null ? 9999 : b.ev));
      if (!items.length) return;
      wrap.append(
        groupHeader({ label: g.label, count: items.length, tone: g.key === 'overdue' ? 'late' : null, note: g.key === 'none' ? 'Add event dates so these appear on the tape.' : null }),
        h('div', { class: 'ledger' }, items.map(leadRow)));
    });
  } else {
    const items = list.slice().sort(sort === 'newest'
      ? (a, b) => Number(b.id.slice(3)) - Number(a.id.slice(3))
      : (a, b) => b.stage - a.stage || (a.ev === null ? 9999 : a.ev) - (b.ev === null ? 9999 : b.ev));
    wrap.append(h('div', { class: 'ledger' }, items.map(leadRow)));
  }
  return wrap;
}

function boardCard(l) {
  const m = leadMeter(l);
  return h('a', { class: 'board-card', href: 'leads.html?lead=' + l.id, dataset: { lead: l.id } },
    h('span', { class: 'board-card-top' }, h('span', { class: 'label truncate', text: displayName(l) }), l.ev !== null ? countdown(l.ev, { size: 'row' }) : null),
    h('span', { class: 'board-card-garment', text: l.garments[0] || 'No garment yet' }),
    h('span', { class: 'board-card-foot' }, ruler({ total: m.total, filled: m.filled, blocking: m.blocking }), h('span', { class: 'mono', text: l.id })));
}

function renderBoard(list) {
  const board = h('div', { class: 'board', role: 'group', 'aria-label': 'Leads by stage' });
  STAGES.forEach((s, i) => {
    const items = list.filter(l => l.stage === i).sort((a, b) => (a.ev === null ? 9999 : a.ev) - (b.ev === null ? 9999 : b.ev));
    if (!items.length) {
      board.append(h('div', { class: 'board-rail', 'aria-label': s + ', no leads' }, h('span', { class: 'board-rail-label', text: s + '  0' })));
      return;
    }
    board.append(h('section', { class: 'board-col', 'aria-label': s + ', ' + items.length + ' leads' },
      h('header', { class: 'board-col-head' }, h('h3', { class: 'label', text: s }), h('span', { class: 'meta', text: items.length })),
      h('div', { class: 'board-cards' }, items.map(boardCard))));
  });
  const scroller = h('div', { class: 'board-scroll' }, board);
  const wrap = h('div', { class: 'fade-wrap' }, scroller);
  scrollFade(scroller, wrap);
  return wrap;
}

function draw() {
  clear(results);
  if (state === 'loading') { results.append(skeletonRows(8, { cols: 2 })); countLine.textContent = ''; return; }
  if (state === 'error') {
    results.append(banner({ tone: 'error', title: "We couldn't load your leads", body: 'Check your connection, then try again. Your leads are safe.', actions: [button({ label: 'Try again', size: 'sm', iconName: 'refresh', onClick: () => location.reload() })] }));
    countLine.textContent = ''; return;
  }
  const list = visible();
  countLine.textContent = list.length === 1 ? '1 lead' : list.length + ' leads';
  if (!list.length) {
    if (state === 'empty') {
      results.append(emptyState({ kind: 'first', title: 'No leads yet', body: 'Your first lead appears when a customer messages your WhatsApp number. You can also add one by hand.',
        actions: [button({ label: 'Add a lead', variant: 'primary', iconName: 'plus', href: 'lead-new.html' }), button({ label: 'Upload a chat export', iconName: 'upload', href: 'chats.html' })] }));
    } else if (filter === 'lost') {
      results.append(emptyState({ kind: 'cleared', title: 'No lost leads', body: 'Leads you mark lost are kept here for reference.' }));
    } else if (query) {
      results.append(emptyState({ kind: 'filtered', title: 'Nothing matches "' + query + '"', body: 'Clear the search to see all ' + num(TOTALS.leads) + ' leads.', actions: [button({ label: 'Clear search', onClick: () => { query = ''; findInput.value = ''; draw(); } })] }));
    } else {
      results.append(emptyState({ kind: 'cleared', title: 'No blocked leads', body: 'Nothing is stopping a lead from moving on. Blocked leads appear here when a gate field is empty.' }));
    }
    return;
  }
  results.append(view === 'board' ? renderBoard(list) : renderList(list));
  if (view === 'list') results.append(h('p', { class: 'page-end', text: "That's the " + list.length + ' closest. Search to find any of the other ' + num(TOTALS.leads - LEADS.length) + '.' }));
}

/* ------------------------------------------------------------- toolbar */

const findInput = h('input', { class: 'find-input', id: 'lead-find', type: 'search', placeholder: 'Find a lead', value: query, autocomplete: 'off', onInput: e => { query = e.target.value; draw(); } });
const find = h('div', { class: 'find' }, icon('search'), h('label', { class: 'sr-only', for: 'lead-find', text: 'Find a lead' }), findInput);

if (state !== 'empty') {
  main.append(h('div', { class: 'toolbar' },
    chips({
      label: 'Filter leads', value: filter, onChange: v => { filter = v; draw(); },
      items: [{ id: 'all', label: 'All' }, { id: 'blocked', label: 'Blocked' }, { id: 'mine', label: 'Mine' }, { id: 'dated', label: 'Has event date' }, { id: 'lost', label: 'Lost' }]
    }),
    find,
    h('div', { class: 'toolbar-end' },
      h('div', { class: 'sort' }, h('span', { class: 'meta', text: 'Sort' }), listbox({ id: 'lead-sort', label: 'Sort leads', options: [{ value: 'deadline', label: 'Deadline' }, { value: 'newest', label: 'Newest' }, { value: 'stage', label: 'Stage' }], value: 'deadline', size: 'sm', onChange: v => { sort = v; draw(); } })),
      segmented({ label: 'View', value: view, items: [{ id: 'list', label: 'List', iconName: 'list' }, { id: 'board', label: 'Board', iconName: 'board' }], onChange: v => { view = v; const u = new URL(location.href); u.searchParams.set('view', v); history.replaceState(null, '', u); draw(); } }))));
}
main.append(countLine, results);
draw();

const mark = on => a => a && a.setAttribute('aria-current', on ? 'true' : 'false');
wireLeadLinks(main, { onOpen: mark(true), onClose: a => { document.querySelectorAll('[data-lead][aria-current="true"]').forEach(x => x.setAttribute('aria-current', 'false')); } });
openFromUrl();
