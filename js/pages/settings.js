/* Settings. The schema editor is a matrix: every field against every stage on
   one screen, instead of fifty rows in a list. */
import { h, icon, clear, param } from '../dom.js';
import { mountShell } from '../shell.js';
import { STAGES, FIELDS, FIELD, NUMBERS, PEOPLE, stageCounts } from '../data.js';
import { button, setLoading, chips, segmented, tag, field, input, listbox, nextId, pageHeader, emptyState, skeletonRows, banner, scrollFade, openDialog, openDrawer, confirmDialog, toast, kbd } from '../ui.js';

const { main, state } = mountShell({ current: 'settings', title: 'Settings' });
const tab = ['brands', 'teams', 'people'].includes(param('tab')) ? param('tab') : 'brands';

main.append(pageHeader({ title: 'Settings', sub: "Brand onboarding, each brand's pipeline and fields, teams and people." }));
main.append(h('nav', { class: 'settings-tabs', 'aria-label': 'Settings sections' }, [['brands', 'Brands'], ['teams', 'Teams'], ['people', 'People']].map(([id, label]) =>
  h('a', { class: 'settings-tab', href: 'settings.html?tab=' + id, 'aria-current': id === tab ? 'page' : null, text: label }))));
const body = h('div', { class: 'settings-body' });
main.append(body);

/* ---------------------------------------------------------------- brands */

function brands() {
  const wrap = h('div', { class: 'settings-grid' });
  const brandList = [{ name: 'Drzyaa', code: 'RS', numbers: NUMBERS.length }];
  let selected = 0;
  const list = h('div', { class: 'brand-list' });
  const detail = h('div', { class: 'brand-detail' });

  const drawList = () => {
    clear(list);
    brandList.forEach((b, i) => list.append(h('button', { type: 'button', class: 'brand-card', 'aria-pressed': String(i === selected), onClick: () => { selected = i; drawList(); drawDetail(); } },
      h('span', { class: 'row' }, tag(b.code, { tone: 'plain' }), h('span', { class: 'label', text: b.name })),
      h('span', { class: 'meta', text: 'New, Qualifying, Customising, Quoted, Awaiting payment, Won' }),
      h('span', { class: 'meta', text: b.numbers + ' WhatsApp numbers' }))));
    list.append(button({ label: 'Onboard a brand', variant: 'primary', iconName: 'plus', full: true, onClick: e => onboard(e.currentTarget) }));
  };

  function onboard(opener) {
    const n = input({ id: nextId('bn'), autocomplete: 'off' }), c = input({ id: nextId('bc'), autocomplete: 'off', placeholder: 'RS' }), p = input({ id: nextId('bp'), inputmode: 'tel', placeholder: '+91 98111 15326' });
    const errs = h('div', { 'aria-live': 'polite' });
    let dlg;
    const ok = button({ label: 'Onboard brand', variant: 'primary', onClick: () => {
      clear(errs);
      const name = n.value.trim(), code = c.value.trim().toUpperCase();
      const msg = !name ? 'Enter the brand name.' : !/^[A-Z]{2,3}$/.test(code) ? 'Use a short code of 2 or 3 letters, like RS.' : brandList.some(b => b.name.toLowerCase() === name.toLowerCase()) ? 'A brand called ' + name + ' already exists.' : !/^\+\d[\d\s]{7,16}$/.test(p.value.trim()) ? 'Enter the WhatsApp number with its country code, like +91 98111 15326.' : null;
      if (msg) { errs.append(h('p', { class: 'field-error' }, icon('alert'), msg)); return; }
      setLoading(ok, true, 'Onboarding');
      setTimeout(() => { brandList.push({ name, code, numbers: 1 }); selected = brandList.length - 1; dlg.close(); drawList(); drawDetail(); toast(name + ' onboarded with the standard pipeline'); }, 800);
    } });
    dlg = openDialog({ title: 'Onboard a brand', opener, body: [h('p', { text: 'A new brand starts with the standard six stages and the standard fields. You can change both afterwards.' }),
      field({ label: 'Brand name', id: n.id, control: n }), h('div', { class: 'form-grid' }, field({ label: 'Short code', id: c.id, control: c, hint: '2 or 3 letters.' }), field({ label: 'First WhatsApp number', id: p.id, control: p })), errs],
      actions: [button({ label: 'Cancel', onClick: () => dlg.close() }), ok] });
  }

  /* WhatsApp numbers */
  function numbersSection() {
    const rows = NUMBERS.map(n => ({ ...n }));
    const sec = h('section', { class: 'set-sec', id: 'numbers', 'aria-labelledby': 'num-t' }, h('h2', { class: 'display-m', id: 'num-t', text: 'WhatsApp numbers' }));
    const box = h('div', { class: 'num-rows' });
    const draw = () => {
      clear(box);
      rows.forEach(r => {
        const nid = nextId('nn'), cid = nextId('nc');
        const save = (label, el) => { const b = button({ label, size: 'sm', disabled: true, onClick: () => { b.disabled = true; toast(label.replace('Save', 'Saved').replace('name', 'name').toLowerCase().replace(/^./, c => c.toUpperCase())); } }); el.addEventListener('input', () => { b.disabled = false; }); return b; };
        const nameEl = input({ id: nid, value: r.name }), chanEl = input({ id: cid, value: r.channel, placeholder: 'PayPerWA channel ID' });
        box.append(h('div', { class: 'num-row' },
          h('div', { class: 'num-id' }, h('span', { class: 'label tabular', text: r.number }), r.status === 'live' ? tag('Live messages on', { tone: 'ok', iconName: 'check' }) : tag('Not connected', { tone: 'plain' })),
          h('div', { class: 'num-edit' }, field({ label: 'Display name', id: nid, control: nameEl }), save('Save name', nameEl)),
          h('div', { class: 'num-edit' }, field({ label: 'PayPerWA channel ID', id: cid, control: chanEl, hint: r.status === 'live' ? null : 'Add the channel ID to connect this number.' }), save('Save channel', chanEl))));
      });
      const an = input({ id: nextId('an'), inputmode: 'tel', placeholder: '+91 98111 00004' }), ad = input({ id: nextId('ad'), placeholder: 'For example, Delivery updates' });
      const err = h('div', { 'aria-live': 'polite' });
      box.append(h('div', { class: 'num-add' }, field({ label: 'Add a number', id: an.id, control: an }), field({ label: 'Display name', id: ad.id, status: 'optional', control: ad }),
        button({ label: 'Add number', size: 'sm', onClick: () => { clear(err); if (!/^\+\d[\d\s]{7,16}$/.test(an.value.trim())) { err.append(h('p', { class: 'field-error' }, icon('alert'), 'Enter the number with its country code, like +91 98111 15326.')); return; } rows.push({ number: an.value.trim(), name: ad.value.trim() || 'New number', channel: '', status: 'off' }); toast('Number added'); draw(); } }), err));
    };
    draw(); sec.append(box); return sec;
  }

  /* Stages */
  function stagesSection() {
    const counts = stageCounts();
    let stages = STAGES.slice(0, 5).map((n, i) => ({ id: nextId('st'), name: n, count: counts[i] }));
    let dirty = false; const errors = {};
    const sec = h('section', { class: 'set-sec', id: 'stages', 'aria-labelledby': 'stg-t' }, h('h2', { class: 'display-m', id: 'stg-t', text: 'Stages' }),
      h('p', { class: 'secondary pane-note', text: "The steps this brand's leads go through, in order. Renaming keeps the leads in it. A stage that still has leads cannot be removed. The Won stage creates the order." }));
    const track = h('ol', { class: 'stage-editor' });
    const status = h('div', { 'aria-live': 'polite' });
    const saveBtn = button({ label: 'Save stages', variant: 'primary', size: 'sm', disabled: true, onClick: () => {
      Object.keys(errors).forEach(k => delete errors[k]);
      const seen = new Set();
      stages.forEach(s => { const n = s.name.trim(); if (!n) errors[s.id] = 'Name this stage.'; else if (seen.has(n.toLowerCase())) errors[s.id] = 'Two stages are called ' + n + '. Give each stage its own name.'; seen.add(n.toLowerCase()); });
      if (Object.keys(errors).length) { draw(); return; }
      setLoading(saveBtn, true, 'Saving');
      setTimeout(() => {
        clear(status);
        if (state === 'error') { setLoading(saveBtn, false); saveBtn.disabled = false; status.append(banner({ tone: 'error', title: 'Someone else changed these stages', body: 'Reload to see their changes, then make your edits again. Nothing you typed was saved.', actions: [button({ label: 'Reload', size: 'sm', iconName: 'refresh', onClick: () => location.reload() })] })); return; }
        setLoading(saveBtn, false); dirty = false; saveBtn.disabled = true; toast('Stages saved');
      }, 800);
    } });
    const touch = () => { dirty = true; saveBtn.disabled = false; };
    function draw() {
      clear(track);
      stages.forEach((s, i) => {
        const id = nextId('sn');
        track.append(h('li', { class: 'stage-card', dataset: { error: String(Boolean(errors[s.id])) } },
          h('div', { class: 'stage-card-top' }, h('span', { class: 'numeral step-n', 'aria-hidden': 'true', text: i + 1 }), h('span', { class: 'meta', text: s.count + (s.count === 1 ? ' lead' : ' leads') })),
          field({ label: 'Stage ' + (i + 1) + ' name', id, control: input({ id, value: s.name, onInput: e => { s.name = e.target.value; touch(); }, onChange: () => { delete errors[s.id]; } }), error: errors[s.id] }),
          h('div', { class: 'stage-card-actions' },
            button({ iconName: 'chevron-left', variant: 'ghost', size: 'sm', ariaLabel: 'Move ' + s.name + ' earlier', disabled: i === 0, onClick: () => { stages.splice(i - 1, 0, stages.splice(i, 1)[0]); touch(); draw(); } }),
            button({ iconName: 'chevron-right', variant: 'ghost', size: 'sm', ariaLabel: 'Move ' + s.name + ' later', disabled: i === stages.length - 1, onClick: () => { stages.splice(i + 1, 0, stages.splice(i, 1)[0]); touch(); draw(); } }),
            button({ iconName: 'trash', variant: 'ghost', size: 'sm', ariaLabel: 'Remove ' + s.name, onClick: () => {
              if (s.count > 0) { errors[s.id] = "A stage with leads can't be removed. Move its " + s.count + (s.count === 1 ? ' lead' : ' leads') + ' to another stage first.'; draw(); return; }
              stages = stages.filter(x => x !== s); touch(); draw(); toast('Stage removed. Save to keep the change.');
            } }))));
      });
      track.append(h('li', { class: 'stage-card stage-fixed' }, h('span', { class: 'label', text: 'Won' }), tag('Creates the order', { tone: 'ok', iconName: 'check' })),
        h('li', { class: 'stage-card stage-fixed' }, h('span', { class: 'label', text: 'Lost' }), tag('Closes the lead', { tone: 'plain' })));
    }
    draw();
    sec.append(track, h('div', { class: 'row set-actions' }, button({ label: 'Add a stage', size: 'sm', iconName: 'plus', onClick: () => { stages.push({ id: nextId('st'), name: 'New stage', count: 0 }); touch(); draw(); const ins = track.querySelectorAll('input'); ins[stages.length - 1] && ins[stages.length - 1].select(); } }), saveBtn), status);
    return sec;
  }

  /* Fields by stage: the matrix */
  function fieldsSection() {
    const rows = FIELDS.map(f => ({ ...f }));
    const changed = new Set(); let q = '', scope = 'all';
    const sec = h('section', { class: 'set-sec', id: 'fields', 'aria-labelledby': 'fld-t' }, h('h2', { class: 'display-m', id: 'fld-t', text: 'Fields by stage' }),
      h('p', { class: 'secondary pane-note', text: 'What this brand asks at each stage. Click a dot to move a field to that stage. Needed fields show up as gaps. A gate stops the next move until it is filled, and only admins can change one.' }));
    const bar = h('div', { class: 'matrix-bar', hidden: true, role: 'status' });
    const tbody = h('tbody');
    const scopeLabel = s => (s === 'product' ? 'Each garment' : s === 'lead' ? 'Lead' : 'Customer');
    const counter = h('p', { class: 'meta', 'aria-live': 'polite' });

    const levelCell = f => f.level === 'core'
      ? tag('Always needed', { tone: 'plain', iconName: 'lock' })
      : segmented({ label: f.label + ' level', value: f.level, items: [{ id: 'optional', label: 'Optional' }, { id: 'needed', label: 'Needed' }, { id: 'gate', label: 'Gate', iconName: 'lock' }], onChange: v => { f.level = v; mark(f); } });
    const rowEl = f => h('tr', { class: 'mx-row', dataset: { changed: String(changed.has(f.key)) } },
      h('th', { scope: 'row', class: 'mx-field' }, h('span', { class: 'label', text: f.label }), h('span', { class: 'meta', text: scopeLabel(f.scope) + ' · ' + f.type }), f.byStitch ? tag('Filled by Stitch', { tone: 'plain' }) : null),
      [0, 1, 2, 3, 4].map(s => h('td', { class: 'mx-cell' }, h('button', { type: 'button', class: 'mx-dot', 'aria-pressed': String(f.stage === s), 'aria-label': f.label + ' in ' + STAGES[s], onClick: () => { if (f.stage !== s) { f.stage = s; mark(f); } } }))),
      h('td', { class: 'mx-level' }, levelCell(f)));
    function mark(f) {
      changed.add(f.key);
      const old = tbody.querySelector('[data-key="' + f.key + '"]');
      const fresh = rowEl(f); fresh.dataset.key = f.key; if (old) old.replaceWith(fresh);
      paintBar();
    }
    function paintBar() {
      bar.hidden = changed.size === 0; clear(bar);
      if (!changed.size) return;
      const save = button({ label: 'Save fields', variant: 'primary', size: 'sm', onClick: () => {
        setLoading(save, true, 'Saving');
        setTimeout(() => {
          if (state === 'error') { setLoading(save, false); clear(bar); bar.append(banner({ tone: 'error', title: 'Someone else changed these fields', body: 'Reload to see their changes. Your edits are not saved.', actions: [button({ label: 'Reload', size: 'sm', iconName: 'refresh', onClick: () => location.reload() })] })); return; }
          toast(changed.size + (changed.size === 1 ? ' field saved' : ' fields saved')); changed.clear(); drawRows(); paintBar();
        }, 800);
      } });
      bar.append(h('p', { class: 'label', text: changed.size + (changed.size === 1 ? ' change' : ' changes') + ' not saved' }), h('div', { class: 'row' }, button({ label: 'Discard', variant: 'ghost', size: 'sm', onClick: () => { rows.forEach((r, i) => Object.assign(r, FIELDS[i])); changed.clear(); drawRows(); paintBar(); } }), save));
    }
    function drawRows() {
      clear(tbody);
      const list = rows.filter(f => (scope === 'all' || f.scope === scope) && (!q || f.label.toLowerCase().includes(q)));
      counter.textContent = list.length + (list.length === 1 ? ' field' : ' fields');
      if (!list.length) { tbody.append(h('tr', null, h('td', { colspan: 7 }, emptyState({ kind: 'filtered', title: 'No field matches "' + q + '"', body: 'Try a shorter word, or choose All.' })))); return; }
      list.forEach(f => { const r = rowEl(f); r.dataset.key = f.key; tbody.append(r); });
    }
    drawRows();

    const table = h('table', { class: 'matrix' },
      h('caption', { class: 'sr-only', text: 'Fields by stage. Each row is a field and each column is a stage.' }),
      h('thead', null, h('tr', null, h('th', { scope: 'col', text: 'Field' }), STAGES.slice(0, 5).map(s => h('th', { scope: 'col', class: 'mx-stage', text: s })), h('th', { scope: 'col', text: 'Level' }))), tbody);
    const scroller = h('div', { class: 'matrix-scroll' }, table);
    const wrapEl = h('div', { class: 'fade-wrap' }, scroller); scrollFade(scroller, wrapEl);

    const addBtn = button({ label: 'New field', size: 'sm', iconName: 'plus', onClick: e => {
      const nameEl = input({ id: nextId('nf'), autocomplete: 'off' });
      const sc = listbox({ id: nextId('ns'), label: 'Scope', options: [{ value: 'lead', label: 'Lead' }, { value: 'customer', label: 'Customer' }, { value: 'product', label: 'Each garment' }], value: 'lead' });
      const ty = listbox({ id: nextId('nt'), label: 'Type', options: ['Text', 'Long text', 'Number', 'Amount', 'Date', 'Dropdown', 'Yes or no'], value: 'Text' });
      const st = listbox({ id: nextId('nstg'), label: 'First asked at', options: STAGES.slice(0, 5).map((s, i) => ({ value: String(i), label: s })), value: '0' });
      const errs = h('div', { 'aria-live': 'polite' }); let dlg;
      const ok = button({ label: 'Add field', variant: 'primary', onClick: () => {
        clear(errs); const n = nameEl.value.trim();
        if (!n) { errs.append(h('p', { class: 'field-error' }, icon('alert'), 'Name the field.')); return; }
        if (rows.some(r => r.label.toLowerCase() === n.toLowerCase())) { errs.append(h('p', { class: 'field-error' }, icon('alert'), 'A field called ' + n + ' already exists.')); return; }
        const f = { key: 'custom_' + rows.length, label: n, scope: sc.getValue(), type: ty.getValue(), stage: Number(st.getValue()), level: 'optional', byStitch: false };
        rows.unshift(f); changed.add(f.key); dlg.close(); drawRows(); paintBar(); toast(n + ' added. Save to keep it.');
      } });
      dlg = openDialog({ title: 'New field', opener: e.currentTarget, body: [field({ label: 'Field name', id: nameEl.id, control: nameEl }), h('div', { class: 'form-grid' }, field({ label: 'Scope', id: sc.querySelector('button').id, control: sc }), field({ label: 'Type', id: ty.querySelector('button').id, control: ty })), field({ label: 'First asked at', id: st.querySelector('button').id, control: st }), errs], actions: [button({ label: 'Cancel', onClick: () => dlg.close() }), ok] });
    } });

    sec.append(h('div', { class: 'toolbar' },
      h('div', { class: 'find' }, icon('search'), h('label', { class: 'sr-only', for: 'field-find', text: 'Find a field' }), h('input', { class: 'find-input', id: 'field-find', type: 'search', placeholder: 'Find a field', autocomplete: 'off', onInput: e => { q = e.target.value.trim().toLowerCase(); drawRows(); } })),
      chips({ label: 'Scope', value: 'all', onChange: v => { scope = v; drawRows(); }, items: [{ id: 'all', label: 'All' }, { id: 'lead', label: 'Lead' }, { id: 'customer', label: 'Customer' }, { id: 'product', label: 'Each garment' }] }),
      h('div', { class: 'toolbar-end' }, counter, addBtn)), wrapEl, bar);
    return sec;
  }

  const subnav = h('nav', { class: 'set-subnav', 'aria-label': 'On this page' }, [['numbers', 'WhatsApp numbers'], ['stages', 'Stages'], ['fields', 'Fields by stage']].map(([id, t]) => h('a', { href: '#' + id, text: t })));
  function drawDetail() {
    clear(detail);
    detail.append(h('div', { class: 'brand-head' }, h('h2', { class: 'display-l', text: brandList[selected].name }), tag(brandList[selected].code, { tone: 'plain' })), subnav, numbersSection(), stagesSection(), fieldsSection());
  }
  drawList(); drawDetail();
  wrap.append(list, detail);
  return wrap;
}

/* ----------------------------------------------------------------- teams */

function teams() {
  const items = [];
  const host = h('div', { class: 'teams' });
  const draw = () => {
    clear(host);
    const nameId = nextId('tm'); const err = { v: null };
    const nameEl = input({ id: nameId, autocomplete: 'off', placeholder: 'For example, Studio' });
    const add = () => {
      const n = nameEl.value.trim();
      if (!n) { err.v = 'Enter a team name.'; } else if (items.some(t => t.toLowerCase() === n.toLowerCase())) { err.v = 'A team called "' + n + '" already exists.'; } else { items.push(n); toast(n + ' added'); draw(); return; }
      const keep = nameEl.value; draw(); const el = document.getElementById(nameId); el.value = keep; el.focus();
    };
    nameEl.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    const form = h('div', { class: 'team-form' }, field({ label: 'New team name', id: nameId, control: nameEl, error: err.v }), button({ label: 'Add team', variant: 'primary', onClick: add }));
    host.append(h('p', { class: 'secondary pane-note', text: 'A team handles a set of brands. Anyone in the team can work on any of its brands, and people can be in more than one team.' }));
    if (!items.length) { host.append(emptyState({ kind: 'first', title: 'No teams yet', body: 'A team handles a set of brands, and anyone in it can work on any of them. Add your first team to start grouping people.', actions: [form] })); return; }
    host.append(form, h('div', { class: 'ledger' }, items.map((t, i) => h('div', { class: 'team-row' }, h('span', { class: 'label', text: t }), h('span', { class: 'secondary', text: 'All brands · 0 people' }),
      button({ iconName: 'trash', variant: 'ghost', size: 'sm', ariaLabel: 'Remove team ' + t, onClick: e => confirmDialog({ title: 'Remove the ' + t + ' team?', body: [h('p', { text: 'People in it keep their access to brands through other teams. Nobody is deleted.' })], confirmLabel: 'Remove team ' + t, danger: true, opener: e.currentTarget, onConfirm: () => { items.splice(i, 1); toast(t + ' removed'); draw(); } }) })))));
  };
  draw(); return host;
}

/* ---------------------------------------------------------------- people */

function people() {
  const rows = PEOPLE.map(p => ({ ...p }));
  const host = h('div', { class: 'people' });
  const draw = () => {
    clear(host);
    host.append(h('div', { class: 'toolbar' }, h('p', { class: 'secondary' }, rows.length + (rows.length === 1 ? ' person' : ' people')), h('div', { class: 'toolbar-end' }, button({ label: 'Add a person', variant: 'primary', iconName: 'plus', onClick: e => addPerson(e.currentTarget) }))),
      h('div', { class: 'people-cols', 'aria-hidden': 'true' }, ['Name', 'Email', 'Role', 'Teams'].map(t => h('span', { text: t }))),
      h('div', { class: 'ledger' }, rows.map(p => h('div', { class: 'people-row' }, h('span', { class: 'row' }, h('span', { class: 'avatar', 'aria-hidden': 'true' }, p.name.slice(0, 1)), h('span', { class: 'label', text: p.name })), h('span', { class: 'secondary', text: p.email }), tag(p.role, { tone: 'plain' }), h('span', { class: 'secondary', text: p.teams.length ? p.teams.join(', ') : 'No team yet' })))));
  };
  function addPerson(opener) {
    const draft = { name: '', email: '', role: null };
    const n = input({ id: nextId('pn'), autocomplete: 'off', onInput: e => { draft.name = e.target.value; } }), m = input({ id: nextId('pe'), type: 'email', autocomplete: 'off', placeholder: 'name@example.com', onInput: e => { draft.email = e.target.value; } });
    const r = listbox({ id: nextId('pr'), label: 'Role', options: ['Admin', 'Member'], value: null, placeholder: 'Pick a role', onChange: v => { draft.role = v; } });
    const errs = {}; const slots = {}; let drawer;
    const wrap = (k, label, el, id, hint) => { const host = h('div'); slots[k] = () => { clear(host); host.append(field({ label, id, control: el, error: errs[k], hint })); }; slots[k](); return host; };
    const save = button({ label: 'Add person', variant: 'primary', onClick: () => {
      Object.keys(errs).forEach(k => delete errs[k]);
      if (!draft.name.trim()) errs.name = 'Enter their name.';
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(draft.email)) errs.email = 'Enter an e-mail like name@example.com.';
      else if (rows.some(p => p.email.toLowerCase() === draft.email.toLowerCase())) errs.email = 'A person with this e-mail already exists.';
      if (!draft.role) errs.role = 'Pick a role. Admins can change settings; members cannot.';
      if (Object.keys(errs).length) { Object.keys(slots).forEach(k => slots[k]()); return; }
      setLoading(save, true, 'Adding');
      setTimeout(() => { rows.push({ name: draft.name.trim(), email: draft.email.trim(), role: draft.role, teams: [] }); drawer.close(); draw(); toast(draft.name.trim() + ' added'); }, 700);
    } });
    const content = h('div', { class: 'record' }, h('header', { class: 'record-head' }, h('div', { class: 'record-head-main' }, h('h2', { class: 'display-l', tabindex: '-1', 'data-autofocus': '', text: 'Add a person' }), h('p', { class: 'secondary', text: 'They get an e-mail with a link to set a password.' })), h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: () => drawer.close() }, 'Close', kbd('Esc'))),
      h('div', { class: 'record-body' }, h('div', { class: 'record-main' }, h('form', { class: 'pane', novalidate: true, onSubmit: e => { e.preventDefault(); save.click(); } }, wrap('name', 'Name', n, n.id), wrap('email', 'E-mail', m, m.id), wrap('role', 'Role', r, r.querySelector('button').id, 'Admins can change settings. Members work on leads and orders.')))),
      h('footer', { class: 'record-foot' }, save, button({ label: 'Cancel', onClick: () => drawer.close() })));
    drawer = openDrawer({ label: 'Add a person', content, opener, wide: false });
  }
  draw(); return host;
}

if (state === 'loading') body.append(skeletonRows(7, { cols: 2 }));
else if (state === 'error' && tab !== 'brands') body.append(banner({ tone: 'error', title: "We couldn't load this tab", body: 'Check your connection, then try again.', actions: [button({ label: 'Try again', size: 'sm', iconName: 'refresh', onClick: () => location.reload() })] }));
else body.append(tab === 'brands' ? brands() : tab === 'teams' ? teams() : people());
