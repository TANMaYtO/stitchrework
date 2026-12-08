/* Orders: eight fixed stages grouped into three phases. Empty columns fold into
   a narrow rail so the populated ones fit without a sideways scroll. */
import { h, icon, clear, param } from '../dom.js';
import { mountShell } from '../shell.js';
import { ORDERS, ORDER, ORDER_STAGES, ORDER_PHASES, GROUPS, groupOf, balanceOf, money, fmtDay, fmtWeekdayDay, toneOf } from '../data.js';
import { button, segmented, countdown, thread, tag, pageHeader, groupHeader, emptyState, skeletonRows, banner, scrollFade, stitch, openDrawer, toast, copyButton, kbd } from '../ui.js';

const { main, state } = mountShell({ current: 'orders', title: 'Orders' });
let view = param('view') === 'board' ? 'board' : 'ledger';
let query = '';

main.append(pageHeader({ title: 'Orders', sub: 'An order opens when a lead reaches Won. Eight stages, the same for every brand.' }));

const results = h('div', { class: 'results' });

/* Colour means "do something". Only an order still waiting for its advance gets a tag; a
   balance or a paid order is plain text, so a screen full of orders is not a screen of warnings. */
const payTag = o => {
  const bal = balanceOf(o);
  if (o.advance === 0) return tag('Awaiting advance', { tone: 'late', iconName: 'clock' });
  if (bal === 0) return h('span', { class: 'pay-text meta' }, icon('check'), 'Paid in full');
  return h('span', { class: 'pay-text meta' }, 'Balance ', h('span', { class: 'mono', text: money(bal) }));
};
const shipNode = o => o.stage >= 6 ? tag('Shipped', { tone: 'ok', iconName: 'dispatch' }) : countdown(o.ship, { size: 'row' });
const visible = () => (state === 'empty' ? [] : ORDERS.filter(o => !query.trim() || (o.id + ' ' + o.customer + ' ' + o.garment).toLowerCase().includes(query.trim().toLowerCase())));

function card(o) {
  return h('a', { class: 'order-card', href: 'orders.html?order=' + o.id, dataset: { order: o.id } },
    h('span', { class: 'order-card-top' }, h('span', { class: 'mono', text: o.id }), payTag(o)),
    h('span', { class: 'label', text: o.customer }),
    h('span', { class: 'board-card-garment', text: o.garment }),
    h('span', { class: 'order-card-foot' }, shipNode(o), thread({ steps: ORDER_STAGES, current: o.stage, compact: true })));
}

function renderBoard(list) {
  const board = h('div', { class: 'phase-board', role: 'group', 'aria-label': 'Orders by stage' });
  ORDER_PHASES.forEach(ph => {
    const stages = ORDER_STAGES.map((s, i) => ({ s, i })).filter(c => c.i >= ph.from && c.i <= ph.to);
    const n = list.filter(o => o.stage >= ph.from && o.stage <= ph.to).length;
    const cols = h('div', { class: 'phase-cols' });
    stages.forEach(({ s, i }) => {
      const items = list.filter(o => o.stage === i);
      if (!items.length) { cols.append(h('div', { class: 'board-rail', 'aria-label': s + ', no orders' }, h('span', { class: 'board-rail-label', text: s + '  0' }))); return; }
      cols.append(h('section', { class: 'order-col', 'aria-label': s + ', ' + items.length + ' orders' },
        h('header', { class: 'board-col-head' }, h('h3', { class: 'label', text: s }), h('span', { class: 'meta', text: items.length })),
        h('div', { class: 'board-cards' }, items.map(card))));
    });
    board.append(h('section', { class: 'phase' }, h('header', { class: 'phase-head' }, h('h2', { class: 'group-title' }, ph.label, h('span', { class: 'group-count', text: n })), stitch()), cols));
  });
  const scroller = h('div', { class: 'board-scroll' }, board);
  const wrap = h('div', { class: 'fade-wrap' }, scroller);
  scrollFade(scroller, wrap);
  return wrap;
}

function orderRow(o) {
  return h('a', { class: 'order-row', href: 'orders.html?order=' + o.id, dataset: { order: o.id } },
    h('div', { class: 'order-when' }, o.stage >= 6 ? h('span', { class: 'meta', text: 'Shipped' }) : countdown(o.ship)),
    h('div', { class: 'order-who' },
      h('span', { class: 'order-name truncate', title: o.customer, text: o.customer }),
      h('span', { class: 'mono', text: o.id })),
    h('div', { class: 'order-garment' }, h('span', { class: 'truncate', title: o.garment, text: o.garment })),
    h('div', { class: 'order-stage' }, h('span', { class: 'meta', text: ORDER_STAGES[o.stage] }), thread({ steps: ORDER_STAGES, current: o.stage, compact: true })),
    h('div', { class: 'order-pay' }, payTag(o)));
}

/* The default view: a ledger grouped by when each order has to ship, like Leads, so the
   deadline numeral is where the eye lands. Shipped orders drop to their own quiet group. */
function renderLedger(list) {
  const wrap = h('div', { class: 'order-table' },
    h('div', { class: 'order-cols', 'aria-hidden': 'true' }, ['Ship by', 'Customer', 'Garment', 'Stage', 'Payment'].map(t => h('span', { text: t }))));
  const open = list.filter(o => o.stage < 6);
  GROUPS.forEach(g => {
    const items = open.filter(o => groupOf(o.ship) === g.key).sort((a, b) => a.ship - b.ship);
    if (!items.length) return;
    wrap.append(groupHeader({ label: g.label, count: items.length, tone: g.key === 'overdue' ? 'late' : null }), h('div', { class: 'ledger' }, items.map(orderRow)));
  });
  const done = list.filter(o => o.stage >= 6);
  if (done.length) wrap.append(groupHeader({ label: 'Shipped', count: done.length }), h('div', { class: 'ledger' }, done.map(orderRow)));
  return wrap;
}

/* ------------------------------------------------------- the order record */

function openOrder(id, opener) {
  const o = ORDER[id]; if (!o) return;
  const u = new URL(location.href); u.searchParams.set('order', id); history.replaceState(null, '', u);
  let drawer;
  const next = ORDER_STAGES[o.stage + 1];
  const line = (a, b) => h('div', { class: 'ledger-line' }, h('dt', { text: a }), h('dd', null, b));
  const content = h('div', { class: 'record' },
    h('header', { class: 'record-head' },
      h('div', { class: 'record-head-main' },
        h('div', { class: 'record-ids' }, h('span', { class: 'mono', text: o.id }), tag(o.brand, { tone: 'plain' }), payTag(o)),
        h('h2', { class: 'display-l record-name', tabindex: '-1', 'data-autofocus': '', text: o.customer }),
        h('p', { class: 'record-sub secondary', text: o.garment })),
      h('div', { class: 'record-when' }, o.stage >= 6 ? tag('Shipped', { tone: 'ok', iconName: 'dispatch' }) : countdown(o.ship, { size: 'l' }), h('span', { class: 'meta', text: 'Ship by ' + fmtDay(o.ship) })),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => drawer.close() }, 'Close', kbd('Esc'))),
    h('div', { class: 'record-thread' }, thread({ steps: ORDER_STAGES, current: o.stage })),
    h('div', { class: 'record-body' }, h('div', { class: 'record-main' }, h('div', { class: 'pane' },
      h('section', { class: 'order-sec' }, h('h3', { class: 'display-m', text: 'Payments' }),
        h('dl', { class: 'ledger-lines' }, line('Order total', h('span', { class: 'numeral-l', text: money(o.total) })), line('Advance received', h('span', { class: 'numeral-l', text: money(o.advance) })), line('Balance to collect', h('span', { class: 'numeral-l', text: money(balanceOf(o)) })))),
      h('section', { class: 'order-sec' }, h('h3', { class: 'display-m', text: 'Dispatch' }),
        o.stage >= 6
          ? h('div', { class: 'stack' }, h('p', { text: o.id === 'ORD-0001' ? 'Handed to Delhivery on ' + fmtWeekdayDay(0) + '.' : 'Handed to DHL Express on ' + fmtWeekdayDay(0) + '.' }), h('div', { class: 'row' }, h('span', { class: 'mono', text: o.id === 'ORD-0001' ? 'DLV7720918344' : 'DHL5521043377' }), copyButton(o.id === 'ORD-0001' ? 'DLV7720918344' : 'DHL5521043377', 'AWB number')))
          : h('p', { class: 'secondary', text: 'Not dispatched yet. A dispatch is created when the order is ready to ship.' })),
      h('section', { class: 'order-sec' }, h('h3', { class: 'display-m', text: 'History' }),
        h('ul', { class: 'timeline' }, [['Order opened by Admin', fmtDay(o.ordered)], ['Spec locked', o.stage >= 1 ? fmtDay(o.ordered + 2) : 'Not yet'], ['Measurements confirmed', o.stage >= 3 ? fmtDay(o.ordered + 6) : 'Not yet']].map(([t, w]) => h('li', null, h('span', { text: t }), h('span', { class: 'meta', text: w }))))))),
    ),
    h('footer', { class: 'record-foot' },
      next ? button({ label: 'Move to ' + next, variant: 'primary', onClick: () => { o.stage += 1; toast(o.id + ' moved to ' + ORDER_STAGES[o.stage]); drawer.close(); } }) : null,
      button({ label: 'Close', onClick: () => drawer.close() })));
  drawer = openDrawer({ label: 'Order ' + id + ', ' + o.customer, content, opener, onClose: () => { const x = new URL(location.href); x.searchParams.delete('order'); history.replaceState(null, '', x); draw(); const back = results.querySelector('[data-order="' + id + '"]'); if (back) back.focus(); /* the redraw replaced the opener */ } });
}

/* ----------------------------------------------------------------- draw */

function draw() {
  clear(results);
  if (state === 'loading') { results.append(skeletonRows(6, { cols: 2 })); return; }
  if (state === 'error') { results.append(banner({ tone: 'error', title: "We couldn't load your orders", body: 'Check your connection, then try again. Nothing was changed.', actions: [button({ label: 'Try again', size: 'sm', iconName: 'refresh', onClick: () => location.reload() })] })); return; }
  const list = visible();
  if (!list.length) {
    const box = emptyState({ kind: 'first', title: query ? 'No order matches "' + query + '"' : 'No orders yet', body: query ? 'Clear the search to see every order.' : 'An order opens the moment a lead reaches Won. This is the path it will take.', actions: query ? [button({ label: 'Clear search', onClick: () => { query = ''; draw(); } })] : [button({ label: 'See leads close to Won', variant: 'primary', href: 'leads.html?view=board' })] });
    if (!query) box.insertBefore(h('div', { class: 'empty-thread' }, thread({ steps: ORDER_STAGES, current: -1, label: 'The eight order stages' })), box.querySelector('.empty-actions'));
    results.append(box); return;
  }
  results.append(view === 'board' ? renderBoard(list) : renderLedger(list));
  results.append(h('p', { class: 'page-end', text: list.length + (list.length === 1 ? ' order' : ' orders') + ' in progress.' }));
}

if (state !== 'empty') {
  main.append(h('div', { class: 'toolbar' },
    h('div', { class: 'find' }, icon('search'), h('label', { class: 'sr-only', for: 'order-find', text: 'Find an order' }), h('input', { class: 'find-input', id: 'order-find', type: 'search', placeholder: 'Find an order', autocomplete: 'off', onInput: e => { query = e.target.value; draw(); } })),
    h('div', { class: 'toolbar-end' }, segmented({ label: 'View', value: view, items: [{ id: 'ledger', label: 'Ledger', iconName: 'list' }, { id: 'board', label: 'Board', iconName: 'board' }], onChange: v => { view = v; draw(); } }))));
}
main.append(results);
draw();
main.addEventListener('click', e => {
  const a = e.target.closest('a[data-order]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault(); openOrder(a.dataset.order, a);
});
const want = param('order'); if (want) openOrder(want);
