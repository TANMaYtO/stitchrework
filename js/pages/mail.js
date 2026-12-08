/* E-mails: an internal log. Alert mails lead with a plain sentence and keep the
   provider's raw message behind "Technical details". */
import { h, icon, clear } from '../dom.js';
import { mountShell } from '../shell.js';
import { MAILS, AI_NOTICES, MAIL_KINDS } from '../data.js';
import { button, setLoading, chips, listbox, tag, pageHeader, emptyState, skeletonRows, banner, details, toast } from '../ui.js';

const { main, state } = mountShell({ current: 'mail', title: 'E-mails' });
const mails = state === 'empty' ? [] : MAILS.map(m => ({ ...m }));
let filter = 'all', kind = 'all';
const open = new Set();

main.append(pageHeader({ title: 'E-mails', sub: 'The most recent e-mails to the brand teams. Customers are never e-mailed.' }));
const results = h('div', { class: 'results' });
const countLine = h('p', { class: 'meta result-count', 'aria-live': 'polite' });

const statusTag = m => m.status === 'Sent' ? tag('Sent', { tone: 'ok', iconName: 'check' }) : m.status === 'Failed' ? tag("Couldn't send", { tone: 'late', iconName: 'alert' }) : tag('Waiting', { tone: 'due', iconName: 'clock' });

function bodyOf(m) {
  const kids = [];
  if (m.notice) {
    const n = AI_NOTICES.find(x => x.id === m.notice);
    kids.push(h('p', { text: n.body }), details('Technical details', n.raw));
  } else kids.push(h('p', { text: m.body }));
  if (m.status === 'Failed') {
    const retry = button({ label: 'Retry', size: 'sm', iconName: 'refresh', onClick: () => { setLoading(retry, true, 'Sending'); setTimeout(() => { m.status = 'Sent'; toast('E-mail sent'); draw(); }, 900); } });
    kids.push(banner({ tone: 'error', title: "We couldn't send this e-mail", body: 'The mail server did not accept it. Retrying usually works.', actions: [retry] }));
  }
  return h('div', { class: 'mail-body' }, kids);
}

function row(m) {
  const body = h('div', { class: 'mail-detail', id: 'mb-' + m.id, hidden: !open.has(m.id) }, bodyOf(m));
  const head = h('button', { type: 'button', class: 'mail-head', 'aria-expanded': String(open.has(m.id)), 'aria-controls': body.id,
    onClick: () => { const o = head.getAttribute('aria-expanded') !== 'true'; head.setAttribute('aria-expanded', String(o)); body.hidden = !o; o ? open.add(m.id) : open.delete(m.id); } },
    h('span', { class: 'meta tabular mail-when', text: m.when }),
    h('span', { class: 'mail-subject' }, h('span', { class: 'label', text: m.subject }), h('span', { class: 'meta', text: 'To ' + m.to })),
    h('span', { class: 'secondary mail-about', text: m.about || '' }),
    statusTag(m), icon('chevron-down'));
  return h('article', { class: 'mail-row' }, head, body);
}

function draw() {
  clear(results);
  if (state === 'loading') { results.append(skeletonRows(6, { cols: 2 })); countLine.textContent = ''; return; }
  if (state === 'error') { results.append(banner({ tone: 'error', title: "We couldn't load the e-mail log", body: 'Check your connection, then try again.', actions: [button({ label: 'Try again', size: 'sm', iconName: 'refresh', onClick: () => location.reload() })] })); return; }
  if (!mails.length) { results.append(emptyState({ kind: 'first', title: 'No e-mails yet', body: 'Brand teams get an e-mail when an order opens, a payment is due, or the AI needs attention.' })); countLine.textContent = ''; return; }
  const list = mails.filter(m => (filter === 'all' || m.status.toLowerCase() === filter) && (kind === 'all' || m.kind === kind));
  countLine.textContent = list.length + (list.length === 1 ? ' e-mail' : ' e-mails');
  if (!list.length) { results.append(emptyState({ kind: 'cleared', title: filter === 'failed' ? 'No failed e-mails' : 'Nothing matches', body: filter === 'failed' ? 'Everything that was sent arrived at the mail server.' : 'Try a different filter or kind of mail.' })); return; }
  results.append(h('div', { class: 'mail-cols', 'aria-hidden': 'true' }, ['When', 'Subject', 'About', 'Status', ''].map(t => h('span', { text: t }))), h('div', { class: 'ledger' }, list.map(row)),
    h('p', { class: 'page-end', text: "That's the " + list.length + ' most recent.' }));
}

if (state !== 'empty') {
  const refresh = button({ label: 'Refresh', size: 'sm', iconName: 'refresh', onClick: () => { setLoading(refresh, true, 'Refreshing'); setTimeout(() => { setLoading(refresh, false); toast('Up to date'); }, 700); } });
  main.append(h('div', { class: 'toolbar' },
    chips({ label: 'Status', value: filter, onChange: v => { filter = v; draw(); }, items: [{ id: 'all', label: 'All' }, { id: 'failed', label: 'Failed' }, { id: 'waiting', label: 'Waiting' }, { id: 'sent', label: 'Sent' }] }),
    h('div', { class: 'sort' }, h('span', { class: 'meta', text: 'Kind' }), h('div', { class: 'kind-box' }, listbox({ id: 'mail-kind', label: 'Kind of mail', options: [{ value: 'all', label: 'Every kind of mail' }].concat(MAIL_KINDS.map(k => ({ value: k, label: k }))), value: 'all', size: 'sm', onChange: v => { kind = v; draw(); } }))),
    h('div', { class: 'toolbar-end' }, refresh)));
}
main.append(countLine, results);
draw();
