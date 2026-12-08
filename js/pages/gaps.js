/* Gaps: the fill-in sheet. The audit found that clearing a gap meant leaving
   the list for the lead and coming back. Here you type and press Enter. */
import { h, icon, clear } from '../dom.js';
import { mountShell } from '../shell.js';
import { LEADS, GROUPS, groupOf, leadMeter, displayName, FIELD, TOTALS } from '../data.js';
import { button, chips, segmented, countdown, ruler, tag, pageHeader, groupHeader, emptyState, skeletonRows, banner, field, nextId, toast, input } from '../ui.js';
import { fieldControl, prettyValue } from '../fields.js';
import { wireLeadLinks, openFromUrl } from '../record.js';

const { main, state } = mountShell({ current: 'gaps', title: 'Gaps' });
const num = n => Number(n).toLocaleString('en-IN');

let by = 'lead', filter = 'all', filledCount = 0;
/* The most overdue lead starts open, so the inline fill (the point of this screen) is in the first view. */
const expanded = new Set(LEADS.filter(l => l.missing.length && l.ev !== null).sort((a, b) => a.ev - b.ev).slice(0, 1).map(l => l.id));

const header = pageHeader({ title: 'Gaps', sub: 'Counting what is missing' });   // replaced straight away by paintSub()
const sub = header.querySelector('.page-sub');
const paintSub = () => { sub.textContent = state === 'empty' ? 'Every detail is filled.' : state === 'loading' ? 'Counting what is missing.' : num(TOTALS.gaps - filledCount) + ' details are missing on ' + TOTALS.leads + ' leads. Blocking ones stop a lead moving on.'; };
paintSub();
main.append(header);

const results = h('div', { class: 'results' });

function pool() {
  if (state === 'empty') return [];
  let list = LEADS.filter(l => l.missing.length);
  if (filter === 'blocking') list = list.filter(l => leadMeter(l).blocking > 0);
  if (filter === 'mine') list = list.filter(l => l.owner === 'A');   // 'A' is the signed-in Admin
  return list;
}

/* ------------------------------------------------------------- by lead */

function leadEntry(l) {
  const body = h('div', { class: 'gap-body', id: 'gb-' + l.id, hidden: !expanded.has(l.id) });
  const meter = h('span', { class: 'gap-meter' });
  const count = h('span', { class: 'gap-n meta' });
  const paintHead = () => {
    const m = leadMeter(l);
    clear(meter); meter.append(ruler({ total: m.total, filled: m.filled, blocking: m.blocking }));
    count.textContent = l.missing.length ? l.missing.length + ' missing' : 'All filled';
  };
  const head = h('button', {
    type: 'button', class: 'gap-head', 'aria-expanded': String(expanded.has(l.id)), 'aria-controls': body.id,
    onClick: () => { const open = head.getAttribute('aria-expanded') !== 'true'; head.setAttribute('aria-expanded', String(open)); body.hidden = !open; open ? expanded.add(l.id) : expanded.delete(l.id); }
  }, h('span', { class: 'gap-when' }, countdown(l.ev)),
    h('span', { class: 'gap-who' }, h('span', { class: 'label truncate', text: displayName(l) }), h('span', { class: 'mono', text: l.id })),
    meter, count, icon('chevron-down'));

  const cells = h('div', { class: 'gap-fields' });
  l.missing.slice().forEach(k => {
    const f = FIELD[k]; const cell = h('div', { class: 'gap-cell' }); const id = nextId('gc');
    const edit = () => {
      clear(cell);
      const control = f.byStitch ? input({ id, value: 'Filled by Stitch', disabled: true }) : fieldControl(k, { id, size: 'sm', onCommit: v => commit(v) });
      cell.append(field({ label: f.label, id, status: f.level === 'gate' ? 'blocks Won' : 'needed', statusLevel: f.level === 'gate' ? 'gate' : 'plain', control }));
    };
    const commit = v => {
      l.missing = l.missing.filter(x => x !== k); filledCount++; paintSub(); paintHead();
      clear(cell);
      cell.dataset.state = 'saved';
      cell.append(icon('check'), h('span', { class: 'label', text: f.label }), h('span', { class: 'fill-value', text: prettyValue(k, v) }),
        button({ label: 'Undo', variant: 'ghost', size: 'sm', iconName: 'undo', onClick: () => { l.missing.push(k); filledCount--; delete cell.dataset.state; paintSub(); paintHead(); edit(); } }));
      const next = cell.nextElementSibling; const c = next && next.querySelector('input:not([disabled]),textarea,button.listbox-trigger'); if (c) c.focus();
    };
    edit(); cells.append(cell);
  });
  body.append(cells, h('div', { class: 'gap-foot' }, h('span', { class: 'meta', text: 'Type a value and press Enter to save it.' }), h('a', { href: 'leads.html?lead=' + l.id, dataset: { lead: l.id }, text: 'Open the full record' })));
  paintHead();
  return h('article', { class: 'gap-lead' }, head, body);
}

function renderByLead(list) {
  const wrap = h('div', { class: 'gap-list' });
  GROUPS.forEach(g => {
    const items = list.filter(l => groupOf(l.ev) === g.key).sort((a, b) => (a.ev === null ? 9999 : a.ev) - (b.ev === null ? 9999 : b.ev));
    if (!items.length) return;
    wrap.append(groupHeader({ label: g.label, count: items.length, tone: g.key === 'overdue' ? 'late' : null }), h('div', { class: 'ledger' }, items.map(leadEntry)));
  });
  return wrap;
}

/* ------------------------------------------------------------ by field */

function renderByField(list) {
  const map = new Map();
  list.forEach(l => l.missing.forEach(k => { if (!map.has(k)) map.set(k, []); map.get(k).push(l); }));
  const keys = [...map.keys()].sort((a, b) => map.get(b).length - map.get(a).length);
  const wrap = h('div', { class: 'gap-list' });
  keys.forEach(k => {
    const f = FIELD[k]; const leads = map.get(k); const selected = new Set(leads.map(l => l.id)); let value = '';
    const apply = button({ label: 'Apply to ' + leads.length + ' selected', variant: 'primary', size: 'sm', disabled: true });
    const sync = () => { apply.textContent = ''; apply.append(h('span', { class: 'btn-label', text: 'Apply to ' + selected.size + ' selected' })); apply.disabled = !value || !selected.size; };
    const id = nextId('bf');
    const control = f.byStitch ? null : fieldControl(k, { id, size: 'sm', onCommit: v => { value = v; sync(); } });
    apply.addEventListener('click', () => {
      leads.filter(l => selected.has(l.id)).forEach(l => { l.missing = l.missing.filter(x => x !== k); filledCount++; });
      toast(f.label + ' set on ' + selected.size + (selected.size === 1 ? ' lead' : ' leads')); paintSub(); draw();
    });
    wrap.append(groupHeader({ label: f.label, count: leads.length + (leads.length === 1 ? ' lead' : ' leads') }),
      h('div', { class: 'bulk' },
        f.byStitch
          ? h('p', { class: 'secondary', text: 'Stitch fills this in when you record a payment, so it cannot be set in bulk.' })
          : h('div', { class: 'bulk-set' }, field({ label: 'Set ' + f.label.toLowerCase() + ' for the selected leads', id, control }), apply),
        h('ul', { class: 'bulk-leads' }, leads.slice(0, 12).map(l => {
          const cid = nextId('bl');
          return h('li', null, h('input', { type: 'checkbox', id: cid, checked: true, onChange: e => { e.target.checked ? selected.add(l.id) : selected.delete(l.id); sync(); } }),
            h('label', { for: cid }, h('span', { class: 'label', text: displayName(l) }), h('span', { class: 'mono', text: l.id })),
            countdown(l.ev, { size: 'row' }));
        }))));
    if (!f.byStitch) { const w = wrap.lastElementChild.querySelector('.bulk-set'); sync(); }
  });
  return wrap;
}

/* --------------------------------------------------------------- toolbar */

function draw() {
  clear(results);
  if (state === 'loading') { results.append(skeletonRows(7, { cols: 2 })); return; }
  if (state === 'error') {
    results.append(banner({ tone: 'error', title: "We couldn't load your gaps", body: 'Check your connection, then try again. Nothing was changed.', actions: [button({ label: 'Try again', size: 'sm', iconName: 'refresh', onClick: () => location.reload() })] }));
    return;
  }
  const list = pool();
  if (!list.length) {
    results.append(emptyState({ kind: 'cleared', title: filter === 'blocking' ? 'Nothing is blocking a lead' : 'Every detail is filled', body: filter === 'blocking' ? 'Blocking gaps appear here when a gate field, like the advance amount, is empty.' : 'New gaps appear here when a lead moves to a stage that asks for more.' }));
    return;
  }
  results.append(by === 'lead' ? renderByLead(list) : renderByField(list));
  results.append(h('p', { class: 'page-end', text: 'That is every gap on the ' + list.length + ' closest leads.' }));
}

if (state !== 'empty') {
  main.append(h('div', { class: 'toolbar' },
    segmented({ label: 'Group by', value: by, items: [{ id: 'lead', label: 'By lead', iconName: 'leads' }, { id: 'field', label: 'By field', iconName: 'list' }], onChange: v => { by = v; draw(); } }),
    chips({ label: 'Show', value: filter, onChange: v => { filter = v; draw(); }, items: [{ id: 'all', label: 'All', count: LEADS.filter(l => l.missing.length).length }, { id: 'blocking', label: 'Blocking', count: LEADS.filter(l => leadMeter(l).blocking > 0).length }, { id: 'mine', label: 'Mine', count: LEADS.filter(l => l.missing.length && l.owner === 'A').length }] }),
    h('div', { class: 'toolbar-end' },
      button({ label: 'Expand all', size: 'sm', onClick: () => { by = 'lead'; pool().forEach(l => expanded.add(l.id)); draw(); } }),
      button({ label: 'Collapse all', size: 'sm', variant: 'ghost', onClick: () => { expanded.clear(); draw(); } }))));
}
main.append(results);
draw();
wireLeadLinks(main);
openFromUrl();
