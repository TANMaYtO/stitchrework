/* Dispatches: the week as a tape. Three figures, then two ledgers. */
import { h, icon, clear } from '../dom.js';
import { mountShell } from '../shell.js';
import { SHIPMENTS, CORRECTIONS, ORDER, addDays, fmtDay, fmtWeekday, fmtWeekdayDay } from '../data.js';
import { button, segmented, tag, pageHeader, emptyState, skeletonRows, banner, copyButton, groupHeader } from '../ui.js';

const { main, state } = mountShell({ current: 'dispatches', title: 'Dispatches' });
let week = 0;

const header = pageHeader({ title: 'Dispatches', sub: 'Loading the week' });
const sub = header.querySelector('.page-sub');
main.append(header);

const results = h('div', { class: 'results' });
const weekStart = () => week * 7;                       // today is a Monday
const weekNo = () => 50 + week;
const label = () => 'Week ' + weekNo() + ', ' + fmtDay(weekStart()) + ' to ' + fmtDay(weekStart() + 6) + ' ' + addDays(weekStart() + 6).getFullYear();

function dataFor() {
  if (state === 'empty' || week !== 0) return { ships: [], fixes: [] };
  return { ships: SHIPMENTS, fixes: CORRECTIONS };
}

function figure(n, word, tone) {
  return h('div', { class: 'week-figure', dataset: { tone: tone || 'none' } }, h('span', { class: 'numeral-xl', text: n }), h('span', { class: 'secondary', text: word }));
}

function weekTape(ships) {
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => weekStart() + i);
  return h('div', { class: 'week-tape', role: 'group', 'aria-label': 'Shipments by day' }, days.map(d => {
    const here = ships.filter(s => s.day === d);
    return h('div', { class: 'week-day', dataset: { today: String(d === 0), weekend: String(addDays(d).getDay() % 6 === 0) } },
      h('span', { class: 'week-day-name', text: fmtWeekday(d) }),
      h('span', { class: 'numeral week-day-n', text: addDays(d).getDate() }),
      h('span', { class: 'week-rail', 'aria-hidden': 'true' }),
      here.length
        ? h('span', { class: 'week-pins', 'aria-label': here.length + (here.length === 1 ? ' shipment' : ' shipments') }, here.map(s => h('span', { class: 'week-pin', dataset: { late: String(s.late) }, 'aria-hidden': 'true' })), h('span', { class: 'meta', text: here.length + (here.length === 1 ? ' shipped' : ' shipped') }))
        : (d > 0 ? h('span', { class: 'sr-only', text: 'Nothing shipped yet' }) : h('span', { class: 'meta tertiary', text: 'Nothing shipped' })));
  }));
}

function shipRow(s) {
  const o = ORDER[s.order];
  return h('div', { class: 'ship-row' },
    h('a', { class: 'mono ship-order', href: 'orders.html?order=' + s.order, text: s.order }),
    h('span', { class: 'secondary', text: s.brand }),
    h('span', { class: 'secondary', text: s.parcel }),
    h('span', { text: s.courier }),
    h('span', { class: 'ship-awb' }, h('span', { class: 'mono', text: s.awb }), copyButton(s.awb, 'AWB number')),
    h('span', { class: 'secondary tabular', text: fmtWeekdayDay(s.day) + ', ' + s.time }),
    h('span', { class: 'ship-status' }, s.late ? tag('Late', { tone: 'late', iconName: 'clock' }) : null, tag(s.status, { tone: 'plain' })));
}

function draw() {
  sub.textContent = label();
  clear(results);
  if (state === 'loading') { results.append(skeletonRows(5, { cols: 2 })); return; }
  if (state === 'error') { results.append(banner({ tone: 'error', title: "We couldn't load this week", body: 'Check your connection, then try again.', actions: [button({ label: 'Try again', size: 'sm', iconName: 'refresh', onClick: () => location.reload() })] })); return; }
  const { ships, fixes } = dataFor();
  const late = ships.filter(s => s.late).length;
  results.append(
    h('div', { class: 'week-figures' }, figure(ships.length, 'shipped'), figure(late, 'late', late ? 'late' : null), figure(fixes.length, fixes.length === 1 ? 'correction' : 'corrections')),
    h('p', { class: 'meta', text: 'Late means shipped after the promised ship date. A correction records any change made after dispatch.' }),
    weekTape(ships),
    groupHeader({ label: 'Shipments', count: ships.length }),
    ships.length
      ? h('div', { class: 'ship-table' }, h('div', { class: 'ship-cols', 'aria-hidden': 'true' }, ['Order', 'Brand', 'Parcel', 'Courier', 'AWB', 'Shipped', 'Status'].map(t => h('span', { text: t }))), h('div', { class: 'ledger' }, ships.map(shipRow)))
      : emptyState({ kind: week === 0 ? 'first' : 'cleared', title: 'Nothing shipped this week', body: "Orders reach this list once they're marked Dispatched." }),
    groupHeader({ label: 'Corrections this week', count: fixes.length }),
    fixes.length
      ? h('div', { class: 'ledger' }, fixes.map(f => h('div', { class: 'fix-row' }, h('span', { class: 'secondary tabular', text: f.when }), h('a', { class: 'mono', href: 'orders.html?order=' + f.order, text: f.order }), h('span', { class: 'label', text: f.what }), h('span', { class: 'secondary', text: f.why }), h('span', { class: 'meta', text: 'by ' + f.by }))))
      : emptyState({ kind: 'cleared', title: 'No corrections this week', body: 'A correction records any change made after dispatch, like a courier swap or an address fix.' }),
    h('p', { class: 'page-end', text: 'End of ' + label().split(',')[0].toLowerCase() + '.' }));
}

main.append(h('div', { class: 'toolbar' }, h('div', { class: 'toolbar-end week-nav' },
  button({ label: 'Previous', iconName: 'chevron-left', size: 'sm', onClick: () => { week -= 1; draw(); } }),
  button({ label: 'This week', size: 'sm', onClick: () => { week = 0; draw(); } }),
  button({ label: 'Next', trailingIcon: 'chevron-right', size: 'sm', onClick: () => { week += 1; draw(); } }))), results);
draw();
