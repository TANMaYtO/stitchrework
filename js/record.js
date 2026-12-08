/* The lead record: a Job card in a right-hand drawer.
   Left: the work (what to fill). Right: the evidence (what the chat said) and
   the history. Later stages are collapsed, not hidden. */
import { h, icon, clear, param } from './dom.js';
import { LEAD, FIELDS, FIELD, STAGES, SUGGESTIONS, FILLED, leadMeter, requiredAt, displayName, fmtDay, money } from './data.js';
import { button, tag, ruler, countdown, thread, tabs, field, input, listbox, nextId, openDrawer, openDialog, toast, emptyState, kbd } from './ui.js';
import { fieldControl, prettyValue } from './fields.js';

const MEASURE_DEFAULTS = { bust: '34', waist: '28', hip: '36', shoulder: '14', armhole: '17', height: '62' };
const MEASURES = ['bust', 'waist', 'hip', 'shoulder', 'armhole', 'height'];
const LOST_REASONS = ['Chose another brand', 'Out of budget', 'No reply', 'Event date passed', 'Other'];

/** Opens the record for a lead id. Keeps ?lead=ID in the address so a reload reopens it. */
export function openRecord(id, opener, hooks = {}) {
  const lead = LEAD[id];
  if (!lead) return null;
  const set = u => history.replaceState(null, '', u);
  const u = new URL(location.href); u.searchParams.set('lead', id); set(u);
  let drawer;
  const content = buildRecord(lead, () => drawer.close());
  drawer = openDrawer({
    label: 'Lead ' + id + ', ' + displayName(lead), content, opener,
    onClose: () => { const x = new URL(location.href); x.searchParams.delete('lead'); set(x); hooks.onClose && hooks.onClose(); }
  });
  hooks.onOpen && hooks.onOpen();
  return drawer;
}
export function openFromUrl() { const id = param('lead'); if (id) openRecord(id); }

/** Makes every anchor in `root` that points at a lead open the drawer instead of navigating. */
export function wireLeadLinks(root, hooks = {}) {
  root.addEventListener('click', e => {
    const a = e.target.closest('a[data-lead]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    openRecord(a.dataset.lead, a, {
      onOpen: () => hooks.onOpen && hooks.onOpen(a),
      onClose: () => hooks.onClose && hooks.onClose(a)
    });
  });
}

function buildRecord(lead, requestClose) {
  const root = h('div', { class: 'record' });
  const dismissed = new Set();
  const used = new Map();
  const timeline = [
    { t: 'Chat linked by Admin', when: '9 min' },
    { t: 'Garment added by Admin', when: '12 min' },
    { t: 'Lead created by Admin', when: '12 min' }
  ];
  let tabApi = null;
  const refs = {};

  const keysToFill = () => lead.missing.filter(k => FIELD[k] && FIELD[k].stage <= lead.stage);
  const nextStage = () => STAGES[lead.stage + 1];
  const fill = k => { lead.missing = lead.missing.filter(x => x !== k); updateMeters(); };
  const unfill = k => { if (!lead.missing.includes(k)) lead.missing.push(k); updateMeters(); };

  function updateMeters() {
    if (refs.intro) paintIntro();
    if (tabApi) tabApi.setCount('fill', keysToFill().length);
    if (refs.moveBtn) {
      const m = leadMeter(lead);
      refs.moveBtn.disabled = m.blocking > 0;
      refs.blockNote.hidden = m.blocking === 0;
      refs.blockNote.textContent = m.blocking ? m.blockingKeys.map(k => FIELD[k].label).join(' and ') + (m.blocking === 1 ? ' blocks' : ' block') + ' this move.' : '';
    }
  }

  /* ------------------------------------------------------------ to fill */
  function paintIntro() {
    const keys = keysToFill(); const m = leadMeter(lead);
    clear(refs.intro);
    refs.intro.append(
      h('h3', { class: 'display-m', text: keys.length ? keys.length + (keys.length === 1 ? ' detail' : ' details') + ' to fill' : 'Nothing is missing at this stage' }),
      h('p', { class: 'secondary', text: keys.length ? 'Fill them here. Nothing is required to save.' : nextStage() ? 'Move to ' + nextStage() + ' whenever you are ready.' : 'This lead is ready to become an order.' }),
      ruler({ total: m.total, filled: m.filled, blocking: m.blocking }));
  }

  function fillRow(k) {
    const f = FIELD[k];
    const row = h('div', { class: f.type === 'Long text' ? 'fill-row fill-row-wide' : 'fill-row' });
    const id = nextId('fr');
    const status = f.level === 'gate' ? 'blocks ' + (STAGES[f.stage + 1] || 'Won') : f.level === 'core' ? 'always needed' : 'needed';
    const edit = () => {
      clear(row);
      const control = f.byStitch
        ? input({ id, value: 'Filled by Stitch', disabled: true })
        : fieldControl(k, {
          id,
          onCommit: v => {
            fill(k); saved(v);
            const nxt = row.nextElementSibling;
            const c = nxt && nxt.querySelector('input:not([disabled]),textarea,button.listbox-trigger');
            (c || row.querySelector('button')).focus();
          }
        });
      row.append(field({
        label: f.label, status, statusLevel: f.level === 'gate' ? 'gate' : 'plain', control, id,
        hint: f.byStitch ? 'Filled in when you record the advance on the Money tab.' : null
      }));
      row.dataset.state = 'open';
    };
    const saved = v => {
      clear(row);
      row.dataset.state = 'saved';
      row.append(
        h('div', { class: 'fill-saved' }, icon('check'), h('span', { class: 'label', text: f.label }), h('span', { class: 'fill-value', text: prettyValue(k, v) })),
        button({ label: 'Undo', variant: 'ghost', size: 'sm', iconName: 'undo', onClick: () => { unfill(k); edit(); const c = row.querySelector('input,textarea,button.listbox-trigger'); c && c.focus(); } }));
    };
    edit();
    return row;
  }

  function stageGroup(s, scope) {
    const fs = FIELDS.filter(f => f.stage === s && (scope === 'product' ? f.scope === 'product' : f.scope !== 'product'));
    const otherCount = FIELDS.filter(f => f.stage === s).length - fs.length;
    if (!fs.length) return null;
    const bodyId = nextId('sg');
    const body = h('div', { class: 'stage-body', id: bodyId, hidden: true });
    let drawn = false;
    const btn = h('button', {
      type: 'button', class: 'stage-toggle', 'aria-expanded': 'false', 'aria-controls': bodyId,
      onClick: () => {
        const open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open)); body.hidden = !open;
        if (open && !drawn) {
          drawn = true;
          fs.forEach(f => {
            const cid = nextId('sf');
            body.append(field({
              label: f.label, id: cid, status: f.level === 'optional' ? 'optional' : f.level === 'gate' ? 'gate' : 'needed', statusLevel: f.level === 'gate' ? 'gate' : 'plain',
              control: f.byStitch ? input({ id: cid, value: 'Filled by Stitch', disabled: true }) : fieldControl(f.key, { id: cid, onCommit: () => {} })
            }));
          });
          if (scope !== 'product' && otherCount) body.append(h('p', { class: 'meta', text: otherCount + ' garment fields for this stage are in the Garments tab.' }));
        }
      }
    }, icon('chevron-right'), h('span', { class: 'stage-toggle-name', text: STAGES[s] }), h('span', { class: 'meta', text: fs.length + ' fields' }));
    return h('div', { class: 'stage-group' }, btn, body);
  }

  function fillPane() {
    const wrap = h('div', { class: 'pane' });
    refs.intro = h('div', { class: 'pane-intro' });
    refs.list = h('div', { class: 'fill-list', 'aria-live': 'polite' });
    wrap.append(refs.intro, refs.list);
    keysToFill().forEach(k => refs.list.append(fillRow(k)));
    const later = h('div', { class: 'stage-groups' });
    for (let s = lead.stage + 1; s <= 4; s++) { const g = stageGroup(s, 'lead'); if (g) later.append(g); }
    wrap.append(later);
    paintIntro();
    return wrap;
  }

  /* --------------------------------------------------------- all fields */
  function allPane() {
    const wrap = h('div', { class: 'pane' });
    const q = h('input', { class: 'input', type: 'search', placeholder: 'Find a field', 'aria-label': 'Find a field' });
    const list = h('div', { class: 'all-list' });
    const items = FIELDS.filter(f => f.scope !== 'product');
    const draw = () => {
      clear(list);
      const t = q.value.trim().toLowerCase();
      items.filter(f => !t || f.label.toLowerCase().includes(t)).forEach(f => {
        const id = nextId('af');
        const isMissing = lead.missing.includes(f.key);
        const val = isMissing ? '' : (FILLED[f.key] || '');
        list.append(field({
          label: f.label, id, status: STAGES[f.stage],
          control: f.byStitch ? input({ id, value: val || 'Filled by Stitch', disabled: true }) : fieldControl(f.key, { id, value: val, onCommit: () => { if (isMissing) fill(f.key); } })
        }));
      });
      if (!list.childElementCount) {
        list.append(emptyState({ title: 'No field matches "' + q.value + '"', body: 'Try a shorter word, like "date" or "quote".', kind: 'filtered' }));
      }
    };
    q.addEventListener('input', draw); draw();
    wrap.append(h('p', { class: 'secondary pane-note', text: 'Every lead and customer detail Drzyaa asks for, in stage order. Garment details are in the Garments tab.' }), h('div', { class: 'pane-search' }, q), list);
    return wrap;
  }

  /* ----------------------------------------------------------- garments */
  function garmentsPane() {
    const wrap = h('div', { class: 'pane' });
    const add = () => {
      const id = nextId('ng');
      const nameInput = input({ id, placeholder: 'What they want, like Bridal lehenga' });
      let dlg;
      const ok = button({ label: 'Add garment', variant: 'primary', onClick: () => {
        const v = (nameInput.value || '').trim();
        if (!v) { nameInput.focus(); return; }
        lead.garments.push(v); lead.missing = lead.missing.filter(k => k !== 'product'); dlg.close(); draw(); updateMeters(); tabApi.setCount('garments', lead.garments.length); toast('Garment added');
      } });
      dlg = openDialog({
        title: 'Add a garment', body: [field({ label: 'Garment', id, control: nameInput, hint: 'Type a name now. You can pick from the catalogue once it has products.' })],
        actions: [button({ label: 'Cancel', onClick: () => dlg.close() }), ok]
      });
      nameInput.dataset.autofocus = '';
    };
    const card = (g, i) => {
      const sheet = h('div', { class: 'sheet' }, MEASURES.map(k => {
        const f = FIELD[k]; const id = nextId('ms');
        const filled = lead.stage >= 3 && !lead.missing.includes(k);
        return field({
          label: f.label, id, status: !filled && f.level === 'needed' ? 'needed at Quoted' : null,
          control: fieldControl(k, { id, value: filled ? MEASURE_DEFAULTS[k] : '', onCommit: () => { if (lead.missing.includes(k)) fill(k); } })
        });
      }));
      const groups = h('div', { class: 'stage-groups' }, [1, 2].map(s => stageGroup(s, 'product')));
      return h('section', { class: 'garment' },
        h('header', { class: 'garment-head' }, h('p', { class: 'meta', text: 'Garment ' + (i + 1) }), h('h4', { class: 'garment-name', text: g })),
        h('div', { class: 'sheet-head' }, h('h5', { class: 'label', text: 'Measurement sheet' }), h('span', { class: 'meta', text: 'in inches' })),
        sheet, groups);
    };
    function draw() {
      clear(wrap);
      if (!lead.garments.length) {
        wrap.append(emptyState({ title: 'No garment yet', body: 'Add what the customer wants. Measurements and customisation are filled in per garment.', kind: 'first', actions: [button({ label: 'Add garment', variant: 'primary', iconName: 'plus', onClick: add })] }));
        return;
      }
      lead.garments.forEach((g, i) => wrap.append(card(g, i)));
      wrap.append(button({ label: 'Add another garment', size: 'sm', iconName: 'plus', onClick: add }));
    }
    draw();
    return wrap;
  }

  /* -------------------------------------------------------------- money */
  function moneyPane() {
    const wrap = h('div', { class: 'pane' });
    if (lead.stage < 3) {
      wrap.append(emptyState({ title: 'No quote yet', body: 'Money appears here once this lead is quoted. Fill in the quote amount and currency first.', kind: 'first' }));
      return wrap;
    }
    const n = Number(lead.id.slice(3));
    const quote = 12000 + (n % 9) * 2700;
    let advance = lead.stage >= 4 && !lead.missing.includes('advance_amount') ? Math.round(quote / 2) : 0;
    const paint = () => {
      clear(wrap);
      wrap.append(
        h('dl', { class: 'ledger-lines' },
          h('div', { class: 'ledger-line' }, h('dt', { text: 'Quote' }), h('dd', { class: 'numeral-l', text: money(quote) })),
          h('div', { class: 'ledger-line' }, h('dt', { text: 'Advance received' }), h('dd', { class: 'numeral-l', text: money(advance) })),
          h('div', { class: 'ledger-line ledger-total' }, h('dt', { text: 'Balance to collect' }), h('dd', { class: 'numeral-l', text: money(quote - advance) }))),
        advance ? tag('Advance recorded', { tone: 'ok', iconName: 'check' }) : tag('Advance not recorded', { tone: 'due', iconName: 'clock' }),
        h('p', { class: 'secondary', text: advance ? 'The payment link is marked as sent and the advance amount is filled in.' : 'Recording the advance fills in the advance amount and marks the payment link as sent.' }),
        advance ? null : button({ label: 'Record advance', variant: 'primary', onClick: recordAdvance }));
    };
    const recordAdvance = e => {
      const amt = input({ id: nextId('adv'), value: String(Math.round(quote / 2)), inputmode: 'decimal', suffix: 'INR' });
      const modeId = nextId('pm');
      const mode = listbox({ id: modeId, label: 'Payment mode', options: ['UPI', 'Bank transfer', 'Card', 'Cash'], value: 'UPI' });
      const date = input({ id: nextId('adv'), type: 'date', value: '2026-12-07' });
      const txn = input({ id: nextId('adv'), placeholder: 'Reference from the bank or UPI app' });
      let dlg;
      const ok = button({ label: 'Record advance', variant: 'primary', onClick: () => {
        const v = Number(String(amt.querySelector ? amt.querySelector('input').value : amt.value).replace(/,/g, ''));
        if (!v || v <= 0) { amt.querySelector('input').setAttribute('aria-invalid', 'true'); amt.querySelector('input').focus(); return; }
        advance = v; lead.missing = lead.missing.filter(k => k !== 'advance_amount' && k !== 'payment_link_sent');
        timeline.unshift({ t: 'Advance of ' + money(v) + ' recorded by Admin', when: 'just now' });
        dlg.close(); paint(); paintTimeline(); updateMeters(); toast('Advance recorded');
      } });
      dlg = openDialog({
        title: 'Record advance',
        body: [
          field({ label: 'Amount', id: amt.querySelector('input').id, control: amt }),
          field({ label: 'Payment mode', id: modeId, control: mode }),
          field({ label: 'Date received', id: date.id, control: date }),
          field({ label: 'Transaction ID', id: txn.id, control: txn, hint: 'Optional. Helps when matching bank statements.' })
        ],
        actions: [button({ label: 'Cancel', onClick: () => dlg.close() }), ok], opener: e && e.currentTarget
      });
    };
    paint();
    return wrap;
  }

  /* ------------------------------------------------------ evidence & log */
  function evidence() {
    const sug = SUGGESTIONS[lead.id];
    const box = h('section', { class: 'evidence' });
    const draw = () => {
      clear(box);
      box.append(h('div', { class: 'evidence-head' }, h('h3', { class: 'display-m', text: 'Read from the chat' }), tag('Check this', { tone: 'due', iconName: 'eye' })));
      if (!sug) { box.append(h('p', { class: 'secondary', text: 'Nothing to review. The chat did not mention any missing details.' })); return; }
      box.append(h('p', { class: 'meta', text: 'Read ' + sug.read + '. ' + sug.found + ' found, ' + sug.absent + ' not in the chat.' }));
      const open = sug.items.filter(it => !dismissed.has(it.field) && !used.has(it.field));
      sug.items.forEach(it => {
        const f = FIELD[it.field];
        if (used.has(it.field)) {
          box.append(h('div', { class: 'suggestion suggestion-used' }, icon('check'), h('span', { class: 'label', text: f.label }), h('span', { class: 'fill-value', text: it.value }),
            button({ label: 'Undo', variant: 'ghost', size: 'sm', iconName: 'undo', onClick: () => { used.delete(it.field); if (f.stage <= lead.stage) unfill(it.field); draw(); } })));
        } else if (!dismissed.has(it.field)) {
          box.append(h('article', { class: 'suggestion' },
            h('div', { class: 'suggestion-top' }, h('span', { class: 'meta', text: f.label }), h('span', { class: 'suggestion-value', text: it.value })),
            h('blockquote', { class: 'quote suggestion-quote', text: '“' + it.quote + '”' }),
            h('div', { class: 'suggestion-actions' },
              button({ label: 'Use this', variant: 'primary', size: 'sm', onClick: () => { used.set(it.field, it.value); if (lead.missing.includes(it.field)) fill(it.field); timeline.unshift({ t: f.label + ' filled from the chat', when: 'just now' }); paintTimeline(); draw(); toast(f.label + ' filled'); } }),
              button({ label: 'Ignore', variant: 'ghost', size: 'sm', onClick: () => { dismissed.add(it.field); draw(); } }))));
        }
      });
      if (open.length) box.append(h('p', { class: 'meta', text: 'Used automatically in 2h 10m. You can undo it from the history.' }));
      if (open.length > 1) box.append(button({ label: 'Use all ' + open.length, size: 'sm', onClick: () => open.forEach(it => { used.set(it.field, it.value); if (lead.missing.includes(it.field)) fill(it.field); }) || draw() }));
      if (!open.length && !used.size) box.append(h('p', { class: 'secondary', text: 'You ignored all suggestions.' }));
    };
    draw();
    return box;
  }
  function historyBox() {
    refs.history = h('section', { class: 'evidence' });
    paintTimeline();
    return refs.history;
  }
  function paintTimeline() {
    if (!refs.history) return;
    clear(refs.history);
    refs.history.append(h('h3', { class: 'display-m', text: 'History' }),
      h('ul', { class: 'timeline' }, timeline.map(x => h('li', null, h('span', { text: x.t }), h('span', { class: 'meta', text: x.when })))));
  }

  /* -------------------------------------------------------------- build */
  function build() {
    clear(root);
    tabApi = null; delete refs.moveBtn;
    const owner = listbox({ label: 'Owner', options: ['Admin'], value: 'Admin', size: 'sm' });
    const closeBtn = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onClick: requestClose }, 'Close', kbd('Esc'));
    const head = h('header', { class: 'record-head' },
      h('div', { class: 'record-head-main' },
        h('div', { class: 'record-ids' }, h('span', { class: 'mono', text: lead.id }), tag('Drzyaa', { tone: 'plain' }), h('div', { class: 'record-owner' }, owner)),
        h('h2', { class: 'display-l record-name', tabindex: '-1', 'data-autofocus': '', text: displayName(lead) }),
        h('p', { class: 'record-sub secondary' }, (lead.name ? lead.phone + ' · ' : '') + lead.msgs + ' messages on WhatsApp')),
      h('div', { class: 'record-when' }, countdown(lead.ev, { size: 'l' }), h('span', { class: 'meta', text: lead.ev === null ? 'No event date' : 'Event ' + fmtDay(lead.ev) })),
      closeBtn);

    tabApi = tabs({
      label: 'Lead sections', value: 'fill',
      items: [
        { id: 'fill', label: 'To fill', count: keysToFill().length, panel: fillPane() },
        { id: 'all', label: 'All fields', count: FIELDS.filter(f => f.scope !== 'product').length, panel: allPane() },
        { id: 'garments', label: 'Garments', count: lead.garments.length, panel: garmentsPane() },
        { id: 'money', label: 'Money', panel: moneyPane() }
      ]
    });

    const body = h('div', { class: 'record-body' },
      h('div', { class: 'record-main' }, tabApi.el),
      h('aside', { class: 'record-side', 'aria-label': 'Evidence and history' }, evidence(), historyBox()));

    refs.moveBtn = button({ label: nextStage() ? 'Move to ' + nextStage() : 'Open order', variant: 'primary', onClick: () => {
      if (!nextStage()) { toast('Order opened'); requestClose(); return; }
      lead.stage += 1;
      requiredAt(lead.stage).forEach(f => { if (f.level !== 'core' && !lead.missing.includes(f.key)) lead.missing.push(f.key); });
      timeline.unshift({ t: 'Moved to ' + STAGES[lead.stage] + ' by Admin', when: 'just now' });
      toast('Moved to ' + STAGES[lead.stage]);
      if (lead.stage >= 5) { requestClose(); return; }
      build(); refs.moveBtn.focus();
    } });
    refs.blockNote = h('p', { class: 'meta record-block', hidden: true });
    const foot = h('footer', { class: 'record-foot' },
      refs.moveBtn,
      button({ label: 'Save and close', onClick: () => { toast('Saved'); requestClose(); } }),
      refs.blockNote,
      h('span', { class: 'grow' }),
      button({ label: 'Mark lost', variant: 'ghost', onClick: e => markLost(e.currentTarget) }));

    root.append(head, h('div', { class: 'record-thread' }, thread({ steps: STAGES, current: lead.stage })), body, foot);
    updateMeters();
  }

  function markLost(opener) {
    const reason = listbox({ id: 'lost-reason', label: 'Reason', options: LOST_REASONS, value: null, placeholder: 'Pick a reason' });
    let dlg;
    const ok = button({ label: 'Mark lead lost', variant: 'danger', onClick: () => { dlg.close(); toast(lead.id + ' marked lost'); requestClose(); } });
    dlg = openDialog({
      title: 'Mark lead lost?', tone: 'danger', opener,
      body: [h('p', { text: displayName(lead) + ' will leave the open pipeline. You can find them again under Lost.' }), field({ label: 'Reason', id: 'lost-reason', control: reason, hint: 'Optional. It helps spot why leads are lost.' })],
      actions: [button({ label: 'Cancel', onClick: () => dlg.close() }), ok]
    });
  }

  build();
  return root;
}
