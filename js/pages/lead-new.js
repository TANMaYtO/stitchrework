/* Add a lead. The right-hand job card fills as you type, so the promise
   "missing details become gaps" is shown rather than stated. */
import { h, icon, clear } from '../dom.js';
import { mountShell } from '../shell.js';
import { LEADS, STAGES, FIELD, FIELDS, OPTIONS, requiredAt, displayName } from '../data.js';
import { button, setLoading, field, input, listbox, nextId, ruler, thread, tag, pageHeader, banner, skeletonRows, toast } from '../ui.js';
import { fieldControl } from '../fields.js';

const { main, state } = mountShell({ current: 'leads', title: 'Add a lead' });

main.append(pageHeader({
  title: 'Add a lead',
  sub: 'Type in what the customer said. Anything you leave out shows up as a gap to follow up.',
  actions: [button({ label: 'Start from a WhatsApp chat', iconName: 'chats', href: 'chats.html' }), button({ label: 'Cancel', variant: 'ghost', href: 'leads.html' })]
}));

if (state === 'loading') {
  main.append(h('div', { class: 'grid' }, h('div', { class: 'span-7' }, skeletonRows(6)), h('div', { class: 'span-5' }, skeletonRows(4))));
} else {
  build();
}

function build() {
  const REQUIRED = requiredAt(0);                       // the first stage's needed fields
  const values = { phone: '', name: '', consent: null, country: '', event_date: '', lead_source: null, follow_up: '' };
  const garments = [{ text: '', qty: '1' }];
  const dupe = h('div', { class: 'dupe', hidden: true });
  const formError = h('div', { class: 'form-error', hidden: true });
  const preview = { name: h('p', { class: 'display-m job-name', text: 'New lead' }), meter: h('div'), missing: h('ul', { class: 'job-missing' }) };

  const filled = k => {
    if (k === 'phone') return /^\+\d[\d\s]{7,16}$/.test(values.phone.trim()) && !dupeOf(values.phone);
    if (k === 'name') return values.name.trim().length > 0;
    if (k === 'product') return garments.some(g => g.text.trim());
    return Boolean(values[k]);
  };
  const dupeOf = p => { const d = p.replace(/\D/g, ''); return d.length > 7 ? LEADS.find(l => l.phone.replace(/\D/g, '') === d) : null; };

  function paintPreview() {
    const total = REQUIRED.length;
    const done = REQUIRED.filter(f => filled(f.key)).length;
    preview.name.textContent = values.name.trim() || values.phone.trim() || 'New lead';
    clear(preview.meter); preview.meter.append(ruler({ total, filled: done }));
    clear(preview.missing);
    const left = REQUIRED.filter(f => !filled(f.key));
    if (!left.length) preview.missing.append(h('li', { class: 'job-done' }, icon('check'), 'Nothing is missing at this stage'));
    left.forEach(f => preview.missing.append(h('li', null, h('span', { class: 'job-dot', 'aria-hidden': 'true' }), f.label)));
  }

  /* ------------------------------------------------------------ sections */
  const phoneId = nextId('ph'), nameId = nextId('nm'), emailId = nextId('em'), cityId = nextId('ct');
  let phoneErr = null;
  const phoneWrap = h('div');
  const drawPhone = () => {
    clear(phoneWrap);
    const el = input({ id: phoneId, type: 'tel', inputmode: 'tel', placeholder: '+91 98111 15326', autocomplete: 'off', value: values.phone,
      onInput: e => { values.phone = e.target.value; paintPreview(); },
      onChange: e => validatePhone(e.target.value) });
    phoneWrap.append(field({ label: 'Phone or WhatsApp number', id: phoneId, status: 'required', control: el, error: phoneErr, hint: phoneErr ? null : 'With the country code. This is the only required field.' }));
  };
  function validatePhone(v) {
    values.phone = v; const d = dupeOf(v);
    clear(dupe);
    if (!v.trim()) phoneErr = "Add the customer's phone number. It is the only required field.";
    else if (!/^\+\d[\d\s]{7,16}$/.test(v.trim())) phoneErr = 'Enter the number with its country code, like +91 98111 15326.';
    else phoneErr = null;
    dupe.hidden = !d;
    if (d) dupe.append(banner({ tone: 'warn', title: 'A lead for this number already exists: ' + d.id, body: displayName(d) + ' is at ' + STAGES[d.stage] + '. Open that lead instead of making a second one.', actions: [button({ label: 'Open ' + d.id, size: 'sm', href: 'leads.html?lead=' + d.id })] }));
    drawPhone(); paintPreview();
    const el = document.getElementById(phoneId); if (el && document.activeElement === document.body) el.focus();
  }
  drawPhone();

  const consent = listbox({ id: nextId('co'), label: 'WhatsApp consent', options: OPTIONS.consent.slice(0, 2), value: null, placeholder: 'Not asked yet', onChange: v => { values.consent = v; paintPreview(); } });
  const brand = listbox({ id: nextId('br'), label: 'Brand', options: ['Drzyaa'], value: 'Drzyaa' });
  const owner = listbox({ id: nextId('ow'), label: 'Owner', options: ['Admin'], value: 'Admin' });

  const garmentList = h('div', { class: 'garment-rows' });
  const drawGarments = () => {
    clear(garmentList);
    garments.forEach((g, i) => {
      const id = nextId('g');
      garmentList.append(h('div', { class: 'garment-row' },
        field({ label: i === 0 ? 'What they want' : 'Garment ' + (i + 1), id, control: input({ id, placeholder: 'For example, Bridal lehenga', value: g.text, onInput: e => { g.text = e.target.value; paintPreview(); } }) }),
        field({ label: 'Quantity', id: id + 'q', control: input({ id: id + 'q', type: 'number', value: g.qty, inputmode: 'numeric', onInput: e => { g.qty = e.target.value; } }) }),
        garments.length > 1 ? button({ iconName: 'x', variant: 'ghost', size: 'sm', ariaLabel: 'Remove garment ' + (i + 1), onClick: () => { garments.splice(i, 1); drawGarments(); paintPreview(); } }) : h('span')));
    });
  };
  drawGarments();

  const askFirst = ['country', 'event_date', 'lead_source', 'follow_up'].map(k => {
    const f = FIELD[k]; const id = nextId('af');
    let err = null; let host = h('div');
    const draw = () => {
      clear(host);
      let control;
      if (k === 'follow_up') {
        control = input({ id, type: 'date', onChange: e => { const v = e.target.value; values[k] = v; err = v && v < '2026-12-07' ? 'Choose a follow-up date from today onwards.' : null; if (err) values[k] = ''; draw(); paintPreview(); } });
      } else {
        control = fieldControl(k, { id, onCommit: v => { values[k] = v; paintPreview(); } });
      }
      host.append(field({ label: f.label, id, status: 'needed', control, error: err }));
    };
    draw();
    return host;
  });

  const moreKeys = ['budget_from', 'budget_to', 'occasion', 'priority', 'notes', 'tags', 'ref_images'];
  const moreBody = h('div', { class: 'form-grid', id: 'more-fields', hidden: true }, moreKeys.map(k => { const id = nextId('mf'); return field({ label: FIELD[k].label, id, status: 'optional', control: fieldControl(k, { id, onCommit: () => {} }) }); }));
  const moreBtn = h('button', { type: 'button', class: 'stage-toggle', 'aria-expanded': 'false', 'aria-controls': 'more-fields', onClick: () => {
    const open = moreBtn.getAttribute('aria-expanded') !== 'true';
    moreBtn.setAttribute('aria-expanded', String(open)); moreBody.hidden = !open;
  } }, icon('chevron-right'), h('span', { class: 'stage-toggle-name', text: 'More fields' }), h('span', { class: 'meta', text: moreKeys.length + ' optional' }));

  const section = (n, title, ...kids) => h('section', { class: 'form-section' },
    h('h2', { class: 'form-section-title' }, h('span', { class: 'numeral step-n', 'aria-hidden': 'true', text: n }), h('span', { class: 'display-m', text: title })), ...kids);

  /* ------------------------------------------------------------- create */
  const create = button({ label: 'Create lead', variant: 'primary', onClick: () => {
    clear(formError); formError.hidden = true;
    if (!values.phone.trim() || phoneErr || dupeOf(values.phone)) { validatePhone(values.phone); const el = document.getElementById(phoneId); el && el.focus(); return; }
    setLoading(create, true, 'Creating lead');
    setTimeout(() => {
      if (state === 'error') {
        setLoading(create, false);
        formError.hidden = false;
        formError.append(banner({ tone: 'error', title: "We couldn't save this lead", body: 'Your answers are still here. Try again in a moment.', actions: [button({ label: 'Try again', size: 'sm', onClick: () => create.click() })] }));
        return;
      }
      const gaps = REQUIRED.filter(f => !filled(f.key)).length;
      try { sessionStorage.setItem('stitch-toast', 'Lead created' + (gaps ? ' with ' + gaps + (gaps === 1 ? ' gap' : ' gaps') + ' to follow up' : '')); } catch (e) { /* storage blocked */ }
      location.href = 'leads.html';
    }, 900);
  } });

  const form = h('form', { class: 'new-form', novalidate: true, onSubmit: e => { e.preventDefault(); create.click(); } },
    section('1', 'Brand and owner',
      h('div', { class: 'form-grid' },
        field({ label: 'Brand', id: brand.querySelector('button').id, control: brand, hint: 'The brand number the customer messaged.' }),
        field({ label: 'Owner', id: owner.querySelector('button').id, control: owner })),
      h('div', { class: 'pipeline-peek' }, h('span', { class: 'meta', text: 'Pipeline for Drzyaa' }), thread({ steps: STAGES, current: 0 }))),
    section('2', 'Customer',
      h('div', { class: 'form-grid' }, phoneWrap,
        field({ label: 'Name', id: nameId, control: input({ id: nameId, autocomplete: 'off', onInput: e => { values.name = e.target.value; paintPreview(); } }) }),
        field({ label: 'WhatsApp consent', id: consent.querySelector('button').id, status: 'needed', control: consent }),
        field({ label: 'Email', id: emailId, control: input({ id: emailId, type: 'email', autocomplete: 'off' }) }),
        field({ label: 'City', id: cityId, control: input({ id: cityId, autocomplete: 'off' }) })),
      dupe),
    section('3', 'Garments', garmentList,
      h('div', null, button({ label: 'Add another garment', size: 'sm', iconName: 'plus', onClick: () => { garments.push({ text: '', qty: '1' }); drawGarments(); const last = garmentList.querySelectorAll('input[type=text],input:not([type])'); last[last.length - 2] && last[last.length - 2].focus(); } }))),
    section('4', 'What Drzyaa asks first', h('div', { class: 'form-grid' }, askFirst), h('div', { class: 'stage-groups' }, h('div', { class: 'stage-group' }, moreBtn, moreBody))),
    formError,
    h('div', { class: 'form-actions' }, create, h('p', { class: 'meta', text: 'Saving is always allowed. Missing details become gaps on the lead.' })));

  const aside = h('aside', { class: 'job-card', 'aria-label': 'Job card preview' },
    h('p', { class: 'eyebrow', text: 'Job card preview' }), preview.name,
    h('div', { class: 'job-stage' }, tag('New', { tone: 'plain' }), preview.meter),
    h('div', null, h('p', { class: 'label', text: 'Still missing' }), preview.missing),
    h('p', { class: 'meta', text: 'Saving is always allowed. Missing details become gaps you can fill later, here or from the Gaps screen.' }));

  main.append(h('div', { class: 'grid' }, h('div', { class: 'span-7' }, form), h('div', { class: 'span-5 job-col' }, aside)));
  paintPreview();
}
