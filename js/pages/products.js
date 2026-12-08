/* Products: the catalogue leads and orders pick from. */
import { h, icon, clear } from '../dom.js';
import { mountShell } from '../shell.js';
import { PRODUCTS, CATEGORIES, money, TOTALS } from '../data.js';
import { button, setLoading, chips, switchEl, tag, field, input, listbox, nextId, pageHeader, emptyState, skeletonRows, banner, openDrawer, togglePopover, closePopover, toast, kbd } from '../ui.js';

const { main, state } = mountShell({ current: 'products', title: 'Products' });
const products = state === 'empty' ? [] : PRODUCTS.map(p => ({ ...p }));
let filter = 'all', query = '';

/* "Sync from Shopify" is a real button. It says what it needs instead of sitting there grey. */
const syncBtn = button({ label: 'Sync from Shopify', iconName: 'refresh', onClick: () => togglePopover({
  anchor: syncBtn, label: 'Sync from Shopify', wide: true,
  content: h('div', { class: 'pop-body' },
    h('h2', { class: 'display-m', text: 'Shopify is not connected' }),
    h('p', { class: 'secondary', text: 'Syncing brings your Shopify products in, so leads can pick a garment from a catalogue instead of typing it. Ask an admin to connect the Drzyaa store first.' }),
    h('div', { class: 'row' }, button({ label: 'Got it', size: 'sm', onClick: () => { closePopover(); syncBtn.focus(); } })))
}) });
syncBtn.setAttribute('aria-haspopup', 'dialog'); syncBtn.setAttribute('aria-expanded', 'false');

main.append(pageHeader({
  title: 'Products',
  sub: 'Leads and orders pick from this list.',
  actions: [syncBtn, button({ label: 'Add product', variant: 'primary', iconName: 'plus', onClick: e => editProduct(null, e.currentTarget) })]
}));

const results = h('div', { class: 'results' });
const countLine = h('p', { class: 'meta result-count', 'aria-live': 'polite' });

function visible() {
  return products.filter(p => (filter === 'all' ? p.on : !p.on) || filter === 'every').filter(p => !query.trim() || (p.sku + ' ' + p.name + ' ' + p.category).toLowerCase().includes(query.trim().toLowerCase()));
}

function row(p) {
  const sw = switchEl({ label: (p.on ? 'Switch off ' : 'Switch on ') + p.sku, checked: p.on, onChange: v => { p.on = v; toast(p.sku + (v ? ' is on' : ' is switched off')); setTimeout(draw, 250); } });
  return h('div', { class: 'product-row', role: 'row' },
    h('span', { class: 'mono', text: p.sku }),
    h('div', { class: 'product-name' }, h('span', { class: 'label', text: p.name }), h('span', { class: 'meta', text: p.brand })),
    h('span', { class: 'secondary', text: p.category }),
    h('span', { class: 'product-price tabular', text: money(p.price) }),
    h('span', { class: 'secondary tabular', text: p.lead + ' days' }),
    h('div', { class: 'product-end' }, sw, button({ iconName: 'edit', variant: 'ghost', size: 'sm', ariaLabel: 'Edit ' + p.sku, onClick: e => editProduct(p, e.currentTarget) })));
}

function draw() {
  clear(results);
  if (state === 'loading') { results.append(skeletonRows(8, { cols: 2 })); countLine.textContent = ''; return; }
  if (state === 'error') { results.append(banner({ tone: 'error', title: "We couldn't load your products", body: 'Check your connection, then try again. Your catalogue is safe.', actions: [button({ label: 'Try again', size: 'sm', iconName: 'refresh', onClick: () => location.reload() })] })); return; }
  if (!products.length) {
    results.append(emptyState({ kind: 'first', title: 'No products yet', body: 'Add one, or sync from Shopify, so leads can pick garments instead of typing them. ' + TOTALS.leads + ' open leads currently carry typed-in garment names.',
      actions: [button({ label: 'Add product', variant: 'primary', iconName: 'plus', onClick: e => editProduct(null, e.currentTarget) }), button({ label: 'Sync from Shopify', iconName: 'refresh', onClick: () => syncBtn.click() })] }));
    countLine.textContent = ''; return;
  }
  const list = visible();
  countLine.textContent = list.length + (list.length === 1 ? ' product' : ' products');
  if (!list.length) {
    results.append(emptyState({ kind: 'filtered', title: query ? 'Nothing matches "' + query + '"' : 'No products are switched off', body: query ? 'Clear the search to see the whole catalogue.' : 'Products you switch off stay here, hidden from leads and orders.', actions: query ? [button({ label: 'Clear search', onClick: () => { query = ''; document.getElementById('product-find').value = ''; draw(); } })] : [] }));
    return;
  }
  results.append(h('div', { class: 'product-table', role: 'table', 'aria-label': 'Products' },
    h('div', { class: 'product-cols', role: 'row' }, ['SKU', 'Product', 'Category', 'Price', 'Lead time', 'On'].map(t => h('span', { role: 'columnheader', text: t }))),
    h('div', { class: 'ledger', role: 'rowgroup' }, list.map(row))),
    h('p', { class: 'page-end', text: "That's all " + list.length + (list.length === 1 ? ' product.' : ' products.') }));
}

function editProduct(p, opener) {
  const isNew = !p;
  const draft = p ? { ...p } : { sku: '', name: '', category: null, price: '', lead: '', on: true, brand: 'Drzyaa' };
  const sku = input({ id: nextId('sku'), value: draft.sku, autocomplete: 'off', onInput: e => { draft.sku = e.target.value.trim(); } });
  const name = input({ id: nextId('nm'), value: draft.name, autocomplete: 'off', onInput: e => { draft.name = e.target.value; } });
  const cat = listbox({ id: nextId('cat'), label: 'Category', options: CATEGORIES, value: draft.category, onChange: v => { draft.category = v; } });
  const price = input({ id: nextId('pr'), value: String(draft.price), inputmode: 'numeric', suffix: 'INR', onInput: e => { draft.price = e.target.value.replace(/[^\d]/g, ''); } });
  const lead = input({ id: nextId('lt'), value: String(draft.lead), inputmode: 'numeric', suffix: 'days', onInput: e => { draft.lead = e.target.value.replace(/[^\d]/g, ''); } });
  const errors = {};
  const slot = {}; const status = h('div', { class: 'stack', 'aria-live': 'polite' });
  let drawer;
  const wrap = (key, label, el, hint, id) => { const host = h('div'); slot[key] = () => { clear(host); host.append(field({ label, id: id || el.id || el.querySelector('input,button').id, control: el, hint, error: errors[key] })); }; slot[key](); return host; };
  const save = button({ label: isNew ? 'Add product' : 'Save changes', variant: 'primary', onClick: () => {
    Object.keys(errors).forEach(k => delete errors[k]);
    if (!draft.sku) errors.sku = 'Enter a SKU, like DRZ-0701.';
    else if (products.some(x => x.sku.toLowerCase() === draft.sku.toLowerCase() && x !== p)) errors.sku = 'A product with this SKU already exists. Use a different SKU.';
    if (!draft.name.trim()) errors.name = 'Enter the product name.';
    if (!draft.price) errors.price = 'Enter a price in rupees.';
    if (Object.keys(errors).length) { Object.keys(slot).forEach(k => slot[k]()); const first = Object.keys(errors)[0]; const idMap = { sku: sku, name: name, price: price }; const el = (idMap[first] || sku); (el.querySelector ? (el.querySelector('input') || el) : el).focus(); return; }
    setLoading(save, true, 'Saving');
    setTimeout(() => {
      if (state === 'error') { setLoading(save, false); clear(status); status.append(banner({ tone: 'error', title: "We couldn't save this product", body: 'Your changes are still here. Try again.' })); return; }
      const rec = { sku: draft.sku, name: draft.name.trim(), category: draft.category || 'Dress set', price: Number(draft.price), lead: Number(draft.lead) || 21, on: draft.on, brand: 'Drzyaa' };
      if (isNew) products.unshift(rec); else Object.assign(p, rec);
      drawer.close(); draw(); toast(isNew ? rec.sku + ' added' : rec.sku + ' saved');
    }, 700);
  } });
  const content = h('div', { class: 'record' },
    h('header', { class: 'record-head' }, h('div', { class: 'record-head-main' }, h('h2', { class: 'display-l', tabindex: '-1', 'data-autofocus': '', text: isNew ? 'Add a product' : 'Edit ' + p.sku }), h('p', { class: 'secondary', text: 'Leads and orders pick from this list.' })),
      h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => drawer.close() }, 'Close', kbd('Esc'))),
    h('div', { class: 'record-body' }, h('div', { class: 'record-main' }, h('form', { class: 'pane', novalidate: true, onSubmit: e => { e.preventDefault(); save.click(); } },
      wrap('sku', 'SKU', sku, 'A short code, unique to this product.'), wrap('name', 'Product name', name), wrap('cat', 'Category', cat, null, cat.querySelector('button').id),
      h('div', { class: 'form-grid' }, wrap('price', 'Price', price), wrap('lead', 'Lead time', lead, 'How long it takes to make.')),
      h('div', { class: 'switch-row' }, h('div', null, h('p', { class: 'label', text: 'On sale' }), h('p', { class: 'meta', text: 'Switched-off products are hidden from leads and orders.' })), switchEl({ label: 'On sale', checked: draft.on, onChange: v => { draft.on = v; } })), status))),
    h('footer', { class: 'record-foot' }, save, button({ label: 'Cancel', onClick: () => drawer.close() })));
  drawer = openDrawer({ label: isNew ? 'Add a product' : 'Edit ' + p.sku, content, opener, wide: false });
}

if (state !== 'empty') {
  main.append(h('div', { class: 'toolbar' },
    chips({ label: 'Show', value: filter, onChange: v => { filter = v; draw(); }, items: [{ id: 'all', label: 'On sale' }, { id: 'off', label: 'Switched off' }] }),
    h('div', { class: 'find' }, icon('search'), h('label', { class: 'sr-only', for: 'product-find', text: 'Find a product' }), h('input', { class: 'find-input', id: 'product-find', type: 'search', placeholder: 'Find a product or SKU', autocomplete: 'off', onInput: e => { query = e.target.value; draw(); } }))));
}
main.append(countLine, results);
draw();
