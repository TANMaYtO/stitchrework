/* The design system, rendered from the same CSS the screens use. This is where
   states that need a pointer (hover, focus, active) can be tried by hand. */
import { h, icon, clear } from '../dom.js';
import { mountShell } from '../shell.js';
import { button, setLoading, chips, segmented, tag, ruler, countdown, thread, tabs, field, input, textarea, listbox, switchEl, banner, emptyState, skeletonRows, pageHeader, groupHeader, openDialog, confirmDialog, openDrawer, toast, details, kbd } from '../ui.js';

const { main } = mountShell({ current: 'system', title: 'Design system' });
main.append(pageHeader({ eyebrow: 'Workroom', title: 'Design system', sub: 'Tokens and components, drawn from the same CSS as every screen. Hover, focus and press states are live: try them here.' }));

const section = (title, note, ...kids) => h('section', { class: 'sys-sec' }, groupHeader({ label: title, count: '' }), note ? h('p', { class: 'secondary sys-note', text: note }) : null, ...kids);

/* colour: ramps are read from the token source itself */
const colour = h('div', { class: 'sys-colour' }, h('p', { class: 'secondary', text: 'Loading palette' }));
fetch('tokens/colors.json').then(r => r.json()).then(t => {
  clear(colour);
  Object.entries(t.primitive).forEach(([name, ramp]) => colour.append(h('div', { class: 'ramp' }, h('p', { class: 'label', text: name }),
    h('div', { class: 'ramp-row' }, Object.entries(ramp).map(([step, v]) => {
      const hex = v.$value; return h('div', { class: 'swatch' }, h('span', { class: 'swatch-chip', style: { '--c': hex } }), h('span', { class: 'meta', text: step }));
    })))));
}).catch(() => { clear(colour); colour.append(h('p', { class: 'secondary', text: 'The token file could not be read.' })); });

const semantic = ['--color-surface-page', '--color-surface-raised', '--color-surface-sunken', '--color-text-primary', '--color-text-secondary', '--color-text-tertiary', '--color-border-default', '--color-border-strong', '--color-action-primary', '--color-feedback-warning', '--color-feedback-error', '--color-brand-lime', '--color-rail-bg'];
const semNodes = h('div', { class: 'ramp-row' }, semantic.map(n => h('div', { class: 'swatch swatch-wide' }, h('span', { class: 'swatch-chip', style: { '--c': 'var(' + n + ')' } }), h('span', { class: 'meta', text: n.replace('--color-', '') }))));

/* type */
const type = h('div', { class: 'specimens' }, [
  ['display', 'Display, 48 on 1.1', 'Every enquiry, cut to measure'],
  ['display-l', 'Record name, 36', 'Maria Fernanda de Albuquerque Santos'],
  ['display-m', 'Section title, 24', 'Five details to fill'],
  ['numeral-xl', 'Numeral, 48 lining and tabular', '4,178  12  ₹1,43,550'],
  ['quote', 'Evidence quote, 18 italic', '“without dupatta is Rs. 17,700/-”'],
  ['', 'Body, 14 on 1.5', 'Fill them here. Nothing is required to save.'],
  ['label', 'Label, 14 medium', 'Lead source'],
  ['meta', 'Meta, 12', 'Opened 12 days ago, owned by Admin'],
  ['mono', 'Identifier, JetBrains Mono 12', 'LD-1079  ORD-0003  DLV7720918344']
].map(([cls, name, text]) => h('div', { class: 'specimen' }, h('span', { class: 'meta', text: name }), h('p', { class: cls, text }))));

/* components */
const btnMatrix = h('div', { class: 'btn-matrix' }, ['primary', 'secondary', 'ghost', 'danger'].map(v => {
  const loading = button({ label: 'Saving', variant: v }); setLoading(loading, true);
  return h('div', { class: 'btn-col' }, h('p', { class: 'meta', text: v }), button({ label: 'Default', variant: v }), button({ label: 'Disabled', variant: v, disabled: true }), loading, button({ label: 'Small', variant: v, size: 'sm', iconName: 'plus' }));
}));

const fieldDemo = h('div', { class: 'form-grid' },
  field({ label: 'Default', id: 'sx1', control: input({ id: 'sx1', placeholder: 'Placeholder text' }), hint: 'A hint sets expectations before an error.' }),
  field({ label: 'With an error', id: 'sx2', control: input({ id: 'sx2', value: 'abc' }), error: 'Enter a number with its country code, like +91 98111 15326.' }),
  field({ label: 'Disabled', id: 'sx3', control: input({ id: 'sx3', value: 'Filled by Stitch', disabled: true }) }),
  field({ label: 'Listbox', id: 'sx4', control: listbox({ id: 'sx4', label: 'Lead source', options: ['Instagram', 'WhatsApp', 'Website', 'Referral'], value: null }) }),
  field({ label: 'With a unit', id: 'sx5', control: input({ id: 'sx5', value: '34', suffix: 'in' }) }),
  field({ label: 'Long text', id: 'sx6', control: textarea({ id: 'sx6', placeholder: 'Notes' }) }));

const parts = h('div', { class: 'sys-parts' },
  h('div', { class: 'sys-row' }, h('span', { class: 'meta', text: 'Chips' }), chips({ label: 'Demo', items: [{ id: 'a', label: 'All', count: 36 }, { id: 'b', label: 'Blocked', count: 3 }, { id: 'c', label: 'Mine' }], value: 'a' })),
  h('div', { class: 'sys-row' }, h('span', { class: 'meta', text: 'Segmented' }), segmented({ label: 'Demo', items: [{ id: 'l', label: 'List', iconName: 'list' }, { id: 'b', label: 'Board', iconName: 'board' }], value: 'l' })),
  h('div', { class: 'sys-row' }, h('span', { class: 'meta', text: 'Tags' }), tag('Neutral'), tag('On time', { tone: 'ok', iconName: 'check' }), tag('Due soon', { tone: 'due', iconName: 'clock' }), tag('Overdue', { tone: 'late', iconName: 'alert' }), tag('Plain', { tone: 'plain' })),
  h('div', { class: 'sys-row' }, h('span', { class: 'meta', text: 'Ruler meter' }), ruler({ total: 8, filled: 8 }), ruler({ total: 8, filled: 5 }), ruler({ total: 8, filled: 3, blocking: 2 }), ruler({ total: 13, filled: 0 })),
  h('div', { class: 'sys-row' }, h('span', { class: 'meta', text: 'Countdown' }), countdown(-3), countdown(0), countdown(4), countdown(17), countdown(null)),
  h('div', { class: 'sys-row sys-thread' }, h('span', { class: 'meta', text: 'Thread' }), thread({ steps: ['New', 'Qualifying', 'Customising', 'Quoted', 'Awaiting payment', 'Won'], current: 2 })),
  h('div', { class: 'sys-row' }, h('span', { class: 'meta', text: 'Switch' }), switchEl({ label: 'Demo off', checked: false }), switchEl({ label: 'Demo on', checked: true })),
  h('div', { class: 'sys-row' }, h('span', { class: 'meta', text: 'Keys' }), kbd('/'), kbd('N'), kbd('Esc')));

const tabDemo = tabs({ label: 'Demo tabs', value: 'a', items: [{ id: 'a', label: 'To fill', count: 5, panel: h('p', { class: 'secondary', text: 'The active tab carries a running stitch.' }) }, { id: 'b', label: 'All fields', count: 57, panel: h('p', { class: 'secondary', text: 'Arrow keys, Home and End move between tabs.' }) }, { id: 'c', label: 'Money', panel: h('p', { class: 'secondary', text: 'Tabs are real tabs, not links.' }) }] });

const banners = h('div', { class: 'stack' }, banner({ tone: 'info', title: 'Information', body: 'A neutral note about the whole screen.' }), banner({ tone: 'ok', iconName: 'check', title: 'Success', body: 'Something finished and it is safe to carry on.' }), banner({ tone: 'warn', title: 'Needs a look', body: 'The agent is paused. Nothing was lost.' }), banner({ tone: 'error', title: 'Something failed', body: 'Say what happened and what to do next.' }));

const overlays = h('div', { class: 'row sys-row' },
  button({ label: 'Open a dialog', onClick: e => { let d; d = openDialog({ title: 'A dialog asks a question', opener: e.currentTarget, body: [h('p', { text: 'It names the consequence and the count. The confirm button restates the action.' })], actions: [button({ label: 'Cancel', onClick: () => d.close() }), button({ label: 'Confirm', variant: 'primary', onClick: () => d.close() })] }); } }),
  button({ label: 'Open a danger dialog', variant: 'danger', onClick: e => confirmDialog({ title: 'Remove 12 contacts?', body: [h('p', { text: "This can't be undone." })], confirmLabel: 'Remove 12 contacts', danger: true, opener: e.currentTarget }) }),
  button({ label: 'Open a drawer', onClick: e => { let d; d = openDrawer({ label: 'Demo drawer', opener: e.currentTarget, wide: false, content: h('div', { class: 'pane' }, h('h2', { class: 'display-l', tabindex: '-1', 'data-autofocus': '', text: 'A drawer' }), h('p', { class: 'secondary', text: 'Escape closes it and focus returns to the button.' }), button({ label: 'Close', onClick: () => d.close() })) }); } }),
  button({ label: 'Show a toast', onClick: () => toast('Link copied') }),
  button({ label: 'Show an error toast', onClick: () => toast("We couldn't save that. Try again.", 'error') }));

main.append(
  section('Colour', 'One warm neutral carries the product. Forest is the only accent. Saffron and madder are feedback only. Lime appears in the logo and the live dot.', colour, h('p', { class: 'meta', text: 'Semantic tokens, as resolved in the current theme:' }), semNodes),
  section('Type', 'Cormorant Garamond for display and numerals, Hanken Grotesk for the interface, JetBrains Mono for identifiers. Sentence case everywhere.', type),
  section('Buttons', 'Disabled dims and ignores input. Loading keeps full strength so it reads as working, not unavailable.', btnMatrix),
  section('Fields', 'A label above, never a placeholder as a label. Errors pair an icon with text.', fieldDemo),
  section('Parts', null, parts),
  section('Tabs', null, tabDemo.el),
  section('Banners', null, banners),
  section('Empty and loading', 'One empty-state piece across the product. The skeleton matches the real row height so nothing jumps.', h('div', { class: 'sys-twin' }, emptyState({ kind: 'first', title: 'No leads yet', body: 'Your first lead appears when a customer messages your WhatsApp number.', actions: [button({ label: 'Add a lead', variant: 'primary', iconName: 'plus' })] }), skeletonRows(3))),
  section('Overlays', 'Each one traps focus, closes on Escape, and returns focus to what opened it.', overlays),
  h('p', { class: 'page-end', text: 'End of the system.' }));
